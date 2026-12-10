# Scaffolding mocks for a whole app

Use this when many boundaries are unmocked at once: a first setup, or a page whose `mocks({ route })` shows a dozen `mocked: false` requests. Generate everything in one pass, then fill in realistic values. Writing one file per endpoint by hand is the slowest path there is.

Contents: What setup already did · The one-pass loop · Protocol helpers · Feature flags · Plans, entitlements and tenants · Session, storage and consent · Lists that honour their controls · Realistic rows · Maps

## What setup already did

On a first setup (a fresh clone), `setup.createSandbox` starts `dessn mock generate <appRoot> --analysis-json` as a job of its own in the sandbox. It starts after the sandbox's first image is taken (a minute or two on a large app; the move onto that image would stop a job already running) and waits for the engine's first build to end (or fail, or 5 minutes), has a time budget of its own (300 s once it is generating; it writes what it has by then) and, unless `mode` is `'dry-run'`, writes its state seed (sign-in, consent) with the rest of its files, which the running build takes as they land. `mocks` in `setup.createSandbox`'s answer (when it came back whole), in `sandbox.restart`'s and in `setup.save`'s counts what it wrote, lists the callsites still unanswered (`naked`, as `file:line`) and what it flagged (`needs-judgement`, `placeholder`, `blocked`, `dynamic-url`, `ws`, `state-read`), with the reason for each. `mocks.notes` (`/work/dessn-setup/mocks/notes.md`) lists every one of them; the analysis (`analysis.json`), the generator's own log (`generate.txt`) and `written.json` (path and sha256 of each file it wrote) are beside it. When `mocks.status` is `running` (a big app takes minutes), the engine rebuilds as its files land, and `summary.json` appears in that folder when it ends; `setup.save` does not wait for it: it records its version and pictures at once, with the mocks written by then, and its `mocks` says whether the generator was still running. That version's pictures stay as saved; the next save has the generator's files and takes its pictures then. An app with no protocol boundary and no storage gate gets no run (`mocks.status` is `skipped`, with the words). `mode: 'dry-run'` means the app (or a folder above it, up to `/workspace`) already had its own mocks or `dessn.config`, so nothing was written and the counts are what it would write.

Before it returns, the generator runs `dessn mock check`'s judgement over its own files: a body the check rejects is repaired (a list the callers iterate becomes that list) or dropped back to no mock (round 5, NOYO: the carrier-associations mock served the app wrapper's `{data, error, status}` where the caller iterates an array, and 3 pages crashed). `mocks.shapes` and `mocks.reason` (and `setup.save`'s `mocks.reason`) read `the generator dropped N mocks that \`mock check\` rejected: <file>: <reason>; repaired M`: a dropped file's call has no mock, so author it or run generate again; `generate.txt` names the first 20 of each.

The state seed is one `mock.setup` (id `setup:state-seed`) in `<mocks dir>/state-seed.generated.mock.ts`, and it runs on every route. It puts the keys the app's gates read (a token, a consent flag) in place, so an app whose sign-in, sign-up or welcome page redirects when that token is present shows the signed-in shell where you wanted the sign-in screen. For a signed-out page, edit that file: wrap its body in a check on `location.pathname` (or a query parameter), or remove the keys that page needs absent. A later `generate` rewrites that file while its header still says `GENERATED state seed`; once you edit it, delete that header line and the file is yours. `mocks.state` counts the gates it found and the ones it seeded; `notes.md` lists each gate and what was done with it.

What a finished run has not made right shows in the app's first call, before any page: one app (2026-10-17, 30 routes, all "<App> is unavailable") called `GET /me` from its layout, and three things stacked on it. A placeholder (`mock.any("*/api/app/me")`, "TODO: author this response", flagged `placeholder`) matched the same URL as the typed mock and won. The app's `apiGet` read a `{ success, message, data }` envelope and the mocks sent the bare data (the engine's wire-envelope analysis did not see it through a `let envelope` assigned in a `try`). The permission list (`functions`) held a filler word instead of the keys the gates compare with (`holds(user, "customers.read")`). Engine 3.0.201 reads each of them: the typed mock outranks the placeholder, a wire envelope followed through a `let` is served with the members the helper checks (`{ success: true, data }`), and `dessn diagnose --page <route>` lists every call the page made with the mock that answered it (`answered by`), why the app rejected the body (`rejected: $.success: …`), and the page error that names it (`page error`); `--no-check` keeps the call log alone. `dessn mock check` flags an untyped placeholder that covers a typed mock's request (`NOTE placeholder-covered`) and an envelope missing a member the helper tests (an `ERROR` at `$.success`). The permission list is still a value to read from the app's code: neither tool knows the keys its gates compare with, and the browser console names that layer.

The files it wrote are ordinary mock files: fill their values with `dataWriteBatch`, and handle the flagged ones under `authoring-contract.md`. Over a saved Library (`from`) it does not run: the version's mocks are the Library's. After `setup.pull`, run generate again (with `--route` or `--url`); it fills only the boundaries no mock answers yet. An app switch (`sandbox.restart({ appRoot })`) starts a run for the new app itself: `mocks.appRoot` in its answer is the app the run is for and `mocks.current` says whether that is the app the sandbox is on (the old app's run folder is kept in `/work/dessn-setup/mocks.earlier/`). The loop below stays for those runs.

## The one-pass loop

`dessn` is the engine's CLI, available in every sandbox's bash (Library programs: `sandbox.bash({ script, timeoutMs: 180000 })`, which starts in the app root; canvas programs: `f.bash`). Pass it the app root as an absolute path: `appRoot` from `setup.createSandbox` or `sandbox.restart`, `cat /workspace/.nue/app-root` in a later program, or the frame's in canvas programs. Analysis and generation take 30 to 60 seconds on a large app. Generation prints its progress as it goes (`types: ready`, `planned k/N`), writes typed mocks every few seconds while it runs, and stops before the command's timeout: it then writes what it planned, prints `STOPPED` with the boundaries it did not reach, and exits 75. Run it again to continue: what it wrote counts as covered.

```
dessn mock analyze <appRoot> --json                  # boundaries per route, joined against existing mocks
dessn mock generate <appRoot>                        # type-driven behavior + data files for every naked boundary
dessn mock seed-state <appRoot> --dry-run --json     # storage and session gates it can prove statically
dessn mock check <appRoot>                           # served shapes against what callers read
```

Add `--route /x` to limit analysis or generation to the routes you are preparing, or `--url <text>` to generate only the boundaries whose URL contains it. `generate` always runs its own analysis; `--analysis-json <file>` also writes that analysis (the report `analyze --json` prints) to the file, so one process gives you both. The file is an output only: `generate` never reads it and overwrites it, so a filtered copy of the analysis does not limit generation. Generation reads the caller's types, writes behavior files with `boundary`/`caller` headers and data files with seed rows, and never overwrites authored files. For tRPC it ends with one line (`tRPC: N procedure mock(s) typed from the AppRouter, M placeholder(s), K call(s) skipped`), then one `tRPC:` line per placeholder cause that names the procedures and says what to do. When the AppRouter import, or one part of the router (`could not be read at \`reports\``), did not resolve, repair that import (the package's `exports`/`types`, a tsconfig `paths`, a generated file that was never built) and re-run generate before hand-writing those procedures. When the line says the call is on a tRPC client but the router type has no such procedure, no re-run will type it: write its values by hand. A skipped call prints its own reason. It needs no mock when the reason says its receiver is not a tRPC client (`context.queryClient.query(...)`); when the reason says the receiver could not be typed and you can see the call is a real procedure, write that mock by hand.

The analysis of a large app is about a megabyte of JSON (`{ routes, boundaries: [{ route, kind, method, url, file, line, mocked }], stateGates, registryFiles, notes }`). Write it to a file and summarize it in the same script, never return it whole. Don't dry-run first: the real run prints the same plan, never overwrites authored files, and a dry run costs as long as the run itself. One program can run generation, which writes the analysis as it goes, and summarize what is still unmocked on the routes you placed:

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

The tail is the summary, or on exit 75 where generation stopped and what to run next.

Then, in as few programs as the work allows:

1. After `dessn mock generate <appRoot>` (with `--route` or `--url` to limit it), `data()` lists the new collections; fill realistic values with `dataWriteBatch` (one call across files). Generated collections are per entity (a list and its detail share one), ids read `document-1` and every `document_id` points at one, lists hold 8 rows (feeds 20), and dates shift to the day of the Library's last commit, so edit values rather than rebuilding rows. A `NEEDS JUDGEMENT` note means the only type found was a client object, not the response.
2. Handle what generation marks as needing judgement (auth and session gates, unknown payloads) by hand under `authoring-contract.md`, several files per program.
3. `dessn mock check` until it reports no `ERROR` lines (`results: 0 files with errors`), then look at the pages. `PARTIAL` with exit 1 and 0 errors means some files could not be checked, which `not checked` lists with reasons; that is done, not a failure to fix. Warnings do not change the exit code, so also read its `WARN` lines (JSON stored in a text field, a lookup the app makes that no row answers, a row whose value the type it is read as rejects: `row-scalars … Field.page must be an Int: every row holds text ("2" …). Write the number, 2`, which also names how to write it; an `ERROR` when the Prisma stub alone reads the collection and the column can never hold the value, a `WARN` when a mock behavior serves it too, the rows are a typed `mock.data<T>`, or the file is a generated one you edited; a number or numeric text is right for a Decimal, a `new Decimal(…)` is not, since the store copies rows) and fix the rows they name. A `WARN` ending in `(advisory: …)` compared the body with a hook's state or a wrapper's own result: keep the real wire body. A `WARN realism …` line names a value a person looking at the page would take for mock data, with its file, line and field: the same value in every row of a collection, parts that do not add up to the total shown beside them, a start after its end or sequential phases on the same dates, someone approving their own request, a status in an address field, text from another business than the app's (the app's own words are in its README, routes and copy). The generator repairs its own files; one in a file you wrote is yours to fix. `dessn mock check --realism` prints only those, in a second. Then `dessn diagnose --page <route>` on a route that still shows an error card: it names the call, the mock that answered it and why the app rejected it.

If `dessn` answers "command not found", say so in your report and author the files under `authoring-contract.md`, still one API domain per file, not one endpoint per file.

## Protocol helpers

One behavior per operation, not one handler that switches on the request body:

```ts
import { defineMock, mock } from '@dessn/mocking'
import { orders } from './data/orders.data.mock'

export default defineMock({ behaviors: [
  mock.graphql.query('OrdersList', (variables, { collections }) => ({ orders: orders.all() }), { endpoint: '*/api/graphql' }),  // endpoint: this app's path, read from where the app's GraphQL client posts (Apollo createHttpLink uri, urql url, graphql-request URL, or a fetch path); without it a graphql mock answers `*/graphql` only
  mock.graphql.mutation('CancelOrder', ({ id }) => ({ cancelOrder: orders.update(id, { status: 'CANCELLED' }) }), { endpoint: '*/api/graphql' }),
  mock.trpc.query('orders.list', (input) => orders.all()),
] })
```

A tRPC mock you write outranks the generated one for the same procedure. When yours has answers for only some calls (a fixture map over several procedures, one input of many), hand the rest on with `next()` from the handler's second argument, which answers with the mock ranked below yours (the generated one): `mock.trpc.query(procedure, (input, { next }) => fixtures[procedure] ?? next())`. Await it to change part of the generated answer: `async (input, { next }) => ({ ...(await next()), plan: 'pro' })`. A handler that throws for a procedure it has no fixture for serves that error to the page, and the generated answer never reaches it: cal.com's hand-written `cal-trpc.mock.ts` threw "Missing preview fixture" for four procedures the generator had answers for, and their settings pages stayed skeletons. With no mock below, `next()` leaves the request unmocked (in a batch where an earlier call has already run, that call answers a tRPC error naming the procedure instead). Engines newer than 3.0.344 have `next()`; on an older one it is undefined.

The engine's tRPC adapter serves one call in both of its shapes: single (`GET /api/trpc/orders.list?input=…`, `POST /api/trpc/orders.create`) and batched (`/api/trpc/orders.list,orders.get?batch=1`, inputs indexed `{"0":…,"1":…}`, answered as an array; a client with one link per router namespace sends `/api/trpc/orders/list,get`). `mock.trpc.query('orders.list', …)` and `mock.trpc.mutation(…)` answer the procedure in either shape, whatever the page batches it with. A raw URL pattern answers one shape only: `mock.get('*/api/trpc/orders/list,get*')` matches exactly that list of procedures, so the page's single `orders/list` call, or the same call batched with another procedure, finds no mock and 404s (Agent speed's cal.com copy: `trpc-core.mock.ts` copied four batch lists from the console, and a single `getUserEventGroups` call went unanswered). When a procedure has to be written as a URL handler, split the path's comma list, read `batch=1` and answer an array only for a batch, an object for a single call. A mock that stands in for a page's server-side init (cal.com's `ssr-init`, the call that feeds `getServerSideProps`) is read by code that destructures it: an answer without the field the page reads (the `viewer`) fails the route with a 500 (`/event-types/204`), so return the whole shape.

A generated tRPC mock may end with `{ revive: { '*.createdAt': 'Date' } }`: the output fields that are a `Date`, `bigint`, `Set` or `Map` in the app's types. Keep it, and keep those values in the rows as ISO strings, numbers and arrays. An app whose tRPC client uses a superjson transformer is then served the real values (`row.createdAt.getTime()` works); without the option it gets strings and the page throws. Add the same option to a tRPC mock you write by hand for such a field.

A Prisma app needs no handler for its server code: in the browser build `@prisma/client` (and a client generated to a custom output) is a stub whose `prisma.<model>` calls read the mock collection named after the model, `mock.data('<Model>')`, so a Prisma app's data is mocked as data collections named by model: `mock.data('Invoice', [...])` answers `prisma.invoice.findMany`. The name may also be `invoice`, `invoices` or the snake_case spelling. `where`, `orderBy`, `take`/`skip`, `select`, `include` (joined across collections by the schema's relations), `_count`, `aggregate` and `groupBy` run over the rows, `DateTime` fields come back as `Date`s and the schema's enums as its enums, and `create`, `update`, `delete` and `$transaction` write the collection, so a designer's click shows in the next read. A model with no collection reads empty (`[]`, `null`, `0`), so fill each model the page reads and seed rows with ids that agree across the relations. `dessn errors` lists the stub with its import chain. A project shim, alias or module mock over `@prisma/client` replaces it. Setup's engine stand-in facts ("The engine stands in for: …") list the sandbox's engine's own stubs: write a shim or alias only for what they don't cover (an older engine lists none).

`mock.graphql.*` takes an optional `{ endpoint }` when the app talks to more than one GraphQL endpoint. Convex function overrides and WebSocket transports are in `authoring-contract.md`.

A GraphQL app with a schema (an SDL file, an introspection JSON, or the `schema` its Relay, codegen or graphql-config names) and its own `graphql` package gets one resolver from `dessn mock generate` instead of a file per operation. `graphql-schema.generated.mock.ts` executes every query and mutation the app sends, Relay's compiled refetch and pagination queries included, with graphql-js against the schema. It reads the rows in `data/graphql-entities.data.mock.ts`: eight per object type the operations select (three per parent of a type read only as a list its rows hold), with ids `<type>-<n>`. Row 0 of the viewer, session and `current…` types is the signed-in user, and role and permission fields hold the most privileged value the schema has. Lists, details and `node(id)` read the same rows, and a mutation writes them: `create…`/`add…` inserts a row, `update…`/`set…`/`toggle…` patches the row its input's id names, and `delete…`/`remove…` removes it. The next query shows the change. Figures are answered from what they summarise, on every read: a total, subtotal, sum or average from the list it adds up (`total` of an invoice's line `amount`s, `totalFee` of the phases' `fee`s or of `serviceFee` + `consultantsFee`), a line's `amount` from its quantity times its rate, `net…` from revenue less costs, a balance from what is owed less what was paid, `…Count` from the rows it counts (`activeProjectsCount` from the ACTIVE projects), `totalCount` and `pageInfo` from the page. So to change a total, change the rows it adds up. A row you edit in the rows file answers the numbers you wrote, figures included (the file's `graphqlFigureSeeds` says which rows are still the generator's). Shares come in the unit the app prints them in: a field the app's own helper multiplies by 100 before printing `%` holds a 0-1 ratio. To change what a page shows, edit those rows (`dataWriteBatch`). When one operation needs an answer of its own, write it as `mock.graphql.query('Name', …)` in its own file, which outranks the resolver for that operation. Once you edit the resolver file it is yours, and a rerun leaves it alone. An app without a schema or without `graphql` keeps the per-operation files.

## A headless CMS (Sanity, Contentful, BaseHub)

A Sanity site's content is read with GROQ through one HTTP endpoint (`<projectId>.api.sanity.io` or `.apicdn.sanity.io`, `/v<date>/data/query/<dataset>`) that the app's client builds from its project id, dataset and API version, so no URL is in the code. `dessn mock generate` answers it as a plane, not as one mock per query: `sanity.generated.mock.ts` evaluates the app's own queries (the app keeps its client, loader and components) over the documents in `data/sanity.gen.data.mock.ts`, one `mock.data('sanity.<type>', rows)` collection per document type, with `sanityCollections` and `sanityImages` exported. Any query the app makes is answered over those rows, and a route's slug or id that matches no document is adopted onto one, so a detail page for any slug renders.

The generated rows are invented from the schema. A dataset that answers without a token (most do: `GET https://<projectId>.apicdn.sanity.io/v<date>/data/query/<dataset>?query=count(*)` answers with a number and no Authorization header; a private one answers 401) has real content, and the setup job already fills the plane with it: after `mock generate` it runs `python3 -I /work/dessn-setup/mocks/public-cms.py <appRoot>`, which reads the project id, dataset and API version from the repository's files, takes a sample of each document type (6, the small ones first) plus the small documents they reference (people, categories, statistics, image assets with their real `cdn.sanity.io` URLs), about 4 MB and a minute for rl-website's 2,625 documents, and replaces the generated rows in `data/sanity.gen.data.mock.ts`. Its lines are in `/work/dessn-setup/mocks/public-cms.txt` and a paragraph in `notes.md` says what it wrote and what a limit left out. Read it again with more (`--per-type 12 --max-mb 16`, or `--types post,lawAttorney`) when a page shows a short list, or when a sandbox was set up before the step existed. In rl-website (team sproutagency, 11-02) the plane was generated with invented rows, the agent downloaded the whole 33 MB dataset, replaced the loader with a table of 114 recorded query answers (54 MB) and spent 50 minutes on it; the table threw 'CMS fixture missing' for every query it had not recorded (57 on `/`). With the plane over the sample's 264 real documents, 105 of those 114 queries answer with content and none is missing.

What to do with a CMS site: let the plane answer, keep the app's own loader (a module mock of `loadQuery` that returns recorded answers is the table above), and edit the rows in the data file when a page needs a document the sample lacks (fetch it with `GET …/data/query/<dataset>?query=*[_id=="x"]` from the sandbox, which reaches the CDN, and add it to the collection of its type). A private dataset keeps the generated rows: write realistic ones in their shape, and say which are invented.

A BaseHub site reads through BaseHub's genql client, `basehub().query(selection)` and `<Pump queries={[selection]}>`, under whatever name the project gives the client (a `@repo/cms` package's `blog.getPosts()` is one). The preview has no `BASEHUB_TOKEN`, so the SDK throws "Token not found" before any request. `dessn mock generate` (engines from 2026-11-09) writes the plane: `data/basehub.gen.data.mock.ts` holds the content as one tree (`mock.data('basehub.content', …)`, row `content`) filled from every selection the code makes, fragments from other modules included; `basehub.generated.mock.ts` and `basehub-pump.generated.mock.ts` replace `basehub()` and `<Pump>` so each query is answered from the tree, and `basehub-toolbar.generated.mock.ts` draws the Toolbar as nothing (a preview is never in BaseHub draft mode). A collection's list is `items`, and `item` is the first item its filter matches (`_sys_slug: { eq }`), so a detail page opens for any slug in the list. A field the tree does not hold is filled from its name when a query asks for it. To change what a page shows, edit the tree: real copy from the repo's README, a seed script or `basehub.config.ts`, more items, the people and categories it names.

A Sitecore JSS / XM Cloud host has no generated plane yet: its contracts, rendering shapes and the `getStaticProps` the preview does not run yet are in `headless-cms.md`.

## Native and host sides (IPC)

An app whose UI talks to a native or host side without HTTP is answered through `mock.ipc` (the layer loads when a mock file names it; engine 3.0.311 or later, see `dessn --version`):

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

`dessn mock generate` writes these as `ipc-<host>.generated.mock.ts`: it finds the calls the routes reach (an RPC client's `call('threads.list')` included, when its method name rides into the bridge or channel), and answers each from the type at the call, else from the host's own code (the preload's member, main's `ipcMain.handle` handler, the Tauri command's Rust return type, what the plugin main thread or the extension posts back). A call nothing describes gets no answer, so the app's own fallback runs; `notes.md` lists it. A bridge member answered here replaces the preload's, and every other member stays the preload's.

## Feature flags

Flags are product behaviour. The real flag SDK stays in the bundle; only its network is answered, from one editable collection (`dessn.mocks/data/featureFlags.data.mock.ts`, `{ key, value }` rows, written by `dessn mock generate`). Turn a gated feature on by editing its row, not by mocking the SDK. An object value carries variables: `{ key: 'pro_clients', value: { enabled: true, clientIds: '101' } }`.

A route that says it has no route, redirects to home or a sibling page, or shows "Feature unavailable" is usually a flag that is off. Find the key where the gate reads it (the route's page, its layout, the nav: `useFlag('x')`, `isEnabled`, a generated flags module), then add or edit that row. Every page the product's navigation shows gets the value that shows it.

Dessn's stand-ins for analytics SDKs that carry flags (PostHog) read the same rows in the page, and a flag with no row answers off, as the SDK offline does. Engines before 11-13 seeded no rows for PostHog reads, so a PostHog app's Library may have none: an engine that reads them lists them in `dessn mock generate`'s output (`featureFlags.data.mock.ts`, the app's own wrappers such as `useFeatureFlagEnabledOrLoading(Flags.x)` included); where it lists none, add a row for each key the gates read. An override the app reads before its SDK (`window.__FEATURE_FLAG_OVERRIDES__` and the like) wins over the rows: one that sets every key the app knows to false turns every gated page off, whatever the rows say. On 11-13 a Library's override did that, and its leasing inbox read "This feature is not available" on every frame that opened it.

## Plans, entitlements and tenants

- A paywall, an "Upgrade" card or "trial ended" reads a plan, subscription or entitlement field on the account, workspace or org row (`plan_type: 'business'`, `entitlements: [...]`, `trialEndsAt`). Set the field the gate reads on the fixture row, not a flag.
- A tenant or workspace picker, or a page that stays empty until one is chosen: select the tenant from the route (`?tenant=acme`) when the app reads it there, or seed the selection in `mock.setup` at the key the app reads.
- Before writing fixtures for a complex page, look for the product's own fixture or demo mode (`?fixtures=true`, a `demo` flag, a mock-data package). When it renders the real pages, turn it on from the route and mock only what it doesn't cover.

## Session, storage and consent

- A gate that reads browser storage gets its state from `mock.setup` at the exact keys it reads:

  ```ts
  mock.setup(() => {
    localStorage.setItem('selected-workspace-id', 'ws-acme')
    document.cookie = 'welcome_done=1; path=/'
  }, { id: 'preview-session' })
  ```

  Branch on `location.pathname` or a query parameter when a route needs a different state.
- Data the app keeps in the browser (a JSON value under a `localStorage` key, an IndexedDB database through Dexie, idb, localForage or idb-keyval, an extension's `chrome.storage`) is seeded with `mock.localStore` (engine 3.0.311 or later, see `dessn --version`), which writes it before the app reads it:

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

  IndexedDB rows go in when the app's own open creates the database with its own schema (or into its stores when they are all empty); `entries: [[key, value]]` fills a key-value store such as localForage's `keyvaluepairs`. `extensionStorage` gives the page a `chrome.storage` (and `browser`) when it has none. `dessn mock generate` writes these seeds itself in `<mocks dir>/local-store-*.generated.mock.ts`, typed from the app's reads (`db.tasks.toArray()`, `JSON.parse(raw) as Workspace`, `chrome.storage.local.get(...)`); it writes nothing for a key whose empty default already holds the app's own rows, and says why in `notes.md`. A sync engine (RxDB, Replicache, PGlite, Yjs, TinyBase, …) keeps its own format: seed it through its own API in `mock.setup`. Don't module-mock `idb-keyval`, Dexie or similar libraries.
- Data the server writes into the page it renders (a JSON island read with `getElementById` + `JSON.parse`, a `window.__INITIAL_STATE__`-style global, a `<meta name="csrf-token">`, `data-*` on `<body>`) is declared with `mock.document.*` (mock-api.md, "Page data the server writes"). `dessn mock generate` writes it itself in `<mocks dir>/page-data.generated.mock.ts`: the reads it found, each value shaped from the app's types, the fields and tests its code reads and the server template that writes it (`git grep` for the island's id in Twig, ERB, Blade, Jinja and PHP templates), a `pageData` collection the data panel edits, and a `page-data` switch: `signed_in` (default), `signed_out` (the identity fields null, as the server writes them for a visitor), one option per value the code compares (`user_type_creator`), `with_impersonator` and the like, and `absent` (no page data: the dev server's shape). Reads it cannot shape (no type, no field read, no template) and markers only some pages carry are left out with a line in the file's header.
- A Next app's `middleware.ts` (`proxy.ts` from Next 16) runs before each preview navigation. When it redirects or rewrites, the console says so with what it read (`[dessn:next-middleware] proxy.ts redirected /dashboard → /login (it read cookie "session": unset)`). Its request carries the page's cookies and the session row's `cookies` and `headers` (`dessn.mocks/data/session.data.mock.ts`): set the cookie or header it reads there, not a mock of the middleware.
- Cookie consent banners: set the consent key the banner reads (a cookie or localStorage entry) in `mock.setup`. Don't mock the consent platform's backend (one setup wrote a 1,025-line CMP mock for this).
- An auth provider the engine fakes (Clerk and others) keeps its placeholder key; never invent a real-looking one. Shape the signed-in user and organisation through mocks.

## Lists that honour their controls

When a page has search, filters, sorting or paging, the handler reads those query parameters and applies them to the collection, so the controls work in the preview:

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

Match the parameter names and response envelope to what the caller actually sends and reads.

## Realistic rows

- Reuse the repository's own fixtures when they exist (`mocks/`, `fixtures/`, test factories, a `mock-data` package). Copy rows into the data file as literals so they stay editable.
- Use one identity per entity everywhere (the fixture ids in the frames' routes), coherent across collections, with dates in a sensible order.
- Enough rows for the page to look used: 5 to 25 for a main list, 2 or 3 for secondary ones. Real-sounding names and companies, never field names or lorem ipsum.
- Images: URLs the app already uses or its own assets.

## Maps

With no map token, use a keyless style and mock the provider's session and telemetry endpoints.
