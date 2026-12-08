# Mock switches — authoring, picking and the message API (v1)

A switch is a named dropdown over a preview's mock data: "plan", "deliverables",
"signed in as". Each option is an ordinary function that edits the frame's copy of
the mock collections, and may hold or fail requests (Loading, Error); a frame picks
one option per switch in its URL. Code:
`packages/mocking/src/switches.ts` (the data), `packages/mocking/src/request-ops.ts`
(held and failed requests), `packages/runtime/src/mock-switch-agent.ts`
(the message API and the refresh), `packages/compile/src/shell.ts` (the mocks entry).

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

- An option gets `{ [collectionName]: MockCollection }` for every registered collection and
  uses the usual methods (`all get find where insert update upsert remove clear reset`). It
  must be synchronous. A write through a collection's own imported handle inside an option
  throws (the option's copy is what gets applied), so the option counts as throwing.
- Module-level code in the mock files runs while the mocks load, before this frame's saved
  rows are put back: `users.all()` above is the Library's users in every frame, so every
  frame (and the capturer) lists the same options. A mock file that writes a collection while
  loading writes over the frame's saved rows, as before; with switches, a collection is then
  the seed plus the picks, or exactly the frame's own saved rows (a mock that replays shared
  `localStorage` at load would otherwise carry another frame's picks into this one).
- Names and option ids: 1–80 characters, no whitespace, `:` or `,`. Key order is option
  order; the first option is the default and should leave the data as it is. JavaScript puts
  whole-number keys (`'3'`, `'10'`) first in number order: that changes the default, so it is
  noted in `problems` (the static scan orders them the same way); prefix them.
- Option ids also leave out `~`: it starts a numeric pick's number (below).
- A bad call never throws: it is listed in `problems` (and warned in the console). A name
  the same file registers twice: the last registration wins. A name two files register:
  see "A name two files register".
- A mock file without a default export is imported for its side effects.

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

The third argument tells the panel how to show the switch and its options instead of
guessing from the keys. `glyph` is a free string the panel maps to an icon; the suggested set:
`skeleton`, `error`, `empty`, `many`, `long-text`, `offline`, `slow`. Labels and glyphs
are cut to 120 characters. Info for an option the switch does not have, or of the wrong
shape, is noted in `problems` and left out. `switches.list` adds `label`, `glyph` and
`optionInfo: { [option]: { label?, glyph?, range?, default? } }` only where declared, so
switches without them list as before. The static scan reads the same fields when the
argument is a literal object (one identifier hop per value; identity registry.ts).

## Numeric options

```ts
mock.switch('users', {
  ok: () => {},
  many: ({ users }, n = 50) => { users.clear(); for (let i = 0; i < n; i++) users.insert(fakeUser(i)) },
}, { options: { many: { label: 'Many', glyph: 'many', range: [1, 5000], default: 50 } } })
```

`?dessn_switch=users:many~1200` passes 1200 as the option's second argument. An option
is numeric when its info declares a `range` or a `default`, or its function declares a
second parameter (read from its source, so `n = 50` counts). The number is clamped to the
declared range, else to 0–10,000 (a number from a URL builds rows: a typo of 10^9 would
hang the frame); a clamp is noted in `problems`. Without a number the option gets its
declared `default`, else `undefined` (its own default parameter applies). Canonical form:
`many` when the number is none or the default, else `many~1200`; `switches.set({ picks:
{ users: 'many~1200' } })` works live, and `list` shows `current: 'many', value: 1200`.
A number on an option that takes none, or one that is not digits, answers `BAD_ARGS`
(from the URL: noted, the default). The static scan lists `numeric: [ids]` and each
declared `range`/`default` in `optionInfo`.

## A name two files register

Setup's `dessn.mocks/switches.mock.ts` and a frame's own
`dessn.mocks/controls/<frame>.mock.ts` may both register `users`. Neither silently
replaces the other: the file that registered the name first keeps it (the mocks entry
imports the files directly in `dessn.mocks/` sorted by name; a file a frame imports runs
after them), and the later file's registration is refused, with a problem naming both
files (`mock.switch('users') in ./dessn.mocks/controls/home.mock.ts is refused:
./dessn.mocks/switches.mock.ts registered 'users' first; rename one of them`). `list`
returns `collisions: [{ name, kept, refused: [files] }]`. Hot edits keep the rule: the
owner that runs again keeps the name (edited in place); the refused file that runs again
stays refused; an owner that runs again without the name hands it to the first refused
registration. A hot edit that gives a file a name a file sorting after it in the same
directory owns takes the name (the next load would), and that file is refused. The same file registering a name twice keeps the last, and a registration
whose file is unknown (no stack frame names a mock file) replaces in place, as before.
The static scan resolves names the same way (top-level files first, then nested):
the kept entry lists `refusedIn: [files]` and a diagnostic names both.

## mock.onSwitch: deriving app state again in place

```ts
mock.onSwitch(({ reason, changed, param, collections }) => {
  peopleStore.setState({ people: indexPeople(collections.notes.all()) })
})
```

Runs after every rebuild the switches make (`set`, `reset`, `write` and a hot edit of
the mocks, `hmr`), before `dessn:mock:changed` goes out, with the live collections. State
the app built from the rows while it loaded (Granola's People index, built from notes at
load) otherwise only comes back with a reload (5.5 s with `reloading`, where the mock
rebuilt itself in 24–91 ms). When every handler finished without throwing, the refresh
no longer waits for (nor reloads for) the readers of the load: only the stale requests
and the app's later readers (a hook while rendering) decide, so the reply is `none` or
`refetched`. A handler may return a promise: the runtime waits for it (`settled()` on the
page global) before its refresh, at most 5 s (one that never settles must not hang the
switch call; the refresh then judges the page without it). A throw or a rejection is noted
in `problems`, never thrown into the app, and the refresh then reloads as before. A mock
file that runs again keeps exactly the handlers it registered this time; register from a
mock file (an app module's hot edit would add its handler again).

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

An option gets `$requests` beside the collections (a collection named `$requests`
wins and is noted in `problems`). What it asks for is in effect while the option is
the current pick; every build (a pick, a hot edit, `data.reset`, the boot) replaces
the whole set. For one request the last matching op wins; a batch (tRPC, GraphQL)
is held when anything in it is held.

Patterns, one string per request, matched the way mocks match:

| Pattern | Matches | Hold | Fail |
|---|---|---|---|
| `'GET /api/users'`, `'/api/users'` (any method), `'POST https://api.x.com/v1/*'` | fetch and XHR by method and URL pattern (url-match.ts); Supabase's REST, a `mock.sse` EventSource and fetch streams too | the fetch stays pending; the XHR stays open | `status` (500) and `body` (`{ message }`), `headers`; `network: true` rejects the fetch (`TypeError`) / errors the XHR |
| `'graphql GetUsers'` | a GraphQL operation over HTTP, by `operationName` or the document's name | pending | `200 { data: null, errors: [{ message, extensions: { code, …data } }] }` (a `status` makes it that status); a batch answers each |
| `'trpc user.list'` | a tRPC procedure (a batch path, a namespaced link) | the batch stays pending | tRPC's error shape, `code` (`'FORBIDDEN'`, or from `status`) and its HTTP status, `data` beside the code (`{ zodError }`); a mocked batch fails that call in its place, in the client's transformer and stream format (trpc.ts) |
| `'convex messages:list'` | a Convex function, over the sync socket and the HTTP client | a query gets no answer (`useQuery` stays `undefined`); a mutation or action gets no response | `QueryFailed` / a failed response, a `ConvexError` with `data` when given, else a plain `Error` (no `errorData` on the wire); the HTTP client gets its 560 |
| `'WS wss://host/socket'` | a mocked WebSocket (`mock.ws`, the Convex and Action Cable sockets) | stays `CONNECTING` | `error`, then `close` 1006 |

Names may hold `*` (`'trpc user.*'`). A pattern that does not parse throws, so the
option counts as throwing. Not covered: requests no mock layer sees (a native
`EventSource` without a `mock.sse` rule, an unmocked WebSocket, a Web Worker's own
fetch), GraphQL subscriptions over a socket (`graphql-ws`), a GraphQL batch that
fails only some of its operations, a tRPC batch that fails only some calls when no
tRPC mock answers it (both go on unchanged), and the superjson or stream format for
a tRPC call failed with no mock behind it (it gets the plain JSON shape).

- `delay(pattern, ms)` is a slow network, for watching skeleton → content: a matching
  request answers `ms` after it was asked, with the answer it gets otherwise (its mock's,
  the network's). The delay comes first, then hold and fail: a request a fail also matches
  fails after the delay; one a hold also matches is held once its delay ran out. The last
  matching delay sets `ms`. It covers every protocol hold does (fetch, XHR, GraphQL, tRPC,
  Convex over its socket and HTTP, mocked WebSockets stay `CONNECTING`). `ms` is clamped
  to 0–60 s (a capture waits for a delayed request, so a longer one only runs into the
  capture's deadline; `hold` is the endless one), noted in `problems`; a non-number throws.
  A live set moves a delayed request's deadline to its asked time plus the new pick's
  delay: a pick without one lets it go at once, as hold's release. A delayed Convex query
  waits again after each data change (the next answer is slow too). A delayed request is
  in flight: it counts as the page's work, never announced held, so a capture waits for it.
  `list` shows it as `{ op: 'delay', pattern, by, ms }`; the static scan with `ms` when literal.
- A held request goes on, as if asked just then, as soon as a pick no longer holds
  it: answered by its mock, failed by the new pick, or passed through. An aborted
  held fetch rejects with `AbortError`.
- The engine's own transport (`/__dessn/*`, hot updates, the lazy-compile trigger)
  is never held or failed.
- `switches.list` adds `requests: [{ op, pattern, by }]`, the ops in effect (`by` is
  `switch:option`). The static scan lists each option's statically known ops as
  `requests: { [option]: [{ op, pattern }] }` (identity registry.ts), so a list with
  no page open tells a Loading or Error option from a data one.

## Generated app states

`dessn mock generate` ends by writing `dessn.mocks/switches.mock.ts` (project/src/mock-states.ts): one
switch per boundary group, from the mocks the project has (the registry: no walk, no types), so a page's
Empty, Loading, Failed to load and Save fails states are a pick. `dessn mock states [appRoot]` writes it for
a project generated before (milliseconds; `--analysis <json>` picks the groups past the cap, `--dry-run`).

- Groups: a tRPC router (the procedure's router path minus a first segment most procedures share,
  `viewer.bookings.get` → `bookings`), a REST resource (the first static path segment after `api|v1|rest`),
  a GraphQL entity type (the root field's type, a connection's node, a payload's object; the schema
  resolver lists each operation's as `// types: Person`), a Convex module. Kebab-case. Generic names
  (`users`, `me`, `session`, …) get the transport or the parent router in front (`viewer-me`, `rest-users`).
- Options, only where they apply, `as_is` first (the Library's data, no URL param): `empty` clears the
  collections the group's list reads answer (`.all()`, `.where()`; never session, auth, flags or local-store
  collections, nor a collection or resolver type a read of the signed-in user (`viewer.me.get`, `GET /api/me`,
  `GetCurrentUser`) answers its one row from; a schema resolver's shared rows lose the group's `__typename`); a group whose reads answer a
  sampled value (a Relay connection, an untyped placeholder) has no `empty` and the header says so.
  `loading` holds the group's reads, `error` fails them (tRPC `INTERNAL_SERVER_ERROR`, REST 500, GraphQL and
  Convex defaults), `save_fails` fails its mutations (REST 422, tRPC `BAD_REQUEST`, plus a zod field error
  on one input field where the tRPC mock's header names its input: tRPC's `errorFormatter` puts
  `zodError` in the error's `data`, which `fail`'s `data` now fills).
- Stamped `@dessn-generated`: `--refresh-generated` (and `dessn mock states`) rewrite it while unedited; an
  edit makes it the project's (kept, and nothing written beside it). A `switches.mock.ts` the project wrote
  stays, and the states go to `app-states.mock.ts`. Names another file registers are left out (the first file keeps a name).
- Past 150 groups, only the groups the analysed routes reach are written; the rest are listed.
- Anonymous GraphQL operations (`query { … }`) get no pattern: their request carries no operation name.
- `empty` breaks pages that assume a row: a detail read of a cleared collection answers `undefined`
  (`get(id)!`); the header names those reads, in any group. Pick it on list pages.
- Each switch's info carries `scope: 'app'` and its `touches` (the collections `empty` clears, the
  patterns `loading`/`error`/`save_fails` hold or fail), literal, so neither a page nor the static scan
  runs an option to find them (next section).

## Scope, touches and what the page read (the card's App states section)

```ts
mock.switch('bookings', { … }, {
  label: 'Bookings',
  scope: 'app',                                        // an app state: the card's App states section
  touches: { collections: ['bookings'], requests: ['trpc viewer.bookings.get', 'trpc viewer.bookings.confirm'] },
  options: { … },
})
```

- `scope`: a short string, reported as `scope` on the switch in `switches.list`. `'app'` marks an app
  state; absent or anything else is not one. Not a string: noted in `problems`, left out.
- `switches.list({ touches: true })` adds, per switch, `touches: { collections: string[], requests:
  string[] }` (what its options write, and the `$requests` patterns they hold, fail or delay), and to
  the listing `read: { collections: string[], requests: string[], switches: string[], complete: boolean }`:
  - `touches`: the info's when it declares them (the generated file). Otherwise each option runs once,
    in order, each on its own scratch copies of the seeds with a recording `$requests`: nothing
    is held, failed or asked, the live rows are never written (a write through a collection's own
    handle throws, as in a build) and its reads of live rows count nowhere. An option that throws keeps
    what it touched before the throw and is noted in `problems` (`touches: option 'x:y' threw: …`); the
    list still answers. Numeric options run with their default number. Computed on the first ask,
    cached until the mocks entry runs again (any hot edit of a mock file). They run in the page that
    is asked, the live one: what an option does beyond its collections (a timer, a click, a store's
    setState) happens there, for every option. A switch whose options do more declares its touches
    (the design agent's `dessn-states` does; Lette, 11-10: each list ran the last state's steps on
    every frame of the page).
  - `read.collections`: the collections the page read since it booted, itself or through a mock
    answering its requests (not the mock files while they load, nor a hot check's or a replay's reads).
  - `read.requests`: the requests the page asked since it booted (fetch, XHR, Convex calls, mocked
    sockets), each as a pattern that matches it: `trpc bookings.list`, `graphql GetUsers`, `convex
    messages:list`, `GET /api/users` (the query left out, the page's own origin left out), `WS wss://…`.
    The first 2,000 distinct requests are kept; past them `complete` is false.
  - `read.switches`: the switches whose touches meet what the page read (a collection in both, or a
    touch pattern matching an asked request with the `$requests` matcher), in list order. The card
    shows these, so it needs no pattern matcher of its own.
- Nothing of it runs until asked: a page pays one Map entry per distinct request and a flag per
  collection read. Measured (Mac mini under load ~35, bun, median of 7): twenty-like, 210 generated
  switches: first ask 2.5 ms, cached 2.5 ms; the same 210 hand-written (every option runs, an `empty`
  that removes one type's rows from a shared 2,520-row collection): first ask ~600 ms, cached 1.5 ms;
  cal.com-like, 60 routers: generated 1.8 ms, hand-written 5.5 ms, cached ≤ 3 ms. `noteRequest` stays
  ~0.7 µs per request, as before. Matching `read.switches` is incremental: an ask matches only the
  requests asked since the last one (a page that asked 1,000 distinct requests, 210 generated
  switches: ~260 ms on the first ask, 0.5 ms after; it was ~650 ms on every ask).
- Older engines report neither `scope` nor `touches`/`read`: the card then shows no App states section.
- The static answer (no page, `source: 'static'`) carries `scope`, and `touches` only for switches that
  declare them (the scan runs no option); it has no `read`.

## Picking

`?dessn_switch=name:option,name:option` — an unmentioned switch is at its default.

- Canonical form: non-default picks sorted by name; no param when every switch is at its
  default. Options always run in switch-definition order, never URL order.
- Read from the outer query, else from a hash router's fragment (`/#/p?dessn_switch=…`);
  a fragment value is copied to the outer query (history.replaceState) so the app's own
  hash navigation cannot lose it. A route keeps the param where its query lives: the
  fragment for hash routes (the capture key reads only the fragment there).
- The param is not reserved, so it is part of the frame route and the capture key: each
  combination is captured on its own.
- An unknown switch or option falls back to the default and is listed in `problems`. The URL
  keeps the picks as the frame asked for them, so a pick a hot edit renamed away is back in
  effect when the option is.
- The runtime keeps the live value on every URL the app writes to history (embed-params.ts),
  like the embed params. Dessn owns the param: a value the app writes is replaced by the live
  one (removed when that is ''), in the query and in a hash route's fragment where the app
  wrote one. A router never sees a switch's own replaceState and writes the picks the page
  booted with from its stored location; kept, the next reload would boot them.
- A move inside the app follows the URL (runtime mock-switch-agent.ts `followUrlSwitches`):
  a popstate (back, forward, or one sent after a pushState, as the worker's in-app load
  does) applies the picks the address names (back or forward to an entry naming none: the
  defaults; a push naming none is an app's link, maybe with its own popstate, and keeps the
  live picks, so the worker names the defaults with an empty `dessn_switch=`); a pushState or
  replaceState naming picks this document never had applies them at once (a value it had is
  a stale router write, kept live as above, unless a popstate follows). The picks go in
  through `switches.set({param})` (exact, answered as the boot answers the URL: unknown names
  noted and left out; `FROZEN` on a restore boot) before the app's router hears the
  popstate, then the page catches up as after a panel call. `__dessnMock.urlApplied()`
  resolves to the latest one's `{href, param, reply}` (null before any), so a move ends in the
  page a fresh load of that URL gives.

## What applying does

Build: the current option of each switch runs, in definition order, on scratch copies of the
seeds (a copy is made when an option first uses a collection), and each changed collection is
written once (Convex, Zero and `mock.ws` re-push; the frame's saved rows are rewritten). Every
collection of the build is written before any subscriber hears of one, so a re-push never reads
half a build. A new
pick rebuilds from the seed the collections the options write, before or now; the frame's
writes to other collections stay (on Granola, a pick that also reset the preferences the app
saves while loading reloaded the page every time). `data.reset` starts every collection the
frame wrote over. Options never undo anything.

What is asked again is decided by what each answer read, not by what the option names: every
mocked query whose handler read a collection the pick changed answers again, through its own
handles (`import { prototypes } from './data/…'`) as much as through its context, and a query
over other collections does not. Convex keeps each subscription's reads and re-runs the ones
over the changed collections (one that read no collection re-runs on any change); tRPC keeps
each call's reads with its answer in the ledger, and the refresh refetches the react-query
queries of the stale procedures only (other keys, REST and GraphQL caches refetch as before;
their answers are judged by asking the handler again). Measured on Dessn's Team prototypes page
(10-28): a Busy team pick wrote projects, then prototypes; the Convex mock re-answered its
queries inside the projects write, ignored the prototypes write as one made "while answering a
query", and the count line stayed at "3 prototypes" while the grid flooded only after a remount.
The build's writes, and what the `mock.onSwitch` handlers write right after it, are never taken
for a query's own: an async query handler the first collection started is still answering when
the next one is written (store.ts `committingMockData`). When the ledger has dropped answers (past
its cap of 512), the report says `partial` and the refresh refetches every react-query query: a
query whose answer fell off the ledger cannot be judged. `mock.onSwitch` stays for state the app
derives itself, not for queries.

An option that throws changes nothing. A live `switches.set` that names it answers
`OPTION_THREW`. Anywhere else (the boot, a hot edit, a set naming another switch, a reset) its
pick falls back to the default, and a default that throws leaves its switch out of that build;
`problems` says which.

On load, the generated mocks entry applies the URL picks and the frame's saved rows right
after importing the mock files and before installing the handlers, so the setups
(`mock.setup`), the boot gate and the app all read the switched data.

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

- `switches.set` merges into the current picks; `null` means the default; `exact: true`
  resets every switch not named (the canvas sends the whole route's picks this way). The
  same picks change nothing (the frame's writes stay).
- `data.write` edit ops: `insert {row}`, `update {id, patch}`, `upsert {id, row, patch?}`
  (merge `patch ?? row` into the row, or insert `row`), `remove {id}`, `clear`,
  `set {rows}`. Every edit is validated first and all apply together, or none. `missing`
  lists the edits whose id matched no row. These are frame writes: they last until a pick
  rebuilds that collection, or `data.reset`.
- `data.reset` rebuilds from the Library's data plus the current picks.
- `param` is the canonical `dessn_switch` value, already written to the page's URL.
  `changed` names the collections whose rows changed; `requests` lists the held and
  failed requests now in effect and `requestsChanged` says they changed (a pick
  between `ok`, `loading` and `error` changes no row and still refreshes the page).
- `refreshDetail`: why, in words (what was refetched through what, or why it reloads).
- `refresh`: `none` (no answer the app holds changed), `refetched` (the app's data caches,
  the Next server refresh or a remount of its React trees asked again —
  mock-data-refresh.ts), or `reloading` (nothing brought them back: the page announces
  `lifecycle/reloading` — the canvas veils the frame with its last picture — and reloads
  right after this reply; the URL and the saved rows already carry the change). Calls that
  arrive after a `reloading` reply answer `RELOADING`: call the page that loads next.
- Which answers went stale: every GET the page had answered whose handler now answers
  differently, every protocol call (tRPC) whose handler read a changed collection (named by
  procedure: the refresh refetches those calls and leaves the batch's others), and every plain POST (a Next server action, a query endpoint) whose handler,
  asked again read-only, answers differently. A POST whose handler writes mock data is a write
  and never reported; one that cannot be asked again here (async, a `Response`) is reported as
  a write: the page's caches or a remount ask for it again, but it never costs the reload.
- A change of the held and failed requests: each request the page had taken under
  another verdict is stale (a failed answer now ok, an answer now failed), refetched as
  above. Requests still held when a pick lets them go are answered then, with nothing
  to refetch. An answer the page already shows that a pick now holds means the reload
  at once: a refetch would leave the cached answer on screen, only a new page shows
  its first load's loading state. The same for an answer the page took that a pick now
  fails (an Error pick on a page showing that data): the app's cache keeps the data on
  screen through a refetch's error, so the page reloads and shows its fresh load's
  error state. A pick that fails what already failed (Error to Offline) refetches: the
  page shows no data from those reads.
- A stale answer a feature flag SDK read (its handler built a flag payload with the mocking
  helpers: `optimizelyDatafile`, `launchDarklyEvalx`, `statsigInitialize`, …): the reload at once.
  The SDK keeps flag values in module state and applies new ones on its own terms (Optimizely
  polls every 10 s), so a refetch or a remount does not show them.
- Rows the app read itself, outside a request: read while the page loaded (module-level code
  of the app or a module mock, a `mock.setup`) means the reload at once, since only a reload
  computes that again; read while rendering (a module mock's hook) means a remount after the
  caches, even when every answer came back, so component state built from the rows (a form)
  starts again, as after a hot edit of the hook. No remount possible: the reload. Each reader
  (the code calling the collection, by its stack frame) must read again, by the end of the
  remount's render: a loader that reads them again only later, on mount, into app state
  (Pencil's bootstrap `getGlobalProps`, whose user the profile form took before it came back)
  means the reload.
- What counts as caught up: every read answer the change made stale was requested again,
  and every changed collection the app reads itself, outside a mock request (a module mock's
  `fetchUsers = () => users.all()`, a hook over `mock.module`, a setup that copied rows into
  storage), was read again. The data caches and the Next server refresh go first, then a
  remount of the React trees, then the reload.
- Errors: `BAD_ARGS`, `UNKNOWN_OP`, `UNKNOWN_SWITCH` (`switches`), `UNKNOWN_OPTION`
  (`options`), `UNKNOWN_COLLECTION` (`collections`), `OPTION_THREW` (`switch`, `option`),
  `FROZEN`, `NO_MOCKS` (no mocks entry on the page), `RELOADING`, `VERSION` (`supported: [1]`),
  `INTERNAL`.
- One call at a time: calls run in arrival order, each after the previous one's refresh.
- After every change the page posts `{ type: 'dessn:mock:changed', v: 1, switches, param,
  reason }` to its trusted parent; `reason` is `set`, `write`, `reset` or `hmr` (a hot edit
  of the mocks; the hot handoff's own verdict refreshes that one).
- Trust: calls are honoured only from the embedding parent at a trusted origin (the snap
  agent's rule, parent-origin.ts).

Headless callers (Playwright, the agent's browser) have the same four on the page:
`window.__dessnMock.switches.list()`, `.switches.set(args)`, `.data.write(args)`,
`.data.reset()` and `.call(op, args)`, each resolving to `{ ok, result | error }`.

`window.__dessnMock.dirty()` (synchronous, a boolean) says whether the page holds mock
writes beyond the seed and what its current picks build: `false` when a fresh load of
the page's URL builds the same mock data, whatever its picks and its saved rows.

- The store keeps the picks apart from writes: each build records the rows the options
  built per collection (the pick layer, store.ts `picked`, a JSON hash, so rows a
  reload resumed from the frame's save compare equal). A collection no option builds is
  written once it is dirty; one they build, once its rows differ from what they built.
  A move to other picks replaces the layer, and rebuilds the collections it builds
  differently: a write there goes with it, a write elsewhere stays.
- `true` for writes by the app (a mutation or form post its mocks answered by writing,
  a module mock's write, a write at boot), by the agent (`data.write`), and for rows a
  fresh load resumed that hold such writes; for a seeded `mock.localStore` web storage
  key the app changed, or the in-page `chrome.storage` it wrote (a fresh load seeds them
  again). And wherever the session row reads otherwise than a fresh load of the page's
  address reads it: a sign-in the page wrote on its sign-in route (`signedOutRoutes`),
  which reads signed in there where a fresh load reads it signed out, even when the write
  left the rows as the pick built them; a document that loaded on a public or sign-in page
  (`publicRoutes`, `signedOutRoutes`) and routed on, which reads signed out where a fresh
  load reads signed in; a document a link opened, which keeps its frame's view. IndexedDB is left out: a fresh load keeps the app's writes there, as a move does.
- `data.reset()` makes it `false` again.
- A mocks package from before `dirty` answers `true` (it can't tell); a page without
  mocks answers `false`.

`window.name` names the frame's save scope (persist.ts) from its first saved write,
and a pick's rows are saved too, so after one pick every page of that tab has it set.
A page with a session row names it at once: the scope keeps the frame's view of the
session (signed out from a public or sign-in page, as stored from any other) for the
documents its own page opens (a link, a form post, a reload; mocking session-routes.ts).
A document another origin or no page opened (the canvas's mount, the capturer's and the
worker's loads) starts from its route's own view.
With `dirty()` it says nothing the worker needs: the rows a fresh load in that window
resumes are exactly what `dirty()` judged. The worker asks `dirty()` when the page has
it (`typeof __dessnMock?.dirty === 'function'`) and ignores `window.name`; on a page
without it, it keeps its old check (`window.name` empty and no collection dirty).

## The engine control API

The same four op names on `POST /__dessn/rpc` (`{ op, payload }`) and the control socket,
payload `{ probe, ...args }`, forwarded to the page over the state command channel. `probe`
(the page's `__DESSN_DOCUMENT_PROBE_ID__`; `state.query?verbose=1` lists the connected pages
with theirs) addresses one page. `switches.set`, `data.write` and `data.reset` require it and
answer 400 `BAD_ARGS` without it: every open canvas frame, capture page and agent tab of the
sandbox is connected. `switches.list` without it asks whichever page answers first.

- `switches.list` answers `source: 'page'` from a connected page, or within 2 s from the
  static scan of the mock files: `source: 'static'`, `current` = the default, and `options:
  null` for computed options (`signed-in-as` above), listed once a page runs.
- The others answer 409 `NO_PAGE` without a page, 409 `FROZEN` / `NO_MOCKS`, or 400 with the
  page's code.
- A change made here lives in that page only (its URL and saved rows), never in a frame's
  route. Only the canvas host and the worker save picks into a frame's route.

## The agent (workspace worker)

The design and Library agents reach switches through their frame handles
(packages/workspace-worker: `tools/switches.ts`, `connectors/canvas.ts`,
`connectors/sandbox.ts`):

- `f.nue.switches()` (`sandbox.switches({})` in Library programs) sends
  `switches.list` over the control socket with no compiler wait (the static
  scan answers after about 2 s when no page is open) and answers
  `{ switches: [{ name, options, default, current }], param, source, frozen?,
  problems? }`. The switches and options are the app's (whichever page
  answered, or the static scan); `current` and `param` come from the frame's
  own route, since pages of one sandbox can hold different picks. An engine
  from before switches answers `{ ok: false, status: 'unsupported' }`; one
  with no session yet `{ ok: false, status: 'unavailable' }`. Agents call it
  before writing a switch: on an engine from before switches (3.0.78 and
  earlier) the mocks entry imports a default export from every `*.mock.ts`
  and there is no `mock.switch`, so a `switches.mock.ts` stops the preview's
  build.
- `f.nue.setSwitches({ plan: 'free' })` (flat `setSwitches({ frameId, picks })`)
  checks the picks against that list (an unknown switch or option throws,
  naming the valid ones), merges them into the frame's route in canonical
  form (`null` = the default) and saves the route through setRoute's
  conflict-checked write, so the pick survives reloads and captures on its
  own. A playing frame reloads with the new route until the canvas applies a
  route change that differs only in `dessn_switch` in place. A frame whose
  route names a state (`dessn_state`, a token or a preset) answers
  `{ ok: false, code: 'frozen' }`. With no page open, a pick of a switch the
  scan cannot see (a name computed at runtime) is kept, and a new pick of one
  is refused with a hint to open the page.
- `createFrame`, `setRoute`, `explodeState` and `createSurface` take a route
  carrying the param. A hash route's picks belong inside its fragment (the
  only part its picture key reads): an outer `?dessn_switch=` on a hash route
  (a tab's URL after the app's own hash navigation) is moved in.

## Interplay

- **Frame writes** (per-frame persistence): each saved collection records, when the options
  write it, a hash of what they built it as. A reload keeps every collection built the same
  way; other picks, an option, a constant it uses or a seed that now builds a collection
  differently starts that collection over, and the frame's writes elsewhere stay. `data.reset`
  starts them all over. A new iframe starts from the seed plus its URL picks.
- **Capturer and agent browser**: they clear `window.name` before each load, so every load
  is the seed plus the URL's picks.
- **Captures of a loading pick finish**: a held request is the picture asked for, never
  work to wait for. The mock layer ends its own page-activity count for it
  (activity.ts), announces each held fetch promise, XHR and socket on
  `window.__DESSN_MOCK_HELD__` (`{ held: WeakSet, listeners: Set, size }`, made by
  whichever side comes first), the capture tracker ends that unit at once and names it
  (`held by a mock switch (a loading pick): fetch GET /api/users`, tracker.page.js),
  and the runtime's data-layer signal discounts one in-flight cache unit per held
  HTTP request (data-layer-activity.ts; `size` counts no socket, which backs no cache
  query). A held socket the app closes is no longer held.
- **Frozen delayed picks**: a restore boot applies the URL picks' delays as it does holds
  and fails: the restored page's requests answer `ms` late, so it shows its skeleton, then
  the frozen rows. A capture of it waits for them (in flight, never held).
- **Frozen states win**: a restore boot (`__dessn_restore`) applies no switch to the rows —
  the frozen rows already hold its effect — and `switches.set`, `data.write`, `data.reset`
  answer `FROZEN` there. A freeze carries the switched rows like any other changed rows.
  No row holds a request, so the URL picks' held and failed requests do apply on a
  restore boot: a frozen loading state restores loading, a frozen error state its error.
- **Hot edits**: a mock file that runs again keeps exactly the switches it registered this
  time, in its new order, so removing or reordering switches works (a file that no longer
  registers any switch at all, or is deleted, keeps its old ones until the next load). Each
  run builds the options again on scratch copies and rebuilds only the collections they now
  build differently; the frame's other writes stay. A removed option is at the default until
  it is back.
- **Persistence**: held and failed requests come from the picks alone (the URL), never
  from saved rows: a reload of the same URL holds again, `data.reset` keeps them, a
  frame's saved rows are untouched by them.
- **Pages without switches** never rebuild: their data behaves exactly as before.

## Measured (playground/seeds/spa copy, local dev, Chromium and WebKit)

- A live `switches.set` on a page that fetches in an effect: the new data is on screen
  2–7 ms after the call; the reply (`refresh: 'refetched'`) comes at ~280 ms (the refetch
  window's render settle), the same document throughout.
- A page that fetched once at module load cannot refetch in place: the reply says
  `reloading` at ~1.5 s (the refetch window) and the reloaded page shows the pick at ~2.0 s.
- Pencil's seed data (37 collections, ~40 reads on one screen): every option of four
  switches in place, reply median ~290 ms.
- A hot edit of an option: on screen ~110–150 ms after the file write, no reload.

## Device states (React Native and Expo)

A state of the phone itself (a recording paused at 0:22, camera preview/barcode, picked image/document, speech transcript, location off, Face ID failure, contacts/media/sensors/clipboard, Apple Health's data, the calendar's events, or a denied permission) is a row of the `dessnDevice` collection that a switch option updates: `paused: ({ dessnDevice }) => dessnDevice.update('recorder', { state: 'paused', durationMillis: 22000 })`. The engine's device stand-ins read it (dessn-engine `references/react-native.md`, "iPhone mode and the device"), so no shim of the device module is needed.
