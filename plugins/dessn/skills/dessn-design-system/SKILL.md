---
name: dessn-design-system
description: The product's own design system as a reference page - colours as the theme groups them, type, spacing and radius, key components, icons, with real values. For "show", "document" or "lay out our design system" with no change proposed; a change or a review is dessn-audit.
---

# A design system page

A design system page is a reference: someone opening the project sees the values its code really uses, named the way the code names them, and takes in the whole system at a glance. It is not a review (no verdict, ranking or recommendation) and not a rebuilt UI kit. From afar it reads as five sections; up close each swatch, style and step carries its token or style name and its value.

- **Colour.** The theme's own groups (brand, text, background, status and so on, in the order the theme declares them), each token as a swatch with its name and value. A theme with modes shows light and dark side by side.
- **Type.** The font families with the weights the product loads, then the text styles or type scale its theme names, each set in its real font at its real size, with name, size, weight and line height.
- **Spacing and radius.** The scale's steps drawn at their real lengths (bars for spacing, rounded boxes for radius) with their token names.
- **Components.** The handful the product's pages lean on (button, input, card, navigation, dialog) as real frames of the app, so what the board page shows is what the product renders. The pages are already frames' worth of the real app (`project.surfaces`): a frame of each page that shows the components, with the component names in its caption, is real and ready at once. An isolated component or state takes a new route in the app, its rebuild and its own checks, which is the slowest way to show it.
- **Icons.** The icon set or sets in use and a handful of the most used icons, drawn.

## The values are already indexed

The Library's design graph holds all of this (it is what the Design system window shows), so the page needs no reading of theme files, token modules or global CSS. Ask it through a frame of the app (create one first when the page has none) and read the asks together in one program:

```js
const f = await canvas.frame(frameId)
const ask = query => f.nue.designGraph(query)
const [tokens, textStyles, typography, scales, iconSets] = await Promise.all([
  ask({ op: 'tokens', view: 'groups' }),
  ask({ op: 'typography', view: 'groups' }),
  ask({ op: 'typography', facet: 'all', usage: true, licenses: true, limit: 200 }),
  ask({ op: 'scales' }),
  ask({ op: 'assets', view: 'icon-sets', sort: 'usage', limit: 100 }),
])
```

These are the window's own asks, in this exact form: the Library saves their answers for the build the frame shows, so they come back at once with no engine to wake (a different filter or parameter is another ask, and so is any ask of a build not saved yet or of a Library on an older engine: it goes to the engine and may answer `pending` while it builds its graph). What each holds:

- `tokens`: `groups[]`, one per category (`color`, `spacing`, `radius`, `font`, `shadow`...), each with `scales[]` (`name`, `steps[]` with `name`, `label`, `value`, `resolved`, per-mode `modes[]`, `usage`). Libraries on a recent engine also send `view.tree`: the theme's own structure (themes, groups and leaves in declaration order, a leaf pointing at its step), which is how the theme groups its colours.
- `textStyles`: `groups[]` of `entries[]` (`name`, `kind`, `properties` such as `font-size`, `font-weight`, `line-height`, `usage`), and the `families` and `scale` of the same answer.
- `typography`: `families[]` (`name`, `faces[]` with weights, `stacks`, `license`, `usage`) and the type `scales[]`.
- `scales`: the spacing, radius and type-size steps with their values.
- `iconSets`: `items[]` (`name`, `package`, `members[]` with `name` and `uses`).

An answer can be hundreds of kilobytes (every token of a large theme). Reduce it inside the program to the rows the board draws, and return that. `components` (`{ op: 'components', limit: 200 }`) lists the app's components with their files; find their pages with `project.surfaces`. When a call answers `ok: false` (`pending` while the graph builds, `unsupported` on an older engine), the same values are in the theme, token and global CSS files.

## The board

Draw the sections as plates of values on one board, laid out as a page that reads top to bottom. `skill://system/dessn-audit`'s `references/board-anatomy.md` (Sizes, Plates, The grid) has the note kit and the text sizes: a board shows at fit at about 0.05 to 0.1 zoom, so headings of 96 to 280 px read there, captions and labels of 40 to 56 px read from about 0.1, and anything smaller is a smudge. Read it for the sizes only. Components are frames, placed with `canvas.createFrame` from the pages that show them.

A first design system page is for taking in the system: the colour groups the theme names, the type styles in use, the scale steps, a few components and the main icons, with a count where more exist ("and 24 more steps"). The person can ask for any section in full. One look at the whole board (`canvas.viewBoard`) catches a blank, clipped or overlapping plate; fix what it shows and the page is done.
