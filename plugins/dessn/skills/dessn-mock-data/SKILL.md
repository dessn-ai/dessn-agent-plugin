---
name: dessn-mock-data
description: A Dessn frame's sample data - where it lives (dessn.mocks/ in the frame's code), how a frame reads it, how to change it for one frame or the whole project, and what each change reaches and for whom. In Dessn, use when the person asks to change the data a screen shows, add a user, an empty or a full state, or why a frame shows the data it does.
---

# Mock data: where it lives, and what a change reaches

A frame shows the app with sample data instead of the team's real backend. That data is files in the app's own code, under `dessn.mocks/` at the app's root: TypeScript mock modules and their data (`dessn.mocks/data/*.data.mock.ts`, `switches.mock.ts`, `personas.mock.ts`, `world/`, a `README.md`), and stand-ins for modules the app imports under `.dessn/shims/`. It is Dessn's preview scaffolding, not the product's code: a handoff marks it `reference: true`.

## Change a screen's data, in one program

Copy the screen, change its mocks, and look at it, in one `use_dessn` call on the page:

```js
async () => {
  const [screen] = await project.surfaces({ query: 'activity drawer', limit: 1 })
  const shown = await canvas.createFrame({ title: screen.name, from: screen.source })
  const copy = await canvas.createFrame({ frame: shown.id, copy: true, title: 'Notifications: new sender' })
  const f = await canvas.frame(copy.id)
  const tables = await f.files.glob('dessn.mocks/data/*.data.mock.ts')
  const edit = await f.files.edit('dessn.mocks/data/notifications.data.mock.ts', { oldString: "name: 'Lindsay Walton'", newString: "name: 'Ada Lovelace'" })
  if (!edit.applied) return edit                    // a miss writes nothing: edit.lines lists each place it matched
  return { tables, stages: edit.stages, shot: await canvas.screenshot({ frameId: f.id, route: screen.route }) }
}
```

`f.files.read`, `f.files.grep` and `f.files.write` work the same on a frame's mocks. `f.nue.data()` lists its mock tables, `f.nue.dataRows(name)` their rows and `f.nue.dataWrite(name, edits)` changes them, and `f.nue.errors()` says whether the change built.

## Two places, and what a change reaches

- **A frame's own copy:** each frame of the app runs on its own sandbox, made from the Library's files of the moment it was made, `dessn.mocks/` included. A write there reaches that frame and the frames sharing its sandbox (frames made from one with a state share their source's; the write's `sharing` names them), at its next build, for everyone who looks. Other frames and the Library keep theirs. A frame you were not given to change: write a copy (`canvas.createFrame({ frame, copy: true })`).
- **Data one frame shows and no other on its sandbox:** an option of a mock switch (`mock.switch(name, { asItWas: () => {}, <option>: (collections) => … })`, its first option leaving the data as it is), picked in that frame's route: `?dessn_switch=<name>:<option>` (`canvas.setRoute({ frameId, route })`).
- **The Library's mocks:** every frame made from the Library, for the whole team, once a Library version holding the change is saved and current. A later version's files are carried into each existing frame at its next wake (one commit, "Dessn (Library carry)"); a file a frame changed itself is kept. The Library's files are written by Dessn's Library setup and its saves, never by a program (a write there is refused, `LIBRARY_PAGE`).
- A value shaped like a private value (a private key, a token) written into a mock trips the project's key scan; a mock that needs a key makes one when it runs (`crypto.subtle.generateKey`).

## Roles and personas

- **Who the frame is signed in as** is a mock switch, `viewer`, in `dessn.mocks/personas.mock.ts` (where the Library made personas). Each option writes the session row (`dessn.mocks/data/session.data.mock.ts`: persona, claims such as a role, the organisation in scope). Its first option, the app's administrator, is the default; `?dessn_switch=viewer:<id>` in a frame's route picks another. A frame per persona: `canvas.explodeStates({ frameId, states: [{ state: '<route>?dessn_switch=viewer:<id>', title }] })`, on the source's sandbox.
- **What each persona sees** is what the mocks answer. Only a mock that reads the session row (`session.get('current')` at call time) changes with the persona. Dessn's generated mocks answer an access check with the value that opens the screen (a header line `gate choices — picked the values that open the screen` names each), and a generated permissions answer grants every permission the code asks for: until a mock reads the persona, every persona can show the admin's screen.
- **The app's real access rules** are its own code: role checks, permission maps and helpers (`can(…)`, `hasPermission(…)`), route guards and the server checks behind them. `f.files.grep('<the check the screen calls, or a role name>')` finds them, and `f.files.glob('**/dessn.mocks/**')` the mocks that answer them.
- **To make a persona's frame match the app's rules:** the mock that answers the check reads the persona (`role: session.get('current')?.claims.role ?? 'ADMIN'`, in the function that answers, not once at load), or a persona is added or changed in `personas.mock.ts` (a new option and its row in `SESSIONS`). Written at a frame, that reaches the frames on its sandbox, each still showing the persona its route picks. Dessn's design agent edits a frame's mocks the same way.
