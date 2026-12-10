# The mock API by topic

What the engine's own files would tell you about `@dessn/mocking`, by what you would grep them for. Those files
(`/opt/engine/packages/mocking/src`, `@dessn-engine/mocking`) are not the contract: they change with every engine
release, and customers' VMs seal them. The contract is `'@dessn/mocking'` as typed in its `types/` files (on a frame's VM under `/opt/nue-public/types/`):

- `@dessn/mocking/index.d.ts` is `'@dessn/mocking'` itself;
  every other file there is a subpath or a module the index re-exports (`sse.d.ts` is `'@dessn/mocking/sse'`,
  `store.d.ts` the collections, `fetch.d.ts` the fetch layer, `behaviors.d.ts` everything on `mock`).
- `types/dessn/index.d.ts` is `'dessn'`: `defineConfig` and every `DessnConfig` key with its doc.
- On the VM the same files are at `/opt/nue-public/types/@dessn/mocking/` (`'@dessn/mocking'`, `index.d.ts` first) and
  `/opt/nue-public/types/dessn/` (`'dessn'`), engines from 2026-12-04 on, for the app's editor and grep: the one
  engine folder the app user reads (`dessn` itself is `bun /opt/nue-public/bin/dessn`).

Contents: Collections · Which rule answers a request · GraphQL and Apollo · Streams and sockets · Sessions and
signed-out routes · Server-written page data · `__params` · Every other module

## Collections (`mock.data`)

`export const tasks = mock.data(name, seedRows, { idField?, typeName?, label? })` in a `dessn.mocks/data/*.data.mock.ts`
file returns the collection (`MockCollection<T>`, `types/@dessn/mocking/store.d.ts`). Handlers reach it by importing that export,
or as `collections.<name>` (or `collections.get(name)`) in GraphQL, Convex and tRPC handlers, or
`mockDb.collection(name)`; an unknown name is `undefined`. Every row a call returns is a copy: changing it writes nothing.

A row's id is its `idField`, else the first of `id`, `_id`, `key`, `uuid` that holds a string or number, else its index.
Ids compare with `===`: route `params` are strings, so `tasks.update(params.id, …)` misses a row whose `id` is the number
`3`; pass `Number(params.id)` there.

| call | returns | does |
|---|---|---|
| `all()` | `T[]` | every row, in order |
| `get(id)` | `T \| undefined` | the first row with that id |
| `find((row, index) => boolean)` | `T \| undefined` | the first row the test passes |
| `where(fields: Partial<T>)` | `T[]` | rows whose fields are each `Object.is` the given value (top level only: an object or array value never matches) |
| `insert(row)` | the row | appends it as given; sets no id and lets ids repeat |
| `update(id, patch)` | the row as it is now, or `undefined` | `patch` an object: `{ ...row, ...patch }` (one level: a nested object is replaced whole); a function: the row becomes `patch(row)`. No row with that id: writes nothing, inserts nothing |
| `upsert(id, create, patch = {})` | the row | `update(id, patch)`; when no row has that id, `insert(create)` (the patch is not applied to it) |
| `remove(id)` | `boolean` | removes the first row with that id; whether one went |
| `clear()` | `void` | no rows |
| `reset()` | `void` | back to the seed |
| `snapshot()` | `{ name, label, rows, seed, version, dirty, options }` | a copy of the state |
| `subscribe(listener)` | `() => void` (unsubscribe) | `listener()` runs after every write |
| `name`, `label`, `seed`, `version`, `dirty` | | `version` counts writes; `dirty` is true once written, false after `reset()` |

There is no `delete`, `set` or `push`. `update(id, patch, typeName)` and `remove(id, typeName)` take a row's `__typename`,
for a collection holding several types whose ids repeat.

What a write reaches:
- Every later read sees it: a handler answers the new rows at the next request, and nothing needs a reload.
- What the app already fetched over HTTP or GraphQL stays in its own cache: after a mutation the app refetches or
  updates as it does against its real server, so return what its code reads (often the row `insert`/`update` returns).
- Convex queries, Zero and the Firebase stand-in re-run what read the collection and push the new answer. A `mock.ws`
  handler pushes only what it sends: `const stop = tasks.subscribe(() => socket.send(JSON.stringify(tasks.all())))`,
  then `socket.onClose(stop)`.
- A write from outside the page (the data panel, `dataWrite`, an edit of the data file) makes the page refetch what
  changed, or reload.
- The frame keeps its writes across reloads; a new frame or tab starts from the seed. Editing the seed in the file
  replaces the live rows with it; an unchanged seed keeps them.
- A `mock.switch` option writes only through the collections it is given (`({ tasks }) => tasks.update(…)`); its own
  imported handle throws there (`references/mock-switches.md`). A screen's rows change without a build through
  `sandbox.dataWrite` (`references/data-api.md`).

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

One selection for `fetch`, XHR and the hot staleness check (`types/@dessn/mocking/fetch.d.ts`):

1. Only rules for the request's method, or for any method (`mock.any`), whose URL matcher accepts the URL. Matchers:
   an exact URL or path, `prefix:/api/`, a glob with `*` (any run of characters), `:param` segments (the handler gets
   `params`), `/regex/flags`. A path-only matcher (`/api/x`) also accepts an absolute URL on the page's own origin, on
   the machine's loopback (`http://localhost:3000/api/x`), and behind the placeholder of an unset base-URL variable.
   A trailing-slash matcher `/api/items/` also accepts `/api/items`.
2. Of those, an authored mock (one a person or an agent wrote) beats a generated one (`*.generated.mock.ts`,
   `dessn mock generate`), whatever their priorities, unless the authored one is a declared fallback (a negative
   `priority`) below it.
3. In a copy a Library carry reached, the frame's own mock beats one whose bytes are still the Library's.
4. Then higher `priority` (default 0); then the more specific matcher (literal segments first, `:param` cheaper than
   `*`, a regex least specific: `*/api/work/query` beats `*/api/work/*` beats `*/api/*`); a rule for the request's
   method beats an any-method rule on a tie; an exact tie keeps the earliest registered.
5. A document-relative URL (`api/v2/x`, `./x`) is tried as sent, then resolved against the page's `document.baseURI`.
   A tRPC batch is answered procedure by procedure, however the client batched them.

GraphQL and tRPC rules are never picked this way: they dispatch by operation or procedure name, so an operation no
mock names passes through instead of hitting the first handler on the same endpoint. A generated catch-all for a whole
host (an SDK sink, `mock.any('https://intake.example.com/*', {})`) never answers the app's own same-origin reads. An
in-page server the preview runs (TanStack Start's server routes) answers before generated mocks, after authored ones.
A request nothing answers: `references/unmocked-requests.md`.

## GraphQL and Apollo

```ts
mock.graphql.query(operationName, (variables, { collections, operationName, document }) => data, { endpoint?, priority?, status?, headers?, delay?, note?, id? })
mock.graphql.mutation(operationName, handler, options?)
mock.graphql.subscription(...)   // types/@dessn/mocking/graphql-ws.d.ts
mock.graphql.persisted(...)      // persisted queries: graphql-persisted.d.ts
```

- The handler returns the operation's `data`; the engine wraps it (`{ data }`), for a POST's JSON body or a GET's
  `?query=&operationName=&variables=`. Dispatch is by the operation's name, read from the document when the client
  sends no `operationName`. `endpoint` narrows it to one URL glob (`'*/graphql'`).
- An Apollo app keeps its real `ApolloClient`, cache and links: its `HttpLink` request is what the mock answers, so
  `useQuery` reads the mock's data through the app's own cache and type policies. No `MockedProvider` or
  `@apollo/client/testing` `MockLink` is needed or used; the app's provider stays as it is. Fixtures the app already
  has (factories, `graphql-mocks.ts`) can be imported into the mock file and returned from the handlers.
- An operation with no mock whose schema the index holds is answered from its contract (`contract-answers.d.ts`) as the
  lowest-ranked mock; write a handler to say what it returns.
- Worked examples: `references/scaffolding.md` (GraphQL and tRPC), `references/authoring-contract.md`, "GraphQL operations".

## Streams and sockets

- `mock.sse(url, events, { method?, delay?, status?, headers?, id?, priority? })` is a rule like `mock.get` that
  answers an EventSource or a streamed fetch; `mock.eventStream(events, options?)` and `mock.textStream(chunks,
  options?)` build such a response inside any handler (`types/@dessn/mocking/sse.d.ts`, `references/authoring-contract.md`
  "Streams: server-sent events and chunked text").
- WebSockets: `mock.ws(url, handler, options?)` (`behaviors.d.ts`, `websocket.d.ts`), Socket.IO polling (`socket-io-polling.d.ts`), Action Cable
  (`action-cable.d.ts`), GraphQL over WebSocket (`graphql-ws.d.ts`). An iOS app's sockets read the same rules.

## Sessions and signed-out routes

- One `session` row (`mock.data('session', [{ id: 'current', signedIn, user, org, cookies }])`) signs the whole preview
  in: the generated auth-session mock, the Supabase and Firebase stand-ins, the Next middleware runner and
  `next/headers` all read it.
- `signedOutRoutes` on that row (written by `dessn mock generate` from the app's own sign-in routes; edit it like the
  rest of the row) lists the sign-in and sign-up pages: on them every reader gets the row signed out, so they show as a
  visitor sees them. `publicRoutes` lists the public pages (home, pricing, legal), which read signed out the same way,
  as do the pages a link from one opens in that frame. A page that writes the row itself (a sign-in, a persona switch)
  is read as written.
- `session.update('current', { signedIn: false })` signs the frame out. Full fixtures: `references/authoring-contract.md`,
  "Session, auth and state fixtures".

## Server-written page data (`mock.document`)

What a server writes into the page it renders, read at boot instead of asked of the network: a JSON island
(`<script type="application/json" id="…">`), a `<meta>` it fills, `<html>`/`<body>` attributes, a global an inline
script sets. A preview serves the app's own template, which holds none of them (or an empty placeholder), so declare them:

```ts
export const feedContext = mock.data('feedContext', [{ id: 'current', fan_id: 'f1c2', impersonator: null }])
export default [
  mock.document.island('mym-feed-context', feedContext, { row: 'current' }), // {"fan_id":"f1c2","impersonator":null}
  mock.document.meta('csrf-token', 'mock-csrf'),
  mock.document.attributes('body', { 'data-user-id': 'u_1' }),
  mock.document.global('__INITIAL_STATE__', () => ({ user: users.get('me') })),
]
```

A literal or a `mock.data` row is written into the served document ahead of its first script, so the page's own inline
scripts read it too; every source (a function, a switch's pick) is written again before the app's entry runs and on each
change of its collection. A row goes without its id field. A source that resolves to undefined (a switch option that
removed the row) removes what was written: that is the dev server's shape, with no island. `types/@dessn/mocking/document.d.ts`.

## `__params`

Three unrelated things carry this name; none needs the engine's files to read.

- **A page context key** (server-rendered apps of dessn-engine's server-templates guides, and Inertia pages, in
  `dessn.mocks/pages/`). In a dynamic route's pattern file (`users/{user}.context.json`, Inertia's `.props.json`), a list
  of parameter objects is the route's frames: `"__params": [{"user": "2"}, {"user": "3"}]` gives `/users/2` and `/users/3`,
  each reading that file (unless it has its own) with `{user}` in a `$data` reference's `where` set to its value
  (`{"user": {"$data": "users", "where": {"id": "{user}"}, "first": true}}`). `dessn mock generate` writes it from the
  first rows of the collection a detail page shows, keeping those whose page renders; `dessn templates context` writes
  up to three ids. Edit the list to choose which records are frames. As an object in a page's context, the Blade
  host lays it over the route parameters the URL gives (`request()->route('user')`) and the Rails host merges it into
  the request's params: dessn-engine `references/server-templates-laravel.md` ("Page contexts") and
  `server-templates-rails.md`.
- **A local in a generated Next.js API-route mock.** A `*.generated.mock.ts` that answers a GET to the app's own Pages
  Router API route (`pages/api/teams/[slug]/members.ts`) from the stand-in database builds `__params` from the request's
  path (each dynamic segment by name; a catch-all as a list) and calls
  `nextApiRoute(() => import('<route file>'), request, __params)`. The route's handler runs in the page with those params
  in `req.query` beside the query string; when it throws, cannot load, or answers 401, 403 or a server error, the mock
  answers its typed answer instead (`types/@dessn/mocking/next-api-route.d.ts`). The generated file is the whole of it;
  edit it like any mock (an edit makes it yours).
- **`$__params` in a Blade view's compiled PHP** is one of Livewire's internal variables: the Blade host leaves it out of
  what a view reads, and it is no context key.

## Every other module

`types/@dessn/mocking/` holds one `.d.ts` per module, named for what it mocks: `rest`, `form`, `local-store` (localStorage,
sessionStorage, IndexedDB), `feature-flags`, `firebase`, `firestore-rest`, `supabase`, `convex`, `zero`, `trpc`,
`effect-rpc`, `sql` and `sql-drivers`, `drizzle`, `typeorm`, `mongo`, `upstash-redis`, `sanity`, `contentful`, `basehub`,
`notion`, `groq`, `maps`, `google-maps`, `charts`, `embeds`, `ipc` (Electron, Tauri), `extension-page`,
`extension-content`, `hosted-sign-in`, `oauth-start`, `auth-services`, `switches` (`mock.switch`), `seeds`, `persist`,
`debug`. Read the one whose name is your question before anything under `/opt`.
