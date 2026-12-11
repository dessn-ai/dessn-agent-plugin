# Scaffolding mocks for a whole app

For many unmocked boundaries at once (a first setup, a page with a dozen mocked: false in mocks({ route })): generate everything in one pass, then fill in realistic values, never one file per endpoint by hand.

## What setup already did

On a first setup, setup.createSandbox runs dessn mock generate as a sandbox job once the first build ends (or fails, or 5 minutes), within 300 s, writing what it has, and the state seed (sign-in, consent) unless mode is 'dry-run'; the build takes files as they land. The mocks field of setup.createSandbox, sandbox.restart and setup.save counts writes and lists unanswered callsites (naked, file:line) and flags (needs-judgement, placeholder, blocked, dynamic-url, ws, state-read) with reasons; /work/dessn-setup/mocks/ holds notes.md, analysis.json, generate.txt and written.json. mocks.status running: files load as written; skipped: no protocol boundary or storage gate. mode 'dry-run': the app (or a folder above) had mocks or dessn.config; nothing written.

The generator checks its own files with the mock check, repairing a rejected body (a list callers iterate becomes that list) or dropping it: mocks.shapes and mocks.reason say "the generator dropped N mocks that mock check rejected: <file>: <reason>; repaired M". Author a dropped call or rerun generate.

The state seed (the mock.setup setup:state-seed in <mocks dir>/state-seed.generated.mock.ts) runs on every route and sets the keys gates read (a token, a consent flag): a sign-in or welcome page that redirects on the token shows the signed-in shell. For a signed-out page, wrap its body in a location.pathname (or query parameter) check or remove the keys. generate rewrites it while its header says GENERATED state seed: delete that line when you edit it. mocks.state counts gates found and seeded.

Leftovers show in the app's first call (a layout's failing GET /me blanks every route): a placeholder ("TODO: author this response"); the helper's envelope ({ success, message, data }) served bare; a permission list of filler, not the keys gates compare (read the app's code). dessn mock check and dessn diagnose --page <route> name them.

Generated files are ordinary mocks: dataWriteBatch for values, authoring-contract.md for flagged ones. No run over a saved Library; after setup.pull, rerun generate (--route or --url) for unanswered boundaries. An app switch (sandbox.restart({ appRoot })) runs for the new app.

## The one-pass loop

dessn is the engine's CLI in sandbox bash (Library: `sandbox.bash({ script, timeoutMs: 180000 })`; canvas: f.bash). Pass the app root absolute (appRoot from setup.createSandbox, or /workspace/.nue/app-root). Generation takes 30-60 s on a large app, writes as it goes, and before the timeout prints STOPPED with what it missed and exits 75: rerun to continue.

The dessn mock subcommands, each taking the app root: analyze --json (boundaries per route, joined against existing mocks); generate (behavior and data files for every naked boundary, typed from callers, never overwriting authored files); seed-state --dry-run --json (storage and session gates it can prove); check (served shapes against what callers read). --route /x limits to your routes, --url <text> to boundaries whose URL contains it; --analysis-json <file> also writes the analysis.

For tRPC it ends with "tRPC: N procedure mock(s) typed from the AppRouter, M placeholder(s), K call(s) skipped" and a line per placeholder cause. An AppRouter that "could not be read": fix the import (package exports or types, tsconfig paths, an unbuilt generated file) and rerun before hand-writing. A procedure the router lacks, or an untyped receiver: write it by hand. A receiver that isn't a tRPC client needs no mock.

The analysis is ~1 MB of JSON on a large app (routes; boundaries with route, kind, method, url, file, line, mocked; stateGates): summarize it in the same script, and don't dry-run first. One program: generate with --analysis-json to a temp file, print the last 25 lines, fail unless it exited 0 or 75, then summarize the boundaries still unmocked on your routes (per route, by method and URL) and the state gates. Then, in few programs:

1. data() lists new collections; fill them with one dataWriteBatch. They are per entity (list and detail share one), ids document-1 with every document_id pointing at one, 8 rows a list (feeds 20), dates shifted to the Library's last commit: edit values, don't rebuild. NEEDS JUDGEMENT: the only type found was a client object.
2. Items needing judgement (auth and session gates, unknown payloads): by hand under authoring-contract.md, several files per program.
3. dessn mock check until no ERROR, then look at pages. Fix rows WARNs name: JSON in a text field, a lookup no row answers, a value its type rejects. "(advisory: …)": keep the wire body. "WARN realism" (--realism prints only those) names values that read as mock: one value in every row, parts not summing to the total, a start after its end, another business's text.

If dessn answers "command not found", say so and author files under authoring-contract.md, one file per API domain, not per endpoint.

## Protocol helpers

One behavior per operation, not one handler switching on the body: `mock.graphql.query('OrdersList', () => ({ orders: orders.all() }), { endpoint: '*/api/graphql' })`, mock.graphql.mutation likewise, `mock.trpc.query('orders.list', (input) => orders.all())`. endpoint is where the app's GraphQL client posts (Apollo uri, urql url, graphql-request URL, a fetch path); without it a graphql mock answers */graphql only.

A tRPC mock you write outranks the generated one; for calls yours skips, next() (the handler's second argument; engines after 3.0.344) answers with the mock below: `mock.trpc.query(procedure, (input, { next }) => fixtures[procedure] ?? next())`, or spread await next() to change part. Throwing for a missing fixture hides the generated answer. With nothing below, next() leaves it unmocked.

The tRPC adapter answers single calls (a GET of /api/trpc/orders.list with ?input=, a POST of orders.create) and batches (/api/trpc/orders.list,orders.get?batch=1, inputs keyed "0", "1", an array back; per-namespace links: /api/trpc/orders/list,get) through mock.trpc.query and mutation. A raw URL pattern matches one exact list (the single call then 404s); a URL handler splits the comma list and answers an array only for batch=1. An ssr-init mock (feeding getServerSideProps) is destructured: return the whole shape, or the route 500s.

A generated tRPC mock may end with `{ revive: { '*.createdAt': 'Date' } }` (fields typed Date, bigint, Set, Map): keep it, rows holding ISO strings, numbers and arrays, so a superjson client gets real values instead of throwing. Add it to hand-written mocks with such fields.

A Prisma app needs no handler: in the browser @prisma/client is a stub; prisma.<model> reads the collection named for the model (Invoice, invoice, invoices or snake_case). where, orderBy, take, skip, select, include (schema relations), _count, aggregate and groupBy run over rows; DateTime comes back as Date, enums as the schema's; create, update, delete and transactions write. A model without rows reads empty: fill each the page reads, ids agreeing across relations. A project shim, alias or module mock over @prisma/client replaces it. Setup's "The engine stands in for: …" lists engine stubs: shim only what they miss.

Convex overrides and WebSocket transports: authoring-contract.md.

A GraphQL app with a schema (SDL, introspection JSON, or the one its Relay, codegen or graphql-config names) and its own graphql package gets one resolver, graphql-schema.generated.mock.ts: graphql-js runs every operation over data/graphql-entities.data.mock.ts, eight rows per selected object type, ids <type>-<n>. Row 0 of viewer, session and current… types is the signed-in user, with the most privileged role. Lists, details and node(id) share rows; create…/add… insert, update…/set…/toggle… patch by the input's id, delete…/remove… remove. Figures (totals, sums, averages, …Count, totalCount, pageInfo) are computed per read: change a total by its rows; an edited row keeps your numbers. An operation needing its own answer: mock.graphql.query in its own file outranks the resolver. No schema or no graphql: per-operation files.

## A headless CMS (Sanity, Contentful, BaseHub)

A Sanity site reads GROQ through one endpoint (<projectId>.api.sanity.io or .apicdn.sanity.io, /v<date>/data/query/<dataset>). The generator's sanity.generated.mock.ts runs the app's own queries (client, loader, components stay) over data/sanity.gen.data.mock.ts, one mock.data('sanity.<type>') per document type; an unknown slug or id is adopted onto a document.

Its rows are invented; a public dataset (count(*) answers without Authorization) gets real content: after generate, setup runs /work/dessn-setup/mocks/public-cms.py, sampling 6 per type and small referenced documents (~4 MB, about a minute; for more: --per-type 12 --max-mb 16 or --types post,author). Keep the app's loader. A missing document: query *[_id=="x"] from the sandbox, into its type's rows. A private dataset keeps generated rows: make them realistic and say which are invented.

BaseHub reads through its genql client (basehub().query(selection), Pump, under any name); with no BASEHUB_TOKEN it throws "Token not found". Generate (engines from 2026-11-09) writes data/basehub.gen.data.mock.ts, one content tree (mock.data('basehub.content'), row content) from every selection; generated mocks replace basehub() and Pump and render no Toolbar. A list is items; item is the first match of its filter, so any listed slug opens; unknown fields are filled from their names. Fill the tree with real copy (README, a seed script, basehub.config.ts).

Sitecore JSS / XM Cloud (no generated plane yet): headless-cms.md.

## Native and host sides (IPC)

Non-HTTP calls to a native or host side are answered by mock.ipc (engine 3.0.311+):

- Electron: `mock.ipc.bridge('api.threads.list', async () => threads.all())` answers window.api.threads.list() over the preload's own window.api; `mock.ipc.invoke('settings:get', (args) => …)` answers ipcRenderer.invoke; `mock.ipc.route(0, { 'models.list': () => … })` as a bridge's handler serves one channel with a method name per call.
- Tauri: `mock.ipc.command('list_projects', () => projects.all())` answers invoke, the handler getting [args].
- Figma plugin UI, VS Code webview, browser extension: `mock.ipc.message(host, type, handler)` (host figma, vscode or extension) answers the UI's postMessage or chrome.runtime.sendMessage; `mock.ipc.push(host, () => [messages])` is what the host sends on its own; mock.ipc.storage('local', {...}) seeds chrome.storage.

Generate writes these as ipc-<host>.generated.mock.ts for calls routes reach, typed from the call or the host; undescribed calls get no answer (notes.md lists them). Answered bridge members replace the preload's; the rest stay.

## Feature flags

Flags are product behaviour: the real SDK stays and only its network is answered, from dessn.mocks/data/featureFlags.data.mock.ts ({ key, value } rows, generated). Turn a feature on by its row, not an SDK mock; an object value carries variables ({ key: 'pro_clients', value: { enabled: true, clientIds: '101' } }).

A route that says it doesn't exist, redirects home, or shows "Feature unavailable" is usually an off flag: find the key where the gate reads it (useFlag('x'), isEnabled, a generated flags module) and set its row for every page the navigation shows. Flag-carrying analytics SDKs (PostHog) read the same rows (no row: off). Add a row per key the gates read that generate missed. An override read before the SDK (window.__FEATURE_FLAG_OVERRIDES__ and the like) beats the rows.

## Plans, entitlements and tenants

- A paywall, "Upgrade" card or "trial ended" reads a plan, subscription or entitlement field on the account, workspace or org row: set it on the fixture row, not a flag.
- A tenant or workspace picker, or a page empty until one is chosen: select it from the route (?tenant=acme) when the app reads it there, else seed it in mock.setup at the app's key.
- For a complex page, first look for the product's own fixture or demo mode (?fixtures=true, a demo flag, a mock-data package): if it renders the real pages, turn it on from the route and mock only the rest.

## Session, storage and consent

- A gate reading browser storage gets its state from mock.setup at its exact keys (localStorage, document.cookie), branching on location.pathname per route.
- Browser-kept data (JSON under a localStorage key, IndexedDB via Dexie, idb, localForage or idb-keyval, an extension's chrome.storage) is seeded before the app reads it by mock.localStore (engine 3.0.311+), each from a mock.data collection:

  ```ts
  mock.localStore.localStorage('pulse.workspace', () => workspace.all()[0]),
  mock.localStore.indexedDb('taskboard', { tasks: { rows: tasks, dates: ['dueAt'] } }),
  mock.localStore.extensionStorage('local', 'bookmarks', bookmarks),
  ```

  IndexedDB rows go in when the app's own open creates the database (or into empty stores); entries ([[key, value]]) fills a key-value store; extensionStorage adds chrome.storage when missing. Generate writes these as local-store-*.generated.mock.ts, typed from the app's reads. Seed a sync engine (RxDB, Replicache, PGlite, Yjs, TinyBase…) through its API in mock.setup; don't module-mock idb-keyval, Dexie and the like.
- Server-written page data (JSON islands, window.__INITIAL_STATE__-style globals, the csrf-token meta, body data-* attributes) is mock.document (mock-api.md, "Server-written page data"). Generate writes page-data.generated.mock.ts: each read typed from the app and the server template writing it, a pageData collection, and a page-data switch: signed_in (default), signed_out, one option per compared value, with_impersonator and the like, absent (the dev server's shape).
- A Next app's middleware.ts (proxy.ts from Next 16) runs before each preview navigation, logging redirects with what it read ("[dessn:next-middleware] proxy.ts redirected /dashboard → /login (it read cookie "session": unset)"). It sees the page's cookies plus the session row's cookies and headers (dessn.mocks/data/session.data.mock.ts): set them there, not a middleware mock.
- Cookie consent: set the key the banner reads in mock.setup, not a mock of the consent platform.
- An auth provider the engine fakes (Clerk and others) keeps its placeholder key; shape the signed-in user and organisation through mocks.

## Lists that honour their controls

Search, filters, sorting and paging work when the handler applies their parameters: read them from new URL(url, location.origin).searchParams, filter the rows, and return the caller's envelope with the page's slice and the total. Match the caller's parameter names and envelope.

## Realistic rows

Reuse the repository's own fixtures, copied in as literals; one identity per entity everywhere, coherent across collections, dates in order; 5 to 25 rows for a main list, 2 or 3 for secondary ones; real-sounding names, never field names or lorem ipsum; images the app already uses.

## Maps

With no map token, use a keyless style and mock the provider's session and telemetry endpoints.
