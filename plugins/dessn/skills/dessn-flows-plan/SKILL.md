---
name: dessn-flows-plan
description: Mapping a user flow or journey on the canvas as a flow board, laid out by the library's buildFlow in one call from a plan you write as data (the steps by lane, how each is reached, the arrows) - the steps in order under the page's heading, numbered and captioned, with arrows, notes and where people may get stuck. A step that is a saved Library page or state (reach { state }, its route) is placed as it is, with its saved picture and no browser - four saved pages with layout and arrows in 10–19 s; With no frame yet it makes step 1's on the person's page. Only steps no saved page shows (a click, a typed value, an error) are driven, on a few Chromes at once (14–27 in 16–45 s). Use when the person asks to map out, show or walk through a user flow, journey or storyboard (their main flow), or a feature's happy path with its edge cases, errors and empty states. Also a flow on the board (check its links, fix a step), read by canvas.flowOf and fixed in place. Not for a single page, one of its states, or variants of it.
---

# Flow boards from a plan

A flow board shows a product's real pages in the order a person meets them: the happy path in one row, left to right, routes they choose above, what the system does (waits, errors, dead ends, other ways in) below, each edge in its step's column; readable in a minute without the chat.

`buildFlow` treats a step by how it is reached:

- **A saved Library page or state** (`reach: { state: '/send' }`: route or state token) is placed as is, with the Library's picture (the build and route a `canvas.createFrame` copy gets), nothing driven: four make a whole board in 10–19 s, no browser (`createFrame` copies: 74 s turns).
- **A state no saved page shows** (`reach: { route, query?, actions? }`: a click, an open dialog, a form filled from its route, an error, an empty list) is driven and proven on a few Chromes at once: 14–27 states in 16–45 s.

It also lays out notes and the stuck list, checks the board, keeps the plan (§0) and reports what placed and failed.

A whole board is a few programs:

1. **Find the states** in one program (§1); for a main flow through saved pages `project.surfaces()` (name, route, what it shows, `via`: the page leading to it) is often enough.
2. **Write the plan** as data (§2) and run `buildFlow` on it in the next program:

   ```js
   const plan = { /* §2 */ }
   return await (await skills.module('dessn-flows-plan')).buildFlow(plan)                 // plan.root: the frame it starts from
   return await (await skills.module('dessn-flows-plan')).buildFlow(plan, { pageId })     // no frame yet: step 1's is made from the Library
   ```

   With no root and no `pageId`, `buildFlow` and `placeStoredFlow` put the board on the person's chat page (`home` in `canvas.listPages`), under any work there (§3, Where): another page only when they name or ask for one.

3. **Read its report** (§4): place what it couldn't, if you can make it show, in one program more.
4. **Reply** with the report.

A 14–27 step plan is 2–4k tokens (20–35 s), four saved pages a few hundred; by hand, 12–14 minutes.

## A flow already on the board

"This flow" on a board that has one (wrong links, fix a step, add a missing case) means the frames and arrows shown. `canvas.flowOf({ frameId })` (or `f.flow()`) reads it: frames in arrow order, each arrow's ends, label and starting element, the page's other flows, and `code`, how their code stands. The turn's facts say so for a frame the message points at ("a step of a flow of 4 frames …").

A flow runs the code it was made from: `code.older` names frames older than the Library's version, `code.repo` says when the Library trails the repository's branch, `code.note` gives the calls reading what changed (`lib.git` log and diff from a frame's `base.library` on `canvas.libraryCode()`, `repo.pull` for commits not in the Library yet). The question is about the app now: read what changed before checking a link in a frame's files, and say it (a route renamed, a link moved, a screen gone).

Fix the flow where it stands:

- a link going elsewhere now: `canvas.updateArrow({ id, to: <frame id>, label })` re-attaches its end;
- a step whose screen moved: `canvas.setRoute({ frameId, route })`, or update the frame's code (`await f.catchUp()` applies the Library's change by `git apply --3way`, or the diff by hand, after which Dessn reads it current; or `repo.pull` and a merge);
- a missing step: its frame beside the flow, `connect`ed in, then `canvas.arrangeFlow({ root: entry })`;
- a step gone: say so in a caption, or remove its frame and arrows, as asked.

`buildFlow` is for a flow not yet on the board.

## 0. A flow already stored

Journeys setup or earlier turns proved are kept: lanes of steps with route, actions, proof words and frozen state. `project.surfaces`' first page answers `flows` (name, entry, steps and what they show, `provenOn`, `current`: proven on the Library's build), `<stored_flows>` in the turn's facts names them when a flow is mentioned, `project.flows({ name })` reads one.

```js
return await (await skills.module('dessn-flows-plan')).placeStoredFlow('Checkout', { root: f.id })   // or { pageId } (left out: this thread's page) for a fresh entry frame
```

places one in a call: on its build (`current: true`) from frozen states, no Chrome, no plan; on another, each step driven again and frozen. A step it can't redrive (`needsHelper`, or an action only reachStates does) is left off, named in `stored.stale` and "Not shown". The report is `buildFlow`'s plus `stored` (`fromStates`, `replayed`, `stale`, `seconds`). A plan adding to a stored flow (its steps as `reach: { state }`, kept by §3, Again) is one `buildFlow`.

`buildFlow` keeps each proven plan (the steps that showed) as the project's flow named `plan.name` (else its title), which later turns find it by; report `flow` says what was kept.

## 1. Find the states, in one program

You have the selected frame (`canvas.frame(id)`, here `f`) and, from the message, its code's places (app root, route file, mocks, behaviours and switches, file:line). Run these together (`Promise.all`), returning what the plan needs:

| what | call | what it answers |
|---|---|---|
| The journey's pages | `f.nue.routes({ from: f.route })` (`include` picks `'links'`, `'params'`, `'text'`, `'switches'`, `'surfaces'`; all by default; `depth` in hops, default 6) | Pages the entry reaches by links, navigations, redirects: each link's `label`, `when`, file:line; query params read, values compared; `text`, headings proving a page; `switches` (options are states); saved pages per route. `more.next`: the rest; `cannotSee`: what code can't tell. Seconds to a minute: start first. |
| The ways on from an iOS screen | `(await skills.module('dessn-flows-plan')).waysOut(f, { route })` (default: the frame's route) | iOS has no engine routes. Opens the screen; `controls`, tappable controls by words ("Log in"; `preview.tap({ target: { text } })` follows one); `ways`, its Views' navigation calls in the code map, a few hops (how, View `to`, declared screen `toSurface`/`toRoute`, file:line); `switches` and options, each with the route opening the screen under it. `controls[].leadsTo.toRoute` / `ways[].toRoute` (and `screens`): the declared route a plan step opens, known before any tap. Seconds; run where the flow splits. On the web: `f.nue.routes`. |
| The Library's saved states | `project.surfaces({ query, limit: 50 })`, then `nextCursor` | Saved pages by name, route, group, with the route (and switch) reaching each: most of a large app's inventory (one: 67 onboarding states). `screenshotUrl` + `assets.read`: the picture. Wakes no sandbox. First page: `flows` (§0). |
| The mocks | `f.nue.mocks({ route })` | The route's data boundaries, which are mocked, the behaviours and switches read. |
| Code | `f.files.read([paths])`, `f.files.grep([patterns], options)` | Many files or patterns per call: guards, routers, form rules and errors, locale strings. |

- A whole app's answer spills to a file: filter in the program, return the rows the plan uses.
- **A proof** is words the state shows and its parent doesn't (a heading from `text`, an error or locale string from code, a link's label on its target page); safest a short printed phrase. Words never shown cost two loads and 8 s waits, then fail.
- **A page's name is the Library's label, not page text** ("Permissions" prints "Allow microphone access"): take words from `text` in `f.nue.routes`, the copy in code (a locale's "Email is required" prints "Required"), the saved picture. Proving by page names placed 4 of 20–22.
- **A state the mocks can't show yet** (an empty list, a failing save, loading): usually a `switches` option or saved route; else `plan.mocks` writes the switch before any load (conventions: the dessn-mocks skill). A file write answers its build's compile, runtime and type errors, so when the entry itself doesn't render, write its mocks in a program of their own first.
- **Don't load routes to see them** (an app boot, 2–15 s, each): plan from the inventory; `buildFlow` loads each state once and reports misses (§4).

## 2. The plan

```js
const plan = {
  root: '<frame id>',                  // the entry frame: step 1 when it shows that step at its own route (or a step says root: true);
                                       // none yet: buildFlow(plan, { pageId }) makes step 1's frame from the Library's page at its route
  title: 'From sign-in to the app', lede: '1–2 plain lines on whose journey it is and where it ends',
  // an audit of the flow: answer: 'the plain answer to what they asked', fixFirst: 'the one change to make first',
  lanes: [                             // lanes[0] is the happy path; the others in board order, top to bottom
    { name: 'Happy path', line: 'What most people do', steps: [
      { id: '1', name: 'Sign in', caption: 'What the person sees and can do', reach: { route: '/login' }, proof: 'Login or Sign Up' },
      { id: '2', name: 'Verify', caption: '…', reach: { route: '/login/verify', query: { email: 'maya@example.com' } }, proof: 'Verification code' },
    ] },
    { name: 'Held by the form', line: '…', steps: [
      { id: '1a', name: 'No email', edgeOf: '1', caption: '…', out: 'type an email',
        reach: { route: '/login', actions: [{ click: 'button[type=submit]' }] }, proof: 'Required', stuck: { words: 'Only "Required"', gloss: '…' } },
    ] },
    { name: 'Choices', above: true, steps: [/* … */] },      // a lane above the happy path
  ],
  arrows: [ { from: '1', to: '2', label: 'Continue' }, { from: '1', to: '1a', label: 'No email', color: 'gray', dashed: true } ],
  notShown: ['GitHub\'s own sign-in page (outside the product)'],
  mocks: [{ path: 'dessn.mocks/x.mock.ts', content: '…' }, { path: 'dessn.mocks/y.mock.ts', oldString: '…', newString: '…' }],   // written before any load
}
return await (await skills.module('dessn-flows-plan')).buildFlow(plan)
```

- **A step**: `id` and `name` (`{id} · {name}` at most 15 characters: the frame's name tag, the only place it's named), `caption` (1–2 lines quoting the page: the whole caption), `out` (its way out), `failure: true` (caption red), `reach`, `proof` (a string, or a list all of which must show), `edgeOf` (the step whose column it sits in), `stuck` (2–4 words, or `{ words, gloss, fix?, rank? }`: a numbered finding; `fix` the change that clears it, `rank` its fix-first place, 1 first, unranked in step order), `stub` (`'From 1 ·\nbad email'` or `{ text, color, dashed }`: a marker left of the page, unlabelled arrow in, for a branch with no free rail or another way in), `c` / `r` (column, row, by hand).
- **reach**: `state` (a state token or route, placed as is: a saved page, a stored flow's step on its build), or `route` (loaded and proven in a Chrome), `query` (an object or `a=1&b=2`, joined to the route, a hash route's too), `actions` in order: `{ click: selector | { selector?, text?, x?, y? } }`, `{ clickText: 'Continue' }`, `{ type: 'abc', into: selector }`, `{ clear: selector }`, `{ press: 'Enter' }`, `{ wait: 'words' }`, `{ evaluate: expression }`, `{ send: { method, params } }`; `optional: true` skips one with nothing to act on (a sometimes-dialog).
- **A step's state**, in the words an outside agent's Dessn skill has too:
<!-- dessn:flow-step-state -->
A step boots with what the app keeps in React state and its stores; a form library's own values (react-hook-form keeps them outside React's state) don't come back with a frozen state, so a step that shows a filled form starts the form with those values: its own initial values (`defaultValues`) read from a parameter of the step's route, written in the frame. A step that shows the form's own error on a value (a bad email) starts the same way, with that value, so pressing its submit shows the error in the form's words and keeps what was typed. A step after a save shows the saved row because the frame's mocks hold it (the create's mock adds the row the list reads, or the frame's own data has it), and one in flight (saving, sending) is the save's mock answering late (its `delay`), so the press shows the wait and then the result. A state pinned in code that its controls can't change (`open={true}`), or a screen drawn over the page whose buttons do nothing, plays as a picture. Placing a state frame presses its main action (a dialog's or a filled form's submit) as a person's Play would, and the frame answers what the press did (`pressed`); a step that shows a picture or doesn't move on leads the program's `problems` ("Still screen: …", "Step does not play on: …") with what holds instead.
<!-- /dessn:flow-step-state -->
  In a plan, a filled form step is `reach: { route, query: { firstName: 'Maya', … } }`, the form's `defaultValues` reading those parameters, the edit in `plan.mocks` (any root file, written before any load); a bad-value step is the same with that value and `actions: [{ click: <its submit> }]`. Values typed with `{ type }` and frozen show in a plain React form and a form library's fields, but the library's own values stay empty, so its Save says the fields are required; `placed` then says `plays: 'still'` and `pressed`.
- **Rows.** A lane takes the next rows down (up with `above: true`); its steps in one column stack. A step with no `c` or `edgeOf` sits a column right of the step an arrow comes from (else its lane's previous step).
- **Arrows**: `from` / `to` are step ids (START and END, at the first and last happy step, and stub arrows draw themselves). One changing rows is pinned unless it names `side` (or `fromSide` / `toSide`): to a step further right, out right and in left down the gap; further left, the reverse; same column, right at both ends, a rail in the gutter. Styles:

- Arrows are thin. Colour says **which path**, dash says **who moves the person**. No key: the label, in the product's words, says what happens.

  | Meaning | `color` | `dashed` | Label |
  |---|---|---|---|
  | Person acts on the happy path | `ink` | no | the control's on-screen words |
  | Happy path moves on by itself ("Payment clears") | `ink` | yes | the event |
  | A route the person chooses (hand-off, detour, setup) | `blue` | no | the control's words |
  | Way in from an entry marker (invite email, link) | `blue` | no | none: the marker names it |
  | System holds or redirects: a wait, empty state, rule, policy | `gray` | yes | the condition |
  | A failure or refusal the product handles | `red` | yes | the condition |
  | Way back (Retry, Back, Connect another) | `gray` | no | the control's words |

## 3. What buildFlow does, and what it costs

- **Drive.** Each step once, on six Chromes of the program's own (`browsers.create`; fewer if `browsers.list` gives less room, `room.chromes`; `concurrency` up to eight, though eight on a sandbox halved `goto` speed), one tab each, `goto({ url, seed: true })` starting each state from the mock seed. First load boots the app (5–12 s), later `goto`s 2–6 s. A tab on a step's page, untouched, takes it with no load (same address, or same document with the hash moved). Happy path first; the first lane uses the root frame's page (warmed at turn start), returned to the root's route after. A Chrome Browser Run refuses for its rate limit (`rate_limited`, account-wide, once for minutes) retries after 2, 4, 8, 16 s while lanes with a Chrome take its step, then stops; an untaken step fails as "rate limited" (`rateLimited`: the waits).
- **Prove.** After the actions, one read-only `page.evaluate` waits for every proof word to be visible (not in a layer fading in, under an overlay or the page before; 8 s at most unless `proofTimeoutMs`; then faint words pass, covered ones wait as long again, then fail naming what covers them; an unreachable page answers by `page.snapshot({ until })`). A miss is redriven once from a fresh load, then goes in `failed` (§4) and "Not shown". Nothing sleeps.
- **Freeze.** A step reached by actions is frozen with `page.stateSnapshot({ proof })`, its frame booting that moment; a route-reached step is placed at its route (`freeze: 'all'` freezes all). Filed at once; a page not showing the proof as it freezes makes no frame (`failed`). What a snapshot can't hold (a passing toast, a module variable, a canvas) is named (`frozen.cantHold`, `cantHold` in the answer) and missing from the frame: when that is the moment, reach it by a route or query the app reads, a mock switch or a store seed.
- **Place.** Each lane goes up in batches as steps land (three at a time, the rest when done): frames and captions in one `root.explodeStates` (pressing each state's main action, a dialog's or filled form's submit, on its own page as Play would: `pressed` on the step's `placed` entry, `problems` for one that doesn't move on), heading, stubs and stuck discs in one `canvas.createHtmlAll`, then arrows with both ends up in one `canvas.connectAll`. Title, "Where people may get stuck" and "Not shown" go up first, 600 above the top row, corrected at the end for what didn't go up.
- **Where.** The grid starts at the root as step 1; if it would cover something (another board, or the root when step 1 isn't it), it goes under it, step 1 a new frame at the root's route. `plan.x` / `plan.y` place step 1. Report `at`: which (`from: 'root' | 'heading' | 'clear' | 'plan' | 'earlier'`) and why; `board`: its box and node ids, for one `canvas.updateNodes` to move it all (arrows follow). A heading over the root (a text note of 100 px type or more ending at most 2600 above it) or the note `plan.title` names by its words is kept: no title is drawn, the board goes 600 under it or 180 inside its section's top, whichever is lower (root moved there as step 1; other lanes' heads over their rows; lede and Not shown 320 under the bottom captions; START and END only with `plan.start: true`), report `title` naming it. `plan.title: false`: no title anywhere. There `stuck` findings are numbered notes by that heading, above the board (right of it within the page's first 4,400 px, else under it; no discs), as Getting Started's examples want (report `stuck`).
- **Again.** A page holding this plan's board (its title note in the gutter, or its steps' frames on its grid) gets it finished in place: frames there stay undriven (`kept`), missing steps are driven into their slots, changed notes rewritten, dropped steps' nodes `removed`. `plan.redo: ['3', '5a']` (or `'all'`) redrives those and repoints their frames (`redone`; `unpointed` if not). After fixing a mock or reach, rerun; nothing to delete.
- **Check.** One read of arrows and frames: `clash` and `noWayIn` (§4).
- **Report.** `{ placed (a count), of, frames: [{ id, frame, by }] (each step's frame), failed: [{ id, why, seen?, missing?, headings?, controls?, near? }], unchecked?: [{ id, why }], arrows, notes, chromes, chromesAsked?, room?, rateLimited?, checks, clashes?, noWayInSteps?, crossing?, namesCutAtFit?, at, title?, board, kept?, redone?, removed?, unpointed?, seconds: { total, marks,
  wall, summed }, lanes }`. A refused freeze (a fresh load lacks it) is in `failed`; `unchecked`: frozen frames whose check ran behind (Dessn's capture check restores them; a miss is told to you). `wall`: time some call of that kind was in flight; `summed`: call-seconds / calls.

## 4. After buildFlow

- **`failed`** (already under "Not shown"): `{ id, why, seen }`, `seen` the page text's start, and what showed instead: `missing` (proof words never shown), `headings` (visible, an open dialog's first, then the main content's), `controls` (buttons, links, tabs, labels, same order), `near` (per missing word, page lines sharing a word, any case: `{ 'Email is required': ['Required'] }`). If the state was there in other words, or the reach was fixably wrong, fix the plan (or mock) and rerun (§3, Again: it places the rest and rewrites "Not shown"). Otherwise "Not shown" is the truth, with why.
- **`checks`**: `clash`, rails stacking labels; `noWayIn`, pages no arrow reaches; `crossing`, arrows whose centre-to-centre line passes over another frame (report `crossing` names each and what it passes: a skipped step, which the canvas can only route round, over name tags or under captions). `clashes` gives each pair (both arrows' ids, ends, labels, what they share), `noWayInSteps` each unreached frame (id, name). All 0 is clean. They read the board as `buildFlow` left it: after moving things, rerun the plan (§3, Again). Canvas writes answer `layoutWarnings` on meeting labels and lines. `canvas.viewBoard` (5–19 s) shows the person's view.
- **`namesCutAtFit`** (`{ fits, names, why }`): name tags cut at fit (11 px on screen, stopped at the frame's width: about `fits` characters of "{id} · {name}"); shorten them.
- **The board's type** is sized for you: title, lede, lane heads, header lists and START/END to read at fit; captions with their row in view, as captionFrame sets them (48 to 64 under desktop frames, about 20 to 24 under phones).
- **The report** to the person, briefly:
  - the pages by row, counted from the report or `listNodes`;
  - how to reproduce each (route, parameter or token);
  - the "Not shown" states, and why;
  - what you assumed, and any product bug you noticed.

## 2. Completeness: what belongs on the board

The journey includes every way into and out of it. The code lists the ways on (`f.nue.routes` on the web, `waysOut` on iOS, §1, plus the mock switches); each branch and switch option is a route. An ask for the flow ("show me our onboarding", "map the checkout") wants each as a lane; "Not shown" is for a branch you tried and could not reach (a camera, a provider's page, a mock with no answer), with why: ways out parked there get asked for as rows. Tick this off against the board before replying, for every step:

- **Every branch of every router and guard** on the path (after sign-in, onboarding, invite link), **including the default one** (a returning user with a workspace): its pages, or a "Not shown" line.
- **Ways in:** signed out, invite, deep or email link, returning user, joining another's account. A state only a link reaches (stale link, not-found page) starts from its own "From a link" marker, not a happy-path page.
- **Waits and empty states:** a slow job, pending approval, first run with no data. Each kind the person names (empty, error, wait) appears by that word in a page name, lane head or "Not shown" line ("8 · Empty home").
- **Failures of every writing action** (create, save, send, share, generate, import, pay), as the product shows them, and **everything that blocks the final action**: a missing connection, ownership or role, a feature flag, required fields, a limit.
- **Permission and role variants** that look different (read-only viewer): a frame each.
- **Steps outside the product** (sign-in provider, payment page, app install, email): the return, its failure, what others see. Another person's part starts from a marker naming how they enter ("Invite email opened"), then their first page, never off the sender's.
- **Ways out:** each edge page's recovery (Retry, Back, Connect another), and where a request leads ("Request sent").
- **Every checkpoint between an action and its result** (draft, scheduled, sent): the state really created, per the status or flag its code sets.

Merge look-alikes; skip hover-only or momentary states unless the flow needs them. A flow can hold several journeys (an admin configuring billing beside the person who pays); "entire", "every" or "all" usually wants them on one board, each in its own named lanes of the same plan: same Chromes, same call, about a second per state and a few plan lines each, where offering it at the end costs another turn. A journey starting elsewhere (a public link, an email) enters from its own marker (`stub`) on the same board.


## 5. Truth

- **A frame keeps its slot and its caption gets a body only after its proof shows** (§6); until then its name tag names it. A skeleton, spinner, the parent page or another record is not the state.
- **Captions claim only what the frame shows** (words, people, counts, status); what code says but the screen doesn't goes in the report.
- **Keep one object through the whole journey:** the same account, record, meeting or dataset at every step, hand-offs and the recipient's view too. Never swap in a record because it has the later state; mock it on the same one. What the person types or creates is what later steps show (their household, not the sample's): such a step goes on from the one that made it (iOS: `reach: { taps }`).
- **No end-state marker before the step that makes it** (a "Shared" badge before Share).
- **What you can't render goes under "Not shown"**, never onto a look-alike.
- **What `dessn.mocks/` says is the preview's, not the real service's.** Its files are Dessn's stand-in data (from Library setup or an agent since): what one returns (a budget of "0", an empty list, a switch's error) is the preview's, not the real API's. A finding rests on the app's code (a guard, a form rule, a label read from the wrong field) or on what a page showed; one that needs a mock's value says in its gloss that the value is the preview's and what the real service would have to send ("with a lifetime budget of "0", as the preview's campaign has, the label reads lifetime"). The board reads code and pages, never analytics or recordings: it lists what can stop someone, not how many.
- The report matches the board: count frames with `listNodes`, don't recall them.

## iOS apps

An iOS frame has no page to drive: the plan says `platform: 'ios'` and gives each step's screen. The layout is the web's (lanes, rows, START/END, stubs, findings, Not shown, arrow sides, the clash, crossing and way-in checks) on a phone's grid: a 480 gutter for arrow labels, a 700 band under each row, gutters and title at half the desktop's, phone-size captions.

- **Ways on**: `waysOut(f, { route })` (§1).
- **Open each step at its route, unless it shows what an earlier step made.** A step a declared screen or launch state shows is `reach: { route }`: opened straight there (four at a time, ~4 s each), booting from the Library's sample data, not what was typed. A step showing what an earlier one typed or made (a household named, a member added) is `reach: { taps }` with no route: `buildFlow` plays the lane in one preview, the previous screen still running, freezing each step with its typed words and the mocks' kept rows (a frozen state holds the mock store). Write words as typed: `taps: ['Household name', { type: 'Rivera Family' }, 'Next']`. A lane's first step gives the start, a declared route on the journey's starting switch (a new account's `newcomer`, not `empty`), later steps only taps: a lane of six is one call. By hand (a program and `stateSnapshot` per step) a board took 12-22 minutes.
- **A switch's branches by route.** Each mock switch option is a route (`waysOut`'s `switches[].options[].route`, or the screen's route plus `&dessn_switch=<name>:<option>`) booting in that pick. Its first open is a launch (saved images hold the default picks: 10-30 s), so take each branch once and keep it: a frame on its route pictures itself, a `stateSnapshot` on the way reopens in ~7 s. `preview.setSwitches` changes only the running preview, never a saved image, so after it each open of that screen relaunches and replays it (27-29 s each).
- **The screens.** Declared screens are the Library pages (`project.surfaces`: each item's `route`) and `.dessn/code-map.json`'s `routes` (`{ surface, label, route, views }`); its `transitions` (`{ from, how, to, at, toSurface?, toRoute?, fromScreen? }`) are every navigation call, its View (in a router or view model, `fromScreen` is the calling View) and where it goes.
- **A step's screen**, one of:
  - `reach: { route }`: a declared screen's route (`/?DessnLabSession=personal&dessn.steps=request`) or a launch-state route (`/?-dessn-state=add`), opened on the root's preview (`preview.open({ route })`), placed and proven there. A path whose step or launch state no screen declares opens the path's first screen (`routeNote`): placed, `unproven` unless its frame shows its `proof`. A route no screen declares (`NO_SCREEN`) is a stub at its slot listing the app's screens, in `failed` with all of them.
  - `reach: { taps: [{ x, y } | { target: { text } } | 'Label' | { type: 'words', keys?, target?, submit? }], route? | surface? | from? }`: what a person does, run once the routes are open. `{ type }` types into the field the previous tap focused (or `target`'s), as `preview.type` does: `keys` first (`'delete'` clears a field's default text one character each, `'dismiss'` hides the keyboard), `submit: true` presses return. They start fresh on a `route` or `surface`, from launch with `from: 'launch'`, else from the lane's previous step. The tap's certificate names the declared screen it settled on; the step is frozen there (`stateSnapshot`), named for it if unnamed, its arrow in labelled `tap.text` if unlabelled (none in: one from the step tapped on). An unopened screen is found by opening code-map screens sharing a word with it; if none match, a stub says so (`unproven`). The report's `taps` gives `wentOnFrom` per step.
  - `frame: '<node id>'`: a frame on this page or a screen's picture note, moved to its slot, named `{id} · {name}` (a frame), captioned, joined by arrows, not driven; give it without captions or arrows of its own.
  - `reach: { state }`: a captured state's link, placed as it is.
- **Arrows from the code map.** With no plan arrows (or `codeMap: true`), one per transition between two plan screens: from the screen whose views hold `from`, else `fromScreen`, else the first of `fromScreens` that is a step, to `toSurface`, labelled `how`. `codeMap.fromScreen` counts starts: `direct` (the View calls it) or weaker `holds` (it holds the type that does; its `arrows` line says so). `codeMap.noStart` counts calls into plan screens from no step: draw those. `codeMap: false`: off.
- **Proofs.** `proof` is read on the route's open, or off the frame's screen: each word must be a layer's text or label (`preview.tree`), so words drawn in a picture can't prove; use printed words or no `proof`. `proven` lists steps whose words showed; `unproven` frames whose screen lacks them (with what it `shows`), opened another screen (`routeNote`), or whose taps reached none declared: fix the plan and rerun (§3, Again). `proofsUnchecked`: frames whose screen could not be read, and why.
- **The report** adds `platform: 'ios'`, `screens` (`id=surface`; `id≈surface` for a launch state over it), `taps` (what each hit, where it settled), `stubs`, `codeMap`, `given` (steps from the plan's frames).

```js
const plan = {
  root: '<the Home frame>', platform: 'ios', title: 'Request money, from Get paid to Sent',
  lanes: [{ name: 'Happy path', steps: [
    { id: '1', name: 'Get paid', caption: '…', reach: { route: '/?DessnLabSession=personal&dessn.steps=get-paid' }, proof: 'Get paid' },
    { id: '2', name: 'Amount', caption: '…', reach: { route: '/?DessnLabSession=personal&dessn.steps=get-paid', taps: ['Layla'] } },
    { id: '3', name: 'Amount set', caption: '…', frame: '<a frame or picture note of this page>' },
  ] }],
  arrows: [{ from: '1', to: '2' }, { from: '2', to: '3', label: 'Type 150' }], // 1 → 2 is labelled with what the tap hit
}
```
