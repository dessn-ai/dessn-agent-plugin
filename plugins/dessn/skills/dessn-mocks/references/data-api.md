# Mock data API reference

The engine's mock RPCs, validated at the worker (sandbox/control.ts); samples from a Briefs sandbox.

## Call forms

One object per call (or the name first: `f.nue.dataRows('briefs')`); frameId or sandboxId picks the sandbox. On a frame (`const f = await canvas.frame(frameId)`): f.nue.data({ query? }), dataRows({ name }), dataWrite({ name, edits }), dataWriteBatch({ writes, idempotencyKey }), errors({ route }), mocks({ route }) (without a route, the whole app's map). Library (Sol): the same on sandbox, the working sandbox unless a sandboxId is named.

Calls wait for the compiler; unattached, they return readiness facts: check collections, rows or boundaries.

## data

query: optional, non-blank, at most 200 characters, the only key; case-insensitive on name, label, type name, file and seed-row facets (matchedOn says which).

```
{ collections: [{
    kind: "collection" | "fixture",
    name, exportName,            // the export in the data file
    rows,                        // row count; null for a non-array fixture
    typeName,                    // the row type, or null
    file, line,                  // e.g. "dessn.mocks/data/briefs.briefs.data.mock.ts", 14
    consumedBy: [behaviorId...]  // e.g. ["briefs:list", "briefs:detail"]
}] }
```

collection: a mock.data one, which dataRows and dataWrite take; fixture: an exported constant (often a behavior file's), read-only.

## dataRows

name: a collection's, 1-4096 characters. Answers { ok, name, file, exportName, typeName, label, rows: [{ index, text, json?, editable }] }: index the current position, dataWrite's address; text the source literal; json the parsed row if JSON can express it. editable: false (not a plain object literal): edit the file. A declared id field is reported; an edit's id is its value.

## dataWrite

dataWrite({ name, edits }): 1-1000 edits, each exactly its kind's keys (else rejected before dispatch): append (json) and appendText (text) add at the end; replace (json), replaceField (fieldPath, e.g. metadata.objective, and json) and remove take an index or id; replaceText takes index and text. index: the pre-edit position. id: a non-empty string (up to 4096) or finite number, the idField value. json: any JSON, null too. text: non-empty source (up to 4096) spliced in literally.

ok: true is the file edited and hot-applied, not the page changed; ok false carries an error. A failed or interrupted call may not have rolled back: re-read before retrying.

## dataWriteBatch

writes: 1-50 { name, edits }; idempotencyKey (optional, 1-256): a same-key, same-payload retry applies once. Atomic across collections and files, one reload; a refusal writes nothing, a mid-batch failure restores what was written.

## mocks

route (1-2000 characters); without it, the whole app's larger map.

```
{ route, page: { file }, compiling, complete, mocksDir,
  runtime: { rendered, proof, revision, errors, observedAt: { hash, revision }, stale },
  boundaries: [{ kind, label, mocked, behaviorId?, source: { file, line, column } }],
  behaviors:  [{ id, kind, method, match: [pattern...], exportNames, data: [collectionName...], active, source }] }
```

boundaries[]: the page code's requests (label METHOD path or a third party's URL; source the caller); mocked: false, without behaviorId, is the TODO list. behaviors[].data: the collections each reads or writes. Wildcard labels can be misattributed: cross-check behaviors[].match and data.

## Size notes

Probe: data() 220 entries, 66 KB; dataRows 8 rows 27 KB, 20 rows 62 KB; mocks 360-433 boundaries, about 207 behaviors, 130-160 KB a route. Pick fields under the ~10k-token result. One data() a program; keep name and file.

## Examples

Appending a row like the others: SKILL.md, "Worked example". A field replaced by index, then re-read:

```js
const before = await f.nue.dataRows('briefs')
const index = before.rows.findIndex(r => r.json?.name === 'TF-9 Launch - six EU cities')
const result = await f.nue.dataWrite('briefs', [{ kind: 'replaceField', index, fieldPath: 'status', json: 'COMPLETED' }])
const after = await f.nue.dataRows('briefs')
return { ok: result.ok, error: result.error, status: after.rows[index].json.status }
```
