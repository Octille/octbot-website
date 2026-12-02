# octbot.xyz: Architecture

Status: **approved 2026-12-02** (answers in §8). Phase 1 is built; it goes live once the bot-repo changes in §2 are approved and DNS is set.

The site for OctBot (the bot lives in `../bot`, github.com/Octille/oct-bot-updated). It covers three things:

1. the public site;
2. a dashboard for server admins;
3. later, premium payments.

`octbot-site-design.dc.html` is the approved design for the public pages.

## 1. Shape

- **One Next.js app** (App Router, TypeScript, `output: 'standalone'`) in a new **public** repo `Octille/octbot-website`. The public pages and `/dashboard` are in the same app.
- **No secrets in the repo**, since it's public. Only `.env.example` is committed. Real values live in the VM's `.env`, next to the bot's.
- **The website never touches MongoDB.** The browser talks only to the Next.js server. The Next.js server talks to an internal API inside the bot process. The bot already owns the database, the Discord connection and the settings rules (§3).

```
browser ──https──► Caddy ──► website (Next.js) ──internal Docker network──► bot process
                    │                                 (HMAC-signed)         ├─ dashboard API (new, port 8094, not public)
                    └──► bot:8093 (/topgg, /health)                         ├─ discord.js cache + REST
                                                                            └─ MongoDB Atlas
```

Folder layout:

```
octbot-website/
  src/app/                 (public)/ page.tsx, privacy/, terms/; dashboard/; api/auth/...
  src/components/          sections of the landing page (hero, demo, game, commands, ...)
  src/content/             commands list, FAQ, ticker examples, legal/*.md (copied, §6)
  src/config/site.ts       feature flags and links (tts, dashboard, premium, invite URL)
  src/server/              bot API client (HMAC), session helpers, rate limiter (dashboard phases)
  public/                  icons and fonts copied from ../bot/assets
  Dockerfile, .github/workflows/ (typecheck, lint, build; push image to GHCR)
```

## 2. Hosting

| | Google Cloud VM (next to the bot) | Vercel |
|---|---|---|
| Cost | $0 extra; the VM, static IP and Caddy already exist | Hobby is free but **non-commercial personal use only**, so premium (phase 4) needs Pro at $20/month per member |
| https | Caddy already gets Let's Encrypt certificates for `api.octbot.xyz`; add `octbot.xyz` and `www` | Automatic |
| Dashboard API | Reached over the internal Docker network and never public | Needs a public, authenticated bot API on `api.octbot.xyz`, a bigger attack surface |
| Load on the bot | Shares an e2-medium (2 shared vCPUs, 4 GB) with the bot, Lavalink, TTS and yt-cipher | None |
| Speed | One region (Toronto) | Global CDN |
| Ops | We deploy and watch it | Push to deploy |

**Recommendation: the VM.**
- It's free and allows commercial use.
- The dashboard API never has to face the internet.
- Caddy already runs there.

The two VM risks and how we handle them:

- **Memory.** The site runs with `mem_limit: 256m` (a standalone Next.js server idles at about 80–150 MB).
  - The **Docker image is built in GitHub Actions**, never on the VM: a Next.js build needs over 1 GB.
  - The VM only pulls `ghcr.io/octille/octbot-website:<sha>`.
  - Before going live, the owner checks headroom (my SSH check was blocked):
    ```
    gcloud compute ssh sainigurkirat111@octbot --command "free -m; docker stats --no-stream"
    ```
  - If free memory is under ~500 MB while music plays, we move the public pages to a static export on Cloudflare Pages (free, commercial use allowed) and keep only the dashboard on the VM.
- **Speed.** The public pages are fully static (pre-rendered at build). Caddy serves them with gzip/zstd and long cache headers for hashed assets. One region is fine for a page this size.

### Wiring the two repos on the VM

Caddy and its config live in the **bot** repo, so going live needs a small bot-repo change:

- **`docker-compose.yml`:**
  - Add a `website` service with `image: ghcr.io/octille/octbot-website:${WEBSITE_TAG:-latest}`, `mem_limit: 256m` and `restart: unless-stopped`. The image has its own health check.
  - No ports published.
  - Phase 1 uses the compose project's default network, which Caddy is already on.
  - Phase 2 adds a `web` network shared by `caddy`, `website` and `bot`, and the bot's dashboard API listens only there.
  - **Memory (measured 2026-12-02):** 3.9 GB total, 2.1 GB available, no swap. The site uses about 42 MB in a 256 MB cap.
  - Before going live, also add:
    - a 2 GB swap file (persistent, `vm.swappiness=10`);
    - a container memory limit on Lavalink (its heap is already `-Xmx512m`) and on yt-cipher.
- **`deploy/Caddyfile`:** add `octbot.xyz` (`reverse_proxy website:3000`) and `www.octbot.xyz` (`redir https://octbot.xyz{uri} permanent`). **The apex is canonical.** Add security headers: HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`, and a CSP set by Next.js.
- **`deploy/update-website.sh`:** pull the new tag, then `docker compose up -d website`. Rollback is the same with the previous `WEBSITE_TAG`.

The website repo's CI builds and pushes the image on every push to `main`. Deploying is a manual run of the script, matching how the bot deploys today.

## 3. Dashboard

### Login (Discord OAuth2)
- Authorization code flow with **`state` and PKCE**. Scopes: `identify guilds` (no email, no `guilds.members.read`).
- The callback exchanges the code on the server and reads `/users/@me` and `/users/@me/guilds`. It then creates a session.
- **No Discord token is kept** (changed 2026-12-02, phase 2). The callback reads who you are and which servers you manage, then **revokes the token** at once. The candidate server IDs are stored with the session, and the list refreshes when you sign in again ("Missing a server? Sign in again").

### Testing allowlist (phase 2 rollout)
- `DASHBOARD_ALLOWED_USERS` in `website.env` (comma-separated Discord user IDs). While it's set:
  - only those users can sign in, and everyone else sees "coming soon";
  - a session whose user is no longer listed counts as signed out.
- Removing the line opens the dashboard to everyone.

### Sessions
- Stored by the bot API in a Mongo collection `dashboard_sessions`:
  - session id, stored **hashed** (SHA-256 of a 32-byte random id);
  - Discord user id, username and avatar;
  - the IDs of the servers you could manage at login (owner, Administrator or Manage Server by Discord's word; only a candidate list, never trusted on its own);
  - CSRF token;
  - created and last-seen times.
- A TTL index expires sessions after **7 days** (absolute) or **24 hours idle**. "Log out" and "Log out everywhere" delete them.
- Cookie: `__Host-octbot_session`, `HttpOnly; Secure; SameSite=Lax; Path=/`. It holds only the random id.

### Server picker
- Built from the candidate server IDs in the session. The bot answers with the ones where it's a member **and** a live check finds Manage Server (below).
- Servers without OctBot get one "Add OctBot" link under the list (no per-server list in phase 2).
- **The picker is never used to authorize anything** (the OAuth list can be stale).

### Permission re-check on every request
Every dashboard API call carries the **session id** (and a `guildId`). The bot looks up the session itself and takes the user from it, so the website can never ask on behalf of someone else. It then checks live, **on every request (reads and writes), before doing anything**:

- The bot is still in the guild (its gateway cache).
- It fetches that one member over REST (`guild.members.fetch({ user, force: true })`). This needs no privileged intent, which keeps PLAN §7.7.
- It computes permissions: owner, Administrator or Manage Server (`member.permissions.has(ManageGuild)` covers all three).
- Until the bot is connected to Discord after a restart, the API answers 503 and the website shows "OctBot is restarting" (you stay signed in).
- If the user has lost access, the website drops the server from the picker and shows "you no longer manage this server".

### Settings API (inside the bot process)
- A small HTTP server in the bot on `0.0.0.0:8094`, reachable only on the `web` Docker network. **Not** added to Caddy.
- Every request is signed with HMAC-SHA256 using `DASHBOARD_API_SECRET`. The signature covers method, path, timestamp and body, and the timestamp must be within ±60 s.
- The bot uses the same helpers as `/settings`, so the two always agree:
  - **Phase 3 first refactors the bot.** The rules in `src/components/settings.ts` move into `src/services/guildSettings.ts`, one typed mutation per setting. Examples: the channel must belong to the guild and the bot must be able to post there; reward roles must be below the bot's top role; at most `MAX_REWARD_ROLES`; `perHour` within bounds. Inputs are validated with zod.
  - `/settings` buttons and the API both call these functions.
  - Running in the same process means the in-memory caches (`services/gambling.ts` `enabledCache`, `services/levels.ts` `settingsCache`) are cleared by the same code path.
- Endpoints (all JSON):
  - `POST /internal/sessions`, `/internal/sessions/lookup`, `/internal/sessions/delete` (one or "everywhere")
  - `POST /internal/guilds`: the picker (servers you can manage, checked live)
  - `POST /internal/guilds/settings`: one server's settings, with names for the channels and roles they mention (phase 3 adds the full lists for pickers)
  - `PATCH /internal/guilds/:id/settings`: a list of changes plus the `updatedAt` the user saw. If someone changed the settings meanwhile, it returns **409** and the page reloads with the new values.
- The website shows the same sections as `/settings`: Economy (casino on/off), Events (drops, events channel), Levels (announce, rewards, no-XP channels, multipliers, double XP), Music and TTS, and Moderation (mod-log channel and categories).
- Phase 2 shows them read-only; phase 3 makes them editable.

### CSRF
- `SameSite=Lax` cookie. Every non-GET request must have an `Origin` header equal to `https://octbot.xyz`.
- It must also carry the session's CSRF token in an `X-CSRF-Token` header (or as a Server Action argument). Mutations accept only `application/json`.

### Rate limits
In-memory token buckets (one website instance, one bot process):

| Where | Limit |
|---|---|
| `/api/auth/*` | 10/min per IP |
| Dashboard reads | 60/min per user |
| Writes | 20/min per user and 60/min per guild |
| Bot API | 120/min overall, as a backstop |

- The client IP is taken from `X-Forwarded-For` **only as set by Caddy** (same approach as the bot's top.gg webhook).
- IPs are used only for rate limiting, held in memory and never stored.
- A 429 shows "slow down, try again in a minute".

### Audit log
- Every successful write adds a row to `dashboard_audit`: time, guild id, user id, setting, old value and new value. Rows are kept **180 days** (TTL index).
- No IPs or tokens are stored.
- It's also posted to the server's mod-log channel when one is set, for example "`@oct` changed **Casino games** from on to off (dashboard)".
- The dashboard shows a "Recent changes" list per server (last 50).
- `/settings` changes get the same rows, so the log is complete.

### Privacy
Phase 2 collects new data:
- the OAuth identity;
- the list of servers you're in (held in memory only, not stored);
- sessions;
- audit rows.

**`docs/PRIVACY.md` in the bot repo must be updated before phase 2 ships**, and copied as in §6.

## 4. Payments (phase 4, later; gated on the questions in §8)

### Rules we must follow
- **PLAN.md §10 (bot repo):**
  - Premium never sells coins, crates, crate or drop odds, or casino chances.
  - It is never pushed in DMs and never uses time-limited pressure.
  - Every perk is checked through `isPremium()` / `isPremiumServer()` in `src/services/premium.ts`.
  - Veteran and event items are never sold.
- **Copy and Option B:** the site promise "Premium never sells coins, crates, better odds or casino chances" holds under both §10 options.
  - The design's line "Premium adds cosmetics and convenience only" is only true under **Option A**. Option B adds +10% activity coins and +15% XP.
  - Until the owner picks, phase 1 shows only the "never sells…" promise and drops the "cosmetics and convenience only" claim.
- **Discord monetization rules:**
  - Discord requires apps that sell paid features elsewhere to also offer them through **Premium Apps at the same or lower price** (final pre-tax price) ([Premium Apps required support](https://support-dev.discord.com/hc/en-us/articles/23810643331735)).
  - I couldn't load that page (403), so the wording above is a paraphrase. **Verify before phase 4.**
  - Practically: anything sold on the website must exist as a Premium Apps SKU at a price no higher than the web price.
- **Premium Apps eligibility** ([docs](https://docs.discord.com/developers/monetization/enabling-monetization)):
  - the app is verified and owned by a developer team;
  - the **team owner is at least 18**;
  - the team has verified emails and 2FA;
  - Terms and Privacy links are set;
  - a payout method is set up, and payouts start after the first $100;
  - the team agrees to the Monetization Terms and Developer Policy.
  - The docs say Premium Apps is currently available **only to developers based in the US, EU or UK**, and Canada isn't listed.
  - If the owner is outside those regions, Premium Apps isn't possible yet. Whether web-only sales are then allowed is **unresolved**, and we ask Discord before selling anything.
  - Note that the 2FA requirement conflicts with the earlier decision to skip 2FA on the bot's email.

### How it would work
- **Premium Apps (preferred when eligible):**
  - Discord is the merchant: it handles payment, tax, refunds and parental controls.
  - The bot reads entitlements from interactions and the entitlements API, inside `premium.ts`.
  - The website only links to the store page and shows the user's status.
- **Stripe (web):**
  - Checkout or Billing subscriptions, and the webhook (`/api/stripe/webhook`) verifies Stripe's signature.
  - The webhook forwards a signed grant to the bot API, which writes `premium_grants` (user or guild, SKU, period end, Stripe ids). `premium.ts` checks it alongside Discord entitlements.
  - The Stripe account holder must be 18+ in a Stripe-supported country.
  - We collect sales tax and VAT ourselves (Stripe Tax), or use a merchant of record (Paddle or Lemon Squeezy) instead.
  - Web checkout states that buyers under the age of majority need a parent's permission. The Terms must cover refunds and cancellation.
- Either way: a pricing page, a "manage subscription" link, receipts by email (Stripe) or Discord, and no prices shown inside the bot except on `/premium`.

## 5. Phases

| Phase | What ships | Done when |
|---|---|---|
| **1. Public site** | Landing page from the design, `/privacy`, `/terms`, 404, OG image and favicon, Caddy and DNS | `https://octbot.xyz` serves the page, `www` redirects, Lighthouse ≥ 90 on mobile, no console errors |
| **2. Dashboard read-only** | Discord login, server picker, every `/settings` section shown read-only, sessions, rate limits, bot API (read endpoints) | Login and logout work; a non-manager can't see a server by changing the URL; the privacy policy is updated |
| **3. Dashboard editing** | Settings refactor in the bot, PATCH endpoint, CSRF, audit log, "Recent changes", mod-log posts | Every `/settings` change is possible on the web; tests cover the shared validator, the permission re-check and the 409 conflict path |
| **4. Payments** | Premium Apps SKUs and/or Stripe, `premium.ts` turned on, pricing page | The questions in §8 are answered; the parity rule is checked against Discord's current text |

## 6. Phase 1 details (so step 2 is mechanical)

### Content fixes to the design
- **TTS "coming soon"** behind `features.tts: 'soon' | 'live'` in `src/config/site.ts`. Flipping it is a one-line change and a deploy. It affects every mention:
  - the hero badge "NEW · text-to-speech is here" (shown only when TTS is live and no dated badge applies);
  - the Music card's "NEW Text-to-speech" tile;
  - the free tier's "Music, TTS and server tools";
  - the commands tab "Music and TTS" and its `/tts` row;
  - the dashboard preview's TTS toggle;
  - the FAQ "Does OctBot read my messages?". While TTS is "soon", the answer is "No. OctBot doesn't read your messages", and the live answer stays in the config for later.
- **No polls:** drop "polls" from the Server tools blurb and `/poll` from the commands list (removed in the bot, PLAN §13.6).
- **Premium:** stays "COMING SOON", with `[PRICE]` replaced by "Coming soon". The promise reads "Premium never sells coins, crates, better odds or casino chances."
  - The "cosmetics and convenience only" line is removed. No commitment to Option A or B.
  - The perk lists are the ones both §10 options share, labelled "Planned perks".
- **Activity ticker:** a visible "Example activity" label, plus `aria-label="Example activity, not live"`. Nothing in it suggests live data.
- **Commands list:** checked against `../bot/src/commands` on 2026-12-02 and kept in `src/content/commands.ts`.
  - Added `/menu`, `/vote`, `/raid`, `/winter` (until Jan 2), `/music` and `/feedback`.
  - Removed `/poll`, plus `/join` and `/tts` until TTS is live.
  - "Levels" became "Levels and events".
- **Dashboard section:** stays "COMING SOON"; the preview is labelled "preview only" as in the design.
- **Assets:** the design's `/_blob/...` images are canvas references. Phase 1 uses real files:
  - icons from `../bot/assets/icons`;
  - the logo, avatars and rank card from `../oct-bot-legal/assets`.
- **Fonts:** the design's fonts (Fredoka, Nunito, JetBrains Mono, Caveat) through `next/font`. They're downloaded at build time and served from octbot.xyz, so visitors never contact Google.
- **Dashboard preview:** shows only toggles that exist in the bot's `GuildSettings`. The design's "Robbing" and "24/7 music" aren't real settings, so they were replaced with voice XP and the song in the channel status.
- **Hero badge:** a config value (`heroBadges` in `src/config/site.ts`). It reads "Winter event: Dec 18 – Jan 2" until 2027-01-02, then shows no badge until TTS goes live. The home page re-renders hourly, so the badge and `/winter` turn off by date.
- **Links:**
  - "Add to Discord" uses the bot's invite URL (`CLIENT_ID` and permissions in config).
  - "Vote" goes to the top.gg page.
  - Contact is `support@octbot.xyz`, plus the support server.
- **Accessibility:**
  - the existing `prefers-reduced-motion` rule;
  - real buttons for the demo picker, tabs and FAQ;
  - visible focus;
  - colour contrast checked against the design's palette.

### Legal pages
- `/privacy` and `/terms` are rendered from Markdown copied from `../bot/docs/PRIVACY.md` and `../bot/docs/TERMS.md` into `src/content/legal/`. An `npm run sync-legal` script does the copy and fixes cross-links (`PRIVACY_POLICY.md` → `/privacy`).
- The bot's `docs/` stays the source. The bot repo's `CLAUDE.md` "Legal pages" rule gains a step: run `sync-legal` in the website and deploy.
- Once the site is live, the developer portal's ToS and Privacy URLs can move to `octbot.xyz/terms` and `/privacy`. The GitHub Pages copy (`oct-bot-legal`) can then redirect, or stay as a mirror.

### DNS (Namecheap, given after the build)
- `octbot.xyz` and `www` have no records today. `api.octbot.xyz` points to `34.0.43.199` (checked with `dig`).
- The records will be `A @ → 34.0.43.199` and `CNAME www → octbot.xyz`.
- Namecheap's default parking records (URL Redirect on `@`, `www` CNAME to `parkingpage.namecheap.com`) must be deleted first.

## 7. Out of scope
- Analytics or tracking scripts. If wanted later: privacy-friendly (Plausible or Umami), no cookies, and listed in the privacy policy.
- Live stats on the site (server count, live ticker). These are possible later through a cached, public, read-only bot endpoint.
- Leaderboards or profiles on the web.

## 8. Decisions (2026-12-02)
1. **Hosting:** the VM. `octbot.xyz` is canonical and `www` redirects. Bot-repo changes are proposed to the owner before they're made.
2. **Premium copy:** "Premium never sells coins, crates, better odds or casino chances", and Premium stays coming soon. No commitment to Option A or B.
3. **Hero badge:** a config value. It shows the winter event until Jan 2. TTS shows as "coming soon" lower on the page, through the TTS switch.
4. **Payments eligibility** (country and age): answered when phase 4 starts.
