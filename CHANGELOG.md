# Changelog

All notable changes to HikeLog are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org). HikeLog is **pre-1.0**: not yet a stable release.

## [Unreleased]

### Changed
- README: Unraid install now leads with a one-line template download (works on any Unraid version); the template-repositories route is the alternative.

## [0.3.0] - 2026-12-11

### Added
- **Planned hikes.** Group the peaks you still need into future outings. Each peak list page has a compact "Plan a hike" card (collapsed by default, below the list, open/closed remembered per browser and list) showing how many peaks (trails on trail lists) are left, how many are in plans and how many are not planned yet. A Planned page lists every plan for a person, open and done. Plans have a name, optional target date, notes and peaks; they can be edited or deleted from either place, and tied to a season ("Any season" counts everywhere, "Winter" only in the Winter view). A peak can be in only one open plan per person per season type. "Log it" opens the hike form prefilled; saving the hike marks the plan done and links it. API: `/api/v1/planned-hikes`.
- **Custom peak lists.** Create your own list (name, optional description and group), pick peaks or add new mountains and trails on the spot, edit or delete it. Custom lists work like built-in ones for progress, views, compare, stats and planned hikes; built-in lists stay read-only. API: `POST /api/v1/lists`, `PATCH`/`DELETE /api/v1/lists/{slug}`, `POST /api/v1/peaks`. Deleting a list never touches logged hikes.
- **MCP server** at `/mcp` (streamable HTTP, same container and port) so AI clients can connect by URL. Tools: list/get hikes, search peaks, list peak lists and people, peak list progress, and log a hike. Authenticated with a HikeLog API token or an optional `MCP_TOKEN`. Settings > MCP shows the URL, a copyable Claude Code command and the tools.
- **Sign-in modes**, set by an admin in Settings > Account > Sign-in (`GET`/`PUT /api/v1/settings/auth-mode`): users with passwords (the default, so existing installs don't change), several users with no passwords (a "who's hiking?" picker at `/login`), or no sign-in at all (everyone acts as a chosen admin; API calls need no token). `AUTH_MODE` (`password`, `users`, `none`) overrides the saved mode as the way back in if locked out. Accounts can be created without a password in the no-password modes.
- **Optional public sign-up**: a "Create account" page at `/signup`, linked from the sign-in page. Admins turn it on or off in Settings > Account > Sign-up (`GET`/`PUT /api/v1/settings/signup`); off by default. Sign-ups are rate limited (5 per client per hour) and same-origin checked. `ALLOW_SIGNUP=true` is only the default for the setting.
- **Two kinds of people**: plain hiking partners (only recorded on hikes) and people you compare progress with. Each person has a "Compare" switch (also on the Add person dialog, `canCompare` in the API).
- **Profile photos.** Upload your own under Settings > Account; it shows in the account menu and on the People page (cropped square, 256 px, stored at `$DATA_DIR/avatars/<userId>.webp`). API: `PUT`/`GET`/`DELETE /api/v1/users/{id}/avatar`.
- **Photos while logging a hike.** The new-hike form can queue photos and videos that upload on save, and the edit page shows and manages the hike's photos and videos.
- **Photo thumbnails.** The hike photo grid loads small cached previews (`/api/v1/media/{id}?size=thumb`, 480 px WebP, generated on first view) instead of full-size originals.
- **Trail progress.** Admins can delete a downloaded region (or all sections of a group such as the Appalachian Trail); the confirmation explains it removes downloaded trail data and computed progress, not hikes or GPS tracks, and warns about hand-marked trails. API: `DELETE /api/v1/networks/{slug}` (admin).
- Map: peaks and trail items are labelled with their names once you zoom in (highest peaks first, overlapping labels hidden); `?trail=<id>` opens the map with one trail selected.
- Import panel explains the spreadsheet format (required and optional columns, accepted date styles) and offers a downloadable sample .csv template.
- Database migrations 6 (`people.can_compare`), 7 and 8 (planned hikes, then their season). Existing people with a login stay comparable; everyone else becomes a plain hiking partner. Existing data is untouched.
- New dependency: `sharp` (already shipped with Next.js, now declared).

### Changed
- **Trail progress page and Map rework.** The Redlining page is now "Trail progress" (its own sidebar and phone "More" entry; the Map's "Trail coverage" layer is "Trail progress" too). A compact Region dropdown with each region's % opens on the region you have hiked most; the trail list shows what is left first, hides finished trails behind "Show finished", has a search box, and links each trail to the map. Regions not yet downloaded are tucked into a collapsible with download buttons; "Download network" is just "Download". The Map opens on the region you have hiked most, "Peaks" reads "N of M done", raw GPS tracks are a separate off-by-default layer, and it has a legend, a "Zoom to peaks" link and a phone sheet that no longer repeats the person picker.
- **Trails** (e.g. the Terrifying 25) are no longer picked through the peak picker. The hike form has a separate **Trails** field, shown only once a trail list is started or turned on (or the hike already has trails), with trail wording ("Add trails", "No trails on this list"). Peaks and trails stay in one selection, so list progress is unchanged.
- **Uploaded photos lose their location data.** JPEG, PNG, WebP and AVIF are re-encoded on upload (orientation applied, colour profile kept, EXIF/GPS/XMP dropped). GIFs, HEIC and videos are stored as uploaded. `PHOTO_KEEP_METADATA=true` keeps originals byte for byte. Uploads are checked to be real images of the claimed type.
- Progress and viewing pickers (Map, Lists, Stats, Hikes filter, Trail progress, People, per-peak "who has done it") offer only people marked Compare plus you; partners still appear on hike forms, hike details, partner stats and the People page. A person picked through a link is always kept. `GET /api/v1/compare` rejects people who aren't comparable.
- Admin controls (admins, accounts, sign-in mode) are available in every mode; switching to passwords requires the acting admin to have a password, and the last admin can't be removed. Self-registered accounts are regular users and always get a new person.
- Phone tab bar is Home, Hikes, Log, Lists, More (Map, Planned, Trail progress, Stats, Compare, People and Settings are in More). The home page is called "Home" everywhere.
- One People page: cards plus an "Add or merge people" section (Settings > People redirects there).
- Settings: "Import hikes" and "Export & backup" replace "Activity import" and "Import & export"; Account labels its admin-only section; the version footer only shows on Account.
- "Closest to done" (dashboard) and "Closest to finishing" (Stats) rank by percent complete. Compare opens in All mode for every list. Finish-date projections wait until 5 peaks are done and say "more than 20 years away" instead of a far-future year. Stats has jump chips on phones and tablets.
- Lists page is one responsive grid with the region on each card. Peak names look like links, hike pages show a chevron on peak rows, and the peak page's back link returns to where you came from. "Unmatched" peaks read "Not on a list yet" with a "Pick the right peak" link.
- Select dropdowns (e.g. the Map list picker) no longer cut off long option text on narrow screens.

### Fixed
- Lists page no longer scrolls sideways on phones, and list pages no longer log a hydration error (a link nested inside a link on done peaks).
- Logging a hike with no peaks shows its message inside the sticky bar and outlines the Peaks field.
- A peak URL without its state suffix (`/peaks/mount-washington`) redirects to the right peak when only one matches.

### Removed
- The "Counts for winter" badge on the hikes list, hike detail, hike cards and the hike form. The season badge stays, and winter counting itself is unchanged.

## [0.2.0] - 2026-11-22

### Added
- Published container image `ghcr.io/tcart38/hikelog` (linux/amd64 and arm64) built by GitHub Actions: `:latest` and `:edge` from `main`, `:X.Y.Z`, `:vX.Y.Z`, `:X.Y` and `:latest` from version tags.
- Unraid template (`hikelog.xml`) so the repository link can be added as a template repository, with update checks via the `:latest` digest. Template validated in CI (`scripts/check-unraid-template.py`).
- Install on Unraid and release-process docs in the README.

### Changed
- The container now starts through an entrypoint that fixes ownership of `/data` and runs the app as `PUID:PGID` (default 99:100, Unraid's `nobody:users`) instead of uid 1000. Existing volumes are re-owned automatically on start.

## [0.1.1] - 2026-11-22

### Changed
- Redlining page is easier to follow: a plain-language explanation of redlining, a progress summary for the selected region up front, "region or guide" instead of "network", a legend for done vs remaining trails, a note on how trails get marked (GPS track or by hand), and empty states.

## [0.1.0] - 2026-11-22

First tagged version, summarizing the work so far.

### Added
- Core data model on SQLite: people vs. users, hikes with participants, seasons, peak matching by name, seeded peak lists (NH 48, NE 67, NEHH, NE 115, ADK 46, Catskill 3500, Maine/Vermont 4000s, 14ers, state high points and more) with All, Winter, Four-season, Grid and snow modes.
- Web UI: dashboard, hikes, lists, compare, stats with charts, people, settings, authentication with first-run admin setup.
- REST API v1 with OpenAPI docs at `/docs`, API tokens, and idempotent hike logging via `externalId`.
- Spreadsheet (`.xlsx`) import with dry-run preview and drag-and-drop upload.
- Map with GPS tracks, peak map and trail-network completion (redlining) for the AT, White Mountains, Adirondack High Peaks and Catskills.
- Pluggable activity import: Garmin Personal API, Garmin Connect login (unofficial), Strava OAuth, GPX/FIT upload, with a per-user inbox, peak suggestions from tracks, and detection of likely matches with already-logged hikes (merge, keep as new, or skip).
- Garmin Personal API downloads the documented activity FIT (ZIP) for GPS tracks, with GPX fallback and backfill.
- Photos and videos per hike, Open-Meteo weather import, JSON/CSV export and admin database backup, Terrifying 25 trail list.
- Installable PWA with offline fallback and phone tab bar.
- Docker image and compose setup; version shown in Settings, `/api/health` and `/docs`.

[Unreleased]: https://github.com/tcart38/HikeLog/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/tcart38/HikeLog/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/tcart38/HikeLog/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/tcart38/HikeLog/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/tcart38/HikeLog/releases/tag/v0.1.0
