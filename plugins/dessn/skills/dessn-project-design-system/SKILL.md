---
name: dessn-project-design-system
description: A Dessn project's design system read for a job - the app's own components for a piece of UI with file, line, props and where each is used, its tokens by role, and its patterns, so a change reuses what the app has. Use before building or changing UI on Dessn, or when the person asks what components, colours or type the app uses. A page that shows the design system is dessn-design-system.
---

# A project's design system

`project.designSystem` reads Dessn's index of the project's app, saved per Library build (a read wakes nothing, about a second): the components it really uses (where each is written, file:line, its props and variants, its call sites, whether it is the design system's), its tokens (colours by role, type, spacing, radii, with values and where each is declared), how each kind of UI is done there (nav, dialog, table, form, list, toast, loading, error, empty, role, plan, locked, firstrun, wizard), and for a small app its own repeated JSX blocks and CSS classes. Read it before you build or change UI, so what you write is the app's own parts and values.

## Reuse the app's own parts, in one program

Read the part, write it into a copy of a screen, and look at the result, in one `use_dessn` call on the page:

```js
async () => {
  const { blocks } = await project.designSystem({ kind: 'blocks', q: 'stats' })   // a component library: kind: 'components', q: 'a stat card'
  const stat = blocks.items[0]                                                    // { block: '.stats > article', at: 'src/main.jsx:26', snippet }
  const [screen] = await project.surfaces({ query: 'dashboard', limit: 1 })
  const shown = await canvas.createFrame({ title: screen.name, from: screen.source })
  const copy = await canvas.createFrame({ frame: shown.id, copy: true, title: 'Dashboard: due this week' })
  const f = await canvas.frame(copy.id)
  const last = '<span className="success">↗</span> Looking good</small></strong></article>'
  const edit = await f.files.edit(stat.at.split(':')[0], { oldString: last, newString: last + '<article><span>Due this week</span><strong>3<small>Two need a review</small></strong></article>' })
  if (!edit.applied) return edit                                                  // a miss writes nothing; edit.lines says where it matched
  return { reused: stat.snippet, stages: edit.stages, shot: await canvas.screenshot({ frameId: f.id }) }
}
```

Check the change in the same program: `canvas.screenshot({ frameId })` (its picture comes back beside the answer), and `f.nue.errors()`.

## What `project.designSystem` takes and answers

Each answer is `{ project, build, <kind>: { items, next?, total } }`, its list under its kind's name (`r.components.items`, `r.tokens.items`, `r.blocks.items`); pass `next` back as `cursor` with the same `kind` and `q` (`limit`: default 20, at most 100).

- No `kind`: an overview (the most used components, the token groups, each kind's count and best examples, the audit's summary; for a small app, what it is in `says`).
- `kind: 'components'`: `job`, `at`, `props`, `usedIn`. `q` is what you need, in words or a name: ranked by job, name and props, then meaning and use; a part the app never uses comes last unless `q` names it.
- `kind: 'tokens'` (`q` filters; `section: 'colours'` the colours by role, primary first); a kind of UI (`'table'`, `'form'`, `'dialog'`…); `'audit'` (its summary and sections; `q` its matching entries, each with its job and import); `'typography'` (families, text styles, scales); `'icons'` (sets, most used icons).
- What a small app has of its own: `'blocks'` (the JSX blocks its markup repeats, each with `at`, `snippet` and where its rows come from), `'classes'` (its CSS classes and their rules), `'inline'` (components a file declares inside itself). With no tokens declared, `'tokens'` lists the values its stylesheets repeat (`repeated: true`).
- `similar`: a description or a JSX snippet → the components most like it. `near: '/settings'`: what that screen reaches first. `usage: { component: 'Button', variant: 'secondary' }`: every place the code renders it with that value (file:line, the props written there), the routes and the Library's captured screens that show it.
- `cannotSee` says what no index can know; `saved: false` where else the values are (the theme, token and global CSS files, read with `f.files.read`). A project with no index yet answers what makes one.

Where a component is used, or where the design system drifts, is shown on a page: `project.surfaces` and `canvas.createFrame` put the screens that use it on the board, each captioned with what the part does there in plain words, its name and file:line in the caption's small source line.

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

Draw the sections as plates of values on one board, laid out as a page that reads top to bottom. The dessn-audit skill's `references/board-anatomy.md` (Sizes, Plates, The grid) has the note kit and the text sizes: a board shows at fit at about 0.05 to 0.1 zoom, so headings of 96 to 280 px read there, captions and labels of 40 to 56 px read from about 0.1, and anything smaller is a smudge. Read it for the sizes only. Components are frames, placed with `canvas.createFrame` from the pages that show them.

A first design system page is for taking in the system: the colour groups the theme names, the type styles in use, the scale steps, a few components and the main icons, with a count where more exist ("and 24 more steps"). The person can ask for any section in full. One look at the whole board (`canvas.viewBoard`) catches a blank, clipped or overlapping plate; fix what it shows and the page is done.

