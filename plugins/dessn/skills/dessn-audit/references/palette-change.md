# Palette change: a new colour across the product

A proposed new colour or colour token, today beside proposed across the pages: a warmer grey, a darker accent, a softer border, a new brand palette. An existing theme holding up is dark-mode.md; contrast as the question, accessibility.md. Read board-anatomy.md and writing.md in the program that makes the proposed build, with pixels.md when the value paints a surface (its page share is then the measure): one read.

Contents: The question and the opening · What the value does decides its checks · Evidence, in order · Making the proposed side · Pages, ranking and tiers · The beats · What great looks like

Write from this product's evidence; the examples are a warmer grey and a darker accent.

## The question and the opening

A yes-or-no title in the product's name, no hex: "Should Acme's lightest grey be a little warmer?", "Should Acme's links and buttons be a darker blue?" The lede says why it's asked and what you compared ("…where that grey is used today, and how ten pages would look with the new one").

The short answer, in order (writing.md has the grey board's): the verdict and its condition, what changes in plain roles, where you'd notice it, the guardrail ("Text stays just as readable."), then any exception by section ("Dark mode stays the same, apart from a few buttons covered in section 4.").

Three numbers, each over a yardstick sentence:
- **Magnitude:** the most a page shows it ("64% of the editor is this grey. No other page we compared has more."); for a fill, text or links, a count of elements or characters.
- **Guardrail:** the tightest contrast it touches ("4.58 : 1 for the mid-grey text", over its 4.5 : 1 minimum).
- **Risk:** what won't follow, or the reach if nothing escapes ("1 place has the old grey written straight into the code, so it won't change with the rest.").

The opening image shows the change as values. A surface: old and new panels of the value, each holding chips of the colours it meets most, in plain words, name and hex in small print. A fill, text or line colour: old and new chips on the surfaces they sit on. A near-neutral shift is invisible alone, readable beside its neighbours.

The boxed recommendation ends with "Check one thing first" and that step when one check decides whether the change works.

## What the value does decides its checks

The reach table (evidence step 3) says what the value does. Run every row that applies:
- **A surface** (page, panel, canvas, hover fill): visible-pixel share, its edges against what it meets, the text on it.
- **A fill behind text** (buttons, badges, selected chips): count its elements (`CENSUS` with `background-color`) and check each label on it, 4.5 : 1 or 3 : 1 for large text. Resolve its hover, pressed, focus and disabled shades: a new base on or next to its own unchanged hover shade (ΔE under about 0.01) makes hover invisible. Show risky states per evidence step 8, never as a drawn button. The fill needs 3 : 1 against what it sits on only when nothing else marks the control or state: under 3 : 1, a labelled button has "a softer edge", not a fail; a fill that alone shows a state (a selected chip, a toggle that is on) still needs 3 : 1.
- **Text, icons or links:** against every surface it sits on (the `TEXT` rows in that colour); links stay apart from body text by 3 : 1 or an underline. Rank by characters or elements, since thin text is few pixels.
- **Borders, focus rings, selected outlines:** 3 : 1 against the surfaces beside them. Decorative dividers are exempt; say which is which.
- **Tints and mixes** (`bg-primary/10`, `color-mix`, a translucent copy): they change, but the pixel count misses them; list them from the code count as "changes too, not in the pixel share".
- **Several values** (a new brand palette): one row per token, old to new; rank pages by the combined share of every changed colour, then run the rows above for each.

## Evidence, in order

One pass, code and pages in parallel (code: measuring.md).

1. **Where it's declared.** How the product writes tokens, the token's line, every alias resolving to it in each theme block. Its ramp: every step, with chroma when warmth or tint is the point ("The ten lightest are pure neutral; only the two darkest lean warm").
2. **What actually paints.** Resolve the token in a frame: the rules declaring it and which wins. A library or runtime copy injected after the app's file means editing the token file changes nothing: the first risk.
3. **Where it's used: the reach table.** Lines and files per alias, by form, tints included; an unused alias is labelled "not used by the app". Follow shared class constants one hop to their components.
4. **Copies that won't follow, and the new value already there.** The old value written into code, a spare alias with the same value, palette entries in a config. Search for the new value and near matches in palette configs; say if it exists.
5. **Other themes.** Does each theme block remap every alias? Then search what escapes: components forced into light, portals outside the theme root, hard-coded copies. "Dark mode is unaffected" is true only after that search.
6. **What it meets.** `meets` from the frames (usually a white surface, a divider, a border), each named by token and plain role. Edge contrast, old and new, is about 1.1 : 1 for near-whites: report its direction ("a little softer", "a little crisper"), not pass or fail.
7. **What sits on it, and what it sits on.** The contrast checks its role calls for, old and new. Name any crossing. Colours already failing are an existing issue the change neither causes nor fixes.
8. **States no screenshot shows.** Does a frame show each alias serving hover, pressed, selected, open menus or loading placeholders? The nearest proof is a resting element sharing the token (a selected item using the hover colour). To show a state, force it in the page, take a state and frame it. A frame keeps focus and markup state (an open menu, a selection), not a CSS hover or press: check it shows; if not, the state is a chip of its shade, and the board says so.

## Making the proposed side

Both sides share code and data, differing only in the change, or the shares can't compare. Build, measure, then place:
1. **Make the change as it would ship.** Clone one frame of today's build (it lines up beside its source; no x or y), edit the token line in the clone, check the token resolves to the new value there.
2. **Measure every route on both builds** before placing any pair, today's through the source frame, the proposal's through the clone, by the role's measure (pixels.md, "Measuring before you place"; measuring.md, sections 4 and 5), and rank. The old colour's `remainder` near zero (a surface) or the token resolving to the new value on each route (text, links, icons, small fills) confirms the edit reached every page.
3. **Place pairs in rank order,** each frame by explodeState at its route, named by rank and short page name ("02 Settings", then "02 new"), the first with its caption head. The clone is one proposed page: move it to its pair's slot and rename it with `updateNode` rather than making its route twice.

```js
const clone = await canvas.cloneFrame({ pageId, sourceFrameId: todayId, name: 'Proposed build', route: '/editor' })   // lines up beside today's frame
await clone.files.edit('src/styles/tokens.css', { oldString: '--grey-50: #F4F4F4;', newString: '--grey-50: #F6F4F0;' })
// …measure and rank (for this grey, pixels.md), then for each screen in rank order:
const today = await (await canvas.frame(todayId)).explodeState('/settings', { name: '02 Settings', position: { below: pairAbove.id, gap: 400, align: 'left' }, caption: '<h2><span class="num">02</span> Settings <span class="num">57%</span></h2>' })
await clone.explodeState('/settings', { name: '02 new', position: { rightOf: today.id, gap: 120, align: 'top' } })
```

- **An edit that doesn't take** because a runtime copy wins is your first finding. A stronger preview rule may show the look but can beat the real ship: say beside that risk that the real app differs until the copy is fixed. Disclose the method in the legend or a risk; removing preview-only code is a step in section 5.

## Pages, ranking and tiers

Pick pages from where the token paints in code, not the nav: the largest painted areas (page background, canvas, upload area), menus and settings, a few where it's a detail, covering every role and the top of the ranking; the rest go under "What we didn't check". One wide-reaching grey needed ten pairs.

A surface ranks by each proposed frame's share of exactly the new colour in visible pixels (today's share of the old agrees within about half a point); text, links, icons or small fills (most accents) by the elements or characters carrying it; both roles, by pixel share with the count as a second column. When every page shows it alike (one main button each), skip ranking and tiers, say so in the claim, pick pages covering each role, and spend the room on its states and its text. Number pages 01, 02… in rank order (reading order when unranked).

Break tiers at the data's big jumps, named by how noticeable, range beside: "Noticeable in one area · about a sixth of the page", "Easy to miss · less than 4%". Each tier head adds one sentence on what the colour is there: "Here the grey is a large backdrop: the canvas, the page behind a form."

## The beats

**1 Today.** Claim: what the value does now ("One light grey fills Acme's backgrounds, hovers and selected menu items."). Two plates:
- **The ramp:** every step in one strip, the changed step outlined and labelled ("This grey"), token and hex under each in small print; brackets over groups ("pure neutral", "slightly warm"); a sentence on its neighbours ("between white and the divider grey"); a footnote defining warmth as OKLCH chroma, then a source line.
- **The reach:** a row per alias by plain role ("Where you see it"): chip, examples in words, a bar of "N lines in M files"; a total row; a footnote on what was counted.

**2 The proposal.** Claim: the change and what it leaves alone ("Make that grey a little warmer, and leave everything else as it is."). Four plates, each under a claim head from this product's evidence:
- **Where does the change show?** Old/new swatch with neighbours, then a table of each neighbour against the value, today and new, verdict in words. Say if the new value already exists in code. Footnote: ratios, OKLCH, ΔE.
- **What changes that no screenshot shows?** Each state alias as a chip, "Not shown in the screenshots", with its nearest resting proxy by pair number. A risky state a frame can hold (evidence step 8) is framed instead and listed by frame number.
- **What stays the same?** Neighbour chips with role, token, hex and uses, and a row per other theme ("Dark mode: no change, except…").
- **Does what sits on it stay readable?** Each text colour as a chip named by role ("Label text") on old and new, ratio in small print (the words show in the pairs). Verdicts: "Passes easily", "Passes, just. The minimum is 4.5.", "Too faint, before and after", "Exempt, because it's disabled".

**3 How it would look.** Claim: where it shows most ("You'll notice it most on pages with large grey backgrounds"). Ranked, the index (board-anatomy.md) under the head, its small print giving today/new agreement and the old colour remaining. Then the pairs.
- **Captions:** "01 Editor 64%"; one yardstick sentence ("The canvas is the grey, so about two-thirds of the page warms."); token and file:line in small print.
- **Pointers:** on every proposed frame, a whole backdrop included ("Canvas"), unless a "Where to look" note covers the pair by its line or pair number.
- **Where to look:** where changed and unchanged colours meet, rarely one spot (board-anatomy.md).

**4 What to watch out for.** A claim sized to the risk (writing.md); one note per risk (board-anatomy.md, "Risks"), hedges ("probably wins", "may cancel") each with a test. Last, "What this board doesn't prove": states not captured with their proxy, themes not shown, the preview method, and "the percentages only cover these pages".

**5 What we recommend.** Options from the evidence, smallest first, costed from the usage counts. Grey board: this value alone; it and its neighbours, so hovers and dividers keep their relationship ("touches at least N more lines, and the new colours still need picking"); the whole ramp, a brand decision after which text contrast needs checking again. Box the recommended one; the ask and steps as writing.md says, for example:
1. Check which source wins (when two declare it): a console line, and what each answer means.
2. Make the change: the diff.
3. Fix the copies that won't follow: file:line for each.
4. Remove any preview-only code.
5. Look at the states no screenshot shows, and at one page in each other theme.

## What great looks like

Check with viewBoard before replying: every beat above is there; every scope page is framed or under "What we didn't check", the top one on the board; the main risk is in the answer, the recommendation box, the risks and step 1; the preview method is on the board.
