# The mock API by topic

The engine's own files (`/opt/engine/packages/mocking/src`, `@dessn-engine/mocking`) change every release. The contract is `'@dessn/mocking'` as typed in its `types/` files (on a frame's VM under `/opt/nue-public/types/`):

- `@dessn/mocking/index.d.ts` is `'@dessn/mocking'` itself; the rest are subpaths or re-exports (`sse.d.ts` is `'@dessn/mocking/sse'`, `store.d.ts` collections, `fetch.d.ts` fetch, `behaviors.d.ts` all of `mock`). On the VM: `/opt/nue-public/types/`, the app user's one engine folder (`dessn` is `bun /opt/nue-public/bin/dessn`).

## Collections (`mock.data`)

`export const tasks = mock.data(name, seedRows, { idField?, typeName?, label? })` in `dessn.mocks/data/*.data.mock.ts` returns a `MockCollection<T>` (`store.d.ts`), also `collections.<name>`/`collections.get(name)` in GraphQL, Convex and tRPC handlers and `mockDb.collection(name)` (unknown: `undefined`). Rows returned are copies.

A row's id is its `idField`, else the first string or number of `id`, `_id`, `key`, `uuid`, else its index, compared with `===` (route `params` are strings: `Number(params.id)` for a numeric `id`).

- `all()`: `T[]` in order. `get(id)`, `find((row, index) => boolean)`: first match or `undefined`. `where(fields: Partial<T>)`: rows whose top-level fields each `Object.is` the value (object or array values never match).
- `insert(row)`: appends and returns it as given (no id set; ids may repeat). `update(id, patch)`: the row now or `undefined`; an object patch is `{ ...row, ...patch }` (nested objects replaced whole), a function `patch(row)`; no such id writes nothing. `upsert(id, create, patch = {})`: `update(id, patch)`, else `insert(create)` unpatched; returns the row. `remove(id)`: `boolean`, first match. `clear()`: no rows; `reset()`: the seed.
- `snapshot()`: a copy, `{ name, label, rows, seed, version, dirty, options }`. `subscribe(listener)`: calls it after each write; returns the unsubscribe. `version` counts writes; `dirty` is true once written, false after `reset()`. No `delete`, `set` or `push`. `update(id, patch, typeName)` and `remove(id, typeName)` take a `__typename` when types' ids repeat.

A write reaches every later read, no reload; the app's own HTTP or GraphQL cache acts as against its server, so return what its code reads (often the row `insert`/`update` returns). Convex queries, Zero and the Firebase stand-in re-run and push; `mock.ws` pushes only what it sends (`tasks.subscribe` to send; its returned stop in `socket.onClose`). Outside writes (data panel, `dataWrite`, the data file) refetch or reload. Writes survive reloads; a new frame or tab, or an edited seed, starts from the seed. A `mock.switch` option writes only via the collections passed to it (`({ tasks }) =>`), not its import (`mock-switches.md`). `sandbox.dataWrite` edits rows without a build (`data-api.md`).

```ts
mock.get('/api/tasks', ({ url }) => tasks.where({ done: new URL(url, location.origin).searchParams.get('done') === '1' }))
mock.get('/api/tasks/:id', ({ params }) => tasks.get(Number(params.id)) ?? new Response(null, { status: 404 }))
mock.post('/api/tasks', ({ options }) => tasks.insert({ id: Date.now(), done: false, ...JSON.parse(String(options?.body)) }))
mock.patch('/api/tasks/:id', ({ params, options }) => tasks.update(Number(params.id), JSON.parse(String(options?.body))))
mock.post('/api/tasks/:id/toggle', ({ params }) => tasks.update(Number(params.id), (t) => ({ ...t, done: !t.done })))
mock.put('/api/prefs/:key', ({ params, options }) => prefs.upsert(params.key, { key: params.key, value: options?.body }, { value: options?.body }))
mock.delete('/api/tasks/:id', ({ params }) => ({ ok: tasks.remove(Number(params.id)) }))
mock.convex.mutation('tasks:clearDone', (_, { collections }) => { for (const t of collections.tasks.where({ done: true })) collections.tasks.remove(t._id) })
```

## Which rule answers a request (fetch and XHR)

One selection for `fetch`, XHR and the hot staleness check (`fetch.d.ts`):

1. Rules for the method or `mock.any` whose matcher takes the URL: exact URL or path, `prefix:/api/`, `*` glob, `:param` (handler gets `params`), `/regex/flags`. A path-only `/api/x` also takes it on the page's origin, loopback (`http://localhost:3000/api/x`) or behind an unset base-URL placeholder; `/api/items/` takes `/api/items`.
2. Authored beats generated (`*.generated.mock.ts`) whatever the priorities, unless declared a fallback (negative `priority`).
3. In a copy a Library carry reached, the frame's own mock beats one whose bytes are still the Library's.
4. Higher `priority` (default 0); the more specific matcher (literal, `:param`, `*`, regex: `*/api/work/query` > `*/api/work/*` > `*/api/*`); a method rule over `mock.any`; the earliest registered.
5. A relative URL (`api/v2/x`, `./x`) is tried as sent, then against `document.baseURI`. A tRPC batch is answered per procedure.

GraphQL and tRPC dispatch by operation or procedure name; an unmocked one passes. A generated whole-host catch-all (an SDK sink) never answers same-origin reads. An in-page server (TanStack Start server routes) answers after authored mocks, before generated. Unanswered: `unmocked-requests.md`.

## GraphQL and Apollo

```ts
mock.graphql.query(operationName, (variables, { collections, operationName, document }) => data, { endpoint?, priority?, status?, headers?, delay?, note?, id? })
mock.graphql.mutation(operationName, handler, options?)
mock.graphql.subscription(...)   // types/@dessn/mocking/graphql-ws.d.ts
mock.graphql.persisted(...)      // persisted queries: graphql-persisted.d.ts
```

- Handlers return `data`, wrapped `{ data }` for a POST body or GET `?query=&operationName=&variables=`, dispatched by operation name (from the document if not sent); `endpoint` narrows to a glob (`'*/graphql'`).
- Apollo keeps its real `ApolloClient`, cache, links and provider; the mock answers its `HttpLink`, so `useQuery` reads via its cache and type policies (no `MockedProvider` or `MockLink`). Its fixtures (factories, `graphql-mocks.ts`) import fine.
- An unmocked operation with a schema in the index is answered from its contract (`contract-answers.d.ts`), ranked lowest.
- Examples: `scaffolding.md`, `authoring-contract.md` "GraphQL operations".

## Streams and sockets

- `mock.sse(url, events, options?)` answers an EventSource or streamed fetch like `mock.get`; `mock.eventStream`/`mock.textStream` build one in a handler (`sse.d.ts`; `authoring-contract.md` "Streams: server-sent events and chunked text").
- WebSockets (iOS too): `mock.ws(url, handler, options?)` (`websocket.d.ts`), Socket.IO polling (`socket-io-polling.d.ts`), Action Cable (`action-cable.d.ts`), GraphQL over WebSocket (`graphql-ws.d.ts`).

## Sessions and signed-out routes

- One `session` row (`mock.data('session', [{ id: 'current', signedIn, user, org, cookies }])`) is read by the generated auth-session mock, the Supabase and Firebase stand-ins, the Next middleware runner and `next/headers`.
- Its `signedOutRoutes` (generated from the sign-in routes; editable), `publicRoutes` (home, pricing, legal) and pages a link from them opens in that frame read it signed out; a page that writes the row (a sign-in, a persona switch) reads what it wrote.
- `session.update('current', { signedIn: false })` signs out (`authoring-contract.md`, "Session, auth and state fixtures").

## Server-written page data (`mock.document`)

A server's writes into the page, read at boot: a JSON island (`<script type="application/json" id="…">`), a `<meta>`, `<html>`/`<body>` attributes, a global set inline. The preview's template lacks them; declare them:

```ts
export const feedContext = mock.data('feedContext', [{ id: 'current', fan_id: 'f1c2', impersonator: null }])
export default [
  mock.document.island('mym-feed-context', feedContext, { row: 'current' }), // {"fan_id":"f1c2","impersonator":null}
  mock.document.meta('csrf-token', 'mock-csrf'),
  mock.document.attributes('body', { 'data-user-id': 'u_1' }),
  mock.document.global('__INITIAL_STATE__', () => ({ user: users.get('me') })),
]
```

Literals and rows are written before the first script (inline scripts read them); functions and switch picks again before the app's entry and on each change of their collection. Rows lose their id field. Undefined (a switch removed the row) removes it: the dev server's shape. `document.d.ts`.

## `__params`

Three unrelated things:

- **A page context key** (server-templates apps and Inertia, `dessn.mocks/pages/`): in a dynamic route's pattern file (`users/{user}.context.json`, Inertia's `.props.json`), `"__params": [{"user": "2"}, {"user": "3"}]` makes frames `/users/2` and `/users/3`, each reading that file (unless it has its own) with `{user}` filled in its `$data` `where` (`"where": {"id": "{user}"}`). `dessn mock generate` fills it from a detail collection's first rows that render, `dessn templates context` with up to three ids; edit it to pick frames. As an object, Blade lays it over route parameters (`request()->route('user')`), Rails merges it into params (dessn-engine `server-templates-laravel.md` "Page contexts", `server-templates-rails.md`).
- **A local in a generated Next.js API-route mock** answering a GET to a Pages Router route (`pages/api/teams/[slug]/members.ts`) from the stand-in database: the path's segments (catch-all as a list) for `nextApiRoute(() => import('<route file>'), request, __params)`, running the handler in the page with them in `req.query`; if it throws, fails to load or answers 401, 403 or 5xx, the typed answer is served (`next-api-route.d.ts`).
- **`$__params` in compiled Blade PHP**: a Livewire internal the Blade host ignores, no context key.

## Every other module

`types/@dessn/mocking/` has one `.d.ts` per module, named for what it mocks (`local-store` is localStorage, sessionStorage and IndexedDB; `ipc` Electron and Tauri; `switches` `mock.switch`): read the one for your question before anything under `/opt`.
