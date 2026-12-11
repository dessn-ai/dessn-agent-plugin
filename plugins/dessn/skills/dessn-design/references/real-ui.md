# Change an app's real UI in a frame

## The program way

In `use_dessn` on the frame's page, `const f = await canvas.frame(id)`: `f.files.read(path | [paths])`, `edit(path, { oldString, newString })`, `write(path, content)`, `grep(pattern)`, `glob(pattern)` and `list(path?)` read and change its code; `f.bash`, `f.git` and `f.nue` (`errors()`, `routes()`, `data()`, `logs()`) work on frames this sign-in may write, whatever user its VM runs as (except a template project's root VMs); a refusal says why. Vary a copy (`canvas.cloneFrame`); check in the same program: `f.nue.errors()`, `typeCheck` (.ts edits, checked as it ends) and `canvas.screenshot({ frameId })`.

Change an existing app's look or behaviour in a frame of the app: its real code, running, your edit in its real components. Never a mock (an HTML frame, screenshots, a "study" route redrawing it, pictures in `public/`): it shows what the app doesn't do.

## 1. A frame of the app at its current code

- It copies the Library's screen on that route (else its first) to its own sandbox, then to the commit: its git fetches the branch (or commit id: `repo: '<40 hex>'`), merges keeping Dessn's setup, reinstalls if package files changed, and the engine relaunches.
- Its `upstream`: `done` (the `commit`, paths changed), `working` (send `nextCall` until done; nothing reruns) or `refused` (the conflicting files; nothing changed).
- A frame you have: `dessn_files_write({ at: <its link>, key, upstream: '<branch>' })` brings it to that branch's head (the Library's, as `repo: true` reads it, or another): same answer, `sync.brought`.
- Which screen, or where a piece of UI shows: `project.surfaces({ query: '<what it shows>' })` before any grep or frame: Library screens with routes, or with none saved `code`: the component, file:line, routes rendering it. `project.routes({ frameId })` lists every route and the query parameters each reads (often a state each).

## 2. Edit its real components, and check it, in one program

With `const f = await canvas.frame(id)`:

- find: `f.files.grep(['<words on the screen>', '<a component name>'])` (file and line); `project.designSystem({ q })` (its components);
- write it: `f.files.edit(path, { oldString, newString })` (or `{ edits: [...] }`). Paths are from the repository root; every file is writable, a monorepo's other packages too (`packages/ui/…` beside `apps/web/…`): edit the component where it lives, never a copy. It answers the build: landed, or errors to fix (`f.nue.errors()` where the VM runs as `app`);
- look: `canvas.screenshot({ frameId: f.id })` is the frame live with your change; `const page = await f.preview.open({ route })`, then `page.click({ text | selector | x, y })`, `page.press({ key })`, `page.type({ text | selector, value })`, `page.evaluate({ expression })`, `page.screenshot({ selector? })` click through it like Play, each answering what changed.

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

- Show a state the app's way: route and query (`?step=review`), mock switches (`?dessn_switch=<name>:<option>`, listed by `project.routes({ frameId })`), fixtures. A state with no way in gets one its component starts from (a query read into state, a fixture row, a mock switch), so its controls work; one drawn over the page or pinned is a picture. Board each with `canvas.explodeStates({ frameId, states: [{ state: '<its route>', title }] })`; a press from it (`page.click`) shows it plays on (`unmocked`: a request no mock answers).
- A role or signed-in person is mock data: the `viewer` switch of `dessn.mocks/personas.mock.ts` picks it (`?dessn_switch=viewer:<id>`); generated mocks pass every access check (any persona sees the admin's screen). Real access rules are the app's code (`f.files.grep('<the check or a role name>')`).
- Take it home: skill **dessn-implement-frame** (the frame's patch on a branch).
