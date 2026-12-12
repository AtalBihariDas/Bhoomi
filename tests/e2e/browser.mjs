import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { setTimeout as pause } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { properties, startFixture, user } from './fixture.mjs';

const require = createRequire(import.meta.url);
const next = require.resolve('next/dist/bin/next');
const axe = require.resolve('axe-core/axe.min.js');
const fixture = await startFixture();
const port = Number(process.env.BHOOMI_E2E_PORT ?? 3410);
const origin = `http://127.0.0.1:${port}`;
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: fixture.origin,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_local_e2e_fixture',
  BHOOMI_APP_URL: origin,
  NEXT_PUBLIC_MAP_TILE_URL: '',
  NOMINATIM_CONTACT_EMAIL: '',
};
const production = process.argv.includes('--production');
const nextProcess = (args) => spawn(process.execPath, [next, ...args], { env, stdio: 'inherit' });
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aG4gAAAAASUVORK5CYII=', 'base64');
let app;
let browser;

async function startBrowser() {
  if (production) {
    const code = await new Promise((resolve, reject) => {
      const build = nextProcess(['build', '--webpack']);
      build.once('error', reject);
      build.once('exit', resolve);
    });
    assert.equal(code, 0, 'Production build failed');
  }
  app = nextProcess([...(production ? ['start'] : ['dev', '--webpack']), '--hostname', '127.0.0.1', '--port', String(port)]);
  for (let attempt = 0; attempt < 60; attempt++) {
    if (app.exitCode !== null) throw new Error('The test application stopped before startup.');
    const response = await fetch(`${origin}/api/properties?limit=1`, { signal: AbortSignal.timeout(2000) }).catch(() => null);
    if (response?.ok && (await response.json()).data?.[0]?.title === properties[0].title) {
      return chromium.launch({ executablePath: process.env.BHOOMI_CHROMIUM_PATH });
    }
    await pause(1000);
  }
  throw new Error('The test application did not connect to the local fixture.');
}

async function context(viewport) {
  const session = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  await session.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: pixel }));
  await session.route('**/_next/image?**', (route) => route.fulfill({ contentType: 'image/png', body: pixel }));
  return session;
}

async function noOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Horizontal overflow at ${page.url()}`);
}

async function publicChecks() {
  const headers = await fetch(origin);
  assert.equal(headers.headers.get('x-content-type-options'), 'nosniff');
  assert.match(headers.headers.get('permissions-policy') ?? '', /geolocation=\(self\)/);
  assert.equal(headers.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(headers.headers.get('x-powered-by'), null);

  const protectedPage = await fetch(`${origin}/list-property`, { redirect: 'manual' });
  assert.match(protectedPage.headers.get('location') ?? '', /\/auth\/login/);
  assert.equal((await fetch(`${origin}/api/favorites?include=properties`)).status, 401);
  assert.equal((await fetch(`${origin}/api/favorites`, {
    method: 'PUT', headers: { Origin: 'https://other.example.invalid', 'Content-Type': 'application/json' },
    body: '{}',
  })).status, 403);

  for (const [width, height] of [[320, 700], [768, 1024], [844, 390], [1280, 800], [1440, 900], [3840, 2160]]) {
    const session = await context({ width, height });
    const page = await session.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const path of ['/', '/properties', '/tools', '/land-area-sources',
      `/compare?ids=${properties.map(({ id }) => id).join(',')}`]) {
      const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, path);
      await page.getByRole('main').waitFor();
      assert.equal(await page.getByRole('main').count(), 1, path);
      if (path.startsWith('/compare?')) {
        await page.getByRole('columnheader').filter({ hasText: 'Hillside home' }).waitFor();
        await page.getByRole('checkbox', { name: 'Show differences only' }).check();
        assert.equal(await page.getByRole('rowheader', { name: 'Location' }).count(), 0);
      }
      await noOverflow(page);
      if (width === 320) {
        await page.addScriptTag({ path: axe });
        const violations = await page.evaluate(async () => (await window.axe.run({
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
        })).violations.map(({ id }) => id));
        assert.deepEqual(violations, [], path);
      }
    }
    assert.deepEqual(errors, []);
    await session.close();
    console.log(`Public layout and comparison passed at ${width}×${height}.`);
  }

  const session = await context({ width: 390, height: 844 });
  const page = await session.newPage();
  await page.goto(origin);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  assert(await skip.evaluate((link) => document.activeElement === link));
  await page.keyboard.press('Enter');
  assert(await page.getByRole('main').evaluate((main) => document.activeElement === main));
  const missing = await page.goto(`${origin}/__missing_test_route`);
  assert.equal(missing.status(), 404);
  await page.getByRole('heading', { name: 'Page not found', level: 1 }).waitFor();
  const detailPath = `/properties/${properties[0].id}`;
  await page.route(`**/api${detailPath}`, (route) => route.fulfill({
    status: 503, json: { success: false },
  }), { times: 1 });
  await page.goto(origin + detailPath);
  await page.getByRole('heading', { name: 'Could not load this property' }).waitFor();
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('heading', { name: 'Garden home', level: 1 }).waitFor();
  await noOverflow(page);
  await session.close();
}

async function memberChecks() {
  const session = await context({ width: 390, height: 844 });
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const body = Buffer.from(JSON.stringify({ sub: user.id, role: 'authenticated', exp: expires })).toString('base64url');
  const cookie = {
    access_token: `eyJhbGciOiJIUzI1NiJ9.${body}.dGVzdA`, refresh_token: 'synthetic-test-token',
    expires_at: expires, expires_in: 3600, token_type: 'bearer', user,
  };
  await session.addCookies([{
    name: 'sb-127-auth-token', url: origin,
    value: 'base64-' + Buffer.from(JSON.stringify(cookie)).toString('base64url'),
  }]);
  const page = await session.newPage();
  await page.goto(origin + '/properties');
  const favorite = page.getByRole('button', { name: 'Save property' }).first();
  await favorite.waitFor();
  const saved = page.waitForResponse((response) => response.url().endsWith('/api/favorites')
    && response.request().method() === 'PUT' && response.ok());
  await favorite.click();
  await saved;
  await page.goto(origin + '/saved');
  await page.getByText('Garden home', { exact: true }).first().waitFor();

  await page.goto(origin + '/inquiries');
  await page.getByRole('link', { name: 'Notifications (1 unread)' }).waitFor();
  await page.getByRole('button', { name: 'Open conversation' }).click();
  await page.getByRole('textbox', { name: 'Message' }).fill('My test reply');
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.getByText('My test reply', { exact: true }).waitFor();
  fixture.receiveMessage();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.getByText('Incoming test reply', { exact: true }).waitFor({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Mark read' }).click();
  await page.getByRole('link', { name: 'Notifications', exact: true }).waitFor();
  await noOverflow(page);

  await page.goto(origin + '/inbox');
  await page.getByRole('button', { name: 'Garden home', exact: true }).waitFor();
  await page.goto(origin + '/list-property');
  await page.getByRole('heading', { name: /Step 1/ }).waitFor();
  await noOverflow(page);

  await page.goto(origin + '/admin');
  await page.getByRole('button', { name: /Terrace home/ }).click();
  await page.getByRole('button', { name: /Approve & Publish/ }).click();
  await page.getByText(/Review Queue is Clear/).waitFor();
  await page.getByRole('button', { name: 'Users', exact: true }).click();
  await page.getByRole('button', { name: 'Suspend', exact: true }).click();
  await page.getByRole('button', { name: 'Restore Account' }).waitFor();
  await noOverflow(page);
  await session.close();
  console.log('Saved listings, messaging, notifications, moderation and suspension passed with local fixtures.');
}

try {
  browser = await startBrowser();
  await publicChecks();
  await memberChecks();
} finally {
  await browser?.close();
  app?.kill();
  fixture.close();
}
