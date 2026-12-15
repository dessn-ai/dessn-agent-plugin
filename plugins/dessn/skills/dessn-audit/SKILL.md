---
name: dessn-audit
description: Design audits and proposed design-system changes on the canvas, with the product's real pages as evidence - a new colour, grey or colour token across pages, dark mode or theming, type scale, spacing and layout rhythm, component consistency (buttons, inputs, cards), contrast and accessibility, or a general review of polish across pages and window sizes. In Dessn, use when the person asks what a change would look like across pages, whether something is consistent or holds up ("how does dark mode hold up", "are our buttons consistent"), or to review tokens, colours, type or spacing across the product. The answer is a board of the product's own frames, before and after, with a line on each, not a written report. Not for mapping a user flow (dessn-flows-plan), designing one page or its states (dessn-design), or a page that only shows the design system (dessn-design-system).
---

# Design audits on the canvas

An audit answers with the product's own pages as evidence: a board of real frames, before and after where a change is proposed, with one line on each. Not a written report.

## How an audit goes

1. **Put the question up as the board's title** (for example "Are our buttons consistent?"), so the board reads on its own.
2. **Gather the evidence.** Open the pages that show the question as frames (`project.surfaces()` lists the saved screens). For a change across the product (a new colour, dark mode, a type scale, spacing), pick a handful of pages that show it best.
3. **Measure, don't guess.** Read the values from the code and the design system (`project.designSystem({ kind: 'tokens' })`, `f.files.grep`), and look at each frame's picture at its real size. Name each finding with its value and where it lives (file and line).
4. **Point at each finding** on its frame (`canvas.point`), grouped by kind, with a caption that says what is wrong and the fix.
5. **Propose the change on copies.** For a proposed change, make copies of the frames and change their code, so before and after sit side by side.
6. **Reply with the findings** too, most important first, with the page link.

Kinds of audit: colour and contrast, dark mode or theming, type scale, spacing and layout rhythm, component consistency (buttons, inputs, cards), accessibility, writing, and a general review of polish across pages and window sizes.

Not for mapping a flow (**dessn-flows-plan**), designing one page (**dessn-design**) or a page that only shows the design system (**dessn-design-system**).
