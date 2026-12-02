import { Commands } from '@/components/home/Commands';
import { Cta } from '@/components/home/Cta';
import { DashboardPreview } from '@/components/home/DashboardPreview';
import { Events } from '@/components/home/Events';
import { Faq } from '@/components/home/Faq';
import { Fresh } from '@/components/home/Fresh';
import { Hero } from '@/components/home/Hero';
import { Playstyles } from '@/components/home/Playstyles';
import { Premium } from '@/components/home/Premium';
import { ShowOff } from '@/components/home/ShowOff';
import { Ticker } from '@/components/home/Ticker';
import { heroBadge } from '@/config/site';
import { changelog, freshEntries } from '@/content/changelog';
import { commandCategories } from '@/content/commands';
import { faqs } from '@/content/faq';

// Static, but rebuilt every hour so date-based content (the hero badge, the season ticket, /winter,
// changelog entries dated ahead) switches without a deploy
export const revalidate = 3600;

export default function Home() {
  const now = new Date();
  return (
    <>
      <Hero badge={heroBadge(now)} now={now} />
      <Ticker />
      <Playstyles />
      <ShowOff />
      <Events />
      <Commands categories={commandCategories(now)} />
      <DashboardPreview signInLine="Sign in with Discord to set up the servers you manage, and control the music when you're in a voice channel with OctBot." />
      <Premium />
      <Fresh entries={freshEntries(changelog(now))} />
      <Faq items={faqs()} />
      <Cta />
    </>
  );
}
