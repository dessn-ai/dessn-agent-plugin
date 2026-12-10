---
name: dessn-files
description: A Dessn frame's code - read, search and edit it in a use_dessn program (f.files, f.bash, f.git, f.nue), its changes against the repository as git status, a patch, commits or a bundle, a local patch pushed into a frame, routes as frames, config and keys, and a live site's URL as a frame. In Dessn, use when the person asks where something is in the code, to change a frame's code, to take a frame's change home, or to push local changes to a frame.
---

# A frame's code, in one program

A frame is the app's whole repository on its own VM: what it shows is its code. In `use_dessn` on the frame's page, `const f = await canvas.frame(id)` is its handle, and one program reads, searches, edits, checks and looks, in seconds, with no design run:

```js
async () => {
  const [screen] = await project.surfaces({ query: 'New project' })            // the person's words → a saved screen
  const original = await canvas.createFrame({ title: 'New project', from: screen.source, route: screen.route })
  const copy = await canvas.createFrame({ frame: original.id, copy: true, title: 'New project · warmer' })
  const f = await canvas.frame(copy.id)                                          // write the copy, never the original
  const [hit] = await f.files.grep('Give your next project a name.', { glob: 'src/**' })
  const around = await f.files.read({ path: hit.file, from: hit.line - 2, to: hit.line + 2 })
  const edit = await f.files.edit(hit.file, { oldString: 'Give your next project a name.', newString: 'What should we call it?' })
  const errors = await f.nue.errors().catch(e => e.message)                     // build and type errors, where the VM runs as app
  // no wait and no screenshot: the answer brings the edit's build, type check and picture (one still being taken: the next answer)
  await canvas.captionFrame({ frameId: copy.id, caption: 'The dialog asks "What should we call it?" where it gave an order.' })   // what a person sees; the file goes in the answer
  return { at: `${hit.file}:${hit.line}`, around: around.content, edit, errors }
}
```

- **Read and find.** `f.files.grep(pattern | [patterns], { glob?, path?, ignoreCase?, fixed?, context?, mocks? })` → each `{ file, line, text, around }`: search for the exact words on screen (nothing? a shorter piece: text may be split over elements, come from mock data in `dessn.mocks/` (searched only with `mocks: true` or a `path`/`glob` that names them; `mocksLeftOut: { matches, files }` counts what it left out, per pattern in `patterns`), or be uppercased by CSS). `f.files.read(path | [paths] | { path, from, to })`, `f.files.glob('src/**/*.tsx')`, `f.files.list(dir)`. Paths are the repository's, from its root.
- **Write.** `f.files.edit(path, { oldString, newString })` (or `{ edits: [...] }`): exact replacements, all or none; a miss writes nothing and answers `near` (the file's closest lines). `f.files.write(path, content)` a whole file. Copy `oldString` from what you read.
- **A copy, always.** Writing a frame changes it for everyone who sees the page: a variation, a state or a new screen is a copy (`canvas.createFrame({ frame, copy: true, title })`) that you write. A copy at the same screen is code of its own; one at another screen, onto its source's page or beside this program's other copies of that design, shares their code (one design, one tree: an edit shows in all of them, and in Play); `ownCode: true` gives it code of its own. Each copy's answer says which (`tree`). The Library's own frames and a page you only view are refused.
- **Check.** `f.nue.errors()` (build and runtime errors), `f.nue.typeDiagnostics(files)` (a program that edited .ts files answers `typeCheck` at its end by itself), `f.nue.routes()`, `f.bash` and `f.git` run on every frame this sign-in may write, whatever user its VM runs the project's code as (a template project's root VMs excepted). Where one is refused it says why: catch it, as above, and check the build by its picture: the program's answer brings it (one still being taken comes on the next answer).
- **Take the change home as git.** `(await f.files.diff())` answers its `patch` against `base.commit` (the repository commit its code came from), its `branch`, `part.sha256` and, in `next`, the git commands (skill **dessn-implement-frame**). `canvas.frameCode({ frames: [id] })` lists what each frame changed, as paths and hashes, without waking it.
- **Mock data**: `f.nue.data()`, `f.nue.dataRows(name)`, `f.nue.dataWrite(name, edits)` (skill **dessn-mock-data**).

Tools of their own, because a program can't do their part: pushing a local checkout onto a copy (`dessn_files_write { at, key, base, patch }`: your local diff, which a program can't read from your disk, merged three-way; skill dessn-sync), a live site as a frame (`dessn_files_write { at: { site, page } }`: a fetch of the web), a picture uploaded for the board (`at: { assets: page }`), and putting back an earlier version (`dessn_files_write { at, key, restore: <seq> | 'undo' }`: history restores are not in programs). A frame's history, its `seq`s, is a program's read: `(await canvas.get({ frameId })).history` (its turns, direct writes and restores, newest first, ten at a time; `historyBefore: <seq>` reads older ones).

## Config, env and keys

`dessn.config.*` (its `env`, `define`, `alias`, `rspack`, `shims`, …) and the `.env*` files are read when the frame's engine creates its compiler: `env`, `define` and the `.env*` files' public keys (`NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*`, `EXPO_PUBLIC_*`, `REACT_APP_*`) are built into the app's code then, as Next.js inlines `NEXT_PUBLIC_*` at build time. So a write of one of them restarts the frame's compiler, and the write's answer waits for it and says what happened in `restart` (`state`, `ms`, `said`):

- `done`: the engine restarted (a warm restart takes about 20-30 s, a cold one on a big app a few minutes); `build`, `builds` and the picture are of the restarted compiler's first build, which has the new values.
- `applied`: the running engine took the edit in place (routes, design fields), no restart.
- `restarting`: still restarting when the call answered: the preview shows the old values until it is done; a screenshot of the frame meanwhile says so, and one sent ~30 s later shows the restarted app. Nothing else to send.
- `failed`: the app did not start again with the new config (`why`, the engine's words): fix the file with another write, or `restore: 'undo'`.

Where a key goes:

- **A browser key** (a map, analytics or payments publishable key the page sends to its provider anyway): read it in the code from the environment (`process.env.NEXT_PUBLIC_CARTO_API_KEY`, `import.meta.env.VITE_MAPBOX_TOKEN`) and set its value in `dessn.config.ts` `env`: `export default { env: { NEXT_PUBLIC_CARTO_API_KEY: '…' } }`. That file is Dessn's preview config: a take-home diff, patch or bundle leaves it out (`left.reference`), so it never lands in the person's repository, and the frame's own history keeps it. Its values are in the page anyone with the preview or share link loads, as a public key is in production: restrict the key to your domains at its provider, or use one made for previews.
- **Not in the app's code.** A key written into a component is committed to the frame's history, comes back into the person's repository with the take-home diff, and is in the page too. A write that puts a key-looking string into a file says so in its answer (`keys`: the file and what it looks like, never the value) and where it belongs.
- **A private value the server must keep** (a database password, a private API key) has no place in a frame: every `dessn.config` `env` value reaches the page, and the preview runs on sample data and stand-ins (`dessn.mocks/`, `codemode.describe()` in a program). Where the app truly needs a real one, the person gives it to the project's environment in Dessn themselves (setup asks for the keys an app needs): it stays with the project, out of git, and out of the page unless its name is public-prefixed.
- **Reads show a key as `[redacted: <kind>]`**, for everyone, the agent that wrote it too: in `dessn.config.*`, each value that looks like a key; in an env file a read answers (`.env.example`), each value whose name is not public-prefixed. Writing one back keeps it: a whole-file write of what the read answered, or an edit whose `oldString` (and `newString`) holds the line as the read showed it, keeps the value the file holds wherever its placeholder stands, and the file's `kept` says which lines did. To replace one, put its line as the read showed it in `oldString` and the new value in `newString`. A placeholder whose line is gone or renamed is refused, with nothing written. A browser key is still in the page, which is why it is restricted by domain.
