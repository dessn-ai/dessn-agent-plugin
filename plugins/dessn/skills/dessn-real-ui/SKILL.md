---
name: dessn-real-ui
description: Change an existing app's real UI in a Dessn frame - find the screen and the code behind it, write the change in a copy of its frame, check its build and picture, and put it beside the original. In Dessn, use when the person asks to change, fix or try something on a real screen of their app rather than draw a new one, or to design something the app already has (find its code first, as it may be there already). A new screen or a fresh look is dessn-design with dessn-taste.
---

# Change an app's real UI in a frame

## The program way

In a program (`use_dessn` on the frame's page): `const f = await canvas.frame(id)`, then `f.files.read(path | [paths])`, `f.files.edit(path, { oldString, newString })`, `f.files.write(path, content)`, `f.files.grep(pattern)`, `f.files.glob(pattern)` and `f.files.list(path?)`: the frame's code, read and changed in seconds, and `f.bash`, `f.git` and `f.nue` (`f.nue.errors()`, `routes()`, `data()`, `logs()`), now, on every frame this sign-in may write, whatever user its VM runs the project's code as (a template project's root VMs excepted); a refusal says why. Write a copy for a variation (`canvas.cloneFrame`), and check the change in the same program: `f.nue.errors()`, a program's .ts edits type-checked as it ends (`typeCheck`), and `canvas.screenshot({ frameId })`, whose picture comes back beside the answer.

The way to change what an existing app looks like or does is a frame of the app itself: its real code, built and running, with your edit in its real components. It is also the fastest way: one call makes the frame, one program edits it and looks, and its picture is the app. A mock is never the answer to a UI change: an HTML frame, a board of screenshots, a "study" route that redraws the screen, or pictures in `public/` arranged to look like the app all show something the app does not do, and nobody can take them home.

## 1. A frame of the app at its current code

- It copies the Library's screen on that route (else the Library's first), on a sandbox of its own, then brings it to the commit in its VM: the copy's own git fetches the branch (or a whole commit id: `repo: '<40 hex>'`), merges it with Dessn's setup kept, runs the app's install when its package files changed, and the engine relaunches on them.
- The item's result says where that is (`upstream`): `done` with the `commit` and how many paths changed, `working` with its `nextCall` (a copy takes its source's code first, then the merge and install: send it again until it is done; nothing runs twice), or `refused` with the files that conflicted (nothing changed).
- A frame you already have (a Library screen's copy, a teammate's frame): `dessn_files_write({ at: <its link>, key, upstream: '<branch>' })` brings it to that branch's head (the Library's branch, as `repo: true` reads it, or another), with the same answer (`sync.brought`).
- Which screen, or where a piece of UI is shown (a bar, a dialog, a panel): `project.surfaces({ query: '<what it shows>' })` in a program first, before any grep or frame: it finds the Library's screens with their routes, and when none is saved, `code`: the component, its file:line and the routes that render it; `project.routes({ frameId })` lists every route and the query parameters each page reads (often a state each).

## 2. Edit its real components, and check it, in one program

`use_dessn` on the frame's page: `const f = await canvas.frame(id)`, then

- find the code: `f.files.grep(['<words on the screen>', '<a component name>'])` gives file and line; `project.designSystem({ q })` names the app's own components;
- write it: `f.files.edit(path, { oldString, newString })` (or `{ edits: [...] }`). Paths are from the repository's root, and every file of the repository is writable, a monorepo's other packages included (`packages/ui/…` beside `apps/web/…`), so you edit the component where it lives, never a copy of it in the app. The answer is the build: landed, or its compile and type errors to fix first (`f.nue.errors()` where the VM runs as `app`);
- look: `canvas.screenshot({ frameId: f.id })` pictures the frame's own build, the app live with your change, beside the answer; `const page = await f.preview.open({ route })`, then `page.click({ text | selector | x, y })`, `page.press({ key })`, `page.type({ text | selector, value })`, `page.evaluate({ expression })` and `page.screenshot({ selector? })`, clicks through it, as Play in Dessn does (each click answers what it changed).

```js
async () => {
  const f = await canvas.frame('<the frame id>')
  const [hit] = await f.files.grep('Your copy', { fixed: true })
  const edit = await f.files.edit(hit.file, { oldString: "'Your copy'", newString: "'Your branch'" })
  const shot = await canvas.screenshot({ frameId: f.id })
  return { file: hit.file, applied: edit.applied, error: edit.error, picture: shot.url }
}
```

## 3. Check that the frame runs the real app

- Show a state with the app's own means: its route and query (`?step=review`), its mock switches (`?dessn_switch=<name>:<option>`; `project.routes({ frameId })` lists them), its fixtures. A state the app has no way into gets one the app's own component reads as where it starts (a query it reads into its state, a fixture row, a mock switch), written in the same frame, so its controls still work from there; a file that draws the state over the page, or a state pinned so its controls can't change it, shows a picture of the app. Each state worth keeping goes on the board with `canvas.explodeStates({ frameId, states: [{ state: '<its route>', title }] })`, and a press from it (`page.click`) shows it plays on: its answer's `unmocked` names a request no mock answers yet.
- A role or a signed-in person is the preview's mock data: `dessn.mocks/personas.mock.ts`'s `viewer` switch picks the persona (`?dessn_switch=viewer:<id>`), and Dessn's generated mocks answer each access check with the value that opens the screen, so every persona can show the admin's screen. The app's real access rules are its own code (`f.files.grep('<the check or a role name>')`).
- Take it home with skill **dessn-implement-frame**: the frame's patch on a branch.
