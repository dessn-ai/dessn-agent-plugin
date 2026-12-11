# Visible-pixel share

For how much of a page a colour paints: a palette change's ranking, light patches in a dark theme, the old colour left after an edit. It needs `run`, `pageOf` and `sweep` from measuring.md.

## Why pixels

Box areas overstate a colour, as children paint over it (summed boxes once called a page 100% grey where 49% showed). Count the picture's pixels of exactly the colour: only what shows, not the cards, text, borders and images on top.

## The code

`pixels` takes the page's picture as a lossless PNG (`page.screenshot({ png: true })`; a look's JPEG shifts colours) and `PIXELS` counts it in the page: each colour's pixels and who paints them, the colours one colour touches (`meets`), and the pixels at least as light as `bright` (luminance 0 to 1), whatever their colour. Per colour it returns the page share and the elements painting most of it (`paintedBy`: selector, text, box and share).

The page loads the picture by its link in an `<img crossOrigin="anonymous">` (the app's `fetch` may be mocked; an image load isn't), so its bytes never pass through the program: every call's arguments and answer go into the replay log, and one value over 1 MB fails the program with "…is too large to record durably".

```js
const PIXELS = String.raw`async ({ url, colours = [], meets, bright, cell = 24 }) => {
  const img = new Image(); img.crossOrigin = 'anonymous'; img.src = url; await img.decode()
  const bmp = await createImageBitmap(img, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const w = bmp.width, h = bmp.height, ctx = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })
  const scale = w / innerWidth // picture pixels per CSS pixel
  ctx.drawImage(bmp, 0, 0)
  const d = ctx.getImageData(0, 0, w, h).data
  const int = c => { const x = c.replace('#', ''); return parseInt(x.length === 3 ? [...x].map(v => v + v).join('') : x.slice(0, 6), 16) }, hexOf = n => '#' + n.toString(16).padStart(6, '0')
  const want = new Map(colours.map(c => [int(c), { px: 0, cells: new Map() }])), target = meets ? int(meets) : -1, near = new Map()
  const at = (x, y) => { const i = (y * w + x) * 4; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2] }
  const lin = [...Array(256)].map((_, v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), light = { px: 0, cells: new Map() }
  const tally = (row, c, x, y) => {
    row.px++
    // Only solid pixels say who paints them: a lone match is anti-aliasing at a text or border edge.
    if (x + 1 < w && at(x + 1, y) === c && (y + 1 === h || at(x, y + 1) === c)) { const k = Math.floor(x / cell) + ',' + Math.floor(y / cell); if (!row.cells.has(k)) row.cells.set(k, { x, y, px: 0 }); row.cells.get(k).px++ }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y), row = want.get(c)
    if (row) tally(row, c, x, y)
    if (bright !== undefined && 0.2126 * lin[c >> 16] + 0.7152 * lin[(c >> 8) & 255] + 0.0722 * lin[c & 255] >= bright) tally(light, c, x, y)
    if (c === target) for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue
      const n = at(X, Y); if (n !== target) near.set(n, (near.get(n) || 0) + 1)
    }
  }
  // Who paints a pixel: the first element up from the top one whose background shows (an image, or any colour not fully transparent).
  const probe = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
  const shows = css => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = css; probe.fillRect(0, 0, 1, 1); return probe.getImageData(0, 0, 1, 1).data[3] > 0 }
  const painter = (x, y) => {
    for (let el = document.elementFromPoint(x / scale, y / scale); el; el = el.parentElement) {
      const s = getComputedStyle(el)
      if (s.backgroundImage !== 'none' || shows(s.backgroundColor)) return el
    }
    return document.documentElement
  }
  const describe = el => { const r = el.getBoundingClientRect(), cls = [...el.classList].slice(0, 2)
    return { sel: el.tagName.toLowerCase() + (el.id ? '#' + CSS.escape(el.id) : cls.map(c => '.' + CSS.escape(c)).join('')), text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50), rect: [r.x, r.y, r.width, r.height].map(Math.round) } }
  const summary = row => { const by = new Map()
    for (const s of row.cells.values()) { const el = painter(s.x + 0.5, s.y + 0.5); by.set(el, (by.get(el) || 0) + s.px) }
    return { px: row.px, by: [...by].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([el, px]) => ({ ...describe(el), px })) } }
  const out = { w, h, colours: Object.fromEntries(colours.map(c => [c, summary(want.get(int(c)))])) }
  if (bright !== undefined) out.bright = summary(light)
  if (meets) out.near = [...near].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, edges]) => [hexOf(n), edges])
  return out
}`

// The page's screenful as it shows now, counted in the page.
const pixels = async (page, arg = {}) => {
  const shot = await page.screenshot({ png: true })
  if (!shot.screenshotUrl) throw new Error(shot.error?.message ?? shot.note ?? 'no picture')
  const v = await run(page, PIXELS, { ...arg, url: shot.screenshotUrl })
  const bands = [v], w = v.w, h = v.h
  const share = px => +(100 * px / (w * h)).toFixed(2)
  const total = parts => { const by = new Map(); let px = 0
    for (const part of parts) { px += part.px; for (const p of part.by) { const k = p.sel + p.rect, had = by.get(k); if (had) had.px += p.px; else by.set(k, { ...p }) } }
    return { share: share(px), paintedBy: [...by.values()].sort((a, b) => b.px - a.px).slice(0, 6).map(({ px, ...p }) => ({ ...p, share: share(px) })) } }
  const out = { size: [w, bands.reduce((n, b) => n + b.h, 0)], colours: Object.fromEntries((arg.colours ?? []).map(c => [c, total(bands.map(b => b.colours[c]))])) }
  if (arg.bright !== undefined) out.bright = total(bands.map(b => b.bright))
  if (arg.meets) { const near = new Map(); for (const b of bands) for (const [c, n] of b.near) near.set(c, (near.get(c) || 0) + n)
    out.meets = [...near].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([colour, edges]) => ({ colour, edges })) }
  return out
}
```

Colours are hex as `TOKENS` returns them (`'#f4f4f4'`); an `rgb()` string matches nothing.

## Measuring before you place

Today's side through one frame of today's build, the proposed side through the clone carrying the change (the kind file says how to make it). The sides run together, two pages each, no more than two booting in one browser at a time. A page still failing on either side after the sweep's retry is reported rather than losing the pass.

```js
// routes: [{ name, route }]; todayId and cloneId are frame ids; OLD and NEW are hex.
const side = (frameId, arg) => sweep(frameId, routes.map(r => r.route), page => pixels(page, arg), { concurrency: 2 })
const [today, next] = await Promise.all([side(todayId, { colours: [OLD], meets: OLD }), side(cloneId, { colours: [NEW, OLD] })])
return routes.map(({ name, route }, i) => {
  const t = today[i], n = next[i]
  if (t?.ok === false || n?.ok === false) return { name, route, failed: (t?.ok === false ? t : n).error.message }
  return { name, route, size: n.size, today: t.colours[OLD].share, proposed: n.colours[NEW].share, remainder: n.colours[OLD].share,
    where: n.colours[NEW].paintedBy.slice(0, 3), stragglers: n.colours[OLD].paintedBy, meets: t.meets }
})
```

For light patches in a dark theme, measure the dark pages with `{ bright: 0.8 }` and read `bright`.

## Reading the result

Before you rank:
- `size` should be the frame's (1440 × 900 for desktop); otherwise the page isn't at the frame's viewport: open it again.
- Today's and the proposal's shares should agree within about half a point; a bigger gap means the sides differ in more than the change (build, data or route).
- `remainder`: the old colour still showing in the proposal. A few hundredths of a percent inside text or buttons is anti-aliasing; a block with a real share won't follow the token, and its painter says where.
- `paintedBy` names what a caption says ("the canvas", "the upload area") and a selector to point at; check a pointer's `matches` before trusting it.
- `meets` gives the neighbours for a swatch and edge contrast, usually a white surface, a divider and a border (measuring.md names them).

## Limits

- It measures the first screenful; the footnote says so.
- A colour at partial opacity, blended or in a gradient won't match exactly; a dialog's backdrop changes every pixel under it. Check once that a known chip reads back exactly.
- A colour painting few pixels (one button's accent, a link, text) is too small to rank by: count what carries it (measuring.md, sections 4 and 5).
- A tint (`bg-primary/10`, `color-mix`) is a different colour here: count tints in code, listed as "changes too, not in the pixel share".
- A page that hasn't settled (a spinner, an entrance) is counted as it shows: `page.ready({})` or `page.snapshot({ until: { text } })` first.
