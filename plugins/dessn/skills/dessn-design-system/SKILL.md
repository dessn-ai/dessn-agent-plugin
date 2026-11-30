---
name: dessn-design-system
description: The product's own design system as a reference page of colours as the theme groups them, type, spacing and radius, key components, icons, with real values. For "show", "document" or "lay out our design system" with no change proposed; a change or a review is dessn-audit.
---

# A design system page

A page that shows the product's own design system with its real values: colours as the theme groups them, type, spacing and radius, key components and icons.

`dessn_guide` topic `design-system` has what `dessn_designSystem_get` answers and how the page is laid out; `board-craft` has the note kit and where frames and text go.

## The calls

- `dessn_designSystem_get` reads the components, tokens and their values, with file and line.
- `dessn_pages_create` makes the page; `dessn_nodes_create` places the swatches, type samples and notes (an HTML frame for each group), and frames of the app's own components where they render.
- `dessn_canvas_screenshot` with the page link reads the finished page as one picture.

A change to the design system or a review of it is an audit (`dessn-audit`).
