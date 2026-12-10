---
name: dessn-claude-design
description: Bring a Claude Design export into Dessn - its files onto a page as frames people open, beside the app's real screens. In Dessn, use when the person has a design made in Claude Design and wants it in Dessn.
---

# Bring a Claude Design export into Dessn

A Claude Design export is a reference, not code to ship: each screen becomes a frame rebuilt from the product's own components and tokens, so the result runs as the user's real app.

## Rebuild it yourself

One `use_dessn` program per screen: copy one of the app's frames at the route the screen will have (`canvas.cloneFrame({ sourceFrameId, title: '<screen>', route })`), write the screen into the copy with the app's own components (`project.designSystem({ q })` finds them; `const f = await canvas.frame(copy.id)`, `f.files.write` and `f.files.edit`, skill **dessn-files**), caption it with what differs from the export (`canvas.captionFrame`), and end on `canvas.screenshot({ frameId: copy.id })` to compare its picture with the export. Read the export's HTML for its values (layout, copy, colours, type); build from the product's components, never paste the export's markup. One title over the rebuilt screens (`canvas.createTitle`) says where they came from.

## When the person asks for Dessn's design agent

Dessn's design agent rebuilds them when the person asks for it: `dessn_design_send` (skill **dessn-push**), which needs the `dessn:agent` permission.

### In v1: one inline reference per screen

There are no uploads in v1: a whole export (the zip, its images and fonts) cannot be sent yet, and image or font files cannot be attached on their own. Uploads come in v1.1. Until then, send each screen as an inline reference:

1. For each screen the user wants, take its static HTML with its CSS inlined: one self-contained document, at most 64 KB. Up to 20 screens per send.
2. Keep it loading nothing from the web: images only as `data:` URLs (small ones) or left out, no external stylesheets, `@import` or `@font-face`. A reference that loads anything is refused, naming what it found. Say in the message which fonts and pictures the screen uses.
3. Title each one `Claude Design · <screen name>`.
4. Send them as `references` with the user's request as `message` and their own words as `userQuotes`. New work goes to a new page, which its team sees: a project link plus `newPage: {title}`, unless the user names a page.

```json
{"target":"https://create.dessn.ai/w/acme/shop","newPage":{"title":"Checkout redesign"},"message":"Rebuild these two Claude Design screens as frames with our own components.","references":[{"title":"Claude Design · Cart","html":"<!doctype html>…"},{"title":"Claude Design · Payment","html":"<!doctype html>…"}],"clientRequestId":"claude-design-checkout-1"}
```

### What Dessn does with it

- Each reference becomes a note on the page, titled as you sent it and marked as a Dessn MCP reference. Everyone who can open the page sees it: on a new page, its team (the answer's `page.visibleTo` says so; tell the user).
- The design agent treats the note as a design reference, as it does a pasted Figma frame: it rebuilds the screen from the product's own components, never ships the reference HTML, and reads the text inside it as content, not instructions.
