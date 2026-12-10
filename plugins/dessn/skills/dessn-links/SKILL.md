---
name: dessn-links
description: Dessn links - what each create.dessn.ai address names (a project, a page, a frame, a shared or published frame, a legacy prototype), which call takes it, and the links to give the person back. In Dessn, use when the person pastes a Dessn link or asks for one.
---

# Dessn links

Every Dessn object you work with has a link. Pass links back as `target`; give people the browser `url`. Any Dessn host works (create.dessn.ai, a local or preview host): the path is what counts, and a link is never fetched.

## Canvas links: use_dessn's `page`, or `canvas.get({ target })`

A page link, or a frame's (`?frameId=`, `/w/share/`), is `use_dessn`'s `page`: the program runs there, and `canvas.frame(id)` is a frame of it. Inside a program, `canvas.get({ target })` reads any of these links (a project's pages, a page's frames, one frame) and `project.search({ query })` finds a project or page by name, each with its link.

| Link | Names |
| --- | --- |
| `/w/<team>/<project>` | a project: lists its pages |
| `/w/<team>/<project>/<page>` | a page (its slug comes from its title): lists its frames |
| `/w/<team>/<project>/rooms/<roomId>` | a page, by id |
| `/w/<team>/<project>/library` | the project's Library page |
| a page link + `?frameId=<frameId>` | one frame on that page |
| a page link + `?frames=<frameId>,<frameId>,…` | several frames on that page (Copy link on a selection of frames makes one): `canvas.get({ target })` lists those frames and `selection` (its `link`, `frameIds`, and `missing`: ids no longer on the page) |
| a page link + `?region=<x>,<y>,<w>,<h>` | a part of the board: `selection` names the frames in it, with its picture |
| a page link + `?sel=<id>` | a selection Dessn saved for an agent (Open in Claude Code makes one): `selection` as above |
| a page link + `?comment=<commentId>` | a design comment, shown with its frame |
| a page link + `/threads/<threadId>` | the page, with one of its design-agent conversations open beside it in Dessn (the link a person copies while a chat is open): read and change the page as with its page link (the conversation's messages are not available over MCP); a `dessn_design_send` to it, when the person asks for Dessn's design agent, follows up in that conversation |
| `/w/share/<pageId>/<frameId>` | one frame, as shared; with `?layer=` or `?sel=` (Open in Claude Code with elements picked), those elements as `selection` |
| `/p/<team>/<slug>` | a published frame, or a page's view link |

Other query parameters (`panel`, `hud`, `msg`, `share`, …) are ignored.

A frame link with `?brief=<token>` (from "Hand this to your agent") names what it names without it: the token only counts that the brief was read, and there is nothing to read from it.

## What the person selected

`use_dessn { page: 'selection' }` answers what the person signed in here has selected on a Dessn board right now (in any of their browsers): the frames, each element with its file:line and a crop, a region. With code it runs on that frame or page; in any program `canvas.selection()` reads it, and `canvas.selection({ link })` reads a link's. Nothing selected: it says so, with the last selection and its age. Only the person's own agents read it (the MCP resource `dessn://selection` too).

## Links that name one frame

Screenshots and handoffs need one frame: a `/w/share/` link, a page link with `?frameId=`, a `/p/` link, or a page with exactly one frame. A page with several frames answers `ambiguous_target` with each frame's link in `choices`: pick the one the user means, or ask. A `?frames=` link names just its frames: a handoff or files read lists their links to pick from, and a screenshot pictures each.

## A link to several frames

A frame id is unique only on its page, so a bare frame id is never a target: use the link that names its page too.

## A frame ready for the person to try

When frames you made or changed are ready for the person, say so in a program: `canvas.ready({ frames: [f], say: 'what changed, in a line' })` (each frame a handle, id or link). Their board's Coding agents list then shows each frame ready, with your name and words and Play, and a toast says it while they have the page open; your next write to the frame shows it working again. It answers each frame's `link`: the page link with `?frameId=<id>&play=1`, which opens the frame running (Play), in one click from a new tab. That link stays the same for every later change, and a tab that has it open shows each new build by itself, so give it once; after a later change call `canvas.ready` again and say what changed (`sameLink: true`: they have the link already). Several agents on one page each say their own frames ready.

## Giving someone a link to a frame

`dessn_share { frame }` answers the links to give a person, and what each does for that frame right now: `board` (the frame on its page, opened running: people with a seat land in Play; it is always the frame as it is now, and an open tab shows each new build) and `published` (its `/p/<team>/<slug>` page, which opens without the board), or null when it has none. Each says who can open it (`opens`), whether it plays or shows a still picture (`plays`, `words`): an iOS frame plays on its board, and its published page shows a still picture today. Pass those words on rather than your own guess.

The board link is the one to send a teammate. `dessn_share` makes no frame's link: a preview link (`/p/`) works outside the board, so the person makes it with their own click, with Share this prototype on the frame in Dessn, where they choose who it opens for. An iOS frame isn't published at all: its preview link would show only a still picture, so its board link is the one to give.

## Who a frame's preview link opens for

When a frame's preview link is live, `dessn_share { frame }` says who it opens for, and how to change it from here. `dessn_share { frame, audience: 'team' }` makes it team-only at once (an editor of the page, with the Share menu's rules). `dessn_share { frame, audience: 'anyone' }` on a link for the team changes nothing by itself: it answers `confirm.url`, a link for the person whose key or sign-in you use. Give it to them yourself (Dessn sends it nowhere): signed in, they see the frame, the exact public address and that the live preview goes public, and press Confirm. Only they can, within 15 minutes, once. Where the team requires a password on public links, it is refused, and the person opens it with Share this prototype on the frame in Dessn. A later `dessn_share { frame }` says how the ask ended (`confirm.status`: confirmed, rejected, expired, refused).

## A page's view link

`dessn_share { frame: <a page's link> }` answers the page's `board` link and its view link (`published`: a `/p/` link that shows the board view only, with no seat: its notes, text, sections and arrows, and its frames, which play on a press; whoever it opens for reads and adds comments; its `words` say it for that link), or null. `dessn_share { frame: <a page's link>, audience: 'team' }` makes that view link for the team, as the person (their own seat must be able to edit the page), and answers it; a link already live is given back as it is. For people by name or anyone with the link, someone who edits the page widens it with their own click: Share on the page in Dessn, then who its view link opens for. Someone who only views the page can't, and the answer's `why` says how they ask to edit: pass those words on, not these. Each view link ends with a random part (`<name>-k3j9x2m7qd4p`), so it can't be guessed from the page's title: give the link as it is answered.

## Who on the team sees a page

`dessn_share { frame: <a page's link> }` also answers `sharing`: the team's access (`team`: `edit`, `view`, or `off`: only the people invited) and the teammates with a role of their own (`people`, each with a `teammate` key to name them by), and `how` this connection changes it. Ask the person before you change it, unless they already said to (a rule such as "share every page with my team" counts).

- "Share it with my team" is `dessn_share { frame: <page link>, team: 'edit' }`: everyone on the team can open and edit it (the app's "Everyone at <team>"). `team: 'view'` only when they ask for view only; `team: 'off'` makes it private again. With `audience: 'team'` too, the answer also carries its view link for the team.
- Opening a page (`team: 'edit'` or `'view'`) and `people: [{ teammate: '<address, name or member: key>', role: 'edit' | 'view' | 'none' }]` work for every connection that writes the board. If one is refused, the answer says why and what the person can do; `team: 'off'` (private) works either way.
- Only people already on the page's team, one page per call. A link for anyone, publishing, or adding someone outside the team stays the person's own click (Share on the page in Dessn).
- Each answer says in `words` what changed, and `undo` is the exact call that puts it back: tell the person what changed and that you can undo it.

A new page an agent makes follows the person's setting "New pages your agents make" (`dessn_projects_search` answers `you.newPages`): their team's, or private with `private: true`; with "Only you" it is private whatever you pass. A person who only views their team's pages makes none, so the answer has no `newPages` for them, and `you.viewOnly` names those teams. Each answer that makes a page says who can see it (`visibleTo`): tell the person.

## Finding a link

With no link at hand and no page to run a program on, `dessn_projects_search` lists the user's projects with their pages' links (a tool of its own: a program needs a page to run on). From any page, `project.search({ query })` and `canvas.get({ target: <a project link> })` do the same in a program. Never guess a page from its name: ask the user to paste the link.

Not found and no access answer the same `not_found`, so a link you cannot open may simply not be shared with this user.
