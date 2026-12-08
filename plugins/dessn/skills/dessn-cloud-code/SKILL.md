---
name: dessn-cloud-code
description: Work with the app's code in Dessn's cloud when there is no local checkout. Find a surface from the person's words, find the code behind it, explain how it's built, change it on a copy, look at the result, put it on a board beside the original, and undo, all through the Dessn MCP. Use when the user has no code locally (a PM or designer with Claude Desktop, claude.ai or Claude Code in an empty folder) and wants to understand, change or explore a surface of their Dessn project, such as "where does this text come from", "change the copy on the pricing page", "how is the empty state built", "make this friendlier and show me".
---

# The app's code in Dessn's cloud

Every Dessn project holds its app's whole repository: the Library and every frame are a checkout of it on a cloud sandbox. You search it, read it and change copies of it with no clone, and the person sees each change as a live frame. The whole job is **one `use_dessn` program**: a JavaScript function that runs on a Dessn page and calls `canvas.*` (the board), `project.*` (the app's screens and design system) and a frame's code (`const f = await canvas.frame(id)`, then `f.files.*`).

## Before the program: a page

`use_dessn` runs on a page (`page`: its link, or a frame's link). A link the person pasted is that page. With none, `dessn_projects_search({ query: '<project name>' })` answers the project with its link and its pages' links. A program on the project's link runs on its first page, and `canvas.createPage({ title: '<the change>' })` in it makes a page their team sees.

## The loop, in one program

"Make the new-project dialog friendlier and show me": find the screen from their words, put it and a copy on the page, find its words in the code, edit the copy, check the build, look, and caption what changed and where.

```js
async () => {
  const [screen] = await project.surfaces({ query: 'New project' })            // the person's words → a saved screen
  const original = await canvas.createFrame({ title: 'New project', from: screen.source, route: screen.route })
  const copy = await canvas.createFrame({ frame: original.id, copy: true, title: 'New project · warmer' })    // a copy lines up beside its source
  const f = await canvas.frame(copy.id)                                          // write the copy, never the original
  const [hit] = await f.files.grep('Give your next project a name.', { glob: 'src/**' })
  const around = await f.files.read({ path: hit.file, from: hit.line - 2, to: hit.line + 2 })
  const edit = await f.files.edit(hit.file, { oldString: 'Give your next project a name.', newString: 'What should we call it?' })
  const errors = await f.nue.errors().catch(e => e.message)                     // build and type errors, where the VM runs as app
  // no wait and no screenshot: the answer brings the edit's build, type check and picture (one still being taken: the next answer)
  await canvas.captionFrame({ frameId: copy.id, caption: 'The dialog asks "What should we call it?" where it gave an order.' })   // what a person sees; the file goes in the answer
  return { at: `${hit.file}:${hit.line}`, around: around.content, edit, errors }
}
```

Then give the person the page link and say what you found in their terms: which component, what decides when it shows, where its words and data come from, with the file and line so they can check.

- **Find the screen.** `project.surfaces({ query })` matches a Library screen's name, its route and the words its picture shows ("the Completed view", "the empty state"); each has a `route` and a `source` for `canvas.createFrame({ from })`.
- **Find the code.** `f.files.grep` the exact words on screen: each match has `file`, `line` and the lines `around` it. Nothing? Try a shorter piece: text may be split over elements, come from mock data (`dessn.mocks/`), or be uppercased by CSS. Then grep the component's name for where it is used; `glob` and `path` narrow it. `f.files.read({ path, from, to })` reads lines, `f.files.read([paths])` several files.
- **Copy, always.** Writing a frame changes it for everyone who sees the page, so change a copy (`createFrame({ frame, copy: true })`, its own sandbox). A change that shows only in a state (an empty list, a search with no results, another tab): give the original that state's route (`route: '/?view=completed&search=zzz'`), and the copy keeps it. If no route reaches the state, say so; change the app's sample data only when the person asks.
- **Edit.** `f.files.edit(path, { oldString, newString })`, `oldString` copied from what you read: all or nothing, and a miss answers the file's nearest lines (`near`).
- **Check and look.** `f.nue.errors()` and `f.nue.typeDiagnostics(files)` open where the frame's VM runs the project's code as the non-root `app` user (projects reach it in waves; elsewhere they refuse, saying when, so catch it as above). The picture is the check everywhere: a program that wrote a frame answers with its build and picture by itself (one still being taken comes on the next answer); `canvas.screenshot({ frameId })` takes one in the program.
- **A program past ~40 s** answers `status: 'working'`: call `use_dessn` again with the same `page` and `key` and no `code`. `codemode.describe()` lists every method; `dessn_guide` topic `files` has the rest.

## Undo

Edit it back in another program, or put back an earlier version: `dessn_files_write({ at: <the copy's link>, key, restore: <seq> | 'undo' })` (a tool of its own: history restores are not in programs; `dessn_guide` topic `files` says where each `seq` is listed).

## When the sign-in can't write a frame's code

If a program's `f.files` works, this section isn't yours: write the copy's code yourself, as above. A session whose connection can't write a frame's code still runs programs on the board (screens, copies, captions, `canvas.frameCode` for what a frame changed) but has no `f.files`. For it, reading code is `dessn_files_read({ at, path })`, a tool of its own (`dessn_guide` topic `files` has search too), and the change itself is one of:

- Dessn's design agent makes it: `dessn_design_send` with the copy's page, the file and line you found, and the exact change (3 to 10 minutes; their ask is the go-ahead), followed by `canvas.designStatus` in a program; or
- the person signs in from a client whose connection can (https://mcp.dessn.ai/install has each one's line).

## Good to know

- The first read of a frame whose sandbox is asleep wakes it (10 to 30 s); the next calls are quick.
- `.dessn/` files and `dessn.mocks/` are Dessn's own preview setup: read them to understand the frame, change the app's own files.
- When someone takes the copy's change into a clone, it goes as git: `(await f.files.diff()).patch` against `base.commit` (skill **dessn-sync**).
- Writes take a `key` of your own (the program's `key` too): the same key never writes twice, so a retry is safe.
