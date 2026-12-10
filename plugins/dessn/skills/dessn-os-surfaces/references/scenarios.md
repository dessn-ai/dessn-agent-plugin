# Scenarios: one app state, replayed against the real main process

A scenario is `dessn/os/scenarios/<id>.json` under the app root (the directory with the app's package.json and `dessn.config`). The id is the file name: lowercase words and hyphens (`in-meeting`, `update-downloading`). The engine boots the app's main process, lets it settle (it fires `ready` and runs about 3 s of virtual time, so boot timers and first polls run), then runs the steps in order. After every edit to a file main reads, or to the scenario, it runs again from the start.

## Fields

| Field | What it does |
|---|---|
| `id`, `title` | file name; what designers read on the canvas ("Update downloading") |
| `description` | one line for the next person: what state, reached how |
| `entry` | the main-process module to boot, app-root relative. Default: the main entry the engine found. See "When the app won't boot". |
| `clock` | the virtual wall clock at boot, ISO. Countdowns ("in 6m", "12m left") and day headers ("Today", "Tomorrow") come from it. Pick a time that makes the state's labels read well, and keep it fixed. |
| `timeZone` | the time zone main's dates format in (IANA, e.g. `Europe/London`); keep it with `clock` so "09:54" reads the same everywhere |
| `settleMs` | virtual time run after `ready`, before the first step (default about 3 s): longer when the app polls slowly before building its tray |
| `screen` | `{ width, height, scaleFactor, notch }`, default a 1512 × 982 MacBook Pro with a notch. Apps that shorten their tray title on a laptop screen read it. |
| `dark` | the system appearance main sees (`nativeTheme.shouldUseDarkColors`). The frame's `dark` param is how it's drawn; set both when main reacts to it. |
| `stubs` | `{ "<module>": "<app-root path of the stub module>" }`: replaces a module main imports. The key is an app module's app-root path (`main/calendar/events.ts`) or a package or addon specifier as main writes it (`keytar`, `./native/mic.node`). For native addons, SDKs and data sources only. |
| `dialogAnswers` | answers to message boxes, in order: a button index or a button label. Unanswered boxes get their `cancelId`. |
| `mediaAccess` | `systemPreferences.getMediaAccessStatus` answers: `{ "microphone": "granted", "screen": "denied" }` |
| `rendererLocalStorage` | what main reads back from the renderer through `executeJavaScript('localStorage…')` |
| `ipc` | what a window's renderer gets for `ipcRenderer.invoke(channel)` (and `sendSync`) in the preview: `{ "settings:get": { "autostart": true } }`. See "The renderer's IPC". |
| `env` | environment variables main reads |
| `steps` | the replay (below) |

## Steps

| Step | What it does |
|---|---|
| `{ "op": "advance", "ms": 60000 }` | runs timers and intervals for that much virtual time, instantly |
| `{ "op": "trayClick", "tray": 0, "event": "click" }` | clicks the tray icon (`right-click`, `double-click`); apps that rebuild their menu on click do it here |
| `{ "op": "menu", "target": { "tray": 0 }, "address": ["Quit Options", "Quit Completely"] }` | clicks a menu item by label path, or by index path `"5/1"` (`snapshot…items[].path`). Targets: `{ "appMenu": true }`, `{ "tray": n }`, `{ "dock": true }`, `{ "window": id }`, `{ "popup": n }`. Checkboxes and radios toggle first, as in Electron; role items act (`quit` runs the app's `before-quit` handlers). |
| `{ "op": "invoke", "channel": "recording:start", "args": [] }` | calls an `ipcMain.handle` handler as the renderer would |
| `{ "op": "send", "channel": "meeting:joined", "args": [{ "id": "m-1" }] }` | emits an `ipcMain.on` event as the renderer would |
| `{ "op": "app", "event": "activate" }` | an app event (`activate`, `browser-window-focus`, `second-instance`, …) |
| `{ "op": "power", "event": "resume" }` | a powerMonitor event (`suspend`, `resume`, `lock-screen`, `unlock-screen`) |
| `{ "op": "dark", "value": true }` | flips the system appearance; main's `nativeTheme` `updated` handlers run |
| `{ "op": "shortcut", "accelerator": "CommandOrControl+Shift+R" }` | presses a registered global shortcut |
| `{ "op": "notification", "event": "action", "arg": 0 }` | acts on the newest notification shown: `click`, its action button `arg`, `close`, or `reply` with text |
| `{ "op": "window", "id": 1, "event": "close" }` | a window event (`close`, `focus`, `blur`, `show`, `hide`, `resize`) |
| `{ "op": "call", "module": "main/tray.ts", "export": "updateTrayMenu", "args": [] }` | calls an exported function of the app's own module (see below) |

Steps name trays by position (`"tray": 0` is the first tray the app made) and act on the newest notification when they name none. The `trayId`, `notificationId` and `menuId` numbers in a snapshot change whenever the app creates one more object, so never copy them into a step. A window step takes the `windowId` from the scenario's own snapshot so far.

## The renderer's IPC

A window's preview runs the window's own preload before the app, so what it exposes through `contextBridge` (Zubridge's handlers, an app's `window.api`) is on `window` as in Electron. Its `ipcRenderer.on` listeners hear what main sent that window during the capture of the frame's scenario (`boot` unless the URL has `dessn_scenario`): main's latest message on each channel. A Zubridge store starts with main's real state (the capture asks main's `zubridge:get-state` as each window). Main's handlers never run for someone viewing the preview: `invoke` answers from the scenario's `ipc` map (put shared answers in `_base.json`) and rejects without one, and `send` goes nowhere. A stub at `dessn/shims/native/<name>.ts` still wins over the preload's `window.<name>`.

## Stubs

A stub module has the exports main uses from the module it replaces, with the values the state needs. Keep stubs under `dessn/os/stubs/`, one per state when values differ, and only as deep as main reads:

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

- Prefer stubbing the narrowest module the state depends on (the calendar source, the mic-activity addon, the auth store), not the module that builds the tray: the tray's own code must run.
- Fixture data is invented and coherent with the renderer's mocks (the same meeting titles, people and times the Library's screens show), so a tray and a window of one state agree.
- Native addons (`*.node`), child processes, network and keychain calls are already inert under capture (`diagnostics.stubbedModules`, `sideEffects`). Stub one only when the state needs a value from it (the mic is active, a permission is granted).

## When the app won't boot

A large main process may not reach `ready` in a sandbox: it waits for a helper process, opens a database, or needs a service. `diagnostics.errors` names the phase (`bundle`, `eval`, `ready`, `step 3`) and the error.

1. Missing value from a service or addon: stub that module (above).
2. A wait that never ends (a helper's handshake, a login): stub the module that waits, so it answers at once.
3. Still no: boot a smaller entry. Set `entry` to the module that builds the surfaces (`main/tray.ts`), and drive it with `call` steps, using the app's own functions with the arguments its main entry would pass:

```json
{
  "id": "update-downloading",
  "title": "Update downloading",
  "entry": "main/tray.ts",
  "stubs": { "main/updater.ts": "dessn/os/stubs/updater-downloading.ts", "main/calendar/events.ts": "dessn/os/stubs/calendar-today.ts" },
  "steps": [
    { "op": "call", "module": "main/tray.ts", "export": "createTray" },
    { "op": "call", "module": "main/tray.ts", "export": "updateTrayMenu" }
  ]
}
```

Say in the scenario's `description` that it boots a smaller entry, and why. The surfaces are still built by the app's own code.

## Checks before you're done

- Open the scenario's frame and read its snapshot: no `diagnostics.errors`, and the surface in the state the title names.
- The scenario re-runs after an edit: change something main reads and watch the frame change, then change it back.
- Every value the state's labels show comes from the scenario (clock, stubs), never from today's real date.
