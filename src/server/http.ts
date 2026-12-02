import 'server-only';

/** A redirect within the site. Relative, so it never depends on the Host header. */
export function seeOther(path: string, extraHeaders: Record<string, string> = {}): Response {
  return new Response(null, { status: 303, headers: { location: path, 'cache-control': 'no-store', ...extraHeaders } });
}

/** A Set-Cookie header for one of our `__Host-` cookies. maxAge 0 deletes it. */
export function cookieHeader(name: string, value: string, maxAge: number): string {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}
