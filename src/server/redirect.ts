/** A temporary redirect (302) that's never cached, so a short link's target can change any time. Nothing is logged. */
export const redirect302 = (location: string) => new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store' } });
