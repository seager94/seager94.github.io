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
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
