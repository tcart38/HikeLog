# Changelog

All notable changes to HikeLog are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org). HikeLog is **pre-1.0**: not yet a stable release.

## [Unreleased]

### Added
- Custom peak lists: create your own list (name, optional description and group, peaks picked from the ones HikeLog knows, or new mountains and trails you add on the spot), edit it, or delete it. Custom lists behave like the built-in ones for progress, views, compare, stats and planned hikes. "New list" is on the Lists page and in list settings; custom list pages have an "Edit list" button. Deleting a list never touches logged hikes. Built-in lists stay read-only.
- Custom mountains and trails: add one that isn't in HikeLog (name, peak or trail, optional elevation, state and coordinates) from the list editor or `POST /api/v1/peaks`. It works everywhere seeded peaks do: hike form (Peaks and Trails pickers), name matching, progress, compare, stats, planned hikes and the map.
- REST API: `POST /api/v1/lists`, `PATCH` and `DELETE /api/v1/lists/{slug}` for custom lists (built-ins return 403), in the OpenAPI spec. No database migration needed.
- Planned hikes: group the peaks you still need into future outings. Each peak list page has a "Planned hikes" section showing "X peaks left: Y in Z planned hikes, W not planned yet", your plans (name, optional target date and notes, peaks), and the peaks not in any plan. A new Planned page lists every plan for a person, open and done.
- "Log it" on a plan opens the hike form prefilled with its name and peaks; saving the hike marks the plan done and links it. Plans can be reopened or deleted.
- REST API `/api/v1/planned-hikes` (list, create, get, edit, mark done / reopen, delete), documented in the OpenAPI spec. A peak can be in only one open plan per person.
- A plan can be tied to a season: "Any season" (default) counts in every view, "Winter" counts only toward the Winter view. The same peak may be in one any-season plan and one winter plan.
- The Planned hikes card on list pages can be collapsed; the choice is remembered per browser.
- Database migrations 6 and 7 (new `planned_hikes` and `planned_hike_peaks` tables, then a `season` column; existing data untouched).

### Changed
- Trails (e.g. the Terrifying 25) are no longer picked through the peak picker. The hike form has a separate **Trails** field, shown only when trail lists exist, and trail wording ("Add trails", "No trails on this list") replaces peak wording. Peaks and trails stay in one selection, so list progress is unchanged.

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
