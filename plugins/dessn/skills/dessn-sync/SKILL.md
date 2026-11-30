---
name: dessn-sync
description: Move code between the person's local clone of their app and Dessn with git, both ways, through the Dessn MCP. Push the local checkout to a Dessn frame (their own copy) and put frames of its routes on a board; or take a Dessn frame's change home into the clone as git (status, a patch to git apply, its commits for git am, a bundle to git fetch) and build it. Use when the user codes locally in a clone of a Dessn project's repository, such as "push my local changes to Dessn", "put my branch on the board", "sync my working tree to Dessn", "take this frame's change into my repo", "bring the design from Dessn into my code", "apply this frame", and when a Dessn frame or page link comes to be built or implemented in this repo (Dessn's copied agent prompt, dessn_guide "implement-frame").
---

# Sync a local checkout with Dessn, both ways

`dessn_guide` topic `files` ("Push a local checkout to a copy") has the push; topic `implement-frame` has the way home.

## The push

1. A copy to push to: `dessn_nodes_create` with a frame item `from: { frame: <the screen's frame>, copy: true }` on a page for the branch (`dessn_pages_create`). Push to the same copy for each later change.
2. The commit both sides share: `at.upstream.commit` from `dessn_files_list` or `dessn_files_read` at the copy.
3. The patch from the person's clone against that commit, without touching their own index (topic `files` has the git lines), the whole local change each time.
4. `dessn_files_write` with `at` (the copy's link), `base` (that commit) and `patch`: it answers the build and the new picture, and with `frames` puts a frame of each route on the page.

## The other way: a frame's change, home

1. `dessn_files_list` with `changes: true` gives the frame's git status against `base.commit`.
2. `dessn_files_read` with `diff: 'patch'` gives its commits as an mbox for `git am`; `diff: 'bundle'` a bundle to `git fetch`.
3. Apply it on a new branch, build it, and make it right for the codebase.
