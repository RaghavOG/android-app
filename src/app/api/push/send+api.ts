import { fail, ownerOf } from '@/server/auth';
import { sendPush, tokensFor } from '@/server/push';
import { storageKind } from '@/server/store';

/**
 * Two callers: the app, which may only notify its own devices, and you (a script or cron job),
 * who may notify every registered device by sending the PUSH_ADMIN_SECRET header.
 */
export async function POST(request: Request) {
  if (storageKind === 'none') return fail(503, 'The server has no database configured.');
  const secret = process.env.PUSH_ADMIN_SECRET;
  const isAdmin = !!secret && request.headers.get('x-admin-secret') === secret;
  const owner = isAdmin ? 'all' : await ownerOf(request);
  if (!owner) return fail(401, 'Not allowed to send notifications.');

  const { title, body, url } = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof title !== 'string' || typeof body !== 'string' || !title || title.length > 100 || body.length > 500) {
    return fail(400, 'A title and body are required.');
  }
  const tokens = await tokensFor(owner);
  if (!tokens.length) return fail(404, 'No devices are registered.');
  return Response.json(await sendPush(tokens, { title, body, url: typeof url === 'string' ? url : undefined }));
}
