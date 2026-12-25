# Card lessons batch 3: Years 7 and 8 Number

34 lessons and 10 Level Checks in 10 units. Two lessons were built by hand as pilots
(`equivalent-fractions`, `percentage-of-an-amount`); the other 42 tasks are built one at a time
from the briefs in this folder.

| File | What it is |
|---|---|
| `queue.txt` | The 42 tasks in build order, with what each one needs built first. |
| `briefs/<slug>.md` | One brief per task: curriculum, copy-from lesson, components, card list, numbers. |
| `check_briefs.py` | Runs every `python` block in the briefs. Each block asserts the brief's own numbers. |
| `log.md` | One line per build run: date, slug, result. Runs append to it. |

A build session reads `cards/BUILD-RULES.md`, this file and ONE brief. It does not read the other briefs,
except that a Level Check reads the `lesson.js` of each lesson in its unit (BUILD-RULES section 8).

## How a brief is laid out

- A header table: curriculum codes, the unit, the lesson to copy from, new components, the target
  misconception, the maths words to make tappable (Terms) and what is out of scope.
- **Cards**: every screen in order. `[B]` is a bridge (not scored). `[2P]` is a two-part card (`then`).
  Each scored card gives the prompt idea, the component, the answer and the wrong answers to plan
  feedback for. Wording is yours; numbers and answers are fixed, except under convention 11.
- **Finish**: the ideas `drawFinish()` restates.
- **Numbers**: a `python` block of `assert` lines. If you change a number in a card, change its line
  here and run `py cards/batch-3/check_briefs.py <slug>`.

The card list is the plan, not a script. Keep the order of ideas, the numbers and the target
misconception. You may merge or split a card to keep a screen to one idea or to make it fit, as long as
the lesson stays within 12 to 16 scored cards, 2 or 3 bridges and 2 or 3 two-part cards.

## Conventions for Number lessons

These add to `cards/BUILD-RULES.md`. Where they differ, BUILD-RULES wins.

1. **Colour.** There is no variable in most Number lessons. Yellow is a known amount (BUILD-RULES 5.5).
   Blue is the number still to find: the `?` on a bar, the student's own mark on a number line, the box
   being filled. Purple is a second known quantity shown beside the first (the other group in a ratio,
   the second number in a comparison). Nothing else is coloured.
2. **Words.** Use "numerator" and "denominator" (with "top number" and "bottom number" once, in the
   first bridge that needs them). Use "index" and "indices" (say "also called the exponent" once).
   Say "negative 3", not "minus 3", for the number; keep "subtract" or "take away" for the operation.
   Write negative numbers with a true minus sign (−, U+2212) and put a negative second number in
   brackets: 4 + (−6).
3. **Number format.** Commas in whole numbers of five or more digits and in all money amounts over
   $999 (12,100 and $1,849). No comma in a four-digit number that is not money (1849), to match
   the curriculum's own examples. A zero before every decimal point (0.6, not .6).
4. **Typed answers.**
   - Whole numbers: `makeAnswer`.
   - Integers that may be negative, and boxes inside an expression: `makeBlanks`. Accept a hyphen or
     a true minus sign.
   - Fractions: two boxes (`makeFrac`, marked with `gradeFrac`, both in `equivalent-fractions`).
     Accept any equivalent fraction unless the prompt says "in simplest form"; then check that form
     and use the `equal` hint for an equivalent answer that is not simplified.
   - Mixed numerals: a whole-number box, then the two fraction boxes.
   - Decimals: `makeDecimal` (first built in `fractions-decimals-percentages`). Compare as numbers, so
     0.5 and 0.50 are both right, unless the prompt states the number of decimal places (rounding);
     then the typed digits must match exactly, including a final zero (4.0).
   - Money: `makeMoney` (`percentage-of-an-amount`). 4.5, 4.50 and $4.50 are all accepted; money is
     not held to a number of decimal places.
   - Anything else (surds, recurring-decimal notation, inequality signs, words): choices.
5. **The number line is the main model** for fractions, decimals, percentages and integers (Siegler
   et al. 2010, recommendation 2). Area models show why the fraction and decimal procedures work
   (recommendation 3). Ratio lessons build the idea with counters and bars before any procedure
   (recommendation 4).
6. **Contexts.** Everyday and money contexts, Australian where a place or price is named. Names in
   use across the batch: Ava, Ben, Cam, Dee, Leo, Mia, Zoe. No cultural content is invented
   (BUILD-RULES 6.6). Real-world figures in a brief (a mountain height, a tax table) are given with
   their source and date; do not swap in others.
7. **Maths words.** Put the brief's Terms in a `TERMS` line at the top of `lesson.js` (BUILD-RULES
   section 4). The frame then gives the first use of each word on a card a dotted underline, and a tap
   shows its definition from `cards/src/glossary.json`. The definition is optional help for a student
   who has forgotten the word (shown to everyone it would be clutter for those who know it: Kalyuga
   et al. 2003). It does not replace the bridge that introduces the word, because students who most
   need on-demand help use it least (Aleven et al. 2003). Do not edit the glossary: if a word you
   need is missing, leave it out of `TERMS` and say so in the log note.
8. **Layout check.** Run the checker a second time with `--github-font` (see BUILD-RULES section 9).
   The GitHub check lays text out in DejaVu Sans, which is wider than the font on most laptops. A card
   that fits in the plain run can still fail there.
9. **Expressions that must stay on one line.** A wrapper that keeps a sum such as 1/3 + 1/6 together
   needs non-breaking spaces inside it as well as `white-space:nowrap`. The prompt is laid out with
   `text-wrap:balance`, and Chrome splits a nowrap span that holds two stacked fractions when it
   balances the lines (seen on the last card of `adding-fractions`; its `nw()` helper has the fix).
   Do not use `display:inline-block` for this: a closing quote mark after the wrapper then drops to
   a line of its own. The checker does not catch either case, so look at the prompt of any card
   that puts two fractions in one wrapper.
10. **Order of choices.** A brief lists the right choice first and marks it "(right)". That order is
   for the builder, not the student: do not keep it. Numbers go in ascending order. Choices that
   repeat the prompt's order of mention ("−7 °C or −2 °C") keep that order, and "They are the same"
   or "Neither" goes last. Every other set is placed so that the right choice is first on no more
   than one card in the lesson and its position varies from card to card (Haladyna, Downing and
   Rodriguez 2002: balance the key's position; put choices in logical or numerical order). A Level
   Check follows the same rule. The lessons built before this rule had the right choice first on 40
   of their 56 single-choice cards. On 25 Dec they were given a display order (15 of 56 now): a
   `const CHOICE_ORDER = {"3": [1, 2, 0], "7b": [2, 0, 1]};` line at the top of `lesson.js` sets the
   order a card shows its choices in (card number, `b` for part 2; choices numbered from 0 as the
   card wrote them). Marking and feedback still use the card's own numbering. In a new lesson, write
   the choices in the order they are shown and do not use `CHOICE_ORDER`.

11. **A wrong method must not give the right answer.** A card checks understanding only if the
   reasoning it is aimed at fails on it (Wiliam 2011, on hinge questions). Before building a scored
   card, work out what each planned wrong method gives, and what a student gets by using a number
   as it stands, dividing by the wrong number, adding where the method multiplies, or stopping a
   step early. If any of these gives the right answer, or the right answer is a number already in
   the prompt, change the numbers, keeping the context, the idea and the difficulty. Then change
   the card's line and its assert in the brief, and say so in the log note. Four cards were changed
   this way on 25 Dec: `sharing-in-a-ratio` 13 (12 ÷ 3 gave sand's 4 buckets), `one-amount-as-a-
   percentage` 7 (the $60 price was the answer, 60) and 8 (10 ÷ 2.50 = 4: cents over dollars always
   gives the percentage), and `check-y8-powers` question 8 (adding and multiplying the indices both
   gave 10⁴).

## Where the shared components live

Read the function in the lesson named, then copy it into your lesson and give its CSS classes your
lesson's prefix.

| Component | Lesson | What it does |
|---|---|---|
| `makeWall`, `wallSvg` | `equivalent-fractions` | Fraction strips. Tap a part to shade up to it. Options for cuts, groups, labels, captions. |
| `makeNL`, `nlSvg` | `equivalent-fractions` | A 0 to 1 number line with a fixed point and tappable marks. |
| `makeFrac`, `gradeFrac`, `fr`, `fixedFr`, `missFr` | `equivalent-fractions` | Two-box fraction input and marking; stacked fractions in text. |
| `makeBar`, `barSvg`, `zoomSvg` | `percentage-of-an-amount` | Percent bar: an amount scale over 0 to 100%, with pieces, marks and a `?`. |
| `makeBuilder` | `percentage-of-an-amount` | Build a percentage from + 10%, + 5%, + 1% pieces. |
| `makeMoney`, `dollars`, `commas` | `percentage-of-an-amount` | Money input kept as cents; money and number formatting. |
| `makeClaims`, `whyBox`, `makeChoices`, `makeAnswer`, `makeBlanks` | both pilots | The pilots' versions are the ones to copy. |
| `makeRL` | `fractions-on-the-number-line` | Number line on any interval: negatives, fractions, mixed numerals, zoom. |
| `makeHundred`, `makeDecimal` | `fractions-decimals-percentages` | Hundred grid; decimal input. |
| `makeDL`, `dlSvg`, `gradeRound` | `rounding` | A number line labelled in decimals, with a zoom strip under it for a finer scale (`makeRL` labels its marks as fractions, so use this one for decimals). Marking a rounded decimal digit for digit. |
| `makeRect` | `adding-fractions` | A rectangle cut one way by one denominator and the other way by the other. |
| `makeHop` | `adding-integers` | Jumps along an integer number line. |
| `makeCounters`, `makeParts` | `ratios` | Two or three groups of counters; a bar cut into ratio parts. |
| `makeSquare` | `square-numbers` | A square array of tiles that grows by a row and a column. |
| `makeTree`, prime tiles | `prime-factors` | A factor tree; a row of prime-factor tiles. |
| `makeDivide` | `terminating-and-recurring` | Long division one digit at a time, showing each remainder. |
| `makeBrackets` | `income-tax` | An income bar cut at the tax thresholds, a rate on each piece. |
| `makeArea` | `area-model-expansion` | Area model with typed part areas (numbers only in this batch). |
| `makePick` | `index-laws` | One choice per row: use it to sort items into two or three groups. |
| `makeMatch` | `factorised-form` | Match each item to one of a set of options. |
| `makeOrder` | `backtracking` | Put chips in order. |
| `makeTable` | `tables-to-rules` | A table with typed cells. |
| Repeated-factor tiles (`tiles`, `fracPic`) | `index-laws` | Powers as strips of repeated factors; cancelling in a fraction. |
| Pattern ladder (`ladHTML`) | `zero-and-negative-indices` | Powers stepping down, each divided by the base. |

A component in the lower half of the table exists only once the lesson that introduces it is built.
`queue.txt` orders the tasks so that it is.

## Sources cited in the briefs


Where a brief says "no source claimed", the misconception is a common classroom error that the brief
does not tie to a study.

- Aleven, V., Stahl, E., Schworm, S., Fischer, F., and Wallace, R. (2003). Help seeking and help design in interactive learning environments. *Review of Educational Research*, 73(3), 277–320.
- Bofferding, L. (2014). Negative integer understanding: Characterizing first graders' mental models. *Journal for Research in Mathematics Education*, 45(2), 194–245.
- Bright, G. W., Behr, M. J., Post, T. R., and Wachsmuth, I. (1988). Identifying fractions on number lines. *Journal for Research in Mathematics Education*, 19(3), 215–232.
- Fischbein, E., Deri, M., Nello, M. S., and Marino, M. S. (1985). The role of implicit models in solving verbal problems in multiplication and division. *Journal for Research in Mathematics Education*, 16(1), 3–17.
- Haladyna, T. M., Downing, S. M., and Rodriguez, M. C. (2002). A review of multiple-choice item-writing guidelines for classroom assessment. *Applied Measurement in Education*, 15(3), 309–333.
- Hart, K. M. (1984). *Ratio: Children's strategies and errors*. NFER-Nelson.
- Hiebert, J., and Wearne, D. (1985). A model of students' decimal computation procedures. *Cognition and Instruction*, 2(3–4), 175–205.
- Kalyuga, S., Ayres, P., Chandler, P., and Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist*, 38(1), 23–31.
- Lamon, S. J. (2007). Rational numbers and proportional reasoning. In F. K. Lester (Ed.), *Second handbook of research on mathematics teaching and learning* (pp. 629–667). Information Age.
- Moss, J., and Case, R. (1999). Developing children's understanding of the rational numbers: A new model and an experimental curriculum. *Journal for Research in Mathematics Education*, 30(2), 122–147.
- Ni, Y., and Zhou, Y.-D. (2005). Teaching and learning fraction and rational numbers: The origins and implications of whole number bias. *Educational Psychologist*, 40(1), 27–52.
- Parker, M., and Leinhardt, G. (1995). Percent: A privileged proportion. *Review of Educational Research*, 65(4), 421–481.
- Resnick, L. B., Nesher, P., Leonard, F., Magone, M., Omanson, S., and Peled, I. (1989). Conceptual bases of arithmetic errors: The case of decimal fractions. *Journal for Research in Mathematics Education*, 20(1), 8–27.
- Rohrer, D., and Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science*, 35, 481–498.
- Siegler, R. S., et al. (2010). *Developing effective fractions instruction for kindergarten through 8th grade* (NCEE 2010-4039). Institute of Education Sciences.
- Sirotic, N., and Zazkis, R. (2007). Irrational numbers: The gap between formal and intuitive knowledge. *Educational Studies in Mathematics*, 65(1), 49–76.
- Stephan, M., and Akyuz, D. (2012). A proposed instructional theory for integer addition and subtraction. *Journal for Research in Mathematics Education*, 43(4), 428–464.
- Tirosh, D. (2000). Enhancing prospective teachers' knowledge of children's conceptions: The case of division of fractions. *Journal for Research in Mathematics Education*, 31(1), 5–25.
- Vlassis, J. (2004). Making sense of the minus sign or becoming flexible in "negativity". *Learning and Instruction*, 14(5), 469–484.
- Wiliam, D. (2011). *Embedded formative assessment*. Solution Tree Press.
- Zazkis, R., and Campbell, S. (1996). Prime decomposition: Understanding uniqueness. *Journal of Mathematical Behavior*, 15(2), 207–218.
