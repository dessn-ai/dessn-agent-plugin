# iOS apps: SDK mocks, the container, device state and the kit

Contents: SDK mocks in Swift · SDKs that ship only as Apple binaries: stand-ins · The app's container: files, UserDefaults,
app groups · Camera, photos and media · Device state per screen · The kit and what is on the VM · Requests no mock answers

## SDK mocks in Swift

An iOS app's requests are answered by the same `dessn.mocks/` store (HTTP, GraphQL, switches, data, `container`). An SDK that talks to its own backend (Firebase, RevenueCat, Superwall, Stripe, Braze, Sentry, Mixpanel, Amplitude, Segment, RudderStack, Customer.io, AppsFlyer, PostHog, OneSignal, Iterable, Dub, Google Sign-In; `ios-mocks list` has them all) is replaced whole at build time by a Swift mock in `.dessn/mocks/<Name>/`: the SDK's own modules and public API, compiled in the real SDK's place, so the app's code is untouched. Its behaviour reads this store:

- Its data is `dessn.mocks/data/<id>.data.mock.ts`, the same collections as on the web: a Firestore collection is the `mock.data` collection of that id, the signed-in user is the `session` row `current`, Remote Config keys are `remoteConfig` rows, RevenueCat offerings, products and entitlements are rows. Change a screen's data with `dataWrite` like any collection: no build.
- Its switches are in `dessn.mocks/native/<id>.mock.ts` (`auth`: signedIn, signedOut, signInFails; `plan`: free, pro, trial; purchase and offerings outcomes...). `setSwitches` flips them on a frame: the SDK mocks hear the change and fire the app's own listeners (auth state, snapshot listeners, customer-info updates), so the frame updates in place, as on the web.
- `/opt/dessn-ios/bin/ios-mocks list | detect /workspace | add /workspace <Name> | status /workspace` in the sandbox lists the library, what fits the app, lays a mock and says what each one does not cover. A mock's Swift is the app's to edit when a screen needs a richer answer than the mock gives: an edit rebuilds only that file.

## SDKs that ship only as Apple binaries: stand-ins

An SDK that ships only as an `.xcframework` (Braze, Rive, AppsFlyer, an in-house SDK, a Kotlin Multiplatform data layer) has no
WebAssembly build, so the build links a stand-in in its place. Stand-ins live in the repository at
`.dessn/shims/stand-ins/<Module>/`, and the build lists them in `ios.build.binaryStandIns`. There are two kinds:

- **A Swift-only SDK** gets a Swift package with the SDK's module name: `Package.swift`, `Sources/<Module>/<Module>.swift` (every
  public declaration of the SDK's interface, with an inert body: Void does nothing, Optional is nil, numbers 0, Bool false, String
  "", collections empty, a completion handler called once on the main queue) and `dessn-standin.json`, its record (`notInert`:
  what still traps; `shows`: what the board says it shows, e.g. "Its feed shows three sample sessions Dessn made up."). It is
  ordinary source: edit `<Module>.swift` so a screen shows data, and set `shows` to say what you made up. An edited file is kept.
- **An SDK with an Objective-C half** (Kotlin/Native with SKIE, mixed Objective-C and Swift, plain Objective-C) gets a BODY stand-in
  (`dessn-binary-bodies@1`): the kit keeps stubbing the SDK from its headers inside the build, and three files in its folder are the
  answers it puts into that stub:
  - `<M>.swift`: Swift compiled into the stub, with the SDK's own declarations in scope (helpers, sample values).
  - `<M>.objc.m`: `@implementation SomeClass (DessnStandin)` methods that replace the generated ones.
  - `<M>.bodies.json`: `{"bodies": {"<decl>": "<Swift body>"}, "members": {"<Type>": ["<Swift line>", …]}}`, keyed by the
    declarations the build's stub lists in `<M>.stub.tsv` (in its build folder).
  The build writes a Kotlin Multiplatform data layer's body stand-in itself, seeded with the app's uses of it (`uses`), its status
  `open` until its bodies answer.

`/opt/dessn-ios/bin/ios-standins.py status /workspace` lists the tree's stand-ins, what each still leaves inert and which files are
edited; `make /workspace - <path/to/X.xcframework>` writes a stand-in for an SDK the build did not name. The build's answer says which
SDKs it stood in and what each shows. The files under the build's `.xcp/xc/binsdk/` (`*.repo-standin.json`, `*.stub.map.json`,
`stub.log`) are the kit's working state for that build, renamed with each kit: read the stand-in's folder and the build's answer instead.

## The app's container: files, UserDefaults, app groups

An app that keeps its data on the phone (a JSON file in Documents or an app group, a SQLite or SwiftData store) asks no
server, so HTTP mocks never reach it. The container is a disk inside the running app, not files on the VM: nothing under
`/work` or `/opt` is it, and the shell can't read it. Every launch starts from an empty container plus the files a mock
file's default export declares, on the disk before the app's first instruction:

```ts
import { defineMock, mock } from '@dessn/mocking'
const transactions = mock.data('transactions', [/* rows */])
export default defineMock({
  behaviors: [],
  container: {
    files: {
      'Documents/settings.json': { theme: 'dark' },                              // any other value: written as JSON
      'Documents/notes.txt': 'Buy milk',                                         // a string: written as it is (UTF-8)
      'group.com.example.shared/transactions.json': () => transactions,         // a function: called at each launch
      'Library/Application Support/DessnMock/store.json': transactions,         // a collection: its rows as JSON
      'Library/DessnCamera/feed.jpg': jpegBytes,                                 // bytes: a Uint8Array or ArrayBuffer
    },
    defaults: {
      'com.example.app': { hasCompletedOnboarding: true, lastTab: 2 },           // the app's bundle id: UserDefaults.standard
      'group.com.example.shared': { widgetCity: 'Lisbon' },                      // an app group suite
    },
  },
})
```

- A path is relative to the app's container (`Documents/x.json`, `Library/Application Support/x.db`, `tmp/x`), or, when
  its first part is an app group id (`group.` and at least two more parts, as in the entitlement), to that group's
  container: what `containerURL(forSecurityApplicationGroupIdentifier:)` answers. A source is a string, bytes, a
  `mock.data` collection, any other value (JSON), or a function returning one of those (`MockContainer` in
  `types/@dessn/mocking/types.d.ts`), so a switch or an edited row changes what the app
  finds at its next launch. Dessn's own SDK mocks keep theirs at `Library/Application Support/DessnMock/<sdk>.json`.
- What the app writes while it runs stays for that run; a saved state restores the disk as it was when it was saved.
  Nothing the app writes reaches the repository. A path declared twice, an absolute path or `..` is an error the boot
  logs (`[dessn host] container: …`); the other files are still written.
- UserDefaults (`standard`, `@AppStorage`, `UserDefaults(suiteName:)`, an app group's too) reads its domain's property
  list at launch, as iOS: `container.defaults` is domain -> keys, written where iOS keeps them
  (`Library/Preferences/<domain>.plist`, in the group's container for a `group.` domain). The app's own domain is its
  bundle id (`PRODUCT_BUNDLE_IDENTIFIER`); a suite's is its name; a suite named the app's own bundle id reads nothing (iOS).
  Keys hold strings, numbers (integers stay integers), booleans, `Date`s, bytes, arrays and objects of those. What the app
  writes goes back to that file for the run. A screen's launch arguments (`-hasOnboarded YES` in its `args`) still win
  over the stored value, as on iOS; use them for one screen's state and `defaults` for what every launch starts with.
- The widgets and app extensions the kit hosts run in the app's own process: they see the same disk, app group folders
  and UserDefaults suites. A watch app does not run.
- On the web the counterpart is `mock.localStore.*` (`types/@dessn/mocking/local-store.d.ts`).

## Camera, photos and media

- The kit's camera answers as a phone's (AVCaptureSession and its preview layer, AVCapturePhotoOutput,
  UIImagePickerController's camera). What it sees is a drawn landscape unless the container holds a picture at
  `Library/DessnCamera/feed.jpg` (or `.png`): put one there with `container.files` (bytes). A photo the app takes is
  that picture. A code held up to the camera (barcode, QR) is the frame's `dessn_cam=<symbology>:<payload>` route
  setting (below).
- Any other media the app reads from its container (a recording in Documents, a video it imports, a downloaded image)
  is a `container.files` entry with its bytes; media it ships in its bundle is already there.

## Device state per screen

- A screen of `setup.iosSurfaces` is `{ id, label?, args, env?, steps?, switch? }`. `env` is `{ <section>: { <key>:
  value } }` over the device's boot state: `permissions` (each service the kit reads: `camera`, `microphone`, `photos`,
  `photos.addOnly`, `location`, `contacts`, `notifications`, `motion`, `speech`, `tracking`… with `authorized`,
  `denied`, `limited`, `whenInUse`, `provisional`, `notDetermined`; a screen past a permission declares it granted, a
  screen about the first ask `notDetermined`), and `process` (the app's environment variables, what an Xcode scheme's
  "Environment Variables" and `ProcessInfo.processInfo.environment` give it).
- A frame's route carries device settings beside the screen's own params: `dessn_appearance`, `dessn_lang`,
  `dessn_dir`, `dessn_text`, `dessn_device`, `dessn_tz`, `dessn_loc=<lat>,<lon>[,<heading>]` (Location; `none`: no
  fix), `dessn_health=new|allowed|denied|athlete|sedentary` (what Health holds), `dessn_ai=<text or JSON>` (the
  on-device model's answer), `dessn_speech=<words>`, `dessn_coreml=<label>,…`, `dessn_cam=<symbology>:<payload>`.
  Each variant is its own frame.
- Grants the person gives in Play are kept per app on that device across launches, as an iPhone keeps them.

## VPN apps and their network extension

- The kit's NetworkExtension answers as an iPhone where the app holds the VPN entitlement: a tunnel configuration saves
  (the first save asks the person, as `permissions`' prompt answers), loads back, and `startVPNTunnel` goes connecting,
  then connected (`NEVPNStatusDidChange` for the app's connection, `connectedDate` set); stop goes disconnecting, then
  disconnected. Configurations live for the app's run: a fresh launch has none, so a connected screen is reached by its
  steps (tap the app's connect button) or kept as a state. Kits before iOS release 6.9.3.3 r76933b answered every save
  "IPC failed".
- The app's packet tunnel extension does not run on the canvas. What the app sends it comes to the mocks instead, as
  `POST https://dessn.local/__dessn/networkextension/<the tunnel's providerBundleIdentifier>` with header
  `X-Dessn-Network-Extension`: `start` (body: JSON `{"options": {<key>: <text or base64>}}`, the options of
  `startVPNTunnel(options:)`, e.g. the configuration it connects with) or `provider-message` (body: the exact bytes of
  `NETunnelProviderSession.sendProviderMessage`). A 2xx answer's body is the extension's reply; anything else replies
  nil. Unanswered, they are in `unanswered` like any request, and the app's connected screens show zeros and empty
  logs.
- Answer them in one mock from the app's own message types (its tunnel message enum and the response structs its
  extension encodes, read in the extension target's code): live counters that grow with each poll, log lines and
  requests with plausible hosts, routes that name the configuration the `start` options carried. A connected screen,
  its statistics, logs and requests are then main screens like any other.

## The kit and what is on the VM

- `/opt/dessn-ios/FRAMEWORKS.md` says, for every Apple framework, what this VM's kit does with it: supported, partial
  (with what is missing: classes, Swift types, members, C functions), inert (it builds and launches, and does nothing),
  or not supported, measured from the kit itself at its cut, with its kit notes (what is simulated or answers empty:
  Screen Time, HealthKit samples, iCloud...). `frameworks.json` beside it lists every missing name. Read it before
  writing against a framework, and trust it over any older note: it is regenerated with each kit.
- A VM whose kit is older than that file has no `FRAMEWORKS.md`: there, the build answers. `import FamilyControls` (or the
  type you need) in one file and read what the build says; after a build, `.xcp/selaudit.json` in its build folder lists what it
  reached that the kit lacks (`unimplemented` selectors, `stubs` with the app's file and line), and `iosSurfaces` names
  what did not compile or link.
- `/opt/dessn-ios/bin/ios-mocks` is the public command (above). The rest of `/opt/dessn-ios`, `/opt/dessn-xcp-kit` and
  `/opt/forkdist` is the kit's own tree (its frameworks, its runners, its scripts): internal, renamed with each kit
  release, and no contract an app or a mock writes against. A mock's TypeScript (the switches in `dessn.mocks/native/`,
  the data, `container`) is typed by `'@dessn/mocking'` (`types/` in this skill); a Swift SDK mock's API is the real
  SDK's own.
- A framework the kit lacks, or lacks a part of, is Dessn's to add, not the app's to work around: design the screen
  with the data it needs mocked, and name the framework in your report.

## Requests no mock answers

An iOS request no mock answers never leaves the app, and the app gets what a real network would give it with nobody's server behind the request, never a status a phone doesn't see:
- a web sign-in's authorize request (a GET with `redirect_uri` and `client_id` or `response_type`, as `ASWebAuthenticationSession` opens it) is answered as the provider does once the person consents: a 302 to `redirect_uri` with a `code` and the request's `state` (`response_type=token`: an access token in the fragment). The session completes with that callback, and the token request for that code (`grant_type=authorization_code`, or `refresh_token` for the refresh token issued with it) gets a token JSON (`access_token`, `token_type`, `expires_in`, `refresh_token`); An answer the app's own decoder refuses is as empty as no answer: the app's `JSONDecoder` throws and the screen shows its error or empty state. Each such decode is in the app's log as `[dessn decode] {"type","error","path","detail",…}` and `iosSurfaces` answers `undecoded` per page: the Swift type it decoded into, DecodingError's case (`keyNotFound`: a key its model requires is missing; `valueNotFound`: `null` where its property isn't optional; `typeMismatch`: another JSON type), the coding path to the value, and the request and mock whose answer it was. Write a fixture from the type's own Codable model (its stored properties, `CodingKeys`, the decoder's `keyDecodingStrategy` and `dateDecodingStrategy`, any custom `init(from:)`), not from what the screen shows, and fix each one `undecoded` names before you save.

A sign-in whose callback carries more than a code (an app's own OAuth service that calls back `myapp://auth?handoff_id=…`) is a mock on the URL the session opens that answers `new Response(null, { status: 302, headers: { Location: 'myapp://auth?handoff_id=…' } })`: the session completes with that URL. Put it under a switch (signedIn / signInFails / cancelled: no mock, a 200 page, and the person closes the sheet) to choose it per frame, and mock the app's own start and complete calls beside it.
- anything else gets the error an offline phone gets (`NSURLErrorDomain` -1009, "The Internet connection appears to be offline."), so the screen shows the app's own offline or empty state. It is still a missing mock: `iosSurfaces` answers `unanswered` (per page, the requests its boot made that nothing answered) and `preview.requests({ failed: true })` lists them (status 599, reason `no-row`). Write each one's answer from the app's own models (the type its decoder reads, its tests' fixtures) so the screen shows its data.
