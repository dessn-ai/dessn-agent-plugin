Engine authoring contract for `dessn.mocks/**` — the text formerly shipped as `dessn.mocks/AGENTS.md` and inlined in the Sol prompt (`mock-authoring-guide.ts`), kept verbatim as the rules for writing behavior, data, setup and module-redirect files.

# Working on this app's mocks

This directory is the app's authored mock layer: `*.mock.ts` behavior files
answer requests, `data/*.data.mock.ts` files hold the editable seed rows the
behaviors serve. The preview page imports them through the `@dessn/mocking`
bundle alias.

## Register behaviors and shared data

Use registered behaviors from `@dessn/mocking`: `mock.get/post/any` or
`mock.http(method, url, handler)` answer HTTP requests, `mock.data(name, rows)`
creates a shared editable collection, and `mock.setup` initializes preview
state. HTTP and setup behaviors must be reachable from the mock file's default
export, usually `export default defineMock({ behaviors: [...] })`:

    import { defineMock, mock } from '@dessn/mocking'
    export const users = mock.data('users', [{ id: 'demo-user', name: 'Alex Kim' }])
    export default defineMock({ behaviors: [
      mock.get('/api/users', () => users.all()),
      mock.setup(() => {
        localStorage.setItem('selected-workspace-id', 'demo-workspace')
      }, { id: 'preview-state' }),
    ] })

These paths, keys and rows are examples: read the actual consumer's contract.
A URL matcher is a path (`/api/users`), with `:param` segments
(`/api/users/:id`) or `*` wildcards (`*/api/users`), `prefix:/api/`, or a
RegExp (`/^\/api\/users\/\d+$/`). A path ending in `/` (`/api/items/:id/`)
answers that URL with or without the slash, as the app's router does; one
with a query (`/api/items/?page=*`) answers only as written.
A handler is called with `{ url, params, options }` and has nothing else to read (no `body`, `request` or `query`): `url` is the string the app
fetched (relative when it wrote it so), `params` its `:segments`, and `options` is the app's own fetch init, so the method, headers and
body are the ones it passed (`options` is undefined for a bare `fetch(url)`):

    mock.post('/api/teams/:teamId/invites', ({ url, params, options }) => {
      const body = JSON.parse(String(options?.body ?? '{}'))              // a JSON or text body arrives as a string (an iOS app's too); a binary one (image/*, octet-stream) as a Uint8Array
      const accept = new Headers(options?.headers).get('accept')          // headers: an object, an array or a Headers
      const page = new URL(url, location.origin).searchParams.get('page') // the query string is in url
      if (!body.email) return new Response(JSON.stringify({ error: 'Email is required' }),
        { status: 422, headers: { 'Content-Type': 'application/json' } }) // a Response is sent as it is
      return invites.insert({ id: `inv-${Date.now()}`, teamId: params.teamId, email: body.email })  // a value is sent as JSON, status 200
    })

Reuse existing collections and make queries/mutations read/write the same rows.

A record you hand to the app belongs to the app from then on. Stores freeze the
records they take (a cache or state store that dispatches or deep-freezes, such
as Immer's auto-freeze), so a module-level object the preview gives to
`api.dispatchCache(...)`, a `mock.setup` store write, a `mock.module` export or a
hook's return is read-only afterwards, and `Object.assign(record, patch)` in a
handler throws "Cannot assign to read only property": every save then answers a
server error and nothing changes. A handler answers from state the mock owns:
keep that state in a `mock.data` collection, or in a `let current = { ...record }`
copy, and answer with a new object; give the app `structuredClone(record)` or a
spread when seeding it. A record read from a collection is a copy you may edit.

    let current = { ...workspace }                    // the app's store froze `workspace` when the preview seeded it
    mock.post('*/update-workspace', r => {
      const body = JSON.parse(String(r.options?.body ?? '{}'))
      current = { ...current, ...(body.input ?? body) }  // a new object each save: never Object.assign onto a seeded record
      return { workspace: current }
    })
HTTP behaviors cover fetch and XHR, and the image loads of `<img src|srcset>`
and `<picture>` sources: a GET mock for `/api/logo` draws the `<img>` too
(answer `new Response(svgOrBytes, { headers: { 'Content-Type': 'image/svg+xml' } })`
or a string naming a picture, `'/logo.svg'`); a same-origin `/api/` image with
no mock draws a neutral placeholder and shows in `dessn errors` as `image-miss`.
Use `mock.ws` for a WebSocket transport when required. Keep network behavior in registered mocks so diagnostics can
observe it; do not replace global fetch/WebSocket to hide missing fixtures.

## Session, auth and state fixtures

An unexpected login, first-run or no-access redirect on a selected product
page is evidence to inspect its session/account/permission gate. Read the
guard, provider, hook and request it consumes, then supply coherent preview
state and responses at those nonvisual seams. Preserve the real UI/providers
and any intentionally selected login screen. Preview fixtures simulate the
app's expected state; they do not grant access to a production service.

`mock.setup(callback, { id })` runs once per registry install and may return
a cleanup function. Use it to seed the actual storage keys or stores a gate
reads; branch on `globalThis.location.pathname` when the scenario requires
route-specific state. The callback's one argument is `{ globals: { window(patch) } }` (merges onto `window` and restores on uninstall) and has no `storage`: write browser storage with the plain `localStorage.setItem(...)`, `sessionStorage` and `document.cookie`, or seed it with `mock.localStore`. A callback that throws is only logged (`[dessn-mock] setup "<id>" threw`) and `dessn mock check` does not run it, so read the key back in the page (`localStorage.getItem`) to see the seed landed. `dessn mock seed-state [appRoot]` derives only gates it
can prove statically. `NEEDS JUDGMENT` or no generated auth seed means inspect
the named consumer and author the appropriate fixture. It is not an external
blocker or a requirement for a production token. Do not assume a token-shaped
string alone satisfies a live auth provider; inspect and mock the actual
session response or nonvisual auth boundary it reads.

The engine's auth facades (Clerk, Auth0, next-auth, Supabase and Firebase stand-ins) read one `session` row, `session.get('current')`:
`{ signedIn, user, org }`, which they get through the generated auth-session mock (`dessn mock seed-state` writes it; a `session` row with no
generated auth-session mock is not read by the Clerk facade). To show a page signed out, or as another user, make that row a switch option and
select it in the frame's route; the app's own sign-in wrapper stays as it is:

    mock.switch('signed-in', {
      yes: () => {},                                                      // the first option is the default: the Library's data
      out: ({ session }) => session.update('current', { signedIn: false }),
    })                                                                    // /dashboard?dessn_switch=signed-in:out

Pages a visitor reaches without signing in show as a visitor sees them. The row reads signed out on its `signedOutRoutes`
(the app's sign-in pages) and its `publicRoutes` (its public pages: `dessn mock generate` lists a marketing route group,
the pricing, company and legal pages, and a home page that links to sign-in), and a frame that starts on one of them
stays signed out on every page its links open, as a visitor's browser does; a frame that starts on a page behind sign-in
stays signed in. Add a public page the generator missed to `publicRoutes`; take out one that only signed-in users see.
A session the app keeps itself, answered by a mock you write (a middleware mock that puts the user on the request), gets
the same answer from `signedOutHere(session.get('current'))`, or `signedOutHere({ publicRoutes: ['/', '/pricing'] })`
where there is no row (`import { signedOutHere } from '@dessn/mocking'`). Every page of the Library plays on one preview host, so an app that tells its site and its studio apart by hostname (a middleware or a host check) can't tell them apart here: decide in the mock by the path and by signedOutHere(), not by the host.

A page loading, or failing, is a switch option too: `$requests` holds the requests it names while the option is picked (the app shows its
own loading state) or fails them with the protocol's error (its own error state). No handler changes and no `?state=` parameter: the pick
switches live, captures of it finish, and a frozen state keeps it (`references/mock-switches.md`, "Loading and Error"):

    mock.switch('users', {
      ok: () => {},
      loading: ({ $requests }) => $requests.hold('GET /api/users'),        // also 'graphql GetUsers', 'trpc user.list', 'convex users:list', 'WS wss://…'
      error: ({ $requests }) => $requests.fail('GET /api/users', { status: 500, body: { message: 'Server error' } }),
    })

With the placeholder key Clerk's facade draws `<SignIn>`, `<SignUp>`, `<UserButton>`, `<UserProfile>`, `<OrganizationSwitcher>`
and `<Waitlist>` in Clerk's default look with the app's appearance (engines from 2026-10-29; before that the first four drew nothing).
What the app's instance enables (social providers, identifiers, the application name) goes in `globalThis.__DESSN_CLERK_INSTANCE__`
from a mock (`dessn-engine`, `references/frameworks.md`, "SDKs and env").

A session's expiry is data the app acts on. Many apps start a timer from it
(sign out, refresh the token, show "session expired"), and browsers run a
timer longer than 2^31-1 ms (about 24.8 days) at once. So an expiry years
away, like 2099, fires the app's expiry handler as soon as the page
mounts. One app's handler reloaded the page about once a second for seven
minutes: 23 raster-only pictures, and 29 mock edits chasing them. An
expiry like the app's own (its session `maxAge` or token lifetime, else a
few hours to a few days), computed from `Date.now()` when the mock serves,
behaves like a real signed-in session. A capture that reports
`[dessn:reload-loop]` on a signed-in page often means this.

## Electron renderer previews

Read the renderer bootstrap before installing a native bridge. Some Electron
apps already provide a browser implementation with real cache reducers, SQLite,
preferences and session events. Preserve that implementation; override only its
unsupported native methods at the factory/module boundary. Setting a generic
\`window.electron\` early can bypass that bootstrap and leave the app uninitialized.
Desktop caches may already contain records before a renderer opens. Seed those
records through the real cache reducer before returning the browser bridge, so
initial route selection is not cleared while a network fixture is still loading.
Avoid eagerly importing product helpers that transitively initialize preferences,
IPC or session stores before the browser bridge exists. Seed through a safe store
entrypoint, or mock the nonvisual state/service module and keep its real UI intact.
Read each IPC method's caller and declared return type: language lists, permission
states, booleans and unsubscribe callbacks are not interchangeable with null.

Where those seeded records come from decides what a data edit costs. A
`mock.setup` file that imports a data file's rows is re-evaluated by every edit
to that data file, and a setup re-runs only with a fresh page load: each row
edit reloads the page (about 13 s a look on a desktop app, measured 11-08)
instead of a refetch (under 1 s). Read the collection by name when the app asks
instead: the live rows the data push updates, with the setup file untouched by a
row edit.

```ts
import { getMockCollection, mock, onMockDataChanged } from '@dessn/mocking'

const meetings = () => getMockCollection('meetings')?.all() ?? []   // read at call time, no data-file import
mock.setup(() => {
  window.desktop = { ...window.desktop, listMeetings: async () => meetings() }
  // A store seeded once can follow row edits through the same reducer:
  return onMockDataChanged((name) => { if (name === 'meetings') cache.dispatch({ type: 'meetings/seed', rows: meetings() }) })
})
```

Preserve the app's router and URL convention. Hash-router pages need concrete
URLs such as \`/#/meeting/<fixture-uuid>\`; renderer window selectors such as
\`#!notification\` may select a different entry before the router starts. Inspect
those bootstrap branches alongside the page inventory. Use coherent native event
payloads to open the real window content. A disabled or redirecting product page
is opened at its gate (a flag row, a plan or tenant field, the product's own
fixture mode), never replaced to manufacture route coverage.

An Electron app's macOS surfaces (tray, menus, notifications, dialogs, window
chrome) come from its main process, replayed in named scenarios
(skill://system/dessn-os-surfaces). When an OS frame embeds a renderer route (a
tray panel, a window's content) it adds `dessn_scenario=<scenario id>` to that
route's URL. A renderer whose state must match the main-process state (the panel
says "Now transcribing…" while the tray shows recording) reads that parameter in
its mocks and seeds the matching rows, like any state selected by the URL.

Follow the resolved request URL, including version aliases, as well as the API
wrapper's function name. A function named \`get-documents-v2\` may call
\`/v2/get-documents\`. Populate related records with schema-valid identifiers,
metadata, transcripts and permissions, and answer background synchronization and
WebSocket transports through registered mocks. A blanket successful \`{}\`
response hides missing contracts and can overwrite valid cached data. Keep an
explicit missing-fixture diagnostic while developing, then verify every selected
page and important interaction without unmatched service requests.

## Tauri desktop previews

A Tauri app's UI calls its Rust side with `invoke(command, args)` from `@tauri-apps/api/core`. Once any mock answers
a command (`mock.ipc.command('list_repos', ([args]) => rows)`; `dessn mock generate` writes
`ipc-tauri.generated.mock.ts` for the commands it finds), the preview installs what a Tauri webview has: `window.__TAURI_INTERNALS__`
(invoke, callbacks, `convertFileSrc`, the path separator), `window.isTauri = true` (what `isTauri()` reads, so a page that
picks its desktop path by it takes that path), the OS plugin's values for the browser's own OS, and answers for the
built-in plugins (path, event, store, http through the page's fetch). A command nothing answers rejects with its name,
so the app's own error path runs. So the desktop pages need command mocks only: no module mock of `@tauri-apps/api/core`
and no `isTauri = () => true`. A command you answer in your own file outranks the generated one of that name.

## Signed-event relays (Nostr-style)

An app that talks to a relay of signed events (Nostr's `["REQ", id, filter]`, `["EVENT", id, event]`, `["EOSE", id]`)
checks each event's signature before it shows it, so fixture events must be really signed. Keep the rows unsigned in a
`mock.data` collection (kind, tags, content, `created_at` relative to now) and sign them as they are served, with the
app's own library and a fixed test key, so a row edit in the data panel re-signs:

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

People, channels and memberships are events too (profiles, channel and member lists by their kinds): add them as rows,
signed by the keys the app reads them for. A relay the app reaches over HTTP (a signing or query endpoint beside the socket)
is a `mock.post` in the same file, answering from the same rows.

## The wire type — where it comes from, and the envelope rule

Each generated behavior file's header cites its boundary and caller:

    boundary  GET https://api.example/v1/things
    caller    src/hooks/use-things.ts:19

The expected response type is read AT that caller, in priority order:
**callsite** (`client<Thing[]>({url})`) > **response-parse cast**
(`(await res.json()) as Thing[]`) > **enclosing hook return** — and when only
the hook return is known, the wire body is its DATA member, **never the
envelope**. `{ things, isLoading, isFetching, refetch }` is a hook return;
serving it at the wire crashes the app's `client<Thing[]>` destructure. If a
file emits `type Wire = …`, that is the authoritative expanded contract —
keep `mock.get<Wire>(…)` anchored to it and TypeScript rejects wrong shapes.

## Fix the data layer, not the behavior layer

When a served shape is wrong, fix the SEED ROWS (or the generator input) so
the data file stores wire-shaped rows. Do not paper over bad rows inside the
behavior handler (`rows.all()[0]!.things`-style unwrapping): the data panel,
the cockpit editors, and every other consumer of the collection still see the
wrong shape. Behavior files should stay thin — match, look up, serve.

## GraphQL operations

`mock.graphql.query(name, handler)` and `mock.graphql.mutation(name, handler)` answer one named operation. The handler is called
with the operation's variables and `{ collections, operationName, document }`, and returns the operation's `data`: the root fields
as the document selects them. The engine puts that under `data` itself. Without `endpoint` a graphql mock answers `*/graphql` only, so set `endpoint` to the path the app's client posts to (the Apollo `createHttpLink` `uri`, urql `url`, graphql-request URL, or the path of a `fetch` to GraphQL; `*/api/graphql` below stands for it):

    mock.graphql.query('ListInvoices', ({ filters, first }, { operationName }) => {            // variables: { filters?: { status?: string }, first?: number }
      const rows = invoices.all().filter(row => !filters?.status || row.status === filters.status)  // `invoices` is the app's mock.data collection
      return { invoices: { __typename: 'InvoiceConnection', totalCount: rows.length, nodes: rows.slice(0, first ?? 20) } }
    }, { endpoint: '*/api/graphql' })                            // the app's own client path; the page gets { "data": { "invoices": { "nodes": [ … ] } } }

There is no helper to wrap the answer (no `ctx.gqlData`: "ctx.gqlData is not a function" answers the page `{ data: null, errors }`),
and returning `{ data: { invoices } }` makes the page read `data.data.invoices`. The shape is the document's: a list field answers
an array (or the connection's `nodes`/`edges` the document selects), a single-object field answers one object, so read the page's
hook for which, and for the variable that picks the row (a report that asks for one company by a filter variable reads one
object, not a list of them). A handler that throws answers a GraphQL error
(`{ data: null, errors }`, status 200); one that throws `mock.networkError(message?)` fails the request as a dropped connection
(fetch rejects; an iOS app gets the NSURLError named in the message, `(NSURLErrorDomain -1009)`, else -1004). In its own file it outranks the schema resolver `dessn mock generate` makes for that one operation.

## Exact Convex overrides

Use the exact function path as the first argument. There is no deployment URL
argument. Query, mutation, and action handlers all receive
`(args, { collections })`:

    mock.convex.query('posts:list', (_args, { collections }) =>
      collections.posts.all())
    mock.convex.mutation('posts:create', (args, { collections }) =>
      collections.posts.insert(args))
    mock.convex.action('posts:refresh', (args) => ({ refreshed: args }))

The optional third argument is behavior metadata such as `{ priority, note }`.
Collection edits only affect functions whose handler actually reads that
collection; when a generated/synthesized response is disconnected from the
right rows, author an exact path override instead of reshaping unrelated data.

## The protocol transports (Convex sync, WebSocket)

The Convex runtime is a "browser-safe Convex sync codec and transport": it
"implements the client-visible protocol boundary only: query-set transitions,
mutation/action responses, pings, and live query re-push after a
`mock.data` collection changes. It does not run a Convex backend"
(`@dessn/mocking` convex.ts). So a Convex app needs no deployment and no
transport code of its own — author the function paths above and the sync
socket is answered for you; a mutation that writes a collection re-pushes the
queries that read it.

`mock.convex.configure(options)` is the runtime bootstrap authored beside
those handlers, for the few facts the transport cannot infer:
`deploymentUrl` ("deployment origin used by the Convex client and
auth-storage namespace"), `subject` ("JWT subject; defaults to a stable mock
identity"), `tokenLifetimeSeconds` and `pingIntervalMs`. Nothing else is
configurable, and none of it is required.
`mock.convex.paginate(rows, args)` serves a `usePaginatedQuery`-shaped
handler: "honest offset pagination — first page of the seeded rows plus a
cursor that really continues".

`mock.ws(url, handler, { connectDelay?, priority? })` plays the server for
another WebSocket transport: matched connections "NEVER touch the network:
the behavior's handler plays the server through a `WsServerSession` (send
frames in, observe frames out, close)". An unmatched socket to another host
fails to connect (error, then close 1006) and is still OBSERVED in the debug
ledger, "how WS-transported data planes (Convex sync, collaboration transports)
become visible in the debug bar even before they are mockable" (websocket.ts).
Read that ledger before concluding a socket cannot be mocked. A handler no
socket matched is listed in `dessn errors` (`sandbox.errors`) as
`mock-ws-unreached`, with the URLs the page opened or that it opened none.

Action Cable (a Rails app's cable, `@rails/actioncable`, Turbo's
`turbo_stream_from`) needs no mock: a socket to the page's own host (or a
loopback name) that asks for Action Cable's protocol and that no mock answers
gets a quiet server (welcome, a ping every 3 s, every subscription confirmed),
shown in the ledger as mocked by `action-cable:quiet` (action-cable.ts). A
cable on another host (an AnyCable server) stays live unless a channel rule
answers it. `mock.actionCable.channel(channel,
(subscription) => …, { endpoint?, id?, priority? })` answers that channel's
subscriptions (`'*'` for every channel): `subscription.transmit(message)` is a
broadcast (a `<turbo-stream>` string for `Turbo::StreamsChannel`, whose
`subscription.stream` is the stream name), `subscription.onPerform((action,
data) => …)` hears the page's `perform`, returning `false` rejects, and a
returned function runs on unsubscribe.

## Streams: server-sent events and chunked text

Three helpers on `mock` (`@dessn/mocking` sse.ts) answer a streamed reply. Each body arrives piece by piece, 25 ms apart
by default (`delay`), so a reader on `response.body.getReader()` or an `EventSource` sees one event at a time. They need no
import beyond `mock`: the engine loads their layer when a mock file names `sse`, `eventStream` or `textStream`.

- `mock.sse(url, events, { method?, delay?, status?, headers?, id?, priority? })` is a rule, like `mock.get`: it answers
  a `fetch` with a `text/event-stream` body and an `EventSource` with the same events (any method unless `method` is
  set). `events` is an array or a handler `({ url, params, options }) => events` (it may be async). An event is a string
  (sent as `data:` lines) or `{ event?, data, id?, retry? }`, where `data` that is not a string is sent as JSON. After
  its events, a matched `EventSource` stays open without reconnecting, like a live stream with nothing new to say.
  The EventSource stand-in is installed only while a `mock.sse` rule exists; an `EventSource` that no rule matches is
  the browser's own.
- `mock.eventStream(events, { delay?, status?, headers? })` returns a `Response` with the same body
  (`Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache`), to return from any handler. Use it when
  the reply depends on the request body, as a chat endpoint's does.
- `mock.textStream(chunks, { delay?, status?, headers?, contentType? })` returns a `Response` of plain chunks
  (`text/plain` unless `contentType` says otherwise): for an app that parses its own protocol off the body (newline
  JSON, the AI SDK's text stream).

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

Send the event names, `data` shapes and end marker (`[DONE]`, a final `event: end`) the app's parser reads: read
them from its client code. A chat reply's full recipe, with the AI SDK's headers, is `chat-replies.md`.

## Module redirects and ESM exports

An Angular service replaced whole from a mock (a subclass that stays `@Injectable()` under its export name) has a worked example in `dessn-engine` `references/angular.md`, "Data a route loads".

For an incompatible nonvisual data/auth/runtime module, inspect its exact
source-facing import specifier, resolved source and every consumed export
before changing it. A scaffold that cannot resolve the target needs inspection
of the app root, aliases and importers; do not guess a different package or
assume the export surface. Path-like redirect targets resolve against appRoot;
bare package/alias specifiers keep their literal spelling. Keep real components,
providers, layouts and router implementations intact.
The engine's framework facades are among them: `next/navigation`, `next/router`,
`next/link`, `next/image` and the rest of `dessn-engine` `references/frameworks.md`,
"Framework facades", are already reactive to the page's client moves. A
redirect that replaces their hooks (`usePathname = () => location.pathname`)
reads the URL once per render, so a layout that stays mounted across a move
(a sidebar's active item) never updates; leave those specifiers out of
`mock.module`.

A compile-time redirect is `mock.module('<specifier>', exports)` with a literal
target, in a dedicated non-JSX `*.mock.ts` file. Every importer of the target
gets the file instead. The exports value is the module the app imports:

    import { mock } from '@dessn/mocking'
    import { CaptchaStandIn } from './captcha-stand-in'
    mock.module('@hcaptcha/react-hcaptcha', { default: CaptchaStandIn })

- Each key is a named export; `default` is the object's `default` key, else the
  object itself (as CommonJS interop reads `module.exports`). So
  `import HCaptcha from '@hcaptcha/react-hcaptcha'` and
  `import { usePostHog } from 'posthog-js'` both link.
- A factory works the same, `mock.module('posthog-js', () => ({ default:
  posthog, usePostHog }))`, called once when the file loads; an `async` factory
  is awaited, so `async () => ({ ...(await import('<real:x>')), one: stub })`
  keeps the real module and overrides one name.
- A name the file exports itself is the file's (`export const x = …`,
  `export * from '<real:…>'`); the value only adds what the file does not
  export.
- A name the app imports that neither has reads an inert stand-in, with a
  `[dessn:mock] module mock … has no export 'x'` warning in the build and the
  page's console. The build goes on; add the key when the page needs it to do
  something.

The compiler fixes module redirects when the session starts. After adding a new
module mock file or changing its targets, restart the engine session, then verify
the caller actually observes the fixture; a successful hot rebuild alone is insufficient.

To override one export while preserving the real module's other exports:

    import { mock } from '@dessn/mocking'
    export * from '<real:@app/session>'
    export const readSession = () => ({ userId: 'demo-user' })
    mock.module('@app/session', { readSession })

Use the actual consumer's return shape. The literal `<real:@app/session>`
specifier accesses the original module without redirecting back to the mock.
Explicit named exports override `export *`. If the real module has a default
export that should survive, also add `export { default } from '<real:@app/session>'`:
`export *` never includes default, and a file that passes the real module
through gets no default from its exports object unless it has a `default` key.
Keep module redirects separate from HTTP/data/setup behavior
files so their default exports cannot replace a product export accidentally.

Adding/removing/changing redirect mappings needs one engine restart
(`sandbox.restart` in Library programs, a relaunch of the frame in design
programs); batch those changes. Edits to already mapped module
implementations and ordinary data, handlers or shims use HMR. After an export-not-found or not-a-function error,
inspect that exact symbol's real source, active redirects/aliases and mock
exports, repair the mismatch, then reload the failing route. Such an error is
not evidence that production credentials are required.

## The check loop

    dessn mock check [appRoot] [--file <name.mock.ts>] [--json]

For every behavior file it re-reads the boundary's recorded type from the
app's own TypeScript, evaluates the mock, and structurally compares what the
mock SERVES against the wire response the caller READS. A function that
builds its own value from the response (`checkProvider()` answering
`{ ok, detail }`, a hook returning `{ rows, loading }`) is not the wire: its
return type is never judged, and the file is listed as not checked.

Read the first lines, not only the exit code:

- `FAILED`, exit 1 — at least one file serves a shape the caller cannot
  read; the report names the file:line and every mismatched path. Fix those.
- `PASSED`, exit 0 — every behavior file was checked and conforms.
- `PARTIAL` or `INCONCLUSIVE`, exit 1 — no errors were found, but some files
  could not be checked (no `caller` line, a protocol behavior, a payload type
  nobody states, a raw `Response`). The `verdict:` line says so and
  `not checked` lists each file with the reason. This is not a mock to fix:
  do not re-run or bend a correct mock to make the exit code 0.
- `--json` — the same report for tooling

A file that serves several endpoints with DIFFERENT wire types keeps one
`boundary`/`caller` pair per endpoint in its header, each `boundary` line
followed by its `caller` line. Inside a `/** */` header ANY `*/` closes the
comment and breaks the build, so every `*/` in a URL is written `*\/`
(`*\/api/runs/*\/full`), or the URL uses `:id` instead of `*`:

    boundary  GET *\/api/v1/user
    caller    src/hooks/use-user.ts:19
    boundary  POST *\/api/v1/login
    caller    src/hooks/use-login.ts:8
    …  mock.get('*/api/v1/user', …), mock.post('*/api/v1/login', …)

Each http behavior is judged against the pair whose method and URL claim it:
`ANY` claims any method, and URLs compare after the same normalisation
behavior ids use, so `*\/api/v1/user` claims `mock.get('*/api/v1/user', …)`
and a recorded absolute URL claims the glob that accepts it. A behavior no
pair claims is a counted `noCaller` skip, a pair no behavior matches is a
counted `unusedBoundary` note, and every mismatch names its behavior id. A
header with one pair still judges every behavior in the file against it.
`dessn mock add` keeps emitting one pair per generated file; add pairs by
hand when you merge files.

Two warnings cover what a declared type cannot see:

- `text holds serialized JSON` — a field the app types as a string holds a
  JSON document. The app reads it as text (a parser, a markdown render), so
  store the text format its caller parses, unless the caller `JSON.parse`s it.
- `the app asks GET …?codes=X … and this behavior, run alone, answers an
  empty list` — the app's code requests this endpoint with a fixed value (an
  enum member or literal, at the request or up its call chain), and this
  behavior answers rows without the query but none for this one. Add or
  recode the row the app looks for, unless a more specific matcher in
  another file (`*/x?codes=*`) is the one that answers that query or the
  page is meant to show that nothing was found.

Run it after mock edits and fix reported mismatches and warnings; warnings
do not change the exit code, so read the `WARN` lines. Counted skips are not
proof of correctness. The preview does not re-check served shapes at
runtime. Verify the real route and important interactions in the browser
after reloading.

## Authoring rules

- Serve wire-shaped values. Envelope keys (`isLoading`, `refetch`,
  `mutate`…) never belong in a served body.
- Ids typed `Id<'table'>` (convex and friends) travel as plain strings.
- An empty list is legal-but-thin; prefer 2-3 realistic rows so list UIs
  render visibly.
- Keep the generated `boundary`/`caller` header lines intact — the check
  and the cockpit join on them.
