# Brief: volume-of-prisms

| | |
|---|---|
| Title | Volume of triangular and other prisms |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M02, elaborations 2 (connect the area of the parallel cross-section, the height and the volume of a rectangular or triangular prism to other prisms) and 4 (use spatial reasoning and prediction to derive the formula). SA: "Measurable attributes of 2-dimensional shapes and 3-dimensional objects can be determined based on the known properties of the shape or solid". |
| Unit | Area and volume, lesson 4 of 4 |
| Copy from | `volume-of-rectangular-prisms` (`makeCubes`, `boxPic`); `area-of-triangles` (`triPic`). |
| New components | `prismPic(o)`: a right prism drawn in an oblique view from its cross-section (a triangle, a rectangle or another polygon) and its length, with the cross-section shaded yellow and tappable faces. `makeSlice(host, o, ctx)`: a slider that moves a slice along a solid and shows the shape of the cut (the same all the way along a prism; changing along a pyramid). |
| Target misconception | Using length × width × height on a triangular prism (the half is missed), or taking a rectangular side face as the cross-section. No source claimed. |
| Terms | `right prism`, `cross-section`, `volume` |
| Not in this lesson | Cylinders (Year 9). Composite cross-sections worked out by the student (Year 8): here a cross-section that is not a triangle or rectangle has its area given. Capacity. |

Scored cards: 13. Bridges: 2. Two-part: cards 5, 8.

## Cards

Section "The same slice all the way along"
1. Hook: a rectangular box cut along a diagonal into two matching wedges. The box's volume is given. What is the volume of one wedge? Typed. Plan for the whole box.
2. A triangular prism lying on a rectangular face. Tap the face that is the cross-section (the same shape all the way along). Plan for the rectangular face it rests on.
3. `makeSlice` on three solids: match each to its slices. Triangular prism: always the same triangle. Rectangular prism: always the same rectangle. Square pyramid: squares that change size, so it is not a prism.
4. `[B]` A **right prism** has the same **cross-section** all the way along. Volume = area of the cross-section × length.

Section "Triangular prisms"
5. `[2P]` A triangular prism with the base and height of its triangle and its length labelled. Part 1: the area of the triangular end. Part 2: the volume.
6. In one step: a triangular prism with four labelled lengths (base, perpendicular height and slanted side of the triangle; length of the prism). Type the volume. Plan for base × height × length (no half) and for using the slanted side. This card surfaces the target misconception.
7. A triangular prism standing on its triangular end, so that its length is vertical. Type the volume. Plan for mixing up the triangle's height and the prism's height.
8. `[2P]` A tent. Part 1: the area of the triangular front. Part 2: the volume of air inside.
9. `[B]` Two different heights: the triangle's **perpendicular height** is inside the cross-section; the prism's length joins the two ends.

Section "Other prisms"
10. A prism whose cross-section is not a triangle or rectangle. The area of the cross-section is given. Type the volume.
11. The volume and the area of the cross-section are given. Type the length.
12. Choices: a rectangular prism and a triangular prism with the same base, height and length. The rectangular prism holds: the same; twice as much (right); three times as much.
13. Choose all that apply: for which solids does "area of the cross-section × length" give the volume? Triangular prism, cube and hexagonal prism (right); square pyramid and cone (not prisms).
14. A water trough shaped as a triangular prism, lengths in metres. Type the volume in cubic metres. Plan for the answer without the half.
15. Claims. Three students and one triangular prism: one multiplies base × height × length (disagree); one finds the triangle's area and multiplies by the length (agree); one says any face can be used as the cross-section (disagree).

## Finish
- A right prism has the same cross-section all the way along.
- Volume = area of the cross-section × length.
- For a triangular prism the cross-section is a triangle: half of base × perpendicular height.
- A pyramid or a cone is not a prism: its slices change size.

## Numbers
Chosen by the build run. Every solid is drawn from its numbers in one oblique view (lengths going back are drawn at half length), so the pictures are to scale. Every labelled slanted side is a whole number.

1. A box 8 cm by 3 cm by 4 cm (96 cm³; its edges are not labelled) cut along a diagonal of its front into two wedges. Answer 48. Wrong: 96 (the whole box), 192 (doubled), 32 (a third).
2. A ramp: a right-angled triangle 8 by 3, length 5 (no labels). Answer: the triangle. Wrong: the sloping rectangle, the upright rectangle.
3. A: a rectangular prism (end 4 by 3, length 8): always the same rectangle. B: a square pyramid (base 4 by 4, height 5): squares that change size. C: a triangular prism (base 4, height 3, length 8): always the same triangle.
5. Triangle base 10 cm, height 7 cm; length 6 cm. Part 1 answer 35. Wrong: 70 (no half), 17 (10 + 7). Part 2 answer 210. Wrong: 420 (no half), 41 (35 + 6), 35 (the area), 105 (halved twice).
6. Triangle base 6 cm, height 4 cm, slanted sides 5 cm; length 11 cm. Answer 132. Wrong: 264 (no half), 165 (the slanted side as the height), 330 (slanted side and no half), 12 (the area), 26 (the four lengths added), 23 (12 + 11).
7. Standing on its end: a right-angled triangle with sides of 6 cm and 8 cm about the right angle; the prism is 9 cm high. Answer 216. Wrong: 432 (no half), 27 and 36 (the prism's height used as the triangle's height), 24 (the area), 48 (6 × 8), 23 (added), 33 (24 + 9).
8. A tent: front 8 m wide and 3 m high, slanted sides 5 m; 6 m long. Part 1 answer 12. Wrong: 24 (no half), 20 (the slanted side as the height), 40 (8 × 5), 11 (8 + 3). Part 2 answer 72. Wrong: 144 (no half), 120 (20 × 6), 18 (12 + 6), 12 (the area).
10. A shed: cross-section 14 m² (drawn 4 m wide, walls 3 m, ridge 4 m), 6 m long. Answer 84. Wrong: 42 (halved), 20 (14 + 6), 14 (the area).
11. Volume 150 cm³, cross-section 25 cm² (drawn as a trapezium with parallel sides 6 cm and 4 cm, 5 cm apart). Answer 6. Wrong: 125 (150 − 25), 3 (halved), 12 (doubled), 3750 (150 × 25), 175 (150 + 25).
12. A box and a triangular prism, each with base 8 cm, height 5 cm and length 7 cm (280 cm³ and 140 cm³). Answer: twice as much. Wrong: the same; three times as much.
13. Right: triangular prism, cube, hexagonal prism. Wrong: square pyramid, cone.
14. A trough: triangular end 4 m wide and 3 m deep; 5 m long. Answer 30. Wrong: 60 (no half), 12 (4 × 3, or 4 + 3 + 5), 6 (the area of the end), 20 (width × length), 15 (depth × length). (First chosen as 3 m, 2 m and 7 m, answer 21; changed after the independent check, because the end's area, 3 m², equalled its width, so width × length also gave 21.)
15. Triangle base 12 cm, height 8 cm, slanted sides 10 cm; length 5 cm. Ava: 12 × 8 × 5 = 480 (disagree). Ben: ½ × 12 × 8 = 48, then 48 × 5 = 240 (agree). Cam: any face can be the cross-section (disagree).

```python
from math import hypot
# 1
assert 8 * 3 * 4 == 96 and 96 / 2 == 48 and 48 not in (96, 2 * 96, 96 / 3)
# 5
assert 10 * 7 / 2 == 35 and 35 not in (10 * 7, 10 + 7, 10, 7)
assert 35 * 6 == 210 and 210 not in (10 * 7 * 6, 35 + 6, 35, 35 * 6 / 2, 10, 7, 6)
# 6: half the base is 3
assert hypot(3, 4) == 5 and 6 * 4 / 2 == 12 and 12 * 11 == 132
assert 132 not in (6 * 4 * 11, 6 * 5 / 2 * 11, 6 * 5 * 11, 12, 6 + 4 + 5 + 11, 12 + 11, 6, 4, 5, 11)
# 7
assert 6 * 8 / 2 == 24 and 24 * 9 == 216
assert 216 not in (6 * 8 * 9, 6 * 9 / 2, 8 * 9 / 2, 24, 6 * 8, 6 + 8 + 9, 24 + 9, 6, 8, 9)
# 8: half the base is 4
assert hypot(4, 3) == 5 and 8 * 3 / 2 == 12 and 12 not in (8 * 3, 8 * 5 / 2, 8 * 5, 8 + 3, 8, 3, 5)
assert 12 * 6 == 72 and 72 not in (24 * 6, 20 * 6, 8 * 3 * 5, 12 * 6 / 2, 12 + 6, 12, 6)
# 10: the end is a 4 by 3 rectangle with a triangle 4 wide and 1 high on top
assert 4 * 3 + 4 * 1 / 2 == 14 and 14 * 6 == 84 and 84 not in (14 * 6 / 2, 14 + 6, 14, 6)
# 11
assert (6 + 4) / 2 * 5 == 25 and 150 / 25 == 6 and 6 not in (150 - 25, 150 / 25 / 2, 2 * 150 / 25, 150 * 25, 150 + 25, 150, 25)
# 12
assert 8 * 5 * 7 == 280 and 8 * 5 / 2 * 7 == 140 and 280 == 2 * 140
# 14
assert 4 * 3 / 2 == 6 and 6 * 5 == 30 and 30 not in (4 * 3 * 5, 4 + 3 + 5, 4 * 3, 6, 4 * 5, 3 * 5, 4 * 5 / 2, 3 * 5 / 2, 4, 3, 5)
# 15: half the base is 6
assert hypot(6, 8) == 10 and 12 * 8 * 5 == 480 and 12 * 8 / 2 == 48 and 48 * 5 == 240 != 480
```
