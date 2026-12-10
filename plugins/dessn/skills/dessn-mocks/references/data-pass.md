# The data pass

A Library's data should be what the product's repository says production looks like. The first build rarely is: a generator's rows and hand fixtures come out at three or four per list, in invented IDs and statuses, behind placeholder logos. The data pass is the step after the first checkpoint save that brings each frame's data to the repository's, one unit of work at a time. This page is for the agent running it (Sol). The data agents (type `data`) have their own prompt and tools.

Contents: What setup already did · Realistic rows · What a pass starts from · The plan · Doing it yourself · Starting data agents · Reading a result · Reverting and re-sending · The profile · What the customer must give · The daily sync

## What setup already did

On a first setup (a fresh clone), `setup.createSandbox` has already run `dessn mock generate <appRoot> --analysis-json` once, after the install and before the engine's first build, and, unless `mode` is `'dry-run'`, its state seed (sign-in, consent) is written, so the first build already has them. Its answer's `mocks` counts what it wrote, lists the callsites still unanswered (`naked`, as `file:line`) and what it flagged (`needs-judgement`, `placeholder`, `blocked`, `dynamic-url`, `ws`, `state-read`), with the reason for each. `mocks.notes` (`/work/dessn-setup/mocks/notes.md`) lists every one of them; the analysis (`analysis.json`), the generator's own log (`generate.txt`) and `written.json` (path and sha256 of each file it wrote) are beside it. When `mocks.status` is `running`, the generator was still going when the engine started: its files load into the build as they are written, and `summary.json` appears in that folder when it ends. `mode: 'dry-run'` means the app (or a folder above it, up to `/workspace`) already had its own mocks or `dessn.config`, so nothing was written and the counts are what it would write.

The state seed is one `mock.setup` (id `setup:state-seed`) in `<mocks dir>/state-seed.generated.mock.ts`, and it runs on every route. It puts the keys the app's gates read (a token, a consent flag) in place, so an app whose sign-in, sign-up or first-run page redirects when that token is present shows the signed-in shell where you wanted the sign-in screen. For a signed-out page, edit that file: wrap its body in a check on `location.pathname` (or a query parameter), or remove the keys that page needs absent. A later `generate` rewrites that file while its header still says `GENERATED state seed`; once you edit it, delete that header line and the file is yours. `mocks.state` counts the gates it found and the ones it seeded; `notes.md` lists each gate and what was done with it.

**What the step does not reach.** It finds calls the analysis can see: HTTP and protocol boundaries, SDK clients with a known shape, the session, consent and flag keys the app's gates read. It does not see a data layer that is not a request the analysis models (an Effect RPC client, a PocketBase batch, a client class whose transport is its own), script the page runs inline in an HTML file (three runs of one static site: `found 3, naked 3, wrote 0` on a page whose `/api` calls sit in one inline script), or any state a component keeps for itself. For the first two, mock the module that owns the call (`mock.module` with `<real:...>`, `authoring-contract.md`, "Module redirects") or the URL it requests (`mock.any`, `mock.get`); `found 0` or `naked` with a long `file:line` list in `mocks` is the sign to start there instead of waiting for the generator. For component state, see `chat-replies.md`, "States come from data and the URL". What setup.finish files for staff is what the version ends with, counted from the sandbox: `versionEnds` in its answer gives the mock files under `dessn.mocks` (the generator's and yours together) and the customer files that differ from the import, and the hand-off's notes carry the same line after yours. The Ready notes' `mocked` is another thing: the packages the import went without.

The files it wrote are ordinary mock files: fill their values with `dataWriteBatch`, and handle the flagged ones under `authoring-contract.md`. Over a saved Library (`from`) it does not run: the version's mocks are the Library's. After `setup.pull`, run generate again (with `--route` or `--url`); it fills only the boundaries no mock answers yet. An app switch (`sandbox.restart({ appRoot })`) starts a run for the new app itself: `mocks.appRoot` in its answer is the app the run is for and `mocks.current` says whether that is the app the sandbox is on (the old app's run folder is kept in `/work/dessn-setup/mocks.earlier/`). The one-pass loop for runs after a pull is `scaffolding.md`'s, which stays for those runs. The generator's counts are a floor, not the product's: bring each list to its page size and its ids, statuses and logos to the repository's (below).

## Realistic rows

With the data pass on, this replaces the "two or three realistic rows" and "5 to 25 rows" lines of `SKILL.md`, `authoring-contract.md` and `scaffolding.md`: a Library shows the product at its real size. Read each value from the first of these that settles it, and keep the source (a `path:line`) for your report:

1. The prod profile, when `dessn.mocks/prod-profile.json` exists: it pins counts, IDs, statuses, flags and personas with their sources. Edit the profile rather than writing over it (below).
2. Schemas: OpenAPI and JSON Schema files (`format: uuid`, `enum`, `example`), GraphQL SDL (types, enums, scalars), generated types, and Prisma or Drizzle schemas (`@default(uuid())`, `cuid()`).
3. The app's own label maps and filter option lists: the status and badge maps, enums and constants.
4. Seeds, test factories, Storybook stories, MSW handlers, `mocks/` and `__fixtures__` directories, e2e fixtures. These are rows the team already wrote: copy them into the data file as literals so they stay editable.
5. Page-size constants and query variables (`pageSize`, `PAGE_SIZE`, `limit`, `first`, `take`, `per_page`) in the list's component, hook or query.
6. ID helpers, and how the UI prints an id (truncated to N characters, behind a prefix).
7. Logo resolvers and committed asset folders (`public/img/**`, `assets/logos/**`): the names the resolver maps are the names to use.
8. Role and session gates (`isInternal`, `role ===`, org-type checks, nav config) and the flag call sites with their fallbacks.

<!-- Evidence for the row counts below (2026-10-16, NOYO prod parity phase 1: handbook/reports/2026-10-16-noyo-prod-parity.html,
     SYNTH.md C4, R8, R9): the line "Prefer two or three realistic rows" is one of the three paths SYNTH names for the data size.
     Result: 141 of 161 collections held exactly 3 rows (median list 3 rows against a median page of 50, pages of 20, 25, 50 and
     100 in code), 4 carriers where prod lists 159, invented IDs and statuses, and placeholder logos while the repo held 177.
     62% of the 258 mismatches were data written by hand. The text lives here, behind the data pass's switch, because the skills
     publish to every Library on a push. -->

- As many rows as the list's page size (the constant or query variable its code uses), all of a real catalog when the product lists one in full, and as many as a secondary list's own limit. Totals, badges and "N results" are computed from the rows, so they agree.
- Use one identity per entity everywhere (the fixture ids in the frames' routes), coherent across collections, with dates in a sensible order. List and detail read the same collection with the same IDs; a lookup uses the variable the operation declares.
- Statuses and categories come from the app's enums, in a mix: a list of five or more rows shows the states its UI reacts to (a pending row's actions, a failed row's warning). IDs have the schema's format and print as the UI prints them, and no two rows look alike once truncated. IDs typed `Id<'table'>` travel as plain strings.
- Real-sounding names and companies, never field names or lorem ipsum. Images and logos: the assets the repository commits and the URLs the app already uses.

## What a pass starts from

- **The first checkpoint save** and `setup.pictures({})`. Each picture row carries `content`: facts about the data on that page, never a grade. `lists` (rows against the page size and the visible pager), `empty` (sections with 0 rows, empty-state texts), `filler` (placeholder strings with counts), `repeated` (one name in half the rows, IDs that collide once truncated), `zeros`, `totals` (an on-screen count against the rows it names, with both numbers), `images` (placeholders against real assets), and `ids` and `statuses` (the printed shapes and distinct badge texts). `content.before` is the previous version's. The note line counts them ("38 of 57 frames show a list shorter than its page size"), and `contentFile` names the full detail when a frame's facts were clipped.
- **The sources in the repository**, in the order that settles a value ("Realistic rows", above): the profile, schemas, label maps, seeds and fixtures, page-size constants, ID helpers, logo resolvers, role gates and flag sites.

## The plan

`setup.dataPlan({ surfaces?, maxSurfacesPerUnit? })` costs nothing (no model call) and writes nothing in the repository. It answers `{ planId, base, units, unowned, profile, file, resultSchema }`; the whole plan is in `file` (under `/tmp/dessn-data-pass/`, outside the repository) and the answer holds its head.

- A **unit** is a set of frames plus the files and collections it owns, chosen so that no two units write the same file. Each has `{ unitId, phase, title, surfaces, owns, reads, facts, brief }`.
- A unit is an **area** of the app: the frames that read together (a settings area, billing, a list and its detail) with every data file they read, at most `maxSurfacesPerUnit` frames each (default 6). Every frame belongs to one unit and every file to one unit, so two units rarely need each other's files. How many units there are comes from the frames, not from the collections: a collection split by the generator into `issues`, `issues2` and `issues3` stays in one unit, and a data set every page reads (an editor's one init call) is shared out between the units. The plan's `notes` say which frames each unit owns. One more unit, `session`, owns session, personas and flags, which every frame reads. All units are `phase: 1`; none waits for another.
- `facts` holds what the unit starts from: the content facts of its frames, the sources the planner found for its entities (`path:line`, a kind, a short excerpt), and the profile slice when there is one. `brief` is those facts rendered as the text a data agent is started with.
- `base` is the checkpoint commit. `unowned` lists files the plan could not give to any unit, for you.
- `profile` says `'present'`, `'inferred'` or `'absent'`: whether `dessn.mocks/prod-profile.json` pins the values (below).

The number of units is a fact for the choice of who does the work. Three pages of a small app are quicker to fix yourself; fifty-seven are what the units are for.

## What most of the work is

On NOYO, the profile alone took a Library's gold from 7 to 8.8% of 226 assertions; a data pass that reached 210 of 226 spent most of its hours on four things. What done looks like for each, and the tool that shows it:

- **Personas wired end to end.** Each persona (internal, external) sees its pages through the session (cookies, claims, config) and the flags that persona gets as the gates read them: one answer per persona. `data.look({ route, persona })` per persona, `dessn profile check` for the persona's checks, `data.analyze({ route })` for the session and flag mocks a page reads. A persona's role is one role everywhere the app reads it: the user's, the membership's or organization's, the claims'. The generated viewer switch (personas.mock.ts) writes it to the session row's user and org and to the signed-in user's own rows in the data: a users, people, profiles or members row whose id, user id, email or full name is the session user's, so a "you" row seeded under the session user follows each persona; a "you" made some other way (a constant `me`, a person of its own id) shows every persona one role, and `dessn mock roles` names that answer. A permission the app asks its server for (a `capabilities.check`, `can`, `hasPermission` or policy endpoint) is answered for that role from the app's own rules (the ACL or policy files the server evaluates), not `true` for everyone: an allow-all answer shows every persona the owner's menus and pages, and an app's own role-gated screens are where its people check us first (Tato, 11-20: org settings showed Editors and Viewers the Owner's sidebar; the Library's capabilities mock allowed every rule, and its Editor persona was an organization member). `dessn mock generate` writes such an answer that way where the code says it: the persona's role off the session row, each rule's holders from the app's registry, and the rules it could not read named NOT INFERRED in the file's notes. `dessn mock check` (and `data.check()`) says `WARN permission-personas` when an answer is the same for every persona while the app's roles differ, and names the app's roles no persona holds.
- **Data that fits the API schema.** Every mock answers the shape its caller's type expects (fields, enums, nullability) with IDs in the format the schema declares. `data.check()` compares each answer with the type its caller expects; `data.sources({ kinds })` finds the schema; the `ids` and `statuses` content facts show what the page prints.
- **One record given a full page of related rows.** A detail page's related lists show the page size their query asks for, filled for the record the list opens. The `lists` content facts (rows against page size, per section) and `data.look`'s requests with the page size each asked for; `data.analyze` shows how many rows each request answers and a lookup by a variable the request does not declare.
- **Links between records and badge counts that agree.** A link in a list opens a record that exists, with the same ID in the detail's collection; every badge, tab count and "N results" equals the rows it names. The `totals` content facts (an on-screen count against the rows it names, both numbers) and `data.analyze` (a list and its detail reading one collection).

## Doing it yourself

A unit is a list of facts and a list of files; a unit's work is the same whoever does it. Read the unit's sources (`data.sources` is the agents' tool for it; for you `sandbox.grep`, `readFile` and `bash` reach the same files), bring the collection to the page size, the IDs, statuses and assets the sources give, and check with `dessn mock check` and the page in the browser. The units are side by side; what your unit's pages read from another unit's file is that unit's to change.

## Starting data agents

When `agents` offers the `data` type (the spawn flag lists it), start one agent per unit. They work in the background: `agents.spawn` returns at once, and each agent's result, and each page it reports done, arrives in your running turn as a notification at your next step, so you work on meanwhile: the pages no unit owns, saves, pictures and the reviewer's verdicts are yours while they run, and nothing a data agent does waits for you. A turn that ends first gets the results as a turn of their own. `setup.dataPlan({})` on a big Library may answer `{ planning }`: the plan then arrives as a `<setup_landed kind="dataPlan">` message, and `agents.spawn` of a unit waits for it by itself.

```js
const plan = await setup.dataPlan({})
const ids = await Promise.all(plan.units.map(u =>
  agents.spawn({ subagent_type: 'data', name: u.unitId, description: u.title.slice(0, 40),
                 prompt: u.brief, schema: plan.resultSchema })))
// Each result arrives in this turn as a notification; meanwhile, the pages no unit owns.
return ids.map(a => a.id)
```

Notes:

- `u.brief` is complete; add a sentence of your own to any of them when you know something the plan does not (a page the customer cares about most, a gate you already found).
- Infra queues the agents, so you can start every unit at once; about five run at a time. A write to a file another unit owns is refused and the refusal names the owner.
- `agents.wait(ids)` holds your program until every agent is done (in run 76 of 11-15 that was one 17.7-minute wait in which nothing else happened); with nothing else left to do it is the way to wait. `until: 'any'` returns at the first one done, `until: 'progress'` also at the first page one of them reports done; each entry is then the agent's result or where it is (`{ status: 'running', turn, progress }`). Act on what is done (save, look at its pages, send it a fix) and wait again on the rest. A program nearing its deadline reads the ones still going as `backgrounded`; wait again in a new program.
- A second `setup.dataPlan` call makes again only what changed since the first (`reused` says what it kept), so calling it again after units write, or for a few pages (`surfaces`), costs seconds.
- A data agent changes only its unit's files. A change that needs a restart (a new `mock.module` redirect) or sits in another unit's file is reported in its result, not made.
- Restart when the app needs it, with data agents running: their calls wait for the engine to come back and go on, and what they wrote stays. There is no need to pause them or tell them first (a paused agent ends its turn with its unit unfinished).

## Reading a result

Each agent submits a value of `plan.resultSchema`:

```
{ unitId, status: 'done' | 'partial' | 'blocked', changed: [{ file, what }],
  parity: { rows, ids, statuses, assets, roles, flags, sections },   // each { before, after, source }
  checks: { passed: [..], failed: [{ check, surface, why }],
           fixed: [{ check, surface, how }], disputed: [{ check, surface, evidence: [{ path, line, says }], why }],   // with a profile
           profile: { passed, fixed, disputed, failing } },
  needsOtherUnit: [{ unitId?, file, change }], needsCustomer: [{ what, closes }], notes }
```

- `parity` is what the agent claims it changed, with the source it read. A value with a `path:line` can be opened and read; one without was not found in the repository.
- `checks` are what the agent ran. A check not listed was not run.
- `checks.disputed` is yours to judge. A unit with a profile is done when its content-fact targets pass and each failing `profile check` is fixed or disputed with the repository evidence (file:line and what the code says) that shows it is not a defect. About one failure in four is a false alarm (on the NOYO gold the checks catch 82% of the defects at 75% precision), so open each dispute's `path:line`: when the code says what the agent claims, accept it; when it does not, `agents.send` the unit the check again with what you read. `checks.profile` counts passed, fixed, disputed and still failing.
- `partial` with `reason: 'budget'` ended on the agent's budget backstop with its files kept; `blocked` names what stopped it. Either way the files stay as written.

After the pass:

1. Run `dessn mock check <appRoot>` over everything once.
2. Apply the `needsOtherUnit` requests: small ones yourself, or `agents.send` them to the owning agent (it continues with its context intact).
3. Save, then `setup.pictures({})`: the pictures and the content facts again, each with the previous version's beside them.
4. For each frame, set the facts against `content.before` and look at the picture. A list now at its page size, IDs in the schema's format, a status mix and real logos are what the pass is for. A frame that was clean and is now blank, erroring or thinner is a regression.

## Reverting and re-sending

`setup.dataRevert({ unitId })` → `{ restored, removed }` puts the unit's owned files back as they were at `plan.base` and deletes the files the unit created. It touches nothing another unit owns. After a revert you can re-send the unit (`agents.send` with what went wrong, naming the page and what it shows now), do the frame yourself, or leave it as it was.

A unit that made one frame worse and five better is a re-send or a small fix, rather than a revert. The content facts and the picture tell which. Save again after any of these.

## The profile

When `dessn.mocks/prod-profile.json` exists, it pins counts (page size and total), ID formats and displays, status mixes, logo maps, personas, flags per persona and frames, each value with its provenance (`dessn profile infer` writes it from the repository). `setup.dataPlan` runs `infer` (it merges into an existing file, which keeps the customer's, exported and locked values) and puts each unit's slice in its facts. The slice is then the source of truth: the unit's job is to make the mocks match it, and a unit is done when its content-fact targets pass and each failing `dessn profile check --surface <route> --live <preview URL>` check is fixed or disputed in its result with repository evidence (the checks catch 82% of the defects and about a quarter of their failures are false alarms).

The session/personas/flags unit owns the personas and flag mocks. When the profile has two or more personas it writes them with `dessn profile personas --write`. A persona's view comes from its session, and Play has no control that changes the session (only the app's own, such as a role switcher, where it has one), so a page another persona sees differently is reached only by a frame of its own (a route that selects the persona's session); one that looks the same for both needs none. That is frame work after the pass, from the profile's `surfaces[].personas`.

## What the customer must give

A value only the customer has (a flag's production value, a real total, a tenant's own book of records) is not guessed. The agent reports it in `needsCustomer` with what it closes (`{ what: 'flag new_nav value in production', closes: 'Home and Settings nav' }`), and until then the mock carries the code's fallback or the profile's value. In a first setup run for a new customer, put these in `setup.finish`'s `notes`; they become the questions to the customer. Otherwise report them in your answer.

## The daily sync

An update can change what the data should be: a page size, an enum or label map, an ID helper, a logo map, a fixture or seed, a role gate or a flag's fallback in the changed files, or a response shape the mocks serve. Rows written at the last data pass then keep showing the old counts, statuses or IDs. After `setup.pull`, when the diff touches any of those, a small pass brings the data back to the repository's, for the frames it reaches:

- With the profile CLI present (`dessn profile --help` answers): `dessn profile infer <appRoot>` (it merges into the file there and never overwrites the customer's, exported or locked values), then `dessn profile check --all --live <the engine's preview URL>`. Every frame that fails a check, with every frame whose files the pull changed, goes into one small pass.
- Without it, the frames dessn-update's list of affected frames names are the ones.
- The generator's files on those frames go into the same pass. `dessn mock generate` writes a mock for each request no mock answers yet (the new code's, and older ones an engine fix now reaches), and `--refresh-generated` rewrites the ones it wrote that nobody edited. Those files hold rows sampled from the types and from whatever lookup table the code reaches, not the product's: ids like `document-1`, text made from a field's name, a lookup table's keys as names. Beside the world's rows they read as another business: on one Library (11-13) every listing, lead and conversation the generator answered was named Normal, Multiply … ColorDodge (a blend-mode table's keys), rents were €4 to €7 a month and a tab counted 1768409100000 listings, next to the world's own agency, properties and people. Which files they are: the header's `@dessn-generated sha256=` stamp, which still matches the body below it; `dessn mock generate --refresh-generated --dry-run --route <route>` names each mock a route reads as `unchanged` or `refreshed` (still the generator's) or `kept` with the reason (edited: yours). The frames that read them are affected frames: bring what they show to the world's entities, ids and counts, in the generated file itself or in a mock of your own that answers the same requests from the world's collections. An authored mock answers ahead of a generated one for any request both match, so the second leaves the generated file to the generator: on a staff copy of that Library (11-13) the update wrote one such file, which served the listings workspace, the external listings and the leasing inbox from the Library's own listing, unit and lead collections.
- An edit makes a generated file authored: its body no longer matches the stamp, so `--refresh-generated` and an engine's regeneration leave it as it is from then on, and a later generator fix (a verb it split, a shape it repairs) no longer reaches it. So a regeneration comes first and the world pass after it: the pass then fits what the pages read with the fix in place. The version before the pass keeps the generator's rows: `setup.restore({ version })` brings them back.
- `setup.dataPlan({ surfaces })` plans that pass over just those frames; do it yourself or start data agents for the units, as the first setup does. Save, then look at the pictures and their `content` facts against the previous version's (`content.before`).

A pull that changed no list's component, query, schema, fixture, gate or flag, and after which the generator wrote nothing on the board's frames, needs none of this: say so rather than re-checking data.
