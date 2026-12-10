# Changelog

All notable changes to HikeLog are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org). HikeLog is **pre-1.0**: not yet a stable release.

## [Unreleased]

### Fixed
- Lists page no longer scrolls sideways on phones (a long list description pushed the page wider than the screen).
- List pages no longer log a hydration error on phones (a link was nested inside another link on done peaks).
- Logging a hike with no peaks now shows its message inside the sticky bar (always on screen on a phone) and outlines the Peaks field.
- A peak URL without its state suffix (`/peaks/mount-washington`) redirects to the right peak when only one matches.

### Changed
- Phone tab bar is now Home, Hikes, Log, Lists, More (Map moves into More). The home page is called "Home" everywhere.
- "Closest to done" on the dashboard and "Closest to finishing" on Stats rank by percent complete, not fewest peaks left.
- Compare opens in All mode for every list (it used to open NH 48 in Winter).
- Finish-date projections on Stats wait until at least 5 peaks are done, and say "more than 20 years away" instead of a far-future year.
- Stats has jump chips (Progress, Closest, Per year, ...) on phones and tablets.
- Lists page is one responsive grid with the region shown on each card, instead of a region heading per card.
- Peak names on lists and hikes look like links; hike pages show a chevron on peak rows, and the peak page's back link returns to where you came from.
- "Unmatched" peaks now read "Not on a list yet" with a "Pick the right peak" link; phone hike cards show a peak count and that chip. The hike page hides "Source" for hikes logged in the web app.
- One People page: cards plus an "Add or merge people" section (Settings > People redirects there).
- Settings: "Import hikes" (watch or app sources plus spreadsheet import) and "Export & backup" replace "Activity import" and "Import & export". Account labels its admin-only section. The version footer only shows on Account.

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

[Unreleased]: https://github.com/tcart38/HikeLog/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/tcart38/HikeLog/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/tcart38/HikeLog/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/tcart38/HikeLog/releases/tag/v0.1.0
