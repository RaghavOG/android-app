import { fail, ownerOf } from '@/server/auth';
import { read, remove, storageKind, write } from '@/server/store';

/** 4 MB of file, after base64 encoding and the JSON around it. */
const MAX_BYTES = 5_500_000;

async function authorize(request: Request) {
  if (storageKind === 'none') return fail(503, 'The server has no database configured.');
  return (await ownerOf(request)) ?? fail(401, 'Invalid backup code.');
}

const idOf = (request: Request) => new URL(request.url).searchParams.get('id')?.match(/^[\w-]{1,64}$/)?.[0];

export async function POST(request: Request) {
  const owner = await authorize(request);
  if (owner instanceof Response) return owner;
  const text = await request.text();
  if (text.length > MAX_BYTES) return fail(413, 'File is too large.');
  let body: { name?: unknown; mimeType?: unknown; data?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, 'Request is not valid JSON.');
  }
  if (typeof body?.name !== 'string' || typeof body.data !== 'string') return fail(400, 'A name and data are required.');
  const id = crypto.randomUUID();
  await write(`file:${owner}:${id}`, text);
  return Response.json({ id });
}

export async function GET(request: Request) {
  const owner = await authorize(request);
  if (owner instanceof Response) return owner;
  const id = idOf(request);
  const value = id ? await read(`file:${owner}:${id}`) : null;
  if (!value) return fail(404, 'File not found.');
  return new Response(value, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

export async function DELETE(request: Request) {
  const owner = await authorize(request);
  if (owner instanceof Response) return owner;
  const id = idOf(request);
  if (id) await remove(`file:${owner}:${id}`);
  return Response.json({ ok: true });
}
