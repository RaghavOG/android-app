/**
 * Server-only key/value storage for API routes. Uses Upstash Redis over its REST API when
 * configured. Without it, development keeps data in memory and production refuses to pretend.
 */
// Kept on globalThis because the dev server re-evaluates modules between requests.
const globals = globalThis as { nexusMemory?: Map<string, string> };
const memory = (globals.nexusMemory ??= new Map<string, string>());

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

export const storageKind = url && token ? 'database' : process.env.NODE_ENV === 'production' ? 'none' : 'memory';

async function command(args: string[]) {
  const response = await fetch(url!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`Database request failed: ${response.status}`);
  return ((await response.json()) as { result: string | null }).result;
}

export async function read(key: string) {
  return storageKind === 'database' ? command(['GET', key]) : (memory.get(key) ?? null);
}

export async function remove(key: string) {
  if (storageKind === 'database') await command(['DEL', key]);
  else memory.delete(key);
}

export async function write(key: string, value: string) {
  if (storageKind === 'database') await command(['SET', key, value]);
  else memory.set(key, value);
}
