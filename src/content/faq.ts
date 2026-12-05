import { features, site } from '@/config/site';

export interface Faq {
  q: string;
  a: string;
}

export function faqs(): Faq[] {
  const ttsLive = features.tts === 'live';
  return [
    {
      q: 'Is OctBot free?',
      a: 'Yes. Every game, reward and command is free. Premium is coming soon, and it will never sell coins, crates, better odds or casino chances.',
    },
    {
      q: 'Are the coins real money?',
      a: 'No. Coins and items are part of the game only. They have no real-world value and can’t be bought, sold or cashed out. The casino uses game coins only.',
    },
    {
      q: 'Will Premium be pay-to-win?',
      a: 'No. Premium never sells coins, crates, better odds or casino chances, and you can’t buy your way up the leaderboards.',
    },
    {
      q: 'Can I turn gambling off in my server?',
      a: 'Yes. Admins can close the casino with /settings or on the web dashboard.',
    },
    ttsLive
      ? {
          q: 'Does OctBot read my messages?',
          a: 'Only for text-to-speech, and only while you’re in the voice channel with OctBot. To speak a message, its text goes to a text-to-speech service and comes back as audio; OctBot doesn’t store it. You can opt out with /tts me. The Privacy Policy has the details.',
        }
      : {
          q: 'Does OctBot read my messages?',
          a: 'Not the text of your chat. OctBot only notices that you sent a message (for chat XP and drops) and who you mentioned (to point out AFK members). Text-to-speech is coming soon: when a server turns it on, it reads messages aloud in its voice channel and throws each one away straight after. The Privacy Policy has the details.',
        },
    {
      q: 'I played the original OctBot. Is my stuff back?',
      a: 'Active players from the original bot had their profiles brought over, and veterans got exclusive Veteran, Elite or Founder badges.',
    },
    {
      q: 'How do I delete my data?',
      a: `Email ${site.email} with your Discord user ID, and your profile, logs, server levels and karaoke records are deleted within 30 days. We can send you a copy of them first.`,
    },
  ];
}
