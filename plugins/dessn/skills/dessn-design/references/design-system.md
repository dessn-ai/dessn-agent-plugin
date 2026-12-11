# A project's design system

`project.designSystem` reads Dessn's index of the app, saved per Library build (a read wakes nothing, ~1 s): read it before building or changing UI.

## Reuse the app's own parts, in one program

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

## What `project.designSystem` takes and answers

Answers: `{ project, build, <kind>: { items, next?, total } }`; pass `next` back as `cursor` with the same `kind` and `q` (`limit`: default 20, max 100).

- No `kind`: an overview (top components, token groups, each kind's count and best examples, the audit's summary; a small app's `says`).
- `kind: 'components'`: `job`, `at` (file:line), `props` (and variants), `usedIn` (call sites), whether the design system's; `q` (words or a name) ranks by job, name, props, then meaning and use, unused parts last unless named.
- `kind: 'tokens'` (colours by role, type, spacing, radii, with values and where declared; `q` filters; `section: 'colours'` by role, primary first); a kind of UI, as the app does it (nav, dialog, `'table'`, form, list, toast, loading, error, empty, role, plan, locked, firstrun, wizard); `'audit'` (summary, sections; `q`: matching entries with job and import); `'typography'` (families, text styles, scales); `'icons'` (sets, top icons).
- A small app's own: `'blocks'` (repeated JSX blocks with `at`, `snippet`, where rows come from), `'classes'` (CSS classes and rules), `'inline'` (components declared inside a file). With no tokens declared, `'tokens'` lists repeated stylesheet values (`repeated: true`).
- `similar`: a description or JSX → closest components. `near: '/settings'`: what that screen reaches first. `usage: { component: 'Button', variant: 'secondary' }`: where it renders so (file:line, props), and routes and Library screens showing it.
- `cannotSee`: what no index knows; `saved: false`: where else values are (theme, token, global CSS files). No index yet: says what makes one.

Where a component is used or drifts: a page of the screens using it, each caption saying what it does there, with name and file:line as source line.

The rest is skill **dessn-design-system**: read it whole before you make the page.

