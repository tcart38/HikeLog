# Changelog

All notable changes to HikeLog are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org). HikeLog is **pre-1.0**: not yet a stable release.

## [Unreleased]

### Fixed
- Select dropdowns (e.g. the list picker on the Map page) no longer cut off long option text on narrow screens: the menu now sizes to its content, stays within the viewport and wraps long names; the closed trigger truncates with an ellipsis.
### Added
- Trail progress: admins can **delete a downloaded region** (or all downloaded sections of a group such as the Appalachian Trail). A confirmation explains it removes the downloaded trail data and the progress computed from it, not hikes or GPS tracks, and warns about hand-marked trails, which can't be recovered. The region can be downloaded again. API: `DELETE /api/v1/networks/{slug}` (admin).
- Map accepts `?trail=<id>` to open with one trail selected and in view.
- Map: peaks (and trail items such as the Terrifying 25) are labelled with their names once you zoom in, with the highest peaks named first and overlapping labels hidden. Zoomed further out the map shows plain dots. Done and not-done peaks keep their distinct styling.
### Changed
- **Trail progress page and Map rework (audit follow-up).** The page is now "Trail progress" (nav, title, labels) and the Map's "Trail coverage" layer is "Trail progress" too.
  - Trail progress: a compact Region dropdown with each region's % replaces the long two-level region list; it opens on the region you have hiked most. The trail list now shows what is left first (sorted by miles left), hides finished trails behind a "Show finished" switch, has a search box, and uses compact two-line rows on phones. Each trail links to it on the map, and "How is this counted?" explains the 95% rule next to the progress.
  - Map: opens on the region you have hiked most instead of the first one downloaded. "Peaks" now says "N of M done" (it used to show peaks-with-coordinates, which read like progress). The region cards are replaced by one Region dropdown with a progress card; raw GPS tracks are a separate, off-by-default layer, so hiked trails are drawn once (green); there is a line legend, a "Zoom to peaks" link, labelled peak filters, and the phone sheet no longer repeats the person picker or hides its last rows behind the tab bar. Region names drop the "(OSM trails)" suffix.
- Trail networks (formerly the hard-to-find Redlining page) now has its own **Trail networks** entry in the sidebar and the phone "More" menu.
- The page is a two-step flow: choose a region or guide from one grouped list (downloaded sections with progress bars, not-yet-downloaded ones tucked into a collapsible with download buttons), then see that region's progress and trails right below. The duplicate region dropdown and repeated per-card download buttons are gone, and data-source notes are a single collapsible. The phone layout is roughly 40% shorter.
- "Download network" is now just "Download"; the map panel links to "All trail networks".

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
