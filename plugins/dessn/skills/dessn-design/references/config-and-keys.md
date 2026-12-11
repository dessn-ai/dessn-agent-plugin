# Config, env and keys in a frame

The frame's compiler reads `dessn.config.*` (its env, define, alias, rspack and shims) and the app's env files when it starts, and builds their public-prefixed values (NEXT_PUBLIC_, VITE_, PUBLIC_, EXPO_PUBLIC_, REACT_APP_) into the code. Writing one of these files restarts the compiler, and the write's `restart` answer says how it went:

- done: restarted (warm in 20-30 s, a big app's cold start a few minutes); the build and the picture have the new values.
- applied: taken in place, no restart (routes, design fields).
- restarting: old values until it's done (a screenshot meanwhile says so). Nothing more to send.
- failed: it didn't start with the new config (`why`): fix it with another write, or `restore: 'undo'`.

Where a key goes:

- **A browser key** (a map, analytics or payments publishable key the page sends to its provider anyway) is the person's to set, in the frame's `dessn.config.ts` env: ask them for it. That file is Dessn's preview config, left out of a take-home diff, patch or bundle (`left.reference`). Its value is in the page anyone with the link loads, as in production: they limit it to their domains at the provider, or use one made for previews.
- **Never in the app's code**: it would reach the frame's history, the take-home diff and the page. A write that puts a key-like string in a file says so (`keys`: the file and what it looks like, never the value) and where it belongs.
- **A private server value** (a database password, a private API key) has no place in a frame: every config env value reaches the page, and the preview runs on sample data and stand-ins. Where the app truly needs one, the person adds it to the project's environment in Dessn.
- **Reads show a key as `[redacted: <kind>]`**, to everyone: in `dessn.config.*` each key-like value, in an env file each value without a public prefix. Writing the placeholder line back as read keeps the value (`kept` names the lines); to replace one, put the line as read in `oldString` and the new value in `newString`. A placeholder whose line is gone or renamed is refused, and nothing is written.
