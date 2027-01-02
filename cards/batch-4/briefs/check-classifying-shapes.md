# Brief: check-classifying-shapes (Level Check)

| | |
|---|---|
| Title | Level Check: Classifying shapes |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP02, AC9M7SP04 |
| Unit | Classifying shapes. Lessons: `building-triangles`, `classifying-triangles`, `classifying-quadrilaterals`, `shape-flowcharts`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take pictures and helpers from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 3, 5 and 8 surface the target misconceptions. The run chooses the shapes and lengths; they must differ from the ones in the four lessons.

## Questions
1. `from: building-triangles`. Four sets of three lengths. For each: makes a triangle, or does not. Include one set where two lengths add to exactly the third.
2. `from: classifying-triangles`. Two angles of a triangle are given. Choose both names that fit (one from sides, one from angles).
3. `from: classifying-quadrilaterals`. Choices: which statement is true? Every square is a rectangle (right); every rectangle is a square; a square is never a rectangle.
4. `from: shape-flowcharts`. Trace a triangle through a chart for side names. The check is the end box.
5. `from: classifying-triangles`. Choices: a tilted isosceles triangle with tick marks. Its side name is isosceles (right).
6. `from: building-triangles`. Two sides are given. Choose all the lengths that could be the third side.
7. `from: classifying-quadrilaterals`. Match four marked shapes to their names.
8. `from: shape-flowcharts`. Choices: a chart asks "Are two sides equal?" before "Are all three sides equal?". Where does an equilateral triangle end? At "isosceles" (right).
9. `from: classifying-quadrilaterals`. Three statements, each always, sometimes or never true.

## Numbers
Chosen by the run (28 Dec 2026). None of these lengths, angles or shapes is used in the four lessons.

1. Sets 5, 12, 9 cm (makes); 6, 15, 9 cm (does not: 6 + 9 is exactly 15; the longest is not written first, so adding the last two lengths and comparing with the first fails); 11, 4, 6 cm (does not: 4 + 6 = 10); 8, 14, 8 cm (makes). Wrong: adding the longest to another length says every set makes a triangle.
2. Angles 28° and 62°. Third angle 90°. Answer: scalene and right-angled. Wrong: acute-angled (stopping at the two angles given), obtuse-angled, isosceles, equilateral.
3. A tilted square with corners (0,0), (2,1), (1,3), (−1,2) beside a rectangle 6 by 4. Answer: every square is a rectangle (third choice). Wrong: every rectangle is a square; a square is never a rectangle.
4. Triangle 11 cm, 8 cm, 6 cm through the chart "all three sides equal?" then "two sides equal?". Answer: No, No, the end box scalene. Wrong: Yes at either question.
5. A tilted triangle with sides in the ratio 11 : 6 : 6, tick marks on the two equal sides, no lengths. Answer: isosceles (second choice). Wrong: scalene (it looks lopsided), equilateral.
6. Sides 6 cm and 11 cm. Choices 5, 7, 12, 17, 19 cm. Answer: 7 cm and 12 cm. Wrong: 5 (6 + 5 is exactly 11), 17 (6 + 11 is exactly 17), 19 (too long).
7. A parallelogram (0,0), (6,0), (7,3), (1,3); B kite (0,2), (3,0), (7,2), (3,4), with no right angle; C trapezium (0,0), (6,0), (4,3), (0,3); D rhombus (0,0), (3,1), (4,4), (1,3). Answer: kite B, parallelogram A, rhombus D, trapezium C. Wrong: kite D (the rhombus stands on a corner).
8. Chart "two sides equal?" then "all three sides equal?", equilateral triangle with sides of 8 cm. Answer: isosceles (first choice). Wrong: equilateral, scalene.
9. "A rhombus has four right angles" sometimes; "A rectangle is a parallelogram" always; "A parallelogram has only one pair of parallel sides" never.

```python
def tri(a, b, c):
    s = sorted([a, b, c])
    return s[0] + s[1] > s[2]

def side_name(a, b, c):
    n = len({a, b, c})
    return 'equilateral' if n == 1 else 'isosceles' if n == 2 else 'scalene'

def angle_name(angles):
    m = max(angles)
    return 'right-angled' if m == 90 else 'obtuse-angled' if m > 90 else 'acute-angled'

def props(pts):
    v = [(pts[(i + 1) % 4][0] - pts[i][0], pts[(i + 1) % 4][1] - pts[i][1]) for i in range(4)]
    cross = lambda a, b: a[0] * b[1] - a[1] * b[0]
    dot = lambda a, b: a[0] * b[0] + a[1] * b[1]
    d2 = [dot(a, a) for a in v]
    npar = (cross(v[0], v[2]) == 0) + (cross(v[1], v[3]) == 0)
    nright = sum(dot(v[i - 1], v[i]) == 0 for i in range(4))
    alleq = len(set(d2)) == 1
    adj = (d2[0] == d2[1] and d2[2] == d2[3]) or (d2[1] == d2[2] and d2[3] == d2[0])
    return dict(npar=npar, nright=nright, alleq=alleq, kite=adj, d2=d2)

def run(order, sides):
    # a chart that asks the questions in `order`; each Yes leaves at that question's end box
    tests = {'all3': (lambda s: len(set(s)) == 1, 'equilateral'), 'two': (lambda s: len(set(s)) < 3, 'isosceles')}
    for q in order:
        if tests[q][0](sides):
            return tests[q][1]
    return 'scalene'

# 1
assert [tri(5, 12, 9), tri(6, 15, 9), tri(11, 4, 6), tri(8, 14, 8)] == [True, False, False, True]
assert 15 + 9 > 6                         # last two against the first says 6, 15, 9 makes a triangle
assert 6 + 9 == 15 and 4 + 6 == 10 < 11 and 5 + 9 == 14 > 12 and 8 + 8 == 16 > 14
assert 15 + 6 > 9 and 11 + 4 > 6          # the wrong pair of lengths says both of these make a triangle
# 2
third = 180 - 28 - 62
assert third == 90 and len({28, 62, third}) == 3
assert angle_name([28, 62, third]) == 'right-angled' and angle_name([28, 62]) == 'acute-angled'
# 3
sq, rect = props([(0, 0), (2, 1), (1, 3), (-1, 2)]), props([(0, 0), (6, 0), (6, 4), (0, 4)])
assert sq['nright'] == 4 and sq['alleq'] and rect['nright'] == 4 and not rect['alleq']
# 4
assert tri(11, 8, 6) and side_name(11, 8, 6) == 'scalene' and run(['all3', 'two'], (11, 8, 6)) == 'scalene'
# 5
assert tri(11, 6, 6) and side_name(11, 6, 6) == 'isosceles'
# 6
opts = [5, 7, 12, 17, 19]
assert [t for t in opts if tri(6, 11, t)] == [7, 12]
assert 6 + 5 == 11 and 6 + 11 == 17 and 6 + 11 < 19 and 11 - 6 == 5
# 7
A, B = props([(0, 0), (6, 0), (7, 3), (1, 3)]), props([(0, 2), (3, 0), (7, 2), (3, 4)])
C, D = props([(0, 0), (6, 0), (4, 3), (0, 3)]), props([(0, 0), (3, 1), (4, 4), (1, 3)])
assert A['npar'] == 2 and not A['alleq'] and A['nright'] == 0 and not A['kite']
assert B['kite'] and B['npar'] == 0 and not B['alleq'] and B['nright'] == 0
assert C['npar'] == 1 and not C['kite'] and len(set(C['d2'])) == 4
assert D['alleq'] and D['npar'] == 2 and D['nright'] == 0
# only one way to give the four names to the four shapes
from itertools import permutations
fits = {'kite': lambda p: p['kite'], 'parallelogram': lambda p: p['npar'] == 2, 'rhombus': lambda p: p['alleq'], 'trapezium': lambda p: p['npar'] == 1}
ways = [w for w in permutations([A, B, C, D]) if all(fits[n](p) for n, p in zip(['kite', 'parallelogram', 'rhombus', 'trapezium'], w))]
assert len(ways) == 1 and ways[0][0] is B and ways[0][1] is A and ways[0][2] is D and ways[0][3] is C
# 8
assert run(['two', 'all3'], (8, 8, 8)) == 'isosceles' and run(['all3', 'two'], (8, 8, 8)) == 'equilateral'
# 9
lean = props([(0, 0), (3, 1), (4, 4), (1, 3)])
assert lean['alleq'] and lean['nright'] == 0 and sq['alleq'] and sq['nright'] == 4      # a rhombus: sometimes
assert rect['npar'] == 2 and sq['npar'] == 2                                            # a rectangle: always
assert A['npar'] == 2 and D['npar'] == 2                                                # a parallelogram: never one pair
```
