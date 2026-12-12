import { createServer } from 'node:http';

export const user = {
  id: '11111111-1000-4000-8000-100000000001',
  email: 'qa-owner@example.invalid', aud: 'authenticated', role: 'authenticated',
  app_metadata: {}, user_metadata: {}, created_at: '2026-01-01',
};
const owner = { ...user, role: 'admin', full_name: 'Test operator', seller_type: 'owner', is_suspended: false };
const member = { ...owner, id: '22222222-2000-4000-8000-200000000002', role: 'registered', full_name: 'Test member' };

export const properties = ['Garden home', 'Terrace home', 'Hillside home'].map((title, index) => ({
  id: `33333333-3000-4000-8000-30000000000${index + 1}`, title, description: 'Fictional test listing.',
  slug: `test-home-${index}`, property_category: 'apartment', seller_type: 'owner', transaction_type: 'buy',
  price: 8200000 + 100000 * index, currency: 'INR', status: 'published', is_negotiable: false,
  is_verified: false, is_featured: false, views_count: 1, created_at: '2026-01-01', updated_at: '2026-01-01',
  location: { latitude: 18.56, longitude: 73.81, approx_latitude: 18.56, approx_longitude: 73.81,
    city: 'Pune', state: 'Maharashtra', locality: 'Aundh', pin_code: '411007', hide_exact_address: true },
  attributes: { area_unit: 'sq_ft', carpet_area: 850, bedrooms: 2 + index, bathrooms: 1, amenities: [] },
  media: [],
}));

export async function startFixture() {
  const thread = { id: '44444444-4000-4000-8000-400000000001', property_id: properties[0].id, property_title: properties[0].title };
  const notices = [{ id: '55555555-5000-4000-8000-500000000001', kind: 'inquiry', payload: { conversation_id: thread.id }, read_at: null }];
  const messages = [];
  const favorites = new Set();
  const queue = [{ ...properties[1], status: 'pending_review' }];
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const path = url.pathname.split('/').at(-1);
    const send = (data, headers = {}, status = 200) => {
      response.writeHead(status, { 'content-type': 'application/json', ...headers });
      response.end(request.method === 'HEAD' ? undefined : JSON.stringify(data));
    };

    if (url.pathname === '/auth/v1/user') return send(user);
    let body = '';
    for await (const chunk of request) body += chunk;
    const args = body ? JSON.parse(body) : {};

    switch (path) {
      case 'bhoomi_profile': return send(owner);
      case 'bhoomi_search': {
        const ids = args.filters?.ids?.split(',');
        const data = ids ? properties.filter((p) => ids.includes(p.id)) : properties;
        return send({ data, total: data.length });
      }
      case 'bhoomi_listing_detail':
        return send({ data: properties.find((p) => p.id === args.listing_key), versions: [] });
      case 'bhoomi_favorite':
        if (args.saved) favorites.add(args.listing_id);
        else favorites.delete(args.listing_id);
        return send(true);
      case 'favorites': return send([...favorites].map((property_id) => ({ property_id })));
      case 'bhoomi_threads': return send([thread]);
      case 'conversations': return send({ id: thread.id });
      case 'messages': return send(messages);
      case 'bhoomi_send_message': {
        const message = { id: 'sent', sender_id: user.id, body: args.body, created_at: new Date().toISOString() };
        messages.unshift(message);
        return send(message);
      }
      case 'notifications':
        return send(notices, { 'content-range': `0-0/${notices.filter((notice) => !notice.read_at).length}` });
      case 'bhoomi_mark_notification':
        notices[0].read_at = new Date().toISOString();
        return send(true);
      case 'bhoomi_managed_listings': return send(queue);
      case 'bhoomi_change_status': return send(queue.pop() ?? false);
      case 'bhoomi_admin_data': return send(args.dataset === 'users' ? [owner, member] : []);
      case 'bhoomi_suspend':
        member.is_suspended = args.suspended;
        return send(true);
      default: return send([]);
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    receiveMessage() {
      messages.unshift({ id: 'incoming', sender_id: member.id, body: 'Incoming test reply', created_at: new Date().toISOString() });
    },
    close() { server.closeAllConnections(); server.close(); },
  };
}
