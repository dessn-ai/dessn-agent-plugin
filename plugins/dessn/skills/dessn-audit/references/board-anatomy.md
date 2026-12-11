# Board anatomy: how an audit board is laid out

The kind file says what goes in each beat; writing.md, its words.

## Two layers

- **Annotation layer: your voice.** The canvas's sans, ink and grey, hairline rules; no fills, tints, shadows or rounded boxes. Ink marks emphasis in three places: an about 4 px box around the recommendation and the recommended option, and the first risk's top rule. The option's "Recommended" label may be an outlined pill, the one rounded shape.
- **Amber means pointing,** only: the point tool's lines, a "Where to look" note's line, and the legend's key for them.
- **Product layer: the evidence.** Frames run the product's code, UI and type; plates hold its values (Plates), worded in the canvas's sans.

## Sizes

The note kit's classes keep each role one size; middle sizes it lacks go inline. Weights 400 and 600.

| Role | Size | Write it as |
|---|---|---|
| Board title: the question | 280, one line | `.title` |
| Title lede | 72, grey, two or three lines | `<p class="muted" style="font-size:72px;max-width:36em">` |
| Beat head: grey numeral and name | 200 | `.beat`, numeral in a `.num` |
| Key number | 176, over a 48 grey yardstick | `.stat`, then `p.muted` |
| Recommendation headline | about 144 | `.claim` `font-size:144px`, boxed note |
| Tier head: name, grey range | 128, range 72 on one line | `<h2 style="font-size:128px">Most noticeable <span class="num" style="font-size:72px;white-space:nowrap;margin-left:24px">About half the screen</span></h2>` |
| Beat claim | 112 | `.claim`, note about 2,600 wide so it wraps |
| Caption head, plate title, section head | 96, grey index, measure 64 | `h2`, `.num` index, trailing `.num` |
| Short answer | 84 | `.answer` |
| Risk headline, index head | 72 | `<h3 style="font-size:72px">` |
| Option title, step head | 64 | `h3` |
| Beat explainer, tier sentence, caption sentence | 56, softer ink | `.lede` |
| Body | 48 | `p` |
| Kicker, label, source, footnote | 40, grey | `small`, tokens and paths in `code` |

The stat's yardstick is 48, not the kit's 40 `<small>`, to read at fit beside a 176 number.

**Text widths.** The kit caps lines at about 70 characters (`p` about 1,630 px, `.lede` 1,790, `.answer` 2,860, a loose `small` 1,600): longer is hard to follow when zoomed in. Keep the cap, each note as wide as its text; a wider note (the answer above three stats) gives the width to columns (two or three, 120 apart) or keeps text in its left part.

At fit a board shows at about 0.05–0.1 zoom: title, beat names and big numbers read there, claims and captions from 0.1. Short of room, cut words or widen the note; never shrink type.

## Plates

A plate shows the product's values on a white panel in its own variables, so a swatch can't drift from the token file; the white is the product's surface, hence the fill. Values only: chips, ramps, bars, type values as text (family, size, line height, weight, token name).

Name a chip by colour and role ("White card surface", "Divider"): a "Hover row" block or blue "Rest" button reads as fake beside real frames; a state belongs in a frame. A plate of only words is a note. Plate type: title 96, subtitle 56, rows 48, labels and footnote 40.

Each plate: a claim title, its source (file or token) at the right; a subtitle with the whole result; a footnote defining verdict words and method.

Scope variables to classes with prefixed names (a note's :root is the canvas). Declare primitives and aliases together on both classes; the proposed class re-declares only the changed primitive, on the same element. An alias resolves where declared, so overriding the primitive on a child changes nothing.

```html
<style>
.now, .new { --p-grey-50: #F4F4F4; --p-grey-200: #DEDEDE; --p-surface-low: var(--p-grey-50); --p-border: var(--p-grey-200) }
.new { --p-grey-50: #F6F4F0 }
.chip { height: 300px; border: 3px solid var(--p-border); background: var(--p-surface-low) }
</style>
<div class="now"><div class="chip"></div></div>
<div class="new"><div class="chip"></div></div>
```

Near-white chips sit on their surface with the product's border colour (on canvas grey they vanish); dark chips on its dark surface.

Type shows in frames, never as a plate sample: the note tools refuse `@font-face` and the product's font isn't loaded on the board, so a sample shows a fallback. Frame a real page using it, or a specimen page built from the product's type styles in a clone of today's build, named as one (type-scale.md, "The specimen and its plate").

## The grid

- **Columns.** A spine column on the left, about 2,600 wide, holds each beat's head; to its right two content columns, each one pair wide (1,440 + 120 + 1,440 = 3,000), about 520 apart. A wide note spans both (6,520). More evidence wraps to a new row, never a third column.
- **Between beats.** About 900, a hairline across its middle as wide as the beats.
- **Inside a beat.** A tier head about 400 above its frames (room for labels), captions about 90 below, about 480 from captions to the next tier head.
- **Notes.** Every note `h: 'auto'`. A row's notes start level, under a top rule where it has one; bottoms can differ. A box or plate hugs its content (in a grid, `align-items:start`): empty space inside reads as something missing.
- **Room.** Plan each group's room before placing it. Title and opening take about 3,400 (the answer wraps at the kit's measure), so the first beat's hairline goes about 3,850 down and nothing jumps when the answer lands. Measure the opening's notes (`measureHtml`) first; if taller than their room, cut words rather than move beats.
- **Shape.** The grid is a default; the shape is yours. Keep each beat's evidence close to its claim, about two panels across beside or under its head. Lay beats out like a page, rows left to right, then down, numbered in that order (down one column and back up another leaves the reader climbing from 3 to find 4). Two beats can share a row at half width; a beat needing the width (the pairs), or the opening, spans a full row. Aim for 1 to 1.6 wide per 1 tall: long sparse rows make the reader pan, a thin stacked strip shrinks everything at fit. Journeys and flows can run wide, left to right being their story. Compact and readable at a larger zoom beats wide.

## The opening

**The title note.** An eyebrow ("Acme · Colour proposal") in small grey, the question, then the lede: why it's asked, what you looked at.

**Under the title**, about 160 below:
1. **The change or finding in context,** in the spine, as the kind file says (a swatch with its neighbours, the worst case, the type specimen's frame), with one grey line on what to see.
2. **The short answer,** two columns wide beside it: a "The short answer" kicker, `.answer` in the note's left part, then two or three stats in a row, each with a hairline on its left, number over yardstick.
3. **The recommendation,** one column under the answer, boxed in ink: kicker "Our recommendation", headline, one body line. If one check or fix comes first, a hairline, then "Check one thing first" (or "Fix first") and a sentence ending with its step.
4. **How to read this board,** one column beside it, a row per thing with its key on the left:
   - the frames: "today on the left, proposed on the right"; for findings "worst first" or "light on the left, dark on the right"; only they show the product's UI and type;
   - amber lines end on the spot their note names; key: the line itself, `<span style="display:inline-block;width:200px;height:6px;background-color:var(--brand-amber)"></span>`;
   - white panels show the product's values in its own variables.

## A beat

The spine note: the `.beat` (grey numeral and name); about 72 below, the `.claim`; about 48 below, a `.lede` of two to four plain sentences, which holds any instructions for reading the evidence. Evidence starts at the same top in the content columns, at most about two panels across, wrapping into rows beneath; a full-row beat (Shape) runs it wider.

## Evidence rows

- **Tier head.** A hairline, the name and range on one baseline (Sizes), one `.lede` sentence on what the tier shares, across the content columns.
- **Pairs.** Today left, proposed right, 120 apart, about two pairs a row. The first frame takes its index and a page name of about ten characters ("03 Editor"), the second what differs ("03 new", "03 dark"): the label is the largest text over frames at fit, and a long one is cut off.
- **Caption.** The `caption` option on the pair's first frame: a head line (index, name, measure); one or two sentences on what changes and what stays, with a yardstick; a source line, `token · file:line`, each segment unbroken.
- **Pointers.** One per spot a caption names, in plain words (the token is what gets copied), in the band under the pair's second frame.
- **Where to look.** For a spread-out change, a note in a free slot beside the pair says where the eye goes ("where the warm grey meets the white fields"), naming other pairs by number. It may draw one amber line to the element in the proposed frame: centre the note on that element's height (frame top plus the element's measured box) for a straight line, check the selector with `f.findElement`, then connect:

```js
await canvas.connect({ pageId, from: lookNote.id, to: { id: frameId, element: 'span:text-is("Submitted")' }, color: 'amber', heads: 'none', line: 'straight' })
```

- **Index.** For ranked pages, every page under the spine note in rank order, grouped by tier, under a 72 head: index, name, bar, measure; one sentence of method and one small line for agreement, remainder and scope. Unranked, skip it.

## Findings boards

Instances ranked by severity. Frames are either single frames, worst first, 1,440 wide with about 700 between for pointer notes, named "03 Reports", wrapped into rows about two pairs wide; or pairs of one route differing in one thing (light and dark), laid out as proposal pairs. The legend describes these frames. The recommendation's second part is "Fix first" and the fix clearing most, or nothing. A caption head carries the ranked measure ("03 Reports 16% of text too faint"), with a pointer per instance it names; single frames' notes usually go in the right gutter (`side: 'right'`).

## Risks

Two to a row in the content columns, level under top rules. Each: a top rule (ink for the first and biggest, hairline after); a kicker naming the action (Check first, Fix alongside, Tidy up, Check after shipping, or What we didn't check), ink for the first, grey after; a 72 headline claiming the risk; a body: what, why, the consequence, how this board could mislead; the source in small print. "What this board doesn't prove" comes last, two columns wide, about 200 below, in two columns or a short list.

## The decision

- **Options,** two columns wide: a head ("Three ways to go, from smallest to largest"), then a column per option: letter, title, body with its cost, scope in small print. The recommended one boxed in ink, labelled "Recommended".
- **The ask,** under a rule: kicker "What we need from you", the ask in one line at the answer's size, weight 600.
- **Next steps,** two columns wide: a grey number, an `h3` starting with a verb, one body sentence, and small-print detail (a console line with what each result means, a diff, or file:line).

## Before you reply

View at fit, then a region: the question, answer, beat names and numbers read at fit, and frames agree with captions. Fix `issues` in place (re-place pointers, don't delete), then the reconcile read (writing.md).
