import { z } from 'zod';
import { readJson, route, rpc, success } from '@/lib/api/http';

const duplicateSchema = z.object({
  title: z.string().trim().min(1).max(160),
  locality: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(60),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const POST = route(async (request: Request) => {
  const body = await readJson(request, duplicateSchema);
  return success(
    await rpc('bhoomi_lister_duplicate_check', {
      p_title: body.title,
      p_locality: body.locality,
      p_category: body.category,
      p_lat: body.latitude,
      p_lng: body.longitude,
    })
  );
});
