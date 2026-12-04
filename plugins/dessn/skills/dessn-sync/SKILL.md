---
name: dessn-sync
description: Move code between the person's local clone of their app and Dessn with git, both ways, through the Dessn MCP. Push the local checkout to a Dessn frame (their own copy) and put frames of its routes on a board; or take a Dessn frame's change home into the clone as git (status, a patch to git apply, its commits for git am, a bundle to git fetch) and build it. Use when the user codes locally in a clone of a Dessn project's repository, such as "push my local changes to Dessn", "put my branch on the board", "sync my working tree to Dessn", "take this frame's change into my repo", "bring the design from Dessn into my code", "apply this frame", and when a Dessn frame or page link comes to be built or implemented in this repo (Dessn's copied agent prompt, dessn_guide "implement-frame").
---

# Sync a local checkout with Dessn, both ways

A Dessn project holds its app's repository: the Library and every frame are checkouts of it on cloud sandboxes. Someone who codes in their own clone pushes their working tree to a frame's **copy** in one call, and gets back the build and its picture; a frame's change comes home the same way, as git. Their own git (index, branch, stash) is never touched.

**First, read the steps from Dessn: `dessn_guide({ topic: 'sync' })`.** They are the server's, written for the tools this connection lists, so they hold even where this skill is older than Dessn. Follow them as they come; the outline below is what they do, so you know where you are.

## The push, in outline

1. A copy of a Library screen on a page for this branch (the person's link, or a page one program makes), and the repository commit both sides share (U, the copy's `base.commit`).
2. The patch from the person's clone against U, made without touching their index: the whole local change each time (uncommitted edits, new files, local commits).
3. The push: one call with the copy's link, a new `key`, `base: U` and the patch; a big patch goes in parts or by upload. It answers the build and the new picture, and can put a frame of each route on the page.

The merge is three-way from the last push: what the copy changed since stays, and a conflict refuses the whole push, never written with markers.

## The other way, in outline

1. The frame's change as a git patch against the repository commit it came from (or its commits as an mbox, or a bundle).
2. A new branch at that commit in the clone, `git apply` (or `git am -3`), committed as it came.
3. Then make it right for the codebase on top, build and test it (`dessn_guide` topic `implement-frame`).

Tell the person the page link, or the branch and its commits.
