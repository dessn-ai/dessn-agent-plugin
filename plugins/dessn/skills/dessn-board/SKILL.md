---
name: dessn-board
description: Lay out Dessn canvas pages a person can read without the chat. QA boards of an app's pages grouped by area, user flows of the app's live pages joined by labelled arrows (the main path in a row, each failure a real state of its step's page under it), with what's broken marked where it happens when it's an audit of a flow, diagrams drawn from Mermaid or nodes and edges, a title, section heads and captions, and frames fitted to their content. Use for "put every surface of our app on a page", "map our sign-up flow", "show the checkout flow with each step and where errors go", "lay out the onboarding journey for a new user", "audit our checkout flow and flag what's broken", "draw this architecture or state diagram on the canvas", "tidy / arrange this board", "label these frames", or "make the frames fit".
---

# Boards on Dessn

A board is read by someone who wasn't in the chat. It says what it is in a title, each frame is named for what it shows, arrows say what moves the person on, and nothing overlaps or is cut off.

## One program per board

`use_dessn({ page, code })` runs one JavaScript program on the person's page: it reads what is there (`canvas.frames()`, `canvas.listNodes()`, `project.surfaces({ query })`), makes the frames, titles, captions and arrows from what it read, and looks at the result (`canvas.viewBoard({})`: its picture and `issues` come back beside the answer). One call, not a call per step. `codemode.describe()` lists every method with what it takes; `dessn_guide` topic `program` has the rest. Writes need an editor seat on the page (a read-only sign-in can't make them). A new board (a flow map, an audit, variations) goes on a page of its own unless the person named a page: `const page = await canvas.createPage({ title })` in a program on any page of the project (it is seen by the project's team; `isPrivate: true` for only you), then `pageId: page.id` on each write. What a program makes on a page that held something moves as one, clear of it, and the answer's `steps` say what each page held before.

The methods a board uses, in the one shape every method takes and answers (a node is `{ id, title, x, y, width, height }`):

- Frames: `canvas.createFrame({ title, from: item.source, width?, height?, position? })` from a `project.surfaces` item (it finds a free spot; `dryRun: true` answers that spot and its size, making nothing); a copy on a sandbox of its own, `createFrame({ frame, copy: true, title })`; a screen's states on its sandbox, `canvas.explodeStates({ frameId, states: [{ state, steps?, title, x?, y? }], width, height })` (`state` a route or a `page.stateSnapshot()` token; `steps` `[{ click }, { type, into }, { press }]` drive the page there first, so `canvas.wait({ frameId, until: 'ready' })` a new frame before).
- Labels: `canvas.createTitle({ text, lede?, small?, position })`, a section's head `createTitle({ level: 'section', num, text, position })`, `canvas.captionFrame({ frameId, caption })`, `canvas.createSection({ title, children, layout: 'row' })` (when a board has several groups: a group's frames laid in one row, each section under the last), `canvas.point({ frame, element, name, token })`.
- Arrows: `canvas.connectAll({ arrows: [{ from, to, label, color?, dashed? }] })`, `canvas.arrangeFlow({ root })`.
- Moves: `canvas.arrange('page')` (the whole board laid out as a person reads it zoomed in, in one write; `{ sections }` or `{ ids }`: only those), `canvas.updateNodes({ nodes: [{ id, x, y, width, height }] })`, `canvas.focusPair({ before, after })`.
- Words that aren't the board's: `canvas.postComment({ frameId, text, element? })`.

A program past ~40 s answers `status: 'working'` with its `key`: `use_dessn` with the same page and key and no code answers it; what it did so far stands. Its answer's `layoutWarnings` name lines through text and labels over nodes, each with its fix.

## A board people read

A board is presented the way a designer pins up work: the frames are the content, and a few words name them.

- **Frames first, on one grid**: rows with equal gaps inside a group (about 200 between desktop frames) and a bigger one between groups (600 or more), each row starting at the same x. Options to pick from sit side by side in one row, at one size.
- **One title**, top left on the frames' left edge, about 400 above them: `canvas.createTitle({ text: 'Three ways to check out', lede: 'Pick one to build.', small: 'Checkout · 24 Nov', position: { above: <first frame id>, gap: 400, align: 'left' } })`. A title of a few words on one line, a lede of one line, small for where it's from and when.
- **A head per section**: `canvas.createTitle({ level: 'section', num: 2, text: 'When the email arrives', position })`.
- **Captions are labels**: `canvas.captionFrame({ frameId, caption })` once the frames stand, a line or two of what the name tag doesn't say: what changes, what it costs, the one fact a reader needs to pick, in one plain sentence a person would say ("Rows, no cards: twice the projects on one screen."), not a spec sheet of components, props and paths: a name a developer needs goes in a `<small>` source line, and captionFrame's answer (`reads`) names the code words it finds and how many lines it runs. The name tag right above already names the frame ("Option A · Tabs"); a caption that says the name again is not made. Say more, or leave it off.
- **Reasoning in a comment**, not on the board: why A over B, how it works, what was tried goes in `canvas.postComment({ frameId, text })` on the frame it is about. The board keeps the line that decides.
- **Type, not cards**: no boxes, tints or sticky notes. An agent's note is refused, with the title or caption that says the same as its `nextCall`.
- **Many frames: lay them out as a person reads them zoomed in.** People zoom in on a big board, as in Figma: a group per area or flow (a section when the board has several), a flow's frames in its arrows' order, each copy and state in a row beside the frame it was made from, even gaps, compact grids, nothing apart from its group. A long column or row placed by hand, wide empty bands and copies left far from what they were made from read poorly there. `canvas.arrange('page')` lays out the whole page so in one write (captions, heads and arrows go with their frames).
- **Check it at fit** (`canvas.viewBoard({})`): the title on one line, heads and captions legible, the frames the biggest things there. A board laid out poorly for reading zoomed in comes back as `layout_problems`, with `canvas.arrange` as its fix.

## Options to pick from

"Lay out three options for the settings page for me to pick from" is one program (it ran as written on a starter app):

```js
<!-- dessn:options-example -->
async () => {
  const base = (await canvas.frames({})).find(f => f.title === 'Dashboard')
  const options = [
    ['A · Calm list', 'Rows, no cards: twice the projects on one screen.'],
    ['B · Cards', 'Progress on every card; six projects a screen.'],
    ['C · Focus', 'Today\'s project large, the rest folded under it.'],
  ]
  const made = []
  for (const [title, caption] of options) {
    const copy = await canvas.createFrame({ frame: base.id, copy: true, title })
    await canvas.captionFrame({ frameId: copy.id, caption })
    made.push({ id: copy.id, title })
  }
  await canvas.createTitle({ text: 'Three dashboards', lede: 'Pick one to build.', small: 'Dashboard · 25 Nov', heads: [base.id, ...made.map(m => m.id)] })
  await canvas.postComment({ frameId: made[0].id, text: 'Why A first: people scan the list every day, and cards fit a third as many rows.' })
  return made
}
<!-- /dessn:options-example -->
```

Each copy runs on a sandbox of its own: write its code with the app's own components in the same program or the next (`const f = await canvas.frame(copy.id)`, `f.files.edit`; skill **dessn-design**).

## What goes on a board, and what plays

- **Frames of the app**: Library surfaces, copies, states, copies at a new route. They are the app running from its code; in Dessn a person presses Play and clicks through them. A screen, a state, a variation or a component gallery of the app is a copy whose code you write (skill **dessn-design**). A page of the design system is skill **dessn-design-system**.
- **HTML frames**: drawn from your HTML, with no Play (nothing in them runs). For visuals beside the app's frames: an OG image, slides, a moodboard. A program can't make one yet: `dessn_guide` topic `board` has the call. Something people click and play, or a mock of a change to the app's UI, is a frame of the app.
- **Images**: real pictures, such as photos, logos, or screenshots kept as references. A program can't upload bytes, so an image is two tool calls (`dessn_guide` topic `board`). A picture of the app's own UI plays nothing and goes stale with its code.

## A board of screens (QA, review, an inventory)

One program: `project.surfaces({})` lists the Library's screens (`route`, `name`, the words it `shows`, its `source`; `nextCursor` for the next 25); group them by the area of the app they belong to (their route's first segment), then per group a head (`createTitle({ level: 'section', num, text })`) and a frame each (`createFrame({ title: s.name, from: s.source, x, y })`, made without a height: each is as tall as its page where its page is measured already, else one screen; `height: 'content'` for a whole page), and one title over the board saying what it is, for whom, as of which build.

## A user flow

<!-- dessn:user-flow -->
A flow a person asks to see ("map our sign-up flow", "show the checkout flow with each step and where errors go", "lay out the onboarding journey for a new user") is the app's own pages on their canvas in the order a person moves through them, joined by arrows labelled with what the person does. Each step is the working flow opened at that step, so Play on any step clicks on through the real UX from there: the app's own component starts there because its route, a parameter or a mock switch it reads sets where it starts (`useState(() => params.get('step') ?? 'name')`), or `steps` press to it. A step boots with what the app keeps in React state and its stores; a form library's own values (react-hook-form keeps them outside React's state) don't come back with a frozen state, so a step that shows a filled form starts the form with those values: its own initial values (`defaultValues`) read from a parameter of the step's route, written in the frame. A step that shows the form's own error on a value (a bad email) starts the same way, with that value, so pressing its submit shows the error in the form's words and keeps what was typed. A step after a save shows the saved row because the frame's mocks hold it (the create's mock adds the row the list reads, or the frame's own data has it), and one in flight (saving, sending) is the save's mock answering late (its `delay`), so the press shows the wait and then the result. A state pinned in code that its controls can't change (`open={true}`), or a screen drawn over the page whose buttons do nothing, plays as a picture. Placing a state frame presses its main action (a dialog's or a filled form's submit) as a person's Play would, and the frame answers what the press did (`pressed`); a step that shows a picture or doesn't move on leads the program's `problems` ("Still screen: …", "Step does not play on: …") with what holds instead. What a step writes (create, save, send, connect) is answered by the frame's mocks, so pressing on reaches the next step; a write no mock answers shows the app's own failure there instead. A new flow's steps are states of one copy (explodeStates), so an edit reaches every step. Where it goes wrong is part of the flow. Each failure the code raises is a real state of the app: where the code sends the person (an error page, no results, a 404) is a frame at that route; what it shows in place (a field's message, a toast, an error in a dialog) is its step with the mock answering that failure (a switch or a parameter the mock reads), so the press shows the error in the code's own words and the way back still works. Failures sit in a row under the step they happen at, numbered after it ("2a · No file"), each joined to its step by a dashed arrow labelled with what went wrong. A failure the code never handles (nothing reads the file's rows) is said in its step's caption. Step cards beside a separate row of pages, or a table of steps in the chat, leave the person to match each step to its page.
<!-- /dessn:user-flow -->

<!-- dessn:flow-map -->
A flow board shows a product's real pages in the order a person moves through them: the happy path in one row, left to
right, routes the person chooses above it, what the system does (waits, errors, dead ends, other ways in) below it, each
edge in the column of the step where it happens. Someone who never saw the chat understands it in a minute.

**One program builds it** (`use_dessn` on the person's page): the steps as frames in one row, each state only clicks reach frozen by `steps`, arrows labelled with what the person does, a caption under each frame, one title. Tested on a small app's "new project" journey:

```js
async () => {
  const [home] = await project.surfaces({ query: 'Dashboard' })
  const start = await canvas.createFrame({ title: '1 · Dashboard', from: home.source, width: 1440, height: 900 })
  await canvas.wait({ frameId: start.id, until: 'ready' })
  // after: draws each step's arrow from the frame it follows and places the step right of it; a failure goes under its step on purpose.
  const [form] = await canvas.explodeStates({ frameId: start.id, width: 1440, height: 900, states: [
    { state: '/?view=new', title: '2 · New project', after: { id: start.id, label: 'New project' } },
  ] })
  const [noName] = await canvas.explodeStates({ frameId: start.id, width: 1440, height: 900, states: [
    { state: '/?view=new', steps: [{ click: 'Create' }], title: '2a · No name', position: { below: form.id, gap: 400 }, after: { id: form.id, label: 'Create, no name', color: 'red', dashed: true } },
  ] })
  for (const [frame, caption] of [[start, 'Every project, newest first.'], [form, 'A name, then Create.'], [noName, 'Only the browser\'s "Please fill out this field".']])
    await canvas.captionFrame({ frameId: frame.id, caption })
  await canvas.createTitle({ text: 'Starting a project', lede: 'From the dashboard to a new project, and where it stops.', small: 'Orbit · 25 Nov', heads: [start.id, form.id, noName.id] })
  return canvas.viewBoard({})
}
```

`canvas.wait` holds until the new frame's page runs (a stepped state opens it first); `explodeStates` makes each state on that frame's sandbox (`state`: a route, or a token `page.stateSnapshot()` froze) and `steps` (`{ click }`, `{ type, into }`, `{ press }`) drive the page there before it freezes. Caption the frames with `captionFrame` once they stand: it sizes each to read with the whole board in view. The program's answer carries `layoutWarnings` (lines through text, labels over nodes, each with its fix) and `room.gapWidened` where a gap grew to hold an arrow's label. Past ~40 s it answers `status: 'working'` with its `key`: `use_dessn` with the same page and key, no code, answers it.

**The layout,** the way Dessn's design agent lays a flow (its flow skill, so its boards and yours read alike), with no x or y: a frame per step, 1440 × 900. `after: { id, label }` on `createFrame`, `cloneFrame` or `explodeStates` puts a step right of the one it follows, at a gap its arrow's label reads in, and draws the arrow. The happy path is one row, left to right; routes the person chooses go above it (`position: { above: <the step>, gap: 400 }`), what the system does (waits, errors, dead ends) below it (`position: { below: <the step where it happens>, gap: 400 }`), each numbered after its step ("2a"). `canvas.arrangeFlow({ root: <the first step> })` lays the whole journey out again along its arrows, after many changes. A frame's name is `{id} · {name}`, at most 15 characters: a name tag past that is cut at fit. Each lane gets a head (`canvas.createTitle({ level: 'section', num, text, position: { leftOf: <its first frame>, gap: 400, align: 'top' } })`). Ten columns make a board too wide for much but the title to read at fit, so merge states that look the same. A board that explains an area through several flows ("the main flows: first visit, browsing, settings") is a lane per flow, each the screens and states that flow passes through, joined by arrows: one screen standing for a flow shows a place, not the way through it (Kevin, 12-04, a four-frame board of four flows: "probably too few frames"). Two paths to one goal (an old flow and its replacement, a flag or a cohort that decides) both go on it, each a lane, its head saying who gets which.

**An audit of a flow** is this board with what's broken on it, where a person sees it at a glance, still with no notes: the title's `lede` says the plain answer and the one fix to make first; each finding is a numbered pointer into the element where it happens (`canvas.point({ frame, element: '<CSS selector, or :has-text("…")>', name: '1 · <2–4 words>', detail: 'what the person meets, the fix' })`; many at once: `canvas.point({ points: [...] })`), numbered worst first, as the design agent's flow board numbers where people get stuck; the frame's caption names its findings in a line. Comments are for the reasoning (why this fix first, what you tried) and replies, not the findings: a pin is a dot nobody reads from afar. What to check at each step is dessn-audit's: its kind files hold the checks and the probes that measure them (`references/accessibility.md`, `references/consistency.md`, `references/general-review.md`; each also `skill://dessn-audit/references/<file>`, and `dessn_guide({ topic: 'audit' })` holds the skill). The states you couldn't put on the board, and why, go in your reply.

**Find the steps** in one program first, its reads side by side (`Promise.all`):

- `project.routes({ frameId })`: the flow's pages, the read the design agent makes first. Each route the frame's page reaches by links, navigations and redirects: each link's `label`, its condition (`when`) and file:line; the query parameters each page reads and the values its code compares (`params`; a compared value is often a state you open by URL); `text`, the headings that prove a page is showing; the mock `switches`. `from: 'all'` lists every route, those no link reaches too; `more.next` reads on. It wakes a sleeping frame (20–40 s).
- `project.surfaces({ query })`: the Library's saved pages with `route`, `shows` (the words on them) and `source` (what `createFrame` takes). A route with a state token in its query is a state setup saved. On a large app this is most of the inventory, and it wakes no sandbox.
- `f.files.grep([patterns])` and `f.files.read([paths])` (`const f = await canvas.frame(id)`) for the guards and routers, the conditions that change a page, the form rules and their error messages.
- **A page's name is the Library's label for it, not text on its page.** Setup names a saved state for the designers
  ("Permissions", "Referral", "Email check"); the page itself prints its own words ("Allow microphone access"). The words
  a state shows are in its route's `text` from `project.routes({ frameId })`, in the route's own copy in code (its component and the
  strings it renders: one sign-in form's locale file says "Email is required" where the field prints "Required"), and in
  the page's saved picture (`screenshotUrl` from `project.surfaces`, or `canvas.screenshot({ frameId, route })`). On one meeting-notes app, three plans of six
  proved states by their page names; the first build placed 4 of 20–22 and each rebuild cost 60–120 s.
- **A state the mocks can't show yet** (an empty list, a failing save, a loading state): the mock `switches` `project.routes({ frameId })` lists or a
  saved page's route usually reach it. Where none does, a copy whose mock you write with `f.files.edit` shows it (skill dessn-design, "When the mock data has to act"). A file write on a frame answers the build it caused (compile, runtime and type
  errors), so when the entry itself doesn't render, write its mocks in a program of their own first and read that answer.
- **A state only clicks reach** (an open dialog, a menu, the error under a field): a state with `steps`, as above. A filled form is the form started with those values, its own initial values (`useForm({ defaultValues })`) read from a parameter of the step's route, written in the frame: a frozen state (`steps` or `page.stateSnapshot`) brings the fields back as they showed, but not the values a form library keeps itself (react-hook-form's), so its submit finds them empty. Where the steps can't reach it, a parameter the app's own component reads as where it starts, written in the frame (`useState(() => params.get('step') ?? 'name')`, a dialog's `open` that starts from it and still closes), then that route is the step; or a line in your reply. The step stays the working flow: a state pinned in code (`open={true}`, a flag its controls can't change) or a file that draws the step over the page plays as a picture.
- **See a state before it stays on the board.** `canvas.screenshot({ frameId })` shows a frame live, beside the answer: a 404, an error screen, grey placeholders or a page cut off aren't the step, and the board's picture at fit is too small to tell. Such a step gets a mock or a copy that shows it, or comes off.
- **Press on from each step before you reply**, as the person's Play will: `explodeStates` presses each state's main action (a dialog's or a filled form's submit) on its own boot and answers `pressed` on its frame, and a step that stays where it was (its form calls the fields it shows missing), changes nothing or is stuck leads the program's `problems`. For the rest, in one program open each step frame at its own route as Play boots it (`const page = await (await canvas.frame(id)).preview.open({ route: frame.route })`, not the tab you froze it in), press the control that leads on (`page.click({ text })`, typing first where a field must be filled), `page.close({})`. Each press answers what changed; `unmocked` names a request no mock answers (a create or save the frame's mocks don't take yet: a handler in `dessn.mocks/` that changes the rows the page reads is the fix). A picture shows the state; only a press shows the step plays on.

**Arrows.** `canvas.connectAll({ arrows: [{ from, to, label, color?, dashed? }] })`; they stay bound to their frames and route themselves as frames move, so never place their points. One from the control the person presses names it: `from: { id, element: 'button:has-text("Continue")' }`. Labels keep their size on screen, so past about 20 characters one wraps: the control's words, shortened.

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

### Completeness: what belongs on the board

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
the same program makes them: more
`explodeStates` states and arrows, a few lines each. Offered at the end instead, it costs
the person another turn: its own discovery, plan and build. A journey that starts on another page (a
public link, an email) enters from its own marker (`stub`) on the same board.

### Truth

- **A frame keeps its slot and its caption gets a body only after you saw it show that state** (`canvas.screenshot({ frameId })`, or the `steps` that reached it); until then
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

### Your reply

Briefly:
  - the pages by row, counted from the report or `listNodes`;
  - how to reproduce each one (its route, parameter or token);
  - the "Not shown" states, and why;
  - anything you assumed, and any product bug you noticed.
<!-- /dessn:flow-map -->

## An inspiration board

Sites the person admires, side by side: a program opens only the app's own pages, so a live site is a tool call, `dessn_files_write({ at: { site: ['https://…', …], page }, key })`, a frame per site in a row, named `Reference · <site>`, each a static capture of the page (only your own agent on your own computer captures sites; at most 3 at once). Then one program titles the board and puts your designs beside the references as the app's own frames (dessn-design), never as copies of the pages.

## A diagram from text

`canvas.diagram({ mermaid: 'flowchart LR\n  A[Sign up] -->|verify email| B[Workspace]\n  B -.->|skip| C[Invite]' })` draws boxes joined by bound, labelled arrows as one block. `flowchart LR` or `TD`, links `A -->|label| B`, `-.->` dashed, `---` without a head, and state-diagram transitions (`New --> Doing : start`) all work; so do `nodes: [{ id, label }]` and `edges: [{ from, to, label }]`. Title it in the same program. A diagram is for what has no screen of its own (a system, data, states the UI never shows). A flow through the app's screens is those screens joined by arrows (above, "A user flow"), never a diagram of the same steps drawn over them: the person reads the steps twice and the screens lose their arrows (Kevin, 12-04: a THEN board that did this, "there is no reason to do that ... instead of making a flow with the screens").

## Where frames and text go

<!-- dessn:board-craft -->
The words Dessn's own design agent reads about placing things on a board. Its methods are a `use_dessn` program's (`codemode.describe()` lists them), so its boards and yours read alike. Sizes are world px beside desktop frames; they are starting points.

Everything you place on the canvas is visible to the user. Organize it as a designer preparing a file for someone else to use. The finished collection should make sense without reading your chat. Its layout is part of the deliverable.

Inspect canvas.listNodes({ pageId }) for the page you are arranging before arranging it. Its bounds are world pixels, not the screen pixels after zoom. Preserve what people placed, and reuse frames already there. Remove your own obsolete labels and duplicates only when their replacements cover the same frames. Keep unfinished requested frames visible.

Lay a board out by what goes together, not by coordinates. Beside what it comes from: Make frames without a position: a copy lines up beside its source, each next copy right of the last, in one row; a frame made from a page goes next in the board's last row; a flow's step made with after: { id: <the step before>, label } goes right of it with its arrow, a failure position: { below: <its step> }; a screen's states (canvas.explodeStates({ frameId, states })) line up beside it. Give a position only to put something beside a node you name: position: { rightOf: id } (or below, above, leftOf). Rows in your order: Several rows (options for two screens, a row each): canvas.arrange({ rows: [[ids], [ids]] }) lines them up in one write, columns aligned, captions and names with their frames; a row's head: { ids, heading: 'its words' } (made as createTitle({ text, level: 'row' }) makes one, its id in the answer's headingsMade), or a title's id you made yourself. A section when grouping helps: A row with its title already reads as one group. Where a board holds several groups a person reads and moves apart (areas of an app, a set per persona, many screens), a section per group helps: canvas.createSection({ pageId, title, children: [ids], layout: 'row' | 'grid' }) lays them out with room for their names, under the page's last section. A title and captions: One board title: canvas.createTitle({ pageId, text, lede?, heads: [what it heads: frames, their rows' heads or sections] }), a gap over them, one line; a row's label is level: 'row', left of its row, never a board title. A caption under a frame says what changes, not its name: canvas.captionFrame({ pageId, frameId, caption }). A review's findings go on the board where people see them: each a numbered pointer into its element, canvas.point({ pageId, frame, element: '<CSS selector>', name: '1 · <2–4 words>', detail: '<the fix>' }), worst first, the frame's caption naming them; a comment holds the reasoning, not the findings. No notes, boxes or tints. Tidy up in one call: After many changes, or when a check names layout_problems, canvas.arrange('page') lays the whole board out as a person reads it zoomed in; canvas.arrange({ sections: [id] }) lays out only those.

leftOf/rightOf align top/center/bottom; above/below align left/center/right. Anchors must already exist, so await their creation before dependent calls. These resolve once against the current bounds, not live constraints. Moving an anchor later does not move its neighbors. Explicit positions, including relative ones, do not automatically avoid other nodes. Omitted positions find a nearby free slot. After a program creates, moves or resizes canvas nodes, its outer tool result can contain layoutWarnings with code canvas_overlap, the conflicting node IDs/bounds and their intersection. These are advisory: placement succeeded and nothing was automatically moved. Fix unintended overlaps with updateNode and re-read listNodes before finishing. A canvas_collision_check_unavailable warning means the check could not run; inspect the inventory yourself. Checks use persisted frame, text and HTML bounds, excluding frame labels; still review label clearance and the full board at overview zoom.

Frame bounds cover the preview, excluding its label above it. Labels occupy about 18 screen pixels at every zoom. Leave about 30 screen pixels between the bottom of a group heading/description and the first preview to clear the label and give it breathing room: world gap = 30 / overview zoom (240px at 12.5%). On broad boards, 240–320 world pixels is a useful starting gap. Place the full heading/description stack before that clearance; an empty gap between the text and preview bounds alone does not prove their labels fit. Use concise, distinctive frame names such as Conversation, Assets and Settings; let the group heading carry shared context instead of repeating Project workspace in every label.

A board is presented the way a designer pins up work: the frames are the content, and a few words name them. Notes are what people write on a board; you label it with a title, a head per section and captions. Frames first: the frames take most of the board, in rows with even gaps inside a group and a bigger one between groups; options to pick from sit side by side in one row at one size. One title block, top left on the frames' left edge, a gap above them: canvas.createTitle({ pageId, text: 'Three ways to check out', lede: 'Pick one to build.', small: 'Checkout · 24 Nov', heads: [the frames or sections it titles] }) places it there on one line and answers its box, bare type as wide as its line (the title 280px, the lede 56, small 40): a title of a few words on one line, a lede of one line saying what changed or what to decide, small saying where it is from and when. A head per section: canvas.createTitle({ pageId, level: 'section', num: 2, text, lede?, position }), an h2 (96px) with its index in grey, over each group or row. Captions are labels: a frame's caption: when you make it, or canvas.captionFrame({ pageId, frameId, caption }) for a frame on the board, a line or two under it at its width that says what its name tag doesn't: what changes, what it costs, the one fact a reader needs to pick. The name tag right above already names it ('Option A · Tabs'), so a caption that would say the name again ('A · Tabs') is left off, and captionFrame does not make one; nor does a caption open with the name: it starts with what changes. captionFrame sets a caption's size from the row of frames it sits under (a row's captions one size, whatever the board grows to) and answers its box, so what goes under a captioned row starts below the caption's foot; the size is the tool's, so a caption sends words only. Few words: why one option over another, how it works and what was tried read better as a comment on the frame it is about (canvas.postComment({ frameId, text })) than as paragraphs beside frames, which at fit are grey texture; the board keeps the line that decides. Type, not cards: labels are text in the canvas ink and sizes, with no box or tint. Product UI (a page, a state, a component) lives only in frames, which run its code. Look at the board at fit (canvas.viewBoard({}): its picture comes back beside the answer): the title on one line, each head and caption legible, the frames the biggest things there.

To point at something inside a frame, call canvas.point({ pageId, frame, element, name, token }) (token: what someone copies, in mono; with nothing to copy, detail: a short plain phrase in its place): it puts the note in the band under the frame at the foot of the nearest gap, beside any caption, or level with the element in a free gutter, and runs the line up the gap into the element's side, so it crosses little product and no text. One colour for every pointer keeps them apart from flow arrows; two lines sharing a run blur which ends where. Give each frame its caption with `caption:` when you make it (canvas.explodeStates({ frameId, states: [{ state, title, caption }] }) too): it sits under the frame at its width and moves with it. A frame already on the board takes its caption with captionFrame({ pageId, frameId, caption }), placed the same way. Spacing starting points beside 1440 × 900 frames: a caption about 90 below its frame (under a pair's first frame, so the band under the second holds pointer notes), about 120 between the two frames of a pair, about 400 between pairs, about 700 under each row for captions and pointer notes, and 600 or more between sections. Plan the groups before placing them, leaving each its room for the notes you will write later (the title and answer, beat heads, captions and pointer notes): making room later shows as the board jumping. Shape the board to the story, across, down or a mix, with each beat's head beside its evidence. Keep gaps consistent: equal gaps read as one group, a bigger one as a new section. A frame's move carries its caption and your pointers into it; Pointers your programs placed follow their frame on a move and are pulled back on a caption shrink: they're already in place, and a view that names one as off is the cue to place it again with point({ pageId, note }): deleting it loses the claim it carries. A before/after pair whose change is a small part of a big page (a sign-in card, a dialog, a button on a 1440 × 900 screen) reads only when its frames show that part: at the zoom a board of pairs is seen at, a 400 px card in a 1440 px frame is about 100 screen px inside a mostly empty frame, too small to judge, so focus the pair with canvas.focusPair({ before, after }) once both pictures are in; the pages still lay out at their own size and Play opens them whole.

**Captions.** `canvas.captionFrame({ frameId, caption })` puts a line or two of Markdown 90 below a frame, at its width, sized to read at fit, and it moves with the frame. A pair's one caption goes under its first frame. A lone reference frame needs none.

**Arrows.** Connect pages in the order a person uses them: one arrow per user action, from the control the person uses (from: { id, element: its selector, e.g. 'button:has-text("Continue")' }) to the page it leads to, labelled with the action. Arrows stay attached and route themselves (sides, bends, spacing, obstacles) whenever nodes move or resize: never compute coordinates, sides or waypoints, and pass a side only when the person asked for one. Flows read left to right. After connecting a journey, call arrangeFlow({ pageId, root: <its first page> }) instead of placing frames by hand; it moves only the frames connected to root, so flows the person laid out elsewhere stay put. Keep ≥ 320 px between connected columns so arrows and labels have room.
<!-- /dessn:board-craft -->

## Labels that read well

- One title over the board, a head per section, a short caption under each frame or step (one or two lines, the frame's width or less). A point that needs explaining is a comment on its frame, or a pointer (`canvas.point`) at the detail.
- Titles and captions measure themselves. Keep them short: the frames are the content.

How Dessn's own design agent writes on a board:

<!-- dessn:canvas-principles -->
Frames run the product's code, so every piece of product UI (a page, a state, a component) lives in a frame. Notes explain it in the canvas's own sans, ink and grey (var(--canvas-muted-foreground)); fills, badges and shadows compete with frames. A note may show a value, like a colour chip or a type token's size and weight, but never a rebuilt component: beside real frames it looks fake. How the product's type looks is shown in a frame too (a page that uses it, or a specimen page built from the product's own type styles and labelled as one), since a note sets text in the canvas's font and a sample there shows the wrong typeface. For a state no frame shows, make a frame of that state, or say it wasn't captured.

A board is read without you: the question, a plain answer and a recommendation first, then numbered beats, each headed by a one-sentence claim beside its evidence, so heads alone carry the argument. Shape the board to the story: across, down or a mix.

Write as a designer to a founder: what they'll see first, then why; everyday words and full sentences; code and hex in small print; every number with a yardstick; each caveat beside its claim. A head claims only what everything under it shows; absolutes need a search.

Type must read zoomed out to fit. Starting points beside ~1440px frames: title ~280/600, one line; beat head ~200, grey numeral, over a ~112 claim; answer ~84; caption head 96, grey index, ~64 measure; body 48–56; small 40 grey. One size per role, two weights, lines under ~75 characters.

A chat answer needs no board, a reference frame no note. Accuracy first, then speed, then visible progress: the question goes up in your first program, then each unit lands whole (frame, caption, pointers) in the program checking it. Anything small at fit gets a pointer. Fix in place; write the answer once the evidence is in, and reread the board against it at the end.
<!-- /dessn:canvas-principles -->

## Check it like a reader

<!-- dessn:board-check -->
Look once after the first section lands and once before you reply: the question and answer should read, the board should fill the screen's shape, every heading and number you would quote should be legible, and each frame should agree with its caption. Fix the arrangement before enlarging type. Two looks are usually enough. Picture the whole page each time: `canvas.viewBoard({})` in the program that wrote it (its picture and its `issues` come back beside the answer; a frame's own picture lands 12 s to about 2 minutes after it is made).

An issue is a repair to make in place, and fix names it where there is one: move a note (updateNode position), re-place a pointer with point({ pageId, note }), give a clipped note its height, lay a tall board across or enlarge a title too small at fit, say a code name in plain words; fix what issues names in one program. Deleting a pointer or a caption is not a fix: it takes its claim with it.
<!-- /dessn:board-check -->

And look:

- Is every title and caption readable at that zoom, and does every arrow go from the thing that leads on to the step it leads to, without crossing a frame?
- Does anything overlap, or is a frame cut off at its bottom, or left with empty space below its content?
- Does the title say what the board is, and does every frame have a name that says what it shows?

## Done means

The board reads on its own, every frame is named and fitted, every arrow is labelled, and your reply links the page and says what is on it and what isn't (a state you couldn't reach, and why).
