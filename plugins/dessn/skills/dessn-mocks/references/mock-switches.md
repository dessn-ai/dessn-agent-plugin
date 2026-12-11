# Mock switches — authoring, picking and the message API (v1)

A switch is a named dropdown over a preview's mock data ("plan", "signed in as"); each option edits the frame's copy of the collections and may hold or fail requests; a frame picks one per switch in its URL. Code: packages/mocking/src/switches.ts and request-ops.ts, packages/runtime/src/mock-switch-agent.ts (message API, refresh), packages/compile/src/shell.ts (mocks entry).

## Authoring

```ts
// dessn.mocks/switches.mock.ts — no default export needed
import { mock } from '@dessn/mocking'
import { users } from './data/users.data.mock'

mock.switch('plan', {
  pro: () => {},                                          // first option = default = the Library's data
  free: ({ billing }) => billing.update('current', { plan: 'free', generationsLeft: 0 }),
})
mock.switch('signed-in-as', Object.fromEntries(
  users.all().map((u) => [u.id, ({ session }) => session.update('me', { userId: u.id })]),
))
```

- An option gets every collection by name (all, get, find, where, insert, update, upsert, remove, clear, reset), runs synchronously, and throws on a write through a collection's imported handle.
- Module-level mock code runs before saved rows return: users.all() above is the Library's users, so every frame and the capturer list the same options. A collection a mock file writes while loading overwrites saved rows, then is seed plus picks or exactly the saved rows.
- Names and option ids: 1–80 characters, no whitespace, colon or comma; option ids no tilde. Key order is option order; the first, the default, should leave the data as it is. JavaScript puts whole-number keys ('3', '10') first, changing the default (noted; prefix them).
- A bad call never throws: it goes to problems and the console. One file registering a name twice: the last wins. A file without a default export is imported for its effects.

## Labels and glyphs

A third argument tells the panel how to show them: `{ label: 'Users', options: { loading: { label: 'Loading', glyph: 'skeleton' } } }`. Suggested glyphs: skeleton, error, empty, many, long-text, offline, slow. Both cut at 120 characters; info of a wrong shape or for a missing option is noted and dropped. switches.list adds label, glyph and optionInfo (per option: label, glyph, range, default); the static scan reads them from a literal (one identifier hop per value).

## Numeric options

```ts
mock.switch('users', {
  ok: () => {},
  many: ({ users }, n = 50) => { users.clear(); for (let i = 0; i < n; i++) users.insert(fakeUser(i)) },
}, { options: { many: { label: 'Many', glyph: 'many', range: [1, 5000], default: 50 } } })
```

`?dessn_switch=users:many~1200` passes 1200 as the second argument. An option is numeric when its info declares a range or default, or its function takes a second parameter. The number clamps to the range, else 0–10,000, noted; none: the default, else undefined. Canonical: many for none or the default, else many~1200; `switches.set({ picks: { users: 'many~1200' } })` works live, and list shows current many, value 1200. A number on a non-numeric option, or non-digits: BAD_ARGS (from the URL: noted, default).

## A name two files register

Setup's dessn.mocks/switches.mock.ts and a frame's dessn.mocks/controls/<frame>.mock.ts may both register users. The first imported keeps it (files directly in dessn.mocks/ first, by name); the later is refused with a problem naming both files, and list returns collisions (name, kept, refused). On hot edits an owner dropping the name hands it to the first refused.

## mock.onSwitch: deriving app state again in place

`mock.onSwitch(({ reason, changed, param, collections }) => peopleStore.setState({ people: indexPeople(collections.notes.all()) }))` runs after every switch rebuild (set, reset, write, hmr), with live collections, for state the app derived from rows while loading (a People index), which else needs a reload (seconds against a ~50 ms rebuild). A returned promise is awaited up to 5 s; a throw or rejection goes to problems and the refresh reloads. Register from mock files.

## Loading and Error: holding and failing requests

```ts
mock.switch('users', {
  ok: () => {},
  loading: (c) => c.$requests.hold('GET /api/users'),
  error: (c) => c.$requests.fail('GET /api/users', { status: 500, body: { message: 'Server error' } }),
})
```

An option's argument also holds these request controls (a collection with that name wins, noted): hold, fail (offline is `fail(['/api/*', 'convex *'], { network: true })`) and delay (slow is `delay('GET /api/users', 2000)`). They apply while picked; every build (pick, hot edit, data.reset, boot) replaces the set. The last matching op wins; a batch (tRPC, GraphQL) is held if any part is. Patterns, one per request, match as mocks match:

- 'GET /api/users', '/api/users' (any method), 'POST https://api.x.com/v1/*': fetch, XHR, Supabase REST, mock.sse, fetch streams. Fail: status (500), body ({ message }), headers; network: true is a fetch TypeError or XHR error.
- 'graphql GetUsers' (by operation name). Fail: 200 with data null and errors [{ message, extensions: { code, …data } }] (or the status given); per batch item.
- 'trpc user.list'. Fail: tRPC's shape (a code, 'FORBIDDEN' or from the status; its HTTP status; data with zodError), in a mocked batch that call alone, in the client's transformer and stream format.
- 'convex messages:list'. Hold: no answer (useQuery stays undefined). Fail: a ConvexError with data if given, else Error; HTTP 560.
- 'WS wss://host/socket' (mock.ws, Convex, Action Cable). Hold: stays CONNECTING. Fail: error, close 1006.

Names may hold a star ('trpc user.*'); a bad pattern throws. Not covered: requests no mock layer sees (native EventSource without mock.sse, an unmocked WebSocket, Web Worker fetch), graphql-ws subscriptions, and failing part of a GraphQL batch or of an unmocked tRPC batch.

- delay(pattern, ms): the usual answer, ms late (0–60 s; hold is endless); the last matching delay wins. Delayed requests are page work, awaited by captures.
- A released held request goes on as if just asked; an aborted one rejects with AbortError. The engine's own transport is never held or failed.
- switches.list adds the requests in effect (op, pattern, by, ms); the static scan lists them per option, so Loading and Error options show with no page.

## Generated app states

dessn mock generate ends by writing dessn.mocks/switches.mock.ts (project/src/mock-states.ts): one switch per boundary group from the registry, with Empty, Loading, Failed to load and Save fails picks. dessn mock states [appRoot] writes it for older projects in milliseconds (--analysis <json> picks groups past the cap; --dry-run).

- Groups: a tRPC router (viewer.bookings.get gives bookings), a REST resource (first static segment after api, v1 or rest), a GraphQL entity type, a Convex module. Kebab-case; generic names (users, me) get the transport or parent prefixed (viewer-me, rest-users).
- Options where they apply, as_is first. empty clears what the group's list reads answer, never session, auth, flag or local-store collections or the signed-in user's read. loading holds the group's reads, error fails them (tRPC INTERNAL_SERVER_ERROR, REST 500), save_fails its mutations (REST 422, tRPC BAD_REQUEST with a zod field error).
- Stamped @dessn-generated: --refresh-generated and dessn mock states rewrite it while unedited; edited, it is the project's. Beside a project-written switches.mock.ts the states go to app-states.mock.ts. Past 150 groups, only those analysed routes reach are written.
- empty breaks pages assuming a row (get(id)! is undefined); the header names those reads. Use it on list pages.
- Each info has scope 'app' and literal touches, so no option runs to find them.

## Scope, touches and what the page read (the card's App states section)

The third argument may add `scope: 'app'` (the card's App states section) and `touches: { collections: ['bookings'], requests: ['trpc viewer.bookings.get'] }`.

`switches.list({ touches: true })` adds per switch touches (collections written; held, failed or delayed patterns) and read (collections, requests, switches, complete):

- touches: declared, else each option runs once on scratch seed copies with recording request controls (live rows untouched), cached until the mocks entry re-runs. Options doing more (a timer, a click, a setState) declare touches.
- read: collections read and requests asked since boot by the page or its mocks, as patterns (the first 2,000 distinct, then complete is false); read.switches lists switches whose touches meet those reads, which the card shows.

## Picking

`?dessn_switch=name:option,name:option` — an unmentioned switch is at its default.

- Canonical: non-default picks by name; no param when all default. Options run in definition order, not URL order.
- Read from the outer query, else a hash router's fragment (/#/p?dessn_switch=…), copied out so hash navigation can't lose it; hash routes keep it in the fragment.
- Part of the route and capture key (each combination captured). An unknown switch or option falls back to the default, in problems; the URL keeps it.
- The runtime keeps the live value on every URL the app writes to history, so a router writing back its boot URL keeps the picks.
- In-app moves follow the URL: back and forward apply the address's picks (none named: defaults); a push naming none is an app link, keeping live picks; a pushState or replaceState with new picks applies them before the router hears. `__dessnMock.urlApplied()` resolves to the latest href, param and reply.

## What applying does

Current options run in definition order on scratch seed copies; each changed collection is written once (Convex, Zero, mock.ws re-push; saved rows rewritten) before any subscriber hears. A new pick rebuilds from seed only collections options write. data.reset restarts every collection the frame wrote. Options don't undo.

Re-asked: exactly the mocked queries whose handler read a changed collection (Convex subscriptions, tRPC's stale react-query queries, REST and GraphQL caches). mock.onSwitch is for derived app state, not queries.

A throwing option changes nothing: a live switches.set naming it answers OPTION_THREW; elsewhere it falls back to the default, and a throwing default leaves its switch out; problems says which.

On load, URL picks and saved rows apply right after mock files are imported, before handlers install, so mock.setup, the boot gate and the app read switched data.

## The message API (postMessage, v1)

The parent posts `{ type: 'dessn:mock:call', v: 1, id, op, args }` to the preview's origin; the preview answers that origin with `{ type: 'dessn:mock:result', v: 1, id, ok, result }`, or ok false and error ({ code, message, …details }). Ops:

- switches.list { touches? }: switches (name, options, default, current, value, label, glyph, optionInfo, scope, touches), param, frozen, problems, requests, collisions, read.
- switches.set { picks: { name: option, 'option~n' or null }, exact? }: switches, param, changed, requests, requestsChanged, refresh. It merges picks; null is the default; exact: true resets unnamed switches. Same picks change nothing.
- data.write { edits: [{ collection, op, id?, row?, patch?, rows? }] }: applied, missing, changed, refresh. Ops insert, update, upsert (merges patch or row, else inserts row), remove, clear, set; validated first, all or none; they last until a pick rebuilds that collection or data.reset.
- data.reset: changed, refresh (Library data plus current picks).

- param is the canonical dessn_switch, already in the URL; changed lists collections whose rows changed; refreshDetail says why, in words.
- refresh: none, refetched (caches, Next server refresh or a React-tree remount) or reloading (the canvas veils it with its last picture; later calls answer RELOADING).
- Stale: answered requests whose handler now answers differently. An on-screen answer a pick now holds or fails, a stale answer a flag SDK read, or rows read while loading (module-level code, a mock.setup) mean a reload; rows read while rendering (a module mock's hook) a remount.
- Errors: BAD_ARGS, UNKNOWN_OP, UNKNOWN_SWITCH, UNKNOWN_OPTION, UNKNOWN_COLLECTION, OPTION_THREW, FROZEN, NO_MOCKS, RELOADING, VERSION (supported: [1]), INTERNAL.
- One call at a time, in arrival order, honoured only from the embedding parent at a trusted origin. Each change posts `{ type: 'dessn:mock:changed', v: 1, switches, param, reason }` (set, write, reset, hmr).

Headless (Playwright, the agent's browser): window.__dessnMock has switches.list(), switches.set(args), data.write(args), data.reset() and call(op, args), resolving to { ok, result or error }.

`window.__dessnMock.dirty()` (synchronous) is false when a fresh load of the URL builds the same mock data: true after app writes, data.write, a changed seeded mock.localStore key or chrome.storage, or a session row reading unlike a fresh load (a sign-in on a signedOutRoutes route); not IndexedDB. data.reset() makes it false. window.name names the frame's save scope from its first saved write, so documents its page opens keep the frame's session view; capturer and agent-browser loads clear it and start from seed plus URL picks.

## The engine control API

The four ops on POST /__dessn/rpc (op and payload) and the control socket, payload { probe, ...args }. probe (the page's __DESSN_DOCUMENT_PROBE_ID__) picks a page and is required by switches.set, data.write and data.reset; switches.list without it asks the first page, or answers from the static scan (source 'static'). A change here lives in that page only; only the canvas host and worker save picks to a frame's route.

## The agent (workspace worker)

- `f.nue.switches()` (sandbox.switches({}) in Library programs) answers switches (name, options, default, current), param, source, frozen and problems, current and param from the frame's route, with no compiler wait (the static scan in about 2 s with no page). Engines without switches answer status unsupported, no session yet unavailable. Call it before writing a switch: engines 3.0.78 and earlier lack mock.switch, so a switches.mock.ts stops the build.
- `f.nue.setSwitches({ plan: 'free' })` checks picks (unknown ones throw, naming the valid), merges them canonically (null is the default) and saves the route (surviving reloads, captured alone). A route naming a state (dessn_state, a token, a preset) answers code frozen. With no page open, a new pick of a switch the scan can't see is refused with a hint to open the page.
- createFrame, setRoute, explodeState and createSurface take routes with the param; on a hash route it moves into the fragment.

## Interplay

- **Frame writes**: a reload keeps collections options built alike; other picks, options or seeds restart them. A new iframe, capturer or agent-browser load is seed plus URL picks.
- **Captures of a loading pick finish**: a held request is the picture, not work (held requests are listed on window.__DESSN_MOCK_HELD__ and named by the tracker). A socket the app closes is released.
- **Frozen states win**: a restore boot applies no switch to the frozen rows; switches.set, data.write and data.reset answer FROZEN. URL holds, fails and delays still apply, so frozen loading or error states restore as such.
- **Hot edits**: a re-running file keeps exactly the switches it registered, rebuilding only what builds differently; a removed option is at the default.
- **Persistence**: holds and fails come from the URL alone. Pages without switches never rebuild.

## Measured (playground/seeds/spa copy, local dev, Chromium and WebKit)

A live pick with fetch in an effect shows in under 10 ms (reply ~280 ms); one fetched at module load reloads (~2 s); a hot edit of an option takes ~150 ms, no reload.

## Device states (React Native and Expo)

A phone state (a recording paused at 0:22, camera or barcode, picked image or document, transcript, location off, Face ID failure, contacts, media, sensors, clipboard, Health, calendar, a denied permission) is a dessnDevice row an option updates: `paused: ({ dessnDevice }) => dessnDevice.update('recorder', { state: 'paused', durationMillis: 22000 })`. The engine's device stand-ins read it (dessn-engine references/react-native.md, "iPhone mode and the device"); no device module shim needed.
