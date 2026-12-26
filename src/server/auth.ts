const CODE = /^Bearer ([A-HJ-NP-Z2-9]{24})$/;

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Identifies a caller by a hash of their backup code, so the code itself is never stored. */
export async function ownerOf(request: Request) {
  const code = request.headers.get('authorization')?.match(CODE)?.[1];
  if (!code) return null;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}
