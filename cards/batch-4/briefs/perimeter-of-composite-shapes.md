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
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
