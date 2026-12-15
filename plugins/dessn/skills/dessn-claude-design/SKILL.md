---
name: dessn-claude-design
description: Bring a Claude Design export into Dessn - its files onto a page as frames people open, beside the app's real screens. In Dessn, use when the person has a design made in Claude Design and wants it in Dessn.
---

# Bring a Claude Design export into Dessn

A Claude Design export is a reference, not code to ship: each screen becomes a frame rebuilt from the product's own components and tokens, so the result runs as the person's real app.

## What an export holds

The project archive holds one file per screen ending in .dc.html, Claude Design's own runtime and a thumbnail. A .dc.html is a template: its values (colours, copy, list rows) are filled in by the script at its end, so read that script to see what the screen shows.

## Rebuild it

One `use_dessn` program per screen:

1. Open the app at the route the screen will have, or the nearest one, and copy that frame.
2. Write the screen into the copy with the app's own components (`project.designSystem({ q })` finds them). A screen the app has no route for gets one in the copy.
3. Caption the copy with what differs from the export, and check its picture against the export's.

Put the screens side by side on a page, in the export's order, beside the app's current screens where they replace one.

## Dessn's design agent

Only when the person asks for Dessn's own design agent: `dessn_design_send` with their ask, each screen's file and the page, then follow the run on the page and compare its frames with the export.
