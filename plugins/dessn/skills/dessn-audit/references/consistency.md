# Consistency audit: one component or pattern across pages

For whether one component or pattern is consistent across the product: buttons, inputs, selects, cards, tables, tabs, badges, icons, empty states, page headers. A component's own type and padding belong here; type or spacing as a whole is type-scale.md's or spacing.md's.

## The question

"Are Acme's buttons consistent?" The answer: variants found against those defined, where the strays are, and whether they're the shared component or one-off code: "Mostly. The shared button covers 90 of the 122 buttons we measured on 12 pages, in the four sizes it defines. The other 32 are hand-built in six more variants, most of them on the billing pages."

Stats: share of instances that are the shared component; variants found against defined; the worst page's count.

Opening value image: the variant row (the plate's rows), the system's own first.

## The yardstick

The system's definition: the shared component's source (size and variant maps, class lists) and its tokens (heights, radius, weights). Without one, the most common variant is the norm; say so on the board.

## Census

- **Every instance on every page in one pass:** `CENSUS` with a selector for the component and its look-alikes. For buttons: `button, [role=button], a[class*=btn], input[type=submit]`, plus the product's own button classes.
- **Record what makes a variant:** computed height, radius, horizontal padding, font size and weight, fill, text colour, border.
- **Mark the shared component:** pass as `shared` a class or data attribute its source always sets.
- **In code, count shared uses against hand-built,** such as `<Button` lines against a raw `<button` with its own classes (measuring.md, "Counts in code").
- **The denominator goes on the board,** not only the chat: what counted, what didn't (nav tabs, list rows, icon-only controls), how many pages.
- **Cluster the rows.** Identical values are one variant. Values 1 px apart are often one variant: check before calling them two.
- **Compare colours as resolved hex.** Near-identical blacks or blues are a finding, even in a size ask.
- **Decide on separate kits.** A second kit inside the product (an admin area, an editor's small controls) is in the census or named out of scope.

## Pages and frames

- **One page per distinct variant family,** where it is most visible.
- **Always frame the worst offender,** and one page using the shared component as designed.
- **Point at each instance the caption names.** A comparison ("50 vs 48 px") points at both.
- **States are part of consistency.** Hover, focus, disabled and loading can differ when rest matches: frame them, or list them as not checked.

## The plate

A table of variants, a row each: its count and where it appears; height, radius and weight as numbers, fill and text colour as chips; whether it is the shared component. Values only: the frames show the component.

## The beats

- **1 Today.** The system's definition (sizes, variants, where it lives) and the census in one line, denominator included.
- **2 What we found.** Variants by cause (hand-built copies, overridden classes, a second library, old code), each with count and file:line.
- **3 How it looks.** Frames ranked by each page's instances off the system; captions name the variant and its values.
- **4 What to watch out for.** States not checked, what the denominator leaves out, and differences that may be intentional (destructive actions, marketing pages): ask, don't call them wrong.
- **5 What we recommend.** Two directions, each with counts: **fix the system first** (add the missing size to the shared component) or **migrate first** (replace the hand-built instances). Recommend one, with the order of pages.

## Caveats

- **A head must match its own table.** "One corner" above radii of 6 and 8 contradicts itself.
- **Keep earlier passes' findings unless disproved.** Dropping a real colour finding makes the second board worse.

## Done when

The yardstick sits beside the variants, and the options say what each costs in instances and files.
