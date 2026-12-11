# Type audit: sizes, weights, fonts and a type scale

Whether sizes, weights, fonts and line heights are consistent (findings), or how a new scale or font looks across pages (proposal). One component's label: consistency.md; contrast: accessibility.md.

## The question

Findings: "Is Acme's type consistent?" "Mostly. 88% of measured text uses the scale's seven sizes; 12% is in five it doesn't define, mostly settings tables."

Proposal: "Would a tighter type scale make Acme easier to scan?" Yes or no, what changes, where you'd notice, what doesn't.

Stats: share of text characters on the scale; distinct sizes found, against the scale's steps; body characters per line, against a comfortable 45–75.

Opening value image: the type framed (real page or specimen) with its plate; for a proposal, today and proposed side by side.

## The yardstick

The code's scale (font-size, line-height and weight tokens, Tailwind or theme config, families and loaded weights), read first; list each role: display, page title, section head, body, label, caption. Without a scale, the most common sizes are the norm; say so.

## Evidence

- **Text census.** `TEXT` (measuring.md) on every page with `{ by: 'type', limit: 200 }`: every size, rare ones too, with weight, family, line height and characters. Merge pages in the program; mark each size on or off the scale. Off-scale text repeated in a few places is one component: find it in code. First screenful only unless `viewportOnly: false`; say which in the footnote.
- **Fonts actually rendered.** The CSS's family may not be the loaded one; a font file the sandbox lacks shows a fallback. Check before judging letterforms:

```js
const FONTS = String.raw`() => ({ loaded: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight + ' ' + f.style),
  asked: [...new Set([...document.querySelectorAll('h1, h2, h3, p, button, label, td, li, a')].map(el => getComputedStyle(el).fontFamily))] })`
```

- **Line length.** Characters per line for body text; 45–75 reads comfortably:

```js
const LINES = String.raw`() => [...document.querySelectorAll('p, li, dd, td')].map(el => {
  const s = getComputedStyle(el), r = el.getBoundingClientRect(), lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2
  const lines = Math.max(1, Math.round(r.height / lh)), text = el.textContent.trim()
  return { perLine: Math.round(text.length / lines), lines, size: s.fontSize, text: text.slice(0, 40) }
}).filter(row => row.lines > 1 && row.text)`
```

- **Hierarchy per page.** Title, section heads and body step down clearly; heads one step apart read as one level.
- **Weights.** A weight the font lacks renders as its nearest (a 500 can look like a 400 or 600): check the loaded faces before calling two weights different.
- **Fonts and line heights.** In the census rows: count families in use and line heights per size; one size at two line heights is a finding.

## A proposal

Build, measure (`sweep`, both builds), then place, as palette-change.md's "Making the proposed side" does, editing the scale tokens or font in a clone of today's build (of the specimen's frame, if any). Load a new font as the app does; if it can't load in the sandbox, say so and don't judge its letterforms. Rank by how much text changes size (census before and after), or by where the most-read text is.

## The specimen and its plate

The evidence is a frame; the plate is the values note beside it, as small-print text: each role's family, size, line height, weight and class or token name, off-scale sizes in grey. Never a sample line in a note: notes refuse `@font-face` and the font isn't on the board under its name, so it shows the wrong typeface.

Frame the type as:
- **A real page** using the roles, a pointer on each its caption names: the strongest evidence.
- **A specimen page,** when no page shows the whole scale: a route with one line of real copy per role in the product's own type classes, tokens or text components, frame and caption named as one ("Type specimen, built for this board").

A specimen counts only in the real fonts, leaving today's build alone:
- **Build it in a clone.** cloneFrame one frame of today's build, add the route the way the app adds routes (dessn-mocks), frame it from the clone.
- **Mount it inside the app's normal layout and providers:** a root or group layout often loads the fonts, else a fallback renders.
- **Check the fonts before framing it** (`FONTS`). If the family didn't load, say so instead: a fallback labelled as the product's type misleads more than no specimen.

For a proposal, add the specimen route first and clone the proposed build from its frame (or add the route to both), so the two differ only in type, side by side.

## The beats

- **1 Today.** The scale's frame with its values plate, and the census: share on scale, sizes in use.
- **2 What we found, or the change.** Findings: off-scale sizes by cause (a component, one-off styles, a second library), each with count and file:line. Proposal: new scale beside old, what each role becomes, what stays.
- **3 How it looks.** Frames ranked by off-scale share, or pairs by share of text changed; point at the text each caption names.
- **4 What to watch out for.** Fonts not loaded, weights that don't exist, lines past 75, truncation where larger text meets fixed widths.
- **5 What we recommend.** Smallest first: map strays onto the scale, add a missing step, adopt the new scale; each with its count.

## Caveats

- **Say when a frame shows a stand-in font,** never compare one silently.
- **Check each claim against every frame** ("Serif titles on every page" once sat over a sans title).
- **Sizes in rem follow the root size.** Compare computed pixels; name the root if it isn't 16.

## Done when

Scale framed with its plate; claims measured in characters of real text; rendered fonts named; off-scale groups counted and sourced.
