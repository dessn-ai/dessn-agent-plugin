---
name: dessn-mocks
description: Render and exercise the application's real routes and components with Dessn's mocking layer, and supply the data, auth, network, feature flags, consent and stored state they need through dessn.mocks. Use when a page is blank, empty, stuck loading or behind a sign-in, consent or no-access wall; when mocking a whole app or many unmocked requests at once (one-run scaffolding); when changing the records a page shows; when showing existing UI in a new frame or page, isolating or extracting UI embedded in a larger component, or composing existing features into a new page; when a real component must show a given state (a running turn, a list with items, an option on) or when exploring loading, error, empty or interactive states, or making send, create, edit and delete write the mock data; and for any change to preview records, fixtures, dessn.mocks/** or *.mock.ts files. Covers mounting and sharing real features without recreating the UI. Not for canvas layout, renames or questions, or build and compile failures.
---

# Render real application UI

Dessn runs the app's own code, its features the design's material; the mocking layer supplies their data, auth, network, state and nonvisual dependencies. A new page can compose existing features; UI embedded in a large page moves into a shared component its owner uses too (state, validation, handlers and all): one implementation.

## Where the sample data lives, and what a change reaches

A frame's sample data is files under `dessn.mocks/` at the app's root (`dessn.mocks/data/*.data.mock.ts`, `switches.mock.ts`, `personas.mock.ts`, `world/`, a `README.md`), plus stand-ins for imported modules under `.dessn/shims/`: preview scaffolding, marked `reference: true` when a frame's change is taken home, never shipped. `frame.files` reads, greps and edits it; `frame.nue.data()` lists the mock tables, `frame.nue.dataRows(name)` their rows, `frame.nue.dataWrite(name, edits)` changes them, `frame.nue.errors()` says whether it built.

- **A frame's own copy:** each frame runs on its own sandbox, copied from the Library's files when it was made. A write reaches it and the frames sharing its sandbox (frames made from one with a state share their source's; the write's `sharing` names them) at its next build, for everyone; other frames and the Library keep theirs. A frame that isn't yours: write a copy (`canvas.createFrame({ frame, copy: true })`).
- **Data one frame shows and no other on its sandbox:** a mock switch option (`mock.switch(name, { asItWas: () => {}, <option>: (collections) => … })`, the first leaving the data as it is), picked in that frame's route: `?dessn_switch=<name>:<option>` (`canvas.setRoute({ frameId, route })`).
- **The Library's mocks:** every frame made from it, once a Library version holding the change is saved and current; existing frames take it at their next wake (one commit, "Dessn (Library carry)"), keeping files they changed. Only the Library's setup and saves write them; a design page's write is refused (`LIBRARY_PAGE`).
- **Who the frame is signed in as:** the `viewer` switch in `dessn.mocks/personas.mock.ts`, defaulting to its first option, the app's administrator; `?dessn_switch=viewer:<id>` picks another (a frame each: `canvas.explodeStates({ frameId, states: [{ state: '<route>?dessn_switch=viewer:<id>', title }] })`). Generated mocks answer access checks with the value opening the screen (header `gate choices — picked the values that open the screen`): until a mock reads the persona from the session row at call time, every persona may see the admin's screen.

## The mock API on one page

`setup.requests({ route })` (a Library thread) gives each request a page makes, its mock or none, the body as the generator types it, and the `file:line` reading each member (shell: `dessn mock reads <file:line>`; `dessn mock show type <file:line>` lists a site's type candidates). `pictured` is what your last `sandbox.checkPages` saw (clean, or its first fact, at which build); per request, `mock` says whether `answeredBy` is generated (`@dessn-generated` stamp) or authored, and if last written before your clean check started: then it is what the page rendered with, so change it from what it returns now; a rewrite changes a page that worked. With the picture's ledger stored, `served` gives that load's answers (file, count, body digest, whether read, members the data rules filled), `servedElsewhere` its others. After an edit `sandbox.checkPages` says `unchanged` or what it `was`.

All of this is `import { defineMock, mock } from '@dessn/mocking'` in a `*.mock.ts` under the mocks folder (`dessn.mocks/` unless `dessn.config` `mocks.dir` says otherwise); behaviors count only when reachable from the file's `export default defineMock({ behaviors: [...] })`.

- HTTP: `mock.get | post | put | patch | delete | any(url, handler, options?)` or `mock.http(method, url, handler)`. `url`: a path, `:param` segments, `*` wildcards (`*/api/users` for any origin), `prefix:/api/`, or a RegExp; `options`: `{ id?, status?, headers?, delay?, priority? }`. The handler gets only `{ url, params, options }` (below), returning a value (JSON, 200) or a `Response`; `throw mock.networkError(message?)` fails it as a dropped connection.
- Data: `export const rows = mock.data(name, seedRows, { idField?, typeName?, label? })` in `dessn.mocks/data/*.data.mock.ts`: a collection with the methods below plus `find(fn)`, `update(id, fn)`, `clear()`, `reset()`. Rows read from it are copies.
- GraphQL: `mock.graphql.query | mutation(operationName, (variables, { collections, operationName, document }) => data, options?)` returns the operation's `data` (the engine wraps it). tRPC: `mock.trpc.query | mutation(procedure, handler)`. Convex: `mock.convex.query | mutation | action('module:fn', (args, { collections }) => result)`.
- Sockets and streams: `mock.ws(url, handler, { connectDelay? })`; `mock.sse(url, events)`, `mock.eventStream(events)`, `mock.textStream(chunks)` (authoring-contract.md "Streams"); desktop bridges: `mock.ipc.invoke | command | bridge | message | push | storage | route | port | send`.
- State before the app starts: `mock.setup((ctx) => { localStorage.setItem(…); ctx.globals.window({ … }) }, { id })`, once per load, may return a teardown. App states a frame picks: `mock.switch(name, options)` (dessn-screens).
- A compile-time module swap: `mock.module('<specifier>', exports)` in a non-JSX `*.mock.ts` of its own; the exports object (or a factory returning one) is the module, `default` included (`references/authoring-contract.md`, "Module redirects").

Exact signatures: this skill's `types/` (`types/@dessn/mocking/index.d.ts` is `'@dessn/mocking'`, `types/dessn/index.d.ts` is `'dessn'`, every `DessnConfig` key; on engines from 2026-12-04 also `/opt/nue-public/types/`). `references/mock-api.md` answers by topic what the engine's own files would (collections, which rule answers a request, GraphQL and Apollo, streams, sessions); those are not the contract, and customers' VMs seal them.

## Actions write the data

A designer clicks the preview as if it were the product, so its main actions work on the mock collections:

- send or post appends the row; a chat or assistant UI also gets a plausible mock reply appended, streamed in the app's own format when it streams;
- create inserts, edit updates, delete removes, toggles (star, archive, done, read) persist on the row;
- the list's query reads the same collection, so the UI updates: HTTP apps refetch through their cache, Convex and Zero re-push on a change, a `mock.ws` handler sends it.

A collection (`mock.data(name, rows)` in a data file, `collections.<name>` in Convex, GraphQL and tRPC handlers) has `all()`, `get(id)`, `where(fields)`, `insert(row)`, `update(id, patch)`, `upsert(id, create, patch?)`, `remove(id)`. `insert` assigns no id, so set one; ids compare with `===`, and route params are strings. Arguments, answers and what re-renders: `references/mock-api.md`, "Collections". An HTTP handler gets `{ url, params, options }` and nothing else (no `body` or `request`): the body is `options.body` (a string for JSON), headers `new Headers(options?.headers)`, the query `new URL(url, location.origin)`; a handler with a status, and a GraphQL operation's handler (variables in, the operation's `data` out, wrapped by the engine), are in `references/authoring-contract.md`. Return what the caller reads (read its code).

```ts
import { defineMock, mock } from '@dessn/mocking'
import { messages, tasks } from './data/app.data.mock'

export default defineMock({ behaviors: [
  mock.get('/api/threads/:id/messages', ({ params }) => messages.where({ threadId: params.id })),
  mock.post('/api/threads/:id/messages', ({ params, options }) => {
    const { text } = JSON.parse(String(options?.body ?? '{}'))
    const at = new Date().toISOString()
    messages.insert({ id: `msg-${Date.now()}`, threadId: params.id, role: 'user', text, createdAt: at })
    return messages.insert({ id: `msg-${Date.now()}-r`, threadId: params.id, role: 'assistant',
      text: `Here is a first draft of "${text}": ...`, createdAt: at })
  }),
  mock.patch('/api/tasks/:id', ({ params, options }) => tasks.update(params.id, JSON.parse(String(options?.body)))),
  mock.delete('/api/tasks/:id', ({ params }) => ({ ok: tasks.remove(params.id) })),
  // Convex: the write re-pushes every live query that read `messages`.
  mock.convex.mutation('messages:send', (args, { collections }) =>
    collections.messages.insert({ _id: `msg_${Date.now()}`, _creationTime: Date.now(), ...args })._id),
] })
```

A streaming reply returns `new Response(stream)` with the app's content type (`text/event-stream`, the AI SDK's stream) and the chunk format its parser reads, and inserts the finished reply so the reopened thread shows it. No fixtures that ignore writes (a `{ ok: true }` leaving rows unchanged), no hand-edited UI (a patched component, a hard-coded message). Full shapes: `references/authoring-contract.md` (HTTP, Convex, WebSocket), `references/scaffolding.md` (GraphQL, tRPC), `references/chat-replies.md` (an AI SDK `useChat` chat).

A mock that signs or decrypts something makes the pair it needs when it runs
(`crypto.subtle.generateKey`) and keeps none written in its files.

Media stays light: `/__dessn/media/silence.wav?seconds=<length>` is a silent WAV of any length (engine-served, published pages too) giving a player its real duration; a video is a looped clip of a few seconds. Pictures and fonts go in the app's public folder by URL, not as `data:` URLs (an edited product file is saved as a patch of its whole size). A write leaving a file of 5 MB or more says so in its `note`.

## Choose the work the task needs

- **Mount, extract or compose a real feature, or show it in a state:** `references/rendering-components.md` (states the app renders, owners, props, providers).
- **A situation the person will flip** (a role, "a mix of connected and disconnected", "a few more", empty or many): where dessn-controls is listed, a Controls scenario it builds over a mock switch. A seed edit is one answer for every frame on the sandbox; a switch is a route nobody sees until declared as a control.
- **Every state of a screen or part:** `f.nue.states({ file? })` on a design frame (with a component's file, `related` is its screen's other cases), `setup.states` on a Library screen: the cases the code branches on (roles, plans, empty, error, loading, statuses, banners, dialogs), where each branches and what reaches it. `total` is the code's count; the unreached are the picks to write, in one switch.
- **A missing dependency or changed behavior:** `references/authoring-contract.md` first (HTTP, Convex, sockets, sessions, module redirects, Electron and Tauri, `dessn mock check`).
- **A whole app or many unmocked boundaries** (a first setup, a dozen naked requests): `references/scaffolding.md` before writing any file (a first setup's `setup.createSandbox` starts the generator: "What setup already did"): the generator, GraphQL and tRPC helpers, Prisma models (`prisma.<model>` reads `mock.data('<Model>')`), flags, storage and consent seeds, list filters. One generator run, never one file per endpoint.
- **A headless-CMS site** (Sitecore JSS / XM Cloud, Contentful, Sanity, Storyblok: a catch-all route, a component factory, pages in the CMS): content is a mock written from what the code reads; `references/headless-cms.md` (JSS contracts, field shapes, partial designs, running a Pages Router page's `getStaticProps`, which the preview doesn't).

These combine; leave working fixtures alone. Read the source you reuse (truncated results' omitted sections too) before writing UI, and existing behaviors before assuming a dependency is supplied: unmatched requests may reach the network.

## Find data fast

Start from the mock data API (the live registry), not glob, grep or READMEs; writes hot-apply, keeping rows literal. Shapes, limits, sizes: `references/data-api.md`.

1. `data()`: each collection's `file`, row count, `typeName`, `consumedBy` (behavior ids like `briefs:list`: the page's requests).
2. `dataRows({ name })`: rows as `json` with `index` and `editable`; read the real fields, ids, nulls and enums before inventing any.
3. `mocks({ route })`, for a blank, empty or stuck page: each request boundary, `mocked` or not, its `behaviorId`, each behavior's collections (`behaviors[].data`).
4. `dataWrite({ name, edits })`: `replaceField`, `replace`, `remove` by `index` or `id`; `append`; `replaceText` (by `index`), `appendText`. `dataWriteBatch({ writes })`: across files, all or nothing, one reload. A seed write replaces the rows the page wrote there.
5. Edit a behavior file only when its logic is wrong (below).

### Worked example (canvas program)

```js
const f = await canvas.frame(frameId)
// 1. the collection behind the briefs list
const { collections } = await f.nue.data()
const briefs = collections.find(c => c.kind === 'collection' && c.consumedBy.includes('briefs:list'))
// 2. its rows: learn the real shape and enum values
const { rows } = await f.nue.dataRows(briefs.name)
const sample = rows[0].json
// 3. append a coherent row by copying the shape
const result = await f.nue.dataWrite(briefs.name, [
  { kind: 'append', json: { ...sample, marketingBriefId: 'brief-q4-launch', name: 'Q4 launch', status: 'DRAFT' } },
])
return { file: briefs.file, statuses: [...new Set(rows.map(r => r.json.status))], ok: result.ok, error: result.error }
```

`f.nue` also has `dataWriteBatch`, `errors` and `mocks` (`f.nue.mocks({ route: f.route })`; no route, the whole app). Library programs (Sol) call `sandbox.data({})`, `sandbox.dataRows({ name })` and the rest, on the working sandbox unless they name a `sandboxId`. One program per round: every mock file and data change, then the pages reading them.

### When the API is the wrong tool

- A wrong handler (matcher, lookup, pagination, a mutation not writing the collection its query reads): edit the `*.mock.ts`, kept thin (match, look up, serve).
- A wrong envelope (`{ data, isLoading }` at the wire, an array where the caller reads `{ items }`): fix the seed rows; unwrapping in the handler leaves every other consumer wrong.
- `mocked: false`, a module redirect (`mock.module`), a session/auth seam (`mock.setup`), a Convex override or a WebSocket transport: file work, `references/authoring-contract.md`.

## Verify

Confirm the feature runs its actual implementation (an extraction: the new view and its owner) and exercise the affected interactions (validation, submit, reopen, success, failure, retry). A frame keeps its writes across the app's own reloads and redirects (an OAuth hop), `page.reload` and `page.goto`, like a browser tab; a new tab or frame and `page.reload({ seed: true })` start from the seed. Data that must survive goes in `mock.data`; `mock.setup` writes only missing storage keys.

`ok: true` means admitted and hot-applied, not a changed page (a failed write and its retry: `references/data-api.md`). Open the frame (`const page = await f.preview.open({ route: f.route })`) and `page.screenshot({})`, which waits for your latest code. After clicks or a write, `page.reload({ seed: true })` checks the starting state returns; a state frame reloads into its state. Don't reload a page whose open answered `fresh: true`. Read `f.nue.errors({ route: f.route })`'s `runtime.errors` where `runtime.stale === false`.

The engine indexes the app's data rules (`dessn.mocks/data/app-contracts.json`, loaded by the generated `app-contracts.mock.ts`) from its validators (zod, valibot, yup, io-ts), OpenAPI spec, fetcher types and models: a required member a mock left out is filled (a list as `[]`), a value the validator refuses is changed the least it accepts, an unanswered request gets its contract's answer. Fills: `window.__DESSN_MOCKS__.fills`, the `x-dessn-filled` header; `dessn mock contracts show '<METHOD url>'` prints the rule and source line. An answer off-contract on purpose (a broken state) takes `{ contracts: false }` (`mock.get(url, value, { contracts: false })`, `mock.data(name, rows, { contracts: false })`), served as written; an error status is never completed.

Nothing else checks served shapes: after editing, check all files involved in one `f.bash` run (each costs seconds of start-up), `dessn mock check --file a.mock.ts --file b.mock.ts`; no file checks mocks changed since the last save and their readers (last line `scope:`), `--all` every mock; a run out of time names the files it skipped. Fix `ERROR` and `WARN` lines; `PARTIAL` with 0 errors (exit 1, `not checked` says why) needs no fix. Besides authoring-contract.md's "The check loop" findings it flags an untyped placeholder covering a typed mock's request (`placeholder-covered`) and an envelope missing a member the app's helper tests (`$.success`). For an error card, `dessn diagnose --page <route>` names each call, its mock, why the app rejected the body, and the page error.

One answer feeds many screens. `dessn mock changes --since <commit>` in the app's folder (last save: `git rev-parse refs/dessn/saved`; `dessn mock check --since <commit>` prints it) names each request whose answer lost a member, was renamed, emptied, cut, made null or moved to another mock, with the lines reading it (`setup.save`: `touched.answers`). Look at screens you didn't mean to change: a new `GET */stores` answering 3 of 13 stores, reading Settings' `internal=1` as external, left Settings with 1.

## Every user type sees what they would see

Each kind of user sees in the Library exactly what they would in the app (an Editor the Editor's menus, a Viewer only what a Viewer opens, a visitor the public pages); a page isn't done until it holds for all.

- One viewer persona per user type the code tells apart (roles, signed-out, staff, plan tiers): `dessn profile personas` lists them; add missing ones with a label and a line on what that user sees.
- Permission, capability, access and flag answers come from the app's own rules for the persona's role, read from the session row at call time; mock who the user is, role and memberships. Yes-to-everyone shows everyone the owner's view.
- Open a role-gated page as each persona (`data.look({ route, persona })`) against what the code allows. `dessn mock roles` (where present) names role-sensitive mocks answering every persona alike (`roles` in setup.save and setup.pull).

## Sign-in, sign-up and onboarding

The app's sign-in flows end signed in on the mocks, walkable in Play. The generated mocks:

- A GraphQL field typed challenge-or-session (`nextStep: AuthChallenge | AuthSession`) answers the challenge where a mutation starts sign-in or sign-up, and the session with tokens where one answers it (`answer`, `verify`, `confirm`, `complete`, `submit`…); another `AuthChallenge` for an SMS code leaves no token ("Access token is missing").
- A code, link or login form posted to the app's API (`/auth/otp/verify`, `/login`, `/mfa/verify`, `/magic-link/callback`) signs the session row in; so do Supabase's `verifyOtp` and `mfa.challenge`/`mfa.verify`, Clerk's `attemptFirstFactor`, `attemptSecondFactor` and sign-up verifications with `setActive`, and Firebase's phone confirm and e-mail link.
- An iOS Library's GraphQL mocks have a `newcomer` scenario: signed up, account and flags in onboarding state, steps (sign-up challenges, a checklist) to do, no history; each answered step is done, and with none blocking left it is a returning user. Tokens: `…dessn-newcomer`, each persona's `…dessn-<persona>` (the first's plain `dessn`).
- So does your own sign-in mock: the step answering a challenge answers a session (tokens, a user), never the challenge again.
- The engine stands in for hosted sign-in: a start to WorkOS AuthKit, Auth0 Universal Login or Cognito's hosted UI (or a backend start naming one, `/api/LoginWorkos`) draws its sign-in or sign-up page in the frame; submitting signs the persona in via a code the engine's token endpoint exchanges. Cognito's and Auth0's APIs (Amplify SRP, passwordless) answer as the persona. A Google, Mapbox or tile-server map keyed to the customer's domain is drawn with the app's markers, shapes and clicks (pages marked `auth:` or `map:` are handled); `globalThis.__DESSN_REAL_EMBEDS__ = ['google-maps']` keeps Google's map where the key works.

The engine walks a web app's sign-up, log-in, onboarding and checkout (`setup.screens` `mainFlows`, `by: 'engine'`); a dead-end names the step, request, status and mock, and after a fix the incomplete flows are re-walked into `setup.screens`; `dessn flows walk --only <name>` walks one now; `skills.module('dessn-screens').walkFlow` walks any flow and names the stopping step's request and answer.

## Rules that keep mocks coherent

- Fix the data layer, not the behavior: every consumer (data panel, cockpit editors) reads the same rows. Serve what the caller's `client<T>()` reads, a hook return's data member: `isLoading`, `refetch` or `mutate` in a body crash the destructure.
- Mock nonvisual seams; components, providers, layouts and routers stay real. An unexpected login or empty state is a fixture gap, not a reason to swap the page.
- Rows stay plain object literals, so `editable`; rows built by helpers or spreads can come back `editable: false`.
- Codes, types and statuses the app looks rows up by come from its code (`fetchAgent(AgentCode.WRITER_V2)` needs a row coded `WRITER_V2`); a `string` type won't check them.
- Ids cohere across collections: a brief appended with `canvasId: null` and `deliverableCanvasId: null` lists but its deliverables tab is empty (they resolve through `canvases.canvasItems` and `works`); add brief, canvas and works in one `dataWriteBatch`, or give it `deliverablesCount: 0`.
- Dates are relative to now, in sensible order (`nextVisitAt: new Date(Date.now() + 7 * 86_400_000).toISOString()` in the row): pages branch on distance (a visit within 3 days redirects, a trial "ends soon"), so a fixed date drifts and the page changes under its picture. Expiries too: a timer over about 24.8 days runs at once, so an expiry years away signs the app out or reloads it on mount (authoring-contract.md, "Session, auth and state fixtures").
- Two or three realistic rows beat an empty list; `Id<'table'>` ids are plain strings.
- Your mock outranks every generated one matching the same request (HTTP, XHR, WebSocket, GraphQL, tRPC, Convex, an IPC command), whatever priority, URL specificity or file order. For a wrong generated answer, answer it in your file or delete that one generated file; deleting the set loses answers yours never gave.

## Gotchas

- `data()`, `dataRows` and `mocks({ route })` (130-160 KB a route; the whole app without one) overflow the ~10k-token program result: narrow with `data({ query })` (reports `matchedOn`) or filter in-program, and return a handful.
- `f.files.glob('**/*')` hits the capture limit; `data()`'s `file` names it.
- No idField, no row `id`: write by `index` from the latest `dataRows`, re-reading between rounds (`remove`, `append` shift indices). `kind: "fixture"` entries aren't editable.
- No delays in mocks, no invented readiness attributes: the engine waits for network and DOM itself.

## References

Also: `references/chat-replies.md` (a chat screen: its stream, replies as rows, a conversation as a frame); `references/mock-switches.md` (`mock.switch`, `mock.onSwitch`, Loading and Error, generated app states); `references/unmocked-requests.md` (the 599 `DESSN_MOCK_UNMATCHED`, fail-closed sockets, `network.allow`); `references/static-html.md` (adapter `static-html`: no module redirects, `.dessn/public/`; URLs: dessn-engine's `references/static-html.md`); `references/ios-sdk-mocks.md` (iOS: Swift SDK mocks, the container, device state, a VPN extension, `/opt/dessn-ios/FRAMEWORKS.md`).
