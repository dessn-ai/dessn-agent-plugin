# Mock data API reference

The engine's `mock.*` RPCs as the product agent reaches them: `data`,
`dataRows`, `dataWrite`, `dataWriteBatch` and the `mocks` diagnostic read.
Argument shapes are validated at the worker boundary
(`packages/workspace-worker/src/sandbox/control.ts`, `connectors/sandbox.ts`);
result shapes below come from probe samples against a real Briefs sandbox
(engine 3.0.0-alpha.0, 2026-09-19).

## Call forms

Every method takes one object. The sandbox behind a call is chosen by
`frameId` (canvas programs) or `sandboxId` (Library programs, which a handle
supplies).

Canvas programs, through a frame handle:

```js
const f = await canvas.frame(frameId)
await f.nue.data()                         // or f.nue.data({ query })
await f.nue.dataRows('briefs')             // or f.nue.dataRows({ name: 'briefs' })
await f.nue.dataWrite('briefs', edits)     // or f.nue.dataWrite({ name: 'briefs', edits })
await f.nue.dataWriteBatch(writes, { idempotencyKey })   // or f.nue.dataWriteBatch({ writes, idempotencyKey })
await f.nue.errors({ route: f.route })
await f.nue.mocks({ route: f.route })   // the route's mocks; without a route, the whole app's map
```

Library programs (Sol), through the flat `sandbox.*` forms, which act on the
working sandbox when they name no `sandboxId` (a handle's `sb.*` methods do the same):

```js
await sandbox.data({})                     // or sandbox.data({ query })
await sandbox.dataRows({ name: 'briefs' })
await sandbox.dataWrite({ name: 'briefs', edits })
await sandbox.dataWriteBatch({ writes, idempotencyKey })
await sandbox.mocks({ route })
await sandbox.errors({ route })
```

Calls wait for the compiler to be attached. When it is not, the result is the
readiness facts instead of data, so check for the expected key
(`collections`, `rows`, `boundaries`) before indexing into a result.

## data

`data()` or `data({ query })`

- `query`: optional, non-blank, at most 200 characters; no other keys are
  accepted. Matches case-insensitively on a collection's name, label, type
  name, file and seed-row facets; each hit carries `matchedOn` saying which.

Result:

```
{ collections: [{
    kind: "collection" | "fixture",
    name, exportName,            // the export in the data file
    rows,                        // row count; null for a non-array fixture
    typeName,                    // the row type, or null
    file, line,                  // e.g. "dessn.mocks/data/briefs.briefs.data.mock.ts", 14
    consumedBy: [behaviorId...]  // e.g. ["briefs:list", "briefs:detail", "approvals:send-for-review"]
}] }
```

`kind: "collection"` entries are `mock.data(name, rows)` collections and are
what `dataRows`/`dataWrite` accept. `kind: "fixture"` entries are exported
constants (often in behavior files, `consumedBy: []`) and are read-only here.
Probe size: 220 entries (155 collections, 65 fixtures), about 66 KB.

## dataRows

`dataRows({ name })`

- `name`: a `kind: "collection"` name, 1-4096 characters.

Result:

```
{ ok, name, file, exportName, typeName, label,
  rows: [{ index, text, json?, editable }] }
```

- `index` is the row's current position and the address `dataWrite` uses.
- `json` is the parsed row when it is expressible as JSON; `text` is the row's
  source literal (always present).
- `editable: false` means the row cannot be edited through this API
  (typically because it is not a plain object literal); change the file instead.
- When the collection declares an id field, `dataRows` reports it and `id` in
  edits refers to that field's value. The probe collections (`briefs`,
  `works`, `canvases`, `workflows`) reported none, so writes used `index`.

Probe sizes: `briefs` 8 rows about 27 KB; `works` 20 rows about 62 KB.

## dataWrite

`dataWrite({ name, edits })` with 1-1000 edits. Each edit is an object whose
keys are exactly those listed for its kind; an unknown key or kind is
rejected before dispatch.

| kind           | required keys                          | selects a row by |
| -------------- | -------------------------------------- | ---------------- |
| `append`       | `json`                                 | (adds at end)    |
| `replace`      | `index` or `id`, `json`                | index or id      |
| `replaceField` | `index` or `id`, `fieldPath`, `json`   | index or id      |
| `remove`       | `index` or `id`                        | index or id      |
| `replaceText`  | `index`, `text`                        | index only       |
| `appendText`   | `text`                                 | (adds at end)    |

- Exactly one of `index` or `id` for `replace`, `replaceField`, `remove`.
- `index`: a nonnegative safe integer, the pre-edit position from `dataRows`.
- `id`: a non-empty string (at most 4096 characters) or a finite number, the
  row's idField value as `dataRows` reports it.
- `json`: must be present for `append`, `replace`, `replaceField` (any JSON
  value, including `null`).
- `fieldPath`: non-empty string naming the field to replace (for example
  `status` or `metadata.objective`).
- `text`: non-empty source text, at most 4096 characters, spliced into the
  file literally (`replaceText` swaps one row's source; `appendText` adds
  source after the last row).

Result: `{ ok, ... }`; on rejection `{ ok: false, error }`. `ok: true` means
the file was edited and hot-applied, not that the rendered page changed. A
failed or interrupted response does not establish that the write was rolled
back, so re-read the rows before retrying.

## dataWriteBatch

`dataWriteBatch({ writes, idempotencyKey? })`

- `writes`: 1-50 entries of `{ name, edits }` (only those two keys), each
  `edits` array 1-1000 as above.
- `idempotencyKey`: optional, 1-256 characters. Retry a failed batch with the
  same key and payload; the engine applies it once.

Applied atomically across collections, including collections in different
authored files (a brief in `briefs.briefs.data.mock.ts` plus its canvas in
`canvas.canvases.data.mock.ts`): every file is staged first, then all are
written and admitted in one preparation batch, so the preview reloads once; a
refusal writes nothing and a mid-batch failure restores the files already
written.
Result: `{ ok, ... }` as for `dataWrite`.

## mocks

`mocks({ route? })`

- `route`: a route string (1-2000 characters). Omitting it returns the whole
  app's boundary map, which is larger still; pass the frame's route.

Result:

```
{ route,
  page: { file },                                // e.g. "src/pages/brief-mode/brief-listing.tsx"
  runtime: { rendered, proof, revision, errors, observedAt: { hash, revision }, stale },
  compiling, complete, mocksDir,                 // mocksDir e.g. "dessn.mocks"
  boundaries: [{ kind, label, mocked, behaviorId?, source: { file, line, column } }],
  behaviors:  [{ id, kind, method, match: [pattern...], exportNames, data: [collectionName...], active,
                 source: { file, line, column } }] }
```

- `boundaries[]` are the requests the page's code can make; `label` is
  `METHOD path` (or a full URL for third parties), `source` is the caller.
  `mocked: false` rows have no `behaviorId` and are the TODO list.
- `behaviors[]` are the registered behaviors in play; `data` names the
  collections a behavior reads or writes, which links a request to the rows
  behind it.
- Attribution for wildcard labels can be off (a `GET .../canvas/*` boundary
  attributed to an unrelated behavior in the probe); cross-check with
  `behaviors[].match` and `data`.

Probe sizes: 360-433 boundaries and about 207 behaviors per route, 130-160 KB.

## Size notes

- Program results are truncated at roughly 10k tokens. `data()` (66 KB), a
  20-row `dataRows` (62 KB) and any `mocks` result all exceed that raw; pick
  fields and return a few entries.
- `data()` once per program is enough; keep the collection's `name` and
  `file` from it rather than calling again.

## Examples

Find a collection by the behavior that consumes it:

```js
const f = await canvas.frame(frameId)
const { collections } = await f.nue.data()
const hits = collections
  .filter(c => c.kind === 'collection' && c.consumedBy.some(id => id.startsWith('briefs:')))
  .map(({ name, file, rows, typeName, consumedBy }) => ({ name, file, rows, typeName, consumedBy: consumedBy.slice(0, 4) }))
return hits
```

Append a row shaped like the existing ones:

```js
const f = await canvas.frame(frameId)
const { rows } = await f.nue.dataRows('briefs')
const base = rows[0].json
const result = await f.nue.dataWrite('briefs', [{
  kind: 'append',
  json: { ...base, marketingBriefId: 'brief-winter-drop', name: 'Winter drop', status: 'DRAFT',
          canvasId: 'canvas-winter-drop', deliverableCanvasId: 'canvas-winter-drop' },
}])
return { ok: result.ok, error: result.error, count: rows.length + 1 }
```

Replace one field by index (and re-read to confirm):

```js
const f = await canvas.frame(frameId)
const before = await f.nue.dataRows('briefs')
const index = before.rows.findIndex(r => r.json?.name === 'TF-9 Launch - six EU cities')
const result = await f.nue.dataWrite('briefs', [{ kind: 'replaceField', index, fieldPath: 'status', json: 'COMPLETED' }])
const after = await f.nue.dataRows('briefs')
return { ok: result.ok, error: result.error, status: after.rows[index].json.status }
```
