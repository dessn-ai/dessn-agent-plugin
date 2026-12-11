# Mock data API reference

The engine's `mock.*` RPCs, validated at the worker (`sandbox/control.ts`); samples from a Briefs sandbox.

## Call forms

One object per call; `frameId` or `sandboxId` picks the sandbox.

```js
const f = await canvas.frame(frameId)
await f.nue.data()                         // or f.nue.data({ query })
await f.nue.dataRows('briefs')             // or f.nue.dataRows({ name: 'briefs' })
await f.nue.dataWrite('briefs', edits)     // or f.nue.dataWrite({ name: 'briefs', edits })
await f.nue.dataWriteBatch(writes, { idempotencyKey })   // or f.nue.dataWriteBatch({ writes, idempotencyKey })
await f.nue.errors({ route: f.route })
await f.nue.mocks({ route: f.route })   // the route's mocks; without a route, the whole app's map
```

Library (Sol): the working sandbox unless a `sandboxId` is named (`sb.*` alike):

```js
await sandbox.data({})                     // or sandbox.data({ query })
await sandbox.dataRows({ name: 'briefs' })
await sandbox.dataWrite({ name: 'briefs', edits })
await sandbox.dataWriteBatch({ writes, idempotencyKey })
await sandbox.mocks({ route })
await sandbox.errors({ route })
```

Calls wait for the compiler; unattached, they return readiness facts: check `collections`, `rows` or `boundaries`.

## data

`query`: optional, non-blank, ≤200 characters, the only key; case-insensitive on name, label, type name, file and seed-row facets (`matchedOn` says which).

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

`collection`: a `mock.data` one, which `dataRows`/`dataWrite` take; `fixture`: an exported constant (often a behavior file's, `consumedBy: []`), read-only.

## dataRows

`name`: a collection's, 1-4096 characters.

```
{ ok, name, file, exportName, typeName, label,
  rows: [{ index, text, json?, editable }] }
```

`index`: current position, `dataWrite`'s address; `text`: source literal (always); `json`: the parsed row if JSON can express it. `editable: false` (not a plain object literal): edit the file. A declared id field is reported; an edit's `id` is its value.

## dataWrite

`dataWrite({ name, edits })`: 1-1000 edits, each exactly its kind's keys (else rejected before dispatch): `append` `json` and `appendText` `text` add at the end; `replace` `json`, `replaceField` `fieldPath` + `json` and `remove` take one of `index`/`id`; `replaceText` `index` + `text`. `index`: nonnegative safe integer, the pre-edit position. `id`: non-empty string (≤4096) or finite number, the idField value. `json`: any JSON, `null` too. `fieldPath`: e.g. `metadata.objective`. `text`: non-empty source (≤4096) spliced in literally (`replaceText` swaps a row's, `appendText` adds after the last).

`{ ok, ... }` / `{ ok: false, error }`; `ok: true` is the file edited and hot-applied, not the page changed. A failed or interrupted call may not have rolled back: re-read before retrying.

## dataWriteBatch

`writes`: 1-50 `{ name, edits }` (only those keys); `idempotencyKey?` (1-256): a same-key, same-payload retry applies once. Atomic across collections and files: staged, then written and admitted together, one reload; a refusal writes nothing, a mid-batch failure restores what was written.

## mocks

`route` (1-2000 characters); without it, the whole app's larger map.

```
{ route,
  page: { file },                                // e.g. "src/pages/brief-mode/brief-listing.tsx"
  runtime: { rendered, proof, revision, errors, observedAt: { hash, revision }, stale },
  compiling, complete, mocksDir,                 // mocksDir e.g. "dessn.mocks"
  boundaries: [{ kind, label, mocked, behaviorId?, source: { file, line, column } }],
  behaviors:  [{ id, kind, method, match: [pattern...], exportNames, data: [collectionName...], active,
                 source: { file, line, column } }] }
```

`boundaries[]`: the page code's requests (`label` `METHOD path` or a third party's URL; `source` the caller); `mocked: false`, without `behaviorId`, is the TODO list. `behaviors[].data`: the collections each reads or writes. Wildcard labels can be misattributed: cross-check `behaviors[].match` and `data`.

## Size notes

Probe: `data()` 220 entries (155 collections, 65 fixtures), 66 KB; `dataRows` 8 rows 27 KB, 20 rows 62 KB; `mocks` 360-433 boundaries, about 207 behaviors, 130-160 KB a route. Pick fields under the ~10k-token result. One `data()` a program; keep `name` and `file`.

## Examples

By the behavior that consumes it:

```js
const f = await canvas.frame(frameId)
const { collections } = await f.nue.data()
const hits = collections
  .filter(c => c.kind === 'collection' && c.consumedBy.some(id => id.startsWith('briefs:')))
  .map(({ name, file, rows, typeName, consumedBy }) => ({ name, file, rows, typeName, consumedBy: consumedBy.slice(0, 4) }))
return hits
```

Append a row like the others:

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

Replace a field by index, then re-read:

```js
const f = await canvas.frame(frameId)
const before = await f.nue.dataRows('briefs')
const index = before.rows.findIndex(r => r.json?.name === 'TF-9 Launch - six EU cities')
const result = await f.nue.dataWrite('briefs', [{ kind: 'replaceField', index, fieldPath: 'status', json: 'COMPLETED' }])
const after = await f.nue.dataRows('briefs')
return { ok: result.ok, error: result.error, status: after.rows[index].json.status }
```
