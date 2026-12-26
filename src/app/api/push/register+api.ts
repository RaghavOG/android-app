import { fail, ownerOf } from '@/server/auth';
import { PUSH_TOKEN, register } from '@/server/push';
import { storageKind } from '@/server/store';

export async function POST(request: Request) {
  if (storageKind === 'none') return fail(503, 'The server has no database configured.');
  const owner = await ownerOf(request);
  if (!owner) return fail(401, 'Invalid backup code.');
  const { token } = (await request.json().catch(() => ({}))) as { token?: unknown };
  if (typeof token !== 'string' || !PUSH_TOKEN.test(token)) return fail(400, 'Invalid push token.');
  await register(owner, token);
  return Response.json({ ok: true });
}
