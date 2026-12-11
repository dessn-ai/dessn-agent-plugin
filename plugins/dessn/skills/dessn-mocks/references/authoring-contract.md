The engine's rules for dessn.mocks/** behavior, data, setup and module-redirect files.

# Working on this app's mocks

*.mock.ts files answer requests; data/*.data.mock.ts files hold the seed rows they serve.

## Register behaviors and shared data

mock.get, post, any or `mock.http(method, url, handler)` answer HTTP, `mock.data(name, rows)` makes a shared collection, mock.setup initializes state; HTTP and setup behaviors count only reachable from the default export, usually `defineMock({ behaviors: [...] })`. Matchers: mock-api.md; a path ending in a slash answers with or without it, one with a query (/api/items/?page=*) only as written. A handler gets url (as fetched, relative if the app wrote it so), params (its :segments) and options (the app's fetch init, undefined for a bare fetch(url)), nothing else:

```ts
mock.post('/api/teams/:teamId/invites', ({ url, params, options }) => {
  const body = JSON.parse(String(options?.body ?? '{}'))     // JSON or text arrives as a string (iOS too); binary as a Uint8Array
  const accept = new Headers(options?.headers).get('accept') // headers: an object, an array or a Headers
  const page = new URL(url, location.origin).searchParams.get('page')
  if (!body.email) return new Response(JSON.stringify({ error: 'Email is required' }), { status: 422 })  // sent as it is
  return invites.insert({ id: 'inv-' + Date.now(), teamId: params.teamId, email: body.email })  // sent as JSON, 200
}),
```
Queries and mutations read and write the same, existing collections.

A record handed to the app is the app's: stores freeze what they take (Immer, a deep-freezing cache), so Object.assign(record, patch) in a handler throws "Cannot assign to read only property" and every save fails. Answer from state the mock owns (a collection, or a spread copy) with a new object each save; seed the app with structuredClone(record).

HTTP behaviors also answer img (src, srcset) and picture loads: a GET mock for /api/logo draws the image (a Response with an image Content-Type, or a path like '/logo.svg'); an unmocked same-origin /api/ image draws a placeholder, image-miss in dessn errors. Keep network behavior in registered mocks (mock.ws for sockets) so diagnostics see it; never replace global fetch or WebSocket to hide missing fixtures.

## Session, auth and state fixtures

An unexpected login, first-run or no-access redirect is a gate to inspect: read its guard, provider, hook and request, then supply coherent state and responses at those nonvisual seams, keeping the real UI and providers. Fixtures simulate the app's state; they grant no access to a production service.

`mock.setup(callback, { id })` runs once per registry install, may return a cleanup, and seeds the storage keys or stores a gate reads (branch on location.pathname per route). Its argument is { globals: { window(patch) } } (merged onto window, restored on uninstall): write localStorage, sessionStorage and document.cookie directly, or use mock.localStore. A throw is only logged and the mock check doesn't run setups, so read the key back in the page. NEEDS JUDGMENT or no auth seed from dessn mock seed-state means author the fixture from the named consumer: mock the session response or boundary the auth provider reads, not a token-shaped string.

The engine's auth facades (Clerk, Auth0, next-auth, Supabase, Firebase) read one session row, session.get('current'): { signedIn, user, org }, via the generated auth-session mock (seed-state writes it; without it the Clerk facade ignores the row). Signed out or as another user: make the row a switch option picked in the frame's route, the app's sign-in wrapper unchanged:

```ts
mock.switch('signed-in', {
  yes: () => {},                                                      // the first option is the default: the Library's data
  out: ({ session }) => session.update('current', { signedIn: false }),
})                                                                    // /dashboard?dessn_switch=signed-in:out
```
Pages reached without signing in show as a visitor sees them: the row reads signed out on its signedOutRoutes (sign-in pages) and publicRoutes (generate lists marketing, pricing, legal and a home page linking to sign-in; add what it missed). A frame starting on one stays signed out through its links; one starting behind sign-in stays signed in. A session the app keeps itself, answered by your mock (a middleware putting the user on the request), asks `signedOutHere(session.get('current'))`, or `signedOutHere({ publicRoutes: ['/', '/pricing'] })` with no row (from '@dessn/mocking'). All Library pages share one preview host, so decide site versus studio by path and signedOutHere(), not hostname.

Loading or failing is a switch option too: the option argument's request controls hold the named requests while picked (the app's loading state) or fail them with the protocol's error, as in `loading: (c) => c.$requests.hold('GET /api/users')` (also 'graphql GetUsers', 'trpc user.list', 'convex users:list', 'WS wss://…'). No handler change or ?state=; captures finish and a frozen state keeps it (references/mock-switches.md, "Loading and Error").

With the placeholder key Clerk's facade draws SignIn, SignUp, UserButton, UserProfile, OrganizationSwitcher and Waitlist in Clerk's look with the app's appearance (engines from 2026-10-29). What the instance enables (social providers, identifiers, application name) goes in globalThis.__DESSN_CLERK_INSTANCE__ from a mock (dessn-engine, references/frameworks.md, "SDKs and env").

Apps time sign-out or refresh from the session's expiry, and browsers fire a timer over 2^31-1 ms (~24.8 days) at once: an expiry in 2099 fires on mount (one app reloaded every second for seven minutes). Use the app's own lifetime (maxAge, token life, else hours to days) from Date.now() when served. [dessn:reload-loop] on a signed-in page often means this.

## Electron renderer previews

Read the renderer bootstrap first: some apps have a browser implementation (cache reducers, SQLite, preferences). Keep it, overriding only unsupported native methods at the factory boundary; a generic window.electron set early bypasses it. Seed a desktop cache through the real reducer before returning the bridge. Don't import helpers that start preferences, IPC or session stores before the bridge exists. Return what each IPC caller reads (a list, a boolean, an unsubscribe callback), not null.

A mock.setup importing a data file's rows makes each row edit reload (~13 s on a desktop app) instead of refetch (under 1 s). Read the collection by name when the app asks (getMockCollection, onMockDataChanged from '@dessn/mocking'):

```ts
const meetings = () => getMockCollection('meetings')?.all() ?? []   // read at call time, no data-file import
mock.setup(() => {
  window.desktop = { ...window.desktop, listMeetings: async () => meetings() }
  return onMockDataChanged((name) => { if (name === 'meetings') cache.dispatch({ type: 'meetings/seed', rows: meetings() }) })
})
```
Hash-router pages need concrete URLs (/#/meeting/<fixture-uuid>). A disabled or redirecting page opens at its gate (a flag row, a plan field), never replaced to fake coverage.

macOS surfaces (tray, menus, notifications, dialogs, window chrome) come from the main process, replayed in named scenarios. An OS frame embedding a renderer route adds dessn_scenario=<scenario id> to its URL; a renderer that must match reads it in its mocks and seeds matching rows.

Follow the resolved URL (get-documents-v2 may call /v2/get-documents); give related records schema-valid ids and fields; answer background sync and sockets too. A blanket {} hides missing contracts and can overwrite good cached data.

## Tauri desktop previews

Once any mock answers an invoke command (`mock.ipc.command('list_repos', ([args]) => rows)`; generate writes ipc-tauri.generated.mock.ts), the preview installs a Tauri webview's internals (invoke, callbacks, convertFileSrc, path separator), window.isTauri = true, the OS plugin's values for the browser's OS, and the built-in plugins (path, event, store, http via fetch). An unanswered command rejects with its name. So desktop pages need only command mocks: no module mock of @tauri-apps/api/core, no isTauri stub. Your own file's command outranks the generated one.

## Signed-event relays (Nostr-style)

A relay app (REQ, EVENT and EOSE messages) checks signatures, so keep rows unsigned in a collection and sign them as served with the app's library (nostr-tools' finalizeEvent) and a test key made in the mock; a data-panel edit re-signs. A mock.ws on the relay URL answers each REQ with an EVENT per signed row matching a filter, then EOSE, and each EVENT with an OK.

## The wire type — where it comes from, and the envelope rule

Each generated behavior file's header cites its boundary and caller:

```text
boundary  GET https://api.example/v1/things
caller    src/hooks/use-things.ts:19
```
The response type is read at that caller: **callsite** (client<Thing[]>({url})) > **response-parse cast** ((await res.json()) as Thing[]) > **enclosing hook return**, whose DATA member is the wire body, **never the envelope** (serving { things, isLoading, refetch } crashes a client<Thing[]> destructure). A file's type Wire = … is the contract: keep mock.get<Wire>(…) anchored to it.

## Fix the data layer, not the behavior layer

A wrong served shape is fixed in the SEED ROWS (or generator input), not unwrapped in the handler: the data panel, cockpit and other readers would still see it. Behavior files stay thin: match, look up, serve.

## GraphQL operations

`mock.graphql.query | mutation(name, handler)` answers one named operation: the handler gets the variables and { collections, operationName, document } and returns the operation's data, root fields as the document selects them; the engine wraps it. Without endpoint it answers */graphql only: set the client's path (Apollo uri, urql url, graphql-request URL, a fetch):

```ts
mock.graphql.query('ListInvoices', ({ filters, first }) => {
  const rows = invoices.all().filter(row => !filters?.status || row.status === filters.status)
  return { invoices: { __typename: 'InvoiceConnection', totalCount: rows.length, nodes: rows.slice(0, first ?? 20) } }
}, { endpoint: '*/api/graphql' })     // the page gets { "data": { "invoices": { "nodes": [ … ] } } }
```
No wrapping helper (ctx.gqlData is not a function); returning { data: { invoices } } makes the page read data.data.invoices. A list field answers an array (or the selected nodes or edges), a single-object field one object: read the page's hook and the variable picking the row. A throw answers a GraphQL error (data null, errors, 200); `throw mock.networkError(message?)` drops the connection (an iOS app gets the NSURLError code the message names, such as -1009, else -1004). In its own file it outranks the generated schema resolver for that operation.

## Exact Convex overrides

The exact function path, no deployment URL; every handler gets (args, { collections }): `mock.convex.query('posts:list', (_args, { collections }) => collections.posts.all())`, likewise mock.convex.mutation and mock.convex.action. The third argument is metadata ({ priority, note }). A collection edit re-runs only functions whose handler reads it; a generated answer off the right rows wants an exact override, not reshaped data.

## The protocol transports (Convex sync, WebSocket)

The Convex runtime plays the client-visible sync protocol, no backend, so a Convex app needs only the function mocks above. mock.convex.configure sets what it can't infer (deploymentUrl, subject, tokenLifetimeSeconds, pingIntervalMs), none required; `mock.convex.paginate(rows, args)` serves usePaginatedQuery with honest offset pagination (convex.d.ts).

`mock.ws(url, handler, { connectDelay?, priority? })` plays any other socket's server through a WsServerSession, never touching the network. An unmatched socket to another host fails (error, close 1006) but shows in the debug ledger: read it before calling a socket unmockable. A handler no socket matched is mock-ws-unreached in dessn errors, with the URLs opened (websocket.d.ts).

Action Cable (Rails, Turbo's turbo_stream_from) to the page's host or loopback gets a quiet server unasked (welcome, pings, subscriptions confirmed). Another host (AnyCable) stays live unless `mock.actionCable.channel(channel, (subscription) => …)` answers: transmit broadcasts (a turbo-stream element for Turbo::StreamsChannel), onPerform hears perform (false rejects) (action-cable.d.ts).

## Streams: server-sent events and chunked text

`mock.sse(url, events, options?)` is a rule like mock.get answering a streamed fetch and an EventSource (strings or { event?, data, id?, retry? }, non-string data as JSON, or a handler returning them; the stream stays open after). In a handler, `mock.eventStream(events, { delay?, status?, headers? })` (a chat reply depending on the request body) or `mock.textStream(chunks)` (newline JSON, the AI SDK's text stream) return a Response. Pieces come 25 ms apart (delay) (sse.d.ts). Send the event names, data shapes and end marker ([DONE], event: end) the app's parser reads. A chat reply's recipe: chat-replies.md.

## Module redirects and ESM exports

An Angular service replaced whole: dessn-engine references/angular.md, "Data a route loads".

Before redirecting a nonvisual data, auth or runtime module, inspect its exact import specifier, resolved source and every consumed export (read the app root, aliases and importers, don't guess). Path-like targets resolve against appRoot; bare specifiers keep their spelling. Keep real components, providers, layouts, routers and the framework facades (next/navigation, next/link…, dessn-engine references/frameworks.md, "Framework facades"): replacing their hooks reads the URL once per render, so a layout mounted across a move never updates.

`mock.module('<specifier>', exports)`, literal target, in its own non-JSX *.mock.ts, redirects every importer at compile time (`mock.module('@hcaptcha/react-hcaptcha', { default: CaptchaStandIn })`):

- Keys are named exports; default is the default key, else the object (CommonJS interop), so a default import and a named import both link.
- A factory (`() => ({ default: posthog, usePostHog })`) runs once; an async one is awaited: `async () => ({ ...(await import('<real:x>')), one: stub })` overrides one name.
- The file's own exports (export const x, export * from '<real:…>') win; the value adds the rest.
- A name neither has is an inert stand-in, warned "[dessn:mock] module mock … has no export 'x'"; add it when the page needs it.

Redirect mappings are fixed at session start: adding, removing or retargeting one needs an engine restart (sandbox.restart in Library programs, relaunching the frame in design programs), so batch them, then check the caller sees the fixture. Mapped implementations, data, handlers and shims hot-reload. To override one export:

```ts
import { mock } from '@dessn/mocking'
export * from '<real:@app/session>'
export const readSession = () => ({ userId: 'demo-user' })
mock.module('@app/session', { readSession })
```
<real:…> reaches the original without redirecting back; named exports override export *, which never includes default (re-export default from '<real:@app/session>' to keep it). Keep redirects apart from HTTP, data and setup files so a default export can't replace a product export. An export-not-found or not-a-function error is a mismatch between the real source, redirects, aliases and mock exports, not evidence that the app needs its production services.

## The check loop

`dessn mock check [appRoot] [--file <name.mock.ts>] [--json]` compares what each behavior file SERVES with the wire type its caller READS (from the app's TypeScript). A function building its own value from the response isn't the wire: listed as not checked. Read the first lines:

- FAILED, exit 1: a shape the caller can't read, with file:line and each mismatched path. Fix those.
- PASSED, exit 0: every file checked and conforms.
- PARTIAL or INCONCLUSIVE, exit 1: no errors, but some files unchecked (no caller, a protocol behavior, an unstated payload type, a raw Response), each reason under "not checked". Don't bend a correct mock to make it exit 0.

A file serving endpoints with DIFFERENT wire types has one boundary and caller pair per endpoint, each a line as above. In a `/** */` header any `*/` closes the comment, so write `*\/` (boundary GET `*\/api/v1/user`) or use :id. Each behavior is judged by the pair whose method (ANY: any) and normalised URL claim it; an unclaimed behavior is a noCaller skip, an unused pair an unusedBoundary note; one pair judges the whole file. Add pairs by hand when merging files.

Two warnings (they don't change the exit code):

- "text holds serialized JSON": a string field holds JSON; store the text format its caller parses unless it JSON.parses it.
- "the app asks GET …?codes=X … and this behavior, run alone, answers an empty list": the app asks with a fixed value (an enum or literal up its call chain) and gets no rows. Add the row it looks for, unless a more specific matcher answers or the page means to show nothing found.

Skips aren't proof: verify the route in the browser.

## Authoring rules

- Serve wire-shaped values, never envelope keys (isLoading, refetch, mutate).
- Id<'table'> ids travel as plain strings.
- Prefer 2-3 realistic rows to an empty list.
- Keep generated boundary and caller header lines: the check and cockpit join on them.
