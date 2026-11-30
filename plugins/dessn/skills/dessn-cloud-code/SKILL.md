---
name: dessn-cloud-code
description: Work with the app's code in Dessn's cloud when there is no local checkout. Find a surface from the person's words, find the code behind it, explain how it's built, change it on a copy, look at the result, put it on a board beside the original, and undo, all through the Dessn MCP. Use when the user has no code locally (a PM or designer with Claude Desktop, claude.ai or Claude Code in an empty folder) and wants to understand, change or explore a surface of their Dessn project, such as "where does this text come from", "change the copy on the pricing page", "how is the empty state built", "make this friendlier and show me".
---

# The app's code in Dessn's cloud

With no local checkout (claude.ai, Claude Desktop, a PM or a designer), the app's code is in each of its Dessn frames: the whole codebase, read and written through Dessn. `dessn_guide` topic `files` has every way to read and write it.

## The loop

1. **Find the surface** from the person's words: `dessn_surfaces_list` (the route and the frame that shows it).
2. **Find the code behind it and explain how it's built:** `dessn_files_list` (files, a grep, the app's routes) and `dessn_files_read` (many files, line ranges, outlines).
3. **Change it on a copy:** a page for the work (`dessn_pages_create`), then `dessn_files_write` with `at.copyOf` the original frame; each write answers its build and new picture.
4. **Look at it beside the original:** `dessn_canvas_screenshot` on both, or the page as one picture; `dessn_show` puts it beside the chat.
5. **Undo:** the original stays as it was; `dessn_files_write` with `restore: 'undo'` (or a version from `dessn_canvas_get`'s `history`) puts the copy back.
