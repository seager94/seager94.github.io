# Brief: similar-shapes

| | |
|---|---|
| Title | Similar shapes and scale factor |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01, elaborations 1 (what it means for shapes to be similar), 2 (use the enlargement transformation to develop sets of similar shapes) and 5 (what changes and what stays the same under a transformation). SA: "Congruency and similarity can be established and used for triangles and other shapes to describe position, location and properties". Sam's decision 6 (25 Dec 2026): map rows 04 and 06 are one lesson. |
| Unit | Similarity, lesson 1 of 3 |
| Copy from | `congruent-shapes` (`pairPic`, `makeFit`); `translations-and-reflections` (`makeShape`, `apply`); `scale-on-maps-and-plans` (scale as a ratio); `makePick` in `index-laws`. |
| New components | `makeEnlarge(host, o, ctx)`: a shape on a grid with a marked centre and a scale-factor control (one half, 1, 1.5, 2 and 3). The image is drawn in purple with rays from the centre through matching corners, and any side or angle can show its size. `apply` gains an enlargement about a point. |
| Target misconception | Adding the same amount to every side to enlarge a shape (Hart 1984), and expecting the angles to be multiplied as well. |
| Terms | `similar`, `enlargement`, `scale factor`, `corresponding sides` |
| Not in this lesson | The effect of a scale factor on area or volume (Year 9). Negative scale factors. Conditions for similar triangles (next lesson). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Enlargement"
1. Hook: a photo with stated width and height and three larger frames. Choices: which frame holds a true enlargement? The one with both lengths multiplied by the same number (right); one with the same amount added to both; one with the lengths swapped. This card surfaces the target misconception.
2. `makeEnlarge`: enlarge a shape with scale factor 2. Then type the length of one side of the image.
3. `[2P]` `makeEnlarge` with scale factor 3. Part 1: a side of the object is given, type the matching side of the image. Part 2, choices: an angle of the object is given; the matching angle of the image is the same (right); three times as large; twice as large.
4. `[B]` An **enlargement** multiplies every length by the **scale factor**. Angles do not change. The shape and its image are **similar**.

Section "Scale factor"
5. A side of a shape and the matching side of its enlargement. Type the scale factor (a decimal such as 2.5).
6. Two similar rectangles: three of the four side lengths are given. Type the fourth. Plan for adding the difference.
7. A scale factor of one half. A side of the object is given. Type the matching side of the image.
8. `[2P]` Two rectangles that are not similar. Part 1: type long side ÷ long side and short side ÷ short side (two boxes). Part 2, choices: are the rectangles similar? No, the two ratios differ (right); yes.
9. `[B]` Shapes are similar when matching angles are equal and matching sides are in the same ratio. Congruent shapes are similar with scale factor 1.

Section "What changes, what stays"
10. A shape is enlarged with scale factor 2. For each of side lengths, angles, shape and perimeter: doubled, or unchanged.
11. A shape's perimeter is given. Type the perimeter of its enlargement with scale factor 3.
12. Choose all that apply: which pairs are always similar? Two squares, two circles and two equilateral triangles (right); two rectangles; two isosceles triangles.
13. A point on a Cartesian plane and an enlargement about the origin with a stated scale factor. Type the image.
14. A logo with stated width and height must be made a stated new width. Type the new height.
15. Claims. "To enlarge a 3 by 5 rectangle, add 2 to each side to get 5 by 7" (disagree). "An enlargement with scale factor 2 doubles every angle" (disagree). "All squares are similar to each other" (agree).

## Finish
- Similar: same shape, sides in the same ratio, equal angles.
- Scale factor = image length ÷ object length.
- Multiply every length by the scale factor. Never add.
- Angles stay the same.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Keep the claims card's numbers.

Chosen by the run (3 Jan 2027). Every shape is drawn to scale from these numbers. Lengths on the grids of cards 2 and 3 are in grid units, and the cards say so.

1. A photo 4 cm wide and 6 cm high. Frame A is 6 cm by 8 cm (2 cm added to each length), frame B is 8 cm by 12 cm (each doubled) and frame C is 6 cm by 4 cm (the two lengths swapped). Right: B. Wrong: A (adding), C.
2. `makeEnlarge`: triangle ABC with A 1 right and 1 up from the centre O, AB = 4 units along the bottom and AC = 2 units up; scale factors one half, 1, 1.5 and 2 are offered (3 would not fit the grid). With scale factor 2 the image of AB is 8 units. Answer 8. Wrong: 6 (4 + 2), 4 (AB itself), 2 (halved).
3. `makeEnlarge`, scale factor fixed at 3, the image hidden until part 1 is right: triangle ABC with A 2 right and 1 up from O, AB = 2 units along the bottom and C 1 up from the middle of AB (so the angle at A is 45°). Part 1: the image of AB. Answer 6. Wrong: 5 (2 + 3), 2, 4 (scale factor 2), 3 (the scale factor). Part 2: the angle at A′. Right: 45°. Wrong: 90° (doubled), 135° (multiplied by 3).
5. Corresponding sides of 4 cm and 14 cm. Answer 3.5. Wrong: 10 (14 − 4), 0.29 (4 ÷ 14), 18 (sum), 56 (product), 3 or 4 (a whole number).
6. Similar rectangles: 8 cm wide and 6 cm high, and ? wide and 9 cm high. Answer 12. Wrong: 11 (adding the difference, 8 + 3), 1.5 (the scale factor), 6.75 (9 × 6 ÷ 8), a length already on the picture.
7. Scale factor one half; a side of 14 cm. Answer 7. Wrong: 28 (doubled), 13.5 (14 − ½), 14.5 (14 + ½), 14.
8. Rectangle A is 10 cm by 4 cm and rectangle B is 14 cm by 8 cm (4 cm added to each side). Part 1: 14 ÷ 10 = 1.4 and 8 ÷ 4 = 2. Wrong: 4 and 4 (the differences), 0.71 (10 ÷ 14), 0.5 (4 ÷ 8). Part 2: not similar. Wrong: yes.
10. A rectangle 3 cm by 2 cm and its image, 6 cm by 4 cm, scale factor 2. Side lengths and perimeter (10 cm to 20 cm) are doubled; angles and shape are unchanged.
11. A triangle with sides of 7 cm, 5 cm and 4 cm, perimeter 16 cm; scale factor 3. Answer 48. Wrong: 19 (16 + 3), 25 (3 cm added to each side), 16, 144 (16 × 9), one side of the image (21, 15 or 12).
12. Right: two squares, two circles, two equilateral triangles. Wrong: two rectangles (2 by 1 and 5 by 1), two isosceles triangles (70°, 70°, 40° and 30°, 30°, 120°).
13. P (4, 3), enlarged from the origin with scale factor 2 (numbers changed by the run: with P (3, 2) and scale factor 3 the scale factor was also the x-coordinate, so 3 × 3 did not show which 3 was used). Answer (8, 6). Wrong: (6, 5) (2 added to each), (6, 8) (swapped), (4, 3), (2, 1.5) (halved), one coordinate only.
14. A logo 6 cm wide and 4 cm high, enlarged to 15 cm wide. Answer 10. Wrong: 13 (4 + 9, adding the difference), 2.5 (the scale factor), 22.5 (15 × 6 ÷ 4), 9 (15 − 6).
15. Claims, the brief's numbers: add 2 to each side of a 3 by 5 rectangle to get 5 by 7 (disagree); scale factor 2 doubles every angle (disagree); all squares are similar (agree).

```python
from math import atan2, degrees, isclose

def enlarge(pts, k): return [(x * k, y * k) for x, y in pts]

# 1: B is the photo with both lengths doubled; A is a different shape; C is the photo's own size, turned on its side
assert (4 * 2, 6 * 2) == (8, 12) and (4 + 2, 6 + 2) == (6, 8) and 6 / 4 != 8 / 6 and 6 / 4 != 4 / 6 and 8 / 4 == 12 / 6
# 2: the image fits a grid 12 by 8 with O at (1, 1) for every scale factor offered; the image of AB
T2 = [(1, 1), (5, 1), (1, 3)]
for k in (0.5, 1, 1.5, 2):
    assert all(0 <= x + 1 <= 12 and 0 <= y + 1 <= 8 for x, y in enlarge(T2, k))
assert not all(x + 1 <= 12 for x, y in enlarge(T2, 3))
i2 = enlarge(T2, 2); assert i2[1][0] - i2[0][0] == 8 and 8 not in (4 + 2, 4, 4 / 2)
# 3: the image fits a grid 14 by 8; no two corners are on one ray from O; the image of AB; the angle at A and at A'
T3 = [(2, 1), (4, 1), (3, 2)]; i3 = enlarge(T3, 3)
assert all(0 <= x + 1 <= 14 and 0 <= y + 1 <= 8 for x, y in i3)
assert len({y / x for x, y in T3}) == 3
assert i3[1][0] - i3[0][0] == 6 and 6 not in (2 + 3, 2, 2 * 2, 3)
for t in (T3, i3):
    assert isclose(degrees(atan2(t[2][1] - t[0][1], t[2][0] - t[0][0])), 45) and t[1][1] == t[0][1]
assert 45 not in (45 * 2, 45 * 3)
# 5
assert 14 / 4 == 3.5 and 3.5 not in (14 - 4, 14 + 4, 14 * 4, 3, 4) and round(4 / 14, 2) == 0.29
# 6
assert 9 / 6 == 1.5 and 8 * 1.5 == 12 and 12 not in (8 + (9 - 6), 9 * 6 / 8, 8, 9, 6) and 8 + (9 - 6) == 11 and 9 * 6 / 8 == 6.75
# 7
assert 14 * 0.5 == 7 and 7 not in (14 * 2, 14 - 0.5, 14 + 0.5, 14)
# 8: 4 cm added to each side; the two ratios differ
assert (10 + 4, 4 + 4) == (14, 8) and 14 / 10 == 1.4 and 8 / 4 == 2 and 1.4 != 2 and isclose(4 * 1.4, 5.6)
assert round(10 / 14, 2) == 0.71 and 4 / 8 == 0.5
# the second bridge
assert 6 / 4 == 1.5 and 3 / 2 == 1.5
# 10
assert (3 * 2, 2 * 2) == (6, 4) and 2 * (3 + 2) == 10 and 2 * (6 + 4) == 20 and 20 == 10 * 2
# 11: a triangle; its perimeter and the image's
assert 5 + 4 > 7 and 7 + 5 + 4 == 16 and (7 * 3, 5 * 3, 4 * 3) == (21, 15, 12) and 21 + 15 + 12 == 48 == 16 * 3
assert 48 not in (16 + 3, (7 + 3) + (5 + 3) + (4 + 3), 16, 16 * 9) and (7 + 3) + (5 + 3) + (4 + 3) == 25 and 16 * 9 == 144
# 12: the counter-examples
assert 5 / 2 != 1 / 1 and 70 + 70 + 40 == 180 and 30 + 30 + 120 == 180
# 13
assert (4 * 2, 3 * 2) == (8, 6) and (8, 6) not in ((4 + 2, 3 + 2), (6, 8), (4, 3), (4 / 2, 3 / 2)) and 8 <= 10 and 6 <= 7 and 2 not in (4, 3)
assert 6 / 8 == 3 / 4 and (3 + 2) / (4 + 2) != 3 / 4          # (8, 6) is on the ray through P; (6, 5) is not
# 14
assert 15 / 6 == 2.5 and 4 * 2.5 == 10 and 10 not in (4 + (15 - 6), 2.5, 15 * 6 / 4, 15 - 6) and 4 + (15 - 6) == 13 and 15 * 6 / 4 == 22.5
# 15
assert (3 + 2, 5 + 2) == (5, 7) and 5 / 3 != 7 / 5 and round(5 / 3, 2) == 1.67 and 7 / 5 == 1.4 and (3 * 2, 5 * 2) == (6, 10)
```
