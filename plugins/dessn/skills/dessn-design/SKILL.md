---
name: dessn-design
description: Design on the person's Dessn canvas, the way Dessn's own design agent does. People ask in their own words, mostly without naming Dessn (design a new settings page, make 3 variations of the pricing, add an empty state to the projects list, make a landing page for a feature, a pricing page I can click through, review our onboarding and propose changes, explore different directions, mock this change, show it at phone width). With Dessn connected, each becomes frames of their real app on their canvas, a copy whose code you write in seconds, that they click through, compare and share, kept 1:1 with their local code by git; a local edit shows on this computer alone. Reuse the app's components (dessn_designSystem_get), never recreate them, check each result against a real picture, mock a UI change as a copy of the app's frame whose code you write, and keep HTML frames for notes and annotations. Also for a design-system page in the app, denser or darker versions, and empty, error and loading states.
---

# Design on Dessn

A design on Dessn is a change to the app's own code in a copy of one of its frames, seen in its real picture. The person opens it, clicks through it and compares it with the original on their canvas.

`dessn_guide` topic `design` has the whole method in this connection's tools (how Dessn's own design agent designs); `taste` has the method for a new look or a bold change; `files` has every way to read and write a frame's code; `mock-data` has where sample data lives.

## The loop

1. **Understand the app first.** `dessn_surfaces_list` finds the screen; `dessn_files_read` reads its code; `dessn_designSystem_get` with the job of a piece of UI (`q: 'dialog'`) answers the app's own component and tokens to reuse, with file and line.
2. **Put the work where the person can compare it.** A page for it (`dessn_pages_create`), the original frame on it, and each variation or state a copy of that frame (`dessn_files_write` with `at.copyOf`) beside it.
3. **Make each design in its copy's code.** `dessn_files_write` edits the copy's files and answers its build and new picture in seconds. HTML frames are for notes and annotations, not app UI.
4. **Look at the result.** `dessn_canvas_screenshot` reads a frame live (steps can click and read text first) or the whole page as one picture.
5. **Show it.** `dessn_show` puts the frame beside the chat; the page link opens it in Dessn.

Each step is yours to do with these tools, mocks included (topic `mock-data`). When the person asks for Dessn's design agent to make it, `dessn_design_send` hands it the ask (3-10 minutes; `dessn_design_status` reads the run; topic `push`).
