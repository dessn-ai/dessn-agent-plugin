# Mock switches — authoring, picking and the message API (v1)

A switch is a named dropdown over a preview's mock data ("plan", "signed in as"); each option edits the frame's copy of the collections and may hold or fail requests; a frame picks one per switch in its URL. Code: `packages/mocking/src/switches.ts` (data), `packages/mocking/src/request-ops.ts` (held, failed requests), `packages/runtime/src/mock-switch-agent.ts` (message API, refresh), `packages/compile/src/shell.ts` (mocks entry).

## Authoring

```ts
// dessn.mocks/switches.mock.ts — no default export needed
import { mock } from '@dessn/mocking'
import { users } from './data/users.data.mock'

mock.switch('plan', {
  pro: () => {},                                          // first option = default = the Library's data
  'nearly-out': ({ billing }) => billing.update('current', { plan: 'starter', generationsLeft: 12 }),
  free: ({ billing }) => billing.update('current', { plan: 'free', generationsLeft: 0 }),
})
mock.switch('deliverables', {
  full: () => {},
  empty: ({ deliverables }) => deliverables.clear(),
})
mock.switch('signed-in-as', Object.fromEntries(
  users.all().map((u) => [u.id, ({ session }) => session.update('me', { userId: u.id })]),
))
```

- An option gets `{ [collectionName]: MockCollection }` for every collection (`all get find where insert update upsert remove clear reset`), is synchronous, and throws on a write through a collection's imported handle (its copy applies).
- Module-level mock code runs before saved rows return: `users.all()` above is the Library's users, so all frames and the capturer list the same options. A collection a mock file writes while loading overwrites saved rows, then is seed plus picks or exactly the saved rows (so replayed shared `localStorage` carries no other frame's picks).
- Names and option ids: 1–80 characters, no whitespace, `:` or `,`; option ids no `~` (numeric picks). Key order is option order; the first, the default, should leave the data as it is. JavaScript puts whole-number keys (`'3'`, `'10'`) first, changing the default (noted; prefix them).
- A bad call never throws: it goes to `problems` and the console. One file registering a name twice: the last wins. A file without a default export is imported for its effects.

## Labels and glyphs

```ts
mock.switch('users', { ok, loading, error }, {
  label: 'Users',
  options: {
    loading: { label: 'Loading', glyph: 'skeleton' },
    error: { label: 'Server error', glyph: 'error' },
  },
})
```

The third argument tells the panel how to show them. `glyph` maps to an icon; suggested: `skeleton`, `error`, `empty`, `many`, `long-text`, `offline`, `slow`. Both cut at 120 characters; info for a missing option or of a wrong shape is noted and dropped. `switches.list` adds `label`, `glyph`, `optionInfo: { [option]: { label?, glyph?, range?, default? } }` where declared; the static scan reads them from a literal (one identifier hop per value; identity registry.ts).

## Numeric options

```ts
mock.switch('users', {
  ok: () => {},
  many: ({ users }, n = 50) => { users.clear(); for (let i = 0; i < n; i++) users.insert(fakeUser(i)) },
}, { options: { many: { label: 'Many', glyph: 'many', range: [1, 5000], default: 50 } } })
```

`?dessn_switch=users:many~1200` passes 1200 as the second argument. Numeric: info declares `range` or `default`, or the function a second parameter (`n = 50` counts). Clamped to the range, else 0–10,000 (a 10^9 typo hangs it), noted; none: `default`, else `undefined`. Canonical: `many` for none or the default, else `many~1200`; `switches.set({ picks: { users: 'many~1200' } })` works live, `list` shows `current: 'many', value: 1200`. A number on a non-numeric option, or non-digits: `BAD_ARGS` (from the URL: noted, default). The static scan lists `numeric: [ids]` and declared `range`/`default` in `optionInfo`.

## A name two files register

Setup's `dessn.mocks/switches.mock.ts` and a frame's `dessn.mocks/controls/<frame>.mock.ts` may both register `users`. The first keeps it (the entry imports files directly in `dessn.mocks/` by name; files a frame imports run after); the later is refused with a problem naming both (`mock.switch('users') in ./dessn.mocks/controls/home.mock.ts is refused: ./dessn.mocks/switches.mock.ts registered 'users' first; rename one of them`); `list` returns `collisions: [{ name, kept, refused: [files] }]`. Hot edits: a re-running owner keeps it, a refused file stays refused, an owner dropping it hands it to the first refused; a file newly naming what a later-sorting file in its directory owns takes it. An unknown file's registration (no stack frame names a mock file) replaces in place. The static scan agrees (top-level, then nested): the kept entry lists `refusedIn: [files]`.

## mock.onSwitch: deriving app state again in place

```ts
mock.onSwitch(({ reason, changed, param, collections }) => {
  peopleStore.setState({ people: indexPeople(collections.notes.all()) })
})
```

Runs after every switch rebuild (`set`, `reset`, `write`, `hmr`), before `dessn:mock:changed`, with live collections, for state the app derived from rows while loading (Granola's People index), else a reload (5.5 s against a 24–91 ms rebuild). If every handler finished cleanly, only stale requests and later readers (a hook while rendering) decide the refresh: `none` or `refetched`. A returned promise is awaited (`settled()` on the page global) up to 5 s; a throw or rejection goes to `problems`, not the app, and the refresh reloads. Register from mock files: a re-running one keeps exactly this run's handlers (an app module's hot edit would add another).

## Loading and Error: holding and failing requests

```ts
mock.switch('users', {
  ok: () => {},
  loading: ({ $requests }) => $requests.hold('GET /api/users'),
  error: ({ $requests }) => $requests.fail('GET /api/users', { status: 500, body: { message: 'Server error' } }),
  offline: ({ $requests }) => $requests.fail(['/api/*', 'convex *'], { network: true }),
  slow: ({ $requests }) => $requests.delay('GET /api/users', 2000),
})
```

An option gets `$requests` (a collection so named wins, noted); its ops apply while picked, and every build (pick, hot edit, `data.reset`, boot) replaces the set. The last matching op wins; a batch (tRPC, GraphQL) is held if any part is.

Patterns, one per request, matched as mocks match:

| Pattern | Matches | Hold | Fail |
|---|---|---|---|
| `'GET /api/users'`, `'/api/users'` (any method), `'POST https://api.x.com/v1/*'` | fetch, XHR (url-match.ts), Supabase REST, `mock.sse`, fetch streams | pending | `status` (500), `body` (`{ message }`), `headers`; `network: true`: fetch `TypeError` / XHR error |
| `'graphql GetUsers'` | GraphQL over HTTP, by operation name | pending | `200 { data: null, errors: [{ message, extensions: { code, …data } }] }` (or `status`); per batch item |
| `'trpc user.list'` | a tRPC procedure (batch path, namespaced link) | batch pending | tRPC's shape: `code` (`'FORBIDDEN'`, or from `status`), its HTTP status, `data` (`{ zodError }`); in a mocked batch that call alone, in the client's transformer and stream format (trpc.ts) |
| `'convex messages:list'` | a Convex function, socket and HTTP | no answer (`useQuery` stays `undefined`) | `QueryFailed` / failed response: `ConvexError` with `data` if given, else `Error` (no `errorData`); HTTP: 560 |
| `'WS wss://host/socket'` | a mocked WebSocket (`mock.ws`, Convex, Action Cable) | stays `CONNECTING` | `error`, `close` 1006 |

Names may hold `*` (`'trpc user.*'`); a bad pattern throws. Not covered: requests no mock layer sees (native `EventSource` without `mock.sse`, unmocked WebSocket, Web Worker fetch), `graphql-ws` subscriptions, failing part of a GraphQL batch or of an unmocked tRPC batch (both go on unchanged), and superjson or stream format for an unmocked failed tRPC call (plain JSON).

- `delay(pattern, ms)`, a slow network (skeleton → content): the usual answer, `ms` late; then a matching fail fails or hold holds. The last matching delay wins; it covers hold's protocols (mocked WebSockets stay `CONNECTING`). `ms` clamps to 0–60 s, noted (`hold` is endless); a non-number throws. A live set moves the deadline to asked time plus the new delay (none: released). A delayed Convex query waits again after each data change. Delayed requests are in flight: page work, never held, awaited by captures. `list` shows `{ op: 'delay', pattern, by, ms }`; the static scan has `ms` when literal.
- A released held request goes on as if just asked (its mock, the new pick's failure, or the network); an aborted one rejects with `AbortError`. The engine's own transport (`/__dessn/*`, hot updates, the lazy-compile trigger) is never held or failed.
- `switches.list` adds `requests: [{ op, pattern, by }]` in effect (`by`: `switch:option`); the static scan, `requests: { [option]: [{ op, pattern }] }` (identity registry.ts), so Loading and Error options show with no page.

## Generated app states

`dessn mock generate` ends by writing `dessn.mocks/switches.mock.ts` (project/src/mock-states.ts): one switch per boundary group from the registry (no walk, no types), making Empty, Loading, Failed to load and Save fails picks. `dessn mock states [appRoot]` writes it for older projects in milliseconds (`--analysis <json>` picks groups past the cap; `--dry-run`).

- Groups: a tRPC router (minus a first segment most share: `viewer.bookings.get` → `bookings`), a REST resource (first static segment after `api|v1|rest`), a GraphQL entity type (root field type, connection node, payload object; the resolver notes `// types: Person`), a Convex module. Kebab-case; generic names (`users`, `me`, `session`…) get the transport or parent prefixed (`viewer-me`, `rest-users`).
- Options where they apply, `as_is` first (no param). `empty` clears what the group's list reads answer (`.all()`, `.where()`): never session, auth, flag or local-store collections, nor what a signed-in-user read (`viewer.me.get`, `GET /api/me`, `GetCurrentUser`) answers from; schema-resolver shared rows lose the group's `__typename`; sampled answers (Relay connection, untyped placeholder) get no `empty`, said in the header. `loading` holds the group's reads, `error` fails them (tRPC `INTERNAL_SERVER_ERROR`, REST 500, GraphQL and Convex defaults), `save_fails` its mutations (REST 422, tRPC `BAD_REQUEST` plus a zod field error on one input field where the mock's header names its input, filling `zodError` in `data` as `errorFormatter` does).
- Stamped `@dessn-generated`: `--refresh-generated` and `dessn mock states` rewrite it while unedited; edited, it is the project's. Beside a project-written `switches.mock.ts` the states go to `app-states.mock.ts`; names another file registers are skipped. Past 150 groups, only those analysed routes reach are written, the rest listed. Anonymous GraphQL operations get no pattern.
- `empty` breaks pages assuming a row (`get(id)!` is `undefined`); the header names those reads. Use it on list pages.
- Each info has `scope: 'app'` and literal `touches` (what `empty` clears, what `loading`/`error`/`save_fails` hold or fail): no option runs to find them.

## Scope, touches and what the page read (the card's App states section)

```ts
mock.switch('bookings', { … }, {
  label: 'Bookings',
  scope: 'app',                                        // an app state: the card's App states section
  touches: { collections: ['bookings'], requests: ['trpc viewer.bookings.get', 'trpc viewer.bookings.confirm'] },
  options: { … },
})
```

- `scope`: a short string in `switches.list`; `'app'` is an app state; non-strings noted, dropped.
- `switches.list({ touches: true })` adds per switch `touches: { collections: string[], requests: string[] }` (written collections; held, failed or delayed patterns) and `read: { collections: string[], requests: string[], switches: string[], complete: boolean }`:
  - `touches`: declared, else each option runs once on scratch seed copies with a recording `$requests` (nothing held or asked, live rows untouched); a throwing one keeps what it touched first, noted (`touches: option 'x:y' threw: …`); numeric ones get their default. Cached until the mocks entry re-runs. This runs in the live page, so options doing more (a timer, a click, a setState) declare touches (`dessn-states` does).
  - `read.collections`: read since boot by the page or its mocks (not mock files loading, hot checks, replays). `read.requests`: asked since boot (fetch, XHR, Convex, mocked sockets) as patterns (`trpc bookings.list`, `graphql GetUsers`, `convex messages:list`, `GET /api/users` without query or own origin, `WS wss://…`); the first 2,000 distinct, then `complete` false. `read.switches`: switches whose touches meet those reads, in list order; the card shows these.
- Free until asked (`noteRequest` ~0.7 µs). 210 generated switches: 2.5 ms; hand-written: ~600 ms first, 1.5 ms cached. `read.switches` matches only requests since the last ask (1,000: ~260 ms, then 0.5 ms).
- Older engines: no `scope`, `touches`, `read` (no App states section). The static answer: `scope`, declared `touches`.

## Picking

`?dessn_switch=name:option,name:option` — an unmentioned switch is at its default.

- Canonical: non-default picks by name; no param when all default. Options run in definition order, not URL order.
- Read from the outer query, else a hash router's fragment (`/#/p?dessn_switch=…`), copied out (history.replaceState) so hash navigation can't lose it. Hash routes keep it in the fragment (all the capture key reads).
- Not reserved: part of the route and capture key (each combination captured). An unknown switch or option falls back to the default, in `problems`; the URL keeps it, so a renamed-away pick returns with its option.
- The runtime keeps the live value on every URL the app writes to history (embed-params.ts), replacing app-written values (removed when ''), query and fragment alike: a router, unaware of a switch's replaceState, writes back its boot picks.
- In-app moves follow the URL (`followUrlSwitches`): a popstate (back, forward, or after a pushState, as the worker's in-app load sends) applies the address's picks (none named: defaults); a push naming none is an app link, keeping live picks (the worker sends an empty `dessn_switch=` for defaults); a pushState or replaceState with picks the document never had applies them. They go through exact `switches.set({param})` (unknown names dropped; `FROZEN` on restore) before the router hears. `__dessnMock.urlApplied()` resolves to the latest `{href, param, reply}` (null before any).

## What applying does

Build: current options run in definition order on scratch seed copies (made on first use); each changed collection is written once (Convex, Zero, `mock.ws` re-push; saved rows rewritten), all before any subscriber hears. A new pick rebuilds from seed only collections options write, before or now (resetting what the app saves while loading would reload every pick). `data.reset` restarts every collection the frame wrote. Options don't undo.

Re-asked: exactly the mocked queries whose handler read a changed collection (via own handles, `import { prototypes } from './data/…'`, or context). Convex re-runs subscriptions over changed collections (one that read none, on any change); tRPC keeps each call's reads in the ledger and refetches only stale procedures' react-query queries (other keys, REST and GraphQL caches refetch as before, judged by re-asking the handler). Build writes and `mock.onSwitch` writes right after never count as a query's own, though an async handler started by the first collection still answers at the next write (store.ts `committingMockData`); else Convex drops the second write as made "while answering a query". A ledger past its cap (512) reports `partial` and refetches every react-query query. `mock.onSwitch` is for derived app state, not queries.

A throwing option changes nothing: a live `switches.set` naming it answers `OPTION_THREW`; elsewhere (boot, hot edit, another switch's set, reset) it falls back to the default, and a throwing default leaves its switch out; `problems` says which.

On load, the entry applies URL picks and saved rows right after importing mock files, before installing handlers, so `mock.setup`, the boot gate and the app read switched data.

## The message API (postMessage, v1)

Parent → preview:

```js
iframe.contentWindow.postMessage({ type: 'dessn:mock:call', v: 1, id, op, args }, previewOrigin)
```

Preview → parent (to the caller's origin only):

```js
{ type: 'dessn:mock:result', v: 1, id, ok: true, result }
{ type: 'dessn:mock:result', v: 1, id, ok: false, error: { code, message, ...details } }
```

| op | args | result |
|---|---|---|
| `switches.list` | `{ touches?: boolean }` | `{ switches: [{ name, options, default, current, value?, label?, glyph?, optionInfo?, scope?, touches? }], param, frozen, problems, requests, collisions, read? }` (`touches`, `read`: only with `touches: true`) |
| `switches.set` | `{ picks: { name: option \| 'option~n' \| null }, exact?: boolean }` | `{ switches, param, changed, requests, requestsChanged, refresh }` |
| `data.write` | `{ edits: [{ collection, op, id?, row?, patch?, rows? }] }` | `{ applied, missing, changed, refresh }` |
| `data.reset` | — | `{ changed, refresh }` |

- `switches.set` merges picks; `null` is the default; `exact: true` resets unnamed switches (the canvas sends a route's whole picks so). Same picks change nothing.
- `data.write` ops: `insert {row}`, `update {id, patch}`, `upsert {id, row, patch?}` (merge `patch ?? row`, or insert `row`), `remove {id}`, `clear`, `set {rows}`; validated first, all or none; `missing`: ids matching no row. They last until a pick rebuilds that collection or `data.reset` (Library data plus current picks).
- `param`: the canonical `dessn_switch`, already in the URL; `changed`: collections whose rows changed; `requests`: holds and fails in effect, `requestsChanged` if they changed (`ok`/`loading`/`error` picks change no row yet refresh); `refreshDetail`: why, in words.
- `refresh`: `none`, `refetched` (caches, Next server refresh or React-tree remount; mock-data-refresh.ts) or `reloading` (announces `lifecycle/reloading`, the canvas veils it with its last picture, it reloads after this reply with URL and rows changed; later calls answer `RELOADING`: call the next page).
- Stale: answered GETs whose handler now answers differently; tRPC calls whose handler read a changed collection (refetched by procedure, not the whole batch); plain POSTs (a Next server action, a query endpoint) answering differently when re-asked read-only. A POST writing mock data is a write, unreported; one that can't be re-asked (async, a `Response`) is reported as a write: caches or a remount re-ask, never a reload.
- Holds and fails changing: a request taken under another verdict is stale, refetched; released ones are answered. An on-screen answer a pick now holds or fails means an immediate reload (caches keep it through a refetch or its error; only a new page shows the loading or error state). Failing the already failed (Error to Offline) refetches.
- A stale answer a flag SDK read (built with `optimizelyDatafile`, `launchDarklyEvalx`, `statsigInitialize`…): immediate reload (SDKs keep flags in module state; Optimizely polls every 10 s).
- Rows read outside a request: while loading (module-level app or module-mock code, a `mock.setup`), immediate reload; while rendering (a module mock's hook), a remount after the caches, restarting state built from rows (a form), or the reload if none is possible. Each reader (by stack frame) must re-read by the remount's render end; one re-reading only on mount (Pencil's `getGlobalProps`) means the reload.
- Caught up: every stale answer re-requested and every changed collection read outside a mock request (a module mock's `fetchUsers = () => users.all()`, a hook over `mock.module`, a setup copying rows to storage) re-read. Order: caches and Next server refresh, remount, reload.
- Errors: `BAD_ARGS`, `UNKNOWN_OP`, `UNKNOWN_SWITCH` (`switches`), `UNKNOWN_OPTION` (`options`), `UNKNOWN_COLLECTION` (`collections`), `OPTION_THREW` (`switch`, `option`), `FROZEN`, `NO_MOCKS` (no mocks entry), `RELOADING`, `VERSION` (`supported: [1]`), `INTERNAL`.
- One call at a time, in arrival order, each after the previous refresh.
- Each change posts `{ type: 'dessn:mock:changed', v: 1, switches, param, reason }` to the trusted parent; `reason`: `set`, `write`, `reset`, `hmr` (refreshed by the hot handoff's verdict).
- Calls are honoured only from the embedding parent at a trusted origin (parent-origin.ts).

Headless (Playwright, the agent's browser): `window.__dessnMock.switches.list()`, `.switches.set(args)`, `.data.write(args)`, `.data.reset()`, `.call(op, args)`, resolving to `{ ok, result | error }`.

`window.__dessnMock.dirty()` (synchronous): `false` when a fresh load of the URL builds the same mock data, whatever the picks and saved rows.

- Each build records the rows options built per collection (store.ts `picked`, a JSON hash; resumed rows compare equal). A collection no option builds is dirty once written, one they build once it differs; other picks rebuild what they build differently, dropping writes there.
- `true` for app writes (a mutation or form post answered by writing, a module mock's or boot write), `data.write`, resumed rows holding them, a changed seeded `mock.localStore` key or written in-page `chrome.storage`, and a session row reading unlike a fresh load: a sign-in on a `signedOutRoutes` route (rows matching or not), a document loaded on a `publicRoutes`/`signedOutRoutes` page that routed on, one a link opened. Not IndexedDB.
- `data.reset()` makes it `false`. A mocks package before `dirty` answers `true`; a page without mocks `false`.

`window.name` names the frame's save scope (persist.ts) from its first saved write (pick rows too), at once with a session row, keeping the frame's session view for documents its page opens (link, form post, reload; session-routes.ts); documents another origin or no page opened (canvas mount, capturer, worker) start from their route's view. The worker uses `dirty()` when present (`typeof __dessnMock?.dirty === 'function'`), else `window.name` empty and no collection dirty.

## The engine control API

The four ops on `POST /__dessn/rpc` (`{ op, payload }`) and the control socket, payload `{ probe, ...args }`, via the state command channel. `probe` (the page's `__DESSN_DOCUMENT_PROBE_ID__`; `state.query?verbose=1` lists them) picks a page: required by `switches.set`, `data.write`, `data.reset` (400 `BAD_ARGS`; every frame, capture page and agent tab is connected); `switches.list` without it asks the first to answer.

- `switches.list`: `source: 'page'`, or in 2 s the static scan (`source: 'static'`, `current` = default, `options: null` for computed ones like `signed-in-as`). Others: 409 `NO_PAGE`, 409 `FROZEN` / `NO_MOCKS`, or 400 with the page's code.
- A change here lives in that page only; only the canvas host and worker save picks to a frame's route.

## The agent (workspace worker)

Frame handles (packages/workspace-worker `tools/switches.ts`, `connectors/canvas.ts`, `connectors/sandbox.ts`):

- `f.nue.switches()` (`sandbox.switches({})` in Library programs): `switches.list` over the control socket, no compiler wait (static scan in about 2 s with no page) → `{ switches: [{ name, options, default, current }], param, source, frozen?, problems? }`; `current` and `param` from the frame's route (a sandbox's pages can differ). Engines without switches answer `{ ok: false, status: 'unsupported' }`, no session yet `{ ok: false, status: 'unavailable' }`. Call it before writing a switch: engines 3.0.78 and earlier import a default export from every `*.mock.ts` and lack `mock.switch`, so a `switches.mock.ts` stops the build.
- `f.nue.setSwitches({ plan: 'free' })` (flat `setSwitches({ frameId, picks })`) checks picks (unknown ones throw, naming the valid), merges them canonically (`null` = default) and saves the route via setRoute's conflict-checked write (surviving reloads, captured alone). A playing frame reloads with the new route until the canvas applies `dessn_switch`-only changes in place. A route naming a state (`dessn_state`, a token, a preset) answers `{ ok: false, code: 'frozen' }`. With no page open, an existing pick of a switch the scan can't see (runtime name) is kept, a new one refused with a hint to open the page.
- `createFrame`, `setRoute`, `explodeState`, `createSurface` take routes with the param; on a hash route an outer `?dessn_switch=` moves into the fragment (all its picture key reads).

## Interplay

- **Frame writes**: each saved collection options write records a hash of their build; a reload keeps those built alike, other picks, options, constants or seeds restart that one. A new iframe, and every capturer or agent-browser load (they clear `window.name`), is seed plus URL picks.
- **Captures of a loading pick finish** (a held request is the picture, not work): the mock layer ends its activity count (activity.ts) and lists held fetches, XHRs and sockets on `window.__DESSN_MOCK_HELD__` (`{ held: WeakSet, listeners: Set, size }`); the tracker ends and names the unit (`held by a mock switch (a loading pick): fetch GET /api/users`, tracker.page.js); the data-layer signal discounts a cache unit per held HTTP request (data-layer-activity.ts; `size` excludes sockets). A socket the app closes is released.
- **Frozen delayed picks**: restore boots apply delays like holds (skeleton, then frozen rows); captures wait.
- **Frozen states win**: a restore boot (`__dessn_restore`) applies no switch to the (already switched) frozen rows; `switches.set`, `data.write`, `data.reset` answer `FROZEN`. URL holds and fails still apply: frozen loading or error states restore as such.
- **Hot edits**: a re-running file keeps exactly the switches it registered, in order (registering none, or deleted: the old until next load), rebuilding only what builds differently; a removed option is at the default.
- **Persistence**: holds and fails come from the URL alone (a reload holds again, `data.reset` keeps them). Pages without switches never rebuild.

## Measured (playground/seeds/spa copy, local dev, Chromium and WebKit)

Live `switches.set` with fetch in an effect: on screen in 2–7 ms, reply (`refetched`) ~280 ms. Fetched once at module load: `reloading` ~1.5 s, pick shown ~2.0 s. Pencil's seed (37 collections, ~40 reads): median ~290 ms in place. Hot edit of an option: ~110–150 ms, no reload.

## Device states (React Native and Expo)

A phone state (a recording paused at 0:22, camera/barcode, picked image or document, transcript, location off, Face ID failure, contacts/media/sensors/clipboard, Health, calendar, a denied permission) is a `dessnDevice` row an option updates: `paused: ({ dessnDevice }) => dessnDevice.update('recorder', { state: 'paused', durationMillis: 22000 })`. The engine's device stand-ins read it (dessn-engine `references/react-native.md`, "iPhone mode and the device"); no device module shim needed.
