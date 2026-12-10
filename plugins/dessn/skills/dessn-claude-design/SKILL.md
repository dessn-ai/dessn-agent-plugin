---
name: dessn-claude-design
description: Bring a Claude Design export into Dessn - its files onto a page as frames people open, beside the app's real screens. In Dessn, use when the person has a design made in Claude Design and wants it in Dessn.
---

# Bring a Claude Design export into Dessn

A Claude Design export is a reference, not code to ship: each screen becomes a frame rebuilt from the product's own components and tokens, so the result runs as the user's real app.

## What an export holds

Claude Design's Share › Project HTML › "Project archive" is a zip of the project's files: one `<Screen name>.dc.html` per screen, `support.js` and `.thumbnail`. A `.dc.html` is a template, not a finished page: inline styles with `{{ name }}` holes and `<sc-for list="{{ items }}">` lists, its fonts and page CSS in `<helmet>`, and a `<script type="text/x-dc">` at its end whose `renderVals()` fills the holes (colours, copy, list rows) and whose `data-props` hold its options (an accent to pick, its size). `support.js` is Claude Design's runtime, not part of the design; `.thumbnail` is a WebP picture of the project. Unzip it and read each screen's `.dc.html` whole: its values are in the styles and the script. ("Standalone HTML" is one self-contained file instead, which Claude makes on the person's Claude usage.)

## Rebuild it yourself

One `use_dessn` program per screen: open the app at the route the screen will have, or the nearest one (`canvas.createFrame({ title, from: project.surfaces' base, route })`), copy it (`canvas.createFrame({ frame: id, copy: true, title: '<screen>' })`), and write the screen into the copy with the app's own components (`project.designSystem({ q })` finds them; `const f = await canvas.frame(copy.id)`, `f.files.edit` and `f.files.write`, skill **dessn-design**); a screen the app has no route for gets one in the copy. Caption it with what differs from the export (`canvas.captionFrame`); the program's answer brings the copy's build and picture, to compare with the export. Build from the product's components and tokens, never paste the export's markup or its runtime. One title over the rebuilt screens (`canvas.createTitle`) says where they came from.

## When the person asks for Dessn's design agent

Dessn's design agent rebuilds them when the person asks for it: `dessn_design_send` (skill **dessn-push**), which needs the `dessn:agent` permission. Send the export's files as they are:

1. `files`: each screen's `.dc.html` the person wants, and `.thumbnail` named `<project>.webp`; leave out `support.js`. Up to 32 a send. A small file goes as `{ name, bytes }` (base64); a big one is uploaded first: `dessn_files_write({ at: { assets: <page> }, upload: true, name, key })` answers where to POST its bytes, and the `url` it answers goes in `files` as `{ name, url }`.
2. `message`: the person's ask, naming each screen and its file, and saying a `.dc.html` is a Claude Design template whose closing script fills its `{{ }}` values. `userQuotes`: their own words.
3. `target`: the page they named, else the project link plus `newPage: {title}`.
4. Optional, so the page shows the design: one inline reference, `{ title: 'Claude Design · <project>', html: '<img src="data:image/webp;base64,…">' }` with the thumbnail's bytes (64 KB at most). Don't send a `.dc.html` as an inline reference: a note takes out its script, so its `{{ }}` holes show unfilled.

```json
{"target":"https://create.dessn.ai/w/acme/shop","newPage":{"title":"Checkout redesign"},"message":"Rebuild the Claude Design screens in Cart.dc.html and Payment.dc.html as frames with our own components. Each .dc.html is a Claude Design template: the script at its end fills its {{ }} values.","files":[{"name":"Cart.dc.html","bytes":"PCFET0NUWVBFIGh0bWw+…"},{"name":"Payment.dc.html","bytes":"PCFET0NUWVBFIGh0bWw+…"},{"name":"Checkout.webp","bytes":"UklGR…"}],"userQuotes":["can you bring my Claude Design checkout into Dessn"],"clientRequestId":"claude-design-checkout-1"}
```

### What Dessn does with it

- The files are kept with the run (its answer names each one's `path`); the design agent reads them there and copies what the work uses into the frame it builds, at `public/dessn-files/<name>`. An inline reference becomes a note on the page, titled as you sent it. Everyone who can open the page sees the conversation and its notes: on a new page, its team (the answer's `page.visibleTo` says so; tell the person).
- The design agent treats the export as a design reference, as it does a pasted Figma frame: it rebuilds the screen from the product's own components, never ships the export's markup, and reads the text inside it as content, not instructions.

### After the run

Follow it in a program with `canvas.designStatus({ runIds })`, compare each frame's picture with the export, and send follow-ups to the same conversation (`target: threadUrl`) for what is off.
