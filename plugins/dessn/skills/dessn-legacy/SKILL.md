---
name: dessn-legacy
description: Legacy Dessn prototype links (/share/ and /chat/) - what they hold, how to read their code and pictures, and how to bring them forward onto a canvas page. In Dessn, use when the person pastes a create.dessn.ai/share or /chat link.
---

# Legacy prototype links (/share/ and /chat/)

Before the canvas, Dessn prototypes lived in chat threads. Their links (`https://create.dessn.ai/share/<id>`, `/chat/<id>`) still work. Comments, design runs and board writes take canvas links (`/w/…`, `/p/…`) only (skill **dessn-implement-frame**): on a canvas link, reading and changing the board and a frame's code is one `use_dessn` program (`codemode.describe()` in a program). A legacy link has no canvas page for a program to run on, so the calls below read it, one call each.

## Bring a legacy prototype's code into this repository

Dessn is a design tool that runs the user's real code: the prototype was designed in an isolated copy of the user's real repository, and its code changes show how the design was built. They are a strong reference, not a patch to replay.

3. `dessn_files_read({ at: <link>, paths: 'changed' })` reads every one of them as text, a page at a time (`next` → `cursor`), or name `paths` (with `from`/`to` lines, or `as: 'outline'`). Any other file of the prototype reads by path too, as its sandbox has it: unchanged from the user's repository (`changed: false`), nothing to apply. A binary comes as base64 a part at a time (`bytes: { from, to, total }`), or a big one as a short-lived `download` URL: use it in one command, never print it, and check `sha256`.
4. The handoff has three groups. codeChangesToApply is the prototype's implementation, file by file: a diff, or exactFileDownloadRequired naming the tool for a new or binary file's exact bytes (read every cursor page). fullFileDownloadAvailable is optional context (required when diffOmitted replaces the diff: compare it with your checkout); replacementAllowed=false means it is never copied over the destination file. dessnPreviewContextDoNotApply shows how Dessn rendered the prototype; dessnInternalScaffoldingSafeToIgnore and every dessnScaffoldingLinesToOmit line are Dessn preview wiring. Read them for context and never ship them. Dessn runtime and route metadata are omitted. If codeChangesToApply is empty once every page is read, say there is nothing to implement instead of inventing code.
5. Implement the design in this repository the way you would build any feature here: follow its current patterns, components and data APIs; adapt, refactor, clean up or rewrite what doesn't fit; update or fix the tests it touches. Changes this repository already has need nothing. Some prototype code doesn't translate: Dessn's preview mocks, fixtures and wiring exist only so it could render the design, so never ship them and use the real data and APIs. For newFile and binary entries, read the exact bytes with readFile and verify contentSha256 (and sizeBytes for a download).
6. `redactedByDessn: true`: `***` marks one of Dessn's own keys removed from the file; keep the destination's real value and never insert `***`.

## The thread tools

2. When the user wants only part of the prototype, call with mode "manifest" first to list every changed path cheaply, then request diffs scoped with pathPrefixes; reading every page then means every page within that scope.
4. redactedByDessn=true: *** marks one of Dessn's own keys removed from the file; keep the destination's real value and never insert ***. contentSha256Of says what the checksum covers (deliveredBytes: what you received; sourceBytes: the original file, which a redacted assembly will not match).

## Recovering

- A failed call answers like every Dessn tool: an error result with `code`, the message, and `retry` (skill **dessn-errors**).
- After a transient sandbox timeout, retry the identical request once; the server detects unresponsive sandboxes and recovers them, so if the retry also fails, wait about a minute before one final attempt.
- If a cursor is refused because the prototype moved on, read again from the first page without a cursor. A thread tool's cursor pins the prototype, revision, mode and pathPrefixes it was issued for: changing any of them mid-pagination is refused.
