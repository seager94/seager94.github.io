# Card lesson build rules (batch 2, Nov 2026; Number lessons added for batch 3, Dec 2026)

You are building ONE card lesson (or ONE Level Check) for Sam, Maths Coordinator at Aberfoyle Park
High School, South Australia. Your working directory is the root of the `seager94.github.io` repo.
Your task line gives the slug, the lesson to copy from, the year, the AC9 code and a card brief.
Australian spelling throughout.

Batch 3 (Years 7 and 8 Number): the task is a brief file, `cards/batch-3/briefs/<slug>.md`, in place of a
task line. Read `cards/batch-3/README.md` as well: it explains how a brief is laid out, the conventions
for Number lessons and where each shared component lives.

## 1. Scope

- Create or change only `cards/src/lessons/<slug>/lesson.js`, `cards/src/lessons/<slug>/lesson.css`
  and the built page `cards/<slug>.html`.
- Do not edit `cards/src/card_frame.html`, `cards/src/lessons.json`, `cards/build_cards.py`,
  `cards/check_cards.py`, the map, any other lesson, or anything outside `cards/`.
  Your lesson's title, description, unit and version are already in `cards/src/lessons.json`.
- Do not run git. Do not install anything. Do not use the interactive-html-maths-lesson skill:
  card lessons are a different format.
- Do not check for existing files. Create the lesson fresh and overwrite anything with the same name.
- Build only the lesson named in your task. Ignore any other task list you might find.

## 2. Read first

1. `cards/README.md` (how the frame, lessons and options fit together).
2. The engine in `cards/src/card_frame.html`: the `<script>` block from `const LESSON` to the
   `</script>` just before `<script id="fonts">`. Never read or print the fonts block (three huge
   base64 lines at the end); find its line with `grep -n 'id="fonts"' cards/src/card_frame.html`
   and stop before it.
3. The lesson named in "Copy from": its `lesson.js` and `lesson.css`. If the brief also names
   components from other lessons, read those functions too.

## 3. Start from the closest lesson

1. `mkdir -p cards/src/lessons/<slug>` then copy the "Copy from" lesson's `lesson.js` and `lesson.css` into it.
2. Keep the helpers at the top (`$`, `h`, `plural`, `mx`, drawing helpers). The frame engine uses `$` and `h`.
3. Keep the components you use; delete the ones you don't. Replace `cards`, `SECTIONS` and `drawFinish()`.
4. New components (four-quadrant grid, number line, graph with a draggable line, factor strip, etc.):
   write them in the same style as existing ones. SVG or DOM, Pointer Events plus a tap path for every
   drag, keyboard reachable, no external libraries.
5. Answer components already available:
   - `makeAnswer`: whole numbers 0 and up only.
   - `makeBlanks` (area-model-expansion): integer boxes inside an expression, negatives allowed.
     Use two boxes for a fraction (numerator, denominator) and accept equivalent fractions.
   - `makeExpr` / `parseLin` (like-terms): typed linear expressions, any equivalent form.
   - `makeBuilder` / `evalToks`: tile expressions, marked by evaluating at several values.
   - `makeChoices`: single or multiple choice.
   - `makeGrid` (tables-to-rules, growing-patterns): first quadrant only. Write a new component for
     negative coordinates.
   If a card needs a decimal answer, extend the component explicitly with a stated tolerance, or use choices.
   Added in batch 3 (see `cards/batch-3/README.md` for the full table):
   - `makeFrac` with `gradeFrac` (equivalent-fractions): two-box fraction, any equivalent form or one
     exact form, and only the wrong box is marked.
   - `makeMoney` (percentage-of-an-amount): dollars and cents, kept as cents. 4.5, 4.50 and $4.50 are
     all accepted.
   - `makeDecimal` (fractions-decimals-percentages): compared as a number, or digit for digit when the
     prompt states the number of decimal places.
6. CSS: give every new class a short prefix for this lesson (for example `gr-` for gradient).
   Never reuse a class name the frame already styles (check the frame's `<style>` block). A clash
   (`.why`) once dimmed the whole screen after every answer.

## 4. What a lesson contains

- 12 to 16 scored cards, plus 2 or 3 bridge cards (`bridge: true`) that name the idea just met, in
  bold, on the same diagram (Schwartz and Martin 2004: name it after doing it).
- A hook on card 1: one short `sub` line with an everyday reason to care.
- A `why` on every scored card: `whyBox(picture, width, [line1, line2])`, redrawing that card's
  diagram with the values on the objects and two short lines of working.
- 2 or 3 two-part cards (`then`), where part 2 extends what the student just built.
- `SECTIONS` labels for the progress bar, and `drawFinish()` restating 3 or 4 ideas.
- Maths words a student can tap for a definition (added in batch 3). Near the top of `lesson.js`, on
  one line, list the words: `const TERMS = ['numerator', 'denominator'];`. Each must be a key in
  `cards/src/glossary.json` (the build stops if one is not). The frame underlines the first use of
  each word in a card's `prompt` or `sub` and shows the definition on a tap; you write no other code.
  Bridge screens and bold text are skipped, so a word still needs its bridge. List only words that
  a prompt uses and a student may have forgotten; the checker reports a listed word that no card
  shows. Do not list a word used in another sense ("power bill", "tax rate"). A Level Check has no
  `TERMS` line: recalling the vocabulary is part of the check. Do not edit the glossary.
- Choices: write them in the order the student should see them. Numbers go in ascending order,
  "They are the same" goes last, and the right choice is first on no more than one card in a
  lesson. (A `const CHOICE_ORDER = {...};` line changes the order shown on lessons built before
  this rule; do not use it in a new lesson.)
- On every scored card, check that no likely wrong method gives the right answer and that the
  right answer is not a number already in the prompt.
- No retrieval warm-up, exit ticket or tiered practice.

## 5. Design rules (Sam's evidence base: keep them)

1. Problem before explanation on every card. The last card compares student explanations with the
   standard idea (Sinha and Kapur 2021, productive failure, g = 0.36).
2. One idea per card; each new screen adds one new element (Mayer, segmenting).
3. Nothing decorative on a card (Mayer, coherence).
4. Labels and live values sit on or directly under the object they describe; what the student builds
   shows live in the model (Mayer, spatial contiguity; Ainsworth 2006).
5. Colour carries one meaning: blue = the variable (x), yellow = a known number, purple = a second
   variable (y) and nothing else. On graphs, the line or curve being studied is blue; a second graph
   in the same picture is purple; axes and gridlines stay neutral.
   In a Number lesson with no variable: yellow is a known amount, blue is the number still to find
   (the `?`, the student's own mark, the box being filled), and purple is a second known quantity
   shown beside the first (the other group in a ratio).
6. Every anticipated wrong answer gets feedback aimed at that error; generic "try again" is not
   enough (Van der Kleij, Feskens and Eggen 2015: elaborated feedback 0.49 vs 0.05).
7. Concrete, then see-through, then symbols (Fyfe et al. 2014). Scaffolds (answer frames, worked
   steps) fade across the lesson (Renkl and Atkinson 2003).
8. The brief names a target misconception. At least one card must surface it, and its feedback must
   address it.

## 6. Sam's rules (from the batch 1 review)

1. Feedback after a wrong answer never states the answer. A strong partial hint is fine.
2. No slider where moving it would reveal the answer; show the value in place instead. Use sliders
   only where the student is meant to choose values. On predict-then-test cards, lock the prediction
   (part 1) before the slider appears (part 2).
3. Never print a letter on a manipulative object. The number goes on or in the object; the letter
   goes beside it or in the expression (Kuchemann 1981, letter-as-object).
4. Never demand an answer form the marker cannot enforce. If a specific form is wanted (factorised,
   simplest), say so in the prompt and check that form explicitly.
5. Two-option cards may keep hints that name an item; only first tries count.
6. Contexts: everyday and money contexts where they fit naturally. Do not invent cultural content.

## 7. Year-level boundaries (SA Curriculum, Mathematics R-10 Prototype 2)

- Year 7: equation solutions are natural numbers; like terms only as repeated addition (n + n + n = 3n);
  the distributive law stays numerical; integers are allowed (AC9M7N07), so points may use all four
  quadrants.
- Year 8: integer coefficients and integer solutions; expand and factorise linear expressions;
  inequalities ax + b < c with a > 0 only (no reversing the sign); y = mx + c explored with sliders.
- Year 9: integer indices with numerical and variable bases; expand binomial products and factorise
  MONIC quadratics only; distance, midpoint and gradient with integer coordinates; solve monic
  quadratics by factorising and the null factor law, and x^2 = a; y = a(x - h)^2 + k is read and
  explored, not derived. Not in Year 9 (Year 10): non-monic factorising, completing the square,
  the quadratic formula, simultaneous equations, solving exponential equations.
- Typed answers are integers (or fractions as two boxes). Exact surds go in choices, not typed boxes.
  Batch 3 adds typed decimals and money (section 3.5).
- Year 7 Number: perfect squares to 20 squared, and two-digit squares by the area model; square roots of
  perfect squares only, other roots only placed between two consecutive whole numbers. Prime
  factorisation in index notation. The four operations with POSITIVE fractions, decimals and
  percentages only. Integers: compare, order, add and subtract; no multiplying or dividing integers.
  Negative fractions are placed on a number line, not calculated with. Ratios: represent, part-part
  and part-whole, share a quantity; a rate may be shown as another way to write a proportional
  relationship, with no rate problem solving. Percentages: of an amount, one amount as a percentage
  of another, profit and loss, and finding a percentage then adding or subtracting it; no single
  multiplier (x 1.10).
- Year 8 Number: irrational numbers recognised and placed approximately; no surd arithmetic; no
  Pythagoras' theorem in Number lessons. Index laws with numerical bases, positive integer indices
  and zero; no negative indices or letter bases (Year 9). Terminating or recurring predicted from the
  prime factors of the denominator; converting a recurring decimal to a fraction is not required.
  The four operations with integers and all rational numbers. Percentage increase and decrease, GST,
  repeated change by repeated multiplication; no compound interest formula (Year 10). Income tax
  from a table.

## 8. Level Checks (when the task says "Level Check")

- Copy from `check-year8`. It is `kind: 'check'` in lessons.json already; it needs no `drawFinish`.
  `SECTIONS = [[0, 'Level Check']]`.
- Read every `lesson.js` in the unit named in the task. Write 8 to 10 NEW questions (not copied
  cards) using the same models and components, interleaved across the unit's lessons (Rohrer and
  Taylor 2007). Each question has `from: '<lesson slug>'`.
- Spread: at least one question per lesson; at least two that surface the lessons' target misconceptions.
- Every question still has targeted feedback for anticipated wrong answers, and a `why`.

## 9. Build and check (repeat until clean)

```
py cards/build_cards.py --only <slug>
py cards/check_cards.py <slug>
```

Then run the checker once more in the font the GitHub check uses, which is wider than the font on
most laptops:

```
py cards/check_cards.py --github-font <slug>
```

It needs the DejaVu Sans font; if that is not installed the checker says so and the run tells you
nothing new. On Linux and macOS use `python3` wherever this file says `py`.

Fix every problem the checker lists and run both again until it prints `ok`. If `node` is available,
also copy lesson.js to a temporary file and run `node --check` on it, then delete the temporary file.
If the checker cannot run (for example Playwright is missing), say so in your report.

## 10. Self-check before you finish

1. Work out every number in every prompt, feedback string, `win` and `why` independently. They must be right.
2. `solve()` gives a state that `check()` accepts (the checker tests this).
3. Each anticipated wrong answer returns its own feedback, and none of it states the answer.
4. Nothing needs scrolling at 1366 x 650 and nothing spills sideways at 390 wide (the checker tests this).
5. No external URLs, CDNs or network requests.

Finish with a short report: slug, number of scored cards, checker result, and anything you were unsure about.
Do not create any other files.
