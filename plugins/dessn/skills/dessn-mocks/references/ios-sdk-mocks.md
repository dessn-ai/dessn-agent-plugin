# iOS apps: SDK mocks, the container, device state and the kit

## SDK mocks in Swift

`dessn.mocks/` answers iOS too. An SDK with a backend (Firebase, RevenueCat, Stripe, Sentry…: `ios-mocks list`) builds as a Swift mock in `.dessn/mocks/<Name>/` (its modules and public API; app code untouched) reading:

- Data: `dessn.mocks/data/<id>.data.mock.ts`: Firestore collections are same-id `mock.data` ones, the user the `session` row `current`, Remote Config `remoteConfig` rows, RevenueCat offerings, products, entitlements rows; `dataWrite` needs no build.
- Rows you write (none generated, e.g. Firestore behind an app wrapper) fill every drawn feature, as one real account. Trace each optional a view unwraps (`if let karma { … } else { Spacer() }`, `?? placeholder`) to its document, also one read by key (`"\(name).karma_level"`) or by path (`karma_type: "stories/…/karma/…"`), and write it. Each chat, feed entry and sibling list gets its own time. Images: the app's record URLs, else bundled art via `python3 -I /work/dessn-ios/run/ios-graphql-mocks.py --repo . --serve-art <image set name>...` (writes `dessn.mocks/app-art.mock.ts`). `--facts` lists each data file's `gaps` (read paths without rows, repeated times, empty images, unfilled optional fields).
- Switches: `dessn.mocks/native/<id>.mock.ts` (`auth`: signedIn, signedOut, signInFails; `plan`: free, pro, trial; purchase, offerings...). `setSwitches` fires the app's listeners (auth, snapshots, customer-info) in place.
- `/opt/dessn-ios/bin/ios-mocks list | detect /workspace | add /workspace <Name> | status /workspace`: library, fit, add, gaps. Edit a mock's Swift for richer answers (only that file rebuilds).

## SDKs that ship only as Apple binaries: stand-ins

An `.xcframework`-only SDK (Braze, Rive, AppsFlyer, in-house, a Kotlin Multiplatform data layer) has no WebAssembly build, so the build links a stand-in from `.dessn/shims/stand-ins/<Module>/`, listed in `ios.build.binaryStandIns`:

- **Swift-only SDK**: a package of its module name: `Package.swift`, `Sources/<Module>/<Module>.swift` (every public declaration inert: Void nothing, Optional nil, numbers 0, Bool false, String "", collections empty, completions called once on the main queue) and `dessn-standin.json` (`notInert`: what traps; `shows`: board line, e.g. "Its feed shows three sample sessions Dessn made up."). Edit `<Module>.swift` for data and set `shows`; edits are kept.
- **An Objective-C half** (Kotlin/Native with SKIE, mixed, plain Objective-C): a BODY stand-in (`dessn-binary-bodies@1`), a header stub answering from:
  - `<M>.swift`: Swift in the stub with SDK declarations in scope (helpers, samples).
  - `<M>.objc.m`: `@implementation SomeClass (DessnStandin)` replacement methods.
  - `<M>.bodies.json`: `{"bodies": {"<decl>": "<Swift body>"}, "members": {"<Type>": ["<Swift line>", …]}}`, keyed by declarations in the build folder's `<M>.stub.tsv`.
  The build writes a Kotlin Multiplatform layer's (seeded from the app's `uses`; `open` until bodies answer).

`/opt/dessn-ios/bin/ios-standins.py status /workspace`: stand-ins, what is inert, edited files; `make /workspace - <path/to/X.xcframework>` adds one the build did not name. Read the build's answer (SDKs stood in, what each shows) and stand-in folder, not the kit state in `.xcp/xc/binsdk/` (`*.repo-standin.json`, `*.stub.map.json`, `stub.log`), renamed each kit.

## The app's container: files, UserDefaults, app groups

HTTP mocks never reach on-phone data (JSON in Documents or an app group, SQLite, SwiftData). The container is a disk inside the running app, not readable from the shell. Each launch starts empty plus, before the app runs, a mock's declared files:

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

- Paths are container-relative (`Documents/x.json`, `Library/Application Support/x.db`, `tmp/x`), or, after an app group id (`group.` plus two parts), the group's (`containerURL(forSecurityApplicationGroupIdentifier:)`). A source: string, bytes, `mock.data` collection, other value (JSON), or a function returning one (`MockContainer`, `types/@dessn/mocking/types.d.ts`): switches and row edits apply next launch. SDK mocks keep theirs at `Library/Application Support/DessnMock/<sdk>.json`.
- App writes last the run (a saved state restores the disk), never the repository. Duplicate or absolute paths and `..` are logged at boot (`[dessn host] container: …`); other files land.
- UserDefaults (`standard`, `@AppStorage`, `UserDefaults(suiteName:)`) reads its domain's plist at launch; `container.defaults` (domain -> keys) is written to `Library/Preferences/<domain>.plist` (the group's container for `group.`). Domains: the bundle id (`PRODUCT_BUNDLE_IDENTIFIER`) or a suite's name (one named the bundle id reads nothing). Values: strings, numbers (integers stay integers), booleans, `Date`s, bytes, arrays, objects. Launch arguments (`-hasOnboarded YES` in `args`) beat stored values: one screen's state; `defaults` is every launch's.
- Hosted widgets and extensions share the app's process, disk, groups, suites. Watch apps don't run.
- Web: `mock.localStore.*` (`types/@dessn/mocking/local-store.d.ts`).

## Camera, photos and media

- The camera acts as a phone's (AVCaptureSession, its preview layer, AVCapturePhotoOutput, UIImagePickerController). It sees a drawn landscape unless `container.files` has bytes at `Library/DessnCamera/feed.jpg` (or `.png`), which photos taken are. A barcode or QR it sees: the route's `dessn_cam=<symbology>:<payload>`.
- Other media the app reads (a recording, imported video, downloaded image) is a `container.files` entry; bundled media is there.

## Device state per screen

- A `setup.iosSurfaces` screen is `{ id, label?, args, env?, steps?, switch? }`; `env` is `{ <section>: { <key>: value } }`: `permissions` (`camera`, `microphone`, `photos`, `photos.addOnly`, `location`, `contacts`, `notifications`, `motion`, `speech`, `tracking`… as `authorized`, `denied`, `limited`, `whenInUse`, `provisional`, `notDetermined`; granted past the ask, `notDetermined` for the ask) and `process` (env vars: an Xcode scheme's, `ProcessInfo.processInfo.environment`).
- Route settings: `dessn_appearance`, `dessn_lang`, `dessn_dir`, `dessn_text`, `dessn_device`, `dessn_tz`, `dessn_loc=<lat>,<lon>[,<heading>]` (`none`: no fix), `dessn_health=new|allowed|denied|athlete|sedentary`, `dessn_ai=<text or JSON>` (on-device model), `dessn_speech=<words>`, `dessn_coreml=<label>,…`, `dessn_cam=<symbology>:<payload>`. Each variant is its own frame.
- Play grants persist per app per device.

## VPN apps and their network extension

- NetworkExtension acts as an entitled iPhone: a configuration saves (first save asks, per `permissions`), loads; `startVPNTunnel` goes connecting then connected (`NEVPNStatusDidChange`, `connectedDate`), stop the reverse. Configurations last one run: reach connected screens by steps (tap connect) or kept state. Kits before iOS 6.9.3.3 r76933b fail every save ("IPC failed").
- The packet tunnel extension doesn't run; its messages arrive as `POST https://dessn.local/__dessn/networkextension/<the tunnel's providerBundleIdentifier>`, header `X-Dessn-Network-Extension`: `start` (JSON `{"options": {<key>: <text or base64>}}` from `startVPNTunnel(options:)`) or `provider-message` (the exact bytes of `NETunnelProviderSession.sendProviderMessage`). A 2xx body is the reply, else nil; unanswered (`unanswered`), screens show zeros.
- Answer them in one mock typed from the app's tunnel message enum and response structs: counters growing per poll, plausible hosts, routes naming the `start` configuration.

## The kit and what is on the VM

- `/opt/dessn-ios/FRAMEWORKS.md` rates Apple frameworks: supported, partial (missing classes, Swift types, members, C functions), inert (builds, launches, does nothing) or not supported, and what is simulated or empty (Screen Time, HealthKit samples, iCloud...); `frameworks.json` lists missing names. Read it first; it is per kit and beats older notes.
- Older kits lack it: `import FamilyControls` (or a type) in a file and build; the build folder's `.xcp/selaudit.json` lists what the kit lacks (`unimplemented` selectors, `stubs` with file and line), and `iosSurfaces` names what did not compile or link.
- `/opt/dessn-ios/bin/ios-mocks` is public; the rest of `/opt/dessn-ios`, `/opt/dessn-xcp-kit`, `/opt/forkdist` is kit-internal, renamed each release. Mock TypeScript (`dessn.mocks/native/` switches, data, `container`) is typed by `'@dessn/mocking'` (this skill's `types/`); a Swift mock's API is the real SDK's.
- A missing framework (or part) is Dessn's to add, not the app's to work around: mock the data and name it in your report.

## Requests no mock answers

An unanswered iOS request never leaves the app; it gets what a serverless network gives, never a status a phone can't see:
- A web sign-in's authorize GET (`redirect_uri` and `client_id` or `response_type`, from `ASWebAuthenticationSession`) gets a consenting provider's 302 to `redirect_uri` with a `code` and the request's `state` (`response_type=token`: an access token in the fragment); its token request (`grant_type=authorization_code`, or `refresh_token`) gets JSON (`access_token`, `token_type`, `expires_in`, `refresh_token`).
- Anything else gets the offline error (`NSURLErrorDomain` -1009, "The Internet connection appears to be offline."), still a missing mock: `iosSurfaces`' `unanswered` per page and `preview.requests({ failed: true })` list them (status 599, reason `no-row`). Answer each from the app's models (decoder type, test fixtures).

A callback carrying more than a code (`myapp://auth?handoff_id=…`) mocks the session's URL with `new Response(null, { status: 302, headers: { Location: 'myapp://auth?handoff_id=…' } })`. Switch it (signedIn / signInFails / cancelled: no mock, a 200 page, sheet closed); mock the app's start and complete calls too.

A body the app's `JSONDecoder` refuses is as good as none: logged `[dessn decode] {"type","error","path","detail",…}`, and `iosSurfaces`' `undecoded` per page gives the Swift type, DecodingError case (`keyNotFound`: required key missing; `valueNotFound`: `null` for a non-optional; `typeMismatch`: another JSON type), coding path, request and mock. Fixtures follow the Codable model (stored properties, `CodingKeys`, `keyDecodingStrategy`, `dateDecodingStrategy`, custom `init(from:)`), not the screen; fix each `undecoded` before saving.
