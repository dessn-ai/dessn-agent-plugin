# General review: findings across pages

A review of no single property ("audit our settings pages", "what feels inconsistent", "critique the onboarding", "polished enough to ship?"), or when no other kind fits. A theme that is one property (colour, type, spacing, a component, contrast) takes that kind file's measure.

## The question and the lens

A decidable question: "Is Acme's settings area ready for the redesign handoff?", "What makes onboarding feel unfinished?" State one lens to judge against in your first update: the product's own system (tokens, components, patterns used elsewhere), a task (can a new user finish setup?) or a standard (WCAG, platform conventions).

Opening value image: the worst finding's evidence as values (a count, two values side by side) or a theme index with counts.

The answer: verdict, and the few themes behind most findings: "Not yet. Three things make it feel unfinished: two form styles, empty states with no next step, and error messages in developer language, all fixable in the shared components."

## Walking the pages

- **Scope list first:** pages and the states that matter (empty, error, loading, long content, permission-limited).
- **Every page in one pass:** a text outline (`page.snapshot`), a picture, and the censuses the lens needs (measuring.md).
- **Compare like with like:** one pattern side by side across pages (headers, primary actions, empty states, forms) shows drift that page by page hides.
- **Read the code behind a suspicious spot** before calling it a bug: it may be a deliberate variant, a flag or mock data.

## Window sizes and content

- **Other window sizes.** Frames stay about 1440 × 900. To measure narrower, open a page, set `Emulation.setDeviceMetricsOverride` (such as 390 × 844, mobile) and run the censuses or `page.snapshot` in the same program: the setting ends with it. Count what breaks: the page scrolling sideways, clipped or overlapping text, controls under 24 px. A row running past its edge isn't always clipped: one built to scroll (computed `overflow-x: auto` or `scroll`, often with `scroll-snap-type` and a hidden scrollbar so the next item peeks) is swiped, and the same classes on other rows say it's the app's way. Say on the board: frames show desktop, narrow findings are emulated.
- **Content that stretches a page.** Long names, other languages, empty, error, loading: set through mock data (dessn-mocks) and frame a state, or list as not checked.

## A finding

**Where** (the frame, the element to point at); **what the person sees**, plainly; **why it matters** (the principle or task it hinders); **evidence** (a value, a count, a comparison frame); **severity** (blocks a task; confuses or slows; polish); **the fix** and its home (a token, a shared component, one page).

Say what works too: the good patterns fix the bad, and problems alone read as a complaint.

## Grouping and ranking

Three to five themes, each headed by a claim ("Empty states leave people with no next step"). Rank themes, and instances within one, by severity, then reach (pages, how often seen); always frame the worst. State the counting rule once ("counted per page, not per instance").

## The beats

- **Opening.** Question, verdict, one number per top theme ("4 of 6 empty states have no action").
- **1 Today.** The scope and what works, in one plate or a few frames.
- **2 What we found.** A note per theme: claim, count, cause, where the fix lives.
- **3 How it looks.** Frames by theme under tier heads naming what's seen. Captions name the finding; one small at fit gets a pointer, a comparison two.
- **4 What to watch out for.** What the lens missed, states not captured, findings that may be intentional (ask).
- **5 What we recommend.** Fixes by what they clear, shared components first, with reach; then ask and steps.

## Caveats

- **A critique of a mock state critiques the mock:** judge the product, not missing data.
- **Absolutes need a search:** "Nothing suggests what the product can do" fails if a subtitle on the page does.
- **Keep the lens:** drifting to personal taste makes findings incomparable.

## Done when

Each theme's worst instance is framed with a pointer; what works sits beside what doesn't.
