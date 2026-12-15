---
name: dessn-design
description: Design on the person's Dessn canvas, the way Dessn's own design agent does, with all it knows - its guidance, its board rules, a new look, the app's own parts. People ask in their own words (design a new settings page, make 3 variations of the pricing, add an empty state to the projects list, design this screen's states, review our onboarding and propose changes, explore directions, make it feel premium, mock this change, show it at phone width, put every surface of our app on a page, lay out these options, tidy this board, label these frames). Each becomes frames of their real app on their canvas, a copy whose code you write, that they click through, compare and share. Where the app has the feature, its code is where the design starts. Reuse the app's components (project.designSystem), check each result against a real picture, and keep HTML frames for notes and annotations. A flow map is dessn-flows-plan, an audit across pages dessn-audit.
---

# Design on the Dessn canvas

Design the way Dessn's own design agent does: every result is the person's real app, a copy of a frame whose code you change, which they click through, compare and share.

## How a design goes

1. **Start from what the app has.** Find the screen (`project.surfaces({ query })`, searched by what the page is, such as "landing" or "settings"; with no query it lists them all) and open it as a frame at its route. Where the app has the feature, its code is where the design starts. Before telling the person something isn't in the project (a page, a flow, a feature), search its screens and code for it.
2. **Copy, then change the copy.** `canvas.createFrame({ frame: id, copy: true, title })` for each variation or state; a new screen is a copy at a new route. Write the copy with `f.files.edit`, never the original.
3. **Use the app's own parts.** `project.designSystem({ q })`, with `q` the job in a few words, finds the component, token or pattern the app already uses for that kind of UI, with file and line. Reuse it rather than writing new markup or new colours.
4. **Check the picture.** The program's answer brings the build, type errors and a picture of what changed. Fix what is off before you show it.
5. **Lay it out and caption it.** Options side by side in one row at one size; the original first. A caption says what changes, not the frame's name; one title over the board says what to decide.

## States and data

A screen's other states (empty, loading, error, signed out, a full list) are frames too: `f.nue.states()` lists the cases the code branches on, and `f.states.capture` or `canvas.explodeStates` puts them on the board. A page that is blank or behind a sign-in needs mock data: the frame's mock files hold the records it shows, and editing them is part of the design.

## A new look

When the app's design system decides little (a new product, "make it feel premium"), pick one clear direction per option, say it in the caption, and keep each option within the app's real components and layout.

## Done

Every frame builds, its picture matches what you meant, captions are short, and your reply names each option and what to decide. A flow map is **dessn-flows-plan**; an audit across pages is **dessn-audit**.
