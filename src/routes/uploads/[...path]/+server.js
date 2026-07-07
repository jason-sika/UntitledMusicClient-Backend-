import { error } from '@sveltejs/kit';
import path from 'node:path';

const UPLOAD_ROOT = '/home/sika/Documents/server/UMC/umc-server/uploads';

export async function GET({ params }) {
  const filepath = path.join(UPLOAD_ROOT, params.path);

  if (!filepath.startsWith(UPLOAD_ROOT)) {
    throw error(403, 'Forbidden');
  }

  const file = Bun.file(filepath);
  const exists = await file.exists();
  if (!exists) {
    throw error(404, 'Not found');
  }

  return new Response(file);
}
