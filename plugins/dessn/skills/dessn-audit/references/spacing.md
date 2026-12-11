# Spacing audit: spacing, radius, density and alignment

Spacing, padding, radius and alignment against the system (findings), or a denser or roomier layout. One component's padding: consistency.md; type: type-scale.md.

## The question

Findings: "Is Acme's spacing consistent?" "Mostly. 81% of gaps are on the 4-pixel scale; the rest in settings forms, 10 and 14 apart." Proposal: "What would a more compact table look like?" Rows gained, what tightens, what stays.

Stats: share of gaps on scale; distinct gap values; for density, rows per screen before and after (the opening's value image; else the plate).

## The yardstick

The code's spacing and radius scales (tokens, Tailwind or theme config, fixed-gap layout components) and its 4- or 8-pixel base; without one, the commonest values are the norm: say so.

## Evidence

- **Gaps between stacked blocks,** counted by value:

```js
const GAPS = String.raw`({ within = 'main, [role=main], body' } = {}) => {
  const root = document.querySelector(within) || document.body, counts = new Map()
  const shown = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.position !== 'absolute' && s.position !== 'fixed' }
  for (const parent of [root, ...root.querySelectorAll('*')]) {
    const kids = [...parent.children].filter(shown)
    for (let i = 1; i < kids.length; i++) {
      const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect()
      if (b.top < a.bottom - 1 || Math.abs(a.left - b.left) > 2) continue
      const gap = Math.round(b.top - a.bottom), row = counts.get(gap) || { gap, count: 0, example: null }
      row.count++; if (!row.example) row.example = (kids[i].innerText || '').trim().slice(0, 40); counts.set(gap, row)
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)
}`
```

- **Padding and radius.** `CENSUS` (measuring.md) on containers and cards, `props: ['padding-top', 'padding-left', 'border-radius', 'gap']`. Off-scale repeats in one place are one component.
- **Alignment.** Distinct left edges per column (headings, text, forms, tables); over two or three is out of line:

```js
const LEFTS = String.raw`({ within = 'main, [role=main], body' } = {}) => {
  const root = document.querySelector(within) || document.body, xs = new Map()
  for (const el of root.querySelectorAll('h1, h2, h3, h4, p, label, table, form, ul, ol')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue
    const x = Math.round(r.left); xs.set(x, (xs.get(x) || 0) + 1)
  }
  return [...xs].sort((a, b) => b[1] - a[1]).map(([x, count]) => ({ x, count }))
}`
```

- **Density.** Control and row heights (`CENSUS` with `height`); rows or cards in the first screenful.

## A proposal

As palette-change.md's "Making the proposed side", with the spacing tokens or the component's padding changed in the clone. Rank pages by rows gained or lost, or by the first screenful's content height.

## The plate

A bar per scale value, labelled with value and uses, off-scale ones in grey beside; a chip per radius. Values, never a rebuilt layout.

## The beats

- **1 Today.** The scale, and the census in a line (share on scale, values in use).
- **2 What we found, or the change.** Findings: off-scale values by cause, with count and file:line. Proposal: what each container or row becomes.
- **3 How it looks.** Frames ranked by off-scale share, or pairs by the change; a gap's pointer marks both elements bounding it.
- **4 What to watch out for.** Wrapping or truncation when tightened, touch targets under 24 px, intentional spacing (a hero, marketing pages).
- **5 What we recommend.** The few components behind most strays, then one-offs; for a proposal, the change and where it shouldn't apply.

## Caveats

- **1 px off is often a border;** check before calling a stray.
- **Margins collapse:** measure the rendered gap, as `GAPS` does.
- **Compare densities at one frame size and data:** taller frames fit more rows.

## Done when

Every page in scope measured; off-scale groups counted and sourced.
