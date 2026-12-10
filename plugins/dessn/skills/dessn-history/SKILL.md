---
name: dessn-history
description: A frame's version history - what each past agent turn asked for and changed, comparing the frame with an earlier version, restoring an earlier version, and undoing a restore. In Dessn, use when the person wants to go back, undo a turn, see what changed when, or bring back how a frame looked before.
---

# A frame's version history

Every agent turn that changes a frame's code is a version: a commit in the frame's sandbox, the build made from it, and the frame's picture at that build. The frame's History panel (⇧⌘Y) lists them, and so does `f.history()`. A restore is a version too: history is append-only, so going back adds an entry ("Restored to …") and nothing is lost.

## Read it

```js
const f = await canvas.frame(frameId)
const h = await f.history()                  // newest first, 40 at a time
// h.entries: [{ seq, kind: 'turn' | 'restore', at, title, summary?, by, files?, filesChanged?, insertions?, deletions?, commit?, restorable, buildPending?, current? }]
// h.current: the version the frame shows now, when it is not one of the entries (an edit since the last turn, a fresh copy)
// h.origin: where the frame began (its start, or the copy it was made from); h.copiedFrom: the frame it was copied from
const older = h.next ? await f.history({ before: h.next }) : null
return h.entries.map(e => [e.seq, e.at, e.title, e.files?.slice(0, 5)])
```

- `title` is what the person asked for in that turn (else the agent's summary); `files` lists `status path` (A added, M modified, D deleted).
- `current: true` marks the entry the frame shows now.
- The commits are in the frame's git: `f.bash('git log --oneline -20', { cwd: '/workspace' })`, and `git diff <commit> HEAD -- <path>` compares a past version with now. A version's `commit` is its first 12 hex.

## Restore and undo

```js
const done = await f.restore(12)             // the seq of the version to bring back
// { ok: true, restoreSeq, applied, previousSeq, keptUncommittedWork? }  or  { ok: false, error }
const undone = await f.undoRestore()         // the version current before the newest restore comes back
```

- This is the History panel's own Restore: the frame shows that version at once (its picture, its preview and its code). Other frames, and copies of this frame, keep their own versions; frames that share this frame's sandbox (state frames exploded from it) move with it.
- A running sandbox moves its files to the version's as a new commit on top of what it had, so a turn after a restore builds on the restored code. Uncommitted work in it is first kept as a commit of its own (`keptUncommittedWork`), and `undoRestore` brings it back.
- `applied` says how the sandbox took it: `in-place` (running, files moved now), `next-boot` (not running: the next start checks the version out), `restart` (the sandbox stopped so its next start boots the version), `none` (it already had it).
- A turn whose build has not landed yet (`buildPending`) cannot be restored until it does; `restorable: false` says which ones. `{ ok: false, error }` changes nothing.
- Restoring, like the panel's Restore, needs a write seat on the page and the workspace's restore switch on; the error says when either is missing.
