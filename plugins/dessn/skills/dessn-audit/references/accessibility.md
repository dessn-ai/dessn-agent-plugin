# Accessibility audit: contrast, text size, focus, targets and names

When accessibility is the question itself (a colour proposal's contrast guardrail is palette-change.md's).

## The question

"Can everyone read and use Acme?" or "Does Acme meet WCAG AA?" Answer with the count, the worst case, the fix that clears most: "Not yet. 14% of the text we measured is below the minimum contrast, most of it one grey used for helper text. Keyboard focus is invisible on 3 of 9 pages."

Stats: share of text characters below minimum; worst contrast, against 4.5 : 1; pages where focus doesn't show.

Opening value image: the worst failing pair, a text-colour chip on its real background with ratio and minimum.

## Evidence

- **Text contrast.** `TEXT` (measuring.md) on every page. Minimums: 4.5 : 1 for body text; 3 : 1 for large text (24 px, or 18.66 px at weight 700); 7 : 1 for AAA. Disabled text is exempt, placeholder text is not.
- **Non-text contrast.** Input borders, meaningful icons and focus rings need 3 : 1 against their neighbour (colours from `TOKENS`, same formula).
- **Text size.** Text under 12 px from the census rows, with where. 12 px is a readability convention, not WCAG: say so.
- **Focus.** Tab through each page: where focus lands and if it shows. No outline and no shadow probably shows nothing: confirm with a picture.

```js
const FOCUS = String.raw`() => {
  const el = document.activeElement
  if (!el || el === document.body) return null
  const s = getComputedStyle(el), r = el.getBoundingClientRect()
  return { tag: el.tagName.toLowerCase(), text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40), rect: [r.x, r.y, r.width, r.height].map(Math.round),
    outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 ? s.outlineWidth + ' ' + s.outlineStyle + ' ' + s.outlineColor : null, shadow: s.boxShadow !== 'none' ? s.boxShadow : null }
}`

const tab = async page => {
  await page.press({ key: 'Tab' })
  return run(page, FOCUS)
}
const stops = []
for (let i = 0; i < 25; i++) stops.push(await tab(page))
return stops
```

- **Target size.** `CENSUS` (measuring.md) on `button, a[href], [role=button], input, select` with `props: ['width', 'height']`. Under 24 × 24 px fails WCAG 2.2 AA (2.5.8) unless: a 24 px circle centred on it overlaps no other target, it sits inline in text, an equivalent control meets the size, or the browser draws it. Check the space before failing it. 44 suits touch.
- **Names.** Controls with no text, label or aria name, mostly icon-only buttons.

```js
const UNNAMED = String.raw`() => [...document.querySelectorAll('button, a[href], [role=button], [role=link], input:not([type=hidden]), select, textarea')]
  .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
  .filter(el => !((el.innerText || '').trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title || (el.labels && el.labels.length) || el.getAttribute('alt') || el.querySelector('img[alt]:not([alt=""]), svg title')))
  .map(el => { const r = el.getBoundingClientRect(); return { tag: el.tagName.toLowerCase(), cls: String(el.getAttribute('class') || '').slice(0, 60), rect: [r.x, r.y, r.width, r.height].map(Math.round) } })`
```

## Ranking and tiers

Rank by failing share of text characters; focus and targets get their own columns, not a mixed score. Tiers name the risk: "Hard to read for many people", "Hard to use without a mouse", "Holds up".

## The beats

- **1 Today.** A plate: each text colour as a chip on its backgrounds, ratio in small print, verdict in words.
- **2 What we found.** Failures by cause (a grey token, a focus style, icon-only buttons), with count and source.
- **3 How it looks.** Frames ranked by failing share, a pointer on each failure the caption names. Focus is a state frame (tab to it, take a state); say so if it loses focus.
- **4 What to watch out for.** What checks can't see: reading order, motion, captions, label quality, text over images.
- **5 What we recommend.** Fixes by failures cleared, with the token or component: "Darken the helper-text grey to about #6B6B6B: clears 11 of 14 failures."

## Caveats

- **Truncate ratios, never round up:** 4.499 fails.
- **Composite translucent colours first:** text at 60% opacity isn't its token's colour.
- **Existing failures are the finding,** not a hedge.

## Done when

Every page has a failing share; focus, targets and names are checked or under "What we didn't check".
