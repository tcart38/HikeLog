# HikeLog

Self-hosted hike log for a household. Log a hike once and every peak list, season and person updates: who still needs what, and what you both still need.

## Features

- **Lists and modes.** NH 48, NE 67, NEHH, NE 115, ADK 46, Catskill 3500, Maine/Vermont 4000s, NH 52 With a View, Southern Sixers, 14ers, state high points and more. Each list shows progress as All, Winter, Four-season, 12-month Grid, or Snow / No snow / Mix.
- **Compare.** Pick two or more people: "both still need", "only X needs", "done by all", plus a per-peak matrix.
- **Planned hikes.** On any list, group the peaks you still need into planned hikes (name, optional date, notes) to see how many outings are left, not just peaks. "Log it" turns a plan into a logged hike.
- **Stats.** Peaks per year, season and month charts, partners.
- **Map and trail progress.** GPS tracks per hike, peak map, and trail-network completion (redlining) (AT, White Mountains, Adirondack High Peaks, Catskills) from OpenStreetMap.
- **Activity import, your choice of source.** Garmin Personal API, Garmin Connect login (unofficial), Strava (official OAuth) or GPX/FIT file upload. Everything lands in one per-user inbox with peak suggestions from the GPS track; import with one tap. See [docs/import-sources.md](docs/import-sources.md).
- **Spreadsheet import.** Upload your existing log (`.xlsx`) with a dry-run preview.
- **Lists you choose.** Only lists you've started show in the nav and dashboard; browse and turn on the rest in Settings > Lists. Per list (or for all lists) switch off views you don't want, e.g. hide Grid if you only want to finish lists.
- **Photos and videos.** Add them to any hike, while logging it or later (stored on the data volume under `media/`, streamed to disk, videos seek, thumbnails in the grid). Location data is stripped from JPEG, PNG, WebP and AVIF uploads. **Profile photos** are set under Settings > Account.
- **Weather.** Import daily temperature, wind and snowfall for a hike from Open-Meteo, one hike or all at once.
- **Export.** Everything as JSON, hikes or ascents as CSV, and an admin database backup (Settings > Export & backup).
- **Terrifying 25.** A trail list (20 required plus 5 of 14 electives), with trails as list items.
- **REST API and OpenAPI.** Everything the UI does is available to scripts and agents (`/docs`, also under Settings > API & tokens).
- **PWA.** Installable on iOS and Android, offline fallback page, phone tab bar with a "Log" button.

## Quick start

```bash
git clone https://github.com/tcart38/HikeLog.git hikelog && cd hikelog
cp .env.example .env        # set APP_URL to the URL you will use
docker compose up -d --build
```

Open http://localhost:3000. On first run you are sent to `/setup` to create the admin account. Data lives in the `hikelog-data` Docker volume (`/data` in the container): the SQLite database `hikelog.db` and a generated `secret.key`, `media/` (uploaded photos and videos, plus cached `media/thumbs/`) and `avatars/` (profile photos). Back up the whole volume.

## Install on Unraid

HikeLog publishes a multi-arch image (`ghcr.io/tcart38/hikelog`) and an Unraid template, so no build is needed.

1. Open the Unraid web terminal (the `>_` icon, top right) and run:
   ```bash
   wget -O /boot/config/plugins/dockerMan/templates-user/my-hikelog.xml \
     https://raw.githubusercontent.com/tcart38/HikeLog/main/hikelog.xml
   ```
2. Docker tab > **Add Container**. In the **Template** dropdown, pick **HikeLog** (under *User templates*) and click **Apply**. Defaults work as-is: port 3000, data in `/mnt/user/appdata/hikelog`. Set **App URL** if you use a reverse proxy or HTTPS.
3. Open the WebUI and create the admin account at `/setup`.

Alternative: if your Unraid version has a **Template repositories** setting (its location varies by version), you can add `https://github.com/tcart38/HikeLog` there instead of step 1.

Updates: Unraid compares the registry digest of `:latest`, so the Docker tab shows "update ready" after each release. Use `:X.Y.Z` as the tag to pin a version. The container starts as root only to fix ownership of the appdata folder, then runs as `PUID:PGID` (default `99:100`, `nobody:users`). A secret key is generated on first use and stored in the appdata folder; nothing secret is baked into the image.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_URL` | `http://localhost:3000` (compose) | Public base URL. Used for secure cookies, the OpenAPI `servers` entry and the CSRF allow-list. |
| `MCP_TOKEN` | unset | Optional shared bearer token for the `/mcp` endpoint (acts as the first admin user). HikeLog API tokens always work too. |
| `ALLOWED_ORIGINS` | empty | Extra hosts (comma separated) allowed to POST with a session cookie. Rarely needed. |
| `ALLOWED_DEV_ORIGINS` | falls back to `ALLOWED_ORIGINS` | Extra hostnames for `pnpm dev` only (Next dev-server origin check). |
| `APP_TIMEZONE` | `America/New_York` | Zone used to decide which season a date falls in. Client and server both use it. |
| `AUTH_MODE` | unset | Forces the sign-in mode: `password`, `users` (several users, no passwords) or `none` (no sign-in). Normally leave it unset and use **Settings > Account > Sign-in**; set it to override the saved setting, e.g. `AUTH_MODE=none` to get back in if you are locked out. |
| `ALLOW_SIGNUP` | `false` | Default for public sign-up (`/signup`, linked from the sign-in page) until an admin changes it in **Settings > Account > Sign-up**; the saved setting then wins. The first account is always allowed at `/setup` and becomes admin. |
| `PHOTO_KEEP_METADATA` | `false` | `true` stores uploaded photos untouched, keeping EXIF such as GPS location. By default JPEG, PNG, WebP and AVIF are re-encoded without it. |
| `PUID` / `PGID` | `99` / `100` | User and group the container runs as (Unraid `nobody:users`). Ownership of `/data` is fixed at start. Skip by starting with `--user`. |
| `APP_SECRET` | generated | Optional own secret for encrypting stored Garmin tokens. By default a random one is stored in `/data/secret.key`. |
| `DATA_DIR` | `/data` in Docker, `./data/db` in dev | Where `hikelog.db` and `secret.key` live. |
| `APP_SECRET` | generated into `$DATA_DIR/secret.key` | Encrypts stored Garmin keys and tokens. Back it up with the DB. |
| `MAP_STYLE_URL` | OpenFreeMap (light/dark) | MapLibre style JSON URL for the maps. |
| `OVERPASS_URL` | public mirrors | Comma separated Overpass endpoints for trail-network downloads. |
| `OVERPASS_CONTACT` | empty | Email or URL appended to the Overpass User-Agent (their usage policy asks for contact info). |
| `GARMIN_SYNC_INTERVAL_MIN` | off | Auto-sync interval for connected users. |
| `GARMIN_ACTIVITY_TYPES` | `hiking,mountaineering,backpacking,snowshoeing` | Garmin activity types that become candidates. |
| `GARMIN_INITIAL_SYNC_DAYS` | `365` | First-sync lookback. |
| `GARMIN_PEAK_RADIUS_M`, `GARMIN_PEAK_ELEV_TOLERANCE_FT` | `150`, `300` | Track-to-peak matching. |
| `GARMIN_TOKEN_URL`, `GARMIN_API_BASE`, `GARMIN_ACTIVITIES_PATH`, `GARMIN_GPX_PATH` | Garmin defaults | Endpoint overrides, see [docs/garmin.md](docs/garmin.md). |
| `HIKELOG_PORT` | `3000` | Host port in `docker-compose.yml`. |

## Behind a reverse proxy / custom domain

HikeLog has **no host allow-list**: it works on whatever domain reaches it. Two things matter:

1. Forward `Host` or `X-Forwarded-Host`, and `X-Forwarded-Proto`. Cookies become `Secure` when the proto is https, and the CSRF check compares the browser `Origin` to the forwarded host.
2. Set `APP_URL=https://hike.example.com` so absolute URLs are right even without forwarded headers.

Caddy:

```caddy
hike.example.com {
    reverse_proxy hikelog:3000
}
```

Nginx Proxy Manager: proxy host `hike.example.com` to `hikelog:3000`, scheme `http`, enable SSL, and keep "Websockets Support" on. NPM forwards `X-Forwarded-Host/Proto` by default.

Traefik (labels on the service):

```yaml
labels:
  - traefik.enable=true
  - traefik.http.routers.hikelog.rule=Host(`hike.example.com`)
  - traefik.http.routers.hikelog.entrypoints=websecure
  - traefik.http.routers.hikelog.tls.certresolver=letsencrypt
  - traefik.http.services.hikelog.loadbalancer.server.port=3000
```

Cloudflare Tunnel: public hostname `hike.example.com` pointing at `http://hikelog:3000` (or `http://localhost:3000`). Cloudflare sets the forwarded headers.

Service workers and "Add to Home Screen" need https (localhost is exempt).

## First run, people and users

### Sign-in modes

Admins choose how people get in under **Settings > Account > Sign-in**:

| Mode | What it does |
|---|---|
| **Users with passwords** (default) | Username and password, as before. |
| **Several users, no passwords** | The sign-in page is a "who's hiking?" picker. Accounts have no password. |
| **No sign-in at all** | Opening the app is enough. Everyone acts as one admin account (chosen in the same setting). API calls need no token. |

The two no-password modes are for a HikeLog on a trusted home network: anyone who can reach it can use it, and in both modes can reach the admin settings. In every mode, **Settings > Account > Accounts** controls which accounts are admins (the last admin can't be removed), and public sign-up only applies to the password mode. Switching back to passwords needs your own account to have a password first, so you can't lock yourself out; if you ever are, start the container with `AUTH_MODE=none`, fix it in Settings, then remove the variable. See [docs/auth-modes.md](docs/auth-modes.md).

- A **person** is anyone who hikes (Sam, Jordan, a friend). A **user** is a login linked to one person.
- The first signup becomes admin and creates your person. Add family members as people in **People** straight away, even if they never log in, then log hikes with them as participants.
- Give someone a login from **Settings > Users** (admin), or turn on **Allow public sign-up** in Settings > Account. Self-registered users are regular users with their own new person; adding an account as an admin with an existing person's name still links to that person.
- Participants can be "along but not counted". Everyone signed in sees and edits everything (single shared household).

## Importing your spreadsheet

**Settings > Import**: upload the `.xlsx`, review the preview (matches, warnings, unmatched peak names), then commit. Re-importing updates rather than duplicates. Scripted: `POST /api/v1/import/xlsx?dryRun=1` with multipart `file` (and `self` = the log owner's person name).

## MCP server (connect an AI client by URL)

HikeLog serves a [Model Context Protocol](https://modelcontextprotocol.io) server from the same container and port, using streamable HTTP:

```
<APP_URL>/mcp          e.g. http://localhost:3000/mcp
```

The URL, a copyable connect command and the tool list are also shown in **Settings > MCP**.

Authenticate with `Authorization: Bearer <token>`: a HikeLog API token (**Settings > API tokens**) or, if you set `MCP_TOKEN`, that value. Requests without a valid token get `401`.

Claude Code: `claude mcp add --transport http hikelog http://localhost:3000/mcp --header "Authorization: Bearer hk_..."`
Other clients: add a remote/HTTP MCP server with that URL and header. Claude.ai's connector UI needs a publicly reachable HTTPS URL (put HikeLog behind your reverse proxy) and a client that can send the bearer header.

Tools: `list_hikes`, `get_hike`, `search_peaks`, `list_peak_lists`, `list_people`, `get_progress` (read-only) and `log_hike` (adds a hike; send `externalId` so retries don't duplicate). There is deliberately no delete tool. The server is stateless, so it is fine behind proxies and restarts.

## API quick start (agents)

Create a token in **Settings > API tokens** (shown once), then:

```bash
curl -X POST https://hike.example.com/api/v1/hikes \
  -H "Authorization: Bearer hk_..." -H "Content-Type: application/json" \
  -d '{"date":"2026-09-07","peaks":["Lafayette","Lincoln"],"participants":["Sam"],"conditions":"no_snow","externalId":"trip-2026-09-07"}'
```

Peak and person names are matched for you (unmatched peaks are kept as text unless `"strictPeaks": true`), and `externalId` makes the call idempotent. Interactive docs at `/docs`, machine-readable spec at `/api/openapi.json`.

## Backups

All state is the volume. Simplest: stop the container and copy `hikelog.db` and `secret.key` from it. Online, consistent copy:

```bash
docker compose exec hikelog node -e "const {DatabaseSync}=require('node:sqlite');new DatabaseSync('/data/hikelog.db').exec(\"VACUUM INTO '/data/backup.db'\")"
docker compose cp hikelog:/data/backup.db ./hikelog-backup.db
```

(or `sqlite3 hikelog.db ".backup backup.db"` on a host with sqlite3 and the file copied out).

## Development

```bash
pnpm install
pnpm dev            # http://localhost:3000, data in ./data/db
pnpm typecheck && pnpm lint && pnpm build
node scripts/generate-icons.mjs   # regenerate public/icons from app/icon.svg
```

Next.js 16 (App Router), React 19, Tailwind v4, shadcn/ui on Base UI, SQLite via Node's built-in `node:sqlite` (Node 24+). Read `AGENTS.md` before changing framework code.

## Data sources

Peak lists live in `data/lists/*.json` and are seeded on boot; every file carries its own cited sources and notes.

| List | Main sources |
| --- | --- |
| NH 48, NE 67, Maine, Vermont 4000s | [4000footers.com](https://4000footers.com/), [AMC Four Thousand Footer Committee](https://amc4000footer.org/) |
| NEHH, NE 115 | [AMC 4000-footer committee](https://amc4000footer.org/newenglandhundredhighest.html), [Wikipedia: Northeast 111](https://en.wikipedia.org/wiki/Northeast_111) |
| NH 52 With a View | [Scenic NH](https://www.scenicnh.com/new-hampshire-52-with-a-view/) |
| ADK 46 | [Adirondack 46ers](https://adk46er.org/) |
| Catskill 3500 | [Catskill 3500 Club](https://www.catskill3500club.org/peaks) |
| Southern Sixers | [Wikipedia](https://en.wikipedia.org/wiki/Southern_Sixers), [Carolina Mountain Club](https://www.carolinamountainclub.org/) |
| CO and CA 14ers | [Wikipedia CO](https://en.wikipedia.org/wiki/List_of_Colorado_fourteeners), [Wikipedia CA](https://en.wikipedia.org/wiki/List_of_California_14,000-foot_summits) |
| US state high points | [Wikipedia](https://en.wikipedia.org/wiki/List_of_U.S._states_and_territories_by_elevation), [Highpointers Club](https://www.highpointers.org/) |
| WA Bulgers and volcanoes, Cascade volcanoes | [Bulger list](https://rhinoclimbs.com/the-bulgers/), [Cascade Volcanoes](https://en.wikipedia.org/wiki/Cascade_Volcanoes) |

Trail networks (definitions in `data/networks`, geometry downloaded on demand) and many peak coordinates come from **OpenStreetMap** via the Overpass API. (c) OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright). Any derived trail or peak data you export carries the same attribution. Base map tiles come from OpenFreeMap / OpenMapTiles unless you set `MAP_STYLE_URL`.

## Caveats

- Winter is **astronomical** (Dec solstice to Mar equinox) for every list, and a winter ascent must start and end inside one winter. The Catskill 3500 Club uses fixed Dec 21 to Mar 21 dates; the difference is at most a day.
- Catskill 3500 is seeded with the historical 35 peaks (the club now requires 33).
- About 40 peaks have no coordinates, so GPS-track matching can't suggest them; title matching still works.
- The Garmin Personal API endpoints and response shapes are not verified against a real account yet, see [docs/garmin.md](docs/garmin.md).
- Downloading a trail network from Overpass can take several minutes.
- Single shared household instance: every signed-in user can see and edit everything.
- Offline support is a fallback page plus cached static assets and recently visited pages; logging a hike needs a connection.

See `DECISIONS.md` for the reasoning behind these choices.

## Versioning and releases

HikeLog follows [Semantic Versioning](https://semver.org). It is **pre-1.0** (currently `0.x`): the app is under active development, and minor versions may include breaking changes. 1.0.0 will mark the first stable release.

The version lives in one place, the `version` field of `package.json`. The app shows it in Settings (footer), at `GET /api/health`, and on `/docs` and `/api/openapi.json`. Changes are recorded in [CHANGELOG.md](CHANGELOG.md) ([Keep a Changelog](https://keepachangelog.com) format).

To cut a release:

1. Move the entries under `## [Unreleased]` in `CHANGELOG.md` into a new `## [X.Y.Z] - YYYY-MM-DD` section and update the compare links at the bottom.
2. Bump `version` in `package.json` (`0.x.0` for features or breaking changes, `0.x.y` for fixes).
3. Commit: `git commit -am "Release vX.Y.Z"`.
4. Tag and push: `git tag -a vX.Y.Z -m "vX.Y.Z" && git push origin main --tags`.
5. The `v*` tag triggers the GitHub Actions workflow (`.github/workflows/docker.yml`), which checks the tag against `package.json` and `CHANGELOG.md`, then builds amd64 + arm64 images and pushes `ghcr.io/tcart38/hikelog:X.Y.Z`, `:vX.Y.Z`, `:X.Y` and `:latest`. Pushes to `main` also update `:latest` and `:edge`. Unraid then offers the update.
6. Update the deployment (Unraid: Docker tab > check for updates; compose: `docker compose up -d --build`) and check `/api/health` reports the new version.

One-time GitHub setup: after the first image is published, open the package (github.com/tcart38 > Packages > hikelog > Package settings) and set **Change visibility** to **Public**, so Unraid can pull without credentials.

## Keeping this repository public-safe

This repo is public. Never commit secrets (`.env`, Garmin/Strava keys, tokens), databases, uploaded media, GPS tracks or exports, real names or addresses, or hostnames and IPs of your own network. Use placeholders such as `hike.example.com` and fictional people. Before pushing, run `scripts/check-public-safe.sh` (it also runs as a git pre-push hook if you install it with `ln -sf ../../scripts/check-public-safe.sh .git/hooks/pre-push`). Environment-specific notes belong in gitignored files under `local/`.
