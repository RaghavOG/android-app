import { storageKind } from '@/server/store';

export function GET() {
  return Response.json({ ok: true, storage: storageKind });
}
