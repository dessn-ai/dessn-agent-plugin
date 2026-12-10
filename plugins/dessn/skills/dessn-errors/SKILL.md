---
name: dessn-errors
description: When a Dessn call fails - each error code with what it means and what lifts it, refusals, limits, retries and keys, and what to tell the person. In Dessn, use when a Dessn tool or program answers an error or a refusal.
---

# When a Dessn call fails

## Two kinds of failure

- **`use_dessn` itself is refused** (no page you can write, a permission this sign-in lacks, the team's plan): the call answers `isError: true` with one JSON block, `{"error":{"code","message","why","retry","next","nextCall"?,"reason"?,"requestId"}}`, as every Dessn tool does. Nothing ran. The codes are below.
- **The program ran and a line failed**: the answer is `status: "failed"`, `error` (the words), `at: { line, column, code }` (the line), `beforeError` (the calls that ran first: those with `ok: true` stand, so continue from there rather than run it all again), and `refused` / `failedActions` for calls refused before the program stopped. Inside the program a refused method throws an `Error` whose message says what was wrong and the call to make instead: `try { … } catch (e) { … }` keeps the program going and returns the words with the rest.

Some answers are not thrown: `f.files.edit` that misses answers `{ applied: false, error, lines }` and writes nothing, and a method that answers `{ ok: false }` has none of its answer's fields, so check before you read them. A program past about 40 s answers `status: "working"` with its `key`: `use_dessn` with the same page and key and no code answers it. Retry a refusal at most once unchanged, and never loop on it.

## Each common refusal, and the line that fixes it

| What it says | The line that fixes it |
| --- | --- |
| `not_found`: No page you can write is at … | `page`: a page of a team you are on. From any such page, `project.search({ query })` lists the projects and pages you reach; `canvas.createPage({ title })` makes one. |
| Canvas node unavailable on this thread's home page: a node on another page needs its pageId | `const pages = await canvas.listPages({})`, then pass `pageId`: `canvas.frames({ pageId })`, `canvas.getNode({ id, pageId })`. |
| canvas.updateNode: it takes no key "wdth" | `await codemode.describe("canvas.updateNode")` gives its types. One shape everywhere: `{ id, x, y, width, height, title }`. |
| TypeError: Cannot read properties of undefined (reading 'items') | The answer is shaped otherwise: return it first. `project.designSystem` answers its list under its kind's name (`const { components } = await project.designSystem({ kind: 'components', q })`, then `components.items`). |
| Found multiple matches for oldString (`applied: false`, `lines`) | `f.files.edit(path, { oldString: <more of the lines around it>, newString })`, or `replaceAll: true` to change every one. |
| f.files, f.bash and f.nue … are refused on this frame | They open on every frame you may write; the words say why this one is not (a template project's root VM, a seat that only views). `f.files` may still read there; check with `canvas.screenshot({ frameId })` instead of `f.nue.errors()`. |
| canvas.createHtml: not made. Agents label a board with a title, a head per section and captions | `canvas.createTitle({ text, lede })` for the board's title, `canvas.createTitle({ level: 'section', num, text, position })` for a section, `canvas.captionFrame({ frameId, caption })` by a frame, `canvas.postComment({ frameId, text })` for reasoning. The refusal names the call. |
| PROJECT_SOURCE_UNAVAILABLE: Choose a retained saved project version | `from` as `project.surfaces` answers it now: `const [s] = await project.surfaces({ query }); canvas.createFrame({ title: s.name, from: s.source })`. |
| `forbidden`: a frame on the Library's own sandbox, or code another page shares | Write a copy: `const copy = await canvas.createFrame({ frame: id, copy: true })`, then `canvas.frame(copy.id)`. |
| `needs_write_access` / `sign_in_again` | Reads still work. A board write needs an editor seat on the page's team (a team admin gives it); a missing permission needs the person to sign in to Dessn again and press Allow. |
| `rate_limited` | Wait `retryAfterMs`, then the same call once. |
| `plan_required` | Show the person `message` as written, with its link, and stop. |

## Codes

| Code | Meaning | What to do |
| --- | --- | --- |
| `needs_target` | No target was given. | Pass a link; find one with `dessn_projects_search`. |
| `not_found` | Not found, or no access: one answer for both. The answer says what is there instead: the page's frames, the project's pages or the team's projects nearest what you named, as `choices` with links, and `next`. | Pass the `choices` link that is clearly the one meant; when none is, ask the user, naming them. With no choices, check the link; the user may need the canvas shared with them. |
| `ambiguous_target` | The link names several things, such as a page with several frames. | Pick from `choices` or ask the user. |
| `needs_write_access` | The user can only view this canvas, or this login lacks a permission (`scope` names it). | A team admin can give them an editor seat; for a permission, follow `next`, or use what `details.instead` lists. |
| `sign_in_again` | This login was made before it held a permission this tool needs. | Ask the person to sign in to Dessn again (one click: Claude Code `/mcp`, pick dessn, Re-authenticate; Codex `codex mcp login dessn`), then call again. |
| `library_not_ready` | The project has no saved Library version yet. | The user saves one on the Library page. |
| `library_page` | The call changes the Library page itself (its name, archive or who opens it), a Library frame's code, or sends Dessn's design agent there. | Its board takes what a person does there by hand: a program on its link moves, resizes and renames its frames, writes notes and titles, and changes its sections (`canvas.editLibrarySections`). For the rest, work on a design page. |
| `conflict` | What you read has moved on: a revision, a cursor, a changed source. | Re-read, then retry. A rejected cursor: restart pagination without one. |
| `out_of_credits` | This can't start now: Dessn's design agent can't run for the person on this team until it is fixed on the team's page in Dessn. | Design runs (dessn_design_send) are refused, and a run that is working stops, until it is fixed on the team's page in Dessn: each send before then gets this same answer. Frame code edits with dessn_files_write need no design run. A fix on that page takes effect at once, and a refused send costs nothing: when the person asks for design work again, or says it is fixed, send again with a new clientRequestId instead of telling them they are still blocked; a follow-up to a stopped run's threadUrl carries on from what it made. |
| `rate_limited` | Over a limit. | Wait `retryAfterMs`, then retry. |
| `request_id_reused` | A clientRequestId was reused with different arguments. | Use a new clientRequestId. |
| `expired` | A download, upload, transfer or confirmation expired. | Make the call that gave it again: a diff's or bundle's `download` (`dessn_files_read` with `diff`) comes back with a new URL; an upload lane's URL from the same `dessn_files_write` call. The older handoff ZIP renews with the same target and `transferId`, and when that renewal itself fails as `expired`, without `transferId`. |
| `invalid_argument` | The input is wrong. | Read `message` and fix the call. |
| `transient` | A temporary problem in Dessn. | Retry once; if it fails again, wait about a minute before one last attempt. A write with `retry: after_read` may have partly applied: read back first. With `retry: never` the request has ended (a design send Dessn could not start): send again with a new clientRequestId. |
| `forbidden` | Refused by rule: this person, login or target may not do this here. `reason` names the rule (a view-only seat, a frame on the Library's own sandbox, code another page shares, a staff-only tool, a frame copy's own refusal), and the words say what is allowed instead. | The same call fails again. Do what `next` says (a frame you may not write: copy it onto a page and write the copy), or tell the person what was refused, in its words. |
| `unavailable` | Something the call needs is not there: a feature or service not set up or not deployed, a frame with no sandbox, a frame's VM that does not start, a step a frame's kind can't take (an iOS frame's film). `reason` names it. | Follow `next`. With `retry: never` the same call fails the same way until what the words name changes: tell the person, or take the way `next` gives. |
| `plan_required` | This call is past what the team's plan includes: Dessn's MCP is limited on it (a monthly number of calls or edits, or no writes) and unlimited on a plan above it. `details.upgrade` is the team's upgrade link; `details.used`, `limit` and `resetsAt` say the month's count when there is one. | Show the person `message` as written, with its link, and stop: retrying, or doing the same work another way, won't change it. `next` says what still answers (skill **dessn-start** says the plan and its reset). |

Statuses such as `queued`, `working` or `needs_confirmation` are answers, not errors. HTTP 401 means the sign-in is missing or expired, and the client signs in again; HTTP 403 `insufficient_scope` means the sign-in lacks a permission the call needs, and the person signs in again and presses Allow.
