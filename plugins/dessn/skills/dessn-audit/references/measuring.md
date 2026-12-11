# Measuring for audits

An audit board's numbers; visible-pixel share is in pixels.md. The page functions ran in Chrome with these call shapes: paste the constants you need into a program and call them as shown.

## 1. Before you measure

SKILL.md section 3's rules, in a program:
- **Measure before you arrange.** Measure each route through the frame you build from with `sweep(frameId, routes, fn)` (section 2), rank, then place frames. A sweep loads two pages at a time, closes each when done, and retries once a route whose page or browser was lost. Its pages hold only the preview login, not one or a setting made in the frame's page: set it up in `fn`.
- **Measure by role.** A surface by visible-pixel share (pixels.md); text, links, icons and buttons by counts and contrast (sections 4 and 5).
- **Inputs.** Frame ids, the app's routes, colours as hex as `TOKENS` returns them.
- **Reduce in the program.** A program's answer holds about 40,000 characters. Merge the pages' rows there and return what the board quotes; the opening, captions and tables quote those same rows.
- **One failing page shouldn't lose the pass.** A sweep answers a failed route `{ ok: false, error }` and goes on; list it under "What we didn't check".
- **Emulation lasts one program.** An `Emulation.*` setting ends with the program that set it.

## 2. Running code in a page

A page function is source text; `run` passes it one JSON argument and returns its value. `page.evaluate` takes up to 64,000 characters.

```js
const run = async (page, fn, arg) => {
  const r = await page.evaluate({ expression: '(' + fn + ')(' + JSON.stringify(arg ?? {}) + ')' })
  if (r.ok === false) throw new Error(r.error.message)
  return r.value
}
// A frame's own page, or one route of it.
const pageOf = async (frameId, route) => {
  const f = await canvas.frame(frameId), page = await f.preview.open(route ? { route } : {})
  if (page.ok === false) throw new Error(frameId + ' ' + (route ?? '') + ': ' + page.error.message)
  const ready = await page.ready({})
  if (ready.ok === false) throw new Error(frameId + ' ' + (route ?? '') + ': ' + ready.reason)
  return page
}
// Routes of one frame, two pages at a time: each answers fn(page, route), or { ok: false, error } if its page
// didn't open or get ready, or fn threw. Use the page only inside fn.
const sweep = async (frameId, routes, fn, options) => (await canvas.frame(frameId)).preview.sweep(routes, async (page, route) => {
  if (page.ok === false) throw new Error(route + ': ' + page.error.message)
  return fn(page, route)
}, options)
```

## 3. Token values and which source wins

**First find how this product writes tokens,** and search in that form (a wrong form counts zero): CSS variables (`--surface: #F4F4F4`), a Tailwind config (`colors.gray[50]`), a JS theme (MUI's `palette.primary.main`, Chakra, styled-components) or SCSS (`$gray-50`).

A shared UI library, theme provider or CSS-in-JS runtime can inject its own copy after the app's file, and win. `TOKENS` resolves CSS variables where they render (`scope`, a selector, for a theme on a wrapper): the raw value, in any format, and the sRGB hex it paints. `DECLARED` lists every stylesheet rule setting a variable, in cascade order, and the winner; with equal selectors, the last rule wins. For a JS theme, read the value off an element using it (`getComputedStyle`).

```js
const TOKENS = String.raw`({ names, scope }) => {
  const host = (scope && document.querySelector(scope)) || document.body
  const probe = host.appendChild(document.createElement('i')), paint = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
  const out = {}
  for (const name of names) {
    const raw = getComputedStyle(probe).getPropertyValue(name).trim()
    if (!raw) { out[name] = null; continue }
    probe.style.backgroundColor = 'var(' + name + ')'
    paint.clearRect(0, 0, 1, 1); paint.fillStyle = getComputedStyle(probe).backgroundColor; paint.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data
    out[name] = { raw, hex: '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''), alpha: +(a / 255).toFixed(2) }
  }
  probe.remove()
  return out
}`

const DECLARED = String.raw`(name) => {
  const rows = [], owners = [...document.querySelectorAll('style, link[rel=stylesheet]')]
  const walk = (rules, from) => { for (const r of rules) { const v = r.style && r.style.getPropertyValue(name); if (v) rows.push({ from, selector: r.selectorText, value: v.trim() }); if (r.cssRules) walk(r.cssRules, from) } }
  for (const sheet of [...document.styleSheets, ...(document.adoptedStyleSheets || [])]) {
    const from = sheet.href || (sheet.ownerNode ? sheet.ownerNode.tagName.toLowerCase() + ' #' + owners.indexOf(sheet.ownerNode) : 'adopted')
    try { walk(sheet.cssRules, from) } catch { rows.push({ from, unreadable: true }) }
  }
  const inline = document.documentElement.style.getPropertyValue(name)
  if (inline) rows.push({ from: 'html style attribute', value: inline.trim() })
  return { wins: getComputedStyle(document.documentElement).getPropertyValue(name).trim(), declared: rows }
}`

const page = await pageOf(frameId)
return { values: await run(page, TOKENS, { names: ['--surface', '--text-muted'] }), declared: await run(page, DECLARED, '--surface') }
```

Two sources declaring a variable is a risk to name: which ships? Edit the value in a cloned sandbox and see whether the resolved value moves. Also search the product's own packages for a copy no app file shows (section 7).

**Naming colours.** `meets` (pixels.md) and the text census return hex: match it to the surface and line aliases `TOKENS` resolves, call it by its plain role ("white", "divider", "border") with the token in small print, and draw its chip with that token, not the hex.

## 4. Contrast and the text census

WCAG 2.x contrast: composite a translucent colour over what is behind it, linearize each channel, take the luminance `L = 0.2126 R + 0.7152 G + 0.0722 B`, then `(L lighter + 0.05) / (L darker + 0.05)`. The minimums:
- 4.5 : 1 for body text;
- 3 : 1 for large text (24 px, or 18.66 px at weight 700);
- 3 : 1 for what identifies a control or state: input borders, focus rings, icons that carry meaning (decorative dividers and disabled text are exempt);
- 7 : 1 for "passes easily" (AAA).

`TEXT` finds each visible text run's background (ancestors' colours composited until one is opaque) and its contrast, grouping runs by colour, background, size and weight with a character count, an example, family and line height. `failingShare`: the share of characters below their minimum. Text over an image or gradient comes back as such: judge it from the picture, and say so. `by: 'type'` groups by size, weight, family and line height, without colours. `viewportOnly` (default) keeps the first screenful: say so in the footnote, or pass `false`.

```js
const TEXT = String.raw`({ within = 'body', viewportOnly = true, by = 'colour', limit = 40 } = {}) => {
  const paint = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
  const rgba = css => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = css; paint.fillRect(0, 0, 1, 1); const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255] }
  const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3]))
  const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
  const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
  const behind = el => {
    const layers = []
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (s.backgroundImage !== 'none') return null
      const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] >= 1) break
    }
    return layers.reverse().reduce((under, top) => over(top, under), [255, 255, 255])
  }
  const groups = new Map(), root = document.querySelector(within) || document.body
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let total = 0
  for (let node; (node = walker.nextNode());) {
    const text = node.textContent.trim(), el = node.parentElement
    if (!text || !el) continue
    const s = getComputedStyle(el), range = document.createRange(); range.selectNodeContents(node)
    const r = range.getBoundingClientRect()
    if (!r.width || !r.height || s.visibility === 'hidden' || +s.opacity === 0) continue
    if (viewportOnly && (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth)) continue
    const size = parseFloat(s.fontSize), weight = +s.fontWeight, family = s.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, ''), lineHeight = s.lineHeight
    const example = text.slice(0, 40), rect = [r.x, r.y, r.width, r.height].map(Math.round)
    let key, row
    if (by === 'type') { key = [size, weight, family, lineHeight].join('|'); row = groups.get(key) || { size, weight, family, lineHeight, chars: 0, example, rect } }
    else {
      const bg = behind(el), fg = rgba(s.color), large = size >= 24 || (size >= 18.66 && weight >= 700)
      const shown = bg && over(fg, bg), cr = bg ? Math.floor(ratio(shown, bg) * 100) / 100 : null
      key = [hex(fg), bg ? hex(bg) : 'image', size, weight].join('|')
      row = groups.get(key) || { fg: hex(fg), bg: bg ? hex(bg) : 'over an image or gradient', size, weight, family, lineHeight, ratio: cr, needs: large ? 3 : 4.5, exempt: !!el.closest(':disabled, [aria-disabled="true"]'), chars: 0, example, rect }
    }
    row.chars += text.length; total += text.length; groups.set(key, row)
  }
  const rows = [...groups.values()].sort((a, b) => b.chars - a.chars)
  const failing = rows.filter(r => r.ratio != null && !r.exempt && r.ratio < r.needs)
  return { chars: total, groups: rows.length, failingShare: total ? +(100 * failing.reduce((n, r) => n + r.chars, 0) / total).toFixed(1) : 0, failing: failing.slice(0, limit), rows: rows.slice(0, limit) }
}`

// Every screen, reduced to what the board quotes: each screen's failing share and worst rows, and the groups merged across screens.
const results = await sweep(frameId, routes.map(r => r.route), page => run(page, TEXT, {}))
const screens = routes.map((r, i) => results[i]?.ok === false ? { ...r, failed: results[i].error.message } : { ...r, ...results[i] })
const merged = new Map()
for (const s of screens) for (const row of s.rows ?? []) { const k = [row.fg, row.bg, row.size, row.weight].join('|'), m = merged.get(k) || { ...row, chars: 0, screens: 0 }; m.chars += row.chars; m.screens++; merged.set(k, m) }
return { screens: screens.map(s => s.failed ? s : { name: s.name, chars: s.chars, failingShare: s.failingShare, worst: s.failing.slice(0, 5) }),
  groups: [...merged.values()].sort((a, b) => b.chars - a.chars).slice(0, 40) }
```

For a proposed colour, compute before and after ratios in the program, from `TOKENS` values resolved in the proposed frame. Name what crosses from pass to fail; what already fails is an existing issue.

## 5. Component census

`CENSUS` groups the elements a selector matches by the computed values you name: one group per variant. `height` and `width` are rendered size, any other name a CSS property. `shared` is a selector the shared component always carries (a class or data attribute from its source); each row's `shared` counts its elements with it.

```js
const CENSUS = String.raw`({ selector, props, shared }) => {
  const groups = new Map()
  for (const el of document.querySelectorAll(selector)) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    if (!r.width || !r.height || s.visibility === 'hidden') continue
    const values = props.map(p => p === 'height' ? Math.round(r.height) + 'px' : p === 'width' ? Math.round(r.width) + 'px' : s.getPropertyValue(p))
    const key = values.join(' | ')
    const row = groups.get(key) || { values: Object.fromEntries(props.map((p, i) => [p, values[i]])), count: 0, shared: 0, examples: [] }
    row.count++
    if (shared && el.matches(shared)) row.shared++
    if (row.examples.length < 3) row.examples.push({ tag: el.tagName.toLowerCase(), text: (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40), rect: [r.x, r.y, r.width, r.height].map(Math.round) })
    groups.set(key, row)
  }
  return [...groups.values()].sort((a, b) => b.count - a.count)
}`

const props = ['height', 'border-radius', 'padding-left', 'font-size', 'font-weight', 'background-color', 'color', 'border-top-color']
return sweep(frameId, routes.map(r => r.route), page => run(page, CENSUS, { selector: 'button, [role=button], a[class*=btn], input[type=submit]', props, shared: '[data-slot=button]' }))
```

Merge the pages' rows by `values` in the program. Values 1 px apart are often one variant (a border, or zoom): check before calling them two. Say what the selector caught and left out.

## 6. Describing a colour

OKLCH: L is lightness (0–1), C chroma (0 is pure grey; a small C is a tint or "warmth"), H hue in degrees. ΔE in OKLab is how different two colours are: about 0.005 shows only beside the old colour, under about 0.01 is a near match. Plain words in the sentence ("a touch lighter and slightly yellow"), the numbers in a footnote.

```js
const oklch = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360, lab: [L, A, B] }
}
const deltaE = (a, b) => Math.hypot(...oklch(a).lab.map((v, i) => v - oklch(b).lab[i]))
```

## 7. Counts in code

Count lines and files in each form the codebase writes a token (section 3), without tests, stories, node_modules and the token files (say so in the footnote). `rg` searches from the app's root, skipping what `.gitignore` skips. It exits 1 when nothing matches; exit 2 is an error (a missing folder) and must not read as zero.

```js
const f = await canvas.frame(frameId)
const NOT = `-g '!node_modules' -g '!*.{test,spec,stories}.*'`
const count = async (pattern, exclude = '') => {
  const r = await f.bash(`rg -c -i ${NOT} ${exclude} -e '${pattern}' .`)
  if (r.exitCode > 1 && !r.stdout.trim()) throw new Error('rg: ' + (r.stderr || 'exit ' + r.exitCode))
  const files = r.stdout.trim().split('\n').filter(Boolean)
  return { lines: files.reduce((n, row) => n + Number(row.split(':').pop()), 0), files: files.length }
}
const END = '([^A-Za-z0-9_/-]|$)'   // a tint (bg-x/10) is its own form
// Tailwind and CSS variables; for a JS theme, search its path instead, e.g. `palette\\.primary\\.main|theme\\.colors\\.primary`.
const forms = alias => ({
  utilities: `(^|[^A-Za-z0-9_-])(bg|text|border|ring|fill|stroke|outline|divide|from|via|to|shadow|accent|caret|decoration|placeholder)-${alias}${END}`,
  hover: `hover:(bg|text|border)-${alias}${END}`,
  tints: `(bg|text|border|ring|fill|stroke|outline|divide|from|via|to)-${alias}/`,
  variable: `var\\(--${alias}\\)`,
})
// The value written straight into code: 6- and 8-digit hex, 3-digit when it has one, and rgb().
const copies = hex => {
  const h = hex.slice(1).toLowerCase(), [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
  const short = h[0] === h[1] && h[2] === h[3] && h[4] === h[5] ? `|#${h[0]}${h[2]}${h[4]}([^0-9a-f]|$)` : ''
  return `#${h}([^0-9a-f]|$)|#${h}ff([^0-9a-f]|$)${short}|rgba?\\(\\s*${r}[\\s,]+${g}[\\s,]+${b}([^0-9]|$)`
}
const skip = `-g '!src/styles/tokens.css'`   // your token files
const uses = {}
for (const alias of aliases) uses[alias] = Object.fromEntries(await Promise.all(Object.entries(forms(alias)).map(async ([form, p]) => [form, await count(p, skip)])))
const where = await f.bash(`rg -n -i ${NOT} ${skip} -e '${copies(OLD)}' .`)
return { uses, hardCoded: await count(copies(OLD), skip), where: where.stdout.slice(0, 3000), newAlready: await count(copies(NEW)) }
```

- **Every alias first.** Each variable resolving to the value, through aliases of aliases, in each theme block (light and dark can differ).
- **Shared class constants, one hop.** A class string in a shared file reaches every component using it: count those too ("10 lines, which reach all 393 secondary buttons").
- **Config and packages.** Palette entries in a Tailwind or theme config; the product's own packages under node_modules (`rg -l -i` on their dist), where a runtime copy shows up.
- **Near matches.** A proposed value may already exist, or nearly: pull each hex from the palette configs (`rg -o -i '#[0-9a-f]{6}'`) and keep those within ΔE 0.01 of the new value (section 6).
- **Theme escapes.** Components forced into one theme: a `data-theme="light"` wrapper, a `.light` class inside dark, or a prop that turns theming off.

## 8. Reporting a number

- **Round so a fail never reads as a pass.** Truncate contrast to two decimals (4.499 is "4.49 : 1", a fail). Shares of 10% or more whole, under 10% to one decimal.
- **A yardstick in the sentence** ("no other page we compared has more", "of the 122 buttons we measured on 12 pages"), the method once in a footnote under the index or plate, the scope beside the claim (writing.md).
