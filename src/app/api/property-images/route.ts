import sharp from 'sharp';
import { z } from 'zod';
import { ApiError, database, readJson, route, rpc, success } from '@/lib/api/http';

const allowed = new Set(['image/jpeg','image/png','image/webp']);

export const POST = route(async (request: Request) => {
  const db = await database('member');
  const type = request.headers.get('content-type') ?? '';
  if (!allowed.has(type) || !request.body) throw new ApiError(415,'Select a JPEG, PNG or WebP image.');
  const max = 4 * 1024 * 1024;
  const bytes = new Uint8Array(max);
  const reader = request.body.getReader();
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > max) { await reader.cancel(); throw new ApiError(413, 'Image is larger than 4 MB.'); }
      bytes.set(value,size);
      size += value.length;
    }
  } finally { reader.releaseLock(); }

  const storage_path = await rpc('bhoomi_upload_path',{ extension:'webp' });
  let image: Buffer;
  try {
    const input = sharp(bytes.subarray(0,size), { limitInputPixels:20_000_000, failOn:'error' });
    const metadata = await input.metadata();
    if (!metadata.format || !allowed.has('image/' + metadata.format)) throw new Error('Unsupported format');
    // Re-encoding omits EXIF, including GPS coordinates and camera metadata.
    image = await input.rotate().resize({ width:2000,height:2000,fit:'inside',withoutEnlargement:true }).webp({ quality:82 }).toBuffer();
  } catch {
    throw new ApiError(415,'The selected image could not be decoded.');
  }
  const result = await db.storage.from('property-images').upload(storage_path,image,{contentType:'image/webp',upsert:false});
  if (result.error) throw new ApiError(400,'Image could not be uploaded.');
  return success({storage_path},201);
});

export const DELETE = route(async (request: Request) => {
  const db = await database('member');
  const { storage_path } = await readJson(
    request,
    z.object({ storage_path: z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp)$/) })
  );
  const { error } = await db.storage.from('property-images').remove([storage_path]);
  if (error) throw new ApiError(400, 'Could not remove image.');
  return success({ removed: true });
});
