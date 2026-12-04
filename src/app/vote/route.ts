import { targets } from '@/config/site';
import { redirect302 } from '@/server/redirect';

/** /vote: OctBot's vote page on top.gg. */
export const dynamic = 'force-dynamic';

export function GET() {
  return redirect302(targets.vote);
}
