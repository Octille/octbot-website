import { Commands } from '@/components/Commands';
import { Cta } from '@/components/Cta';
import { DashboardPreview } from '@/components/DashboardPreview';
import { Faq } from '@/components/Faq';
import { Game } from '@/components/Game';
import { Hero } from '@/components/Hero';
import { Premium } from '@/components/Premium';
import { Ticker } from '@/components/Ticker';
import { VoteVets } from '@/components/VoteVets';
import { heroBadge } from '@/config/site';
import { commandCategories } from '@/content/commands';
import { faqs } from '@/content/faq';

// Static, but rebuilt every hour so date-based content (the hero badge, /winter) switches without a deploy
export const revalidate = 3600;

export default function Home() {
  const now = new Date();
  return (
    <>
      <Hero badge={heroBadge(now)} />
      <Ticker />
      <Game />
      <Commands categories={commandCategories(now)} />
      <DashboardPreview />
      <Premium />
      <VoteVets />
      <Faq items={faqs()} />
      <Cta />
    </>
  );
}
