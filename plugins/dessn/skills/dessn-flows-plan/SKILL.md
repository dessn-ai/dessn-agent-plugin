---
name: dessn-flows-plan
description: Mapping a user flow or journey on the canvas as a flow board, laid out by the library's buildFlow in one call from a plan you write as data (the steps by lane, how each is reached, the arrows) - the steps in order under the page's heading, numbered and captioned, with arrows, notes and where people may get stuck. A step that is a saved Library page or state (reach { state }, its route) is placed as it is, with its saved picture and no browser - four saved pages with layout and arrows in 10–19 s; With no frame yet it makes step 1's on the person's page. Only steps no saved page shows (a click, a typed value, an error) are driven, on a few Chromes at once (14–27 in 16–45 s). Use when the person asks to map out, show or walk through a user flow, journey or storyboard (their main flow), or a feature's happy path with its edge cases, errors and empty states. Also a flow on the board (check its links, fix a step), read by canvas.flowOf and fixed in place. Not for a single page, one of its states, or variants of it.
---

# Flow boards from a plan

A flow board shows a product's real pages in the order a person moves through them: the happy path in one row, left to
right, routes the person chooses above it, what the system does (waits, errors, dead ends, other ways in) below it, each
edge in the column of the step where it happens. Someone who never saw the chat understands it in a minute.

What `buildFlow` does with each step depends on how the step is reached:

- **A saved Library page or state** (`reach: { state: '/send' }`: its route, or its state token) is placed as it is: the
  frame shows the Library's own picture of that page (the same build and route a `canvas.createFrame` copy of it gets), and
  nothing is driven. On a customer's app (prod, 11-11) four saved pages went up as a whole board, the frames, captions, arrows and
  layout under the page's heading, in 10–19 s with no browser; copying the same four with `createFrame` took 5–15 s for
  the bare frames, then more programs for the arrows and notes (74 s turns).
- **A state no saved page shows** (`reach: { route, query?, actions? }`: a click, an open dialog, a form filled from its route,
  an error, an empty list) is driven and proven in the page, on a few Chromes at once: 14–27 such states in 16–45 s.

It also lays out the notes and the stuck list, checks the board (arrows that clash, steps with no way in), keeps the plan as
the project's flow where the project keeps flows (§0), and answers what it placed and what failed.

A whole board is a few programs:

1. **Find the states** in one program that asks every source at once (§1). When the person wants the main flow through
   pages the Library already holds, `project.surfaces()` (each page's name, route, what it shows and which page leads to
   it, `via`) is often all you need.
2. **Write the plan** as data (§2) and run `buildFlow` on it in the next program:

   ```js
   const plan = { /* §2 */ }
   return await (await skills.module('dessn-flows-plan')).buildFlow(plan)                 // plan.root: the frame it starts from
   return await (await skills.module('dessn-flows-plan')).buildFlow(plan, { pageId })     // no frame yet: step 1's is made from the Library
   ```

   The board goes on the page the person is chatting on (this thread's page, `home` in `canvas.listPages`): that is where they
   look for it. With no root and no `pageId`, `buildFlow` and `placeStoredFlow` put it there. A page that already holds work takes
   it too: the board goes under what is there (§3, Where). Another page is for when they name one or ask for a new one.

3. **Read its report** (§4): place what it couldn't, if you can make it show, in one more program.
4. **Reply** with the report.

What it costs: the model writes a plan of 14–27 steps in 2–4k tokens (20–35 s), four saved pages in a few hundred. The same
boards built by hand took 12–14 minutes: reading code one file per step, loading routes only to see what they show, placing
and captioning frame by frame, then loading every state a second time to check it.

## A flow already on the board

A person who asks about "this flow" or "the flow" on a board that already has one (find its wrong links, fix a step, add the
case it misses) means the frames and arrows they are looking at. `canvas.flowOf({ frameId })` (or `f.flow()`) reads it in one
call: its frames in the order its arrows run, each arrow with its ends, label and the element it starts at, the page's other
flows (so you know which one they are in), and `code`, how those frames' code stands now. The turn's facts say the same for a
frame the message points at ("a step of a flow of 4 frames …").

A flow made days ago runs the code it was made from. `code.older` names the frames whose base is older than the Library's
current version, and `code.repo` says when the Library itself is behind the repository's branch; `code.note` gives the calls
that read what changed (`lib.git` log and diff from a frame's `base.library` on `canvas.libraryCode()`, `repo.pull` for commits
not in the Library yet). Checking a link against a frame's own files then checks the old code: read what changed first, and
say it (a route renamed, a link that now goes elsewhere, a screen gone). Their question is about the app as it is now.

The flow is fixed where it stands, so the person sees the one they asked about change:

- a link that goes elsewhere now: `canvas.updateArrow({ id, to: <frame id>, label })` re-attaches its end and keeps the arrow;
- a step whose screen moved: `canvas.setRoute({ frameId, route })`, or the frame brought up to the current code
  (`await f.catchUp()` applies the Library's change in it with `git apply --3way`; the same diff applied by hand works too.
  Once the frame holds the change, Dessn reads it current; or `repo.pull` and a merge);
- a step the flow lacks: a frame of it beside the flow, `connect`ed in, then `canvas.arrangeFlow({ root: entry })`;
- a step that no longer exists: say so on the board (a caption) or remove its frame and arrows, as they asked.

`buildFlow` lays a new board; it is for a flow the board does not have yet.

## 0. A flow already stored

A journey setup or an earlier turn walked and proved is kept for the project: its lanes of steps, each with its route, the actions
that reach it, the words that prove it and the state it was frozen at. Where a project has them, `project.surfaces`' first page
answers `flows` (each one's name, entry, steps with what their screens show, `provenOn`, and `current`: proven on the build the
Library runs now), the turn's facts name them in `<stored_flows>` when the message talks of a flow, and `project.flows({ name })`
reads one whole.

```js
return await (await skills.module('dessn-flows-plan')).placeStoredFlow('Checkout', { root: f.id })   // or { pageId } (left out: this thread's page) for a fresh entry frame
```

places one in a call: on its build (`current: true`) each frame goes up from its frozen state with no Chrome and no plan to
write (a plan is 2–4k tokens and its drive 16–45 s); on another build each step is driven again from its actions and
frozen, as `buildFlow` does. A step it can't drive again (`needsHelper`, or an action only reachStates does) is left off, and the
report's `stored.stale` and the board's "Not shown" name it. The report is `buildFlow`'s, with `stored` (`fromStates`, `replayed`,
`stale`, `seconds`). A stored flow that is part of what the person asked is a start: a plan that adds to it (its steps as
`reach: { state }`, the report's frames kept in place by §3, Again) is still one `buildFlow`.

`buildFlow` keeps each plan it proves as the project's flow, named `plan.name` (else its title), with the steps that showed;
`plan.name` is what a later turn finds it by ("Checkout", "Invite a teammate"). Its report's `flow` says what was kept.

## 1. Find the states, in one program

You start with the frame the person selected (`canvas.frame(id)`, here `f`) and, in their message, where its page's
code is: the app root, the route's file, its mock files, behaviours and switches with file:line. These calls answer the
rest; none depends on another, so one program runs them together (`Promise.all`) and returns what the plan needs:

| what | call | what it answers |
|---|---|---|
| The journey's pages | `f.nue.routes({ from: f.route })` (`include` picks `'links'`, `'params'`, `'text'`, `'switches'`, `'surfaces'`; all by default; `depth` in hops, default 6) | Each page the entry reaches by the links, navigations and redirects its code writes: each link's `label`, its condition (`when`) and file:line; the query parameters each page reads and the values compared; `text`, the headings that prove a page is showing; `switches`, the mock switches (each option is a state); the Library's saved pages on each route. `more.next` is the call for the rest; `cannotSee` says what a code read can't tell. It is worked out in the sandbox: seconds on a small app, up to about a minute on a big one, so start it first. |
| The ways on from an iOS screen | `(await skills.module('dessn-flows-plan')).waysOut(f, { route })` (default: the frame's route) | An iOS app has no engine routes. This opens the screen at its route and answers `controls`, every control on it a person can tap, by its words ("Personal", "Log in"; `preview.tap({ target: { text } })` follows one); `ways`, the navigation calls the screen's own Views make in the code map, followed a few hops (how, the View it shows `to`, the declared screen `toSurface`/`toRoute` where one shows it, file:line); and `switches`, the mock switches with their options (a new number and a known one), each with the route that opens the screen under it. Where a declared screen shows where a control or a way leads, `leadsTo.toRoute` / `toRoute` (and `screens`) name its route: a plan step opens there directly. A few seconds. Run it on each screen where the flow can split. On the web it answers `f.nue.routes`. |
| The Library's saved states | `project.surfaces({ query, limit: 50 })`, then `nextCursor` | Pages setup already saved, by name, route and group, with the route (and switch) that reaches each. On a large app this is most of the inventory (one meeting-notes app had 67 onboarding states, each with its switch). `screenshotUrl` with `assets.read` shows its saved picture. It wakes no sandbox. Where the project has stored flows, its first page also answers `flows` (§0). |
| The mocks | `f.nue.mocks({ route })` | The route's data boundaries, which are mocked, and the behaviours and switches the mocks read. |
| Code | `f.files.read([paths])`, `f.files.grep([patterns], options)` | Many files or patterns in one call, in order: the guards and routers, the form rules and their error messages, the locale strings. |

- An answer the size of a whole app (every route and every mock) spills to a file and has to be grepped (one was 710 KB),
  so filter in the program and return the rows the plan uses.
- **A proof** is words the state shows and its parent doesn't: a heading from the inventory's `text`, an error message or a
  locale string from the code, a link's label on the page it leads to. `buildFlow` waits up to 8 s in the page for it;
  words the page never shows cost two loads and two waits, and the step comes back in `failed` with what the page showed
  instead. A short phrase, as the page prints it, is the safest.
- **A page's name is the Library's label for it, not text on its page.** Setup names a saved state for the designers
  ("Permissions", "Referral", "Email check"); the page itself prints its own words ("Allow microphone access"). The words
  a state shows are in its route's `text` from `f.nue.routes`, in the route's own copy in code (its component and the
  strings it renders: one sign-in form's locale file says "Email is required" where the field prints "Required"), and in
  the page's saved picture (`screenshotUrl`, read with `assets.read`). On one meeting-notes app, three plans of six
  proved states by their page names; the first build placed 4 of 20–22 and each rebuild cost 60–120 s.
- **A state the mocks can't show yet** (an empty list, a failing save, a loading state): the inventory's `switches` or a
  saved page's route usually reach it. Where none does, `plan.mocks` writes the switch before any page loads (the
  dessn-mocks skill has the conventions). A file write on a frame answers the build it caused (compile, runtime and type
  errors), so when the entry itself doesn't render, write its mocks in a program of their own first and read that answer.
- **Loading a route only to see what it shows** costs a full app boot (2–15 s) per route. `buildFlow` loads each state
  once and reports what any page that didn't show its proof showed instead, so you can plan from the inventory and fix
  only what comes back.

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

- **A step**: `id` and `name` (`{id} · {name}` at most 15 characters: its frame's name tag, the one place the step is named),
  `caption` (1–2 lines quoting the page's own words: the caption under the frame is this alone), `out` (its way out),
  `failure: true` (its caption red), `reach`, `proof` (words this state shows and its parent doesn't; a string or
  a list that must all show), `edgeOf` (the step whose column it sits in), `stuck` (2–4 words, or `{ words, gloss, fix?, rank? }`: a finding,
  numbered on the board; `fix` is the change that clears it, `rank` its place in what to fix first, 1 the first; unranked
  findings keep the steps' order), `stub` (`'From 1 ·\nbad email'` or `{ text, color, dashed }`: a marker left of the page with an
  unlabelled arrow in, for a branch with no free rail or another way in), `c` / `r` (its column and row, to place it by hand).
- **reach**: `state` (a state token or a route, placed as it is with nothing driven: a saved Library page by its route, a
  stored flow's step on its build), or `route` (loaded and proven in a Chrome), `query` (an object or `a=1&b=2`, joined to the route, a hash route's too), `actions` in order:
  `{ click: selector | { selector?, text?, x?, y? } }`, `{ clickText: 'Continue' }`, `{ type: 'abc', into: selector }`,
  `{ clear: selector }`, `{ press: 'Enter' }`, `{ wait: 'words' }`, `{ evaluate: expression }`, `{ send: { method, params } }`;
  `optional: true` on one passes over it when there is nothing to act on (a dialog that shows only some of the time).
- **A step's state**, in the words an outside agent's Dessn skill has too:
<!-- dessn:flow-step-state -->
A step boots with what the app keeps in React state and its stores; a form library's own values (react-hook-form keeps them outside React's state) don't come back with a frozen state, so a step that shows a filled form starts the form with those values: its own initial values (`defaultValues`) read from a parameter of the step's route, written in the frame. A step that shows the form's own error on a value (a bad email) starts the same way, with that value, so pressing its submit shows the error in the form's words and keeps what was typed. A step after a save shows the saved row because the frame's mocks hold it (the create's mock adds the row the list reads, or the frame's own data has it), and one in flight (saving, sending) is the save's mock answering late (its `delay`), so the press shows the wait and then the result. A state pinned in code that its controls can't change (`open={true}`), or a screen drawn over the page whose buttons do nothing, plays as a picture. Placing a state frame presses its main action (a dialog's or a filled form's submit) as a person's Play would, and the frame answers what the press did (`pressed`); a step that shows a picture or doesn't move on leads the program's `problems` ("Still screen: …", "Step does not play on: …") with what holds instead.
<!-- /dessn:flow-step-state -->
  In a plan, a filled form step is `reach: { route, query: { firstName: 'Maya', … } }` with the form's `defaultValues` reading
  those parameters, the edit in `plan.mocks` (any of the root's files, written before any page loads); a bad-value step is the
  same route and query with that value and `actions: [{ click: <its submit> }]`. Values typed with `{ type }` and frozen come
  back in a plain React form and show in a form library's fields, but that library's own values are empty, so its Save says
  the fields are required. The report's `placed` says `plays: 'still'` and `pressed` (what the press did) on such a step.
- **Rows.** A lane takes the next rows down (or up, with `above: true`); two steps of one lane in the same column stack.
  A step with no `c` or `edgeOf` sits one column right of the step an arrow leads into it from (else of its lane's step
  before it), so a branch carries on right of where it leaves the path.
- **Arrows**: `from` / `to` are step ids (START and END are drawn to the first and last happy step by themselves, and a stub's
  arrow by itself). An arrow that changes rows is pinned unless it names `side` (or `fromSide` / `toSide`): to a step further right it
  leaves by the right and comes in by the left, down the gap between; to one further left the other way; in the same
  column by the right at both ends, a rail in the gutter. Styles:

- Arrows are thin. Colour says **which path**, dash says **who moves the person**. The board has no key: an arrow's label is the only words it carries, so it says what happens in the product's words.

  | Meaning | `color` | `dashed` | Label |
  |---|---|---|---|
  | The person acts on the happy path | `ink` | no | the control's on-screen words |
  | The happy path moves on by itself ("Payment clears") | `ink` | yes | the event |
  | A route the person chooses (hand-off, detour, setup) | `blue` | no | the control's words |
  | A way in from an entry marker (an invite email, a link) | `blue` | no | none: the marker names it |
  | The system holds or redirects them: a wait, an empty state, a rule, a policy | `gray` | yes | the condition |
  | A failure or refusal the product handles | `red` | yes | the condition |
  | A way back (Retry, Back, Connect another) | `gray` | no | the control's words |

## 3. What buildFlow does, and what it costs

- **Drive.** Every step is reached once, on six Chromes of the program's own (`browsers.create`; fewer when `browsers.list`
  says the account has room for fewer, `room.chromes`; `concurrency` asks for up to eight, though eight loading one sandbox at
  once made each `goto` twice as slow on one app), each keeping one tab and moving it with `goto({ url, seed: true })`, so each
  state starts from the mock seed. A Chrome's first load boots the app (5–12 s); each later `goto` 2–6 s. A tab that already shows
  a step's page untouched takes it without a load: the same address as is, the same document under another hash by moving the
  hash in the page. The first lane starts on the root frame's own page (warmed as the turn starts) and puts it back on the
  root's route at the end. The happy path is driven first. A Chrome Browser Run refuses for its rate limit (`rate_limited`,
  account-wide, once for minutes) waits 2, 4, 8, then 16 s before each next try while the lanes that have a Chrome take its
  step; past that it stops, and a step none took comes back in `failed` as "rate limited" (`rateLimited` lists the waits).
- **Prove.** After the actions, one read-only `page.evaluate` waits in the page until every proof word is in its text and drawn
  where a person sees them (a layer still fading in is not yet, nor words under something drawn over them, an overlay or the page
  before; 8 s at most unless `proofTimeoutMs`, words still faint then pass, words still covered wait once more as long, then did not
  show and `failed` says what lies over them; a page it can't reach answers by `page.snapshot({ until })`). A step whose proof did not show is driven once more from a fresh load, then reported in `failed`
  with what the page showed instead (`seen`), and listed under "Not shown" on the board. Nothing sleeps.
- **Freeze.** A step reached by actions is frozen with `page.stateSnapshot({ proof })` and its frame boots that moment; a step its
  route reaches is placed at that route (`freeze: 'all'` freezes every step). The freeze files the state at once; a page that does
  not show the step's proof as it freezes is no frame (the step is in `failed` with that why). What the snapshot can't hold (a toast
  an action put up and takes down, a value kept in a module variable, a canvas) is named on the step (`frozen.cantHold`, and
  `cantHold` in the answer): its frame shows the moment without it, so when that is the moment, reach it another way (a route or
  query the app reads, a mock switch, a store seed) and plan it again.
- **Place.** Each lane goes up in batches as its steps land (three at a time, and the rest once it is done): frames with their
  captions in one `root.explodeStates` (which presses each state's main action, a dialog's or a filled form's submit, on a page
  of its own as Play would: `pressed` on the step's `placed` entry, and a step that doesn't move on leads the program's `problems`), heading, stubs and stuck discs in one `canvas.createHtmlAll`, then every arrow whose two
  ends are up in one `canvas.connectAll`. The title, "Where people may get stuck" and "Not shown"
  go up first, levelled 600 above the top row; the end corrects them only for what did not go up.
- **Where.** The grid starts at the root, step 1 being the root itself. When the board around it would cover something else on
  the page (another board, or the root when step 1 is not the root), the board goes under what is on the page instead: step 1 is
  then a frame of its own at the root's route, and the root stays where it is. `plan.x` / `plan.y` put step 1 where they say. The
  report's `at` says which (`from: 'root' | 'heading' | 'clear' | 'plan' | 'earlier'`) and why; `board` is its box and every node id it holds,
  so one `canvas.updateNodes` moves all of it (arrows follow). A page that already has its own heading over the root (a text note
  of 100 px type or more ending at most 2600 above it, as an onboarding example's title note is) or the note `plan.title` names by its
  words keeps it: `buildFlow` draws no title of its own, lays the board under it (600 under the heading or 180 inside its section's top,
  whichever is lower, the root moved there as step 1; another lane's heading over its row, the
  lede and Not shown 320 under the bottom row's captions, START and END only with `plan.start: true`), and its report's `title` names that
  heading; `plan.title: false` draws no title on any page. There the steps' `stuck` findings are numbered notes by that heading, above the
  board (right of it within the page's first 4,400 px, else under it; no discs on the frames), as Getting Started's examples want them:
  give each finding as its step's `stuck` and `buildFlow` lays them (report `stuck`).
- **Again.** On a page that already holds this plan's board (its title note in the gutter, or frames named for its steps on its
  grid), `buildFlow` finishes that board in place rather than laying another: the frames already there stay as they are and are not
  driven again (`kept`), steps without one are driven and placed at their slots, its notes are rewritten where their words changed,
  and what it made for steps the plan no longer has is removed (`removed`). `plan.redo: ['3', '5a']` (or `'all'`) drives those
  steps again and points their frames at what they show now (`redone`; `unpointed` if one could not be). So once a mock or a reach
  is fixed, the same plan run again fills in what failed, with nothing to delete first.
- **Check.** One read of the arrows and frames: rails that stack their labels (`clash`) and pages with no arrow in (`noWayIn`).
- **Report.** `{ placed (a count), of, frames: [{ id, frame, by }] (each step's frame), failed: [{ id, why, seen?, missing?, headings?, controls?, near? }], unchecked?: [{ id, why }], arrows, notes, chromes, chromesAsked?, room?, rateLimited?, checks, clashes?, noWayInSteps?, crossing?, namesCutAtFit?, at, title?, board, kept?, redone?, removed?, unpointed?, seconds: { total, marks,
  wall, summed }, lanes }`. A step whose freeze was refused (a fresh load does not show it) is in `failed` with the why;
  `unchecked` the frozen frames whose check ran behind (Dessn's capture check restores them; a miss is told to you). `wall` is the time some call of that kind was in flight; `summed` is call-seconds / calls.

## 4. After buildFlow

- **`failed`**: each `{ id, why, seen }` is a step whose proof did not show; `seen` is the start of the page's text. For a
  proof that did not show it also names what the page showed to prove it by instead: `missing` (the proof words that
  never showed), `headings` (its visible headings, an open dialog's first, then the main content's), `controls` (its
  buttons, links, tabs and labels, in the same order) and `near` (per missing word, the page's lines that share a word
  with it, any case: `{ 'Email is required': ['Required'] }`). It is already on the board's "Not shown" list. When these
  say the state was there under other words, or the reach was wrong and you can fix it, fix the plan (or the mock) and
  run `buildFlow` on it again: it keeps what is placed and places the rest, with their arrows, and rewrites "Not shown"
  (§3, Again). Otherwise "Not shown" is the truth, and the report says why.
- **`checks`**: `clash` counts rails that stack their labels, `noWayIn` pages with no arrow in, and `crossing` arrows
  whose straight line, centre to centre, passes over another frame (`crossing` in the report names each and what it
  passes over: a step it skips, which the canvas can only route round, over name tags or under captions). Beside them,
  `clashes` names each clashing pair (both arrows' ids, their ends and labels, and what they share) and `noWayInSteps`
  each frame with no arrow in (its id and name). All 0 is a clean layout. The checks read the board as `buildFlow` left
  it; after you move frames or arrows, running the same plan again finishes the board in place (§3, Again) and checks it
  afresh. Canvas writes also answer `layoutWarnings` about labels and lines that meet. One `canvas.viewBoard` (5–19 s)
  shows the board as the person sees it, when you want to look.
- **`namesCutAtFit`**: the frames whose name tags are cut at fit (`{ fits, names, why }`): a tag stays 11 px on screen and
  stops at its frame's width, so at fit it shows about `fits` characters of "{id} · {name}". A shorter name shows whole.
- **The board's type** is set to read at fit: the title, lede, lane heads, captions, the header's lists and START/END are
  sized from the board's own size on screen with the whole board in view; captions read with their row in view, as
  captionFrame sets them (48 to 64 under desktop frames, about 20 to 24 under phones). You don't size them.
- **The report** to the person, briefly:
  - the pages by row, counted from the report or `listNodes`;
  - how to reproduce each one (its route, parameter or token);
  - the "Not shown" states, and why;
  - anything you assumed, and any product bug you noticed.

## 2. Completeness: what belongs on the board

The journey includes every way into it and out of it. The ways on are a list the code gives: the engine's routes on the web
(`f.nue.routes`), on iOS a screen's own controls and the code map's navigation (`.dessn/code-map.json` `transitions`; `waysOut` in §1
answers both for a screen), and the mock switches; each branch and each switch option is a route the person can take. An ask for the flow ("show me our onboarding",
"map the checkout") wants each of them on the board as a lane of its own; "Not shown" is for a branch you tried and could not
reach (a camera, a provider's page, a mock that has no answer), with why. On 11-25 a payments app's onboarding board (iOS) walked the
new-number route and the known number, and listed the business sign-up and Log in, the other two ways out of Welcome, under "Not
shown"; the person's next message asked for them as rows. Before the reply, tick the list off against the board. Walk this list
for every step:

- **Every branch of every router and guard** on the path (after sign-in, onboarding, an invite link),
  **including the default one**, such as a returning user who already has a workspace. Each branch
  gets its pages, or a line in "Not shown" saying why it could not be reached.
- **Ways in:** signed out, an invite, deep or email link, a returning user, joining someone else's
  account. A state reached only by a link (a stale link, a not-found page) starts from its own
  "From a link" marker, never from a happy-path page.
- **Waits and empty states:** a slow job in progress, a pending approval, a first run with no data.
  Each kind of state the person names (empty, error, wait) shows on the board under that word: in a
  page's name, a lane heading or a "Not shown" line. When the happy path's first-run page is the
  empty state, its name says so ("8 · Empty home").
- **Failures of every action that writes**: create, save, send, share, generate, import, pay. Show what
  the product shows when the request fails. Also show **everything that blocks the final action**: a
  missing connection, ownership or role, a feature flag, required fields, a limit.
- **Permission and role variants** that look different, such as a read-only viewer: one frame each.
- **Steps outside the product** (a sign-in provider, a payment page, an app install, an email): the
  return, its failure, and what anyone else involved sees. Another person's part starts from a marker
  naming how they enter ("Invite email opened"), then their first page. It never hangs off the
  sender's page.
- **Ways out:** the recovery each edge page offers (Retry, Back, Connect another), and what a request
  leads to ("Request sent").
- **Every checkpoint between an action and its result**, such as draft, then scheduled, then sent. Show
  the state the action really creates: check the status or flag it sets in the code.

Merge states that look the same. Skip hover-only or momentary states unless the flow depends on them.
A flow can hold more than one journey (an admin configuring billing beside the person who pays). When the
ask says "entire", "every" or "all", the person usually wants all of them on one board, each journey in
lanes of its own, named for it. A second journey on the same board is more lanes in the same plan:
`buildFlow` drives them on the same Chromes in the same call, about a second more of its time per state
(a load is 2–6 s and six run at once) and a few lines of plan each. Offered at the end instead, it costs
the person another turn: its own discovery, plan and build. A journey that starts on another page (a
public link, an email) enters from its own marker (`stub`) on the same board.


## 5. Truth

- **A frame keeps its slot and its caption gets a body only after its proof shows** (§6); until then
  it has none (its name tag names it). A skeleton, a spinner, the parent page or a different record is not the
  state.
- **Captions claim only what the frame shows**: the words on screen, the people, the counts, the
  status. Anything true in code but not visible goes in the report.
- **Keep one object through the whole journey:** the same account, record, meeting or dataset from step
  to step, including the hand-offs and the recipient's view. Point every scenario at it. Never swap in
  another existing record because it already has the later state; mock the state on the same one.
  What the person types or creates in a step is what the next steps show: the household they named, not the sample's; a
  step that shows it goes on from the step that made it, not from a saved page's sample data.
- **Never show an end-state marker before the step that makes it** (a "Shared" badge before Share).
- **Anything you can't render goes on the "Not shown" list**, never onto a look-alike.
- **What `dessn.mocks/` says is the preview's, not the real service's.** The files under `dessn.mocks/` are Dessn's stand-in
  data for the preview, written when the Library was set up or by an agent since: a value one returns (a budget of "0", an empty
  list, the error a switch throws) is what the preview shows, not what the real API sends or what real people meet. A finding
  rests on the app's own code (a guard, a form rule, a label read from the wrong field) or on what a page showed; where it needs
  a mock's value to happen, its gloss says the value is the preview's and what the real service would have to send for it
  ("with a lifetime budget of "0", as the preview's campaign has, the label reads lifetime"). The board reads code and pages,
  never analytics or recordings, so its list is where people may get stuck, and a finding names what can stop someone, not how
  many it stops. On 12-01 a board's finding said "Meta sends lifetime_budget "0" for daily ones" from its own preview's mock, and
  the person asked where that came from.
- The report must match the board: count the frames with `listNodes`, don't recall them.

## iOS apps

An iOS frame has no page to drive, so an iOS plan says `platform: 'ios'` and gives each step's screen instead of a way to click
to it. `buildFlow` then lays the board out as on the web (the same lanes, rows, START/END, stubs, findings, Not shown, arrows
pinned by the same sides, the same clash, crossing and way-in checks) on a phone's grid: a 480 gutter for the arrows' labels, a
700 band under each row, the board's gutters and title at half the desktop's, and captions at a phone's size.

- **The ways on.** `waysOut(f, { route })` (§1) lists them for a screen: the controls a person can tap, the navigation its Views
  make, and the mock switches. Where a declared screen shows what a control or a way leads to, its answer names that screen's route
  (`controls[].leadsTo.toRoute`, `ways[].toRoute`, `screens`), and each switch option comes with the route that opens the screen
  under it: the code map's answer to where each tap goes, read before any tap.
- **Open each step at its route, unless it shows what an earlier step made.** A step a declared screen or launch state shows is
  `reach: { route }`: `buildFlow` opens it straight there, four at a time, ~4 s each, with no taps replayed from launch. Each such
  open boots from the Library's sample data, so it shows the seed's people and names, not what the person typed on the way. A step
  that shows something an earlier step typed or made (the household they named, the member they added, the item they saved) goes
  on from the step before it: `reach: { taps }` with no route. `buildFlow` plays that lane in one preview, the step before's screen
  still running, and freezes each step there with its typed words and the rows the mocks kept (a frozen state holds the mock
  store). Put the words in the plan as the person would type them: `taps: ['Household name', { type: 'Rivera Family' }, 'Next']`.
  A lane's first step gives the start, a declared route on the switch the journey starts from (a new account's `newcomer`, not
  `empty`), and each later step only its taps. Steps run one after another in one preview, a tap and a freeze each, so a lane of
  six such steps is one call. Tapping through the flow yourself, a program per step with a `stateSnapshot` each, is the slow way:
  onboarding boards made like that took 12-22 minutes, most of it opens (34 opens, 400 s of one 18-minute turn). On 12-02
  dolla-bucks' getting-started board opened every step at its own declared screen: the household named in step 2 read "Parker
  Family" from step 3 on, and the member added in step 4 was "Sophie", then "Emma".
- **A switch's branches by route.** Each option of a mock switch is a route (`waysOut`'s `switches[].options[].route`, or the screen's
  route plus `&dessn_switch=<name>:<option>`): a step or frame on it boots in that pick. Its first open is a launch (saved images are
  under the default picks: 10-30 s), so take each branch once and keep it: a frame on its route pictures itself, and a
  `stateSnapshot` on the way reopens in ~7 s. `preview.setSwitches` changes only the running preview, and a saved image holds none of
  its changes, so after it every open of that screen from its route launches the app and replays them: one
  `setSwitches({ signup: 'new-number' })` on a Welcome screen made its 17 later opens 27-29 s each, and switching back and forth paid
  that every time.
- **The screens.** The app's declared screens are its Library pages (`project.surfaces`: each item's `route`) and `.dessn/code-map.json`'s `routes` (`{ surface, label, route, views }`); its `transitions`
  (`{ from, how, to, at, toSurface?, toRoute?, fromScreen? }`) are every navigation call, the View it sits in (in a router or view
  model, `fromScreen` is the View that calls it) and where it goes.
- **A step's screen**, one of:
  - `reach: { route }`: a declared screen's route (`/?DessnLabSession=personal&dessn.steps=request`) or a launch-state route
    (`/?-dessn-state=add`). `buildFlow` opens each on the root's preview (`preview.open({ route })`, ~4 s, four at a time), places it
    at its route and reads its proof there. A path whose step, or a launch state, no screen declares opens the path's first screen
    and says so (`routeNote`): the step is placed, and named in `unproven` unless its frame shows its `proof`. A route no screen
    declares (`NO_SCREEN`) goes up as a stub at its slot listing the app's screens, and in `failed` with all of them.
  - `reach: { taps: [{ x, y } | { target: { text } } | 'Label' | { type: 'words', keys?, target?, submit? }], route? | surface? | from? }`: what a
    person does to get there, run once the routes are open: taps, and `{ type }` for the words they type into the field the tap
    before focused (or the field `target` names), as `preview.type` takes them: `keys` go in before the words (`'delete'` clears a
    field's default text one character each, `'dismiss'` puts the keyboard away), `submit: true` presses return. With a `route` or `surface` they start fresh on that screen; with neither they go
    on from the step before in the lane (above); `from: 'launch'` starts them from the app's launch. The tap's certificate names the
    declared screen it settled on; the step is frozen there (`stateSnapshot`), named for that screen when it has no `name`, and the
    arrow into it is labelled with what the tap hit (`tap.text`) when the plan gives no label (no arrow in: one from the step the tap
    was made on). A screen not yet opened is named by opening the code map's screens whose names share a word with it; one that
    matches none goes up as a stub that says so, and is named in `unproven`. The report's `taps` says which step each went on from
    (`wentOnFrom`).
  - `frame: '<node id>'`: a frame already on this page, or a picture note of a screen. It is moved to its slot, named `{id} · {name}`
    (a frame), captioned under it and joined by its arrows; it is not driven. Give frames before they have captions or arrows of
    their own: `buildFlow` draws those.
  - `reach: { state }`: a captured state's link, placed as it is.
- **Arrows from the code map.** A plan with no arrows of its own (or `codeMap: true`) gets one for each transition between two of
  its screens: from the screen whose views hold `from`, else `fromScreen`, else the first of `fromScreens` that is a step, to
  `toSurface`, labelled with `how`. `codeMap.fromScreen` counts those starts: `direct`, the View calls it; `holds`, the View only holds
  the type that does, which is weaker (its `arrows` line says so). `codeMap.noStart` counts the calls into the plan's screens that
  still start on no step: draw those in the plan. `codeMap: false` turns it off.
- **Proofs.** A step's `proof` is read on its route's open, or off its frame's screen once it is up: each word has to be a layer's
  text or label (`preview.tree`). Words drawn into a picture have no text: prove those steps by words the screen does print, or
  leave `proof` out. `proven` lists the steps whose words showed; `unproven` the frames whose screen lacks them (with what it
  `shows`), whose route opened another screen (`routeNote`), or whose taps reached no declared screen: fix the plan and run it
  again (§3, Again). `proofsUnchecked` lists the frames whose screen could not be read, and why.
- **The report** also says `platform: 'ios'`, `screens` (`id=surface`; `id≈surface` for a launch state over that screen),
  `taps` (what each hit and where it settled), `stubs`, `codeMap`, and `given`, the steps placed from the frames the plan gave.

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
