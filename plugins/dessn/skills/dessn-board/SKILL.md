---
name: dessn-board
description: Lay out Dessn canvas pages a person can read without the chat. QA boards of an app's pages grouped by area, user flows of the app's live pages joined by labelled arrows (the main path in a row, each failure a real state of its step's page under it), with what's broken marked where it happens when it's an audit of a flow, diagrams drawn from Mermaid or nodes and edges, a title, section heads and captions, and frames fitted to their content. Use for "put every surface of our app on a page", "map our sign-up flow", "show the checkout flow with each step and where errors go", "lay out the onboarding journey for a new user", "audit our checkout flow and flag what's broken", "draw this architecture or state diagram on the canvas", "tidy / arrange this board", "label these frames", or "make the frames fit".
---

# Boards on Dessn

A board is a page the person reads without the chat: the app's live screens grouped by area, a user flow joined by labelled arrows, a diagram, with a title, section heads, captions, and findings pointed at the element they are about.

`dessn_guide` topic `board` opens with the calls this connection makes it with; `flow-map` has how Dessn's own design agent lays out a user flow (the main path in a row, each failure a real state of its step's page under it); `board-craft` has where frames and text go and how a board is checked.

## The calls

- `dessn_pages_create` makes the page: a new board (a flow map, an audit, variations) goes on a page of its own unless the person named one. `dessn_canvas_get` reads a board that is there. A write on a page that held frames says so (`pageHad`), and frames placed on something already there move as one, clear of it (`layoutMoved`).
- `dessn_nodes_create` places many items in one call: frames of the app's routes (`from: { frame, routes }`), a title, section heads, captions and notes, arrows between frames, and pointers to an element inside a frame (`kind: 'pointer'`, `frame`, `element`: a CSS selector).
- `dessn_nodes_arrange` lays them out in rows, columns, a grid, sections, or a flow by its arrows.
- `dessn_comments_post` pins a finding on an element of a frame, where the team replies to it.
- `dessn_canvas_screenshot` with the page link reads the whole board as one picture; with a frame link and steps (`click`, `read`, `measure`) it checks what a screen shows.
