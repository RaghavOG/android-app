import { read, write } from './store';

const EVERYONE = 'push:all';
export const PUSH_TOKEN = /^Expo(nent)?PushToken\[[^\]]{1,200}\]$/;

export async function tokensFor(owner: string | 'all'): Promise<string[]> {
  return JSON.parse((await read(owner === 'all' ? EVERYONE : `push:${owner}`)) ?? '[]');
}

export async function register(owner: string, token: string) {
  for (const key of [`push:${owner}`, EVERYONE]) {
    const tokens: string[] = JSON.parse((await read(key)) ?? '[]');
    if (!tokens.includes(token)) await write(key, JSON.stringify([...tokens, token].slice(-500)));
  }
}

export type PushMessage = { title: string; body: string; url?: string };

/** Delivers through Expo's push service, which accepts at most 100 messages per request. */
export async function sendPush(tokens: string[], { title, body, url }: PushMessage) {
  let accepted = 0;
  const errors: string[] = [];
  for (let start = 0; start < tokens.length; start += 100) {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(
        tokens.slice(start, start + 100).map((to) => ({ to, title, body, data: { url }, sound: 'default' })),
      ),
    });
    const result = (await response.json()) as { data?: { status: string; message?: string }[] };
    if (!response.ok || !result.data) throw new Error(`Push service failed: ${response.status}`);
    for (const ticket of result.data) {
      if (ticket.status === 'ok') accepted += 1;
      else if (ticket.message) errors.push(ticket.message);
    }
  }
  return { accepted, errors };
}
