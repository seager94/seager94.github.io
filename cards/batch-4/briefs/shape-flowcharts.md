# Brief: shape-flowcharts

| | |
|---|---|
| Title | Sorting shapes with flowcharts |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP04, elaborations 1 (a classification scheme for triangles by sides and angles as a flow chart of sequences and decisions), 2 (a flow chart or hierarchy for quadrilaterals) and 3 (a scheme for regular, irregular, concave or convex polygons sorted by number of sides); "describe how the algorithms work". SA: "Shapes can be classified and compared by their geometrical properties". |
| Unit | Classifying shapes, lesson 4 of 4 |
| Copy from | `classifying-triangles` (`triAnglePic`, `classify`); `classifying-quadrilaterals` (`quadPic`, `props`); `makeMatch` in `factorised-form`; `makeOrder` in `backtracking`. |
| New components | `makeFlow(host, chart, ctx)`: a flowchart drawn from data (question boxes as diamonds with a yes arrow and a no arrow, and end boxes). Modes: trace (a shape sits at the start and the student taps yes or no at each question until it reaches an end box); fill (some question boxes or end boxes are blank and the student places chips in them); order (the student sets the order of the questions). `runFlow(chart, shape)` returns the end box a shape reaches, so that every check is made by running the student's flowchart on a set of shapes, not by comparing with one fixed answer. On a phone the chart scrolls inside its frame and each box is at least 44 px high. |
| Target misconception | Treating the order of the questions as free, and asking a question that does not split the shapes that are left. No source claimed. |
| Terms | `polygon`, `quadrilateral`, `isosceles triangle`, `equilateral triangle`, `scalene triangle`, `regular polygon` |
| Not in this lesson | Writing code. Flowcharts for congruence and similarity (Year 8, `congruent-or-similar`). |

Scored cards: 13. Bridges: 2. Two-part: cards 7, 12.

## Cards

Section "Follow the flowchart"
1. Hook: `makeFlow` in trace mode with a triangle that has two equal sides. The questions are "Are all three sides equal?" then "Are two sides equal?". The check is the end box reached.
2. Trace a triangle with three equal sides through the same chart.
3. Choices: three triangles with their side lengths. Which one ends at "scalene"?
4. `[B]` A flowchart asks one yes-or-no question at a time. Each answer sends the shape along one arrow until it reaches an end box.

Section "Build the flowchart"
5. A chart that sorts triangles by angles, with one question blank. Place the right question from three chips.
6. The same chart with its three end boxes blank. Place acute-angled, right-angled and obtuse-angled.
7. `[2P]` A chart that asks "Are two sides equal?" before "Are all three sides equal?". Part 1: trace an equilateral triangle; where does it end? (At "isosceles".) Part 2, choices: how should the chart be fixed? Ask about three equal sides first (right); remove the second question; add a question about angles. This card surfaces the target misconception.
8. A chart for quadrilaterals with two questions blank: both pairs of opposite sides parallel; four right angles; four equal sides. The ends are square, rectangle, rhombus, other parallelogram and not a parallelogram. The check runs the student's chart on five shapes.
9. `[B]` A good flowchart sends every shape to exactly one end box, and each question splits the shapes that are still together.

Section "Design and debug"
10. Choices: four quadrilaterals are to be sorted. Which question does not help? "Does it have four sides?" (right); "Does it have four right angles?"; "Are all its sides equal?".
11. Trace a six-sided polygon with one corner pointing inwards through a chart that asks the number of sides, then "Are all sides and angles equal?", then "Does any corner point inwards?". The card says that a polygon with a corner pointing inwards is called concave, and one without is convex.
12. `[2P]` A chart that sends a square and a rectangle to the same end box. Part 1: tap the place where a question is missing. Part 2: choose the question to add.
13. Choices: what is the smallest number of yes-or-no questions that can send four different shapes to four different end boxes? 1; 2 (right); 4.
14. `makeFlow` in order mode: put three questions in an order that sorts a square, a rectangle that is not a square, a rhombus that is not a square and another parallelogram. More than one order works; the check runs the chart.
15. Claims. "The questions in a flowchart can go in any order" (disagree). "A flowchart that leaves two different shapes in one end box needs another question" (agree). "Every shape that enters a flowchart should reach exactly one end box" (agree).

## Finish
- A flowchart sorts with yes-or-no questions, one at a time.
- The order of the questions matters.
- Each question should split the shapes that are still together.
- Test a flowchart by running shapes through it.

## Numbers
The run chooses the shapes and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
