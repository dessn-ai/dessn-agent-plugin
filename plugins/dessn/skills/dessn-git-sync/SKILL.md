---
name: dessn-git-sync
description: Sync a local clone of the app with Dessn both ways, step by step - push the working tree to a copy of a frame as one patch against the shared commit, put its routes on a board, and bring a frame's change home as a git patch, commits or a bundle. In Dessn, use when the person codes locally and asks to push their changes or branch to Dessn, or to take a frame's change into their clone.
---

# Sync a local checkout with Dessn, both ways

A Dessn project holds its app's repository: the Library and every frame are checkouts of it on cloud sandboxes. Someone who codes in their own clone pushes their working tree to a frame's **copy** in one call, and gets back the build and its picture. Their own git (index, branch, stash) is never touched.

## The push

1. **The copy and the commit both sides share, in one `use_dessn` program** on the page you push to (the person's link; with none, a first program on the project's link, which `dessn_projects_search` answers, makes it: `canvas.createPage({ title: 'Local · <branch>' })`, then `project.get()` lists its `url`). The Library's own frames are never written: the program finds this branch's frame, or makes it from a Library screen once, and reads `base.commit` (U), the repository commit the Library was built from:

   ```js
   async () => {
     const branch = 'my-branch'
     let target = (await canvas.frames()).find(n => n.title === `Local · ${branch}`)
     if (!target) {
       const [screen] = await project.surfaces({ query: 'Dashboard' })
       target = await canvas.createFrame({ title: `Local · ${branch}`, from: screen.source, route: screen.route })
     }
     const { base } = await (await canvas.frame(target.id)).files.diff()
     const { link } = (await canvas.get({ frameId: target.id })).frame
     return { link, U: base.commit, check: base.check }
   }
   ```

   Push to the same frame for every later change: it keeps what was last pushed. The frame's own `commit` is Dessn's and no clone has it; U is the repository's.
2. **The patch, from the person's clone, without touching their index:**

   ```sh
   U=<at.upstream.commit>
   git cat-file -e "$U^{commit}" 2>/dev/null || git fetch origin "$U"
   tmp=$(mktemp); cp "$(git rev-parse --git-dir)/index" "$tmp"
   GIT_INDEX_FILE=$tmp git add -A
   GIT_INDEX_FILE=$tmp git diff --cached --binary --full-index "$U" > /tmp/dessn.patch   # add --relative=<subdir> when at.upstream.subdir is set
   rm -f "$tmp"
   ```

   This is everything that differs from U: uncommitted edits, new files (`.gitignore` respected) and local commits. Always send the whole diff against U, never only what changed since the last push.

   Check the patch is not empty (`wc -c /tmp/dessn.patch`): a failed `git fetch` (a shell with no network) or a wrong U leaves an empty file, and Dessn refuses an empty push.

   No `base.commit`, or git can neither find nor fetch it (a project from an uploaded folder, a checkout made from Dessn's own files, a remote without that commit, a shell with no network): diff the same way against the commit your checkout started from, the one before your changes, and pass that commit as `base`. Don't fall back to writing files one by one: the copy finds the code the patch applies to (its upstream, else its own), and later pushes stay on that base.
3. **Push:** `dessn_files_write({ at: <the frame's link>, key: <new each push>, base: U, patch: <the file's text> })`. Add `frames` (below) to put routes on the board in the same call. The push is a tool of its own, not a program: the patch is on your disk, and the push merges it three-way into the frame's files, in parts when it is big.

## What comes back

- `build`: the build the push caused (compile, runtime and type errors), and `picture` (the copy's new picture, or `nextCall` to wait for it).
- `sync.counts` and its lists: `written`; `merged` (merged with the copy's own changes, such as Dessn's preview lines or a design run's edits); `deleted`; `skipped` (Dessn's own files `.dessn/`, `dessn.mocks/`, `dessn.config.*`, plus private values, `node_modules`, links and submodules, each with why; pass `include: ['dessn.mocks/**']` to push mocks); `conflicts`.
- **The merge is three-way from the last push.** Lines the copy changed since then stay. A local revert reverts in the copy. The same patch twice writes nothing.
- **A conflict** is a file the copy changed on the same lines since the last push. It is never written with conflict markers. `sync.conflicts[].hunk` shows both sides. Settle it locally and push again, or send that file whole without `base` (`files: [{ path, content }]`, which overwrites it).
- **A push lands whole or not at all.** A conflict, or a path outside the repository (`..`, a link, `.git`), refuses the push and no file changes. A write that fails part way puts back what it had written. Paths are the repository's, from its root, as `git diff` names them (a monorepo's `packages/…` too).
- `sync.applied: false` means nothing was pushed and no file changed. `why` says why: git's words when the patch does not apply to U (diff against U exactly), or each refused file with its reason.
- `status: 'working'` (a sleeping copy boots in 10 to 40 s, or a big merge): send the same call again with the same key for its answer.

## Big pushes

A patch past about 24,000 bytes goes in parts, through MCP calls alone (no network needed in your shell, as in Codex's sandbox):

1. Split it at line ends and get each part's sha256:
   ```sh
   f=/tmp/dessn.patch; LC_ALL=C awk -v max=24000 -v f="$f" '{n=length($0)+1; if (s && s+n>max) {close(p); i++; s=0} p=sprintf("%s.part%04d", f, i+1); printf "%s\n", $0 > p; s+=n}' "$f" && shasum -a 256 "$f" "$f".part*
   ```
2. Send each part: `dessn_files_write({ at, key, base: U, patch: <the text of /tmp/dessn.patch.part0001, exactly>, part: { index: 1, of: <how many parts>, sha256: <its sha256> }, content: { sha256: <the whole file's> } })`, the same key on every part. Each answer (`status: 'parts'`) names the next part's call; a part sent twice is kept once, and the call that brings the last part applies the push.


## Frames of what runs locally

`frames` on the push makes frames of the copy's routes once its build is done. They go on the copy's page (or `page`), laid out in a grid. Each frame shows the pushed code, and every later push rebuilds them all.

```js
dessn_files_write({ at, key, base: U, patch, frames: { routes: ['/', '/settings?tab=team'] } })
```

- `routes`: a list of routes (a query string is fine), `'all'` (every page in the app's route table), or `'surfaces'` (the Library's surfaces). A route with parameters (`/projects/:id`) takes a Library surface's concrete route, or the engine's sample (`guessed: true`). If neither exists, it's skipped and the answer says why.
- `layout: { as: 'grid' | 'sections', perRow? }`: sections group the frames by first path segment.
- The answer's `frames` lists `made` (each `id`, `route` and `size`: a frame is as tall as its page, and one whose picture is still coming says `fit.pending` and fits itself once it lands), `existing` (that route already has a frame of this copy on the page) and `skipped`. Past 24 frames, `more.nextCall` makes the rest.
- Not sure of a view's route? In a program, `project.routes({ frameId })` lists the app's routes from the frame's code and `project.surfaces()` each Library screen's. Views selected by a query string (`/?view=completed`) are routes too.

Designs that are steps (an onboarding, a wizard, a walkthrough, a checkout) go on the board as their flow once pushed: each step a frame of the pushed copy at the state that shows it (`canvas.explodeStates({ frameId, states: [{ state: '<the step's route or parameter>', steps?, title: '2 · <step>', after: { id: <the step before>, label: '<what moves the person on>' } }] })`, or a step's own route), in the order a person meets them, joined by arrows, under one title (skill dessn-flows-plan). The person's screenshots of their build, if they gave some, go beside the steps as the reference to compare with, not in place of them: a picture plays nothing.

Show the person the page in the chat (`dessn_show` with its link). Where the chat can't show it, or they already have it open in Dessn, give its link, and a picture of the board: `canvas.viewBoard()` in a program.

## The other way: take a frame's change home

A frame is a git checkout of the same repository with its own history, so its change comes home as git. No ZIP, no file-by-file copying.

1. **Its change, in one `use_dessn` program** with the frame's link as `page`:

   ```js
   async () => {
     const id = '<the frameId>'
     const { patch, base, branch, part, counts, next } = await (await canvas.frame(id)).files.diff()
     const { frames: [code] } = await canvas.frameCode({ frames: [id] })
     await canvas.screenshot({ frameId: id })                    // the picture to build against, beside the answer
     return { base, branch, part, counts, changed: code.changed.map(c => `${c.status} ${c.path}`), next, patch }
   }
   ```

   - `base.commit` is the repository commit the frame's code came from (`base.check` the command that says your clone has it); `branch` the frame's own (`dessn/<name>`, the name its card shows); `counts` and `changed` what it changed. Write `patch` to `part.file` exactly as it came, every byte, and check its sha256 against `part.sha256`; a long one comes in parts (`part.of`), and `next` spells how to read the rest and the git commands.
   - Dessn's preview context (its mock switches, the generated mocks a frame shows data from, `.dessn/`) is marked `reference: true` in `changed` and left out of `patch`: read it to see what data the design expects, never ship it.
   - The frame's commits instead of one patch: `dessn_files_read({ at: <the frame's link>, diff: 'patch' })` (an mbox for `git am -3`) or `diff: 'bundle'` (its branch, to `git fetch /tmp/dessn-frame.bundle refs/heads/<branch>:refs/remotes/<branch>`), tools of their own since a program answers the one patch. A sign-in that can't open a frame's files in a program (an API key, a web connector) takes the patch the same way, `diff: true`.
2. **A new branch at the base.** `base.check` says whether the clone has the commit (`git cat-file -e <commit>^{commit} || git fetch origin <commit>`). Then `git switch -c <branch> <base.commit>`, or `git switch -c <branch>` from your branch if it still has base.commit's version of those files (`git apply --check` says). `<branch>` is the answer's `branch` when it has one (`dessn/<name>`: the frame's own branch in Dessn, the name its card shows and its VM is on), else `dessn/<frame title>`. HEAD not being base.commit is no reason to type the change by hand.
3. **Apply and commit.** `git apply --check /tmp/dessn-frame.patch && git apply /tmp/dessn-frame.patch` (`-3` merges it onto a branch that moved on). Apply it rather than retyping the edits: git checks every line against your files.

   Then commit it as it came, before you change anything: `git commit -m "<frame title> from Dessn"`, the frame link in the body. That commit is the design's code as Dessn made it. A patch whose formatting isn't this repo's still applies: the formatter runs in the next step, as its own commit.

   Only a change of several MB comes as `download`: a short-lived private URL. Use it only in `curl -fsS -o <file> '<url>'`, never print it, and check `download.sha256`.
4. **Make it right on top, then build.** The frame's commit is the code that renders the design. In commits on top of it, run the repo's formatter and lint, keep its frontend values (components, markup, styles, copy), and build data wiring and mocks the codebase's real way. Build the app and run its tests, and compare the result with the frame's picture. Skill **dessn-implement-frame** has the rest. Tell the person the branch and its commits.

"patch does not apply" means the clone isn't at `base.commit` there: check it out, or use `git apply -3`. Reading is enough with the Read permission (`dessn:read`), an API key included.

## Good to know

- Pushing, and a frame's files in a program, are open to a connection that can write a frame's code: if this connection writes a frame's code, push. One that can't gets `forbidden`, with what lifts it.
- A folder with no git: send `files` with `base` instead of `patch`. Each entry is `{ path, content | contentBase64 | delete: true }`, covering every file that differs from what was last pushed, and it merges the same way.
- Writes take a `key` of your own. The same key and input never writes twice, so a retry is safe. Use a new key for each new push.
- An app that Dessn can't run (a native app, a backend Dessn has no mocks for) can still go on the board as pictures. Screenshot the local dev server and upload each picture (`dessn_files_write({ at: { assets: page }, name, upload: true })`, then an image node: use_dessn's `canvas.createImage({ asset: url })`, which also takes the bytes itself). They are static: use this as a fallback only.
