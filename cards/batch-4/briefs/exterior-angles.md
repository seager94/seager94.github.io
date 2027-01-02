# Brief: exterior-angles

| | |
|---|---|
| Title | Exterior angles of polygons |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP02, elaboration 1 ("the sum of the exterior angles of a polygon is equal to a complete turn or 360°"). SA: "Relationships and properties of congruent and similar triangles can be used to deduce the properties of quadrilaterals". Builds on Year 7 (`angles-in-polygons`, `angles-in-a-triangle`). Sam's decision 6 (25 Dec 2026): map rows 08 and 11 are one lesson. |
| Unit | Quadrilaterals and angles, lesson 1 of 3 |
| Copy from | `angles-in-polygons` (`polyPic`, `makeSplit`); `angles-in-a-triangle` (the exterior angle of a triangle); `rotations` for turning. |
| New components | `makeLap(host, o, ctx)`: an arrow walks around a polygon. At each corner it turns through the exterior angle, the angle is shaded, and a dial adds up the turning; after one lap the dial shows a full turn. A second control shrinks the polygon towards a point, so the shaded exterior angles close up into a full circle. |
| Target misconception | Taking the exterior angle to be everything outside the corner (360° minus the interior angle), and expecting the exterior angles to add to more for polygons with more sides. No source claimed. |
| Terms | `exterior angle`, `interior angle`, `regular polygon`, `polygon` |
| Not in this lesson | Proofs with congruent triangles (next two lessons). Polygons with a reflex angle. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

Fixed fact for card 13 (do not change): the Australian 50 cent coin has 12 equal sides.

## Cards

Section "One full turn"
1. Hook: `makeLap` around a triangle. Choices: after one lap, how far has the arrow turned altogether? 180°; 360° (right); 540°.
2. `makeLap` around a pentagon. Choices: the total turn this time is 360° again (right); 540°; 900°. This card surfaces the target misconception.
3. `[2P]` One corner of a polygon with its interior angle given and the side extended. Part 1: type the exterior angle. Part 2, choices: why is it not 360° minus the interior angle? The exterior angle is measured from the side extended, so the two make a straight line (right); it is; exterior angles are always acute.
4. `[B]` The **exterior angles** of any polygon, one at each corner, add to 360°: one full turn. An interior angle and its exterior angle add to 180°.

Section "Regular polygons"
5. A regular hexagon. Type the size of each exterior angle.
6. Each exterior angle of a regular polygon is given. How many sides does it have? Typed.
7. A regular octagon. Type the size of each interior angle (find the exterior angle first). Plan for the exterior angle.
8. `[2P]` A pentagon that is not regular, with four exterior angles given. Part 1: type the fifth exterior angle. Part 2: type the interior angle at that corner.
9. `[B]` In a **regular polygon** with n sides, each exterior angle is 360° ÷ n, and each interior angle is 180° minus that.

Section "Using it"
10. A hexagon. Type the sum of all its interior angles and all its exterior angles together. The win line: six straight lines, 6 × 180°.
11. Choices: can a regular polygon have exterior angles of 50°? No, 360 ÷ 50 is not a whole number (right); yes, with 7 sides; yes, with 8 sides.
12. Choices: which regular polygon fits around a point with no gaps? Hexagons, three at a point (right); pentagons; octagons. Each choice shows its interior angle.
13. The 50 cent coin has 12 equal sides. Type each exterior angle, then (second box) each interior angle.
14. A drawing program repeats "go forward, then turn right 72°". How many repeats close the shape? Typed.
15. Claims. "The exterior angles of a hexagon add to more than those of a triangle" (disagree). "An interior angle of 110° has an exterior angle of 250°" (disagree). "Each exterior angle of a regular 10-sided polygon is 36°" (agree).

## Finish
- The exterior angles of any polygon add to 360°.
- Interior angle + exterior angle = 180° at each corner.
- Regular polygon: each exterior angle is 360° ÷ the number of sides.
- Number of sides = 360° ÷ one exterior angle.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Keep the claims card's numbers.
