# Taste: a new design, or a bold change

## The program way

A new screen is one program: a copy at its route (`canvas.cloneFrame`), its page written (`f.files.write`, `f.files.edit`), its picture (`canvas.screenshot`).

With no screen to start from (a landing page, a new product, a social card) or an ask to leave the app's current look ("four genuinely different directions", "make it feel premium"), your eye decides more than the design system. In an existing app its components and tokens come first (`project.designSystem`, `references/design-system.md`); this is for what they leave open: composition, emphasis, type, colour, what to leave out.

## Where a new design lives

A new screen (a landing or pricing page) is a route of the app on a copy of one of its frames, in one `use_dessn` program on the person's page:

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

The app's global styles (`body`, `header`, `main`, `a`) reach it: scope its styles under a root class and look for leaks in the first picture (a header boxed in white, a margin the app gives `main`). When the person asks Dessn's design agent to make it, `dessn_design_send` hands it the ask: 3 to 10 minutes a run.

## A brief first

Before the first write, a short brief where the person sees it (a comment on the frame, `canvas.postComment`, or your reply's first lines). Five lines:

- What it is for, who reads it, and the one thing they should do.
- The mood in one or two words, and what it is not ("calm, editorial; not playful").
- A palette from something real (a material, a place, a printed thing): background, surface, ink, muted ink and one accent, as hex. Neutrals carry a little of the accent's warmth or coolness. The category's first mood (calm blue for money, violet for software) is the one its rivals already wear.
- A type scale: one or two families (a display face and a text face, or one family in two weights), a size and line height for each role (display, heading, body, small).
- A spacing step (4 or 8 px) and the content width.

The brief makes each choice once, and the person can turn it before the work is done.

## One group at a time

Write one visual group a program (nav and hero, features, pricing, footer), each ending on `canvas.screenshot({ frameId })`. A whole page in one write hides its problems in one picture, and their fixes touch everything.

## Look at each picture

Picture each frame full size in one program (`canvas.screenshot({ frameId, fullPage: true })`; a board picture is too small to judge type). In each, check:

- **Spacing**: one step throughout, more space between groups than within, even sections.
- **Type**: one size per role, at most two families and three weights, body lines about 45 to 75 characters, no heading ending on a lone word.
- **Contrast**: body text 4.5:1 or more on its background, large text 3:1, muted text still easy to read.
- **Alignment**: shared left edges, one content width, one grid.
- **Fit**: nothing cut off or overflowing at the frame's width, nor at a phone's when people will read it on one (`viewport: { width: 390, height: 844 }`, or a frame at that width beside it: `canvas.explodeStates({ frameId, states: [{ state: <its route>, title: 'Phone' }], width: 375, height: 812 })`). A phone keeps the brand and the way to the app's places (a top bar with a menu button, or a tab bar); a screenshot under 1,024 px wide says in `issues` what the page hides there, scrolls sideways or sets too small.

Fix with an edit of the changed lines, then look again.

## Directions side by side

Each direction ("four genuinely different directions") is a point of view of its own: sets that kept the original's opening and section order in new type and colour lost to ones that led with different things ("they read as re-skins"). SKILL.md's "Directions side by side" has what leads, the layout, the title and caption, and the `looks` check; here, the rest:

- **A brief per direction** before the writes: the idea in a line, what leads, the layout, a mood, a palette from a scene of its own (ground, surface, ink, muted ink, one accent, as hex) and a type family or pairing of its own (a serif for an editorial one, a grotesk or a mono for a precise one, a condensed display face for a loud one).
- **Line the briefs up.** Two that lead with the same thing, or share a layout, a family or an accent, are one direction in that respect. Four leads, layouts, families and accents (one may be the app's own) read as four ideas; a dark one beside light ones, or a coloured ground beside neutral ones, widens the set.
- **The same app in each**: its data (the same projects, counts and names: an added lane or a made-up figure reads as another product) and its working controls. Its copy goes where the direction puts it (the greeting small beside the work, not over it).
- **A structure of its own**: each direction rewrites the page's markup for its layout and restyles the app's components inside it, their state and handlers kept; a new face and palette on the original's markup reads as a reskin. A web font loads with an `@import` of Google Fonts on the stylesheet's first line (an `@import` after other rules is ignored).
- Copies in one program (`copy: true`) beside the original; a write each; then one screenshot with `frames` at full size, each frame fitted to its page (one cut off at the bottom reads as broken).

## What reads as a product rather than a template

- Copy written for this product: its name, its nouns, a real price, a number someone would quote (in an existing app, its own data). Lines that would fit any product read as filler.
- A point of view: one idea leads each section, and sections differ in form; a centred heading over three equal cards, repeated, reads as a template.
- One accent, for the action and what to notice; the rest neutrals.
- Detail where the eye lands: realistic product shots, one corner radius, icons from one set at one stroke weight.
- Dark designs: surfaces lighten as they rise; saturated colours lose contrast on dark grounds: check them in the picture.

## References

Sites the person likes go on the page as frames (SKILL.md's "Inspiration boards"); take ideas (layout, hierarchy, type scale, density), not their markup, copy or brand.

## In an app with a design system

A bold change within the app's look (a denser table, a new layout or screen) keeps its type families, components and tokens and changes layout, emphasis and density; `project.designSystem` says what the app has (`similar` before new markup). Directions asked to leave the current look each bring their own type and palette, carried by the app's components. Taste decides what the system does not.
