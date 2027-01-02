# Brief: area-of-parallelograms

| | |
|---|---|
| Title | Area of parallelograms |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M01, elaborations 1 (use the rectangle to derive the area of a parallelogram, given its perpendicular height) and 3 (practical problems; different combinations of dimensions that give one area). SA: "Measurable attributes of 2-dimensional shapes and 3-dimensional objects can be determined based on the known properties of the shape or solid". |
| Unit | Area and volume, lesson 2 of 4 |
| Copy from | `area-of-triangles` (`triGrid`, `triPic`, `makeSlide`: shapes on a grid, labelled still pictures, tappable sides). |
| New components | `makeCut(host, o, ctx)`: a parallelogram on a grid; the student slides the right-angled triangle from one end to the other to make a rectangle. `makeLean(host, o, ctx)`: a parallelogram with a slider, in two modes: "shear" keeps the base and the perpendicular height (a stack of cards pushed over), "hinge" keeps the four side lengths (a hinged frame pushed over, so the height drops). `paraPic(o)`: a still labelled parallelogram, to scale, with tappable sides. |
| Target misconception | Multiplying the two side lengths (base × slanted side), as for a rectangle. No source claimed. |
| Terms | `parallelogram`, `perpendicular height`, `area` |
| Not in this lesson | Trapeziums, rhombuses and kites by formula. Composite shapes (Year 8). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8, 13.

## Cards

Section "Cut and slide"
1. Hook: a parallelogram and a rectangle on one grid, with the same base and the same height. Choices: which has the greater area? The rectangle; the parallelogram; they are the same (right). On a win, the cut-and-slide is shown.
2. `[2P]` `makeCut`: slide the triangle across to make a rectangle. Part 1: the area of the rectangle. Part 2: so the area of the parallelogram. Plan for an answer that changes after the slide (no area is lost or added).
3. A parallelogram with its base, slanted side and perpendicular height labelled. Tap the two lengths that multiply to give the area. Plan for base and slanted side. This card surfaces the target misconception.
4. `[B]` Area of a parallelogram = base × **perpendicular height**.

Section "Base and height"
5. Type the area. Base, height and slanted side are all labelled. Plan for base × slanted side.
6. A parallelogram that leans so far that its height is drawn outside it, from the base extended. Type the area. Plan for the slanted side and for the extended length.
7. `makeLean` in shear mode: the same base and height as the shape leans. Choices: the area stays the same (right); gets smaller; gets bigger.
8. `[2P]` `makeLean` in hinge mode: four strips of fixed length, hinged at the corners, pushed over. Part 1, choices: the area stays the same; gets smaller (right); gets bigger. Part 2: type the area at the position shown (side lengths and the new height are labelled). Plan for "stays the same" (the sides have not changed) and for base × side.
9. `[B]` The sides can stay the same length while the area changes. Only the base and the **perpendicular height** decide the area.

Section "Using the formula"
10. The area and the base are given. Type the perpendicular height.
11. Choose all that apply: a parallelogram with two bases and the height that goes with each (four labelled lengths). Which calculations give its area? Each base × its own height (two right answers); base × other side; a base × the other base's height.
12. A parallelogram cut along a diagonal into two triangles. The parallelogram's area is given. Type the area of one triangle. Plan for the whole area. Feedback links back to half of base × height.
13. `[2P]` A garden bed shaped as a parallelogram, lengths in metres, turf at a price per square metre. Part 1: the area. Part 2: the cost.
14. Choose all that apply: which base and height pairs give a stated area? Three right pairs and two wrong ones (one that adds to the area, one that uses the perimeter idea).
15. Claims. Three students and one parallelogram: one multiplies base by slanted side (disagree); one multiplies base by perpendicular height (agree); one says "push a rectangle over and its area stays the same as long as its sides do" (disagree: card 8).

## Finish
- A parallelogram can be cut and slid into a rectangle with the same base and height.
- Area = base × perpendicular height.
- The slanted side is not used.
- Any side can be the base, with the height that is perpendicular to it.

## Numbers
Chosen by the build run. In every picture the top is shifted along by a whole number of units and every labelled slanted side is a whole number, so the pictures are to scale.

1. A rectangle and a parallelogram, each base 5 and height 3 squares (the parallelogram's top is 2 along). Both 15 squares. Answer: they are the same.
2. Base 6 cm, height 4 cm, top 3 cm along (slanted side 5 cm, not labelled). Part 1 (the rectangle after the slide) answer 24. Wrong: 36 (the full 9 cm width), 20 (the distance around), 10 (6 + 4), 12 (halved). Part 2 (the parallelogram) answer 24. Wrong: 30 (the 6 cm² triangle added on, or 6 × 5), 18 (the triangle taken away), 36 (full width), 12 (halved).
3. Base 11 cm, slanted side 10 cm, height 8 cm. Answer: the base and the height (11 × 8 = 88). Wrong: base and slanted side; slanted side and height.
5. Base 9 cm, slanted side 13 cm, height 12 cm. Answer 108. Wrong: 117 (base × slanted side), 54 (halved, as for a triangle), 156 (slanted side × height).
6. Base 7 cm, extension 5 cm, height 9 cm, slanted side 15 cm. Answer 63. Wrong: 105 (slanted side), 108 (extension added to the base), 45 (extension × height), 135 (slanted side × height), 31.5 (halved).
7. Shear: base 5 cm, height 4 cm, top 0 to 7 cm along. 20 cm² at every position. Answer: stays the same.
8. Hinge: strips of 12 cm and 10 cm. Part 1: the area gets smaller. Part 2: pushed over until the height is 6 cm (top 8 cm along). Answer 72. Wrong: 120 (12 × 10, the upright rectangle), 60 (side × height, or the upright rectangle halved), 36 (halved), 96 (12 × 8, the area when the top is 6 cm along, which the Why? of part 1 shows).
10. Area 84 cm², base 12 cm. Answer 7. Wrong: 14 (the area doubled first, as for a triangle), 72 (84 − 12), 96 (84 + 12), 1008 (84 × 12).
11. Sides 15 cm and 10 cm; height 8 cm on the 15 cm base and 12 cm on the 10 cm side. Area 120. Right: 15 × 8 and 10 × 12. Wrong: 15 × 10 = 150, 15 × 12 = 180.
12. Parallelogram of 54 cm² (base 9 cm, height 6 cm). Answer 27. Wrong: 54 (the whole), 108 (doubled).
13. Base 9 m, height 4 m, slanted sides 5 m, turf $15 per m². Part 1 answer 36. Wrong: 45 (slanted side), 18 (halved, or 9 + 4 + 5), 28 (the distance around), 20 (side × height), 13 (9 + 4). Part 2 answer 540. Wrong: 675 (45 × 15), 51 (36 + 15), 270 (18 × 15).
14. Area 30 cm². Right: base 5 height 6; base 10 height 3; base 15 height 2. Wrong: base 9 height 6 (2 × (9 + 6) = 30), base 24 height 6 (24 + 6 = 30).
15. Base 14 cm, slanted side 5 cm, height 4 cm. Ava 14 × 5 = 70 (disagree), Ben 14 × 4 = 56 (agree), Cam: a rectangle pushed over keeps its area if its sides keep their lengths (disagree: card 8).

```python
from math import hypot
# 1
assert 5 * 3 == 15
# 2: the triangle that slides is 3 by 4
assert hypot(3, 4) == 5 and 6 * 4 == 24 and 3 * 4 / 2 == 6
assert 24 not in ((6 + 3) * 4, 2 * (6 + 4), 6 + 4, 6 * 4 / 2, 24 + 6, 6 * 5, 24 - 6, 6, 4)
# 3: top 6 along
assert hypot(6, 8) == 10 and 11 * 8 == 88 and 88 not in (11 * 10, 10 * 8)
# 5: top 5 along
assert hypot(5, 12) == 13 and 9 * 12 == 108
assert 108 not in (9 * 13, 9 * 12 / 2, 13 * 12, 9 + 12, 9, 13, 12)
# 6: top 12 along, so the extension is 12 - 7
assert hypot(12, 9) == 15 and 12 - 7 == 5 and 7 * 9 == 63
assert 63 not in (7 * 15, (7 + 5) * 9, 5 * 9, 15 * 9, 7 * 9 / 2, 7, 5, 9, 15)
# 7
assert all(5 * 4 == 20 for top in range(8))
# 8: pushed over until the top is 8 along
assert hypot(8, 6) == 10 and 12 * 6 == 72 and 72 < 12 * 10
assert 72 not in (12 * 10, 10 * 6, 12 * 6 / 2, 12 * 8, 12, 10, 6)
# 10
assert 84 / 12 == 7 and 12 * 7 == 84 and 7 not in (2 * 84 / 12, 84 - 12, 84 + 12, 84 * 12, 84, 12)
# 11: top 6 along; the height on the 10 cm side is area / 10
assert hypot(6, 8) == 10 and 15 * 8 == 120 == 10 * 12 and 15 * 10 != 120 and 15 * 12 != 120
# 12
assert 9 * 6 == 54 and 54 / 2 == 27 == 9 * 6 / 2 and 27 not in (54, 2 * 54)
# 13: top 3 along
assert hypot(3, 4) == 5 and 9 * 4 == 36 and 36 not in (9 * 5, 9 * 4 / 2, 2 * (9 + 5), 5 * 4, 9 + 4, 9, 4, 5)
assert 36 * 15 == 540 and 540 not in (45 * 15, 36 + 15, 18 * 15, 36, 15)
# 14
assert 5 * 6 == 10 * 3 == 15 * 2 == 30 and 9 * 6 != 30 and 2 * (9 + 6) == 30 and 24 * 6 != 30 and 24 + 6 == 30
# 15: top 3 along
assert hypot(3, 4) == 5 and 14 * 5 == 70 and 14 * 4 == 56 != 70
```
