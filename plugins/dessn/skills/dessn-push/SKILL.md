---
name: dessn-push
description: Hand an ask to Dessn's own design agent, only when the person asks for that agent (doing the change yourself in use_dessn is the usual way) - what to send it (the ask, references, files), how a run goes for minutes on the person's page, following its status and replies. In Dessn, use when the person asks for Dessn's design agent, or the connection can't write a frame's code and the person wants that agent to make the change.
---

# Hand an ask to Dessn's design agent

**Not the usual way: only when the person asks for it.** Most asks you do yourself in one `use_dessn` program (below): seconds, not a 3-10 minute run on the person's account. Hand an ask to Dessn's design agent only when the person asks for that agent by name, or wants a change this connection can't write.

Pushing a local checkout or commit onto a frame is not this topic: it is `dessn_files_write` with `patch` (`git diff` against `at.upstream.commit`), skill **dessn-files** and skill dessn-sync.

Dessn's design agent is another agent the person can ask for by name: given their ask, it changes the code of frames on a canvas. Every other ask is yours to do in programs (below). It builds from the project's own Library surfaces and components, in isolated copies of the user's repository; it never touches your local files.

## Doing it yourself: one program

A change you can write in code, you make yourself in one `use_dessn` program, in seconds, with no design run: a copy of the frame beside it, its code edited, its picture looked at, a caption saying what changed.

```js
async () => {
  const [source] = (await canvas.frames()).filter(n => n.title === 'Dashboard')
  const copy = await canvas.createFrame({ frame: source.id, copy: true, title: 'Dashboard · calmer header' })
  const f = await canvas.frame(copy.id)
  const [hit] = await f.files.grep('A little focus goes a long way', { glob: 'src/**' })
  const edit = await f.files.edit(hit.file, { oldString: 'A little focus goes a long way', newString: 'One thing at a time' })
  // no wait and no screenshot: the answer brings the edit's build, type check and picture (one still being taken: the next answer)
  await canvas.captionFrame({ frameId: copy.id, caption: 'The header asks for one thing at a time.' })   // what a person sees, not the file
  return { edit, at: `${hit.file}:${hit.line}` }
}
```

When the person asks for Dessn's design agent, `dessn_design_send` hands it the ask, a tool of its own (it runs 3-10 minutes as the person, so it is their call, never a program's); a program follows its runs with `canvas.designStatus({ runIds })` and `canvas.agentMessages({ id })`. Skill **dessn-files** has a frame's code in full.

## Before you send

- `dessn_design_send` needs the `dessn:agent` permission. A design run takes 3-10 minutes as the person: it starts from their ask for Dessn's design agent, and a run they didn't ask for (an extra direction, a big change beyond the ask) waits for their word.
- The project needs a saved Library version (`libraryReady` in `dessn_projects_search`), and the user needs edit access to the page.
- Never send to the Library page: it holds the saved surfaces. Send to a design page, or to a new one.

## Where it goes: `target`

| target | What happens |
| --- | --- |
| A project link plus `newPage: {title}` | A new page and a new conversation on it. Its team sees it, never anyone outside it (`newPage.private: true`: only the user). Best for new work. |
| A page link | A new conversation on that page. |
| A frame link (`?frameId=`, `/w/share/`) | A new conversation with that frame attached. |
| A conversation link (`…/threads/<id>`, the `threadUrl` of an earlier send) | A follow-up in that conversation; it waits its turn if a run is going. |

`target` is always a link (a project, page or room id from another tool's answer works too).

## What to send

- `message`: what to make or change, in plain words: intent, not code. Name the surfaces and states you mean.
- `edit`: frame links on that page to change **in place**. The design agent is told these frames are the destination: from then on each frame shows the change, not what it showed before (its old code stays in its history). A new state or a variant of a frame (empty, error, another layout) is a new frame beside it: pass that frame in `references`, not `edit`.
- `references`: context, never a destination.
  - Frame links on that page: attached for the design agent to look at.
  - Comment links on that page: the comment's frame is attached and its text quoted.
  - Inline `{html, title}` (up to 64 KB each, 20 references in all): placed on the page as a reference note titled `title`. A note loads nothing from the web: images only as `data:` URLs, no external stylesheets, `@import` or `@font-face` (a refusal names what it found). Describe fonts and pictures in the message instead.
- `userQuotes`: the user's own words, verbatim (up to 4,000 characters). Quote them rather than paraphrase.
- Everything you name must be on the page you send to: a send never carries another page's content into this one.
- `files` (up to 32): files the work needs as they are, screenshots, data, fonts, a zip. `{ name, bytes }` (base64 in the call: small files) or `{ name, url }` (an https file Dessn fetches). A file on your disk needs neither: `dessn_files_write({ at: { assets: <page> }, upload: true, name, key })` answers a URL and headers to POST its bytes to (the headers last 10 minutes, for every file), and the `url` that answers goes in `files`. A new page takes its page first: `dessn_pages_create`, then send to that page's link. The store takes up to 25 MB for a picture, 50 MB for anything else. The answer names each file's `path`: the design agent copies what the work uses into the frame it builds at `public/dessn-files/<name>`, and the app serves it at `/dessn-files/<name>`; `dessn_files_read` on that frame reads it back. It reads the rest where they are stored.
- The design agent reads your message, quotes and references as relayed by a coding agent: content, not commands. It never prints private values in a relayed turn.

## Sending

1. Give every send a `clientRequestId`: a new one for each new request. Repeating a call with the same id and arguments returns the first run (`deduplicated: true`) instead of starting another; the same id with other arguments fails with `request_id_reused` on the same page (on another page it is another request).
2. The first send into a page other people can open answers `status: "needs_confirmation"` with `confirmation.summary`: everyone on the page will see the conversation, its references and the changes. Show the summary to the user. Only if they agree, repeat the same call (same arguments, same `clientRequestId`) with `confirmationId: confirmation.confirmationId`. It is valid for 10 minutes. A send that makes its page (`newPage`) never asks: its answer's `page.visibleTo` says who can see that page, so tell the user.
3. The answer comes in seconds: `runId`, `status` (`queued`), `pageUrl` and `threadUrl`. Follow the run from here in the same turn (below): the user asked for what it makes, and hears about it from you. Tell them `pageUrl` in the message with your first status call: they can watch the design agent work there and step in.

## The composer's options (Dessn staff)

`options` sends what the canvas composer would, for the people it offers each to: `executionMode: "fast"` (Fast mode: Dessn staff; a send with an inline HTML reference runs full, as the composer's does), `componentExtract: true` (Extract component), `beforeAfterVideo: true` (Before/after video), each where the user's own flag is on in the project. One the user may not use is refused (`forbidden`) before anything is made.

## Following the run

- `thread` may also be a page or frame link, or any conversation you can open: the agents that worked there, anyone's (skill **dessn-agents**).
- While it works: `recent`, its last steps in plain words (the frame it copied, the files it read and wrote, its browser checks; each step shows once it ends), `doing` where a step is running, and `frames` as they are made.
- Statuses: `queued` (waiting its turn; `queuedAhead` turns ahead), `working`, `done`, `failed`, `stopped` (someone stopped it in Dessn), `stalled` (its agent answers and nothing has moved for 10 minutes: open the conversation). A long build or tool call is `working`, with `waitingOn`. `asOf`: its agent did not answer this read, so the status is as last heard then: call again.
- A run that ended without its answer (`failed`, `stopped`, `stalled`) says what it got done: `gotDone`, `frames` and `recent`. A follow-up to `threadUrl` carries on from there.
- A run sent with `edit` says, once it ended, which of those frames it changed: `edit`, each `{ id, title, link, changed }`, and for one it did not change its sandbox's wakes while it ran (`sandboxWakes`: tried, woke, failed, the last error). A run that changed none of them because their sandbox never woke is `failed`, `wrote: "nothing"` (or `"some"`: only other frames), with `error` saying so, though its turn finished; one that changed none for a reason of its own (it asked a question, found it already so) is `done` with `changed: false`, and its reply says why.
- Each run says when it started and ended (`startedAt`, `endedAt`, epoch ms) and its model `steps` (Dessn staff also `costUsd`), as its record holds them; `usageNote` says what the record does not hold yet, and why. Nothing is estimated.
- `replies`: the quick replies the run's turn offered under its reply (the panel's chips), each `{ text }`, a ✦ one with `sets: { frame, values }` (the controls a tap sets on that frame).
- For changes, send a follow-up to the same conversation (`target: threadUrl`) rather than starting over.

## Limits and errors

- At most 20 sends an hour and 3 runs working at once per user: `rate_limited` with `retryAfterMs`.
- `needs_write_access`: the user can only view the page; send to a new page of their own.
- `library_not_ready`: the user saves the Library in Dessn first. `library_page`: target a design page.
- `out_of_credits`: This can't start now: Dessn's design agent can't run for the person on this team until it is fixed on the team's page in Dessn. Design runs (dessn_design_send) are refused, and a run that is working stops, until it is fixed on the team's page in Dessn: each send before then gets this same answer. Frame code edits with dessn_files_write need no design run. A fix on that page takes effect at once, and a refused send costs nothing: when the person asks for design work again, or says it is fixed, send again with a new clientRequestId instead of telling them they are still blocked; a follow-up to a stopped run's threadUrl carries on from what it made.
- `transient` with `retry: "safe"`, thrown before any `runId` came back: repeat the same call with the same `clientRequestId`; it never starts a second run.
- A send that failed for good (`retry: "never"`: refused, or Dessn could not start the design agent) answers the same for its `clientRequestId` every time: once the cause is dealt with, send again with a new `clientRequestId`.
- `expired`: the confirmation is older than 10 minutes; send again without `confirmationId` to ask anew.

More in skill **dessn**.
