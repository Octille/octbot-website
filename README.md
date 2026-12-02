# octbot.xyz

The OctBot website: the public pages now, a dashboard for server admins later. Plan and decisions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The bot itself is in [Octille/oct-bot-updated](https://github.com/Octille/oct-bot-updated).

```
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm run build        # what CI runs
npm run sync-legal   # copy Terms and Privacy from ../bot/docs (their source) after either changes
```

## Where things are

- `src/config/site.ts`: links and switches.
  - `features.tts`: `'soon'` now, `'live'` once text-to-speech is out.
  - `heroBadges`: the dated sticker above the logo.
  - `winter`: the winter event's dates.
- `src/content/`:
  - the command list (keep it in step with the bot's `src/commands`);
  - the FAQ;
  - the ticker examples;
  - the legal Markdown (copied, don't edit here).
- `src/components/`: one file per section of the home page.
- `public/`: icons from the bot's `assets/icons`, plus the logo, avatars and rank card.

The home page is static but re-rendered hourly, so date-based content (the winter badge and `/winter`) turns off by itself on 2 January.

## Deploying

Every push to `main` builds `ghcr.io/octille/octbot-website:latest` (and `:sha-<commit>`). On the VM it runs as the `website` service in the bot's `docker-compose.yml`, behind Caddy. To update, run `sh deploy/update-website.sh` in the bot repo.
