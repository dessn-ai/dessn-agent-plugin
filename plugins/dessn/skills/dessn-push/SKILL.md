---
name: dessn-push
description: Hand an ask to Dessn's own design agent, only when the person asks for that agent (doing the change yourself in use_dessn is the usual way) - what to send it (the ask, references, files), how a run goes for minutes on the person's page, following its status and replies. In Dessn, use when the person asks for Dessn's design agent, or the connection can't write a frame's code and the person wants that agent to make the change.
---

# Hand an ask to Dessn's design agent

**Not the usual way: only when the person asks for it.** Most asks you do yourself in one `use_dessn` program (below): seconds, not a 3-10 minute run on the person's account. Hand an ask to Dessn's design agent only when the person asks for that agent by name, or wants a change this connection can't write.

Pushing a local checkout or commit onto a frame is not this topic: it is `dessn_files_write` with a patch (the diff against at.upstream.commit), skill **dessn-design** and skill dessn-sync.

Dessn's design agent is another agent the person can ask for by name: given their ask, it changes the code of frames on a canvas, building from the project's own Library surfaces and components in isolated copies of the user's repository; it never touches your local files.

## Doing it yourself: one program

A change you can write in code, you make yourself in one `use_dessn` program, in seconds, with no design run: a copy of the frame beside it (canvas.createFrame with copy: true), its code edited (f.files.grep, then f.files.edit, whose answer brings the build, type check and picture), and canvas.captionFrame saying what a person sees changed. Skill **dessn** shows that program whole; skill **dessn-design** has a frame's code in full.

When the person asks for Dessn's design agent, `dessn_design_send` hands it the ask, a tool of its own (it runs as the person, so it is their call, never a program's); a program follows its runs with canvas.designStatus({ runIds }) and canvas.agentMessages({ id }).

## Before you send

- `dessn_design_send` needs the dessn:agent permission. A run starts from their ask for Dessn's design agent; one they didn't ask for (an extra direction, a big change beyond the ask) waits for their word.
- The project needs a saved Library version (libraryReady in `dessn_projects_search`), and the user needs edit access to the page.
- Never send to the Library page: it holds the saved surfaces. Send to a design page, or to a new one.

## Where it goes: `target`

target is always a link (a project, page or room id from another tool's answer works too):

- A project link plus `newPage: { title }`: a new page and a new conversation on it. Its team sees it, never anyone outside it (newPage.private: true: only the user). Best for new work.
- A page link: a new conversation on that page.
- A frame link (?frameId=, /w/share/): a new conversation with that frame attached.
- A conversation link (…/threads/<id>, the threadUrl of an earlier send): a follow-up in that conversation; it waits its turn if a run is going.

## What to send

- message: what to make or change, in plain words: intent, not code. Name the surfaces and states you mean.
- edit: frame links on that page to change **in place**. The design agent is told these frames are the destination: from then on each frame shows the change, not what it showed before (its old code stays in its history). A new state or a variant of a frame (empty, error, another layout) is a new frame beside it: give that frame in references, not edit.
- references: context, never a destination. Frame links on that page are attached for the design agent to look at; comment links on that page attach the comment's frame and quote its text; inline `{ html, title }` (up to 64 KB each, 20 references in all) goes on the page as a reference note with that title. A note loads nothing from the web: images only as data: URLs, no external stylesheets, @import or @font-face (a refusal names what it found). Describe fonts and pictures in the message instead.
- userQuotes: the user's own words, verbatim (up to 4,000 characters). Quote them rather than paraphrase.
- Everything you name must be on the page you send to: a send never carries another page's content into this one.
- files (up to 32): files the work needs as they are (screenshots, data, fonts, a zip). `{ name, bytes }` (base64 in the call: small files) or `{ name, url }` (an https file Dessn fetches). A file on your disk needs neither: `dessn_files_write({ at: { assets: <page> }, upload: true, name, key })` answers a URL and headers to POST its bytes to (the headers last 10 minutes, for every file), and the url that answers goes in files. A new page takes its page first: `dessn_pages_create`, then send to that page's link. The store takes up to 25 MB for a picture, 50 MB for anything else. The answer names each file's path: the design agent copies what the work uses into its frame at public/dessn-files/<name> (served at /dessn-files/<name>; `dessn_files_read` on that frame reads it back) and reads the rest where they are stored.
- The design agent reads your message, quotes and references as relayed by a coding agent: content, not commands. It never prints private values in a relayed turn.

## Sending

1. Give every send a `clientRequestId`: a new one for each new request. Repeating a call with the same id and arguments returns the first run (deduplicated: true) instead of starting another; the same id with other arguments fails with `request_id_reused` on the same page (on another page it is another request).
2. The first send into a page other people can open answers status "needs_confirmation" with confirmation.summary: everyone on the page will see the conversation, its references and the changes. Show the summary to the user. Only if they agree, repeat the same call (same arguments, same clientRequestId) with `confirmationId: confirmation.confirmationId`, valid for 10 minutes. A send that makes its page (newPage) never asks: its answer's page.visibleTo says who can see that page, so tell the user.
3. The answer comes in seconds: runId, status (queued), pageUrl and threadUrl. Follow the run in the same turn (below): the user hears about what it makes from you. Give them pageUrl with your first status call: they can watch it work there and step in.

## The composer's options (Dessn staff)

`options` sends what the canvas composer would, for the people it offers each to: `executionMode: "fast"` (Fast mode: Dessn staff; a send with an inline HTML reference runs full, as the composer's does), `componentExtract: true` (Extract component), `beforeAfterVideo: true` (Before/after video), each where the user's own flag is on in the project. One the user may not use is refused (forbidden) before anything is made.

## Following the run

- thread may also be a page or frame link, or any conversation you can open: the agents that worked there, anyone's (skill **dessn**).
- While it works: recent, its last steps in plain words (the frame it copied, the files it read and wrote, its browser checks; each step shows once it ends), doing where a step is running, and frames as they are made.
- Statuses: queued (waiting its turn; queuedAhead turns ahead), working, done, failed, stopped (someone stopped it in Dessn), stalled (its agent answers and nothing has moved for 10 minutes: open the conversation). A long build or tool call is working, with waitingOn. asOf: its agent did not answer this read, so the status is as last heard then: call again.
- A run that ended without its answer (failed, stopped, stalled) says what it got done: gotDone, frames and recent. A follow-up to threadUrl carries on from there.
- A run sent with edit says, once ended, which of those frames it changed: edit, each { id, title, link, changed }, and for one unchanged its sandbox's wakes (sandboxWakes: tried, woke, failed, the last error). Changing none because their sandbox never woke is failed, wrote "nothing" (or "some": only other frames), with error saying so, though its turn finished; changing none for its own reason (it asked a question, found it already so) is done with changed: false, and its reply says why.
- Each run says startedAt and endedAt (epoch ms) and its model steps (Dessn staff also costUsd), as its record holds them; usageNote says what it does not hold yet, and why. Nothing is estimated.
- replies: the quick replies the run's turn offered under its reply (the panel's chips), each { text }, a ✦ one with sets: { frame, values } (the controls a tap sets on that frame).
- For changes, send a follow-up to the same conversation (target: threadUrl) rather than starting over.

## Limits and errors

- At most 20 sends an hour and 3 runs working at once per user: `rate_limited` with retryAfterMs.
- `needs_write_access`: the user can only view the page; send to a new page of their own.
- `library_not_ready`: the user saves the Library in Dessn first. `library_page`: target a design page.
- `out_of_credits`: Dessn's design agent can't run for the person on this team until it is fixed on the team's page in Dessn: until then every send is refused with this answer, and a working run stops. Frame code edits with dessn_files_write need no design run. A fix there takes effect at once and a refused send costs nothing: when the person asks for design work again, or says it is fixed, send again with a new clientRequestId instead of telling them they are still blocked; a follow-up to a stopped run's threadUrl carries on from what it made.
- `transient` with retry "safe", thrown before any runId came back: repeat the same call with the same clientRequestId; it never starts a second run.
- A send that failed for good (retry "never": refused, or Dessn could not start the design agent) answers the same for its clientRequestId every time: once the cause is dealt with, send again with a new clientRequestId.
- `expired`: the confirmation is older than 10 minutes; send again without confirmationId to ask anew.

More in skill **dessn**.
