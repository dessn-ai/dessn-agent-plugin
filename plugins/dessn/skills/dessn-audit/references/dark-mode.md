# Theme audit: does dark mode (or another theme) hold up?

Whether a theme (dark, high contrast, a second brand) holds up across the product, or a new theme. One new colour is palette-change.md; one that must also hold in dark reads both. Code: measuring.md.

## The question

"Where does Acme's dark mode break?" Answer with the count, then what breaks, then why: "Mostly. Five of eight pages read well in dark; two keep bright light-mode panels and one has hard-to-read text. Three causes, the biggest one setting."

Stats: pages that hold up, of the scope; the worst text contrast, against 4.5 : 1; the causes, with the largest one's count.

Opening value image: the failing text colour as a chip on its real dark background with its ratio, or the fall-through tokens as chips on the dark surface.

## How the theme switches

Find the mechanism first: it decides how a frame shows dark.
- **A class or attribute on html or body** (`.dark`, `data-theme`), usually set by a toggle stored in localStorage, a cookie or the user's settings.
- **The OS setting** (`prefers-color-scheme`), read by CSS or a framework: Tailwind's `dark:` follows the OS unless its config sets a class or selector strategy.
- **A JS theme provider**: a component library's, or CSS-in-JS themes.

They can disagree (app tokens by class, a library's `dark:` by the OS): then check both. Probe a page:

```js
const THEME = String.raw`() => ({ html: document.documentElement.className, attrs: [...document.documentElement.attributes].filter(a => a.name !== 'class').map(a => a.name + '=' + a.value),
  stored: (() => { try { return Object.fromEntries(Object.keys(localStorage).filter(k => /theme|mode|dark|appearance|scheme/i.test(k)).map(k => [k, localStorage.getItem(k)])) } catch { return 'unreadable' } })(),
  osDark: matchMedia('(prefers-color-scheme: dark)').matches, colorScheme: getComputedStyle(document.documentElement).colorScheme,
  surface: getComputedStyle(document.body).backgroundColor,
  // the OS path: how many rules sit under prefers-color-scheme: dark (a stylesheet of another origin can't be read and is skipped)
  osRules: [...document.styleSheets].reduce((n, sheet) => { try { const walk = rules => [...rules].reduce((m, r) => m + (r.media && /prefers-color-scheme:\s*dark/.test(r.media.mediaText) ? r.cssRules.length : r.cssRules ? walk(r.cssRules) : 0), 0); return n + walk(sheet.cssRules) } catch { return n } }, 0) })`
return run(page, THEME)
```

Use the app's own switch: set the stored key or the setting in the data (not a click script), reload, take a state and explodeState it, keeping its light partner's build and data. Look before ranking: a frame that lost the theme shows light, and two light frames prove nothing.

**When dark follows only the OS** (`osRules` above 0, no class or attribute switch), a program's page can't be told the OS is dark, nor can a state token carry it. Frame dark from a clone with a preview-only change forcing it (Tailwind's dark variant as a class on html, or the `prefers-color-scheme: dark` rules under a class); say so beside the claims it affects, and make removing it a step in section 5.

## Evidence

1. **Token pairs.** Each semantic colour's light and dark values with each theme on (`TOKENS`), and the aliases with no dark value: the Today plate, chips on the dark surface (on the canvas grey they misread).
2. **Text contrast in dark.** `TEXT` on each page, theme on, against effective backgrounds through transparency; in light too, so a failure already there is named as existing.
3. **Light leaks.** `pixels(page, { bright: 0.8 })` (pixels.md): the share of pixels at least that light and what paints them. White text, a bright primary button or a photo is by design: read the painters before calling a leak.
4. **Causes,** each counted with file:line: colours written straight into the code; components locked to light (a theme prop, a `data-theme="light"` or `.light` wrapper); portals outside the themed root (menus, dialogs, toasts, tooltips); third-party widgets and their theme providers; per-item colours picked for light (tags, avatars, chart series); images, logos and illustrations with white baked in; native controls without `color-scheme: dark` (scrollbars, date pickers, selects); borders, elevation and focus rings tuned for light.
5. **States.** Leaks hide in menus, dialogs, toasts and focus rings: frame them or list them as unchecked.

## Proposing a new theme

Build it in a clone as palette-change.md does (add the theme block, map every alias, switch it on), then run this file's checks: today beside the new theme, palette-change.md's beats, these measures.

## Ranking and tiers

Rank by the share of text characters below their minimum (the main risk), light-leak area as a column, or the reverse; never switch measures partway, not even in a headline.

Tiers: "Text is hard to read", "Bright light-mode patches remain", "Reads well in dark". Always frame the worst page, even when its cause is known.

## The beats

- **1 Today.** How dark mode works in one sentence ("A switch in settings adds a dark class to the page; some older pages follow the computer's setting instead"), and the token-pairs plate.
- **2 What we found.** A note per cause: count ("12 places write white straight into the code"), where it shows (pair numbers), source.
- **3 How it looks.** Light and dark pairs, ranked, caption heads carrying the measure ("03 Reports 16% of text too faint"). Point at each leak and each failing text small at fit.
- **4 What to watch out for.** OS against toggle, states not captured, images, anything called handled.
- **5 What we recommend.** Fixes from the causes, smallest first (tokens with no dark value, locked components, per-item colours), each with what it clears ("fixes 9 of the 14 failing texts").

## Caveats

- **"Already handled" needs a render or a search.** A board once dropped its worst page as handled.
- **"Goes dark cleanly" must match the page's numbers:** not with 13% of its text failing.
- **A pair differs only in theme:** same route, data and build.
- **Name the switch used** (toggle or OS) beside the claim it affects.

## Done when

- Mechanism stated; every page in scope framed or under "What we didn't check"; one measure ranks, in every caption head; no head claims more than its pages show.
