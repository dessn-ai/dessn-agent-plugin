# A custom tray panel (a "menu-bar panel")

A native tray menu (`tray.setContextMenu`) is an NSMenu: rows of text, sublabels, headers, checkmarks, submenus and accelerators. A design that needs more (buttons inside a row, two columns, a live meeting card with a countdown, a scrolling agenda, hover tooltips, a "+" that shrinks when busy) is a **panel**: a frameless window the app opens under its tray icon when the icon is clicked, with its content drawn by the app's own renderer. This is how menu-bar apps ship such designs, and how Dessn shows them: the frame's `view=menubar:panel` draws the menu bar, the tray icon, and the panel window under it, with its renderer route inside.

Build it the way the app would ship it: real main-process code and a real renderer entry, so the handoff is the feature.

## 1. Main process: the window, anchored under the tray

Put it in its own module beside the tray code (the tray's `source.file` says where that is), in the app's language and style:

```ts
// main/tray-panel.ts
import { BrowserWindow, screen, type Tray } from 'electron'

const WIDTH = 300
const HEIGHT = 432

export function createTrayPanel(tray: Tray, url: string, preload: string): BrowserWindow {
  const panel = new BrowserWindow({
    width: WIDTH, height: HEIGHT, show: false,
    frame: false, transparent: true, resizable: false, movable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, type: 'panel',
    vibrancy: 'menu', visualEffectState: 'active',   // the same glass as a native menu
    webPreferences: { preload, contextIsolation: true },
  })
  panel.loadURL(url)
  const place = () => {
    const icon = tray.getBounds()
    const area = screen.getDisplayNearestPoint({ x: icon.x, y: icon.y }).workArea
    const x = Math.min(Math.max(icon.x + icon.width / 2 - WIDTH / 2, area.x + 8), area.x + area.width - WIDTH - 8)
    panel.setPosition(Math.round(x), Math.round(icon.y + icon.height + 4))
  }
  tray.on('click', () => {
    if (panel.isVisible()) return panel.hide()
    place()
    panel.show()
    panel.focus()
  })
  panel.on('blur', () => panel.hide())
  return panel
}
```

- `url` is the app's renderer with the app's own window selector: reuse the convention its other secondary windows use (a hash such as `#!tray-panel`, a query such as `?window=tray-panel`, or a separate HTML entry). Read how main loads its existing panels (`loadURL` / `loadFile` in `windows[].source`) and do the same. The engine maps that URL to the window's preview route (`windows[].route`).
- Wire it where the tray is created. A left click now opens the panel, so stop attaching the native menu to the tray (`setContextMenu`). Keep that menu for a right click when the design keeps one (`tray.on('right-click', () => tray.popUpContextMenu(menu))`).
- The panel asks main for its data over the IPC the app already has (its preload API), or a new channel beside the others: `ipcMain.handle('tray-panel:state', …)` returning what the old menu builder read (next meeting, recording state, version, update state). Reuse the functions the old menu builder used to compute them.

## 2. Renderer: the panel's content

- Add the entry to the app's window dispatcher (where its other `#!<name>` or `?window=` windows are chosen) and a component for it, built from the app's own components, tokens and icons, like any screen.
- The body is transparent (the window's material shows through); keep the app's text colours for light and dark (`prefers-color-scheme`, or the app's theme hook).
- The panel's states (idle with "Up next", transcribing, signed out, update ready) come from its data: the IPC answer, and in Dessn, the mocks. The mocks pick the state from `dessn_scenario` in the panel's URL, which the OS frame passes to the panel's renderer (skill://system/dessn-mocks: states come from the URL). Use the same ids as the scenarios: `idle`, `transcribing`.
- The panel's renderer route is also an ordinary frame (`/#!tray-panel?dessn_scenario=transcribing`). Design its details there, at its window size (`size: { width: 300, height: 432 }`), then look at it in place under the tray.

## 3. Preview it under the tray

1. A scenario per state that ends with the panel open: the state's steps, then `{ "op": "trayClick" }` (the app's own click handler places and shows the panel). See `references/scenarios.md`.
2. Frames: `f.setRoute('/__dessn-os?scenario=transcribing&view=menubar:panel&macos=26&dark=0')`, one per state, named "Tray panel — Transcribing". `menubar:panel` picks the visible panel window; name one by id (`menubar:panel:3`) only when the app opens several.
3. Check every frame with `page.screenshot({})`. The panel sits under the tray icon (main placed it from `tray.getBounds()`). It is the window's size, with the menu glass behind transparent areas, and shows the state's data in light and dark.

## Checks

- The snapshot shows the panel window `visible: true` with `chrome.frame: false`, `type: 'panel'`, and its `route`. If it doesn't, the click handler did not run: is the scenario's `trayClick` after the tray exists?
- Nothing is drawn by Dessn that the app doesn't build: the panel is the app's window, the menu bar and tray are the app's tray.
- The old native menu's actions all still exist somewhere (in the panel, or the right-click menu): open, new note, settings, version and updates, quit and quit options.
