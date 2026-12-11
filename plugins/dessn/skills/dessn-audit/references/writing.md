# Writing an audit board

For a decider who wasn't in the chat (a founder, designer, engineer lead), as a designer explaining the work: what they'll see, then why it matters.

## The title and the answer

**The reader's question, in the product's name,** third person, no hex: "What if our grey were #F4F3EF?" → "Should Acme's lightest grey be a little warmer?"

**Answer first, then what they'll see, then what doesn't change;** no mechanism.
- "One primitive changes and six semantic tokens follow it, so every fill warms a little (ΔE 0.005)." → "Yes, with one check first. The light grey used for backgrounds, panels and hover states would turn slightly warmer. You'll mostly notice it where it meets white cards, dividers and borders, which don't change. Text stays just as readable."

**Say yes, no or mostly.** "A quiet shift that softens the product" never answers.

## Heads carry the argument

**A head is a claim its evidence proves, not a label:** "Breaks / Off / Holds" → "Text is hard to read on three pages" / "Five pages read well in dark".

**Size the claim to its evidence:** "4 What to watch out for. A few places could keep the old grey." → "… One check decides whether the change takes effect at all, and a few spots need care."

**A head claims only what's under it:** over radii of 6 and 8, "four sizes, one corner" → "four sizes and two corner radii".

**Tiers name what's seen:** "Most noticeable · about half the page or more", not "Tier 1 · >40%".

## Plain words

Plain word in the sentence, code name in small print, unless the name is the subject: named colours (semantic tokens); the colour file (tokens.css); the shared UI library (package and version); written straight into the code (hard-coded); loading placeholders (skeletons); side menu (side nav); main button (CTA, primary); a touch lighter and slightly yellow (+0.003 L, hue 91°); warmth, defined in a footnote (OKLCH chroma).

- One idea per full sentence: "Warmer and a touch lighter; contrast holds." → "The new grey is a touch lighter and slightly warmer."
- No metaphors ("does most of the quiet work"): say what it does.
- No shorthand (asChild, 12 / 500, H1–H5): "a 12-pixel label in medium weight".

## Numbers

**Every number needs a yardstick the reader knows:** "1,117 places in code" → "1,127 lines in 434 files use this grey, through six named colours"

**A verdict word beside the number,** defined in a footnote: "Passes, just (4.58 : 1)", "Too faint, before and after", "A little softer".

**The denominator on the board:** "4 of 122 buttons are off-size" → "4 of the 122 buttons we measured on 12 pages are off-size. The 122 include nav tabs and list rows."

## Caveats and hedges

**Each caveat beside its claim,** not only in the chat: "The percentages cover the first screenful of these ten pages only."

**Calibrate a hedge and give its test:** "The shared library probably wins, because it loads after the app's file. Step 1 in section 5 shows how to check."

**An absolute needs a search:** "Dark mode doesn't use this grey." → "Dark mode stays the same, apart from a few buttons locked to light mode (section 4)."

**Each conclusion once, then point back** ("covered in section 4"); the method once under the index, not in every caption.

## Options and steps

**Options smallest to largest, each with its cost:** "C · A brand call, not a token fix." → "C · Warm the whole grey scale, text colours included, so text contrast needs checking again: a brand decision, not a colour fix." Exact scope in small print.

**The ask, one line to say yes to:** "A yes on option A. Then step 1 runs before any code changes."

**Steps start with a verb, run without the chat, and say what each result means:** "Check which colour file wins. Run this in the browser console. `#F4F4F4` means the library still sets it; change it there too."

## The reconcile read

Before replying, read the board, not memory (an early sentence goes stale when a later program adds a frame or changes a count): every note's words (`htmlNodes`, then `readHtml` each, reduced to text in the program) and every frame's name (`listNodes`). Then:
1. **The heads alone,** top to bottom, tell the story in claims.
2. **Each head agrees** with the count, table and frame under it.
3. **Opening numbers** match their beats.
4. **Every reference holds:** "the first three" matches the option letters, "section 4" is section 4.
5. **Scope items** are framed or under "What we didn't check".
6. **The recommendation box, options and steps** say the same thing. Read the answer against them last; change whichever is wrong.
7. **Names and small words:** one name per page in frame, caption, index, stats and reply. Counts in words ("ten pages", "three places") match the board. No tool words or markup (a stray `rg`, a `</code>`).
