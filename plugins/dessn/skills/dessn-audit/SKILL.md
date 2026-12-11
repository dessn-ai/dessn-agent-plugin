---
name: dessn-audit
description: Design audits and proposed design-system changes on the canvas, with the product's real pages as evidence - a new colour, grey or colour token across pages, dark mode or theming, type scale, spacing and layout rhythm, component consistency (buttons, inputs, cards), contrast and accessibility, or a general review of polish across pages and window sizes. In Dessn, use when the person asks what a change would look like across pages, whether something is consistent or holds up ("how does dark mode hold up", "are our buttons consistent"), or to review tokens, colours, type or spacing across the product. The answer is a board of the product's own frames, before and after, with a line on each, not a written report. Not for mapping a user flow (dessn-flows-plan), designing one page or its states (dessn-design), or a page that only shows the design system (dessn-design-system).
---

# Design audits on the canvas

An audit board answers one question about the product's design for whoever decides, with its own pages as evidence. From afar it reads as the question, the answer, the recommendation and where the answer shows most; up close, each claim has its number, source and pixels. This file is what every audit shares; references/ holds each kind, the measuring, the layout and the writing.

## 1. Pick the kind

Pick the row naming the property to decide about, whatever the words.

| The person asks about… | Kind | Read |
|---|---|---|
| a new or changed colour: a grey, brand colour, accent, tint or colour token ("what would this grey look like across our pages", "try this hex") | palette change (proposal) | `references/palette-change.md` |
| whether a theme holds up (dark mode, a high-contrast theme, a second brand theme), or what a new theme would look like | theme (findings, or a proposal) | `references/dark-mode.md` |
| type: sizes, weights, fonts, line height, or a new type scale or font | type (findings or proposal) | `references/type-scale.md` |
| spacing, padding, corner radius, density, alignment, layout rhythm, or a new value for one of them | spacing (findings or proposal) | `references/spacing.md` |
| one component or pattern across pages, including its own type, spacing and colours: buttons, inputs, cards, tables, tabs, icons, empty states | consistency (findings) | `references/consistency.md` |
| contrast, readable text, keyboard focus, target size, screen-reader names, WCAG | accessibility (findings) | `references/accessibility.md` |
| anything else across pages, or nothing above fits: polish, "what feels off", a critique of an area, other window sizes, content that stretches a page (long names, empty, error and loading states), elevation, shadows or motion. Say which lens you chose in your first update. | general review (findings) | `references/general-review.md` |

- **Two rows fit.** Read both kind files: the one naming the decision sets the question, the other adds its measure and a beat (a new grey that must hold up in dark mode reads palette-change.md and dark-mode.md).
- **An explain ask** ("How does our type scale work?", "document our colours for the team") wants no verdict. Use the kind file's yardstick, evidence and Today beat under a title such as "How does Acme's type scale work?"; skip verdict, risks and options unless the evidence turns up a problem.
- **One page.** Its states, tabs and regions are the scope list; the ranking unit is the cause or region.
- **Neighbours.** A journey across pages: dessn-flows-plan. A page that can't reach a state: dessn-mocks.

## 2. Read in steps

Read the kind files and the references below from this skill's own `references/` folder, in steps:
1. **The kind file with `references/measuring.md`,** as you put the question up as the board's title. The title needs only the kit's `.title` class and section 4.
2. **Before measuring or placing anything else:** `references/board-anatomy.md` and `references/writing.md`, with `references/pixels.md` when you measure how much of a page a colour paints (a surface, or light patches in a dark theme). The three fit in one read.
3. **A second kind file,** when two rows fit, in its own read.

## 3. Evidence first

- **Follow each value to what a frame renders.** A runtime copy, a theme wrapper or a value written into the code can beat the token file: resolve it in the page.
- **Keep a scope list** of the pages, states and themes the question covers. Each ends up on the board or under "What we didn't check", and the worst case always appears. A whole-product question ("where do our screens drift?") gets counts in code across every file, framing the pages they rank worst, not a handful picked before measuring.
- **Measure before you arrange.** Measure every page through the frames you build from, rank, then place each frame once in its slot. One ranking, one declared measure; a second measure is a second column, never a re-sort.
- **Measure what is seen, by the value's role.** A surface by its visible pixels, since cards paint over its boxes and box areas overstate it (pixels.md). Text, links, icons and small fills such as buttons: count the elements or characters carrying them and check contrast. A value in both roles (an accent that also fills a header) is measured both ways. When the measure doesn't separate pages (one main button each), say so rather than rank on noise, and spend the time on what decides the question (states, the text on the value).
- **Every number gets what it counts and a yardstick** ("64% of the page", "4.5 : 1 is the minimum for body text"), so a fail never reads as a pass.
- **Know what was chosen on purpose.** A team's choice shows in what they said (this thread, and `<project_threads>` on its first message: what the project's other threads were last asked and answered) and in a pattern their code repeats (the same classes on several rows or pages; a count in code says how many). An instance against the docs or a general rule that matches either is their choice: say so with its evidence, and ask before calling it a fault.
- **Back every absolute with a search or a render.** "Dark mode is unaffected" and "already handled" are true only after one; otherwise narrow the claim.
- **Accuracy first,** then speed, then visible progress.

## 4. The story every audit shares

Two families:
- **Proposal:** today beside proposed, each pair from the same code and data, differing only in the change; the board says how the proposed side was made.
- **Findings:** how something holds up, instances worst first, each with where and why.

Merge any beat that adds nothing. The shape is yours (board-anatomy.md, "Shape").
- **Opening.** The question as the title, in the reader's words, and why it's asked. The short answer: verdict first, with its condition; two or three numbers over yardsticks. The recommendation as a headline, with the one thing to check or fix first. How to read the board. A reader who stops here has the answer.
- **1 Today.** The real values now and where each shows, by plain role, on plates (board-anatomy.md, "Plates").
- **2 The change, or what we found.** Proposal: new beside old, what stays the same around it, its effect on contrast, the states no screenshot shows. Findings: the causes, each with count and source.
- **3 How it looks.** Frames ranked by the measure under tier heads named by what the reader sees, range beside; unseparated, say so and order frames by the role each shows. Captions: index, name and measure, one or two plain sentences, source in small print. Point at what each names.
- **4 What to watch out for.** Each risk under an action kicker (Check first, Fix alongside, Tidy up, Check after shipping) with its test; end with what the board doesn't prove.
- **5 What we recommend.** Options smallest to largest with costs, one marked; the ask in one line; numbered steps runnable without the chat.

Beats take single numerals and pages two digits. Each head is a claim the evidence under it proves, never a label.

## 5. How the notes look

A board looks considered when every note and plate keeps board-anatomy.md's habits: one size per role ("Sizes"), a size between steps reading as a slip; the kit's measure, about 70 characters, extra width going to columns; boxes as tall as their content, a row's notes level at the top; ink emphasis only on the recommendation, its option and the first risk's rule; your words apart from the product's values ("Two layers"), code, tokens and paths in small mono; captions and pointer notes under a row starting level.

## 6. Build it where they can watch

1. **Put the question up as the title in your first program on the board,** once you have read the kind file. Then research in parallel: code reads, token values, counts.
2. **Place the Today beat in the program that starts the measuring,** from what the code reads give: its head, its claim unless it waits on a count, and plates of the definition, ramp, token pairs or reach, so the person sees the work begin at no cost in time. A census or ratio from the pages goes in with `updateHtml` when its counts land. Leave room above for the opening (board-anatomy.md, "Room"). Then measure every page in scope, and rank where the measure separates them. For a proposal, make the proposed build earlier, before the measuring starts (the kind file says how), so the measuring covers both sides.
3. **Write the opening once the measures are in:** the short answer, its numbers, the recommendation. The reconcile read checks it against everything beneath.
4. **Place the rest in reading order, one beat or tier per program,** on a grid with room for notes still to come: its head, then its frames in ranked slots with caption heads (the `caption` option), captions and pointers filled from the measures, so each part arrives whole.
5. **View the board after the first beat of evidence** and fix its `issues` in place, so later beats don't repeat them.
6. **Reconcile before replying** (writing.md's reconcile read), then view again.
7. **Reply briefly:** the answer, the recommendation, what wasn't checked, anything for the person to decide.

## References

Kinds, one read with measuring.md: palette-change.md (13k, the fullest method, ending in a "what great looks like" check), dark-mode.md (6k), type-scale.md (6k), spacing.md (4k), consistency.md (4k), accessibility.md (5k), general-review.md (4k).

Shared:
- `references/measuring.md` (18k): tested page code for token values and which source wins, contrast and the text census, the component census, describing a colour, counts in code.
- `references/pixels.md` (9k): visible-pixel share, for a surface or light patches, measured before any frame is placed.
- `references/board-anatomy.md` (12k): layers, sizes, plates, the grid and shape, the opening, beats, evidence rows, findings boards, risks, the decision.
- `references/writing.md` (5k): plain-language patterns and the reconcile read.
