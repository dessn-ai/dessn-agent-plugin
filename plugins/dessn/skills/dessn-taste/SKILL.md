---
name: dessn-taste
description: Taste for a new design or a bold change on Dessn, where the app's design system decides little - a brief, directions side by side, a visual group at a time, and a look at each picture. In Dessn, use when the person asks for a new page, a redesign, a fresh look, or directions to pick from. A change to a screen the app has stays in the app's own design system (dessn-design, dessn-real-ui).
---

# Taste: a new design, or a bold change

## The program way

Below, a new screen is one program: a copy at its route (`canvas.cloneFrame`), its page written (`f.files.write`, `f.files.edit`), its picture (`canvas.screenshot`), a visual group a program.

When there is no screen to start from (a landing page, a new product's first screens, a social card) or the person asks to leave the app's current look ("four genuinely different directions", "make it feel premium"), the app's design system decides less and your eye decides more. In an existing app, its components and tokens come first (skill `dessn-design`, `project.designSystem`); this topic is for what they leave open: composition, emphasis, type, colour and what to leave out.

## Where a new design lives

A frame is the app's code, so a new screen (a landing page, a pricing page) is a route of the app, on a copy of one of its frames, made and written in one `use_dessn` program on the person's page:

```js
async () => {
  const base = (await canvas.frames({}))[0]
  const page = await canvas.cloneFrame({ sourceFrameId: base.id, title: 'Druk · landing', route: '/landing' })
  const f = await canvas.frame(page.id)                     // no wait: a write waits for the new frame's VM itself
  await f.files.write('src/landing/Landing.jsx', '<the hero, scoped under .landing>')
  // …and the one line that routes /landing to it (the app's router, or its entry when it has none): f.files.edit
  return canvas.screenshot({ frameId: page.id })
}
```

The new screen sits inside the app, so the app's global styles reach it (rules on `body`, `header`, `main`, `a`): give the page a root class, scope its styles under it, and look for what leaked in the first picture (a header boxed in white, a margin the app gives `main`). When the person asks for Dessn's design agent to make it, `dessn_design_send` hands it the ask: 3 to 10 minutes a run.

## A brief first

Before the first write, put a short brief where the person sees it: a comment on the frame (`canvas.postComment`), or the first lines of your reply. Five lines:

- What it is for, who reads it, and the one thing they should do.
- The mood in one or two words, and what it is not ("calm, editorial; not playful").
- A palette taken from something real (a material, a place, a printed thing): background, surface, ink, muted ink and one accent, as hex. Neutrals carry a little of the accent's warmth or coolness. The first mood a product's category suggests (calm blue for money, violet for software) is the one its rivals already wear.
- A type scale: one or two families (a display face and a text face, or one family in two weights), a size and line height for each role (display, heading, body, small).
- A spacing step (4 or 8 px) and the content width.

The brief makes each choice once, every section follows it, and the person can turn it before the work is done.

## One group at a time

Write the page a visual group at a time: the nav and hero, then the features, then pricing, then the footer, each in its own program that ends on `canvas.screenshot({ frameId })`, so you see the hero before the features follow it. A whole page in one write hides its problems in one picture, and their fixes touch everything.

## Look at each picture

Picture frames full size, `canvas.screenshot({ frameId, fullPage: true })` for each in one program: a board picture (`canvas.viewBoard`) draws the whole board small (four 1440 px frames side by side come out about 300 px wide each), too small to judge type. In each, check:

- **Spacing**: one step throughout, more space between groups than inside them, sections that breathe evenly.
- **Type**: one size per role, at most two families and three weights, body lines of about 45 to 75 characters, no heading ending on a lone word.
- **Contrast**: body text at 4.5:1 or more against its background, large text 3:1, muted text still easy to read.
- **Alignment**: shared left edges, one content width, cards and buttons on one grid.
- **Fit**: nothing cut off or overflowing at the frame's width; at a phone's (`viewport: { width: 390, height: 844 }`) when people will read it on one, or as a frame at that width beside it (`canvas.explodeStates({ frameId, states: [{ state: <its route>, title: 'Phone' }], width: 375, height: 812 })`). A phone keeps the brand and the way to the app's places (a top bar with a menu button, or a tab bar); a screenshot under 1,024 px wide says in `issues` what the page hides there, scrolls sideways or sets too small.

Fix with an edit of the lines that change, then look again.

## Directions side by side

When the person asks for directions ("four genuinely different directions", "explore looks for the dashboard"), each is a point of view of its own, not the app laid out again in its current style. On Dessn's comparisons (11-01 to 11-03) reviewers chose the sets whose directions led with different things over sets that kept the original's opening and section order in new type and colour ("they read as re-skins"), and they read each direction's idea above its frame.

- **What leads, then the layout.** A direction picks what the page puts first (the greeting, one project in focus, the work by status, the numbers, the next deadline) and how the page is organised around it (a ledger, lanes by status, one focus beside a queue, a bento, a console of gauges), and its type and palette follow from that idea. Its sections follow from what leads, so the original's top bar, header block (its greeting, its line and its main button) and section order stay only in a direction that chose them; one direction of a set may keep the original's skeleton, as the baseline the others are compared with.
- **A brief per direction** before the writes: the idea in a line, what leads, the layout, a mood, a palette from a scene of its own (ground, surface, ink, muted ink, one accent, as hex) and a type family or pairing of its own (a serif for an editorial one, a grotesk or a mono for a precise one, a condensed display face for a loud one).
- **Line the briefs up.** Two that lead with the same thing, or share a layout, a family or an accent, are one direction in that respect. Four leads, four layouts, four families and four accents (one may be the app's own) read as four ideas; a dark one beside light ones, or a coloured ground beside neutral ones, widens the set.
- **Its idea on the board.** Each direction is named for its idea in its frame's title ("Ledger") and says the idea in a line in its caption ("Every project in one ruled register, newest first": `canvas.captionFrame`, in the program that makes the copies), so the board reads without the chat.
- **The same app in each**: its data (the same projects, counts and names: an added lane or a made-up figure reads as another product, and reviewers mark it down) and its working controls. Its copy goes where the direction puts it: the greeting can sit small beside the work instead of over it.
- **A structure of its own**: each direction rewrites the page's markup for its layout and restyles the app's components inside it; their state and handlers stay. A new face and palette on the original's markup reads as a reskin. A web font loads with an `@import` of Google Fonts on the stylesheet's first line (an `@import` after other rules is ignored).
- Copies in one program (`canvas.createFrame` with `copy: true` for each), beside the original in a row with the same top edge, each named for its idea with its caption under it; a write each; then one screenshot with `frames` to compare them at full size (its `looks` says, as rendered, which share a face, an accent, a layout, a top bar or a card, and, against the frame they were copied from, which keep its lead, the order of its headings, its top bar or its cards; each picture's `issues` says a face it draws in a fallback and where its content leaves an empty band), each fitted to its page (a frame cut off at the bottom reads as broken).

## What reads as a product rather than a template

- Copy written for this product: its name, its own nouns, a real price, a number someone would quote (in an existing app, its own data is that copy). Lines that would fit any product read as filler.
- A point of view: one idea leads each section, and the sections differ in form; a centred heading over three equal cards, repeated, reads as a template.
- One accent, for the action and the thing to notice; the rest neutrals.
- Detail where the eye lands: realistic content in product shots, one corner radius, icons from one set at one stroke weight.
- Dark designs: surfaces get lighter as they rise; saturated colours lose contrast on dark grounds, so check them in the picture.

## References

To borrow from sites the person likes, put them on the page as frames (a program opens only the app's pages, so `dessn_files_write` with `at: { site, page }` captures a live page; skill `dessn-design`, "Inspiration boards"), picture them full size, and take ideas (layout, hierarchy, type scale, density), not their markup, copy or brand.

## In an app with a design system

A bold change within the app's look (a denser table, a new layout of a screen, a new screen among the others) keeps its language: its type families, components and tokens, with the layout, emphasis and density changed. `project.designSystem` says what the app has (`similar` before new markup). Directions the person asked to leave the current look are the other case: each brings its own type and palette, and the app's components carry it. Taste decides what the system does not.
