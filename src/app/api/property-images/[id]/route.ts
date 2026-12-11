import { ApiError, database, found, route, rpc } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  const image_id = id.parse((await context.params).id);
  const path = found(await rpc('bhoomi_image_path', { image_id }, 'public'));
  const db = await database();
  const result = await db.storage.from('property-images').download(path);
  if (result.error || !result.data) throw new ApiError(404, 'Image not found.');
  const type = result.data.type;
  if (!['image/jpeg','image/png','image/webp'].includes(type)) throw new ApiError(404, 'Image not found.');
  return new Response(result.data, { headers: {
    'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store',
  }});
});
