---
name: dessn-os-surfaces
description: macOS surfaces of an Electron app, drawn from its real main-process code - menu bar, tray menu or custom tray panel, notifications, dialogs, dock and window chrome - in named app states (scenarios). In Dessn, use for any tray, menu bar, notification, dialog or window-chrome request, and to place these frames in an Electron app's Library; only where the sandbox answers /__dessn-os/frames.json (the skill checks first).
---

# macOS surfaces of an Electron app

An Electron app's renderer (web UI) shows in ordinary frames; its main process builds the macOS surfaces (`new Tray`, `Menu.buildFromTemplate`, `tray.setContextMenu`, `new Notification`, `dialog.showMessageBox`, `app.dock`, `new BrowserWindow({ titleBarStyle, frame, vibrancy, ... })`). Dessn runs that real code under a recording `electron` module, replays a **scenario** (steps into one app state) and draws a pixel-faithful macOS replica, recaptured ~50 ms after an edit. Nothing is hand-drawn: change the code or the scenario.

## First: does this sandbox draw them?

Only some engines draw them, for Electron apps. Ask first, from a page of the app (`f.preview.open({})` or `sandbox.preview.open({ route: '/' })`):

```js
const page = await sandbox.preview.open({ route: '/' })
const probe = "fetch('/__dessn-os/frames.json', { cache: 'no-store' }).then(r => r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null).catch(() => null)"
let plan = (await page.evaluate({ expression: probe })).value
for (let i = 0; plan?.status?.state === 'starting' && i < 20; i++) { await new Promise(r => setTimeout(r, 3000)); plan = (await page.evaluate({ expression: probe })).value }
return Array.isArray(plan?.frames) ? { os: plan.status, frames: plan.frames.length } : { os: false }
```

- `{ os: false }` (a 404, the app's page, no JSON): none here. Stop reading; tell the person nothing of OS frames, macOS surfaces, scenarios, `/__dessn-os`, Appearance or `dessn/os/`; do it as ordinary app work.
- `os.state: 'ready'`: read on. `'failed'`: main won't boot; read `os.message` and "When the app won't boot" (`references/scenarios.md`) before placing or promising an OS frame.

## OS frames

An OS frame is an ordinary frame whose route is the OS document:

```
/__dessn-os?scenario=<id>&view=<view>&macos=26&dark=0
```

| Param | Values | Default |
|---|---|---|
| `scenario` | a scenario id (`dessn/os/scenarios/<id>.json`), or `boot` (just launched, no steps, always there) | `boot` |
| `view` | the state's surface (below) | `desktop` |
| `macos` | `26` (Tahoe) or `27` | `26` |
| `dark` | `0` light, `1` dark | `0` |

| `view` | Shows |
|---|---|
| `menubar` | menu bar, tray icon and title |
| `menubar:tray` (`menubar:tray:1` for a second tray) | menu bar, tray menu open under the icon |
| `menubar:panel` (`menubar:panel:<windowId>`) | menu bar, the app's frameless panel open under the tray icon |
| `menubar:app:<i>` | menu bar, app menu `i` open (`1`: first after the app-name menu) |
| `menu:tray`, `menu:dock`, `menu:app`, `menu:window:<id>`, `menu:popup:<n>` | one menu alone |
| `notification` (`notification:<id>`) | newest notification (or that one), a banner |
| `dialog` (`dialog:<id>`) | newest message box, an alert or a sheet on its parent window |
| `window` (`window:<id>`) | an app window's chrome (traffic lights at `trafficLightPosition`, titlebar style, material) around its renderer route |
| `dock`, `dock:menu` | dock with the app's tile and badge, optionally its menu |
| `desktop` | all: wallpaper, menu bar, windows, notifications, dock |

Params are the frame's identity: light and dark are two frames. `f.setRoute(route)` (other `macos`/`dark`) or the frame's right-click Appearance switches one.

## Read what the app built

Read the captured snapshot (JSON) from the frame's page, not the source:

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

Every surface and menu item has `source: { file, line, call }` (app-root relative; an item's is its template entry): edit there. A runtime label (`` `Next: ${title} in ${mins}m` ``) points at its template; follow the value back.

`diagnostics.errors`: main failed to boot or a step threw; `stubbedModules`: addons and services the capture replaced. No trays plus errors is a capture problem. `menuItem.path` (`"4/1"`) is a `menu` step's address.

## Change a surface

- **A label, item, order, submenu, accelerator or checkbox:** the menu template at its `source` line, in the app's structure (builders, i18n calls); then `page.screenshot({})`.
- **The tray title** (beside the icon): `tray.setTitle(...)` or its formatter.
- **A notification's text or actions:** `new Notification({...})`; one the app draws as a frameless window (`windows[]`, `chrome.frame: false`) is its renderer route.
- **A dialog:** `dialog.showMessageBox({ message, detail, buttons, defaultId, cancelId })`.
- **Window chrome:** `new BrowserWindow({...})`: `titleBarStyle`, `trafficLightPosition`, `vibrancy`, `backgroundColor`, `frame`, `transparent`, size; its content, a renderer route, is its own frame.
- **More than a native menu can show** (buttons in rows, two columns, a live card): a custom panel, `references/tray-panel.md`.

Edits go in the app's own files: no Dessn-only menu copies, no `if (dessn)` branches.

## Show a new state: scenarios

A runtime state (a meeting starting, recording, an update ready, signed out) is a scenario, `dessn/os/scenarios/<id>.json` under the app root: steps (tray clicks, IPC, events, a virtual clock) through the app's own code. Its fields, steps and stubs: `references/scenarios.md`. In short:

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

- Drive it through the app's entry points, in order: IPC (`invoke` / `send`; `snapshot.ipc` lists the channels), menus (`menu`), app and power events, the clock (`advance`), last a stub for a native addon or service (`stubs`). Never poke a variable the app doesn't expose.
- A scenario is data: the next meeting, its title or time are its stubs or clock, not the app.
- Save, then open its frame; a throwing step is in `diagnostics.errors` with its index.
- An OS frame's renderer route (a panel's, a window's) gets `dessn_scenario=<id>` in its URL; mocks that must match main read it (skill **dessn-mocks**: state from the URL).

## Place frames

OS frames go on the design's page like any frame: `canvas.createFrame({ pageId, title, from: surface.source, route })` from the Library's OS surface (`project.surfaces({ query: 'menu bar' })`) or `canvas.cloneFrame` of one on the board, then `f.setRoute(...)`. Name them for what a designer sees ("Menu bar — In a meeting").

Options on one sandbox are scenarios of one design; two tray designs, two copies (`cloneFrame`), an edit each.

### Library setup (the Library agent)

Where the check passes, the Library gets OS frames after the product pages: one per view (tray menu or panel, notification, dialog, visible window) per scenario, named and sized for it, grouped per state ("macOS" at launch, "macOS · In a meeting"):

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

- The plan has every view of every scenario: narrow `chosen` to distinct designs (a notification with other text, an unchanged window: one each).
- Write scenarios first (`boot` is launch): one per state the tray, menus and notifications show differently, usually 3 to 6 (signed out, idle with something upcoming, the main activity going, an update ready); the builders' inputs say which.
- Re-run the plan after writing scenarios: views alike in `boot` are left out, so it places only new ones; `createSurface` is idempotent per route.
- Check them (`page.screenshot({})`, ~4 at a time): the tray menu open with the app's items, no capture error; "main process failed to start": `diagnostics.errors`, then stubs or `entry`.
- Arrange: sizes mix (a 900 × 600 menu-bar scene, a 380 × 120 notification); `canvas.arrange` measures each: a group per scenario, or one "macOS" group with `columns: 4`.

## Gotchas

- Fonts: the viewer's system font (SF on a Mac), else Inter, as in saved pictures; don't set one to "fix" an OS frame.
- A tray icon is the app's template image (a mask the menu bar tints). An empty box was missing at main's path (`trays[].image.exists`): point main at the repo's file, or build it as the app does.
- A tray waiting on a server, helper or permission (the capture never reaches the network, child processes or real OS) needs a stub for that call, never product code skipping the wait.
- A surface the app doesn't build is a change in main, never a `dessn/os/scenarios/*.json` edit.
- Clicks in a playing OS frame hit main's real handlers, unsaved: keep a state as a scenario, the click a `menu` step.
