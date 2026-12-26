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
