import { route, rpc, success } from '@/lib/api/http';
export const GET = route(async () => success(await rpc('bhoomi_managed_listings', { queue: false })));
