# Changelog

> **Note on versioning:** Prior to version 0.9.0, the package used its own version
> numbering (starting at 0.1.0). Starting with 0.9.0, the version number was aligned
> with the Ouranos core versioning scheme, causing the version to jump from 0.1.0 to 0.9.0.

---

## Unreleased

### Changed
- Hardware groups and wiki tags are entered one by one rather than comma separated, and the
  known hardware groups are suggested (#410)
- **Breaking**: the text of the wiki articles is read from the API rather than from a static
  file. This requires an Ouranos server with `REST_CONTRACT` 4 (#412)
- Only the picture formats accepted by the server (GIF, JPEG, PNG and WebP) are offered when
  uploading an image to a wiki article: SVG no longer is (#412)

### Fixed
- A required number that was cleared is reported as missing in `Form`, instead of being
  silently left out (#410)
- The readings on the home page's ecosystem cards use the same rounding and units as the
  sensors pages: "19.9 °C" rather than "19.94 °C", "%" rather than "% humidity"
- Absolute humidity is shown in "g/m³" rather than "g.m-3"
- Wiki topics whose slug differs from their name can be updated and deleted (#412)
- The weather page redirects to the home page when the weather service is missing from the
  services list, for example when fetching the services failed, instead of crashing
- Only the recent ecosystems are requested when loading the managements and the current sensors
  data. The filter was misnamed, so the server ignored it and returned every ecosystem (#413)
- The app mode is `testing` when Ouranos runs with `TESTING`. The mode sent was not one the
  frontend knows, so it fell back to `development` (#415)
- Fetching the current sensors data updates each reading in place rather than replacing them
  all. A recent reading absent from the response is no longer dropped, and an ecosystem card
  whose sensor has no recent reading no longer refetches the data in a loop (416)

### Development
- `MultiInput`, a list of text inputs, and its `'multi'` row type in `Form` (#410)
- The inputs of `Form` are now standalone components in `components/inputs/`, usable outside
  of a form. `Form` picks one from the row's `type`, which now accepts `'select'` (#409)

## 0.13.0 — 2026-12-26
_Contracts: ouranos-frontend ↔ ouranos-core REST v3, Socket.IO v2_

### Added
- Hardware groups are shown and editable on the ecosystem settings page, and so are the
  actuator groups linked to climate parameters and weather events. An empty group field
  means the default group on creation and no actuator on update, where `<DEFAULT>` resets
  the default one (#395)
- Climate and weather parameters are free-form: their fields suggest the known names rather
  than restrict to them. Actuator group fields suggest the known groups too, and a near miss
  gets a "Did you mean …" hint (#403, #404)
- A footer with links to the about page and the GitHub repository (#382)
- A copyright notice and a licence (LGPL-3.0-only) (#385)

### Changed
- **Actuators are identified by their group rather than their type**, on the actuators page,
  the ecosystem cards, the switches and the actuator records. A group Ouranos doesn't know
  gets its humanised name, and the known ones are listed first (#386)
- The about page is reworked: what the project is, a "This install" sheet, a register of the
  component repositories and the project's story (#383)
- Shorter blurbs on the sensors, camera, sensors health and server load pages (#379)
- "Global overview" sits at the same level as "Ecosystems overview" when only one ecosystem
  card is shown (#384)
- Sessions are extended through ouranos-core's `extend_session` route (#376, #377)
- The install script declares `ouranos-frontend` in Ouranos' master `pyproject.toml`, now
  the source of truth for the installed plugins (#378)
- **Node.js 24 or later is required.** npm 10, shipped with Node.js 22, crashes when installing
  the dependencies (#402)
- **Requires ouranos-core 0.13.0 or later** (REST contract 3 and Socket.IO contract 2). The
  settings page uses its `climate_parameter` routes, and "Environment parameters" are now
  called "Climate parameters" (#406)

### Fixed
- Two warnings or calendar events with the same title no longer break their list on the home
  page: items are keyed by their id rather than their title (#381)
- ouranos-core logged every server-side request as coming from `127.0.0.1`. The inbound
  `X-Forwarded-For` and `X-Forwarded-Proto` headers are now forwarded with the API requests
  (#380)
- Clearing an alarm, or an actuator group on update, now removes it instead of leaving it
  unchanged (#395)
- A failed sign-in that wasn't a 401 or a 500 (the network down, a timeout, a 502) left the
  login page silent. It now shows the generic error message (#398)
- Live socket updates no longer wipe data sent by other engines: the historic sensor data,
  the lighting cycles and the managements are updated per ecosystem rather than replaced.
  The lighting span was always shown as "mimic", and an actuator level of 0 as no level
  (#400)
- The switch timer is labelled "Switch in" rather than "Hold for": it delays the switch, it
  doesn't limit how long it lasts (#405)

### Development
- TypeScript migration continued: `consts`, `factories`, `queries`, `functions`, `actions`
  and `socketio` are now TypeScript files, `.ts` files can be imported directly, and `Form`
  and `Table` are partially typed (#388, #389, #390, #391, #392, #393, #394, #397, #398,
  #400, #401)
- `Form` only deserializes the fields that were edited, and leaves out any field whose value
  deserializes to the new `MISSING` sentinel, which is the default for an empty field
  (#387, #394)
- The settings page builds its create and update forms from one field list, with `formRows()`
  (#399)
- The code is formatted with prettier. The formatting, the types (with `svelte-check`) and the
  unit tests are now checked in CI. `prettier` and its Svelte plugin are pinned, so run
  `npm run format` when bumping them (#402)

---

## 0.12.0 — 2026-08-13

### Added
- A link to an ecosystem's settings page from its card on the home page (#353)

### Changed
- **Full UI redesign** (from #309 to #350), carried out page by page and component by
  component, and documented in `DESIGN.md`. Its guiding principles:
  - **The chrome is quiet and the data is loud**, the solid banners, boxes, borders and
    zebra stripes that framed the content are gone; a card, a table, a data sheet and a
    dialog are now the same single surface, separated by hairlines instead of fills
  - **Colour is semantic, never decorative** — one accent (`--grow`) meaning "light is on",
    one five-step severity ramp shared by warnings and calendar events, and one
    on/off/disconnected status triple; every state also gets a word, never colour alone
  - **Absence is information** — status rails appear only when something is carried,
    cards render only the hardware an ecosystem actually has, and nothing is greyed out
    to hold a place
  - A small set of recurring devices replaces one-off layouts: status rails, state pills,
    nycthemeral bands, section heads, and buttons that name the act they perform
  - **A day/night colour theme** (`auto` | `light` | `dark`), where `auto` follows the
    site's own sun rather than the operating system, with every colour going through a
    token defined in both themes
  - A typographic split with one job per font, tabular figures for all data, and a
    single uppercase "kicker" label device used everywhere a label is needed
  - Redesigns re-skin the existing generic components rather than replace them, so
    `Form`, `Table`, `Modal` and friends keep their behaviour and all their callers
- Delete confirmations now name the act they perform: "Delete hardware", "Delete topic",
  "Delete ecosystem", "Delete account"…, with "Keep it" as the safe choice and the
  destructive button in red (#373)
- The switch button on the actuators page is now "leaf"-coloured (#352)
- `SvelteKit` 2.26.0 is now the minimum required version (#311)
- Dropped the `humanize-duration` dependency in favour of a small inline helper in
  `computeServerUptime()`, trimming the home page bundle (#308)
- Fewer fonts loaded on the home page (#309)

### Fixed
- The engine settings page listed **every** ecosystem in the store rather than only those
  belonging to that engine, and resolved a deletion against a different, shorter arra. 
  The list is now built from the engine's own `ecosystems` field, which makes the row index 
  correct by construction (#351)
- The frontend server could hang for good: its `stdout` was piped but never read, so the
  Node/Vite process blocked as soon as it had written enough output to fill up the pipe
  buffer (#360)
- The frontend process is now stopped cleanly: it is waited for (and killed if it does not
  stop in time) rather than left behind as a zombie, and the development server is started
  through `vite` directly rather than `npm run dev`, which did not forward signals to it
  and left it running, holding its port, after Ouranos had exited (#362)
- `FRONTEND_HOST` and `FRONTEND_PORT` are now honoured in both modes. They are passed as
  command-line flags to `vite`, and as the `HOST` and `PORT` environment variables to
  `adapter-node`, which does not parse command-line arguments and was always listening on
  `0.0.0.0:3000` (#362)
- The Vite development server no longer rejects requests coming through a reverse proxy
  that rewrites the `Host` header. Extra host names can be listed in the new
  `FRONTEND_ALLOWED_HOSTS` config option / `OURANOS_FRONTEND_ALLOWED_HOSTS` environment
  variable (comma-separated, `*` to accept any) (#359)
- Default return value of `fetchEcosystemSensorsSkeleton()` (#310)

### Development
- Dependencies updated, several across a major version: `vite` 8.2.1 (#363), `chart.js` and
  its dependencies (#365), `@fortawesome` 7.0.1 (#366), `eslint` and `@eslint/js` 10 (#367),
  `marked` 18 (#368), `prettier-plugin-svelte` 4 (#369), `@sveltejs/enhanced-img` 0.11 (#370),
  `@sveltejs/adapter-auto` 7.0.1 (#371), and `jwt-decode` 4, whose named `jwtDecode` export
  replaces the former default one (#372)
- False positive "state_referenced_locally" warnings silenced: the store seeding from `data`
  is a plain init-time read, not an `$effect`, because effects do not run during SSR (#355)
- "resolution-mode" warning fixed (#358), and the "Unused CSS selector" warning in
  `EcosystemCard` (#361)
- `.gitignore` updated and reordered (#356, #364)
- The purpose of `fix.js` is documented (#357)

---

## 0.11.0 — 2026-07-21

### Added
- Client-facing contract versioning: the REST and Socket.IO contract versions are checked
  at plugin registration and at connection, and a `ContractBanner` warns the user when the
  frontend and the server disagree (#304)
- Tooltips on the ecosystem and camera status circles on the home page (#284)
- Comments on pages with SSR disabled (#271)

### Changed
- Home page data loaded server-side through SvelteKit's `load`, saving a couple of
  round trips between the browser and the server (#300)
- `fetch{...}` functions split into pure `fetch{...}` (`queries.js`) and store-updating
  `sync{...}` (`actions.svelte.js`); credentials are passed through an `options` object
  so the pure fetchers can also be used server-side (#299)
- Gaia and server API calls parallelized on the home, environment and plants sensors,
  actuators, and ecosystem sensors pages (#280, #290, #291, #292)
- `getFreshStateData()` distinguishes unavailable data from empty data by returning
  `null`, and its call sites were updated accordingly (#281, #286)
- `ecosystemsState` updated ecosystem by ecosystem during the "ecosystems_heartbeat"
  event rather than (partially) overwritten (#293, #295)
- Only the values that actually change are updated during the "current_sensors_data"
  event (#290)
- Unnecessary API calls avoided on the home page: `canManage()` helper introduced, and
  `fetchCameraPicturesInfo()` gated on "recent_picture" when available (#278, #287)
- `getStatusClass()` and `computeEcosystemStatusClass()` return an "enum" (#279)
- Home page: data fetching messages improved, `HeaderLine` fixed, ecosystem name no
  longer repeated for unstarted or disconnected ecosystems, global `now` used in the
  page functions (#282, #285, #288)
- `fetchCalendarEvents()` also works without auth headers, returning public events for
  anonymous users (#301)
- `(open)` route group renamed to `(public)` (#289)
- Svelte 5 upgrade complete: all remaining stores replaced with `$state` runes (#268)
- Engines overview page treated as a "default" page type (#272)
- "Server info" box renamed to "Server status"; latency section always rendered (#262)
- Home page: ecosystem card simplified, "no-functionality" box removed, gaia API
  calls parallelized, "calendar" box only rendered when the service is enabled
  (#261, #263, #273, #274)
- Core layout improved (#264); health data fetching parallelized (#265)
- `Maintenance` and `Unreachable` pages centered (#269)

### Fixed
- `navigating` usages adapted to its change of behaviour (`navigating.to` /
  `navigating.from` rather than `navigating` itself) (#303)
- `ecosystemsSensorsData{Current,Historic}` data key in the sensors page (#302)
- Potential date issue in `fetchWarnings()` for unseen and unsolved warnings (#298)
- Service-dependent pages now guarded against unauthorized access (#260)

### Security
- Socket.IO authentication moved to connect time and the session token is no longer sent
  over it; joined rooms are tracked so they can be rejoined when a user logs in or out (#305)
- Session token no longer leaked in the SSR payload (#306)

### Development
- TypeScript adopted across the project and applied to the store, with types for `User`,
  `FlashMessage`, `AppState`, `GaiaState`, and the gaia, server, service, weather and
  wiki data structures (#294, #297)
- `ESLint` bumped to 9.39.4 (#267) and updated to work with TypeScript (#294)

---

## 0.10.0 — 2026-04-10

> Version bump to align with Ouranos core versioning.

### Added
- Weather events in the ecosystem settings page (#237)
- `build` subcommand added to the Python package (#236)
- Transitions when minimizing the menu (#240)
- `Image` component can be enlarged on click (#227)
- Shortcut to the camera page on the home page (#229)
- Quick link to ecosystem settings from the home page (#220)
- Nycthemeral info shown for ecosystems with at least one subsystem enabled (#218)
- Menu can be toggled on larger screens (#239)

### Changed
- Ecosystem settings page made accessible to all users (#221)
- `$app/store` upgraded to `$app/state` (#243)
- `Modal` fully refactored for Svelte 5: snippets for title and content, `$props`
  runes, `confirmationButtons` removed, inconsistencies fixed (#248, #249, #250, #251)
- `Image` simplified and fully adheres to Svelte 5 (#253)
- `BottomBar` logic simplified (#252); page guard for engine/ecosystem pages restored (#256)
- `Form`: values not changed by the user are no longer submitted; internal maintenance
  improved (#234, #247)
- Layout and `Table` inconsistencies fixed (#245, #246)
- Weather page: more information, better mobile rendering, graphs homogenized with
  the sensor page (#214, #215, #216)
- Actuator graphs drawn when the actuator is active or when there are enough data points (#254)
- `install.sh` and `update.sh` improved and migrated to `uv` (#219, #241, #255)
- Home page: ecosystems ordered by status (#226); `actuator` reference guarded (#225)
- `createEventDispatcher` replaced by callbacks throughout (#232)
- New "actuators" management field and `Functionality` nomenclature adopted (#222, #212)
- `$derived` used on variables from page `$props` (#217)
- Data fetching in `(core)`'s server layout parallelized (#257)

### Removed
- Python 3.9 and 3.10 support dropped (#242)

### Fixed
- `BottomBar` no longer appears on the home page when not required (#258)
- Calendar day ordering fixed (#213)
- Settings path on the home page fixed (#235)
- Hardware API calls fixed (#230, #231); hardware removed from config no longer
  fetched (#233)
- Static image URL warning fixed (#228)
- `adapter-node` version constraint relaxed (#244)

---

## 0.9.0 — 2025-05-25

> Version aligned to Ouranos core versioning (supersedes 0.1.0).

### Added
- Calendar page with full CRUD support, visibility control, and Monday start (#132, #134, #195)
- Wiki page (user-reserved) (#164, #182, #190)
- Health page (#167)
- Weather page with suntimes, smoothed graphs, and detailed information (#128, #147, #201)
- Account confirmation and password reset pages (#172)
- Admin page for user management and invitations (#179)
- Services toggle page (#148)
- `BottomBar` with ecosystem, engine, and server connection status (#107)
- Error page template with "go back" button (#114, #160)
- Camera page with `Image` component; enlarge on click (#110, #111)
- Actuator record graphs (#96)
- Server load page (#89)
- Countdown on `Switch` component (#146)
- Welcome email sent after registration (#194)
- "visibility" field for calendar events (#195)
- More nycthemeral info on the home page (#159)
- Socket.IO room join/leave events (#109)

### Changed
- Initial migration to Svelte 5: runes adopted where possible, stores retained (#129)
- Navigation menu improved: organised by ecosystem, transitions on phones (#81, #151, #177)
- Auth pages improved on phones (#178)
- `User` store reworked; server-to-client data transmission improved (#66)
- Pages grouped by permission level; ecosystems slugified; 404 on unknown ecosystems (#67, #145)
- `warnings` made a derived store (#152)
- Connection status displayed in `TopBar`; always visible on wide screens (#102, #104)
- Ecosystems/engines dynamic state split from static part (#168)
- Actuator graphs updated at a fixed interval and on data events (#197)
- Charts cleaned up on component destroy (#196)
- `Form` improved: required fields, file upload, empty values excluded from payload
  (#137, #154, #157, #166)
- `Table` improved: HTTP link support, custom data formatters (#140, #153)
- `Calendar` improved: Monday start, midnight boundary fix, readability (#188, #189, #198)
- `Modal` and `HeaderLine` adapted for Svelte 5 snippets (#165)
- Ecosystem settings table uniformized; weather graphs smoothed (#199, #201)
- `Config` made more robust; parameters passed to `.env` file (#191)
- Body color contrast increased; images size reduced (#204, #206)
- Fonts deferred on pages that rarely use them (#208)
- Ouranos `Plugin` system adopted (#209)
- Session cookie refreshed through the base layout (#207)
- Health data cached on the home page (#170)

### Fixed
- Actuator page: shown when recently active or currently active; records patched for
  active actuators with no recent state change (#108, #175, #176)
- `fetchWikiArticles` / `fetchWikiPictures` now use `API_URL` (#200)
- `fetchSensorsCurrentDataForMeasure` for plants on the home page fixed (#124)
- `Config.API_URL_LOCAL` no longer derived from `BACKEND_URL` by default (#193)
- `auth.css` removed (was interfering with `global.css`) (#138)
- `BottomBar` updated for slugified ecosystem names (#150)
- API call fixes: hardware, environment parameters, system data format (#93, #101, #230, #231)
- Redirect to the previous page after login (#126)
- Page reload attempted after account confirmation (#192)
- Calendar events refreshed after CRUD requests (#139)
- Weather and user data only fetched when actually needed (#32, #37)

---

## 0.1.0 — 2024-01-29

Initial public release. Bootstrapped from earlier work (2023-03-13).

### Added
- Base SvelteKit application structure with Python plugin wrapper (`ouranos_frontend`),
  installation and update scripts
- `Gauge`, `Graph`, `Modal`, `SlideButton`, `Table`, `Switch`, `ConfirmButtons`,
  `Form`, `WIPSign` UI components
- Navigation `Menu` with ecosystem/engine grouping
- Home page with ecosystem status boxes
- Sensors page with real-time updates via Socket.IO
- Ecosystem settings page
- Switches / actuators page
- Engines overview page
- About page
- Fallbacks for server connectivity issues

### Changed
- Migrated to Svelte 4 (#24) and SvelteKit 2 (#25)
- Actuator and light data cached and updated via Socket.IO (#31, #38)
