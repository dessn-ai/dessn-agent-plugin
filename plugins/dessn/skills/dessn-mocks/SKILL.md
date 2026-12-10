---
name: dessn-mocks
description: Render and exercise the application's real routes and components with Dessn's mocking layer, and supply the data, auth, network, feature flags, consent and stored state they need through dessn.mocks. Use when a page is blank, empty, stuck loading or behind a sign-in, consent or no-access wall; when mocking a whole app or many unmocked requests at once (one-run scaffolding); when changing the records a page shows; when showing existing UI in a new frame or page, isolating or extracting UI embedded in a larger component, or composing existing features into a new page; when a real component must show a given state (a running turn, a list with items, an option on) or when exploring loading, error, empty or interactive states, or making send, create, edit and delete write the mock data; and for any change to preview records, fixtures, dessn.mocks/** or *.mock.ts files. Covers mounting and sharing real features without recreating the UI. Not for canvas layout, renames or questions, or build and compile failures.
---

# Render real application UI

Dessn runs the application's own code. Use its routes, feature components, layouts, interactions and primitives as the material for the requested design. The mocking layer supplies their data, auth, network, state and nonvisual runtime dependencies. An existing feature needing setup is a normal part of this work.

A new page can compose existing features. UI embedded in a large page can be extracted and reused: move its implementation into a shared component and update the original owner to use it too. Preserve the state, validation, handlers and dependencies in that shared path. Both places should run one implementation.

## Where the sample data lives, and what a change reaches

A frame shows the app with sample data instead of the team's real backend. That data is files in the app's own code, under `dessn.mocks/` at the app's root: TypeScript mock modules and their data (`dessn.mocks/data/*.data.mock.ts`, `switches.mock.ts`, `personas.mock.ts`, `world/`, a `README.md`), and stand-ins for modules the app imports under `.dessn/shims/`. It is Dessn's preview scaffolding, not the product's code: a frame's change taken home marks it `reference: true`, and it doesn't ship. `frame.files` reads, greps and edits it like any file; `frame.nue.data()` lists the mock tables, `frame.nue.dataRows(name)` their rows, `frame.nue.dataWrite(name, edits)` changes them, and `frame.nue.errors()` says whether the change built.

- **A frame's own copy:** each frame of the app runs on its own sandbox, made from the Library's files of the moment it was made, `dessn.mocks/` included. A write there reaches that frame and the frames sharing its sandbox (frames made from one with a state share their source's; the write's `sharing` names them), at its next build, for everyone who looks. Other frames and the Library keep theirs. A frame that isn't yours to change: write a copy (`canvas.createFrame({ frame, copy: true })`).
- **Data one frame shows and no other on its sandbox:** an option of a mock switch (`mock.switch(name, { asItWas: () => {}, <option>: (collections) => … })`, its first option leaving the data as it is), picked in that frame's route: `?dessn_switch=<name>:<option>` (`canvas.setRoute({ frameId, route })`).
- **The Library's mocks:** every frame made from the Library, for the whole team, once a Library version holding the change is saved and current. A later version's files are carried into each existing frame at its next wake (one commit, "Dessn (Library carry)"); a file a frame changed itself is kept. The Library's files are written by the Library's setup and its saves, never by a program on a design page (a write there is refused, `LIBRARY_PAGE`).
- **Who the frame is signed in as** is the `viewer` switch in `dessn.mocks/personas.mock.ts`: its first option, the app's administrator, is the default, and `?dessn_switch=viewer:<id>` in a frame's route picks another (a frame per persona: `canvas.explodeStates({ frameId, states: [{ state: '<route>?dessn_switch=viewer:<id>', title }] })`). Generated mocks answer an access check with the value that opens the screen (a header line `gate choices — picked the values that open the screen` names each), so until a mock reads the persona from the session row at call time, every persona can show the admin's screen (below, "Every user type sees what they would see").
- A value shaped like a private value (a private key, a token) written into a mock trips the project's key scan; a mock that needs a key makes one when it runs (`crypto.subtle.generateKey`).

## The mock API on one page

What a page asks for and what its code reads: `setup.requests({ route })` (a
Library thread) answers it from the engine in one call: each request, the mock
that answers it or none, the body a mock sends back as the generator types it,
and the `file:line` where the page reads each member. `dessn mock reads
<file:line>` in the shell prints the same for call sites you name, and
`dessn mock show type <file:line>` every type candidate of one site.

It also says how the page stood when you last checked it. `pictured` is what
your last `sandbox.checkPages` saw of it (clean, or its first fact, at which
build). On each request, `mock` says whether the file in `answeredBy` is
generated (it carries the generator's `@dessn-generated` stamp) or authored,
when it was last written, and whether that was before or after your check that
saw the page clean started. A file last written well before a clean check is
what that page rendered with, so a change to it starts from what it returns
now, and rewriting it changes a page that worked.
When the capturer stored the ledger of the page's picture, `served` says what
answered each request in that load: the file, how often, the body's digest
(equal digests are the same bytes), whether the page read it, and the members
the data rules filled in. `servedElsewhere` lists that load's other answers.
After an edit, `sandbox.checkPages` says whether the next picture is the same
(`unchanged`) or what it became (`was`).

Everything below comes from `import { defineMock, mock } from '@dessn/mocking'`
in a `*.mock.ts` file under the mocks folder (`dessn.mocks/` unless
`dessn.config` `mocks.dir` says otherwise); behaviors count only when reachable
from the file's `export default defineMock({ behaviors: [...] })`.

- HTTP: `mock.get | post | put | patch | delete | any(url, handler, options?)`,
  or `mock.http(method, url, handler)`. `url`: a path, `:param` segments, `*`
  wildcards (`*/api/users` for any origin), `prefix:/api/`, or a RegExp.
  `options`: `{ id?, status?, headers?, delay?, priority? }`.
- An HTTP handler gets `{ url, params, options }` and nothing else: `url` the
  string the app fetched, `params` its `:segments`, `options` the app's own
  fetch init (`options?.body` is the body, a string for JSON;
  `new Headers(options?.headers)`; the query is in `new URL(url,
  location.origin)`). Return a value (sent as JSON, 200) or a `Response`
  (status, headers, a stream). `throw mock.networkError(message?)` fails it
  as a dropped connection.
- Data: `export const rows = mock.data(name, seedRows, { idField?, typeName?,
  label? })` in `dessn.mocks/data/*.data.mock.ts` returns a collection:
  `all()`, `get(id)`, `find(fn)`, `where(fields)`, `insert(row)` (sets no id:
  give one), `update(id, patch | fn)`, `upsert(id, create, patch?)`,
  `remove(id)`, `clear()`, `reset()`. Rows read from it are copies.
- GraphQL: `mock.graphql.query | mutation(operationName, (variables, {
  collections, operationName, document }) => data, options?)`: return the
  operation's `data` (the engine wraps it). tRPC: `mock.trpc.query |
  mutation(procedure, handler)`. Convex: `mock.convex.query | mutation |
  action('module:fn', (args, { collections }) => result)`.
- Sockets and streams: `mock.ws(url, handler, { connectDelay? })`; `mock.sse(url, events)`, `mock.eventStream(events)`,
  `mock.textStream(chunks)` (authoring-contract.md "Streams"); desktop bridges: `mock.ipc.invoke |
  command | bridge | message | push | storage | route | port | send`.
- State before the app starts: `mock.setup((ctx) => { localStorage.setItem(…);
  ctx.globals.window({ … }) }, { id })` runs once per load; its return is a
  teardown. App states a frame picks: `mock.switch(name, options)`
  (dessn-screens).
- A module swapped at compile time: `mock.module('<specifier>', exports)` in
  a non-JSX `*.mock.ts` of its own; the exports object (or a factory returning
  one) is the module the app imports, `default` included
  (`references/authoring-contract.md`, "Module redirects").

The shapes in full, with examples: `references/authoring-contract.md` (HTTP,
sessions, Electron and Tauri bridges, GraphQL, Convex, sockets, modules) and
`references/data-api.md` (the `sandbox.data*` tools).

Exact signatures are this skill's `types/`: `types/@dessn/mocking/index.d.ts` is `'@dessn/mocking'`, each file beside it a module or subpath (`sse.d.ts` is `'@dessn/mocking/sse'`), `types/dessn/index.d.ts` is `'dessn'` (every `DessnConfig` key); engines from 2026-12-04 also have them at
`/opt/nue-public/types/`. `references/mock-api.md` answers by topic what the engine's own files would (collections, which rule answers a request, GraphQL and
Apollo, streams, sessions): those files under `/opt` are not the contract and customers' VMs seal them.

## Actions write the data

A designer clicks around the preview as if it were the product. The app's
main actions must work against the mock data, through the mocking layer's
collections:

- send or post appends the row; a chat or assistant UI also gets a
  plausible mock reply appended, streamed in the app's own format when the
  app streams;
- create inserts, edit updates, delete removes, and toggles (star, archive,
  done, read) persist on the row;
- the query behind the list or thread reads the same collection, so the UI
  updates: HTTP apps refetch through their own cache, Convex and Zero re-push
  when a collection changes, and a `mock.ws` handler sends what changed.

A collection (`mock.data(name, rows)` in a data file, `collections.<name>`
inside Convex, GraphQL and tRPC handlers) has `all()`, `get(id)`,
`where(fields)`, `insert(row)`, `update(id, patch)`,
`upsert(id, create, patch?)` and `remove(id)`. `insert` assigns no id, so set
one; ids compare with `===`, and route params are strings. Each call's
arguments, answer and what it re-renders: `references/mock-api.md`,
"Collections". An HTTP handler receives `{ url, params, options }` and has
nothing else to read (no `body` or `request`): the request body is `options.body` (a string for
JSON), the headers `new Headers(options?.headers)`, the query `new URL(url,
location.origin)`; a handler with a status, and a GraphQL operation's handler (variables in, the operation's `data` out, wrapped by the engine), are in `references/authoring-contract.md`.
Return what the caller reads (read its code).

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

A streaming reply returns `new Response(stream)` with the app's content
type (`text/event-stream`, the AI SDK's stream) and the chunk format its
parser reads, and inserts the finished reply into the collection so the
reopened thread shows it. Avoid static fixtures that ignore writes (a
`{ ok: true }` that leaves the rows unchanged) and hand-edited UI state (a
patched component, a hard-coded extra message). Full shapes:
`references/authoring-contract.md` (HTTP, Convex, WebSocket),
`references/scaffolding.md` (GraphQL, tRPC) and `references/chat-replies.md`
(a chat on the AI SDK's `useChat`: the streamed reply, tool parts, a seeded
conversation, and states from data and the URL rather than scripted clicks).

A mock that signs or decrypts something makes the pair it needs when it runs
(`crypto.subtle.generateKey`) and keeps none written in its files.

Mock media stays light: `/__dessn/media/silence.wav?seconds=<length>` is a
silent WAV of any length served by the engine (and on published pages), so a
player shows the recording's real duration while nothing is stored; a video is
a clip of a few seconds, looped. A page's pictures or fonts go in the app's
public folder, referenced by URL, not inlined as `data:` URLs: an edit to a
product file is saved as a patch of its whole size (12-04: 430 MB of mock WAVs
in one Library, a 72.5 MB index.html patch in another). A write that leaves a
file of 5 MB or more says so in its `note`.

## Choose the work the task needs

- **Mount, isolate, extract or compose a real feature, or show one in a state:**
  read `references/rendering-components.md`: a state the app already renders
  (its fixture world, stories, dev parameters), owners, props, providers.
- **Change records or fixtures an existing page consumes:** use the data
  workflow below. Full call shapes are in `references/data-api.md`.
- **A situation the person will want to flip** (a role, "a mix of connected
  and disconnected", "a few more", empty or many): where the dessn-controls
  skill is listed, that is a scenario on the frame's Controls, built by that
  skill over a mock switch. An edit to the seed is one fixed answer for every
  frame on the sandbox; a switch alone is a route nobody sees until it is
  declared as a control.
- **Every state of a screen or of one part of it:** the cases its code branches
  on (roles, plans, empty, error, loading, a status and its values, the banners
  and dialogs it renders), each with where it branches and what already reaches
  it, are one call: `f.nue.states({ file? })` on a design frame (with a
  component's file, `related` is the rest of its screen's cases),
  `setup.states` on a Library screen. Its `total` is the code's own count; the
  ones nothing reaches yet are the mock picks to write, in one switch.
- **Supply a missing dependency or change its behavior:** read
  `references/authoring-contract.md` before creating or rewriting behavior
  files. It covers HTTP, Convex, WebSocket, session state and module redirects.
- **Mock a whole app or many unmocked boundaries at once** (a first setup,
  a page with a dozen naked requests): read `references/scaffolding.md`
  before writing any file (a first setup's `setup.createSandbox` starts
  the generator: see "What setup already did" there). It covers the
  one-run generator, GraphQL and tRPC helpers, Prisma models (`prisma.<model>`
  reads `mock.data('<Model>')`), storage and consent seeds, and list filters.
- **A headless-CMS site** (Sitecore JSS / XM Cloud, Contentful, Sanity,
  Storyblok: a catch-all route and a component factory, the pages in the
  CMS): the content is a mock to write from what the code reads.
  `references/headless-cms.md` has the JSS contracts (Layout Service,
  dictionary, Edge GraphQL), the rendering shape, partial designs, and how to
  run a Pages Router page's `getStaticProps`, which the preview does not run
  by itself.

These paths can combine. Follow the real feature's dependencies; there is
no requirement to edit data when the existing fixtures already work.
Identify the implementation you will reuse before writing UI and read its
relevant source, including omitted sections of truncated results.

The preview uses the app's authored mock layer:
`dessn.mocks/*.mock.ts` behavior files match requests (HTTP, Convex,
WebSocket, module redirects) and serve rows; `dessn.mocks/data/*.data.mock.ts`
files hold the editable seed rows those behaviors read and write. Inspect
existing behaviors before assuming a dependency is supplied. Unmatched
network boundaries may still reach the network; register mocks for the
intended scenario.

## Find data fast

For data work, start from the mock data API, not from glob, grep or README reading. One `data()` call returns every
collection with its file, row count, TypeScript type name and the behavior ids that consume it: the whole map of the mock
layer in one program. It reads the engine's live registry, so it names the right file, rows and consumers without a
search, and every write hot-applies to the preview while keeping the rows literal in the file.

1. `data()` lists the collections. Pick one by `name`, `typeName` or
   `consumedBy` (a behavior id such as `briefs:list` is the page's request
   by another name). Filter the array in-program and return a few fields.
2. `dataRows({ name })` shows the rows as `json` with `index` and `editable`.
   This is where the real field names, ids, nulls and status enums live; read
   them before inventing any.
3. `mocks({ route })` answers "why is this page blank, empty or stuck
   loading": every request boundary the page hits, whether each is `mocked`,
   which `behaviorId` answers it, and (in `behaviors[].data`) the collections
   behind each behavior. Filter by `label`, `mocked` or `source.file`.
4. Change data with `dataWrite({ name, edits })` per collection. Edit kinds:
   `replaceField`, `replace` and `remove` address a row by `index` or `id`,
   `append` adds a row, and `replaceText` (by `index`) and `appendText` edit
   the rows' source text; each kind's keys are in `references/data-api.md`.
   `dataWriteBatch({ writes })` applies several collections atomically, across
   files too (a brief and its canvas, for example): all or nothing, one preview
   reload. A seed write replaces the rows the page wrote to that collection.
5. Edit the behavior file only when the handler logic itself is wrong; see
   "When the API is the wrong tool".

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

The frame handle's `nue` object carries `errors`, `data`, `dataRows`,
`dataWrite`, `dataWriteBatch` and `mocks`: `f.nue.mocks({ route: f.route })`.
Give it the route: without one the call returns the whole app's map.

Library programs (Sol) call the flat forms, which act on the working sandbox
when they name no `sandboxId`: `sandbox.data({})`, `sandbox.dataRows({ name })`,
`sandbox.dataWrite({ name, edits })`, `sandbox.dataWriteBatch({ writes })`,
`sandbox.mocks({ route })` and `sandbox.errors({ route })`; no handle is needed.
Batch the work: write every mock file and data change a round needs in one program, then open the pages that read them
in that same program, rather than one endpoint or one row per program.

### When the API is the wrong tool

- The handler is wrong (wrong matcher, wrong lookup, pagination, a mutation
  that does not write the collection its query reads): edit the `*.mock.ts`
  behavior, and keep it thin (match, look up, serve).
- The envelope is wrong (`{ data, isLoading }` at the wire, an array where the
  caller reads `{ items }`): fix the seed rows so the file stores wire-shaped
  rows; unwrapping inside the handler leaves every other consumer wrong.
- A boundary is `mocked: false`, or the fix is a module redirect
  (`mock.module`), a session/auth seam (`mock.setup`), a Convex function
  override or a WebSocket transport: there are no rows to edit yet, so this is
  file work under `references/authoring-contract.md`.

## Verify

Confirm the rendered feature imports or executes its actual implementation.
For an extraction, check both the new view and its original owner. Exercise
the interactions affected by the request, including validation, submitting,
closing/reopening, success, failure and retry where relevant. An action
should update the data its query reads ("Actions write the data"). The
frame keeps its writes across the app's own reloads and redirects (a
"create workspace" reload or an OAuth hop lands with its data) and across
`page.reload` and `page.goto`, as a browser tab does; a new tab, a new
frame and `page.reload({ seed: true })` start from the seed. Keep data that
must survive in `mock.data`, and in `mock.setup` only write app storage keys
that are missing.

`ok: true` from a write means the file was admitted and hot-applied, not that
the page changed. Open the frame (`const page = await f.preview.open({ route: f.route })`)
and `page.screenshot({})`: it waits for your latest code. After clicks or a
mock write, `page.reload({ seed: true })` checks that the starting state comes
back (a plain `page.reload({})` keeps the frame's writes, as the person's
browser does); a
state frame reloads into its state. A page whose open answered `fresh: true`
has just had that load, so don't reload it. Or re-run `dataRows` and confirm the row. Then call `f.nue.errors({ route: f.route })` and read
`runtime.errors` where `runtime.stale === false`.

The preview holds answers to the app's own data rules: the engine writes a
contract index (`dessn.mocks/data/app-contracts.json`, loaded by the generated
`app-contracts.mock.ts`) from the app's validators (zod, valibot, yup, io-ts),
its OpenAPI spec, the types its fetchers return and its models. A member a
rule requires that a mock left out is filled (a list it left out is `[]`), a
value the app's own validator would refuse is changed the least it accepts,
and a request nothing answers gets its contract's answer instead of a miss.
What was filled is on `window.__DESSN_MOCKS__.fills` and the answer's
`x-dessn-filled` header; `dessn mock contracts show '<METHOD url>'` prints
the rule and the line it was read from. A mock that serves an answer outside
the rules on purpose (a broken or error state) takes `{ contracts: false }`
(`mock.get(url, value, { contracts: false })`, `mock.data(name, rows,
{ contracts: false })`) and is served as written; an error status is never
completed. Beyond that the preview does not check served shapes; after
editing behavior files or rows, check every behavior
file involved in one call in `f.bash`:
`dessn mock check --file a.mock.ts --file b.mock.ts` (each run costs seconds
of start-up, so never one run per file). With no file named it checks the
mocks changed since the last save and the behavior files that read them (its
last line, `scope:`, says which); `--all` checks every mock, and a check that
reaches its time budget reports what it judged and names the files it did
not reach. Fix its `ERROR` and `WARN` lines; a
`PARTIAL` result with 0 errors exits 1 only because some files could not be
checked (its `not checked` list says which and why) and needs no fix. What it
reports: a shape the caller cannot read, JSON stored in a field the app
reads as text, and a lookup the app makes (`?codes=` with the app's own enum
value) that no row answers, unless the page is meant to show that nothing
was found. It also flags an
untyped placeholder that covers a typed mock's request (`placeholder-covered`)
and an envelope missing a member the app's helper tests (`$.success`). For a
route that still shows an error card, `dessn diagnose --page <route>` in
`f.bash` names each call it made, the mock that answered it, why the app
rejected the body and the page error that names it.

One answer feeds many screens: the store list a filter reads is also the
Settings list and the new-request form. To see what your edits changed in
the answers the whole app reads, run `dessn mock changes --since <commit>`
in the app's folder (the last save: `git rev-parse refs/dessn/saved`; `dessn
mock check --since <commit>` prints it after the check). It names each
request whose answer lost a member, was renamed, emptied, cut to fewer rows,
made null, or is now answered by another mock, with the files and lines that
read it. `setup.save` carries the same read as `touched.answers`. A change
the app reads somewhere you did not look at is worth a look there; a change
you meant (a smaller world) is just what you did. On one Library (11-08) a fix
run added a `GET */stores` handler that answered 3 stores where the older
handler answered 13. It also took the `internal=1` that Settings sends, to show
only internal stores, as a request for external ones, so Settings then showed 1.

## Every user type sees what they would see

A Library is how people see their real product, so each kind of user has to
see in the Library exactly what they would see in the app: an Editor gets
the Editor's menus and buttons, a Viewer only what a Viewer can open, a
signed-out visitor the public pages. A page that renders is not done until
that holds for every user type.

- The viewer switch has one persona per user type the app's code tells apart
  (each role, signed-out, staff or employee, plan tiers): `dessn profile
  personas` lists them; add the ones the app's roles have and the switch lacks,
  each with a label and a line saying what that user sees. People pick them
  from the switch to test different users.
- Permission, capability, access and flag answers come from the app's own rules
  for the current persona's role, read from the session row at call time. Mock
  the data (who the user is, their role and memberships) and let the app's own
  checks decide. An answer that says yes to everyone shows every user the
  owner's view (11-19, one app: every role saw the owner's org settings).
- Check it: open a role-gated page as each persona (`data.look({ route,
  persona })`) and compare what each one sees with what the code says that role
  may see. `dessn mock roles` (where the engine has it) asks every role-sensitive
  mock the same questions as each persona and names any that answer everyone
  alike; setup.save and setup.pull carry its line as `roles`.

## Sign-in, sign-up and onboarding

The app's own sign-in flows end in a signed-in session on the mocks, so a person or the design agent walks them in Play to the app behind them. What the generated mocks give (11-24):

- A GraphQL field whose type is a challenge or a session (`nextStep: AuthChallenge | AuthSession`, an interface of MFA steps and a token payload) answers the challenge where a mutation starts sign-in or sign-up (its code screen shows) and the session, with tokens, where one answers it (`answer`, `verify`, `confirm`, `complete`, `submit`…). Ziina's iOS Library, before: the SMS code was answered with another `AuthChallenge`, the app had no access token ("Access token is missing") and sign-up stopped at the code screen.
- A sign-in a person submits (a code, a link or the login form) to an endpoint of the app's own API (`/auth/otp/verify`, `/login`, `/mfa/verify`, `/magic-link/callback`) signs the frame's session row in, so the next page reads signed in. Supabase's `verifyOtp` and `mfa.challenge`/`mfa.verify`, Clerk's `attemptFirstFactor`, `attemptSecondFactor` and the sign-up verifications with `setActive`, and Firebase's phone confirm and e-mail link complete the same way.
- An iOS Library's generated GraphQL mocks have a `newcomer` scenario beside the signed-in personas: signed up, its account in its onboarding state, its onboarding flags not set, its steps (sign-up challenges, a checklist) still to do and no history. Each step a mutation answers is done, and once none that blocks is left the account is a returning user's. Its tokens are `…dessn-newcomer`, as each persona's are `…dessn-<persona>` (the first persona's plain `dessn`).
- A mock you write for a sign-in answers the same way: the step that answers a challenge answers a session (tokens the app keeps, a user), never the challenge again.
- Hosted sign-in pages and outside services the preview can't reach are stood in by the engine, working (11-26): a start to WorkOS AuthKit, Auth0's Universal Login or Cognito's hosted UI (or the app's backend start that names one, `/api/LoginWorkos`) draws the service's sign-in or sign-up page in the frame, and submitting it signs the persona in and comes back with a code the service's token endpoint (answered by the engine) exchanges; Cognito's and Auth0's APIs (Amplify SRP, passwordless) answer as the persona. A Google, Mapbox or tile-server map whose key is locked to the customer's domain is drawn on the page with the app's own markers, shapes and clicks. Pages carrying `auth:` or `map:` marks are handled; `globalThis.__DESSN_REAL_EMBEDS__ = ['google-maps']` keeps Google's map where the key works on the preview.

A web app's sign-up, log-in, onboarding and checkout arrive walked by the engine on the generated mocks (`setup.screens` `mainFlows`, `by: 'engine'`): a dead-end names the step, the request, its status and the mock that answered it. After a fix (a mock, an env value, a page) the engine walks the flows that did not complete again by itself, and `setup.screens` answers the new walk; `dessn flows walk --only <name>` walks one at once; `skills.module('dessn-screens').walkFlow` walks any flow and names the request and the answer of the step that stopped it.

## Rules that keep mocks coherent

- Fix the data layer, not the behavior layer. The data panel, the cockpit
  editors and every consumer of a collection read the same rows, so a fix
  inside one handler hides the wrong shape from you and nobody else.
- Serve what the caller's `client<T>()` reads. The wire body is the data
  member of a hook return, never the envelope; `isLoading`, `refetch` and
  `mutate` in a served body crash the destructure at the call site.
- Mock data, auth, network, state and nonvisual runtime seams. Components,
  providers, layouts and routers stay real; an unexpected login or empty state is a fixture gap at a
  nonvisual boundary, not a reason to swap the page.
- Keep rows literal (plain object literals in the data file) so they stay
  `editable` through this API and in the cockpit; rows built by helpers or
  spreads can come back `editable: false`.
- Codes, types and statuses the app looks rows up by are values from its
  code (`fetchAgent(AgentCode.WRITER_V2)` needs a row coded `WRITER_V2`),
  not invented ones; a `string` field type does not check them.
- Keep ids and dates coherent across collections. A brief with a `canvasId`
  needs a matching `canvases` row; canvas items must reference existing
  `works`; dates should order sensibly. The concrete failure this prevents: a
  brief appended with `canvasId: null` and `deliverableCanvasId: null` shows
  up in the list, but its deliverables tab renders empty because deliverables
  resolve through `canvases.canvasItems` and `works`. Add the brief, its
  canvas and its works together in one `dataWriteBatch`, or give a brief with
  no canvas a `deliverablesCount` of 0 so the list and the tab agree.
- Dates in mock rows work best relative to when the preview runs, e.g.
  `nextVisitAt: new Date(Date.now() + 7 * 86_400_000).toISOString()` inside
  the row literal. Pages often branch on how far away a date is (a visit
  within 3 days redirects, a trial "ends soon", an invoice is overdue), so a
  fixed calendar date that reads as next week when you write it becomes
  today and then the past a few days later, and the page changes under its
  saved picture: one app's mock with a hard-coded next visit redirected
  every preview from three days before that date. Session and token
  expiries too: a timer longer than about 24.8 days runs at once, so an
  expiry years away signs the app out or reloads it as it mounts
  (`references/authoring-contract.md`, "Session, auth and state fixtures").
- Prefer two or three realistic rows over an empty list so list UIs render
  visibly; ids typed `Id<'table'>` travel as plain strings.
- A mock you write outranks every generated one for a request both match
  (HTTP, XHR, WebSocket, GraphQL, tRPC, Convex, an IPC command), whatever its
  priority, its URL's specificity or the files' order. A generated mock
  answers only what yours does not match, so when a generated answer is wrong,
  answer that request in your file or delete that one generated file; deleting
  the generated set takes away the answers yours never gave. `dessn diagnose
  --page <route>` lists every call the page made with the mock that answered it.

## Gotchas

- `data({ query })` narrows the listing by name, label, type, file and seed
  values and reports `matchedOn`; the full listing is 200+ entries, so give a
  query or filter by `name`/`consumedBy` in-program.
- `mocks({ route })` is large (hundreds of boundaries, 130-160 KB per route)
  and omitting the route returns the whole app map. Filter in-program by
  `label`, `mocked` or `source.file` and return the handful you need; never
  return it whole.
- Wildcard boundary labels (`GET .../canvas/*`) can carry a surprising
  `behaviorId`; trust `behaviors[].match` and `behaviors[].data` over a
  single attribution that looks unrelated.
- Program results are truncated at roughly 10k tokens; a raw `data()` or
  `dataRows` on a 20-row collection can already exceed that.
- `f.files.glob('**/*')` hits the capture limit and wastes a program; the
  `file` field from `data()` already names the file you want.
- Some collections report no idField, so their rows carry no `id` to select
  by; write by `index` from the latest `dataRows`, and re-read before a second
  round because `remove` and `append` shift indices.
- `kind: "fixture"` entries are constants exported from behavior files
  (`rows` may be null); they are not editable through `dataRows`/`dataWrite`.
- `ok: true` proves admission, not the render; a failed or interrupted write
  does not prove a rollback either, so re-read rows before retrying, and retry
  a batch with the same `idempotencyKey` and payload.
- Many unmocked boundaries means one generator run
  (`references/scaffolding.md`), never one file per endpoint.
- Never add delays to mocks or invent readiness attributes; the engine waits
  for network and DOM activity itself.

## References

- Read `references/rendering-components.md` when mounting or extracting existing UI,
  showing it in a state the app already renders, composing a page, or making a state repeatable.
- Read `references/authoring-contract.md` when creating or rewriting a
  behavior file, when a wire shape or envelope is wrong, or when adding a new
  mock file (HTTP, Convex, WebSocket, setup state, module redirects, Electron
  renderer bridges, and the `dessn mock check` loop).
- Read `references/data-api.md` for the full argument and result shapes of
  `data`, `dataRows`, `dataWrite`, `dataWriteBatch` and `mocks`, the edit-kind
  constraints, size notes and program examples.
- Read `references/chat-replies.md` for a chat or assistant screen: the
  request and stream the app's parser reads, replies as rows, and how a
  conversation, theme or selection becomes a frame without clicks.
- Read `references/scaffolding.md` before mocking a whole app or many naked
  boundaries: `dessn mock analyze`/`generate`/`seed-state`, GraphQL and tRPC
  helpers, feature flags, consent walls, maps and list parameters.
- Read `references/mock-switches.md` for a mock switch (`mock.switch`): labels and glyphs, numeric options, `mock.onSwitch`, Loading and Error options, generated app states, how a frame picks one.
- Read `references/unmocked-requests.md` for what a request no mock answers gets (a 599 `DESSN_MOCK_UNMATCHED`, fail-closed
  sockets), what still goes out, report-only previews and `network.allow`.
- Read `references/static-html.md` on a site of plain `.html` pages (adapter `static-html`): what mocks reach (no module redirects), files a page loads from its backend, early XHRs, `.dessn/public/`. Which file is which URL is dessn-engine's `references/static-html.md`.
- Read `references/ios-sdk-mocks.md` on an iOS app: SDK mocks in Swift (Firebase, RevenueCat…), their data and switches, `ios-mocks`, the app's container (files, UserDefaults, app groups), camera and media, device state per screen (permissions, env, location, Health), a VPN app's network extension (its messages are mocks), which Apple frameworks the kit runs (`/opt/dessn-ios/FRAMEWORKS.md`), and what an unanswered iOS request gets.
- Read `references/headless-cms.md` for a headless-CMS rendering host (Sitecore JSS / XM Cloud and the like): where its content is requested, the
  rendering and field shapes, partial designs, component-level
  `getStaticProps`, and running a page's `getStaticProps` in the preview.
