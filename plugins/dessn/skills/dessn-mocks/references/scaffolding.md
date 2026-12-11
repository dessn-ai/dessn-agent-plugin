# Scaffolding mocks for a whole app

For many unmocked boundaries at once (a first setup, a page with a dozen `mocked: false` in `mocks({ route })`): generate everything in one pass, then fill in realistic values, never one file per endpoint by hand.

## What setup already did

On a first setup (a fresh clone), `setup.createSandbox` runs `dessn mock generate <appRoot> --analysis-json` as a sandbox job once the first image is taken and the first build ends (or fails, or 5 minutes), within 300 s (it writes what it has). Unless `mode` is `'dry-run'` it writes the state seed (sign-in, consent) too; the build takes files as they land. `mocks` in `setup.createSandbox`, `sandbox.restart` and `setup.save` counts writes and lists unanswered callsites (`naked`, `file:line`) and flags (`needs-judgement`, `placeholder`, `blocked`, `dynamic-url`, `ws`, `state-read`) with reasons; `mocks.notes` (`/work/dessn-setup/mocks/notes.md`) lists all, beside `analysis.json`, `generate.txt` (its log) and `written.json` (path, sha256). `mocks.status` `running`: files load as written, `summary.json` comes at the end, and `setup.save` saves what exists (the next save takes the rest); `skipped`: no protocol boundary or storage gate. `mode: 'dry-run'`: the app (or a folder above, up to `/workspace`) had mocks or `dessn.config`; nothing written, counts are what it would write.

The generator checks its own files with `dessn mock check`, repairing a rejected body (a list callers iterate becomes that list) or dropping it: `mocks.shapes`/`mocks.reason` (also `setup.save`'s) read `the generator dropped N mocks that \`mock check\` rejected: <file>: <reason>; repaired M` (first 20 of each in `generate.txt`). Author a dropped call or rerun generate.

The state seed, `mock.setup` id `setup:state-seed` in `<mocks dir>/state-seed.generated.mock.ts`, runs on every route and sets the keys gates read (a token, a consent flag): a sign-in, sign-up or welcome page that redirects on the token shows the signed-in shell. For a signed-out page, wrap its body in a `location.pathname` (or query parameter) check or remove the keys. `generate` rewrites it while its header says `GENERATED state seed`: delete that line when you edit it. `mocks.state` counts gates found and seeded; `notes.md` lists each.

Leftovers show in the app's first call (a layout's failing `GET /me` blanks every route): a placeholder (`mock.any("*/api/app/me")`, "TODO: author this response") on the typed mock's URL; the helper's envelope (`{ success, message, data }`) served bare; a permission list (`functions`) of filler, not the keys gates compare (`holds(user, "customers.read")`). From engine 3.0.201 typed mocks outrank placeholders and an envelope followed through a `let` is served whole; `dessn mock check` and `dessn diagnose --page <route>` name both (SKILL.md; `--no-check`: call log only). Permission keys: read the app's code (the console names that layer).

Generated files are ordinary mocks: `dataWriteBatch` for values, `authoring-contract.md` for flagged ones. No run over a saved Library (`from`). After `setup.pull`, rerun generate (`--route`/`--url`) for unanswered boundaries. An app switch (`sandbox.restart({ appRoot })`) runs for the new app (`mocks.appRoot`; `mocks.current`: is the sandbox on it; old folder: `/work/dessn-setup/mocks.earlier/`).

## The one-pass loop

`dessn` is the engine's CLI in sandbox bash (Library: `sandbox.bash({ script, timeoutMs: 180000 })`, in the app root; canvas: `f.bash`). Pass the app root absolute (`appRoot` from `setup.createSandbox`/`sandbox.restart`, `cat /workspace/.nue/app-root`, or the frame's). Analysis and generation take 30-60 s on a large app. Generation prints progress (`types: ready`, `planned k/N`), writes as it goes, and before the timeout writes its plan, prints `STOPPED` with what it missed and exits 75: rerun to continue.

```
dessn mock analyze <appRoot> --json                  # boundaries per route, joined against existing mocks
dessn mock generate <appRoot>                        # type-driven behavior + data files for every naked boundary
dessn mock seed-state <appRoot> --dry-run --json     # storage and session gates it can prove statically
dessn mock check <appRoot>                           # served shapes against what callers read
```

`--route /x` limits to your routes; `--url <text>` to boundaries whose URL contains it. `--analysis-json <file>` also writes the analysis (`analyze --json`'s report), as output only. Generation reads callers' types, writes behavior files (`boundary`/`caller` headers) and seeded data files, never overwriting authored files.

For tRPC it ends with `tRPC: N procedure mock(s) typed from the AppRouter, M placeholder(s), K call(s) skipped` and a `tRPC:` line per placeholder cause. Unresolved AppRouter import or part (`could not be read at \`reports\``): fix the import (package `exports`/`types`, tsconfig `paths`, an unbuilt generated file) and rerun before hand-writing. A procedure the router lacks, or an untyped receiver on a real procedure: write it by hand. A receiver that isn't a tRPC client (`context.queryClient.query(...)`) needs no mock.

The analysis is ~1 MB of JSON on a large app (`{ routes, boundaries: [{ route, kind, method, url, file, line, mocked }], stateGates, registryFiles, notes }`): summarize it in the same script. Don't dry-run first: it takes as long, and the real run prints the same plan. One program:

```js
const app = '<appRoot>'
return sandbox.bash({ timeoutMs: 180000, title: 'Analyze and plan mocks', script: `
dessn mock generate ${app} --analysis-json /tmp/analysis.json > /tmp/plan.txt 2>&1; code=$?
tail -25 /tmp/plan.txt
[ $code -eq 0 ] || [ $code -eq 75 ] || exit 1
python3 - <<'PY'
import json, collections
a = json.load(open('/tmp/analysis.json'))
routes = set(${JSON.stringify(['/', '/invoices', '/invoices/:id'])})
naked = [b for b in a['boundaries'] if b['route'] in routes and not b.get('mocked')]
print(len(naked), 'were unmocked on the placed routes before this run;', collections.Counter(b['route'] for b in naked).most_common())
print(sorted({(b.get('method') or 'ANY') + ' ' + str(b.get('url')) for b in naked})[:150])
print('state gates:', len(a.get('stateGates', [])))
PY
head -60 /tmp/plan.txt` })
```

The tail is the summary (on exit 75, where it stopped). Then, in few programs:

1. `data()` lists new collections; fill them with one `dataWriteBatch`. They are per entity (list and detail share one), ids `document-1` with every `document_id` pointing at one, 8 rows a list (feeds 20), dates shifted to the Library's last commit: edit values, don't rebuild. `NEEDS JUDGEMENT`: the only type found was a client object.
2. Items needing judgement (auth and session gates, unknown payloads): by hand under `authoring-contract.md`, several files per program.
3. `dessn mock check` until no `ERROR` (`results: 0 files with errors`; `PARTIAL`: SKILL.md), then look at pages. Fix rows `WARN`s name: JSON in a text field, a lookup no row answers, a value its type rejects (`row-scalars … Field.page must be an Int: every row holds text ("2" …). Write the number, 2`: `ERROR` when only the Prisma stub reads it, else `WARN`; a Decimal takes a number or numeric text, not `new Decimal(…)`). `(advisory: …)`: keep the wire body. `WARN realism …` (file, line, field) names values that read as mock: one value in every row, parts not summing to the total shown, a start after its end or phases on the same dates, self-approval, a status in an address field, another business's text (the app's words: README, routes, copy); `--realism` prints only those. The generator repairs its own files; fix yours. A lingering error card: `dessn diagnose --page <route>`.

If `dessn` answers "command not found", say so and author files under `authoring-contract.md`, one file per API domain, not per endpoint.

## Protocol helpers

One behavior per operation, not one handler switching on the body:

```ts
import { defineMock, mock } from '@dessn/mocking'
import { orders } from './data/orders.data.mock'

export default defineMock({ behaviors: [
  mock.graphql.query('OrdersList', (variables, { collections }) => ({ orders: orders.all() }), { endpoint: '*/api/graphql' }),  // endpoint: this app's path, read from where the app's GraphQL client posts (Apollo createHttpLink uri, urql url, graphql-request URL, or a fetch path); without it a graphql mock answers `*/graphql` only
  mock.graphql.mutation('CancelOrder', ({ id }) => ({ cancelOrder: orders.update(id, { status: 'CANCELLED' }) }), { endpoint: '*/api/graphql' }),
  mock.trpc.query('orders.list', (input) => orders.all()),
] })
```

A tRPC mock you write outranks the generated one; for calls yours skips, `next()` (the handler's second argument; engines newer than 3.0.344) answers with the mock below: `mock.trpc.query(procedure, (input, { next }) => fixtures[procedure] ?? next())`, or `async (input, { next }) => ({ ...(await next()), plan: 'pro' })` to change part. Throwing for a missing fixture hides the generated answer. With nothing below, `next()` leaves it unmocked (in a batch after an earlier call ran: a tRPC error naming the procedure).

The tRPC adapter answers single calls (`GET /api/trpc/orders.list?input=…`, `POST /api/trpc/orders.create`) and batches (`/api/trpc/orders.list,orders.get?batch=1`, inputs `{"0":…,"1":…}`, an array back; per-namespace links: `/api/trpc/orders/list,get`), both through `mock.trpc.query`/`mutation`. A raw URL pattern matches one exact list (`mock.get('*/api/trpc/orders/list,get*')`: the single call 404s); a URL handler splits the comma list and answers an array only for `batch=1`. An `ssr-init` mock (cal.com's, feeding `getServerSideProps`) is destructured: return the whole shape, or the route 500s (missing `viewer`).

A generated tRPC mock may end with `{ revive: { '*.createdAt': 'Date' } }` (fields typed `Date`, `bigint`, `Set`, `Map`): keep it, rows holding ISO strings, numbers and arrays, so a superjson client gets real values (`row.createdAt.getTime()`) instead of throwing. Add it to hand-written mocks with such fields.

A Prisma app needs no handler: in the browser `@prisma/client` (also a custom-output client) is a stub; `prisma.<model>` reads the collection named for the model (`mock.data('Invoice', [...])`, or `invoice`, `invoices`, snake_case: `prisma.invoice.findMany`). `where`, `orderBy`, `take`/`skip`, `select`, `include` (schema relations), `_count`, `aggregate`, `groupBy` run over rows; `DateTime` comes back as `Date`, enums as the schema's; `create`, `update`, `delete`, `$transaction` write. A model without rows reads empty (`[]`, `null`, `0`): fill each the page reads, ids agreeing across relations. `dessn errors` shows the stub's import chain; a project shim, alias or module mock over `@prisma/client` replaces it. Setup's "The engine stands in for: …" lists engine stubs: shim only what they miss.

Convex overrides and WebSocket transports: `authoring-contract.md`.

A GraphQL app with a schema (SDL, introspection JSON, or the `schema` its Relay, codegen or graphql-config names) and its own `graphql` package gets one resolver, `graphql-schema.generated.mock.ts`: graphql-js runs every operation (Relay refetch and pagination too) over `data/graphql-entities.data.mock.ts`, eight rows per selected object type (three per parent of a list-only type), ids `<type>-<n>`. Row 0 of viewer, session and `current…` types is the signed-in user; role and permission fields hold the most privileged value. Lists, details and `node(id)` share rows; `create…`/`add…` insert, `update…`/`set…`/`toggle…` patch by the input's id, `delete…`/`remove…` remove. Figures are computed per read: totals, sums, averages from their list (`totalFee` from phase `fee`s or `serviceFee` + `consultantsFee`), `amount` as quantity × rate, `net…` as revenue less costs, balance as owed less paid, `…Count` from its rows, `totalCount` and `pageInfo` from the page. Change a total by its rows; an edited row keeps your numbers (`graphqlFigureSeeds` lists rows still the generator's). Shares use the app's unit: a field its helper multiplies by 100 for `%` holds 0-1. An operation needing its own answer: `mock.graphql.query('Name', …)` in its own file outranks the resolver. An edited resolver is yours. No schema or no `graphql`: per-operation files.

## A headless CMS (Sanity, Contentful, BaseHub)

A Sanity site reads GROQ through one endpoint (`<projectId>.api.sanity.io` or `.apicdn.sanity.io`, `/v<date>/data/query/<dataset>`). The generator's plane, `sanity.generated.mock.ts`, evaluates the app's own queries (client, loader, components stay) over `data/sanity.gen.data.mock.ts`, a `mock.data('sanity.<type>', rows)` per document type (exports `sanityCollections`, `sanityImages`); an unknown slug or id is adopted onto a document.

Its rows are invented; a public dataset (`GET https://<projectId>.apicdn.sanity.io/v<date>/data/query/<dataset>?query=count(*)` answers a number without Authorization, a private one 401) gets real content: after generate, setup runs `python3 -I /work/dessn-setup/mocks/public-cms.py <appRoot>`, sampling each type (6, small first) and small referenced documents (people, categories, statistics, image assets with real `cdn.sanity.io` URLs; ~4 MB, about a minute); log `/work/dessn-setup/mocks/public-cms.txt`, summary in `notes.md`. For more: `--per-type 12 --max-mb 16` or `--types post,lawAttorney` (or on older sandboxes). Keep the app's loader (recorded `loadQuery` answers threw 'CMS fixture missing' for every unrecorded query). A missing document: `GET …/data/query/<dataset>?query=*[_id=="x"]` from the sandbox, into its type's rows. A private dataset keeps generated rows: make them realistic and say which are invented.

BaseHub reads through its genql client (`basehub().query(selection)`, `<Pump queries={[selection]}>`, under any name: `@repo/cms`'s `blog.getPosts()`); with no `BASEHUB_TOKEN` it throws "Token not found". Generate (engines from 2026-11-09) writes `data/basehub.gen.data.mock.ts`, one content tree (`mock.data('basehub.content', …)`, row `content`) from every selection and fragment; `basehub.generated.mock.ts` and `basehub-pump.generated.mock.ts` replace `basehub()` and `<Pump>`; `basehub-toolbar.generated.mock.ts` renders no Toolbar. A list is `items`; `item` is the first match of its filter (`_sys_slug: { eq }`), so any listed slug opens; unknown fields are filled from their names. Fill the tree with real copy (README, a seed script, `basehub.config.ts`), items, people and categories.

Sitecore JSS / XM Cloud (no generated plane yet): `headless-cms.md`.

## Native and host sides (IPC)

Non-HTTP calls to a native or host side are answered by `mock.ipc` (loaded when a mock file names it; engine 3.0.311+, see `dessn --version`):

```ts
export default defineMock({ behaviors: [
  mock.ipc.bridge('api.threads.list', async () => threads.all()),          // Electron: window.api.threads.list(), over the preload's own window.api
  mock.ipc.invoke('settings:get', () => ({ theme: 'dark' })),              // Electron: ipcRenderer.invoke('settings:get', …args): handler(args)
  mock.ipc.bridge('api.rpc', mock.ipc.route(0, { 'models.list': () => models.all() })), // one channel or member, a method name per call
  mock.ipc.command('list_projects', () => projects.all()),                 // Tauri: invoke('list_projects', args): handler([args])
  mock.ipc.message('figma', 'scan', () => ({ type: 'issues', issues: [] })), // Figma plugin UI: the main thread's reply to parent.postMessage({ pluginMessage: { type: 'scan' } })
  mock.ipc.push('figma', () => [{ type: 'init', document }]),              // what the host sends on its own: every message listener hears it once
  mock.ipc.message('vscode', 'getTodos', () => ({ command: 'todos', todos })), // VS Code webview: acquireVsCodeApi().postMessage
  mock.ipc.message('extension', 'GET_STATS', () => ({ blocked: 42 })),     // chrome.runtime.sendMessage; mock.ipc.storage('local', {...}) seeds chrome.storage
] })
```

Generate writes these as `ipc-<host>.generated.mock.ts` for calls routes reach (an RPC `call('threads.list')` too, when the method rides into the bridge or channel), typed from the call or the host (preload member, `ipcMain.handle`, the Tauri command's Rust return type, what the plugin main thread or extension posts). Undescribed calls get no answer (the app's fallback runs; `notes.md` lists them). Answered bridge members replace the preload's; the rest stay.

## Feature flags

Flags are product behaviour: the real SDK stays and only its network is answered, from `dessn.mocks/data/featureFlags.data.mock.ts` (`{ key, value }` rows, generated). Turn a feature on by its row, not an SDK mock; an object value carries variables (`{ key: 'pro_clients', value: { enabled: true, clientIds: '101' } }`).

A route that says it doesn't exist, redirects home or to a sibling, or shows "Feature unavailable" is usually an off flag: find the key where the gate reads it (page, layout, nav: `useFlag('x')`, `isEnabled`, a generated flags module) and set its row for every page the navigation shows.

Stand-ins for flag-carrying analytics SDKs (PostHog) read the same rows (no row: off). Generate lists the keys it found (wrappers like `useFeatureFlagEnabledOrLoading(Flags.x)` included; engines before 11-13 seeded none): add a row per key the gates read that it missed. An override read before the SDK (`window.__FEATURE_FLAG_OVERRIDES__` and the like) beats the rows: one setting every key false turns every gated page off.

## Plans, entitlements and tenants

- A paywall, "Upgrade" card or "trial ended" reads a plan, subscription or entitlement field on the account, workspace or org row (`plan_type: 'business'`, `entitlements: [...]`, `trialEndsAt`): set it on the fixture row, not a flag.
- A tenant or workspace picker, or a page empty until one is chosen: select it from the route (`?tenant=acme`) when the app reads it there, else seed it in `mock.setup` at the app's key.
- For a complex page, first look for the product's own fixture or demo mode (`?fixtures=true`, a `demo` flag, a mock-data package): if it renders the real pages, turn it on from the route and mock only the rest.

## Session, storage and consent

- A gate reading browser storage gets its state from `mock.setup` at its exact keys:

  ```ts
  mock.setup(() => {
    localStorage.setItem('selected-workspace-id', 'ws-acme')
    document.cookie = 'welcome_done=1; path=/'
  }, { id: 'preview-session' })
  ```

  Branch on `location.pathname` or a query parameter per route.
- Browser-kept data (JSON under a `localStorage` key, IndexedDB via Dexie, idb, localForage or idb-keyval, an extension's `chrome.storage`) is seeded before the app reads it by `mock.localStore` (engine 3.0.311+):

  ```ts
  const workspace = mock.data('localStorage.pulse.workspace', [{ name: 'Acme', metrics: [/* rows */] }])
  const tasks = mock.data('indexedDB.taskboard.tasks', [{ id: 1, title: 'Plan launch', status: 'todo' }])
  const bookmarks = mock.data('chrome.storage.local.bookmarks', [{ id: 'b1', title: 'Docs', url: 'https://example.com/docs' }])
  export default defineMock({ behaviors: [
    mock.localStore.localStorage('pulse.workspace', () => workspace.all()[0]),
    mock.localStore.indexedDb('taskboard', { tasks: { rows: tasks, dates: ['dueAt'] } }),
    mock.localStore.extensionStorage('local', 'bookmarks', bookmarks),
  ] })
  ```

  IndexedDB rows go in when the app's own open creates the database (or into empty stores); `entries: [[key, value]]` fills a key-value store (localForage's `keyvaluepairs`); `extensionStorage` adds `chrome.storage` (and `browser`) when missing. Generate writes these as `<mocks dir>/local-store-*.generated.mock.ts`, typed from the app's reads (`db.tasks.toArray()`, `JSON.parse(raw) as Workspace`, `chrome.storage.local.get(...)`), skipping keys whose empty default holds the app's rows (`notes.md`). Seed a sync engine (RxDB, Replicache, PGlite, Yjs, TinyBase, …) through its API in `mock.setup`; don't module-mock `idb-keyval`, Dexie and the like.
- Server-written page data (JSON islands, `window.__INITIAL_STATE__`-style globals, `<meta name="csrf-token">`, `<body>` `data-*`) is `mock.document.*` (mock-api.md, "Server-written page data"). Generate writes `<mocks dir>/page-data.generated.mock.ts`: each read typed from the app, its tested fields and the server template writing it (`git grep` the island's id in the templates), a `pageData` collection, and a `page-data` switch: `signed_in` (default), `signed_out` (identity fields null), one option per compared value (`user_type_creator`), `with_impersonator` and the like, `absent` (the dev server's shape). Unshapeable reads and markers only some pages carry are left out (noted in the header).
- A Next app's `middleware.ts` (`proxy.ts` from Next 16) runs before each preview navigation, logging redirects and rewrites with what it read (`[dessn:next-middleware] proxy.ts redirected /dashboard → /login (it read cookie "session": unset)`). It sees the page's cookies plus the session row's `cookies` and `headers` (`dessn.mocks/data/session.data.mock.ts`): set them there, not a middleware mock.
- Cookie consent: set the key the banner reads (cookie or localStorage) in `mock.setup`, not a mock of the consent platform.
- An auth provider the engine fakes (Clerk and others) keeps its placeholder key, never a real-looking one; shape the signed-in user and organisation through mocks.

## Lists that honour their controls

Search, filters, sorting and paging work when the handler applies their parameters:

```ts
mock.get('*/api/customers', ({ url }) => {
  const q = new URL(url, 'http://preview').searchParams
  const term = (q.get('search') ?? '').toLowerCase()
  const status = q.get('status')
  const page = Number(q.get('page') ?? 1), size = Number(q.get('pageSize') ?? 25)
  const rows = customers.all()
    .filter(c => !term || c.name.toLowerCase().includes(term))
    .filter(c => !status || c.status === status)
  return { items: rows.slice((page - 1) * size, page * size), total: rows.length }
})
```

Match the caller's parameter names and envelope.

## Realistic rows

- Reuse the repository's own fixtures (`mocks/`, `fixtures/`, test factories, a `mock-data` package), copied in as literals so they stay editable.
- One identity per entity everywhere (the fixture ids in the frames' routes), coherent across collections, dates in a sensible order.
- Enough rows to look used: 5 to 25 for a main list, 2 or 3 for secondary ones. Real-sounding names and companies, never field names or lorem ipsum.
- Images: URLs the app already uses or its own assets.

## Maps

With no map token, use a keyless style and mock the provider's session and telemetry endpoints.
