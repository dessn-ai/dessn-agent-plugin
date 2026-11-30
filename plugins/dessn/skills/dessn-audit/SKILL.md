---
name: dessn-audit
description: Design audits and proposed design-system changes on the canvas, with the product's real pages as evidence, such as a new colour, grey or colour token across pages, dark mode or theming, type scale, spacing and layout rhythm, component consistency (buttons, inputs, cards), contrast and accessibility, or a general review of polish across pages and window sizes. Use when the person asks what a change would look like across pages, whether something is consistent or holds up ("how does dark mode hold up", "are our buttons consistent"), or to review tokens, colours, type or spacing across the product. Not for mapping a user flow (dessn-board), designing one page, or a page that only shows the design system (dessn-design).
---

# Design audits on the canvas

An audit puts the product's real pages on a board as evidence, with each finding pointed at the element it is about, and proposes the change: a colour or token across pages, dark mode, type scale, spacing, component consistency, contrast, polish across window sizes.

`dessn_guide` topic `audit` has the whole method, Dessn's own design agent's, opening with the calls this connection makes it with: pick the kind of audit, read the pages in steps, evidence first, and the board's story and notes.

## The calls

- `dessn_designSystem_get` answers the app's components and tokens, and where one is used (`usage`).
- `dessn_canvas_screenshot` measures a frame live: steps `{ measure: 'text' | 'census' | 'tokens' | 'pixels' }`, `{ read: '<selector>' }`, `{ click }`, `{ shot: true }`.
- `dessn_pages_create`, then `dessn_nodes_create` for the frames, the title, captions and pointers to an element (`kind: 'pointer'`, `frame`, `element`).
- `dessn_comments_post` pins each finding on its element (`items: [{ target, element, text }]`).
- A proposed fix is a copy of the frame whose code says it (`dessn_files_write` with `at.copyOf`), beside the original.
