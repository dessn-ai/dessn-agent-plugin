# A custom tray panel (a "menu-bar panel")

A native tray menu (`tray.setContextMenu`) is an NSMenu: text rows, sublabels, headers, checkmarks, submenus, accelerators. More (buttons in a row, two columns, a live meeting card with a countdown, a scrolling agenda, hover tooltips, a "+" that shrinks when busy) is a **panel**: a frameless window opened under the tray icon on click, showing a renderer route (`view=menubar:panel`). Build it as the app would ship it: real main-process code and renderer entry.

## 1. Main process: the window, anchored under the tray

Beside the tray code (its `source.file`), in the app's style:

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

- `url`: the renderer with the selector the app's other windows use (`#!tray-panel`, `?window=tray-panel`, or a separate HTML entry; see their `loadURL` / `loadFile` at `windows[].source`), mapped to the preview route `windows[].route`.
- Wire it where the tray is made; a left click opens the panel: drop `setContextMenu` (a right click can keep the menu: `tray.on('right-click', () => tray.popUpContextMenu(menu))`).
- Data over the app's IPC (its preload API) or a new channel: `ipcMain.handle('tray-panel:state', …)`, answering what the old menu builder read (next meeting, recording, version, update state) with its functions.

## 2. Renderer: the panel's content

- An entry in the app's window dispatcher (where `#!<name>` or `?window=` windows are chosen), built of the app's components, tokens and icons.
- A transparent body (the material shows through); the app's text colours, light and dark (`prefers-color-scheme` or its theme hook).
- Its states (idle with "Up next", transcribing, signed out, update ready) come from its data: the IPC answer, in Dessn the mocks, keyed by `dessn_scenario` in its URL (skill **dessn-mocks**: states come from the URL) with the scenarios' ids (`idle`, `transcribing`).
- Its route is an ordinary frame too (`/#!tray-panel?dessn_scenario=transcribing`): detail it there at window size (`size: { width: 300, height: 432 }`), then under the tray.

## 3. Preview it under the tray

1. A scenario per state ending in `{ "op": "trayClick" }`, so the app's handler shows the panel (`references/scenarios.md`).
2. A frame each: `f.setRoute('/__dessn-os?scenario=transcribing&view=menubar:panel&macos=26&dark=0')`, named "Tray panel — Transcribing". `menubar:panel` is the visible panel; by id (`menubar:panel:3`) only if the app opens several.
3. `page.screenshot({})` each: the panel under the icon (`tray.getBounds()`), at window size, glass behind clear areas, the state's data, light and dark.

## Checks

- The snapshot has the panel window `visible: true`, `chrome.frame: false`, `type: 'panel'`, with its `route`; else the click missed: is `trayClick` after the tray exists?
- Every old menu action survives (panel or right-click menu): open, new note, settings, version and updates, quit and its options.
