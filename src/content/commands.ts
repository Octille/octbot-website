import { features, isWinterListed } from '@/config/site';

/**
 * The commands on the home page and /commands. Checked against the bot's live global commands on
 * 2026-12-02; `npm run check-commands` compares this file with ../bot/src/commands. Commands marked
 * `more` only show on /commands (the home page keeps the shorter list). Owner tools (/eco) are left out.
 */

export interface Command {
  name: string;
  desc: string;
  /** Only on the full /commands page. */
  more?: boolean;
}

export interface CommandCategory {
  id: string;
  label: string;
  icon: string;
  cmds: Command[];
}

/** The home page's list (`full`: everything, for /commands). Empty categories are dropped. */
export function commandCategories(now: Date, { full = false } = {}): CommandCategory[] {
  const ttsLive = features.tts === 'live';
  const all: CommandCategory[] = [
    {
      id: 'economy',
      label: 'Economy',
      icon: '/icons/currency.brand.png',
      cmds: [
        { name: '/menu', desc: 'Your menu: what you can do right now' },
        { name: '/work', desc: 'Work a shift with a quick minigame' },
        { name: '/mine', desc: 'Pick a tunnel and mine for ore' },
        { name: '/fish', desc: 'Catch fish for your Fishdex' },
        { name: '/hunt', desc: 'Something bursts out of a bush. Be quick' },
        { name: '/dig', desc: 'Dig a plot for buried treasure' },
        { name: '/beg', desc: 'Ask strangers for spare coins' },
        { name: '/search', desc: 'Search one of three spots for loot' },
        { name: '/crime', desc: 'High risk, high reward. Mind the jail' },
        { name: '/shop', desc: 'Tools, crates, deals and cosmetics' },
        { name: '/craft', desc: 'Make tools, consumables and cosmetics from materials' },
        { name: '/map', desc: 'Oct’s Island: your areas, what opens the next one, and a shortcut to go there' },
        { name: '/adventure', desc: 'A short adventure in one of your open areas, with a townsperson as your guide' },
        { name: '/garden', desc: 'Plant seeds, water and harvest crops (they grow while you’re away)' },
        { name: '/inventory', desc: 'Your items, tools and crates' },
        { name: '/business', desc: 'Hire workers and managers' },
        { name: '/pet', desc: 'A pet with perks' },
        { name: '/daily', desc: 'Your daily reward and streak' },
        { name: '/weekly', desc: 'A bigger reward once a week' },
        { name: '/quests', desc: 'Daily and weekly goals' },
        { name: '/vote', desc: 'Vote on top.gg for a Vote Crate' },
        { name: '/balance', desc: 'Your wallet, bank and adventurer level', more: true },
        { name: '/bank', desc: 'Move coins between your wallet and bank', more: true },
        { name: '/job', desc: 'See jobs and switch to a new one', more: true },
        { name: '/tools', desc: 'Buy, upgrade and repair your tools', more: true },
        { name: '/buy', desc: 'Buy from the shop', more: true },
        { name: '/sell', desc: 'Sell items for coins', more: true },
        { name: '/use', desc: 'Use a consumable or open a crate', more: true },
        { name: '/iteminfo', desc: 'Details about an item', more: true },
        { name: '/streak', desc: 'Your daily streak calendar', more: true },
        { name: '/bail', desc: 'Pay to get out of jail early', more: true },
      ],
    },
    {
      id: 'levels',
      label: 'Levels and events',
      icon: '/icons/rank.brand.png',
      cmds: [
        { name: '/rank', desc: 'Your rank card for this server' },
        { name: '/profile', desc: 'Your profile card' },
        { name: '/achievements', desc: 'All of them, some hidden' },
        { name: '/prestige', desc: 'Reset for permanent perks' },
        { name: '/leaderboard', desc: 'Server and global boards' },
        { name: '/season', desc: 'This month’s season' },
        { name: '/fishdex', desc: 'Every fish you’ve caught' },
        { name: '/collection', desc: 'Your collection book: every fish, animal, gem and treasure you’ve found' },
        { name: '/raid', desc: 'This week’s boss raid' },
        { name: '/cosmetics', desc: 'Equip titles, badges, themes and card styles', more: true },
        ...(isWinterListed(now) ? [{ name: '/winter', desc: 'The winter event and its snowflake shop' }] : []),
      ],
    },
    {
      id: 'social',
      label: 'Social',
      icon: '/icons/rob.brand.png',
      cmds: [
        { name: '/rob', desc: 'Try to steal from another player' },
        { name: '/heist', desc: 'Team up and crack the vault' },
        { name: '/duel', desc: 'Fastest reaction wins' },
        { name: '/trade', desc: 'Swap items and coins safely' },
        { name: '/give', desc: 'Send coins to a friend' },
        { name: '/gift', desc: 'Send an item to a friend' },
      ],
    },
    {
      id: 'casino',
      label: 'Casino',
      icon: '/icons/casino.brand.png',
      cmds: [
        { name: '/casino', desc: 'Every game in one place' },
        { name: '/blackjack', desc: 'Beat the dealer to 21' },
        { name: '/slots', desc: 'Spin the reels' },
        { name: '/roulette', desc: 'Red, black or a number' },
        { name: '/coinflip', desc: 'Heads or tails' },
        { name: '/highlow', desc: 'Higher or lower?' },
        { name: '/crash', desc: 'Cash out before it crashes' },
      ],
    },
    {
      id: 'music',
      label: ttsLive ? 'Music and TTS' : 'Music',
      icon: '/icons/music.brand.png',
      cmds: [
        { name: '/play', desc: 'Search a song or paste a link' },
        { name: '/music', desc: 'Pause, skip, replay, move songs, autoplay and the queue' },
        { name: '/lyrics', desc: 'Lyrics for a song, or the one that’s playing' },
        { name: '/karaoke', desc: 'Start karaoke in your voice channel: sign up, sing, vote' },
        { name: '/leave', desc: 'Stop the music and leave the call' },
        ...(ttsLive
          ? [
              { name: '/join', desc: 'Bring OctBot into the call to read chat aloud' },
              { name: '/tts', desc: 'Text-to-speech in your voice channel' },
            ]
          : []),
      ],
    },
    {
      id: 'server',
      label: 'Server',
      icon: '/icons/moderation.brand.png',
      cmds: [
        { name: '/settings', desc: 'One dashboard for admins' },
        { name: '/dashboard', desc: 'The web dashboard: settings and music from your browser' },
        { name: '/rolepanel', desc: 'Buttons or a menu for roles' },
        { name: '/levels', desc: 'Level rewards and XP settings' },
        { name: '/ban', desc: 'Ban a member' },
        { name: '/kick', desc: 'Kick a member' },
        { name: '/timeout', desc: 'Time a member out' },
        { name: '/purge', desc: 'Clear recent messages' },
        { name: '/warn', desc: 'Give a warning' },
        { name: '/warnings', desc: 'See or remove someone’s warnings', more: true },
        { name: '/unban', desc: 'Lift a ban', more: true },
        { name: '/untimeout', desc: 'End a timeout early', more: true },
        { name: '/afk', desc: 'Set an AFK note' },
        { name: '/serverinfo', desc: 'About this server' },
        { name: '/userinfo', desc: 'About a member' },
        { name: '/feedback', desc: 'Report a bug or suggest something' },
        { name: '/avatar', desc: 'Someone’s avatar in full size', more: true },
        { name: '/help', desc: 'Every command, by category', more: true },
        { name: '/ping', desc: 'Check the bot’s latency', more: true },
      ],
    },
  ];
  return all
    .map((c) => ({ ...c, cmds: full ? c.cmds : c.cmds.filter((x) => !x.more) }))
    .filter((c) => c.cmds.length);
}
