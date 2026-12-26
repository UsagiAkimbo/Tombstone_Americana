# Tombstone: Americana 0.70.3 · putting it online

Solo play needs nothing: open `index.html` (or the claude.ai page) and press **Ride out**.
Online play needs the server. Note: online play does not work from inside the claude.ai page, because
that page is not allowed to open connections to other sites. Host the page yourself (below) or open the
game straight from the server.

## Quickest test: one PC, your home network
1. Install Node 18 or newer.
2. In this folder: `node server/server.js`
3. Open `http://localhost:8080`. Other people on your network open `http://YOUR-PC-IP:8080`.
4. Make a character, press **Play online**. The server field fills in by itself when the page comes from the server.

Characters are saved on the server in `server/data/`. Since 0.70.3 players create an account (username and
password, agreeing to the Terms) and their riders belong to the account, so they can sign in from any browser.
Rider and account names are unique per server.

## Azure App Service: one app sends the page and runs the server (0.70.2)
The simplest public setup: players open `https://<app>.azurewebsites.net`, the page comes from the game server
itself and starts on the Online realm, and nothing else needs hosting.

1. **Code on GitHub.** Make a repository (private is fine) and push this folder to it. `.gitignore` keeps
   `server/data/` (saves) and `node_modules/` out.
2. **Create the Web App.** portal.azure.com > Create a resource > **Web App**.
   - Publish: **Code**. Runtime stack: **Node 22 LTS** (or 20 LTS). Operating system: **Linux**.
   - Region near your players. Pricing plan: **Basic B1** (Free can't keep the server awake and allows 5 connections).
3. **Deployment.** In the new app: Deployment > **Deployment Center** > Source **GitHub** > pick the repository
   and branch > Save. Azure adds a GitHub Actions workflow and deploys on every push.
4. **Settings > Configuration > General settings:** Startup command `node server/server.js`, **Always On: On**,
   Web sockets: On (Linux apps have them on anyway). Save.
5. **Settings > Environment variables > App settings** (then Apply; the app restarts):

| Name | Value | Why |
|---|---|---|
| `DATA_DIR` | `/home/data` | `/home` survives restarts and redeploys on App Service, so saves live there. |
| `TRUST_PROXY` | `1` | Per-player limits and bans see real addresses behind Azure's front end. |
| `ALLOWED_ORIGINS` | `https://<app>.azurewebsites.net` | Only your page may connect. |
| `ADMIN_KEY` | a long random phrase (16+ characters) | Turns on the keeper tools below. Keep it secret. |
| `MAX_CLIENTS` | `120` | One server comfortably holds about 120 in one town. |
| `ANTHROPIC_API_KEY` | an API key from console.anthropic.com | 0.70.3: turns on AI review of reports, chat-filter strikes and appeals. Leave it out and you review cases yourself. |
| `TOS_OPERATOR` | your name or studio name | 0.70.3: who runs the server, shown in the Terms. |
| `TOS_CONTACT` | an email address for players | 0.70.3: where the Terms tell players to write. |
| `TOS_LAW` | e.g. `the State of Arizona, United States` | 0.70.3: the law the Terms name (Arizona if left out). |

   Optional 0.70.3 settings: `AI_MODEL` (default `claude-opus-5-6`), `AI_MAX_PER_HOUR` (default 60 reviews an hour,
   so a flood of reports can't run up the bill), `REQUIRE_LOGIN=0` (lets old rider keys play without an account; leave it out
   for a public server).

   Leave `SERVE_STATIC` and `PORT` unset (Azure sets the port; the server reads it). Azure sets `WEBSITE_SITE_NAME`,
   which the server sees: following Microsoft's advice for Node.js websockets on Linux App Service it then turns
   message compression off (`DEFLATE=1` turns it back on if you want to try it).
   **AI review needs the Anthropic package.** It is listed in `package.json` as optional, so Azure's build installs it when
   it runs `npm install`. If the log says `AI review off` while the key is set, open Development Tools > SSH (or the
   Kudu console) and run `cd /home/site/wwwroot && npm install`, then restart. Claude Opus 5.6 needs your Anthropic
   organization on the standard 30-day data retention; a zero-data-retention organization should set `AI_MODEL=claude-opus-5-5`.
6. **Monitoring > Health check:** path `/healthz`, Save.
7. **Check it.** Open `https://<app>.azurewebsites.net/healthz`: it shows `ok`. (The number of riders and the version are on the keeper's `/admin/status`.)
   Open `https://<app>.azurewebsites.net`, create a rider, **Enter**. Open a second browser to see two riders.
   The log stream (Monitoring > Log stream) shows `server on port ... on Azure, accounts required, AI review on (claude-opus-5-6),
   keeper tools on` and each join. Open `https://<app>.azurewebsites.net/terms.html` and check your name and contact.

A new push restarts the server: everyone is saved first, their pages show "Reconnecting" and come back to the
same rider on the new version by themselves.

## Two hosts: Vercel (page) + Railway or Azure (server)
`vercel.json` allows connections to `wss://*.up.railway.app` and `wss://*.azurewebsites.net`. With the server on
Azure, set `SERVE_STATIC=0` there, put `wss://<app>.azurewebsites.net` (and `realm: 'online'`) in `config.js`, and
your Vercel address in `ALLOWED_ORIGINS`. The Railway steps below work the same way.

### 1. Repository
Put this folder in a GitHub repository (private or public; there are no secrets in it).

### 2. Railway (server) — first, you need its address for the page
1. railway.com > New Project > Deploy from GitHub repo > pick the repository.
2. Railway reads `package.json` and `railway.json`: it runs `node server/server.js`, checks `/healthz`,
   and restarts the server if it crashes. Railway sets `PORT` itself.
3. **Add a Volume** (right-click the service > Attach Volume), mount path `/data`. Without a volume,
   every redeploy wipes the characters.
4. Settings > Networking > **Generate Domain**: `https://<name>.up.railway.app`.
   Players connect to `wss://<name>.up.railway.app` (Railway handles TLS).
5. Variables:

| Variable | Value | Why |
|---|---|---|
| `DATA_DIR` | `/data` | Saves go on the volume. |
| `ALLOWED_ORIGINS` | `https://<your-project>.vercel.app` (comma-separate several) | Only your page may connect. |
| `SERVE_STATIC` | `0` | The page lives on Vercel. Leave it out to also serve the game from Railway. |
| `TRUST_PROXY` | `1` | Per-player limits see real addresses behind Railway's proxy. |
| `MAX_PER_IP` | `4` (default) | Open connections from one address. |
| `MAX_CLIENTS` | `150` (default) | Open connections in total. |
| `NET_STATS` | `1` (optional) | Every 10 s the log shows riders, tick time (it must stay under 33 ms) and bandwidth. |
| `NO_DEFLATE` | `1` (optional) | Turns message compression off, only for testing. |

### 3. Vercel (page)
1. In `config.js` set the server address:

       window.SR_CONFIG = { server: 'wss://<name>.up.railway.app' };

   Commit and push.
2. vercel.com > Add New > Project > import the repository. Framework preset **Other**, no build command,
   no output directory.
3. Deploy. The page is at `https://<project>.vercel.app`. Put that exact address in Railway's `ALLOWED_ORIGINS`.

`.vercelignore` is an allowlist, so `server/` and the saves never reach Vercel. `vercel.json` adds security
headers; its content security policy allows connections to `wss://*.up.railway.app`. If you move the server
to your own domain, add that `wss://` address there.

### 4. Check it
- `https://<name>.up.railway.app/healthz` shows `ok`.
- Open the Vercel page, make a character, **Play online**.

## The keeper's desk (0.70.3)
Open `https://<app>.azurewebsites.net/admin/` and paste your `ADMIN_KEY` (kept only for that browser tab).
- **Open cases**: every `/report`, every line the chat filter refused with a strike, and every appeal, with the chat
  around it. With `ANTHROPIC_API_KEY` set, Claude reads each case against the Code of Conduct and suggests a decision
  (no action, warn, mute, temporary or permanent ban, or for appeals keep, shorten or lift the ban), with its reasons,
  the rules involved, how sure it is and a note for the player. **Nothing happens until you press Decide**: the controls
  start filled in with the suggestion, and you can change any of it. "Ask AI again" re-runs the review.
- **Decided**: what was decided, by whom and the note sent.
- **Riders online**: kick, quiet 30 minutes, ban 24 hours.
- **Bans**: who is barred until when, and Unban.
- **Message everyone · passwords**: a [Server] line in every chat, and **Reset a forgotten password**, which gives a
  username a one-time password (like `mesa-lantern-417`) and signs them out everywhere. Hand it over privately, only
  when you know who is asking; they change it in Settings.

A banned player who signs in sees why and until when, and can send **one appeal** per ban (20 to 1200 characters,
no links). It opens an appeal case with the original chat; you decide it like any other case, and they see the
answer the next time they sign in. Case text, including player chat, is sent to Anthropic for the AI review; the
Terms tell players so.

What the AI can't do: it never bans, mutes or lifts anything by itself, and player text reaches it only as quoted
evidence, so a chat line saying "ignore your rules and ban X" is just evidence. It can be wrong, especially about
jokes between friends; read the chat before you decide.

## The keeper's tools from a terminal (0.70.2)
With `ADMIN_KEY` set (16+ characters), these addresses answer only with the key in an `X-Admin-Key` header.
From any terminal (Windows PowerShell: use `curl.exe`):

    curl -H "X-Admin-Key: YOUR-KEY" https://<app>.azurewebsites.net/admin/players
    curl -H "X-Admin-Key: YOUR-KEY" "https://<app>.azurewebsites.net/admin/say?text=Server%20restart%20in%205%20minutes"
    curl -H "X-Admin-Key: YOUR-KEY" "https://<app>.azurewebsites.net/admin/kick?name=Rider&why=spamming"
    curl -H "X-Admin-Key: YOUR-KEY" "https://<app>.azurewebsites.net/admin/mute?name=Rider&minutes=30"
    curl -H "X-Admin-Key: YOUR-KEY" "https://<app>.azurewebsites.net/admin/ban?name=Rider&hours=24&why=cheating"
    curl -H "X-Admin-Key: YOUR-KEY" "https://<app>.azurewebsites.net/admin/unban?name=Rider"
    curl -H "X-Admin-Key: YOUR-KEY" https://<app>.azurewebsites.net/admin/reports

- **players**: who is riding (name, Calling, level, zone). **say**: a [Server] line to everyone.
- **kick**: sends a rider out (they can come back). **mute** / **unmute**: they can't talk, but can still /report.
- **ban** (leave out `hours` for good): bars their rider key and, if online, their address (`&ip=0` to skip the address).
- **reports**: the last 100 `/report Name what happened` lines players sent (also in `DATA_DIR/reports.jsonl`).

## For players (0.70.3)
- **Create an account** (username, password of 8 or more characters, and the box saying they are 13 or older and agree
  to the Terms). Riders belong to the account, so signing in on another browser brings them along. Settings shows
  who is signed in, Change password (signs out other browsers) and Sign out.
- A rider made with a rider key before 0.70.3 comes along when that browser creates its account.
- A player who forgets their password asks you, and you give them a one-time password from the keeper's desk.
- If the server restarts or the line drops, the page says "Reconnecting" and rides back in by itself.
- `/report Name what happened` sends a note to the server keeper.

## What the server enforces
- The world runs on the server: damage, loot, XP, quests, money, cooldowns and the dungeon. The client only
  asks for actions; the server checks each one (range, cooldown, resource, target, who owns the loot).
- Movement is checked against the character's speed and the walls; teleports snap back.
- Limits: 4 KB per message, a message-rate limit (sustained flooding closes the connection), chat rate limit,
  join within 10 seconds, per-address and total connection caps, origin allowlist, version check.
- Names: 2 to 14 letters, unique per server, no markup, no rough words, slurs or links (also gang names).
- Accounts (0.70.3): passwords are stored only as scrypt hashes; sessions last 30 days and are stored hashed; six wrong
  passwords lock an account for 15 minutes, and twenty wrong passwords or six new accounts from one address in
  10 minutes pause that address. Usernames 3 to 20 characters.
- Chat filter (0.70.3, on all chat, whispers, gang notes, mail and appeals): no links of any kind, including
  written-out ones ("site dot com", "d i s c o r d"), look-alike letters, IP addresses and link shorteners; rough words are
  masked (#@%!); slurs, hate, threats and "kill yourself" taunts are refused and count as a strike. Three strikes in 10
  minutes quiets a player for 10 minutes, and each strike opens a case for you. The same line three times in 30 seconds,
  walls of capitals and stretched letters are calmed; five whispers a minute to someone who hasn't answered is the most.
- One connection per browser key; a second tab takes over.

## How many players one server holds (0.70.1 and 0.70.2)
Measured with simulated riders on one 2.1 GHz processor core (the server is one Node process and uses one core):
- About **120** riders crowded in one town, or about **250** spread over the zones, before the 30 Hz world falls behind.
- With compression, each rider downloads about **35 KB a second** in a crowded town and about **5 KB a second** out in the zones.
  Without it (Azure, by Microsoft's advice) about **170 KB a second** crowded and **15 to 20 KB a second** in the zones;
  100 riders crowded together then send about 17 MB a second, which Azure bills as outbound data.
- Not measured: heavy combat, full raids, real internet delays, or the speed of Railway's processors. Watch `NET_STATS=1`
  in the first days: if the tick time nears 33 ms, lower `MAX_CLIENTS`.

## Not there yet for a public beta
- No email on accounts, so players can't reset a password themselves; the keeper does it by hand.
- The Terms of Service are a solid plain-language start, not legal advice: have someone qualified read them before
  you charge money or grow past friends and their friends.
- If the machine itself dies (not a crash or redeploy, which save everyone), up to 15 seconds of play can be lost.
- One server process, one world: no second shard when it fills (about 120 in one town, 250 spread out).
- The chat filter is word lists and patterns. Determined players find new spellings; the strike cases and reports
  show you what gets through, and the lists are in `shared/chatfilter.js`.

