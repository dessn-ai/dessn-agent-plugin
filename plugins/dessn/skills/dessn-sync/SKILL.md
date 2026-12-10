---
name: dessn-sync
description: Move code between the person's local clone of their app and Dessn with git, both ways, through the Dessn MCP. Push the local checkout to a Dessn frame (their own copy) and put frames of its routes on a board; or take a Dessn frame's change home into the clone as git (status, a patch to git apply, its commits for git am, a bundle to git fetch) and build it. Use when the user codes locally in a clone of a Dessn project's repository, such as "push my local changes to Dessn", "put my branch on the board", "sync my working tree to Dessn", "take this frame's change into my repo", "bring the design from Dessn into my code", "apply this frame", and when a Dessn frame or page link comes to be built or implemented in this repo (Dessn's copied agent prompt).
---

# Sync a local checkout with Dessn, both ways

A Dessn project holds its app's repository: the Library and every frame are checkouts of it on cloud sandboxes. Someone who codes in their own clone pushes their working tree to a frame's **copy** in one call, and gets back the build and its picture; a frame's change comes home the same way, as git. Their own git (index, branch, stash) is never touched.

## The steps

1. **The copy and the commit both sides share.** In one `use_dessn` program on the page you push to: find or make this branch's frame (`Local · <branch>`, a copy of a Library screen: `canvas.createFrame({ title, from: screen.source, route: screen.route })`), then `(await canvas.frame(id)).files.diff()` answers `base.commit` (the repository commit both sides have) and `canvas.get({ frameId: id })` the frame's `link`. Push to the same frame every time: it keeps what was last pushed.
2. **The patch, from the person's clone, without touching their index:**

   ```sh
   base=<base.commit>
   git cat-file -e "$base^{commit}" 2>/dev/null || git fetch origin "$base"
   tmp=$(mktemp); cp "$(git rev-parse --git-dir)/index" "$tmp"
   GIT_INDEX_FILE=$tmp git add -A
   GIT_INDEX_FILE=$tmp git diff --cached --binary --full-index "$base" > /tmp/dessn.patch
   rm -f "$tmp"; wc -c /tmp/dessn.patch
   ```

   It is the whole local change against that commit (uncommitted edits, new files, local commits): always send all of it. An empty file means the fetch failed or the commit is wrong; Dessn refuses an empty push.
3. **The push:** `dessn_files_write({ at: <the frame's link>, key: <new each push>, base: <base.commit>, patch: <the file's text> })`. Add `frames: { routes: ['/', …] }` to put frames of those routes on the page. It answers the build and the new picture; a conflict refuses the whole push and says which lines, and `status: 'working'` asks for the same call again with the same key.
4. **A patch past about 24,000 bytes goes in parts:** split it at line ends and take each part's sha256 and the whole file's:

   ```sh
   f=/tmp/dessn.patch; LC_ALL=C awk -v max=24000 -v f="$f" '{n=length($0)+1; if (s && s+n>max) {close(p); i++; s=0} p=sprintf("%s.part%04d", f, i+1); printf "%s\n", $0 > p; s+=n}' "$f" && shasum -a 256 "$f" "$f".part*
   ```

   Send each part with the same key: `patch: <the part's text, exactly>, part: { index, of, sha256 }, content: { sha256: <the whole file's> }`. The call that brings the last part applies the push.

The way home: in a program on the frame's page, `(await canvas.frame(id)).files.diff()` answers `patch`, `base` and `branch`. Write the patch to a file exactly as it came, then `git switch -c <branch> <base.commit>` (fetch the commit first if the clone lacks it), `git apply --check` and `git apply`, and commit it; then make it right for the codebase on top, build and test it. Its commits instead: `dessn_files_read({ at: <the frame's link>, diff: 'patch' })` for `git am -3`.

Tell the person the page link, or the branch and its commits.
