---
name: dessn-audit
description: Design audits and proposed design-system changes on the canvas, with the product's real pages as evidence, such as a new colour, grey or colour token across pages, dark mode or theming, type scale, spacing and layout rhythm, component consistency (buttons, inputs, cards), contrast and accessibility, or a general review of polish across pages and window sizes. Use when the person asks what a change would look like across pages, whether something is consistent or holds up ("how does dark mode hold up", "are our buttons consistent"), or to review tokens, colours, type or spacing across the product. Not for mapping a user flow (dessn-board), designing one page, or a page that only shows the design system (dessn-design).
---

# Design audits on the canvas

Over Dessn's MCP, every program this skill describes is one `use_dessn` call on the page: the same `canvas`, `project`, a frame handle's `f.files` and its live page (`(await canvas.frame(id)).preview.open({ route })` → `page.evaluate`, `page.snapshot`, `page.click`, `page.stateSnapshot`), and `codemode.describe()` lists each method. A small audit, as one program (it ran as written on a starter app):

```js
async () => {
  const frame = (await canvas.frames({})).find(f => f.title === 'New project')
  const page = await (await canvas.frame(frame.id)).preview.open({ route: '/?view=new' })
  const hint = await page.evaluate({ expression: `(() => { const s = getComputedStyle(document.querySelector('.modal p')); return { color: s.color, size: s.fontSize } })()` })
  await page.close({})
  // Each finding on the board where it happens: numbered worst first, its words as the pointer's name, the fix as its detail.
  const points = await canvas.point({ points: [
    { frame: frame.id, element: '.modal p', name: '1 · Hint too faint', detail: `${hint.value.size} in ${hint.value.color}: under 4.5:1. Use the body ink.` },
    { frame: frame.id, element: 'button:has-text("Create project")', name: '2 · Empty name, no word why', detail: 'Only the browser bubble. Say what to type.' },
  ] })
  await canvas.captionFrame({ frameId: frame.id, caption: 'Two fixes, worst first: the hint fails contrast; an empty name gets no message of ours.' })
  await canvas.createTitle({ text: 'New project: accessibility', lede: 'Two fixes before it ships.', small: 'Audit · 25 Nov', heads: [frame.id] })
  // The reasoning, not the findings, goes in a comment.
  await canvas.postComment({ frameId: frame.id, text: 'Why the hint first: everyone reads it before typing, and at 3:1 it is the one line here that fails for most people.' })
  return { points, board: await canvas.viewBoard({}) }
}
```

The board look holds for every audit you make: the board carries frames, one title (`canvas.createTitle`), a head per beat (`createTitle({ level: 'section', num })`), captions (`canvas.captionFrame`) and pointers (`canvas.point`). Each finding is a numbered pointer into its element (`canvas.point({ frame, element: '<CSS selector>', name: '1 · <2–4 words>', detail: '<the fix>' })`, worst first), as the design agent points at what each caption names, and the frame's caption names its findings; the reasoning (why one fix first, what you tried) goes in a comment (`canvas.postComment({ frameId, text })`), never the findings themselves. Where the text below says a note or a plate (a head's note, values on a white panel, `updateHtml`), make it one of those, or a frame of the app that shows the values (a page whose code you write, skill dessn-design): an agent's note is refused, with the title or caption that says the same as its `nextCall`.

| It says | Over the MCP |
|---|---|
| `skills.read` | The files in this skill's `references/`, or the resource `skill://dessn-audit/references/<file>`; `dessn_guide({ topic: 'audit' })` holds this file, `dessn_guide({ topic: 'audit-board' })` board-anatomy.md and writing.md |
| `run(page, TEXT \| CENSUS \| TOKENS)`, `pixels(page)` | `page.evaluate({ expression: '(' + TEXT + ')({})' })` with the function's source from references/measuring.md (its answer is `{ value }`) |
| `f.bash`, `f.nue` | Open where the frame's VM runs the project's code as `app`; elsewhere `f.files.grep` and `f.files.read` do the code reads |

An audit board answers one question about the product's design for whoever decides, with the product's own pages as evidence. From afar it reads as the question, the answer, the recommendation and where the answer shows most. Up close, each claim has its number, its source and its pixels. This file holds what every audit shares. Each kind of audit has its own file in references/, and so do the measuring, the layout and the writing. Read the ones your request needs, when you need them.

## 1. Pick the kind

Pick the row that names the property the person wants to decide about, whatever words they use.

| The person asks about… | Kind | Read |
|---|---|---|
| a new or changed colour: a grey, brand colour, accent, tint or colour token ("what would this grey look like across our pages", "try this hex") | palette change (proposal) | `references/palette-change.md` |
| whether a theme holds up (dark mode, a high-contrast theme, a second brand theme), or what a new theme would look like | theme (findings, or a proposal) | `references/dark-mode.md` |
| type: sizes, weights, fonts, line height, or a new type scale or font | type (findings or proposal) | `references/type-scale.md` |
| spacing, padding, corner radius, density, alignment, layout rhythm, or a new value for one of them | spacing (findings or proposal) | `references/spacing.md` |
| one component or pattern across pages, including its own type, spacing and colours: buttons, inputs, cards, tables, tabs, icons, empty states | consistency (findings) | `references/consistency.md` |
| contrast, readable text, keyboard focus, target size, screen-reader names, WCAG | accessibility (findings) | `references/accessibility.md` |
| anything else across pages, or nothing above fits: polish, "what feels off", a critique of an area, other window sizes, content that stretches a page (long names, empty, error and loading states), elevation, shadows or motion. Say which lens you chose in your first update. | general review (findings) | `references/general-review.md` |

How to read the table:
- **Two rows fit.** Read both kind files. The one that names the decision sets the board's question, and the other adds its measure and a beat. For example, a new grey that must hold up in dark mode reads palette-change.md and dark-mode.md.
- **An explain ask.** "How does our type scale work?" or "document our colours for the team" asks for no verdict. Use the kind file's yardstick, evidence and Today beat, under a title such as "How does Acme's type scale work?". Skip the verdict, risks and options unless the evidence turns up a problem.
- **One page.** When the scope is a single page, its states, tabs and regions become the scope list, and the ranking unit is the cause or the region.
- **Neighbouring skills.** A journey across pages belongs to dessn-board's "A user flow". A page that can't reach the state you need is a copy whose code shows it (dessn-design).

## 2. Read in steps

A program's answer holds about 40,000 characters. Read in steps, each in one program that returns the joined text itself:
1. **The kind file with `references/measuring.md`,** in the same program that puts the question up as the board's title. The title needs only the kit's `.title` class and section 4 below.
2. **Before you measure or place anything else:** `references/board-anatomy.md` and `references/writing.md`, with `references/pixels.md` when you measure how much of a page a colour paints (a surface, or light patches in a dark theme). The three fit in one read.
3. **A second kind file,** when two rows fit, in a read of its own.

```js
const read = files => Promise.all(files.map(resource => skills.read({ package: 'skill://system/dessn-audit', resource }))).then(parts => parts.join('\n\n'))
return read(['references/palette-change.md', 'references/measuring.md'])
```

## 3. Evidence first

- **Follow each value to what a frame renders.** A token file says what a value should be. A runtime copy, a theme wrapper or a value written straight into the code can beat it, so resolve the value in the page.
- **Keep a scope list** of the pages, states and themes the question covers. Each one ends up on the board or under "What we didn't check", and the worst case always appears. A question about the whole product ("where do our screens drift?") covers the whole product: counts in code reach every file, and the frames are the pages those counts rank worst, not a handful chosen before measuring.
- **Measure before you arrange.** Measure every page through the frames you build from, rank them, then place each frame once, in its ranked slot. One ranking uses one declared measure. A second measure is a second column, never a re-sort.
- **Measure what is seen, with the measure the value's role calls for.** A surface is measured by the pixels that show, because cards paint over its boxes and box areas overstate it (pixels.md). Text, links, icons and small fills such as buttons are few pixels, so count the elements or characters that carry them and check their contrast; that takes seconds. A value that plays both roles, such as an accent that also fills a header, is measured both ways. When the measure doesn't separate the pages (one main button on each), say so in a line rather than ranking on noise, and spend the time on the evidence that decides the question, such as the states and the text on the value.
- **Give every number what it counts and a yardstick,** such as "64% of the page" or "4.5 : 1 is the minimum for body text", so a fail never reads as a pass.
- **Know what was chosen on purpose.** A choice the team made shows in what they said (this thread, and `<project_threads>` on its first message: what the project's other threads were last asked and answered) and in a pattern their code repeats (the same classes on several rows or pages: a count in code says how many). An instance that goes against the docs or a general rule but matches either is the team's choice: say so with its evidence, and ask before treating it as a fault.
- **Back every absolute with a search or a render.** "Dark mode is unaffected" and "already handled" are true only after one. Otherwise, narrow the claim.
- **Accuracy comes first,** then speed, then visible progress. A slower true board beats a fast one that contradicts itself.

## 4. The story every audit shares

Every audit belongs to one of two families:
- **Proposal:** a change someone is considering. Today sits beside proposed. Each pair comes from the same code and data and differs only in the change, and the board says how the proposed side was made.
- **Findings:** how something holds up. Instances are ranked by severity, worst first, each with where it is and why.

The board runs through these beats. Merge any beat that adds nothing. The board's shape is yours to choose. Two principles guide it: keep each beat's evidence close to its claim, about two panels across beside its head, and lay the beats out like a page, in rows read left to right, then down, numbered in that order, so the reader never jumps back up to find the next beat. A beat whose evidence needs the width spans a full row. A report reads best about the shape of a screen, because long, sparse rows make the reader pan and shrink everything at fit. Journeys and flows can run wide, because left to right is their story (board-anatomy.md, "Shape").
- **Opening.** Put the question as the title, in the reader's words, and say why it's asked. Then the short answer: the verdict first, with its condition. Give two or three numbers, each over its yardstick. Give the recommendation its own headline, with the one thing to check or fix first when there is one. Say how to read the board. A reader who stops here has the answer.
- **1 Today.** Show what exists now: the real values, and where each shows up by plain role. Put them on plates of values (chips, ramps, counts, type values as text: family, size, line height, weight, token name), never a rebuilt component. How the product's type looks shows in a frame, since a note can't load its font (board-anatomy.md, "Plates").
- **2 The change, or what we found.** For a proposal: new beside old, what stays the same around it, what it does to contrast, and the states no screenshot shows. For findings: the causes, each with its count and source.
- **3 How it looks.** Rank the frames by the measure, under tier heads named by what the reader sees, with the range beside each. When the measure doesn't separate them, say so in the beat's claim and order the frames by the role each shows. Each caption gives the index, name and measure on one line, then one or two plain sentences, then the source in small print. Point at what each caption names.
- **4 What to watch out for.** Put each risk under an action kicker (Check first, Fix alongside, Tidy up, Check after shipping) with its test. End with what the board doesn't prove.
- **5 What we recommend.** List the options from smallest to largest, each with its cost, and mark the one you recommend. Put the ask in one line. Number the steps so someone who didn't see the chat can run them.

Beats take single numerals and pages two digits, so they never collide. Heads carry the argument: each head is a claim the evidence under it proves, never a label.

## 5. How the notes look

A board looks considered when a few habits hold in every note and plate, whatever the kind of audit. board-anatomy.md has the sizes and the markup.
- **One ladder.** Each role keeps one size across the board (board-anatomy.md, "Sizes"), and plates use the same steps for their titles, rows and footnotes. A size between two steps reads as a slip, not a nuance.
- **Lines a reader can follow.** Keep the kit's measure, about 70 characters a line, because a longer line is hard to follow back to its start when someone zooms in to read it. When a note is wider than its text, give the room to columns or make the note narrower, rather than stretching the line.
- **Boxes as tall as their content.** Notes in a row start level, under a top rule where the row has one; their bottoms may differ. A box or a white plate around empty space reads as something missing.
- **Emphasis once.** Only the recommendation, and the option it names, are boxed in ink, and the first risk's top rule is the only other ink line. Everything else is set apart by size, weight, grey and space, with hairlines between, so those still stand out.
- **Two voices, kept apart.** Your words are in the canvas's sans and ink. A plate is the product's values on a white panel, in its own variables: chips, ramps and bars, each named by its colour and role. It doesn't draw a piece of the interface or set a sample of the product's type: both live in frames, because a drawn copy beside them reads as fake and a note can't show the product's font. Code, tokens and paths are small mono print wherever they appear.
- **Rows that line up.** Captions under a row of frames start level, and so do the pointer notes under them, so the row reads as one line of evidence.

## 6. Build it where they can watch

1. **Put the question up as the title in your first program on the board,** the one that reads the kind file. Then research in parallel: the code reads, the token values and the counts.
2. **Place the Today beat in the program that starts the measuring,** with what the code reads already give: its head, its claim unless it waits on a count, and plates of the definition, ramp, token pairs or reach. The person sees the work begin, at no cost in time. A census or ratio the beat quotes from the pages goes in with `updateHtml` when its counts land. Leave room above it for the opening (board-anatomy.md, "Room"), so nothing moves when the answer arrives. Then measure every page in scope, and rank where the measure separates them. For a proposal, make the proposed build earlier, in the program that reads board-anatomy.md (the kind file says how), so the measuring covers both sides.
3. **Write the opening once the measures are in:** the short answer, its numbers and the recommendation. You know the answer then, and the top of the board shouldn't stay a bare title for most of the run. The reconcile read checks it against everything beneath it.
4. **Place the rest in reading order, one beat or tier per program,** on a grid planned with room for the notes still to come: its head, then its frames in their ranked slots with caption heads (the `caption` option), with their captions and pointers filled in from the measures. Each part of the story then arrives whole, rather than all the frames, then all the pointers, then all the words.
5. **View the board after the first beat of evidence,** and fix its `issues` in place, so the beats after it don't repeat them.
6. **Reconcile before replying,** with the reconcile read in writing.md, which reads the board back and checks the answer last. Then view again.
7. **Reply briefly:** the answer, the recommendation, what wasn't checked, and anything you want the person to decide.

## References

Kinds (read one with measuring.md):
- `references/palette-change.md` (18k): a proposed colour across pages, as close to a finished board as a method gets. It covers the question, what the value's role decides, the evidence in order, how to make and measure the proposed side, ranking and tiers, every beat's plates, captions, pointers, risks, options and steps, and a "what great looks like" check.
- `references/dark-mode.md` (9k): whether a theme holds up, or a new theme: how it switches, token pairs, text contrast, light leaks and their causes.
- `references/type-scale.md` (8k): type consistency, or a new scale or font.
- `references/spacing.md` (6k): spacing, radius, density and alignment, or a new value for one of them.
- `references/consistency.md` (6k): one component or pattern across pages: the census, the yardstick and variants.
- `references/accessibility.md` (6k): contrast, text size, focus, target size and names.
- `references/general-review.md` (6k): a review across pages against a stated lens, window sizes and content included.

Shared:
- `references/measuring.md` (19k): tested page code for token values and which source wins, contrast and the text census, the component census, describing a colour, and counts in code.
- `references/pixels.md` (10k): visible-pixel share, for a surface or light patches, measured before any frame is placed.
- `references/board-anatomy.md` (16k): layers, sizes and text widths in the note kit, plates, the grid and the board's shape, the opening, beats, evidence rows, findings boards, risks and the decision.
- `references/writing.md` (7k): plain-language patterns with before and after, and the reconcile read.
