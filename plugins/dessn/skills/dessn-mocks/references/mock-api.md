# The mock API by topic

The engine's own files (/opt/engine/packages/mocking/src) change every release. The contract is '@dessn/mocking' as typed in this skill's types/ folder: `@dessn/mocking/index.d.ts` is '@dessn/mocking' itself; the rest are subpaths or re-exports (sse.d.ts is '@dessn/mocking/sse', store.d.ts collections, fetch.d.ts fetch, behaviors.d.ts all of mock). On the VM: /opt/nue-public/types/ (dessn is bun /opt/nue-public/bin/dessn).

## Collections (`mock.data`)

`export const tasks = mock.data(name, seedRows, { idField?, typeName?, label? })` in dessn.mocks/data/*.data.mock.ts returns a MockCollection<T> (store.d.ts), also collections.<name> or collections.get(name) in GraphQL, Convex and tRPC handlers (unknown: undefined). Rows returned are copies.

A row's id is its idField, else the first string or number of id, _id, key, uuid, else its index, compared with === (route params are strings: Number(params.id) for a numeric id).

- `all()`: T[] in order. `get(id)`, `find((row, index) => boolean)`: first match or undefined. `where(fields: Partial<T>)`: rows whose top-level fields each Object.is the value (object or array values never match).
- `insert(row)`: appends and returns it as given (no id set; ids may repeat). `update(id, patch)`: the row now or undefined; an object patch is { ...row, ...patch } (nested objects replaced whole), a function patch(row); no such id writes nothing. `upsert(id, create, patch = {})`: update(id, patch), else insert(create) unpatched; returns the row. `remove(id)`: boolean, first match. `clear()`: no rows; `reset()`: the seed.
- `snapshot()`: { name, label, rows, seed, version, dirty, options }. `subscribe(listener)`: calls it after each write; returns the unsubscribe. No delete, set or push. update and remove take a __typename third argument when types' ids repeat.

A write reaches every later read, no reload; the app's own HTTP or GraphQL cache acts as against its server, so return what its code reads (often the row insert or update returns). Convex queries, Zero and the Firebase stand-in re-run and push; mock.ws pushes only what it sends (subscribe to send; its returned stop in socket.onClose). Outside writes (data panel, dataWrite) refetch or reload. Writes survive reloads; a new frame or tab, or an edited seed, starts from the seed. A mock.switch option writes only via the collections passed to it, not its import (mock-switches.md).

```ts
mock.get('/api/tasks/:id', ({ params }) => tasks.get(Number(params.id)) ?? new Response(null, { status: 404 }))
mock.post('/api/tasks/:id/toggle', ({ params }) => tasks.update(Number(params.id), (t) => ({ ...t, done: !t.done })))
mock.convex.mutation('tasks:clearDone', (_, { collections }) => { for (const t of collections.tasks.where({ done: true })) collections.tasks.remove(t._id) })
```

## Which rule answers a request (fetch and XHR)

One selection for fetch, XHR and the hot staleness check (fetch.d.ts):

1. Rules for the method or mock.any whose matcher takes the URL: exact URL or path, prefix:/api/, a star glob, :param, /regex/flags. A path-only /api/x also takes it on the page's origin, loopback or behind an unset base-URL placeholder; /api/items/ takes /api/items.
2. Authored beats generated (*.generated.mock.ts) whatever the priorities, unless declared a fallback (negative priority).
3. In a copy a Library carry reached, the frame's own mock beats one whose bytes are still the Library's.
4. Higher priority (default 0); the more specific matcher (*/api/work/query over */api/work/* over */api/*); a method rule over mock.any; the earliest registered.
5. A relative URL (api/v2/x, ./x) is tried as sent, then against document.baseURI. A tRPC batch is answered per procedure.

GraphQL and tRPC dispatch by operation or procedure name; an unmocked one passes. A generated whole-host catch-all (an SDK sink) never answers same-origin reads. An in-page server (TanStack Start server routes) answers after authored mocks, before generated. Unanswered: unmocked-requests.md.

## GraphQL and Apollo

`mock.graphql.query(operationName, (variables, { collections, operationName, document }) => data, { endpoint?, priority?, status?, headers?, delay?, note?, id? })`, mock.graphql.mutation alike; subscriptions in graphql-ws.d.ts, persisted queries in graphql-persisted.d.ts.

- Handlers return data, wrapped for a POST body or a GET with query, operationName and variables, dispatched by operation name (from the document if not sent); endpoint narrows to a glob ('*/graphql').
- Apollo keeps its real client, cache, links and provider; the mock answers its HttpLink, so useQuery reads via its cache and type policies (no MockedProvider or MockLink). Its fixtures import fine.
- An unmocked operation with a schema in the index is answered from its contract (contract-answers.d.ts), ranked lowest.
- Examples: scaffolding.md, authoring-contract.md "GraphQL operations".

## Streams and sockets

- `mock.sse(url, events, options?)` answers an EventSource or streamed fetch like mock.get; mock.eventStream and mock.textStream build one in a handler (sse.d.ts; authoring-contract.md "Streams: server-sent events and chunked text").
- WebSockets (iOS too): `mock.ws(url, handler, options?)` (websocket.d.ts), Socket.IO polling (socket-io-polling.d.ts), Action Cable (action-cable.d.ts), GraphQL over WebSocket (graphql-ws.d.ts).

## Sessions and signed-out routes

- One session row (`mock.data('session', [{ id: 'current', signedIn, user, org, cookies }])`) is read by the generated auth-session mock, the Supabase and Firebase stand-ins, the Next middleware runner and next/headers.
- Its signedOutRoutes (generated from the sign-in routes), publicRoutes (home, pricing, legal) and pages a link from them opens in that frame read it signed out; a page that writes the row (a sign-in, a persona switch) reads what it wrote.
- `session.update('current', { signedIn: false })` signs out (authoring-contract.md, "Session, auth and state fixtures").

## Server-written page data (`mock.document`)

A server's writes into the page, read at boot (a JSON island, a meta tag, html or body attributes, an inline global), which the preview's template lacks; declare them:

```ts
export const feedContext = mock.data('feedContext', [{ id: 'current', fan_id: 'f1c2', impersonator: null }])
export default [
  mock.document.island('mym-feed-context', feedContext, { row: 'current' }), // {"fan_id":"f1c2","impersonator":null}
  mock.document.meta('csrf-token', 'mock-csrf'),
  mock.document.attributes('body', { 'data-user-id': 'u_1' }),
  mock.document.global('__INITIAL_STATE__', () => ({ user: users.get('me') })),
]
```

Literals and rows are written before the first script; functions and switch picks again before the app's entry and on each change of their collection. Rows lose their id field. Undefined (a switch removed the row) removes it: the dev server's shape. document.d.ts.

## `__params`

Three unrelated things:

- **A page context key** (server-templates apps and Inertia, dessn.mocks/pages/): in a dynamic route's pattern file (users/{user}.context.json, Inertia's .props.json), "__params": [{"user": "2"}, {"user": "3"}] makes frames /users/2 and /users/3, each reading that file with {user} filled in its data lookup's where. dessn mock generate fills it from a detail collection's first rows that render; edit it to pick frames. As an object, Blade lays it over the route parameters and Rails merges it into params.
- **A local in a generated Next.js API-route mock** answering a GET to a Pages Router route from the stand-in database: the path's segments, passed to nextApiRoute to run the handler in the page with them in req.query; if it throws, fails to load or answers 401, 403 or 5xx, the typed answer is served (next-api-route.d.ts).
- **The __params variable in compiled Blade PHP**: a Livewire internal the Blade host ignores.

## Every other module

types/@dessn/mocking/ has one .d.ts per module, named for what it mocks (local-store is localStorage, sessionStorage and IndexedDB; ipc Electron and Tauri; switches mock.switch): read the one for your question before anything under /opt.
