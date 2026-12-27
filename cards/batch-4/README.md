# Card lessons batch 4: Years 7 and 8 Measurement, Space, Statistics and Probability

63 lessons and 20 Level Checks in 20 new units and 2 existing ones (83 tasks). Sam signed off the
lesson list and the decisions on 25 Dec 2026; the plan is the project doc `claude/card-batch-4-plan.md`.

| File | What it is |
|---|---|
| `briefs/<slug>.md` | One brief per task: curriculum, copy-from lesson, components, the idea of each card. |
| `check_briefs.py` | Checks a brief's shape and Terms, and runs its `python` block once the run has written one. |
| `../batch-3/queue.txt` | The build queue. Batch 4 tasks follow the batch 3 tasks in the same file, because the scheduled task reads that file. |
| `../batch-3/log.md` | One line per build run, for both batches. |

A build session reads `cards/BUILD-RULES.md`, `cards/batch-3/README.md` (conventions 3, 4 and 6 to 11
apply here too), this file and ONE brief. It does not read the other briefs. A Level Check also reads
the `lesson.js` of each lesson in its unit (BUILD-RULES section 8).

## What is different from batch 3

**The brief fixes the ideas. You choose the numbers.** A batch 3 brief fixed every number, and four
cards were later found where a wrong method gave the right answer. A batch 4 brief fixes the
curriculum scope, the idea of each card in order, the target misconception, the pictures and what is
out of scope. For each scored card you choose the numbers, lengths, angles or data, and you write
them down:

1. Before building, add a `## Numbers` section to the end of your brief: one line per scored card
   (`7. base 9 cm, height 4 cm, slant side 5 cm. Answer 18. Wrong: 36 (no halving), 22.5 (slant side).`)
   and a `python` block of `assert` lines that recompute every answer and show that each planned
   wrong answer differs from the right one (`assert 9 * 4 / 2 == 18 and 9 * 4 != 18 and 9 * 5 / 2 != 18`).
2. Run `python3 cards/batch-4/check_briefs.py --numbers <slug>`. It must print ok.
3. Give the independent checker (the separate agent in the run's number check) the brief with your
   Numbers section and your `lesson.js`. Ask it also to try, on every scored card, the wrong methods
   in batch 3 README convention 11 and report any that give the right answer or a number already in
   the prompt. Fix what it finds, in the lesson and in the Numbers section.
4. Your brief is the only brief you edit, and the Numbers section is the only part you add. Commit it
   with the lesson.

Choosing numbers:
- Whole-number answers where the idea allows. A decimal answer has at most two decimal places and the
  prompt says how to round. Lengths 2 to 30 units, angles in whole degrees, money in whole dollars or
  to 5 cents.
- No two cards in a lesson share the same numbers, and no answer repeats on consecutive cards.
- A length, angle or count in a picture is the same number as in the prompt and in the feedback.
- Where a formula has a "trap" number (a slant side beside a perpendicular height, a diameter where
  the radius is needed), give that number on at least three cards so that ignoring it is part of the task.

## Conventions

1. **Pictures are drawn to scale** unless the card says "not to scale", and then it says so on the
   picture. A student may judge by eye, so a triangle labelled 6 cm and 8 cm has sides in that ratio
   and a 40° angle looks like 40°. Draw with SVG from the numbers (never a fixed path with changed
   labels). Line weight 2 px, labels 15 px or larger at 390 px wide, in the frame's ink colour.
2. **Marks.** A right angle is a small square (`rightAngle` in `irrationals-in-measurement`). Equal
   sides carry matching tick marks; parallel sides carry matching arrowheads; equal angles carry
   matching arcs. A perpendicular height is a dashed line with a right-angle mark at its foot. A
   length label sits outside the shape beside its side, with its unit. An unknown is a blue `?` or a
   blue letter (batch 3 convention 1: blue is the thing to find). No label may touch or cross a line,
   an outline or another label, before the card is answered or after it: when a `?` is replaced by its
   value ("33 cm"), the value is longer, so place the label where the longer text fits. A mark on a
   face drawn in perspective keeps arms of the same length on the page (`sceneSvg` in
   `volume-of-prisms`).
3. **Colour.** Yellow is the known shape or amount, blue the thing to find or the student's own mark,
   purple a second shape or group shown beside the first (the image under a transformation, the second
   data set, the other triangle in a congruent pair). Nothing else is coloured.
4. **Units.** Every length, area, volume, capacity, time and angle has its unit in the prompt, on the
   picture and beside the answer box (`makeAnswer(host, label, ctx, '', 'cm²')`). Write cm², m³ with
   true superscripts. Area answers in square units and volume answers in cubic units are part of what
   is being taught: where a card is about the unit, the unit is a choice, and elsewhere it is printed
   beside the box. Angles use the degree sign (40°). Time uses a colon (14:35) for 24-hour time and
   "2:35 pm" for 12-hour time.
5. **π.** Year 7 meets π as the ratio C ÷ d and uses "about 3.14" or the calculator value. Year 8
   cards say which to use: "Use π ≈ 3.14" with an answer to one decimal place, or "Leave your answer
   as a multiple of π" with choices. Accept a typed answer within 0.05 of the 3.14 value and of the
   calculator value when they differ at the rounding asked for; say so in the Numbers section.
6. **Tap targets.** Anything a student taps or drags in a picture (a point, a grid cell, a side, a
   net face, a dot on a plot) is at least 24 px wide and high at 390 px wide; aim for 32 px. Batch 3
   left 15 to 20 px targets on its integer number lines: do not copy that spacing. Where the picture
   cannot give 24 px (a 20-point number line on a phone), use plus and minus buttons or choices.
7. **Answer boxes** are wide enough for the longest answer a student is likely to type, right or
   wrong, at 390 px wide (a six-digit answer needs `width:7.6rem`; see `repeated-percentage-change`).
8. **Data.** Every data set is made up, and the first card that shows one says so ("made-up data for
   a Year 7 class"). Use plausible values with units (reaction times in hundredths of a second, heights
   in cm, travel times in minutes). No real person, school or survey is named. Data sets have 7 to 15
   values where a student must order or add them by hand, and up to 30 on a plot that is only read.
9. **Chance.** Use coins, dice, spinners and bags of counters. Say "fair" where it matters. Write a
   probability as a fraction first, then as a decimal or percentage where the card asks (AC9M7P01:
   the three forms are equivalent). Simulations use `Math.random` with a seeded option for the
   checker (`dice-experiments` shows how its `Show me` state is made repeatable).
10. **Reasoning cards.** A geometry lesson has at least two cards where the answer is a reason, not a
    number: choose the rule that justifies a step ("alternate angles on parallel lines are equal"),
    or put the steps of an argument in order (`makeOrder` in `backtracking`). Geometric claims are
    stated with their condition: "corresponding angles are equal when the lines are parallel".
11. **Words.** The brief's Terms go in the `TERMS` line (batch 3 convention 7). Use the SA Curriculum
    words: "right prism", "perpendicular height", "co-interior angles", "stem-and-leaf plot",
    "sample space", "complementary events". Say "angle sum" for the sum of interior angles.
12. **New components.** A brief's "New components" row names what you write in this lesson. Write it
    as a function near the top of `lesson.js` with a comment that says what it draws and what its
    arguments are, so that a later lesson can copy it (BUILD-RULES section 5). A brief's "Copy from"
    row names the lesson to copy a component from; if that lesson is not built yet, write the
    component yourself and say so in the log note.
13. **Level Checks.** 8 to 10 questions, one or two from each lesson in the unit, interleaved (not in
    lesson order), each with `from`. The brief gives the idea of each question; you choose the
    numbers, which must differ from the numbers in the lessons. No tappable words.
14. **Contexts.** Australian, everyday and suited to Year 7 and 8: sport fields, gardens, tiling,
    packaging, bike wheels, maps of made-up places, timetables, class surveys. Names as in batch 3
    (Ava, Ben, Cam, Dee, Leo, Mia, Zoe). No cultural content is invented (BUILD-RULES 6.6); the First
    Nations elaborations for these strands are deferred to lessons Sam will plan separately.

## Year-level boundaries

- **Year 7 Measurement.** Area of triangles and parallelograms only. Volume of right prisms with a
  rectangular or triangular cross-section; no cylinders. Circles: the parts, d = 2r and C = π × d; no
  area of a circle. Angles: corresponding, alternate and co-interior; the exterior angle of a triangle;
  the angle sum of a triangle and of polygons. The exterior angle sum of a polygon is Year 8.
- **Year 7 Space.** Nets of prisms and pyramids; views on square and isometric grids; triangles and
  quadrilaterals by side and angle properties; translations, reflections in the x-axis or y-axis, and
  rotations about a given point in quarter turns. No enlargement.
- **Year 7 Statistics and Probability.** Mean, median, mode and range; dot plots and stem-and-leaf
  plots; "symmetric", "skewed", "bi-modal" and "outlier". No quartiles, box plots or histograms.
  Single-stage chance experiments only.
- **Year 8 Measurement.** Perimeter and area of composite shapes, including halves and quarters of
  circles; no arc or sector formulas. Volume and capacity of right prisms; no cylinders. Pythagoras'
  theorem in two dimensions; no trigonometry. Rates, unit conversions, exchange rates and scales; no
  direct-proportion graphs. 12- and 24-hour time and time zones.
- **Year 8 Space.** Congruence tests SSS, SAS, ASA (and AAS) and RHS. Similar shapes and the scale
  factor for lengths; no area or volume scale factors. Properties of quadrilaterals from congruent
  triangles. Three-dimensional coordinates with positive values.
- **Year 8 Statistics and Probability.** Census and sample, bias, sampling methods, variation between
  samples, sample size. Two events with two-way tables, Venn diagrams, arrays and simple tree
  diagrams; complementary events. No conditional probability and no "with or without replacement".

## Sources cited in the briefs

- Battista, M. T., and Clements, D. H. (1996). Students' understanding of three-dimensional rectangular arrays of cubes. *Journal for Research in Mathematics Education*, 27(3), 258–292.
- de Villiers, M. (1994). The role and function of a hierarchical classification of quadrilaterals. *For the Learning of Mathematics*, 14(1), 11–18.
- Fujita, T., and Jones, K. (2007). Learners' understanding of the definitions and hierarchical classification of quadrilaterals. *Research in Mathematics Education*, 9(1), 3–20.
- Hart, K. M. (1984). *Ratio: Children's strategies and errors*. NFER-Nelson.
- Kahneman, D., and Tversky, A. (1972). Subjective probability: A judgment of representativeness. *Cognitive Psychology*, 3(3), 430–454.
- Kamii, C., and Russell, K. A. (2012). Elapsed time: Why is it so difficult to teach? *Journal for Research in Mathematics Education*, 43(3), 296–315.
- Konold, C., and Pollatsek, A. (2002). Data analysis as the search for signals in noisy processes. *Journal for Research in Mathematics Education*, 33(4), 259–289.
- Küchemann, D. (1981). Reflections and rotations. In K. M. Hart (Ed.), *Children's understanding of mathematics: 11–16*. John Murray.
- Lamon, S. J. (2007). Rational numbers and proportional reasoning. In F. K. Lester (Ed.), *Second handbook of research on mathematics teaching and learning*. Information Age.
- Lecoutre, M.-P. (1992). Cognitive models and problem spaces in "purely random" situations. *Educational Studies in Mathematics*, 23(6), 557–568.
- Mitchelmore, M. C., and White, P. (2000). Development of angle concepts by progressive abstraction and generalisation. *Educational Studies in Mathematics*, 41(3), 209–238.
- Mokros, J., and Russell, S. J. (1995). Children's concepts of average and representativeness. *Journal for Research in Mathematics Education*, 26(1), 20–39.
- Tversky, A., and Kahneman, D. (1971). Belief in the law of small numbers. *Psychological Bulletin*, 76(2), 105–110.
- Watson, J. M., and Moritz, J. B. (2000). Developing concepts of sampling. *Journal for Research in Mathematics Education*, 31(1), 44–70.
- Wiliam, D. (2011). *Embedded formative assessment*. Solution Tree Press.
