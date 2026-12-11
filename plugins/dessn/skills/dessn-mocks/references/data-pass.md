# The data pass

A Library's data should match what the repository says production looks like; the first build rarely does (three or four rows per list, invented IDs and statuses, placeholder logos). The data pass, after the first checkpoint save, brings each frame's data to the repository's, one unit at a time. For the agent running it (Sol); data agents (type `data`) have their own prompt.

## What setup already did

On a first setup, `setup.createSandbox` already ran `dessn mock generate` and (unless `mode` is `'dry-run'`) wrote the state seed, so the first build has them; the rest is `scaffolding.md`, "What setup already did".

**What the step does not reach.** It misses a data layer that isn't a modelled request (an Effect RPC client, a PocketBase batch, a client class with its own transport), script inline in an HTML file (`found 3, naked 3, wrote 0`), or state a component keeps. For the first two, mock the owning module (`mock.module` with `<real:...>`, `authoring-contract.md`, "Module redirects") or the URL (`mock.any`, `mock.get`); `found 0`, or a long `naked` list, means start there, not wait. Component state: `chat-replies.md`, "States come from data and the URL". `versionEnds` in setup.finish's answer counts what the version ends with, from the sandbox: mock files under `dessn.mocks` (generator's and yours) and customer files differing from the import, repeated in the hand-off's notes after yours. The Ready notes' `mocked` is different: packages the import went without.

The generator's counts are a floor: bring each list to its page size and its ids, statuses and logos to the repository's.

## Realistic rows

With the data pass on, this replaces the "two or three realistic rows" and "5 to 25 rows" lines of `SKILL.md`, `authoring-contract.md` and `scaffolding.md`: show the product at its real size. Take each value from the first source that settles it, keeping its `path:line` for your report:

1. The prod profile, when `dessn.mocks/prod-profile.json` exists: it pins counts, IDs, statuses, flags and personas with sources; edit it rather than writing over it.
2. Schemas: OpenAPI and JSON Schema files (`format: uuid`, `enum`, `example`), GraphQL SDL (types, enums, scalars), generated types, and Prisma or Drizzle schemas (`@default(uuid())`, `cuid()`).
3. The app's label maps and filter options: status and badge maps, enums, constants.
4. Seeds, test factories, Storybook stories, MSW handlers, `mocks/` and `__fixtures__` directories, e2e fixtures, copied in as literals so they stay editable.
5. Page-size constants and query variables (`pageSize`, `PAGE_SIZE`, `limit`, `first`, `take`, `per_page`) in the list's component, hook or query.
6. ID helpers, and how the UI prints an id (truncated to N characters, behind a prefix).
7. Logo resolvers and committed asset folders (`public/img/**`, `assets/logos/**`): use the names the resolver maps.
8. Role and session gates (`isInternal`, `role ===`, org-type checks, nav config) and the flag call sites with their fallbacks.

<!-- Evidence for the row counts below (2026-10-16, NOYO prod parity phase 1: handbook/reports/2026-10-16-noyo-prod-parity.html,
     SYNTH.md C4, R8, R9): the line "Prefer two or three realistic rows" is one of the three paths SYNTH names for the data size.
     Result: 141 of 161 collections held exactly 3 rows (median list 3 rows against a median page of 50, pages of 20, 25, 50 and
     100 in code), 4 carriers where prod lists 159, invented IDs and statuses, and placeholder logos while the repo held 177.
     62% of the 258 mismatches were data written by hand. The text lives here, behind the data pass's switch, because the skills
     publish to every Library on a push. -->

- Rows: the list's page size (the constant or query variable its code uses), all of a real catalog listed in full, a secondary list's own limit. Totals, badges and "N results" are computed from the rows, so they agree.
- One identity per entity everywhere (the fixture ids in the frames' routes), coherent across collections, dates in a sensible order. List and detail read the same collection with the same IDs; a lookup uses the variable the operation declares.
- Statuses and categories from the app's enums, in a mix: a list of five or more rows shows the states its UI reacts to (a pending row's actions, a failed row's warning). IDs have the schema's format, print as the UI prints them, and no two look alike once truncated. IDs typed `Id<'table'>` travel as plain strings.
- Real-sounding names and companies, never field names or lorem ipsum. Images and logos: the assets the repository commits and the URLs the app already uses.

## What a pass starts from

- **The first checkpoint save** and `setup.pictures({})`. Each picture row's `content` holds facts, never a grade: `lists` (rows vs page size and pager), `empty` (0-row sections, empty-state texts), `filler` (placeholder strings), `repeated` (a name in half the rows, IDs colliding once truncated), `zeros`, `totals` (an on-screen count vs its rows), `images` (placeholders vs real assets), `ids` and `statuses` (printed shapes, badge texts). `content.before` is the previous version's. The note line counts them; `contentFile` holds the detail when facts were clipped.
- **The repository's sources**, in "Realistic rows" order.

## The plan

`setup.dataPlan({ surfaces?, maxSurfacesPerUnit? })` is free (no model call) and writes nothing in the repository. It answers `{ planId, base, units, unowned, profile, file, resultSchema }`: the plan's head; `file` holds the whole (under `/tmp/dessn-data-pass/`, outside the repository).

- A **unit** (`{ unitId, phase, title, surfaces, owns, reads, facts, brief }`) is an area of the app: frames that read together (settings, billing, a list and its detail) with the files and collections they read, at most `maxSurfacesPerUnit` frames (default 6). Each frame and file is in one unit, so no two units write the same file. Units come from frames, not collections: `issues`, `issues2`, `issues3` stay in one unit, and a data set every page reads is shared out. The plan's `notes` say which frames each owns. One more unit, `session`, owns session, personas and flags. All are `phase: 1`; none waits for another.
- `facts`: its frames' content facts, the planner's sources for its entities (`path:line`, a kind, an excerpt), the profile slice if any. `brief` is them as a data agent's starting text.
- `base` is the checkpoint commit. `unowned` lists files the plan could not give to any unit: yours.
- `profile` is `'present'`, `'inferred'` or `'absent'`: whether the profile pins the values.

A small app's three pages are quicker yourself; fifty-seven are what units are for.

## What most of the work is

Most of a pass's hours go to four things, each with the tool that shows it:

- **Personas wired end to end.** Each persona (internal, external) sees its pages through its session (cookies, claims, config) and flags (`data.look({ route, persona })`, `dessn profile check`, `data.analyze({ route })`), with one role wherever the app reads it (user, membership or organization, claims). The viewer switch (personas.mock.ts) writes it to the session row's user and org and to the signed-in user's own rows (users, people, profiles or members matching the session user's id, user id, email or full name); a "you" made otherwise (a constant `me`, a person with its own id) shows one role to all, which `dessn mock roles` names. A permission asked of the server (`capabilities.check`, `can`, `hasPermission`, a policy endpoint) is answered per role from the app's ACL or policy files, never `true` for all (that shows every persona the owner's pages); `dessn mock generate` does so where the code says (unread rules marked NOT INFERRED). `dessn mock check` and `data.check()` say `WARN permission-personas` when an answer is the same for all personas though roles differ, and name roles no persona holds.
- **Data that fits the API schema.** Every mock answers the shape its caller's type expects (fields, enums, nullability), IDs in the schema's format: `data.check()` compares; `data.sources({ kinds })` finds the schema; the `ids` and `statuses` facts show what the page prints.
- **One record given a full page of related rows.** A detail page's related lists hold the page size their query asks, for the opened record. Tools: the `lists` facts, `data.look`'s requests with each one's page size, `data.analyze` (rows per request, a lookup by an undeclared variable).
- **Links between records and badge counts that agree.** A list link opens a record that exists (same ID in the detail's collection); every badge, tab count and "N results" equals the rows it names: the `totals` facts, `data.analyze` (a list and its detail reading one collection).

## Doing it yourself

The work is the same whoever does it: read the unit's sources (`data.sources` for agents; `sandbox.grep`, `readFile`, `bash` for you), bring collections to the page size and the sources' IDs, statuses and assets, check with `dessn mock check` and the browser. Another unit's file is that unit's to change.

## Starting data agents

When `agents` offers the `data` type (the spawn flag lists it), start one agent per unit. `agents.spawn` returns at once; results and each page reported done arrive as notifications at your next step (their own turn if yours ended), so meanwhile do unowned pages, saves, pictures, reviewer verdicts. A big Library's `setup.dataPlan({})` may answer `{ planning }`: the plan comes as a `<setup_landed kind="dataPlan">` message, and `agents.spawn` waits for it.

```js
const plan = await setup.dataPlan({})
const ids = await Promise.all(plan.units.map(u =>
  agents.spawn({ subagent_type: 'data', name: u.unitId, description: u.title.slice(0, 40),
                 prompt: u.brief, schema: plan.resultSchema })))
// Each result arrives in this turn as a notification; meanwhile, the pages no unit owns.
return ids.map(a => a.id)
```

Notes:

- `u.brief` is complete; add a sentence for what you know beyond the plan (the page the customer cares most about, a gate you found).
- Start every unit at once: infra queues them, about five run at a time. A write to another unit's file is refused, naming the owner.
- `agents.wait(ids)` blocks until all are done: use it only with nothing else to do. `until: 'any'` returns at the first done, `until: 'progress'` also at the first page reported done; each entry is a result or `{ status: 'running', turn, progress }`. Act on what's done (save, look, send a fix) and wait again. Near a program's deadline, those still going read `backgrounded`: wait in a new program.
- A second `setup.dataPlan` remakes only what changed (`reused`), so re-planning after writes or for a few pages (`surfaces`) costs seconds.
- A data agent changes only its unit's files; a change needing a restart (a new `mock.module` redirect) or another unit's file goes in its result.
- Restart when needed, even with agents running: their calls wait and resume, writes kept; don't pause them (a paused agent ends with its unit unfinished).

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

- `parity`: what the agent claims it changed, with its source; one without a `path:line` was not found in the repository.
- `checks`: what it ran; unlisted is not run.
- `checks.disputed` is yours to judge. With a profile, a unit is done when its content-fact targets pass and each failing `profile check` is fixed or disputed with repository evidence (file:line, what the code says). About one failure in four is a false alarm (82% of defects caught at 75% precision): open each dispute's `path:line`; accept it when the code agrees, else `agents.send` the unit the check with what you read. `checks.profile` counts passed, fixed, disputed and still failing.
- `partial` with `reason: 'budget'` hit its budget backstop; `blocked` names what stopped it. Files stay as written either way.

After the pass:

1. Run `dessn mock check <appRoot>` over everything once.
2. Apply `needsOtherUnit` requests: small ones yourself, or `agents.send` them to the owning agent (it keeps its context).
3. Save, then `setup.pictures({})`: pictures and content facts, each beside the previous version's.
4. Per frame, compare the facts with `content.before` and look at the picture: page-size lists, schema-format IDs, a status mix and real logos are the point; a frame clean before and now blank, erroring or thinner is a regression.

## Reverting and re-sending

`setup.dataRevert({ unitId })` → `{ restored, removed }` restores the unit's owned files to `plan.base` and deletes files it created, touching no other unit's. Then re-send (`agents.send` naming the page and what it shows now), do the frame yourself, or leave it.

One frame worse and five better: re-send or fix, don't revert. Save again after any of these.

## The profile

`dessn.mocks/prod-profile.json` pins counts (page size and total), ID formats and displays, status mixes, logo maps, personas, flags per persona and frames, each with provenance. `setup.dataPlan` runs `dessn profile infer` (merging, keeping customer, exported and locked values) and puts each unit's slice, the source of truth, in its facts; the unit is done as in "Reading a result" (each failing `dessn profile check --surface <route> --live <preview URL>` fixed or disputed).

The session/personas/flags unit owns persona and flag mocks, writing two or more personas with `dessn profile personas --write`. A persona's view comes from its session, which Play cannot change (only the app's own controls, such as a role switcher), so after the pass a page another persona sees differently gets its own frame (a route selecting that session), from the profile's `surfaces[].personas`; one that looks the same needs none.

## What the customer must give

A value only the customer has (a flag's production value, a real total, a tenant's own records) is not guessed: it goes in `needsCustomer` with what it closes (`{ what: 'flag new_nav value in production', closes: 'Home and Settings nav' }`); meanwhile the mock carries the code's fallback or the profile's value. In a new customer's first setup put these in `setup.finish`'s `notes` (questions to the customer); otherwise in your answer.

## The daily sync

An update can change what the data should be (a page size, enum or label map, ID helper, logo map, fixture or seed, role gate or flag fallback in the changed files, or a response shape the mocks serve), leaving old counts, statuses or IDs. After `setup.pull`, when the diff touches any of those, a small pass fixes the frames it reaches:

- With the profile CLI (`dessn profile --help` answers): `dessn profile infer <appRoot>` (merging, as above), then `dessn profile check --all --live <the engine's preview URL>`; every failing frame, plus every frame whose files the pull changed, goes in one small pass.
- Without it, the frames in the update's list of affected frames.
- The generator's files on those frames join the pass. `dessn mock generate` mocks each request nothing answers (new code's, and older ones an engine fix now reaches); `--refresh-generated` rewrites its unedited files. Their rows come from types and lookup tables (`document-1` ids, text from field names, a table's keys as names, a tab counting 1768409100000): another business beside the world's. They carry a header `@dessn-generated sha256=` stamp matching the body; `dessn mock generate --refresh-generated --dry-run --route <route>` names each mock a route reads `unchanged` or `refreshed` (the generator's) or `kept` with the reason (edited: yours). Bring their frames to the world's entities, ids and counts, in the generated file or in your own mock answering the same requests from the world's collections (it answers first).
- An edit makes a generated file authored (its body no longer matches the stamp): `--refresh-generated` and engine regeneration leave it, and later generator fixes (a split verb, a repaired shape) no longer reach it. So regenerate first, then the world pass. The version before the pass keeps the generator's rows (`setup.restore({ version })`).
- Plan it with `setup.dataPlan({ surfaces })` over those frames; do it yourself or with data agents. Save, then compare `content` facts with `content.before`.

A pull that changed no list's component, query, schema, fixture, gate or flag, and left nothing new from the generator on the board's frames, needs none of this: say so.
