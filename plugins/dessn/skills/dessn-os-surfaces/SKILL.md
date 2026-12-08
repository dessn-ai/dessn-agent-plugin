---
name: dessn-os-surfaces
description: macOS surfaces of an Electron app, drawn from its real main-process code - menu bar, tray menu or custom tray panel, notifications, dialogs, dock and window chrome - in named app states (scenarios). Use for any tray, menu bar, notification, dialog or window-chrome request, and to place these frames in an Electron app's Library; only where the sandbox answers /__dessn-os/frames.json (the skill checks first).
---

# macOS surfaces of an Electron app

An Electron app has two halves. The renderer (its web UI) shows in ordinary frames. The main process builds the macOS surfaces: `new Tray`, `Menu.buildFromTemplate`, `tray.setContextMenu`, `new Notification`, `dialog.showMessageBox`, `app.dock`, `new BrowserWindow({ titleBarStyle, frame, vibrancy, ... })`. Dessn runs the app's REAL main-process code in the sandbox under a recording `electron` module, replays a **scenario** (a list of steps that moves the app into one state), and draws what it built as a pixel-faithful macOS replica. Edits to main-process code or to a scenario re-capture in about 50 ms and the frames update live, like any other edit.

Nothing here is a mock-up you draw by hand: the menu items, titles, notification text and window options come from the app's code. To change what a surface shows, change that code, or change the scenario that puts the app into the state.

## First: does this sandbox draw them?

Only some engines draw OS surfaces, and only for an Electron app. Before anything else in this skill, ask the sandbox, from a page of the app (a frame's `f.preview.open({})`, or `sandbox.preview.open({ route: '/' })`):

```js
const page = await sandbox.preview.open({ route: '/' })
const probe = "fetch('/__dessn-os/frames.json', { cache: 'no-store' }).then(r => r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null).catch(() => null)"
let plan = (await page.evaluate({ expression: probe })).value
for (let i = 0; plan?.status?.state === 'starting' && i < 20; i++) { await new Promise(r => setTimeout(r, 3000)); plan = (await page.evaluate({ expression: probe })).value }
return Array.isArray(plan?.frames) ? { os: plan.status, frames: plan.frames.length } : { os: false }
```

- `{ os: false }` (a 404, the app's own page, no JSON): this sandbox draws no OS surfaces. Stop reading this skill and say nothing about them to the person: no OS frames, no macOS surfaces, no scenarios, no `/__dessn-os`, no Appearance menu, nothing under `dessn/os/`. Handle the request as ordinary work on the app (a main-process change is still a code change; its renderer pages are still frames).
- `os.state: 'ready'`: everything below applies. `'failed'`: the engine runs the main process and it would not boot; read `os.message` and "When the app won't boot" in `references/scenarios.md` before placing or promising any OS frame.

## OS frames

An OS frame is an ordinary frame whose route is the OS document:

```
/__dessn-os?scenario=<id>&view=<view>&macos=26&dark=0
```

| Param | Values | Default |
|---|---|---|
| `scenario` | a scenario id: a file `dessn/os/scenarios/<id>.json` under the app root, or `boot` (the app just launched, no steps; always exists) | `boot` |
| `view` | which surface of that state the frame shows (table below) | `desktop` |
| `macos` | `26` (Tahoe) or `27` | `26` |
| `dark` | `0` light, `1` dark | `0` |

| `view` | Shows |
|---|---|
| `menubar` | the menu bar across the top of the screen, with the tray icon and its title |
| `menubar:tray` (`menubar:tray:1` for a second tray) | the menu bar with the tray's menu open under its icon |
| `menubar:panel` (`menubar:panel:<windowId>`) | the menu bar with the app's own frameless panel window open under its tray icon (a custom "menu-bar panel") |
| `menubar:app:<i>` | the menu bar with the app menu at index `i` open (`1` is the first after the app-name menu) |
| `menu:tray`, `menu:dock`, `menu:app`, `menu:window:<id>`, `menu:popup:<n>` | one menu on its own |
| `notification` (`notification:<id>`) | the newest notification shown (or that one), as a banner |
| `dialog` (`dialog:<id>`) | the newest message box, as an alert, or as a sheet on its parent window |
| `window` (`window:<id>`) | an app window: its chrome (traffic lights at the app's `trafficLightPosition`, titlebar style, material) around its renderer route |
| `dock`, `dock:menu` | the dock with the app's tile and badge, optionally with its dock menu |
| `desktop` | everything at once: wallpaper, menu bar, windows, notifications, dock |

The params are part of the frame's identity: two frames of one scenario and view in light and dark are two frames with two pictures. A frame changes appearance with `f.setRoute(route)` (same route, other `macos`/`dark`), or a person picks it from Appearance in the frame's right-click menu.

## Read what the app built

The OS document serves the captured snapshot as JSON. Read it from the frame's page, never by guessing from source:

```js
const f = await canvas.frame('<frameId>')
const page = await f.preview.open({})
const read = (path) => page.evaluate({ expression: `fetch(${JSON.stringify(path)}, { cache: 'no-store' }).then(r => r.json())` })
const [scenarios, snap] = await Promise.all([read('/__dessn-os/scenarios.json'), read('/__dessn-os/snapshot.json?scenario=in-meeting')])
const s = snap.value
return {
  scenarios: scenarios.value,
  trays: s.trays.map(t => ({ title: t.title, source: t.source, menu: t.contextMenu?.items.map(i => [i.path, i.type, i.label, i.sublabel, i.enabled, i.source?.file + ':' + i.source?.line]) })),
  windows: s.windows.map(w => ({ id: w.windowId, title: w.title, route: w.route, visible: w.visible, chrome: w.chrome, bounds: w.bounds, source: w.source })),
  notifications: s.notifications.map(n => ({ id: n.notificationId, title: n.title, body: n.body, state: n.state, source: n.source })),
  dialogs: s.dialogs.map(d => ({ id: d.dialogId, kind: d.kind, message: d.options.message, buttons: d.options.buttons, source: d.source })),
  diagnostics: { errors: s.diagnostics.errors, stubbed: s.diagnostics.stubbedModules.slice(0, 20), unknown: s.diagnostics.unknownMembers.slice(0, 20) },
}
```

Every surface and every menu item carries `source: { file, line, call }`: the file (app-root relative) and line of the call that built it, and for a menu item the line of its template entry. That is where an edit goes. A label built at runtime (`` `Downloading v${v} (${pct}%)` ``) has its template's line; follow the value back from there.

`diagnostics.errors` says when the main process failed to boot or a step threw; `stubbedModules` lists native addons and services the capture replaced. An empty tray list with errors is a capture problem to read, not "the app has no tray". The snapshot's `menuItem.path` (`"4/1"`) is the address a `menu` step takes.

## Change a surface

- **A label, an item, an order, a submenu, an accelerator, a checkbox:** edit the menu template at its `source` line. Keep the app's own structure (its builder functions, its i18n calls). The frame re-captures by itself; look at it with `page.screenshot({})`.
- **The tray title** (the text beside the icon): the `tray.setTitle(...)` call or the formatter that feeds it.
- **A notification's text or actions:** its `new Notification({...})` options. Many apps draw their own notification as a frameless window instead: then it is a window (`windows[]` with `chrome.frame: false`) and its content is a renderer route; design that route.
- **A dialog:** its `dialog.showMessageBox({ message, detail, buttons, defaultId, cancelId })` options.
- **Window chrome:** the `new BrowserWindow({...})` options: `titleBarStyle`, `trafficLightPosition`, `vibrancy`, `backgroundColor`, `frame`, `transparent`, size. The window's CONTENT is its renderer route: design it in its own frame as usual.
- **A whole new design of a tray menu** that a native menu cannot express (rows with buttons, two columns, a live meeting card, a scrolling agenda): build a custom panel. Read `references/tray-panel.md` (`skills.read({ package: 'skill://system/dessn-os-surfaces', resource: 'references/tray-panel.md' })`).

Edits to main-process code are product edits, in the files the app already has: no Dessn-only copies of menus, no `if (dessn)` branches. A frame's handoff then shows the real change.

## Show a new state: scenarios

A state the app reaches at runtime (a meeting starting, recording, an update downloading, signed out) is a scenario: `dessn/os/scenarios/<id>.json` under the app root. It replays steps against the app's own code: it clicks the app's tray, calls its IPC handlers, fires its events and advances a virtual clock. The app then builds that state's surfaces with its own logic. Read `references/scenarios.md` before writing one (`skills.read({ package: 'skill://system/dessn-os-surfaces', resource: 'references/scenarios.md' })`). In short:

```json
{
  "id": "in-meeting",
  "title": "In a meeting",
  "clock": "2026-10-14T09:54:00Z",
  "stubs": { "./native/mic.node": "dessn/os/stubs/mic-active.ts" },
  "steps": [
    { "op": "advance", "ms": 2000 },
    { "op": "notification", "event": "action", "arg": 0 },
    { "op": "advance", "ms": 65000 }
  ]
}
```

- Drive the state through the app's own entry points, in this order of preference: its IPC channels (`invoke` / `send`, the same ones the renderer uses: `snapshot.ipc` lists them), its menus (`menu`), app and power events, the clock (`advance`), and only then a stub for a native addon or a service (`stubs`). Never a step that pokes a variable the app does not expose.
- A scenario is data: changing which meeting is next, its title or its time is a change to the scenario's stubs or clock, not to the app.
- Save the file, then open a frame of it. A scenario whose steps throw shows the error in `diagnostics.errors` with the step's index.
- The scenario's title is what designers see on the canvas ("In a meeting"): plain words for the state, never the mechanism.
- The renderer content inside an OS frame (a panel's or a window's route) gets the scenario in its URL as `dessn_scenario=<id>`. Mocks that must match the main-process state (the panel shows "Now transcribing…" while the tray says recording) read it (skill://system/dessn-mocks: state from the URL).

## Place frames

For a design request, put OS frames on the destination page like any frame: `canvas.createFrame({ pageId, title, from: surface.source, route })` from the Library's OS surface of the same scenario (search `project.surfaces({ query: 'menu bar' })`), or `canvas.cloneFrame` from an OS frame already on the board. Then point it at a scenario or view with `f.setRoute(...)`. Name frames for what a designer sees: "Menu bar — In a meeting", "Tray panel — Transcribing", "Quit while recording".

Exploring a redesign: make each option its own frame on one sandbox only when the options are scenarios of ONE design. Two different designs of the tray are two code changes, so they are two frames from two copies (`cloneFrame`), each with its own edit.

### Library setup (the Library agent)

For an Electron app whose sandbox answers the check above, the Library also gets its OS frames, in groups of their own after the product's pages. The engine plans a frame for each view (the tray menu or panel, a shown notification, a dialog, each visible window) of each scenario, named and sized for the surface, grouped per state ("macOS" for the app just launched, "macOS · In a meeting" for a scenario):

```js
const pageId = '<the Surfaces page id>'
const sandboxId = '<the working sandbox id>'
const page = await sandbox.preview.open({ route: '/' })
const probe = "fetch('/__dessn-os/frames.json', { cache: 'no-store' }).then(r => r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null).catch(() => null)"
let plan = (await page.evaluate({ expression: probe })).value
for (let i = 0; plan?.status?.state === 'starting' && i < 20; i++) { await new Promise(r => setTimeout(r, 3000)); plan = (await page.evaluate({ expression: probe })).value }
if (!Array.isArray(plan?.frames)) return { os: false }   // no OS surfaces here: place none, say nothing
if (plan.status.state !== 'ready') return { os: plan.status }
// A view two states share ("Notification — Meeting detected") is named for its state too.
const count = new Map(plan.frames.map(view => [view.name, plan.frames.filter(other => other.name === view.name).length]))
const placed = []
// System-made states no click reaches are worth a frame each when they look different: keep the frames that are a distinct design.
const chosen = plan.frames
for (const view of chosen) {
  const name = count.get(view.name) > 1 && view.group.includes(' · ') ? `${view.name} · ${view.group.split(' · ').pop()}` : view.name
  const surface = await canvas.createSurface({ pageId, sandboxId, name, route: view.route, group: view.group, size: { width: view.width, height: view.height } })
  placed.push({ id: surface.id, name, route: view.route })
}
return placed
```

- The plan lists every view of every scenario, so a view that looks the same in several (the same notification with another line of text, a window unchanged between two scenarios) is one surface: narrow `chosen` to the distinct designs before placing. Play cannot reach these states, which is why they are worth frames at all.
- Write the scenarios first: `boot` alone shows only the launched app. A Library needs the states a designer would design for, the ones the app's tray, menus and notifications change with: usually 3 to 6 (signed out, idle with something upcoming, the app's main activity in progress, an update ready). Read the tray and menu builders to find what their content depends on, then write one scenario per distinct state (`references/scenarios.md`).
- The plan follows the scenarios on disk: re-run it after writing them. A view that looks the same as in `boot` is left out, so a re-run after adding a scenario places only its new frames; `createSurface` is idempotent per route.
- Check them as any page (`page.screenshot({})`, about four at a time): the tray menu open under its icon with the app's items, no capture error banner. A frame showing "main process failed to start" is a capture problem: read `diagnostics.errors`, then fix the scenario's stubs or `entry` (`references/scenarios.md`, "When the app won't boot").
- Arrange: OS frames are of mixed sizes (a 900 × 600 menu-bar scene beside a 380 × 120 notification); `canvas.arrange` measures each, so give each scenario its own group or one "macOS" group with `columns: 4`.

## Gotchas

- Fonts: frames show the system font where the viewer has it (SF on a Mac) and Inter elsewhere, including in saved pictures. Don't set a font to "fix" an OS frame.
- Images: a tray icon is the app's own template image (drawn as a monochrome mask, tinted by the menu bar). An icon that shows as an empty box was not found on disk at the path main computed; `trays[].image.exists` says so. Point main at the file in the repo, or build the asset the way the app's build does.
- The capture never touches the network, child processes or the real OS: an app that waits for a server, a helper process or a permission before building its tray needs a stub for that one call (`references/scenarios.md`), never an edit that skips the wait in product code.
- Don't edit `dessn/os/scenarios/*.json` to show something the code can't produce. If the design needs a surface the app doesn't build, that is a code change in main.
- Clicks in a playing OS frame reach the app's real main process (a tray menu item runs its own handler), and the frame shows what that changed. Those clicks are not saved with the frame: a state worth keeping is a scenario, with the same click as a `menu` step.
