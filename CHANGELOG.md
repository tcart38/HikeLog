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
### Added
- **Profile photos.** Upload your own photo under Settings > Account. It shows in the account menu and on the People page. Photos are cropped square and shrunk to 256 px, and stored at `$DATA_DIR/avatars/<userId>.webp`. API: `PUT`/`GET`/`DELETE /api/v1/users/{id}/avatar` (you can change your own; admins can change anyone's).
- **Photos while logging a hike.** The new-hike form can queue photos and videos that upload when you save, and the edit page now shows the hike's photos and videos so you can add or remove them there too.
- **Photo thumbnails.** The hike photo grid loads small cached previews (`/api/v1/media/{id}?size=thumb`, 480 px WebP, generated on first view and kept in `media/thumbs/`) instead of full-size originals. Existing photos get theirs automatically.

### Changed
- **Location data is stripped from uploaded photos.** JPEG, PNG, WebP and AVIF are re-encoded on upload (orientation applied, colour profile kept, EXIF/GPS/XMP dropped; JPEG/WebP at quality 92). GIFs, HEIC and videos are stored as uploaded. Set `PHOTO_KEEP_METADATA=true` to keep originals byte for byte.
- Uploads are now checked to be real images of the claimed type, not just by file extension.
- New dependency: `sharp` (already shipped with Next.js, now declared).
- MCP server at `/mcp` (streamable HTTP, same container and port) so AI clients can connect by URL. Tools: list/get hikes, search peaks, list peak lists and people, peak list progress, and log a hike. Authenticated with a HikeLog API token or an optional `MCP_TOKEN` env var. A new Settings > MCP page shows the URL, a copyable Claude Code command, the tools and whether `MCP_TOKEN` is set.
- Planned hikes: group the peaks you still need into future outings. Each peak list page has a "Planned hikes" section showing "X peaks left, Z hikes planned" (trails on trail lists), your plans (name, optional target date and notes, peaks), and the peaks not in any plan. A new Planned page lists every plan for a person, open and done.
- Custom peak lists: create your own list (name, optional description and group, peaks picked from the ones HikeLog knows, or new mountains and trails you add on the spot), edit it, or delete it. Custom lists behave like the built-in ones for progress, views, compare, stats and planned hikes. "New list" is on the Lists page and in list settings; custom list pages have an "Edit list" button. Deleting a list never touches logged hikes. Built-in lists stay read-only.
- Custom mountains and trails: add one that isn't in HikeLog (name, peak or trail, optional elevation, state and coordinates) from the list editor or `POST /api/v1/peaks`. It works everywhere seeded peaks do: hike form (Peaks and Trails pickers), name matching, progress, compare, stats, planned hikes and the map.
- REST API: `POST /api/v1/lists`, `PATCH` and `DELETE /api/v1/lists/{slug}` for custom lists (built-ins return 403), in the OpenAPI spec. No database migration needed.
- Planned hikes: group the peaks you still need into future outings. Each peak list page has a "Planned hikes" section showing "X peaks left: Y in Z planned hikes, W not planned yet", your plans (name, optional target date and notes, peaks), and the peaks not in any plan. A new Planned page lists every plan for a person, open and done.
- "Log it" on a plan opens the hike form prefilled with its name and peaks; saving the hike marks the plan done and links it. Plans can be reopened or deleted.
- REST API `/api/v1/planned-hikes` (list, create, get, edit, mark done / reopen, delete), documented in the OpenAPI spec. A peak can be in only one open plan per person.
- A plan can be tied to a season: "Any season" (default) counts in every view, "Winter" counts only toward the Winter view. The same peak may be in one any-season plan and one winter plan.
- The Planned hikes card on list pages is a compact one-line summary with a "Plan a hike" button, collapsed by default and placed below the list; expand it to see plans and unplanned items. The open/closed choice is remembered per browser, per list. The "left" count follows the list's own total (electives only count up to the number the list asks for) and says "trails" on trail lists.
- Plans can be edited (name, date, season, peaks, notes) or deleted from the Planned page as well as from the list page card.
- Database migrations 6 and 7 (new `planned_hikes` and `planned_hike_peaks` tables, then a `season` column; existing data untouched).
- Sign-in modes, set by an admin in Settings > Account > Sign-in (`GET`/`PUT /api/v1/settings/auth-mode`): users with passwords (still the default, so existing installs don't change), several users with no passwords (a "who's hiking?" picker at `/login`, `POST /api/auth/switch`), or no sign-in at all (everyone acts as a chosen admin account; API calls need no token).
- `AUTH_MODE` environment variable (`password`, `users`, `none`) that overrides the saved mode, as the way back in if you are locked out.
- Accounts can be created without a password in the no-password modes; setting a password later is still possible.
- Optional public sign-up: a "Create account" page at `/signup`, linked from the sign-in page. Admins turn it on or off in Settings > Account > Sign-up (`GET`/`PUT /api/v1/settings/signup`). Off by default; when off the link is hidden and `POST /api/auth/signup` is rejected server-side.
- Sign-ups are rate limited (5 per client per hour) and checked for same-origin requests.

### Changed
- Admin controls (who is an admin, accounts, sign-in mode) are available in every mode. Switching to passwords requires the acting admin to have a password, and the last admin can't be removed. Public sign-up only applies in the password mode.
- `ALLOW_SIGNUP=true` is now only the default for the new setting; once an admin saves it in Settings, the saved value wins.
- Self-registered accounts are regular users and always get a new person, so signing up with someone else's name can't attach to their hikes.
- Two kinds of people in Settings → People: plain hiking partners (only recorded on hikes) and people you can compare with. Each person has a "Compare" switch (also on the Add person dialog, and `canCompare` in the API). Compare and the Stats "vs" picker list only comparable people; partners still appear on hikes, hike forms and partner stats.

### Changed
- Progress and viewing pickers now offer only the people you track (marked "Compare") plus you: the Map "Showing progress for" picker, the Lists and list-detail person switchers, the Stats person picker, the Hikes person filter, the Redlining people selector, the People page, and the per-peak "who has done it" table. Hiking-only partners still appear on hike forms, hike details, partner stats and Settings → People. A person picked through a link is always kept, so old bookmarks keep working.
- Migration 6 adds `people.can_compare`. Existing people who have a login stay comparable; everyone else becomes a plain hiking partner (flip the switch to change). `GET /api/v1/compare` rejects people who aren't comparable.
### Removed
- The "Counts for winter" badge on the hikes list, hike detail, hike cards and the hike form. The season badge stays, and winter counting itself is unchanged.
### Added
- Import panel explains the spreadsheet format (required and optional columns, accepted date styles) and offers a downloadable sample .csv template.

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
