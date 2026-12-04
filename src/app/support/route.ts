import { targets } from '@/config/site';
import { redirect302 } from '@/server/redirect';

/** /support: the support server's invite. */
export const dynamic = 'force-dynamic';

export function GET() {
  return redirect302(targets.support);
}
