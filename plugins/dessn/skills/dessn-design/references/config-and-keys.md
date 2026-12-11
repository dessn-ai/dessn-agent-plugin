# Config, env and keys in a frame


`dessn.config.*` (its `env`, `define`, `alias`, `rspack`, `shims`, …) and the `.env*` files are read when the frame's compiler starts, which builds `env`, `define` and the `.env*` public keys (`NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*`, `EXPO_PUBLIC_*`, `REACT_APP_*`) into the code. A write of one restarts the compiler; its answer waits and says what happened in `restart` (`state`, `ms`, `said`):

- `done`: restarted (warm about 20-30 s, cold on a big app a few minutes); `build`, `builds` and the picture have the new values.
- `applied`: taken in place, no restart (routes, design fields).
- `restarting`: old values until done (a screenshot meanwhile says so; one ~30 s later shows the restarted app). Nothing else to send.
- `failed`: it did not start with the new config (`why`): fix it with another write, or `restore: 'undo'`.

Where a key goes:

- **A browser key** (a map, analytics or payments publishable key the page sends to its provider anyway) is the person's to set, in the frame's `dessn.config.ts` `env`: ask them for it rather than looking for one. That file is Dessn's preview config: a take-home diff, patch or bundle leaves it out (`left.reference`), so it never lands in their repository. Its value is in the page anyone with the preview or share link loads, as a public key is in production: they restrict it to their domains at its provider, or use one made for previews.
- **Not in the app's code**: a key there reaches the frame's history, the take-home diff and the page. A write putting a key-looking string in a file says so (`keys`: the file and what it looks like, never the value) and where it belongs.
- **A private value the server must keep** (a database password, a private API key) has no place in a frame: every `dessn.config` `env` value reaches the page, and the preview runs on sample data and stand-ins (`dessn.mocks/`, `codemode.describe()` in a program). Where the app truly needs one, the person gives it to the project's environment in Dessn (setup asks): out of git, and out of the page unless public-prefixed.
- **Reads show a key as `[redacted: <kind>]`**, to everyone: in `dessn.config.*` each key-like value; in an env file a read answers (`.env.example`) each value whose name is not public-prefixed. Writing the placeholder back (a whole-file write of the read, or an edit whose `oldString` and `newString` hold the line as read) keeps the value (`kept` names lines). To replace one, the line as read in `oldString`, the new value in `newString`. A placeholder whose line is gone or renamed is refused, nothing written.
