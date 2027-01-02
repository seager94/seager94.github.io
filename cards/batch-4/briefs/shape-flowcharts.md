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
Chosen by the run (cards/batch-4/README.md). A flowchart is written here as its questions in order, each with where Yes and No lead. Every check runs the chart on shapes, and the block below runs each chart again.

1. Triangle with sides 7 cm, 4 cm, 7 cm. Chart T: "Are all three sides equal?" (Yes: equilateral), then "Are two sides equal?" (Yes: isosceles, No: scalene). Answers No, Yes. Ends at isosceles. Wrong: Yes at the first question (equilateral); No twice (scalene).
2. Triangle with sides 5 cm, 5 cm, 5 cm, chart T. Answers Yes. Ends at equilateral. Wrong: No, then Yes (isosceles).
3. Chart T with A: 8, 5, 8 cm; B: 7, 6, 5 cm; C: 6, 6, 6 cm. Answer: B (second choice). Wrong: A (isosceles), C (equilateral).
5. Chart: "Is one angle a right angle?" (Yes: right-angled), then an empty box (Yes: obtuse-angled, No: acute-angled). Chips: "Are at least two angles smaller than 90°?" (the run added "at least": read as exactly two, the question would also work), "Is one angle bigger than 90°?" (right), "Are two angles equal?". Tested with triangles 90, 50, 40; 70, 60, 50; 110, 40, 30; 80, 50, 50; 100, 40, 40 (degrees).
6. The same chart with both questions and three empty end boxes. Chips: acute-angled, right-angled, obtuse-angled. Tested with 90, 60, 30; 120, 35, 25; 80, 60, 40.
7. Triangle with sides 9 cm, 9 cm, 9 cm. Chart: "Are two sides equal?" (Yes: isosceles), then "Are all three sides equal?" (Yes: equilateral, No: scalene). Part 1: answers Yes and ends at isosceles. Wrong: No, then Yes (equilateral). Part 2 answer: ask about three equal sides first (third choice). Wrong: remove the second question; add a question about right angles (the brief says angles; a question about equal angles would also repair the chart, so the run narrowed it).
8. Chart: empty box 1 (No: not a parallelogram), empty box 2; after Yes, "Are all four sides equal?" (Yes: square, No: rectangle); after No, the same question (Yes: rhombus, No: other parallelogram). Chips: "Does it have four right angles?", "Two pairs of parallel sides?", "Are all four sides equal?". Answer: parallel sides in box 1, right angles in box 2 (the only filling that works). Tested with a square of side 3, a rectangle 4 by 2, a rhombus of side 5 (0,0), (5,0), (8,4), (3,4), a parallelogram (0,0), (4,0), (5,2), (1,2) and a kite (2,0), (4,3), (2,4), (0,3).
10. The square, rectangle, rhombus and parallelogram of card 8. Answer: "Does it have four sides?" (second choice): all four answer Yes. The other two questions each split them two and two.
11. An L-shaped hexagon, corners (0,0), (4,0), (4,2), (2,2), (2,4), (0,4): six sides (two of 4 units, four of 2 units), one corner pointing inwards. Chart: "Does it have six sides?" (No: not a hexagon), "Are all sides and angles equal?" (Yes: regular hexagon), "Does any corner point inwards?" (Yes: irregular concave hexagon, No: irregular convex hexagon). Answers Yes, No, Yes.
12. Chart: "Two pairs of parallel sides?" (No: not a parallelogram), "Does it have four right angles?" (Yes: rectangle, No: other parallelogram). The square of side 3 and the rectangle 4 by 2 both end at "rectangle". Part 1 answer: that end box. Part 2 answer: "Are all four sides equal?" (first choice; the one card with the right choice first).
13. Answer 2 (choices 1, 2, 4): 2 x 2 = 4 end boxes. Wrong: 1 (two end boxes), 4 (one question for each shape). The answer is not a number in the prompt ("four" is).
14. Three empty question boxes in a line, each with its own Yes box; No at the last one leads to "other parallelogram". Chips: "Does it have four right angles?" (rectangle), "Four equal sides and four right angles?" (square), "Are all four sides equal?" (rhombus). Two of the six orders work: the square question first, then the other two either way. Tested with the square, rectangle, rhombus and parallelogram of card 8.
15. Answers: disagree, agree, agree.

Right choices by position: second (3), third (7 part 2), second (10), first (12 part 2), second (13).

```python
from itertools import permutations

def quad(p):
    v = [(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]) for i in range(4)]
    cross = lambda a, b: a[0] * b[1] - a[1] * b[0]
    dot = lambda a, b: a[0] * b[0] + a[1] * b[1]
    return dict(par=(cross(v[0], v[2]) == 0) + (cross(v[1], v[3]) == 0), right=sum(dot(v[i - 1], v[i]) == 0 for i in range(4)), eq=len({dot(a, a) for a in v}) == 1)

Q = {
    'all3': lambda s: len(set(s)) == 1, 'two': lambda s: len(set(s)) < 3,
    'rightA': lambda s: 90 in s, 'obtuse': lambda s: max(s) > 90, 'twoAcute': lambda s: sum(a < 90 for a in s) >= 2, 'twoEqA': lambda s: len(set(s)) < 3,
    'par2': lambda s: quad(s)['par'] == 2, 'right4': lambda s: quad(s)['right'] == 4, 'eq4': lambda s: quad(s)['eq'],
    'sq': lambda s: quad(s)['eq'] and quad(s)['right'] == 4, 'four': lambda s: len(s) == 4,
    'six': lambda s: s['n'] == 6, 'regular': lambda s: s['regular'], 'concave': lambda s: s['concave'],
}
def run(chart, shape, at='a'):
    path = ''
    while at in chart:
        q, yes, no = chart[at]
        ans = Q[q](shape); path += 'Y' if ans else 'N'; at = yes if ans else no
    return at, path

T = {'a': ('all3', 'equilateral', 'b'), 'b': ('two', 'isosceles', 'scalene')}
assert run(T, (7, 4, 7)) == ('isosceles', 'NY')                       # 1
assert run(T, (5, 5, 5)) == ('equilateral', 'Y')                      # 2
assert [run(T, s)[0] for s in ((8, 5, 8), (7, 6, 5), (6, 6, 6))] == ['isosceles', 'scalene', 'equilateral']   # 3
for s in ((7, 4, 7), (5, 5, 5), (8, 5, 8), (7, 6, 5), (6, 6, 6), (9, 9, 9)):      # each is a triangle
    assert max(s) < sum(s) - max(s)

# 5: only "Is one angle bigger than 90?" sends every test triangle to its own box
tests5 = {(90, 50, 40): 'right-angled', (70, 60, 50): 'acute-angled', (110, 40, 30): 'obtuse-angled', (80, 50, 50): 'acute-angled', (100, 40, 40): 'obtuse-angled'}
ang = lambda q: {'a': ('rightA', 'right-angled', 'b'), 'b': (q, 'obtuse-angled', 'acute-angled')}
ok5 = [q for q in ('twoAcute', 'obtuse', 'twoEqA') if all(run(ang(q), s)[0] == name for s, name in tests5.items())]
assert ok5 == ['obtuse'] and all(sum(s) == 180 for s in tests5)
assert all(Q['twoAcute'](s) for s in tests5)                          # that chip splits nothing
# 6: one labelling of the three end boxes works
tests6 = {(90, 60, 30): 'right-angled', (120, 35, 25): 'obtuse-angled', (80, 60, 40): 'acute-angled'}
names = ['acute-angled', 'right-angled', 'obtuse-angled']
good6 = [p for p in permutations(names) if all(run({'a': ('rightA', p[0], 'b'), 'b': ('obtuse', p[1], p[2])}, s)[0] == name for s, name in tests6.items())]
assert good6 == [('right-angled', 'obtuse-angled', 'acute-angled')] and all(sum(s) == 180 for s in tests6)
# 7: with the questions the other way round the equilateral triangle ends at isosceles, after one question
BAD = {'a': ('two', 'isosceles', 'b'), 'b': ('all3', 'equilateral', 'scalene')}
assert run(BAD, (9, 9, 9)) == ('isosceles', 'Y') and run(T, (9, 9, 9)) == ('equilateral', 'Y')

SQ, RECT = [(0, 0), (3, 0), (3, 3), (0, 3)], [(0, 0), (4, 0), (4, 2), (0, 2)]
RHOM, PARA, KITE = [(0, 0), (5, 0), (8, 4), (3, 4)], [(0, 0), (4, 0), (5, 2), (1, 2)], [(2, 0), (4, 3), (2, 4), (0, 3)]
assert quad(SQ) == dict(par=2, right=4, eq=True) and quad(RECT) == dict(par=2, right=4, eq=False)
assert quad(RHOM) == dict(par=2, right=0, eq=True) and quad(PARA) == dict(par=2, right=0, eq=False) and quad(KITE)['par'] == 0
# 8: of the six ways to fill the two boxes from three chips, one works
tests8 = [(SQ, 'square'), (RECT, 'rectangle'), (RHOM, 'rhombus'), (PARA, 'other parallelogram'), (KITE, 'not a parallelogram')]
tree = lambda q1, q2: {'a': (q1, 'b', 'not a parallelogram'), 'b': (q2, 'c', 'd'), 'c': ('eq4', 'square', 'rectangle'), 'd': ('eq4', 'rhombus', 'other parallelogram')}
good8 = [(q1, q2) for q1, q2 in permutations(('right4', 'par2', 'eq4'), 2) if all(run(tree(q1, q2), s)[0] == name for s, name in tests8)]
assert good8 == [('par2', 'right4')]
# 10: "four sides" splits nothing; the other two questions split the shapes two and two
four = [SQ, RECT, RHOM, PARA]
assert [sum(Q[q](s) for s in four) for q in ('right4', 'four', 'eq4')] == [2, 4, 2]
# 11: the L-shape has six sides, of two lengths, and one corner that points inwards
L = [(0, 0), (4, 0), (4, 2), (2, 2), (2, 4), (0, 4)]
sides = [abs(L[(i + 1) % 6][0] - L[i][0]) + abs(L[(i + 1) % 6][1] - L[i][1]) for i in range(6)]
turns = [(L[(i + 1) % 6][0] - L[i][0]) * (L[(i + 2) % 6][1] - L[(i + 1) % 6][1]) - (L[(i + 1) % 6][1] - L[i][1]) * (L[(i + 2) % 6][0] - L[(i + 1) % 6][0]) for i in range(6)]
assert sorted(sides) == [2, 2, 2, 2, 4, 4] and sum(t < 0 for t in turns) == 1 and sum(t > 0 for t in turns) == 5
HEX = {'a': ('six', 'b', 'not a hexagon'), 'b': ('regular', 'regular hexagon', 'c'), 'c': ('concave', 'irregular concave hexagon', 'irregular convex hexagon')}
assert run(HEX, dict(n=len(L), regular=len(set(sides)) == 1, concave=any(t < 0 for t in turns))) == ('irregular concave hexagon', 'YNY')
# 12: both shapes end at "rectangle"; the added question must split them, and only "four equal sides" does
MISS = {'a': ('par2', 'b', 'not a parallelogram'), 'b': ('right4', 'rectangle', 'other parallelogram')}
assert run(MISS, SQ) == ('rectangle', 'YY') and run(MISS, RECT) == ('rectangle', 'YY')
assert [Q[q](SQ) != Q[q](RECT) for q in ('eq4', 'four', 'par2')] == [True, False, False]
# 13: two questions give 2 x 2 = 4 end boxes; one gives 2
assert 2 ** 1 < 4 == 2 ** 2
# 14: two of the six orders send the four shapes to four different boxes
chips = {'right4': 'rectangle', 'sq': 'square', 'eq4': 'rhombus'}
def ladder(order):
    return {'a': (order[0], chips[order[0]], 'b'), 'b': (order[1], chips[order[1]], 'c'), 'c': (order[2], chips[order[2]], 'other parallelogram')}
good14 = [o for o in permutations(chips) if [run(ladder(o), s)[0] for s in four] == ['square', 'rectangle', 'rhombus', 'other parallelogram']]
assert sorted(good14) == [('sq', 'eq4', 'right4'), ('sq', 'right4', 'eq4')]
for o in permutations(chips):       # in every other order the square shares a box with another shape
    if o not in good14:
        ends = [run(ladder(o), s)[0] for s in four]
        assert ends.count(ends[0]) == 2
```
