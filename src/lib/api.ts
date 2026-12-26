/**
 * Where the API routes live. In development an empty base means "the dev server";
 * a release build needs EXPO_PUBLIC_API_URL set to the deployed server.
 */
// `||` so that an empty variable, as CI passes when none is set, counts as unset.
const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') || (__DEV__ ? '' : null);

export const apiConfigured = base !== null;

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (base === null) throw new Error('No server is set up for this build.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(`${base}${path}`, { ...init, signal: controller.signal });
    const body = await response.json().catch(() => null);
    if (!response.ok || body === null) throw new ApiError(body?.error ?? `Server error (${response.status}).`);
    return body as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error('Could not reach the server. Check your connection.');
  } finally {
    clearTimeout(timeout);
  }
}

class ApiError extends Error {}
