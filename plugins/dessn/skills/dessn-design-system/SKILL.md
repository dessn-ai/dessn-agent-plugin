---
name: dessn-design-system
description: The product's own design system as a reference page of colours as the theme groups them, type, spacing and radius, key components, icons, with real values. For "show", "document" or "lay out our design system" with no change proposed; a change or a review is dessn-audit.
---

# A design system page

A design system page is a reference: someone opening the project sees the values its code really uses, named the way the code names them, and takes in the whole system at a glance. It is not a review (no verdict, ranking or recommendation) and not a rebuilt UI kit. From afar it reads as five sections; up close each swatch, style and step carries its token or style name and its value.

- **Colour.** The theme's own groups (brand, text, background, status and so on, in the order the theme declares them), each token as a swatch with its name and value. A theme with modes shows light and dark side by side.
- **Type.** The font families with the weights the product loads, then the text styles or type scale its theme names, each set in its real font at its real size, with name, size, weight and line height.
- **Spacing and radius.** The scale's steps drawn at their real lengths (bars for spacing, rounded boxes for radius) with their token names.
- **Components.** The handful the product's pages lean on (button, input, card, navigation, dialog) as real frames of the app, so what the board page shows is what the product renders. The pages are already frames' worth of the real app (`project.surfaces`): a frame of each page that shows the components, with the component names in its caption, is real and ready at once. An isolated component or state takes a new route in the app, its rebuild and its own checks, which is the slowest way to show it.
- **Icons.** The icon set or sets in use and a handful of the most used icons, drawn.

## The page is one program

Dessn's index of the app holds all of this, saved per Library build (it is what the Design system window shows), so the page needs no reading of theme files, token modules or global CSS. One `use_dessn` program on the page reads it with `project.designSystem` (a read wakes nothing), draws each section, puts the pages that show the components on the board as frames and looks at the board once:

```js
async () => {
  const ds = q => project.designSystem(q)
  const [{ tokens }, type, icons, screens] = await Promise.all([
    ds({ kind: 'tokens', limit: 200 }), ds({ kind: 'typography' }), ds({ kind: 'icons' }), project.surfaces({ limit: 3 }),
  ])
  const of = cat => tokens.items.filter(t => t.category === cat)
  const cell = (look, label) => `<div style="display:flex;flex-direction:column;gap:16px;width:240px"><div style="${look}"></div><p style="font-size:44px">${label}</p></div>`
  const row = cells => `<div style="display:flex;flex-wrap:wrap;gap:48px;padding:48px;background:#fff">${cells.join('')}</div>`
  let below = (await canvas.createTitle({ text: 'Design system', lede: `${tokens.total} values the code uses` })).id
  const { pageId } = await canvas.getNode({ id: below })   // createSketch takes its page by id
  const section = async (num, text, html, h) => {
    const head = await canvas.createTitle({ level: 'section', num, text, position: { below, gap: 240, align: 'left' } })
    below = (await canvas.createSketch({ pageId, name: text, w: 2600, h, html, position: { below: head.id, gap: 80, align: 'left' } })).sketchId
  }
  await section(1, 'Colour', row(of('color').map(t => cell(`height:160px;border-radius:24px;background:${t.value};border:2px solid #0002`, `${t.name}`))), 700)
  await section(2, 'Type', row(type.families.map(f => `<p style="font-family:'${f.name}';font-size:96px">${f.name} · ${f.weights.join(', ')}</p>`)), 300)
  await section(3, 'Spacing and radius', row([...of('spacing').slice(0, 8), ...of('radius')].map(t => cell(`height:96px;width:${t.category === 'radius' ? '96px' : `calc(${t.value} * 6)`};background:#0003;border-radius:${t.category === 'radius' ? t.value : '0'}`, t.name))), 700)
  await section(4, 'Icons', row([`<p style="font-size:56px">${icons.sets.map(s => s.name).join(', ') || 'No icon set: the app draws its own glyphs'}</p>`]), 250)
  const frames = []
  for (const s of screens) {
    const frame = await canvas.createFrame({ title: s.name, from: s.source })
    await canvas.captionFrame({ frameId: frame.id, caption: 'The cards, stats and buttons as the app renders them' })
    frames.push(frame.id)
  }
  await canvas.createSection({ title: 'In the app', children: frames, layout: 'row' })
  return { issues: (await canvas.viewBoard({})).issues }
}
```

What each read answers, under its kind's name:

- `tokens.items`: each value the code uses, `{ category, name, value, uses, at }` (`at` is where it is declared; `category` is `color`, `spacing`, `radius`, `font-size`…), with `tokens.groups` and `tokens.total`. `section: 'colours'` gives the colours by role, brand first, where the project has a design-system record. An app that declares no tokens answers the values its stylesheets repeat (`repeated: true`).
- `kind: 'typography'`: `families` (`name`, `weights`), `textStyles` and `scales` (type, weight, line height, spacing, radius). `kind: 'icons'`: `sets` and their most used icons.
- `kind: 'components', q: 'button'` finds a component by its job (`at`, `props`, `usedIn`); `project.surfaces({ query })` the pages that show it.
- An answer with `saved: false` says where else the values are: the app's theme, token and global CSS files, which `f.files.read` reads on a frame of the app (`const f = await canvas.frame(id)`).

Reduce each answer inside the program to what the board draws, and return little: the picture of the board comes back beside the answer.

## The board

Draw the sections as plates of values on one board, laid out as a page that reads top to bottom. `skill://dessn-audit/references/board-anatomy.md` (Sizes, Plates, The grid) and dessn_guide 'board-craft' have the note kit and the text sizes: a board shows at fit at about 0.05 to 0.1 zoom, so headings of 96 to 280 px read there, captions and labels of 40 to 56 px read from about 0.1, and anything smaller is a smudge. Read it for the sizes only. Components are frames, placed with `canvas.createFrame` from the pages that show them (`from: item.source`), each with the component names in its caption (`canvas.captionFrame`). A section's name is `canvas.createTitle({ level: 'section', num, text })`, and a plate of swatches, steps or type styles is a sketch (`canvas.createSketch({ pageId, name, w, h, html })`): a note an agent makes is refused on a board, since notes are what people write.

A first design system page is for taking in the system: the colour groups the theme names, the type styles in use, the scale steps, a few components and the main icons, with a count where more exist ("and 24 more steps"). The person can ask for any section in full. One look at the whole board (`canvas.viewBoard`) catches a blank, clipped or overlapping plate; fix what it shows and the page is done.
