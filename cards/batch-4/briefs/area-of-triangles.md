# Brief: area-of-triangles

| | |
|---|---|
| Title | Area of triangles |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M01, elaborations 1 and 2 (a triangle is half of an appropriate rectangle; sliding the vertex at a fixed height leaves the area unchanged) and 3 (a practical problem: the cost of a shade sail). SA: "Measurable attributes of 2-dimensional shapes and 3-dimensional objects can be determined based on the known properties of the shape or solid". |
| Unit | Area and volume, lesson 1 of 4 |
| Copy from | `irrationals-in-measurement` (`makeDots` for shapes on a grid, `rightAngle`); the pilots for `makeAnswer`, `makeChoices`, `makeClaims`, `whyBox`; `makePick` in `index-laws`. |
| New components | `triGrid(host, o)`: a triangle on a square grid inside its surrounding rectangle (dashed), with options to show the perpendicular height and to shade the two right-angled halves. `makeSlide(host, o, ctx)`: the same triangle with a top vertex the student drags along a line parallel to the base (it snaps to grid points, plus and minus buttons on a phone). `triPic(o)`: a still, labelled triangle drawn to scale from base, height and where the top sits, with tappable sides. Later lessons copy all three. |
| Target misconception | Using a slanted side as the height, or multiplying base by height without halving. No source claimed. |
| Terms | `area`, `perpendicular height` |
| Not in this lesson | Parallelograms (next lesson). Composite shapes (Year 8). Rearranging the formula beyond finding one missing length. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 9, 13.

## Cards

Section "Half a rectangle"
1. Hook: a right-angled triangle on a grid, inside its rectangle. The rectangle's area is given. What is the triangle's area? Typed. Plan for the rectangle's area (no halving).
2. `[2P]` A triangle whose top is above the base, with its perpendicular height drawn. The height cuts it into two right-angled triangles, each half of its own rectangle. Part 1: the area of the left triangle. Part 2: the area of the whole triangle. Plan for the whole surrounding rectangle and for one part only.
3. Choices: what fraction of the surrounding rectangle is this triangle, wherever its top sits along the far side? One half (right); one third; it depends where the top is. The feedback for "it depends" points back to the two halves in card 2.
4. `[B]` Area of a triangle = **half** of base × **perpendicular height**. The height meets the base at a right angle.

Section "Which length is the height?"
5. A triangle with its base, one slanted side and its perpendicular height all labelled. Tap the perpendicular height. Plan for the slanted side. This card surfaces the target misconception.
6. The same kind of triangle with three labelled lengths. Type the area. Plan for half of base × slanted side, and for base × height.
7. A triangle turned so that its base is a vertical side and its height runs across. Type the area. Plan for answers that pair the base with the wrong length.
8. An obtuse-angled triangle whose height falls outside it, on the base extended (dashed). The extra length of the extension is labelled as well. Type the area. Plan for using the slanted side, and for adding the extension to the base.
9. `[2P]` `makeSlide`: drag the top of a triangle along a line parallel to its base. Part 1, choices: as the triangle leans, its area stays the same (right); gets bigger; gets smaller. Part 2: type the area of the leaning triangle (its slanted sides are labelled, as trap numbers). Plan for "bigger" (the sides get longer).
10. `[B]` Same base and same perpendicular height: **same area**, however far the triangle leans.

Section "Using the formula"
11. Choices: a triangle with lengths in metres. Its area is a number of: m; m² (right); m³. Feedback: two lengths are multiplied.
12. The area and the base are given. Type the perpendicular height. Plan for area ÷ base (the doubling is missed).
13. `[2P]` A triangular shade sail, base and height in metres, cloth at a price per square metre. Part 1: the area. Part 2: the cost. Plan for the cost of the surrounding rectangle.
14. Choose all that apply: four triangles on a grid. Which have the same area as triangle A? Include one that leans (same base and height), one with double the base and half the height, and one that only looks similar in size.
15. Claims. Three students find the area of one triangle with base, height and slanted side labelled: one uses half of base × slanted side (disagree); one uses half of base × height (agree); one uses base × height ÷ 2 and says it is the same thing (agree).

## Finish
- A triangle is half of the rectangle around it.
- Area = half of base × perpendicular height.
- The height meets the base at a right angle. It can be inside the triangle, along a side, or outside.
- Same base and same height: same area.

## Numbers
Chosen by the build run. Every slanted side that carries a label is a whole number, so the pictures are to scale.

1. Rectangle 5 cm by 4 cm on a 1 cm grid, area 20 cm² (given). Answer 10. Wrong: 20 (no halving), 9 (5 + 4), 18 (the distance around).
2. Base 7 cm, height 4 cm, the height meets the base 3 cm from the left. Part 1 (left triangle) answer 6. Wrong: 12 (its rectangle), 7 (3 + 4). Part 2 (whole triangle) answer 14. Wrong: 28 (the surrounding rectangle), 6 and 8 (one part only), 16 (the right-hand rectangle), 22 (6 + 16).
3. Three 4 cm by 3 cm rectangles, tops 1 cm, 2 cm and 4 cm along. Each triangle covers 6 of 12 squares. Answer: one half.
5. Base 14 cm, slanted sides 13 cm and 15 cm, height 12 cm. Answer: the 12 cm dashed line.
6. Base 11 cm, slanted side 10 cm, height 8 cm. Answer 44. Wrong: 55 (slanted side), 88 (no halving), 40 (slanted side with the height), 110 (slanted side, no halving).
7. Base 9 cm (vertical), height 12 cm (across), slanted side 13 cm. Answer 54. Wrong: 58.5 (base with the slanted side), 78 (height with the slanted side), 108 (no halving), 117 (9 × 13).
8. Base 7 cm, extension 6 cm, height 8 cm, slanted side 10 cm. Answer 28. Wrong: 35 (slanted side), 52 (extension added to the base), 56 (no halving), 24 (extension used as the base), 104 (extension added, no halving), 40 (slanted side with the height).
9. Base 4 cm, height 12 cm, top slides 0 to 9 cm along (starts at 2). Part 1: the area stays the same. Part 2: top 9 cm along, slanted sides 15 cm and 13 cm. Answer 24. Wrong: 48 (no halving), 26 and 30 (a slanted side as the height; 30 is also half of 5 × 12, the 5 cm past the base used as the base), 97.5 (the two slanted sides), 54 (extension added to the base).
11. Base 10 m, height 6 m, area 30. Answer: m².
12. Area 36 cm², base 9 cm. Answer 8. Wrong: 4 (36 ÷ 9), 2 (36 halved, then ÷ 9), 72 (double the area), 18 (half the area).
13. Base 6 m, height 5 m, cloth $40 per m². Part 1 answer 15. Wrong: 30 (no halving), 11 (6 + 5). Part 2 answer 600. Wrong: 1200 (the rectangle), 55 (15 + 40), 440 (11 × 40).
14. On a 1 cm grid: A base 4, height 4; B base 4, height 4, leaning; C base 8, height 2; D base 5, height 3. Areas 8, 8, 8 and 7.5. Answer: B and C.
15. Base 15 cm, height 8 cm, slanted side 10 cm. Ava 75 (disagree), Ben 60 (agree), Cam 60 (agree).

```python
from math import hypot
# 1
assert 5 * 4 == 20 and 20 / 2 == 10 and 10 not in (20, 5 + 4, 2 * (5 + 4))
# 2
assert 3 * 4 / 2 == 6 and 6 not in (3 * 4, 3 + 4, 7 * 4 / 2)
assert 3 * 4 / 2 + 4 * 4 / 2 == 14 == 7 * 4 / 2 and 14 not in (7 * 4, 6, 8, 16, 6 + 16)
# 3
assert all(4 * 3 / 2 == 6 == 12 / 2 for top in (1, 2, 4))
# 5: 13-14-15 triangle, height 12 meets the base 5 from the left
assert hypot(5, 12) == 13 and hypot(14 - 5, 12) == 15
# 6: height meets the base 6 from the left
assert hypot(6, 8) == 10 and 11 * 8 / 2 == 44
assert 44 not in (11 * 10 / 2, 11 * 8, 10 * 8 / 2, 11 * 10, 11 + 8, 11, 10, 8)
# 7: height meets the base 5 from one end
assert hypot(5, 12) == 13 and 9 * 12 / 2 == 54
assert 54 not in (9 * 13 / 2, 12 * 13 / 2, 9 * 12, 9 * 13, 9 + 12, 9, 12, 13)
# 8
assert hypot(6, 8) == 10 and 7 * 8 / 2 == 28
assert 28 not in (7 * 10 / 2, (7 + 6) * 8 / 2, 7 * 8, 6 * 8 / 2, (7 + 6) * 8, 10 * 8 / 2, 7, 6, 8, 10)
# 9: top 9 along, base 4
assert hypot(9, 12) == 15 and hypot(9 - 4, 12) == 13 and 4 * 12 / 2 == 24
assert 24 not in (4 * 12, 4 * 13 / 2, 4 * 15 / 2, 5 * 12 / 2, 13 * 15 / 2, (4 + 5) * 12 / 2, 4, 12, 13, 15, 5)
# 11
assert 10 * 6 / 2 == 30
# 12
assert 2 * 36 / 9 == 8 and 9 * 8 / 2 == 36 and 8 not in (36 / 9, 36 / 2 / 9, 2 * 36, 36 / 2, 36, 9)
# 13
assert 6 * 5 / 2 == 15 and 15 not in (6 * 5, 6 + 5, 6, 5)
assert 15 * 40 == 600 and 600 not in (6 * 5 * 40, 15 + 40, (6 + 5) * 40, 40, 15)
# 14
assert 4 * 4 / 2 == 8 and 8 * 2 / 2 == 8 and 5 * 3 / 2 == 7.5 != 8
# 15: height meets the base 6 from the left
assert hypot(6, 8) == 10 and 15 * 10 / 2 == 75 and 15 * 8 / 2 == 60 != 75
```
