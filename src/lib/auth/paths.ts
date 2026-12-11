export function safeReturnPath(value: string | null): string {
  if (!value || !value.startsWith('/') || /^\/[/\\]/.test(value) || /[\\\u0000-\u001f]/.test(value)) return '/properties';
  const url = new URL(value, 'https://bhoomi.invalid');
  return url.origin === 'https://bhoomi.invalid' ? url.pathname + url.search : '/properties';
}
