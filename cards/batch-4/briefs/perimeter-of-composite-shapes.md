# Brief: perimeter-of-composite-shapes

| | |
|---|---|
| Title | Perimeter of composite shapes |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M01 (problems involving the perimeter of irregular and composite shapes), elaboration 3 (perimeter by sums of line segments). SA: "Attributes such as length, area, volume, rates and angles of 1-, 2- and 3-dimensional objects including irregular and composite shapes can be quantified with appropriate units and used to solve problems in a range of contexts". |
| Unit | Perimeter, area and circles, lesson 1 of 4 |
| Copy from | `area-of-triangles` (`triGrid`, shapes on a grid, tappable sides); the pilots for `makeAnswer`, `makeChoices`, `makeClaims`, `whyBox`. |
| New components | `compPic(o)`: a composite shape drawn to scale from its corner points, with right-angle marks, a label on each side (or a blue `?` for a side to find, or no label) and tappable sides; a line inside the shape (where two parts join) can be drawn dashed. `makeWalk(host, o, ctx)`: the student taps the sides one after another to walk around the shape; each tapped side lights up and a running total builds. The next three lessons copy `compPic`. |
| Target misconception | Adding only the sides that have a number on them, and counting a line inside the shape as part of the perimeter. No source claimed. |
| Terms | `perimeter`, `composite shape` |
| Not in this lesson | Curved edges (see `circumference`). Area (next lesson). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 7.

## Cards

Section "All the way round"
1. Hook: an L-shaped garden bed with four of its six sides labelled. How much edging goes all the way round? Typed. Plan for the sum of the four labelled sides. This card surfaces the target misconception.
2. `[2P]` Another L shape. Part 1: type the missing horizontal side. Part 2: type the missing vertical side.
3. `makeWalk`: a shape made of two rectangles, with the join drawn dashed. Tap every side that is part of the perimeter. The check is that every outside side is chosen and the join is not.
4. `[B]` **Perimeter** is the distance around the outside. Find any missing sides first. A line inside the shape is not part of it.

Section "Notches"
5. A T shape or U shape with enough lengths to find the rest. Type the perimeter.
6. Choices: a rectangle with a rectangular notch cut from one corner. Its perimeter, compared with the whole rectangle, is the same (right); smaller; larger.
7. `[2P]` An L shape drawn inside its surrounding rectangle (dashed). Part 1: the perimeter of the rectangle. Part 2: the perimeter of the L shape.
8. A rectangle with a notch cut into the middle of one side, with the notch's depth labelled. Type the perimeter. Plan for the rectangle's perimeter (the two extra sides are missed).
9. `[B]` A notch at a corner leaves the perimeter the same. A notch in the middle of a side adds two more sides.

Section "Using it"
10. A rectangle with a right-angled triangle joined to one end (the slanted side is labelled, and the join is dashed). Type the perimeter. Plan for including the join.
11. A shape with lengths in centimetres and metres. Type the perimeter in metres.
12. The perimeter of a composite shape and all but one of its sides are given. Type the missing side.
13. A yard shaped as a composite shape, and fencing at a price per metre. Type the cost.
14. Choices: two shapes, each made from the same number of unit squares. Which has the greater perimeter? Feedback: the same area does not mean the same perimeter.
15. Claims. "To find a perimeter, add the numbers written on the shape" (disagree). "Cutting a square out of a corner of a rectangle does not change its perimeter" (agree). "Two shapes with the same area have the same perimeter" (disagree).

## Finish
- Perimeter is the distance around the outside.
- Find the missing sides before adding.
- Lines inside the shape do not count.
- Area and perimeter are different measurements.

## Numbers
Chosen by the run (30 Dec 2026). Every shape is drawn to scale from the corner points below (in the units of the card, y upwards). Every corner is a right angle except the two ends of a slanted side (cards 10 and 12).

1. L-shaped garden bed, corners (0,0) (11,0) (11,3) (5,3) (5,7) (0,7). Labelled: 11 m, 3 m, 5 m, 7 m. Not labelled: 6 m and 4 m. Answer 36 m. Wrong: 26 (the four labelled sides), 30 and 32 (one missing side found), 77 (11 x 7), 18 (11 + 7).
2. L shape, corners (0,0) (12,0) (12,9) (5,9) (5,6) (0,6). Labelled: 12 cm, 9 cm, 7 cm, 6 cm. Part 1: the missing horizontal side, 5 cm. Wrong: 19 (12 + 7), 7, 12, 3 (the vertical one), 6. Part 2: the missing vertical side, 3 cm. Wrong: 15 (9 + 6), 6, 9, 5.
3. Two rectangles, corners (0,0) (9,0) (9,4) (4,4) (4,7) (0,7), join from (4,0) to (4,4) drawn dashed and labelled 4 m. Six outside sides: 9, 4, 5, 3, 4, 7 m (total 32 m). Answer: all six outside sides and not the join. With the join the total would be 36.
5. T shape, corners (3,0) (8,0) (8,7) (12,7) (12,9) (0,9) (0,7) (3,7). Labelled: 5 cm, 7 cm (both sides of the stem), 2 cm, 12 cm, 3 cm. Not labelled: 4 cm and 2 cm. Answer 42 cm. Wrong: 36 (the six labelled sides), 38 and 40 (one missing side found). (The left side of the stem was labelled after the independent check: without it the two left sides were fixed only as a pair.)
6. An 8 m by 5 m rectangle with a 3 m by 2 m rectangle cut from one corner. Answer: the same (26 m and 26 m). Wrong: smaller, larger.
7. L shape inside a 14 m by 9 m rectangle; the cut-off corner is 6 m by 4 m (dashed). Part 1: the rectangle, 46 m. Wrong: 23 (one of each side), 126 (14 x 9), 33 (14 + 9 + 6 + 4). Part 2: the L shape, 46 m (the same as part 1: that is the idea of the card, so here the right answer is a number the student has just found). Wrong: 36 (46 - 6 - 4), 56 (46 + 6 + 4), 33.
8. A 12 m by 7 m rectangle with a notch 4 m wide and 3 m deep in the top side, 5 m from the left. Labelled: 12 m, 7 m, 3 m (depth), 4 m (width) and 5 m (the piece of the top to the left of the notch); the 4 m and 5 m are trap numbers, so that doubling the labelled numbers does not give the answer. Answer 44 m. Wrong: 38 (the rectangle), 41 (one side of the notch), 48 (the bottom of the notch added as well), 31 (the labelled numbers), 62 (the labelled numbers doubled), 34 (38 - 4).
10. Rectangle 7 m by 8 m with a right-angled triangle (8 m, 6 m, 10 m) on its right end: corners (0,0) (13,0) (7,8) (0,8), join from (7,0) to (7,8) dashed and labelled 8 m. Labelled: 13 m, 10 m (slanted), 7 m, 8 m. Answer 38 m. Wrong: 46 (with the join), 28 and 30 and 31 and 25 (a side missed).
11. L-shaped desk top with every side labelled: 2 m, 150 cm, 80 cm, 60 cm, 120 cm, 90 cm. Answer 7 m (700 cm). Wrong: 502 (the numbers as they stand), 700 (centimetres), 70 and 0.7 (conversion), 5 (the 2 m side missed).
12. Rectangle 5 m by 5 m with a right-angled triangle (5 m, 12 m, 13 m) on its right end: corners (0,0) (17,0) (5,5) (0,5). Perimeter 40 m; labelled 17 m, 5 m, 5 m. Answer: the slanted side, 13 m. Wrong: 27 (the three known sides), 67 (40 + 27), 40, 12 (17 - 5).
13. L-shaped yard, corners (0,0) (15,0) (15,6) (9,6) (9,10) (0,10). Labelled: 15 m, 6 m, 9 m, 10 m. Not labelled: 6 m and 4 m. Perimeter 50 m; fencing $12 a metre. Answer $600. Wrong: 480 (40 m priced), 50 (the perimeter), 62 (50 + 12), 40, 552 and 528 (one missing side found).
14. Shape A: a 4 by 3 rectangle. Shape B: corners (0,0) (5,0) (5,3) (4,3) (4,2) (1,2) (1,3) (0,3). Each is 12 unit squares. Perimeters 14 and 18 units. Answer: Shape B. Wrong: Shape A, they are the same.
15. Claims: disagree, agree, disagree (fixed by the brief). The numbers quoted come from cards 1 and 14.

```python
from math import dist
def per(pts): return sum(dist(pts[i], pts[(i + 1) % len(pts)]) for i in range(len(pts)))
def sides(pts): return [dist(pts[i], pts[(i + 1) % len(pts)]) for i in range(len(pts))]
def area(pts): return abs(sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))) / 2
# 1
s1 = [(0, 0), (11, 0), (11, 3), (5, 3), (5, 7), (0, 7)]
assert sides(s1) == [11, 3, 6, 4, 5, 7] and per(s1) == 36
assert 36 not in (11 + 3 + 5 + 7, 26 + 6, 26 + 4, 11 * 7, 11 + 7, 11, 3, 5, 7) and 11 + 3 + 5 + 7 == 26
# 2
s2 = [(0, 0), (12, 0), (12, 9), (5, 9), (5, 6), (0, 6)]
assert sides(s2) == [12, 9, 7, 3, 5, 6] and 12 - 7 == 5 and 9 - 6 == 3
assert 5 not in (12 + 7, 7, 12, 3, 6, 9) and 3 not in (9 + 6, 6, 9, 5, 12, 7)
# 3
s3 = [(0, 0), (9, 0), (9, 4), (4, 4), (4, 7), (0, 7)]
assert sides(s3) == [9, 4, 5, 3, 4, 7] and per(s3) == 32 and per(s3) + 4 == 36
# 5
s5 = [(3, 0), (8, 0), (8, 7), (12, 7), (12, 9), (0, 9), (0, 7), (3, 7)]
assert sides(s5) == [5, 7, 4, 2, 12, 2, 3, 7] and per(s5) == 42
assert 5 + 7 + 2 + 12 + 3 + 7 == 36 and 42 not in (36, 36 + 4, 36 + 2, 5, 7, 2, 12, 3) and 12 - 3 - 5 == 4 and 7 + 2 - 7 == 2
# 6
s6 = [(0, 0), (8, 0), (8, 3), (5, 3), (5, 5), (0, 5)]
assert sides(s6) == [8, 3, 3, 2, 5, 5] and per(s6) == 26 == 2 * (8 + 5) and area(s6) == 8 * 5 - 3 * 2 < 8 * 5
# 7
s7 = [(0, 0), (14, 0), (14, 5), (8, 5), (8, 9), (0, 9)]
assert 2 * (14 + 9) == 46 and sides(s7) == [14, 5, 6, 4, 8, 9] and per(s7) == 46
assert 46 not in (14 + 9, 14 * 9, 14 + 9 + 6 + 4, 46 - 6 - 4, 46 + 6 + 4)
# 8
s8 = [(0, 0), (12, 0), (12, 7), (9, 7), (9, 4), (5, 4), (5, 7), (0, 7)]
assert sides(s8) == [12, 7, 3, 3, 4, 3, 5, 7] and per(s8) == 44 == 2 * (12 + 7) + 2 * 3
assert 44 not in (2 * (12 + 7), 38 + 3, 38 + 3 + 4 + 3, 12 + 7 + 3 + 4 + 5, 2 * (12 + 7 + 3 + 4 + 5), 38 - 4) and 12 + 7 + 3 + 4 + 5 == 31 and 12 - 5 - 4 == 3
# 10
s10 = [(0, 0), (13, 0), (7, 8), (0, 8)]
assert sides(s10) == [13, 10, 7, 8] and per(s10) == 38 and 6 * 6 + 8 * 8 == 10 * 10
assert 38 not in (38 + 8, 13 + 7 + 8, 13 + 10 + 7, 13 + 10 + 8, 10 + 7 + 8, 13, 10, 7, 8)
# 11 (in centimetres)
s11 = [(0, 0), (200, 0), (200, 150), (120, 150), (120, 90), (0, 90)]
assert sides(s11) == [200, 150, 80, 60, 120, 90] and per(s11) == 700 and 700 / 100 == 7
assert 7 not in (2 + 150 + 80 + 60 + 120 + 90, 700, 70, 0.7, 5, 2) and 2 + 150 + 80 + 60 + 120 + 90 == 502
# 12
s12 = [(0, 0), (17, 0), (5, 5), (0, 5)]
assert sides(s12) == [17, 13, 5, 5] and per(s12) == 40 and 40 - (17 + 5 + 5) == 13
assert 13 not in (17 + 5 + 5, 40 + 27, 40, 17 - 5, 17, 5)
# 13
s13 = [(0, 0), (15, 0), (15, 6), (9, 6), (9, 10), (0, 10)]
assert sides(s13) == [15, 6, 6, 4, 9, 10] and per(s13) == 50 and 50 * 12 == 600
assert 15 + 6 + 9 + 10 == 40 and 600 not in (40 * 12, 50, 50 + 12, 40, 46 * 12, 44 * 12) and 40 * 12 == 480
# 14
a14 = [(0, 0), (4, 0), (4, 3), (0, 3)]
b14 = [(0, 0), (5, 0), (5, 3), (4, 3), (4, 2), (1, 2), (1, 3), (0, 3)]
assert area(a14) == area(b14) == 12 and per(a14) == 14 and per(b14) == 18 and per(b14) > per(a14)
# no answer repeats on consecutive cards (1, 2a, 2b, 5, 7a, 7b is the brief's own repeat, 8, 10, 11, 12, 13)
ans = [36, 5, 3, 42, 46, 44, 38, 7, 13, 600]
assert all(ans[i] != ans[i + 1] for i in range(len(ans) - 1)) and len(set(ans)) == len(ans)
```
