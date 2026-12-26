import { fail, ownerOf } from '@/server/auth';
import { read, storageKind, write } from '@/server/store';

const MAX_BYTES = 500_000;

export async function GET(request: Request) {
  if (storageKind === 'none') return fail(503, 'The server has no database configured.');
  const owner = await ownerOf(request);
  if (!owner) return fail(401, 'Invalid backup code.');
  const key = `backup:${owner}`;
  const value = await read(key);
  if (!value) return fail(404, 'No backup found for this code.');
  return new Response(value, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request) {
  if (storageKind === 'none') return fail(503, 'The server has no database configured.');
  const owner = await ownerOf(request);
  if (!owner) return fail(401, 'Invalid backup code.');
  const key = `backup:${owner}`;
  const body = await request.text();
  if (new TextEncoder().encode(body).length > MAX_BYTES) return fail(413, 'Backup is too large.');
  try {
    JSON.parse(body);
  } catch {
    return fail(400, 'Backup is not valid JSON.');
  }
  await write(key, body);
  return Response.json({ ok: true });
}
