# Scenarios: one app state, replayed against the real main process

A scenario's file, under the app root (beside package.json and `dessn.config`), is named by its id: lowercase, hyphens (`in-meeting`). The engine boots main, settles it (`ready`, then `settleMs`) and replays the steps, again after any edit to it or a file main reads.

## Fields

| Field | What it does |
|---|---|
| `id`, `title` | file name; canvas label: the state in plain words, not the mechanism ("Meeting in 5 minutes") |
| `description` | a line: what state, reached how |
| `entry` | main module to boot, app-root relative; default the found one ("When the app won't boot") |
| `clock` | fixed ISO wall clock at boot, behind countdowns ("in 6m") and day headers ("Today"): pick one that reads well |
| `timeZone` | IANA zone for main's dates (`Europe/London`), set with `clock` |
| `settleMs` | virtual time after `ready`, before step one (default ~3 s): longer for slow polls |
| `screen` | `{ width, height, scaleFactor, notch }`, default a 1512 × 982 notched MacBook Pro (tray titles shorten on a laptop) |
| `dark` | appearance main sees (`nativeTheme.shouldUseDarkColors`); the frame's `dark` draws: set both when main reacts |
| `stubs` | `{ "<module>": "<app-root path of the stub>" }`, keyed by app-root path (`main/calendar/events.ts`) or main's specifier (`keytar`, `./native/mic.node`); native addons, SDKs, data sources only |
| `dialogAnswers` | message box answers in order (button index or label); else `cancelId` |
| `mediaAccess` | `systemPreferences.getMediaAccessStatus`: `{ "microphone": "granted", "screen": "denied" }` |
| `rendererLocalStorage` | main's `executeJavaScript('localStorage…')` reads |
| `ipc` | `ipcRenderer.invoke(channel)` / `sendSync` answers in the preview: `{ "settings:get": { "autostart": true } }` (below) |
| `env` | env vars for main |
| `steps` | the replay (below) |

## Steps

| Step | What it does |
|---|---|
| `{ "op": "advance", "ms": 60000 }` | runs that virtual time's timers at once |
| `{ "op": "trayClick", "tray": 0, "event": "click" }` | tray icon click (`right-click`, `double-click`); click-built menus build here |
| `{ "op": "menu", "target": { "tray": 0 }, "address": ["Quit Options", "Quit Completely"] }` | item by label or index path `"5/1"` (`snapshot…items[].path`). Targets: `{ "appMenu": true }`, `{ "tray": n }`, `{ "dock": true }`, `{ "window": id }`, `{ "popup": n }`. Checkboxes and radios toggle first; roles act (`quit` fires `before-quit`) |
| `{ "op": "invoke", "channel": "recording:start", "args": [] }` | an `ipcMain.handle` handler, as the renderer would |
| `{ "op": "send", "channel": "meeting:joined", "args": [{ "id": "m-1" }] }` | an `ipcMain.on` event, likewise |
| `{ "op": "app", "event": "activate" }` | app event (`browser-window-focus`, `second-instance`, …) |
| `{ "op": "power", "event": "resume" }` | powerMonitor event (`suspend`, `lock-screen`, `unlock-screen`) |
| `{ "op": "dark", "value": true }` | flips appearance (`nativeTheme` `updated` fires) |
| `{ "op": "shortcut", "accelerator": "CommandOrControl+Shift+R" }` | a registered global shortcut |
| `{ "op": "notification", "event": "action", "arg": 0 }` | newest notification: `click`, action button `arg`, `close`, `reply` with text |
| `{ "op": "window", "id": 1, "event": "close" }` | window event (`focus`, `blur`, `show`, `hide`, `resize`) |
| `{ "op": "call", "module": "main/tray.ts", "export": "updateTrayMenu", "args": [] }` | an exported function of the app's module (below) |

Trays go by position (`"tray": 0` first); no notification named means the newest. Snapshot `trayId`, `notificationId`, `menuId` shift as objects are made: keep them out of steps. A window step's `windowId` comes from the snapshot so far.

## The renderer's IPC

The preview loads the window's preload first: its `contextBridge` exposures (Zubridge's handlers, `window.api`) are on `window`. `ipcRenderer.on` hears main's last message per channel to that window in the frame's scenario (`boot` with no `dessn_scenario` in the URL); a Zubridge store starts from main's state (`zubridge:get-state`). Main's handlers never fire for viewers: `invoke` answers from the `ipc` map (shared in `_base.json`) or rejects; `send` goes nowhere. A stub at `dessn/shims/native/<name>.ts` beats the preload's `window.<name>`.

## Stubs

A stub exports what main reads of the module it replaces, as deep as it reads, with the state's values; in `dessn/os/stubs/`, one per state if values differ:

```ts
// dessn/os/stubs/calendar-next-meeting.ts: stands in for main/calendar/events.ts in scenario "meeting-soon"
const start = new Date('2026-10-14T10:00:00Z')
export async function upcomingEvents() {
  return [
    { id: 'evt-1', title: 'Design review', start, end: new Date(+start + 30 * 60_000), location: 'Room 4', conferenceUrl: 'https://meet.example.com/abc' },
    { id: 'evt-2', title: 'Weekly sync', start: new Date(+start + 3 * 3600_000), end: new Date(+start + 3.5 * 3600_000) },
  ]
}
```

- The narrowest module (calendar source, mic addon, auth store), never the tray builder: its code must run.
- Made-up data matching the renderer's mocks (meetings, people, times), so tray and window agree.
- Native addons (`*.node`), child processes, network and keychain are inert already (`diagnostics.stubbedModules`, `sideEffects`): stub one only for a value the state needs (mic on, permission granted).

## When the app won't boot

A large main may never reach `ready` (it waits on a helper, database or service); `diagnostics.errors` names the phase (`bundle`, `eval`, `ready`, `step 3`) and error.

1. A value missing from a service or addon: stub that module.
2. An endless wait (a helper's handshake, a login): stub the waiting module to answer at once.
3. Still failing: `entry` is the module building the surfaces (`main/tray.ts`), driven by `call` steps with the arguments main's entry passes:

```json
{
  "id": "meeting-soon",
  "title": "Meeting in 5 minutes",
  "entry": "main/tray.ts",
  "stubs": { "main/calendar/events.ts": "dessn/os/stubs/calendar-soon.ts" },
  "steps": [
    { "op": "call", "module": "main/tray.ts", "export": "createTray" },
    { "op": "call", "module": "main/tray.ts", "export": "updateTrayMenu" }
  ]
}
```

`description` says it boots a smaller entry, and why.

## Checks before you're done

- Its snapshot: no `diagnostics.errors`; the surface in the titled state.
- Change something main reads, see the frame rerun, revert.
- Labels come from the scenario (clock, stubs), never today's date.
