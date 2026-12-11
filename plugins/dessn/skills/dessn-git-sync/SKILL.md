---
name: dessn-git-sync
description: Sync a local clone of the app with Dessn both ways, step by step - push the working tree to a copy of a frame as one patch against the shared commit, put its routes on a board, and bring a frame's change home as a patch, commits or a bundle. In Dessn, use when the person codes locally and asks to push their changes or branch to Dessn, or to take a frame's change into their clone.
---

# Sync a local checkout with Dessn, both ways

A Dessn project holds its app's repository: the Library and every frame are checkouts of it on cloud sandboxes. Someone who codes in their own clone pushes their working tree to a frame's **copy** in one call, and gets back the build and its picture. Their own git (index, branch, stash) is never touched.

## The push

1. **The copy and the commit both sides share, in one `use_dessn` program** on the page you push to: the person's link, else a page canvas.createPage makes ("Local · <branch>") in a first program on the project's link from `dessn_projects_search` (project.get() lists its url). The Library's own frames are never written: the program finds the frame titled "Local · <branch>", or makes it once from a Library screen (`canvas.createFrame({ title, from: screen.source, route: screen.route })`, the screen from project.surfaces), then reads `(await canvas.frame(id)).files.diff()`: base.commit is U, the repository commit the Library was built from, and base.check tests a clone has it; canvas.get({ frameId }) answers the frame's link.

   Push to the same frame for every later change: it keeps what was last pushed. The frame's own commit is Dessn's and no clone has it; U is the repository's.
2. **The patch, from the person's clone, without touching their index.** If the clone lacks U, fetch it from origin. Copy the clone's index file to a temporary file and, with GIT_INDEX_FILE set to that copy, stage everything and write the staged diff against U with `--binary --full-index` (and `--relative=<subdir>` when at.upstream.subdir is set) to /tmp/dessn.patch; then delete the temporary index.

   That is everything that differs from U: uncommitted edits, new files (.gitignore respected) and local commits. Always send the whole diff against U, never only what changed since the last push. Check the patch is not empty: a failed fetch (a shell with no network) or a wrong U leaves an empty file, and Dessn refuses an empty push.

   No base.commit, or the clone can neither find nor fetch it (an uploaded folder, a checkout of Dessn's own files, a remote without it, no network): diff the same way against the commit your checkout started from and pass that commit as base. Don't fall back to writing files one by one: the copy finds the code the patch applies to (its upstream, else its own), and later pushes stay on that base.
3. **Push:** `dessn_files_write({ at: <the frame's link>, key: <new each push>, base: U, patch: <the file's text> })`; add frames (below) to put routes on the board in the same call. It is a tool of its own, not a program (the patch is on your disk), and merges three-way into the frame's files.

## What comes back

- build: the build the push caused (compile, runtime and type errors), and picture (the copy's new picture, or nextCall to wait for it).
- sync.counts and its lists: written; merged (with the copy's own changes, such as Dessn's preview lines or a design run's edits); deleted; skipped (Dessn's own files .dessn/, dessn.mocks/ and dessn.config.*, plus private values, node_modules, links and submodules, each with why; `include: ['dessn.mocks/**']` pushes mocks); conflicts.
- **The merge is three-way from the last push:** lines the copy changed since then stay, a local revert reverts in the copy, the same patch twice writes nothing.
- **A conflict** is a file the copy changed on the same lines since the last push, never written with markers; sync.conflicts[].hunk shows both sides. Settle it locally and push again, or send that file whole without base (`files: [{ path, content }]` overwrites it).
- **A push lands whole or not at all:** a conflict, or a path outside the repository (.., a link, .git), refuses it and no file changes; a write that fails part way puts back what it wrote. Paths are the repository's from its root, as the diff names them (a monorepo's packages/… too).
- sync.applied false: nothing was pushed and no file changed. why says why: git's words when the patch does not apply to U (diff against U exactly), or each refused file with its reason.
- status 'working' (a sleeping copy boots in 10 to 40 s, or a big merge): send the same call again with the same key for its answer.

## Big pushes

A patch past about 24,000 bytes goes in parts, through MCP calls alone (no network needed in your shell, as in Codex's sandbox):

1. Split it at line ends into parts of at most 24,000 bytes each (bytes, not characters), /tmp/dessn.patch.part0001 and on, and take each part's sha256 and the whole file's.
2. Send each part, the same key on every one: `dessn_files_write({ at, key, base: U, patch: <the part's text, exactly>, part: { index: 1, of: <how many parts>, sha256: <its sha256> }, content: { sha256: <the whole file's> } })`. Each answer (status 'parts') names the next part's call; a part sent twice is kept once, and the call that brings the last part applies the push.


## Frames of what runs locally

frames on the push, such as `frames: { routes: ['/', '/settings?tab=team'] }`, makes frames of the copy's routes once its build is done, on the copy's page (or page), in a grid. Each shows the pushed code, and every later push rebuilds them all.

- routes: a list (a query string is fine), 'all' (every page in the app's route table) or 'surfaces' (the Library's). A route with parameters (/projects/:id) takes a Library surface's concrete route, or the engine's sample (guessed: true); with neither, it's skipped and the answer says why.
- `layout: { as: 'grid' | 'sections', perRow? }`: sections group the frames by first path segment.
- The answer's frames lists made (each id, route and size: as tall as its page; one whose picture is still coming says fit.pending and fits itself once it lands), existing (a frame of this copy at that route is already on the page) and skipped. Past 24 frames, more.nextCall makes the rest.
- Not sure of a view's route? In a program, `project.routes({ frameId })` lists the app's routes from the frame's code and project.surfaces() each Library screen's. Views a query string selects (/?view=completed) are routes too.

Designs that are steps (an onboarding, a wizard, a checkout) go on the board as their flow once pushed: each step a frame of the pushed copy at the state that shows it (canvas.explodeStates, each state with its route or parameter, title and after: the step before and what moves the person on; or a step's own route), in order, joined by arrows, under one title (skill dessn-flows-plan). Screenshots the person gave of their build go beside the steps as the reference, never in place of them: a picture plays nothing.

Show the person the page in the chat (`dessn_show` with its link); where the chat can't, or they have it open in Dessn, give its link and a picture of the board (canvas.viewBoard() in a program).

## The other way: take a frame's change home

A frame is a Git checkout of the same repository with its own history, so its change comes home as git, never a ZIP or file-by-file copying.

1. **Its change, in one `use_dessn` program** with the frame's link as page: `(await canvas.frame(id)).files.diff()` answers patch, base (base.commit, the repository commit the frame's code came from; base.check tests your clone has it), branch (the frame's own, dessn/<name>, the name its card shows), part, counts and next; `canvas.frameCode({ frames: [id] })` lists what changed, Dessn's preview context (mock switches, generated mocks, .dessn/) marked reference: true and left out of the patch: read it for the data the design expects, never ship it. canvas.screenshot gives the picture to build against.
   - Write the patch to part.file exactly as it came, every byte, and check its sha256 against part.sha256; a long one comes in parts (part.of), and next says how to read the rest.
   - The frame's commits instead: `dessn_files_read({ at: <the frame's link>, diff: 'patch' })`, an mbox to apply three-way, or `diff: 'bundle'`, its branch to fetch from the bundle file into a remote-tracking ref; tools of their own, since a program answers the one patch. A sign-in that can't open a frame's files in a program (an API key, a web connector) takes the patch there too, `diff: true`.
   - Only a change of several MB comes as download: a short-lived private URL. Fetch it straight to a file, never print it, and check download.sha256.
2. **A new branch at base.commit** (fetch it from origin if the clone lacks it), or from your own branch if it still has base.commit's version of those files (a dry-run apply says). Name it the answer's branch (the frame's own in Dessn, its VM is on it), else dessn/<frame title>. HEAD not being base.commit is no reason to type the change by hand.
3. **Apply and commit.** Check the patch applies, then apply it (three-way when the branch moved on): Git checks every line against your files, so never retype the edits. Commit it as it came, before you change anything, as "<frame title> from Dessn" with the frame link in the body: that is the design's code as Dessn made it, formatting and all. "patch does not apply" means the clone isn't at base.commit there: check it out, or apply three-way.
4. **Make it right on top, then build.** In commits on top of the frame's: the repo's formatter and lint, its frontend values kept (components, markup, styles, copy), data wiring and mocks built the codebase's real way. Build, run the tests and compare with the frame's picture (skill **dessn-implement-frame** has it whole). Tell the person the branch and its commits.

Reading is enough with the Read permission (dessn:read), an API key included.

## Good to know

- Pushing, and a frame's files in a program, are open to a connection that can write a frame's code; one that can't gets forbidden, with what lifts it.
- A folder with no git: send files with base instead of patch. Each entry is `{ path, content | contentBase64 | delete: true }`, covering every file that differs from what was last pushed, and it merges the same way.
- Writes take a key of your own: the same key and input never writes twice, so a retry is safe. A new key for each new push.
- An app that Dessn can't run (a native app, a backend Dessn has no mocks for) can still go on the board as pictures, static, as a fallback only: screenshot the local dev server, upload each picture (`dessn_files_write({ at: { assets: page }, name, upload: true })`) and place it with `canvas.createImage({ asset: url })` in a program, which also takes the bytes itself.
