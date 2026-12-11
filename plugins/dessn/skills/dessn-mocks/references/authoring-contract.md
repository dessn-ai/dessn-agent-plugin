The engine's rules for `dessn.mocks/**` behavior, data, setup and module-redirect files.

# Working on this app's mocks

`*.mock.ts` files answer requests; `data/*.data.mock.ts` files hold the seed rows they serve.

## Register behaviors and shared data

`mock.get/post/any` or `mock.http(method, url, handler)` answer HTTP, `mock.data(name, rows)` makes a shared collection, `mock.setup` initializes state; HTTP and setup behaviors count only reachable from the default export, usually `defineMock({ behaviors: [...] })`:

```ts
import { defineMock, mock } from '@dessn/mocking'
export const users = mock.data('users', [{ id: 'demo-user', name: 'Alex Kim' }])
export default defineMock({ behaviors: [
  mock.get('/api/users', () => users.all()),
  mock.setup(() => {
    localStorage.setItem('selected-workspace-id', 'demo-workspace')
  }, { id: 'preview-state' }),
] })
```
Matchers: SKILL.md and `mock-api.md`; a path ending in `/` answers with or without it, one with a query (`/api/items/?page=*`) only as written. A handler gets `{ url, params, options }` only: `url` as fetched (relative if the app wrote it so), `params` its `:segments`, `options` the app's fetch init (undefined for a bare `fetch(url)`):

```ts
mock.post('/api/teams/:teamId/invites', ({ url, params, options }) => {
  const body = JSON.parse(String(options?.body ?? '{}'))              // a JSON or text body arrives as a string (an iOS app's too); a binary one (image/*, octet-stream) as a Uint8Array
  const accept = new Headers(options?.headers).get('accept')          // headers: an object, an array or a Headers
  const page = new URL(url, location.origin).searchParams.get('page') // the query string is in url
  if (!body.email) return new Response(JSON.stringify({ error: 'Email is required' }),
    { status: 422, headers: { 'Content-Type': 'application/json' } }) // a Response is sent as it is
  return invites.insert({ id: 'inv-' + Date.now(), teamId: params.teamId, email: body.email })  // a value is sent as JSON, status 200
})
```
Queries and mutations read and write the same, existing collections.

A record handed to the app is the app's: stores freeze what they take (Immer's auto-freeze, a deep-freezing cache), so an object given to `api.dispatchCache(...)`, a `mock.setup` store write, a `mock.module` export or a hook's return goes read-only, and `Object.assign(record, patch)` in a handler throws "Cannot assign to read only property": every save fails. Answer from state the mock owns (a collection, or a `let current = { ...record }` copy) with a new object; seed the app with `structuredClone(record)` or a spread. Rows read from a collection are copies you may edit.

```ts
let current = { ...workspace }                    // the app's store froze `workspace` when the preview seeded it
mock.post('*/update-workspace', r => {
  const body = JSON.parse(String(r.options?.body ?? '{}'))
  current = { ...current, ...(body.input ?? body) }  // a new object each save: never Object.assign onto a seeded record
  return { workspace: current }
})
```
HTTP behaviors also answer `<img src|srcset>` and `<picture>` loads: a GET mock for `/api/logo` draws the `<img>` (a `Response` with an image `Content-Type`, or a picture's path like `'/logo.svg'`); an unmocked same-origin `/api/` image draws a placeholder, `image-miss` in `dessn errors`. Keep network behavior in registered mocks (`mock.ws` for sockets) so diagnostics see it; never replace global fetch/WebSocket to hide missing fixtures.

## Session, auth and state fixtures

An unexpected login, first-run or no-access redirect is a gate to inspect: read its guard, provider, hook and request, then supply coherent state and responses at those nonvisual seams, keeping the real UI and providers. Fixtures simulate the app's state; they grant no access to a production service.

`mock.setup(callback, { id })` runs once per registry install, may return a cleanup, and seeds the storage keys or stores a gate reads (branch on `globalThis.location.pathname` per route). Its argument is `{ globals: { window(patch) } }` (merged onto `window`, restored on uninstall), no `storage`: write `localStorage`, `sessionStorage`, `document.cookie` directly, or use `mock.localStore`. A throw is only logged (`[dessn-mock] setup "<id>" threw`) and `dessn mock check` doesn't run setups, so read the key back in the page. `dessn mock seed-state [appRoot]` derives only gates it proves statically; `NEEDS JUDGMENT` or no auth seed means author the fixture from the named consumer, not a blocker or a need for a production token. Mock the session response or boundary the auth provider reads, not a token-shaped string.

The engine's auth facades (Clerk, Auth0, next-auth, Supabase, Firebase) read one `session` row, `session.get('current')`: `{ signedIn, user, org }`, via the generated auth-session mock (`dessn mock seed-state` writes it; without it the Clerk facade ignores the row). Signed out or as another user: make the row a switch option picked in the frame's route, the app's sign-in wrapper unchanged:

```ts
mock.switch('signed-in', {
  yes: () => {},                                                      // the first option is the default: the Library's data
  out: ({ session }) => session.update('current', { signedIn: false }),
})                                                                    // /dashboard?dessn_switch=signed-in:out
```
Pages reached without signing in show as a visitor sees them: the row reads signed out on its `signedOutRoutes` (sign-in pages) and `publicRoutes` (`dessn mock generate` lists a marketing route group, pricing, company, legal, and a home page linking to sign-in; add what it missed, remove signed-in-only pages). A frame starting on one stays signed out through its links; one starting behind sign-in stays signed in. A session the app keeps itself, answered by your mock (a middleware putting the user on the request), asks `signedOutHere(session.get('current'))`, or `signedOutHere({ publicRoutes: ['/', '/pricing'] })` with no row (from `@dessn/mocking`). All Library pages share one preview host, so decide site versus studio in the mock by path and signedOutHere(), not hostname.

Loading or failing is a switch option too: `$requests` holds the named requests while picked (the app's loading state) or fails them with the protocol's error. No handler change or `?state=`; captures finish and a frozen state keeps it (`references/mock-switches.md`, "Loading and Error"):

```ts
mock.switch('users', {
  ok: () => {},
  loading: ({ $requests }) => $requests.hold('GET /api/users'),        // also 'graphql GetUsers', 'trpc user.list', 'convex users:list', 'WS wss://…'
  error: ({ $requests }) => $requests.fail('GET /api/users', { status: 500, body: { message: 'Server error' } }),
})
```
With the placeholder key Clerk's facade draws `<SignIn>`, `<SignUp>`, `<UserButton>`, `<UserProfile>`, `<OrganizationSwitcher>`, `<Waitlist>` in Clerk's look with the app's appearance (engines from 2026-10-29; before, the first four drew nothing). What the instance enables (social providers, identifiers, application name) goes in `globalThis.__DESSN_CLERK_INSTANCE__` from a mock (`dessn-engine`, `references/frameworks.md`, "SDKs and env").

Apps time sign-out or refresh from the session's expiry, and browsers fire a timer over 2^31-1 ms (~24.8 days) at once: an expiry in 2099 fires on mount (one app reloaded every second for seven minutes). Use the app's own lifetime (`maxAge`, token life, else hours to days) from `Date.now()` when served. `[dessn:reload-loop]` on a signed-in page often means this.

## Electron renderer previews

Read the renderer bootstrap first: some apps have a browser implementation (cache reducers, SQLite, preferences, session events). Keep it, overriding only unsupported native methods at the factory boundary; a generic `window.electron` set early bypasses it. Seed records a desktop cache holds before the renderer opens through the real reducer before returning the bridge, so route selection isn't cleared while a fixture loads. Don't import helpers that start preferences, IPC or session stores before the bridge exists. Return what each IPC caller reads (a list, a boolean, an unsubscribe callback), not null.

A `mock.setup` importing a data file's rows re-evaluates on every edit to it and re-runs only on a fresh load: each row edit reloads (~13 s on a desktop app, 11-08) instead of refetching (under 1 s). Read the collection by name when the app asks:

```ts
import { getMockCollection, mock, onMockDataChanged } from '@dessn/mocking'

const meetings = () => getMockCollection('meetings')?.all() ?? []   // read at call time, no data-file import
mock.setup(() => {
  window.desktop = { ...window.desktop, listMeetings: async () => meetings() }
  // A store seeded once can follow row edits through the same reducer:
  return onMockDataChanged((name) => { if (name === 'meetings') cache.dispatch({ type: 'meetings/seed', rows: meetings() }) })
})
```
Hash-router pages need concrete URLs (`/#/meeting/<fixture-uuid>`); window selectors like `#!notification` may pick another entry before the router starts. A disabled or redirecting page opens at its gate (a flag row, a plan field), never replaced to fake coverage.

macOS surfaces (tray, menus, notifications, dialogs, window chrome) come from the main process, replayed in named scenarios. An OS frame embedding a renderer route adds `dessn_scenario=<scenario id>` to its URL; a renderer that must match (the panel says "Now transcribing…" while the tray records) reads it in its mocks and seeds matching rows.

Follow the resolved URL (`get-documents-v2` may call `/v2/get-documents`); give related records schema-valid ids and fields; answer background sync and sockets too. A blanket `{}` hides missing contracts and can overwrite good cached data.

## Tauri desktop previews

Once any mock answers an `invoke` command (`mock.ipc.command('list_repos', ([args]) => rows)`; `dessn mock generate` writes `ipc-tauri.generated.mock.ts`), the preview installs a Tauri webview's `window.__TAURI_INTERNALS__` (invoke, callbacks, `convertFileSrc`, path separator), `window.isTauri = true`, the OS plugin's values for the browser's OS, and the built-in plugins (path, event, store, http via fetch). An unanswered command rejects with its name. So desktop pages need only command mocks: no module mock of `@tauri-apps/api/core`, no `isTauri = () => true`. Your own file's command outranks the generated one.

## Signed-event relays (Nostr-style)

A relay app (`["REQ", id, filter]`, `["EVENT", id, event]`, `["EOSE", id]`) checks signatures, so keep rows unsigned in a collection (kind, tags, content, `created_at` relative to now) and sign them as served with the app's library and a fixed test key; a data-panel edit re-signs:

```ts
import { mock } from '@dessn/mocking'
import { finalizeEvent, getPublicKey } from 'nostr-tools'
import rows from './data/relay-events.json'

const key = Uint8Array.from({ length: 32 }, (_, i) => i + 1)   // a test key for previews only, never an app's real key: the viewer is getPublicKey(key)
export const events = mock.data('relayEvents', rows)
const signed = () => events.all().map((row) => finalizeEvent(row, key))
const matches = (filter, event) => (!filter.kinds || filter.kinds.includes(event.kind)) && (!filter.authors || filter.authors.includes(event.pubkey))

export default [
  mock.ws('wss://relay.example.com/*', (session) => {
    session.onMessage((data) => {
      const [type, id, ...filters] = JSON.parse(String(data))
      if (type === 'REQ') {
        for (const event of signed().filter((event) => filters.some((filter) => matches(filter, event)))) session.send(JSON.stringify(['EVENT', id, event]))
        session.send(JSON.stringify(['EOSE', id]))
      }
      if (type === 'EVENT') session.send(JSON.stringify(['OK', id.id, true, '']))
    })
  }),
]
```
Profiles, channels and memberships are events too, signed by the keys the app expects; an HTTP endpoint beside the socket is a `mock.post` from the same rows.

## The wire type — where it comes from, and the envelope rule

Each generated behavior file's header cites its boundary and caller:

```text
boundary  GET https://api.example/v1/things
caller    src/hooks/use-things.ts:19
```
The response type is read at that caller: **callsite** (`client<Thing[]>({url})`) > **response-parse cast** (`(await res.json()) as Thing[]`) > **enclosing hook return**, whose DATA member is the wire body, **never the envelope** (serving `{ things, isLoading, refetch }` crashes a `client<Thing[]>` destructure). A file's `type Wire = …` is the contract: keep `mock.get<Wire>(…)` anchored to it.

## Fix the data layer, not the behavior layer

A wrong served shape is fixed in the SEED ROWS (or generator input), not unwrapped in the handler (`rows.all()[0]!.things`): the data panel, cockpit and other readers would still see it. Behavior files stay thin: match, look up, serve.

## GraphQL operations

`mock.graphql.query | mutation(name, handler)` answers one named operation: the handler gets the variables and `{ collections, operationName, document }` and returns the operation's `data`, root fields as the document selects them; the engine wraps it. Without `endpoint` it answers `*/graphql` only: set the client's path (Apollo `uri`, urql `url`, graphql-request URL, a `fetch`):

```ts
mock.graphql.query('ListInvoices', ({ filters, first }, { operationName }) => {            // variables: { filters?: { status?: string }, first?: number }
  const rows = invoices.all().filter(row => !filters?.status || row.status === filters.status)  // `invoices` is the app's mock.data collection
  return { invoices: { __typename: 'InvoiceConnection', totalCount: rows.length, nodes: rows.slice(0, first ?? 20) } }
}, { endpoint: '*/api/graphql' })                            // the app's own client path; the page gets { "data": { "invoices": { "nodes": [ … ] } } }
```
No wrapping helper (`ctx.gqlData` is not a function; the page gets `{ data: null, errors }`); returning `{ data: { invoices } }` makes the page read `data.data.invoices`. A list field answers an array (or the selected `nodes`/`edges`), a single-object field one object: read the page's hook and the variable picking the row. A throw answers a GraphQL error (`{ data: null, errors }`, 200); `throw mock.networkError(message?)` drops the connection (an iOS app gets the NSURLError the message names, `(NSURLErrorDomain -1009)`, else -1004). In its own file it outranks the generated schema resolver for that operation.

## Exact Convex overrides

The exact function path, no deployment URL; every handler gets `(args, { collections })`:

```ts
mock.convex.query('posts:list', (_args, { collections }) =>
  collections.posts.all())
mock.convex.mutation('posts:create', (args, { collections }) =>
  collections.posts.insert(args))
mock.convex.action('posts:refresh', (args) => ({ refreshed: args }))
```
The third argument is metadata (`{ priority, note }`). A collection edit re-runs only functions whose handler reads it; a generated answer off the right rows wants an exact override, not reshaped data.

## The protocol transports (Convex sync, WebSocket)

The Convex runtime plays the client-visible sync protocol (query sets, mutation/action responses, pings, re-push after a collection changes), no backend, so a Convex app needs only the function mocks above. `mock.convex.configure({ deploymentUrl?, subject?, tokenLifetimeSeconds?, pingIntervalMs? })` sets what it can't infer, none required; `mock.convex.paginate(rows, args)` serves `usePaginatedQuery` with honest offset pagination (`convex.d.ts`).

`mock.ws(url, handler, { connectDelay?, priority? })` plays any other socket's server through a `WsServerSession`, never touching the network. An unmatched socket to another host fails (error, close 1006) but shows in the debug ledger: read it before calling a socket unmockable. A handler no socket matched is `mock-ws-unreached` in `dessn errors`, with the URLs opened (`websocket.d.ts`).

Action Cable (Rails, Turbo's `turbo_stream_from`) to the page's host or loopback gets a quiet server unasked (welcome, pings, subscriptions confirmed; `action-cable:quiet`). Another host (AnyCable) stays live unless `mock.actionCable.channel(channel, (subscription) => …)` answers: `transmit` broadcasts (a `<turbo-stream>` for `Turbo::StreamsChannel`), `onPerform` hears `perform` (`false` rejects) (`action-cable.d.ts`).

## Streams: server-sent events and chunked text

`mock.sse(url, events, options?)` is a rule like `mock.get` answering a streamed `fetch` and an `EventSource` (array or handler of strings or `{ event?, data, id?, retry? }`, non-string `data` as JSON; the stream stays open after). In a handler, `mock.eventStream(events)` (a chat reply depending on the request body) or `mock.textStream(chunks)` (newline JSON, the AI SDK's text stream) return a `Response`. Pieces come 25 ms apart (`delay`); only `mock` is imported (`sse.d.ts`):

```ts
export default defineMock({ behaviors: [
  mock.sse('/api/notifications/stream', [
    { event: 'notification', data: { id: 'n1', title: 'Build finished' } },
    { event: 'notification', data: { id: 'n2', title: 'Review requested' }, id: '2' },
  ]),
  mock.post('*/api/chat', ({ options }) => {
    const { messages = [] } = JSON.parse(String(options?.body ?? '{}'))
    return mock.eventStream([...replyChunks(messages.at(-1)), '[DONE]'], { delay: 40 })
  }),
] })
```
Send the event names, `data` shapes and end marker (`[DONE]`, `event: end`) the app's parser reads. A chat reply's recipe: `chat-replies.md`.

## Module redirects and ESM exports

An Angular service replaced whole: `dessn-engine` `references/angular.md`, "Data a route loads".

Before redirecting a nonvisual data/auth/runtime module, inspect its exact import specifier, resolved source and every consumed export; one a scaffold can't resolve means reading the app root, aliases and importers, not guessing. Path-like targets resolve against appRoot; bare specifiers keep their spelling. Keep real components, providers, layouts, routers and the framework facades (`next/navigation`, `next/link`…, `dessn-engine` `references/frameworks.md`, "Framework facades"): replacing their hooks (`usePathname = () => location.pathname`) reads the URL once per render, so a layout mounted across a move never updates.

`mock.module('<specifier>', exports)`, literal target, in its own non-JSX `*.mock.ts`, redirects every importer at compile time:

```ts
import { mock } from '@dessn/mocking'
import { CaptchaStandIn } from './captcha-stand-in'
mock.module('@hcaptcha/react-hcaptcha', { default: CaptchaStandIn })
```
- Keys are named exports; `default` is the `default` key, else the object (CommonJS interop), so `import HCaptcha from …` and `import { usePostHog } from 'posthog-js'` both link.
- A factory (`() => ({ default: posthog, usePostHog })`) runs once; an `async` one is awaited: `async () => ({ ...(await import('<real:x>')), one: stub })` overrides one name.
- The file's own exports (`export const x`, `export * from '<real:…>'`) win; the value adds the rest.
- A name neither has is an inert stand-in, warned `[dessn:mock] module mock … has no export 'x'`; add it when the page needs it.

Redirect mappings are fixed at session start: adding, removing or retargeting one needs an engine restart (`sandbox.restart` in Library programs, relaunching the frame in design programs), so batch them, then check the caller sees the fixture. Mapped implementations, data, handlers and shims hot-reload. To override one export:

```ts
import { mock } from '@dessn/mocking'
export * from '<real:@app/session>'
export const readSession = () => ({ userId: 'demo-user' })
mock.module('@app/session', { readSession })
```
`<real:…>` reaches the original without redirecting back; named exports override `export *`, which never includes default (add `export { default } from '<real:@app/session>'` to keep it). Keep redirects apart from HTTP/data/setup files so a default export can't replace a product export. After an export-not-found or not-a-function error, inspect the symbol's real source, redirects, aliases and mock exports, fix the mismatch and reload. Such an error is not evidence that the app needs its production services.

## The check loop

```ts
dessn mock check [appRoot] [--file <name.mock.ts>] [--json]
```
It compares what each behavior file SERVES with the wire type its caller READS (from the app's TypeScript). A function building its own value from the response (`checkProvider()` returning `{ ok, detail }`) isn't the wire: listed as not checked. Read the first lines:

- `FAILED`, exit 1: a shape the caller can't read, with file:line and each mismatched path. Fix those.
- `PASSED`, exit 0: every file checked and conforms.
- `PARTIAL` or `INCONCLUSIVE`, exit 1: no errors, but some files unchecked (no `caller`, a protocol behavior, an unstated payload type, a raw `Response`), each reason under `not checked`. Don't bend a correct mock to make it exit 0.
- `--json`: the same, for tooling.

A file serving endpoints with DIFFERENT wire types has one `boundary`/`caller` pair per endpoint. In a `/** */` header any `*/` closes the comment, so write `*\/` or use `:id`:

```ts
boundary  GET *\/api/v1/user
caller    src/hooks/use-user.ts:19
boundary  POST *\/api/v1/login
caller    src/hooks/use-login.ts:8
…  mock.get('*/api/v1/user', …), mock.post('*/api/v1/login', …)
```
Each behavior is judged by the pair whose method (`ANY`: any) and normalised URL claim it; an unclaimed behavior is a `noCaller` skip, an unused pair an `unusedBoundary` note; one pair judges the whole file. Add pairs by hand when merging files.

Two warnings (they don't change the exit code; read the `WARN` lines):

- `text holds serialized JSON`: a string field holds JSON; store the text format its caller parses unless it `JSON.parse`s it.
- `the app asks GET …?codes=X … and this behavior, run alone, answers an empty list`: the app asks with a fixed value (an enum or literal up its call chain) and gets no rows. Add the row it looks for, unless a more specific matcher (`*/x?codes=*`) answers or the page means to show nothing found.

Skips aren't proof: verify the route in the browser.

## Authoring rules

- Serve wire-shaped values, never envelope keys (`isLoading`, `refetch`, `mutate`).
- `Id<'table'>` ids travel as plain strings.
- Prefer 2-3 realistic rows to an empty list.
- Keep generated `boundary`/`caller` header lines: the check and cockpit join on them.
