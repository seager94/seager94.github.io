# Brief: angles-in-polygons

| | |
|---|---|
| Title | Angles in polygons |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M05, elaboration 2 (use decomposition and the angle sum of a triangle to generalise the interior angle sum of an n-sided polygon as 180(n − 2)); "apply this to determine the interior angle sum of other shapes and the size of unknown angles". SA: "Parallel and intersecting lines have properties that can be used to deduce relationships between the angles formed". |
| Unit | Angles, lesson 4 of 4 |
| Copy from | `angles-in-a-triangle` (`triAnglePic`, arcs and labels); `makeTable` in `tables-to-rules`. |
| New components | `makeSplit(host, o, ctx)`: a polygon whose vertices the student taps to draw diagonals from one chosen vertex, cutting it into triangles that are shaded in turn and counted. An option cuts from a point inside instead. `polyPic(o)`: a still polygon drawn to scale from its angles, with labels, including one with a reflex angle. |
| Target misconception | Using 180° for each side (n × 180°), or 360° for every polygon. No source claimed. |
| Terms | `polygon`, `angle sum`, `interior angle`, `quadrilateral`, `regular polygon` |
| Not in this lesson | The exterior angle sum of a polygon (Year 8, `exterior-angles`). The formula written with algebra beyond "(n − 2) × 180°". |

Scored cards: 13. Bridges: 2. Two-part: cards 7, 13.

## Cards

Section "Quadrilaterals"
1. Hook: a quadrilateral cut by one diagonal into two triangles. Each triangle's angles add to 180°. What do the four angles of the quadrilateral add to? Typed.
2. Three angles of a quadrilateral are given. Type the fourth.
3. Choices: an arrowhead shape (one angle is a reflex angle), with the diagonal that stays inside it drawn. Its angle sum is 180°; 360° (right); more than 360° because of the reflex angle.
4. `[B]` A **quadrilateral** cuts into 2 triangles, so its angle sum is 2 × 180° = 360°.

Section "More sides"
5. `makeSplit` on a pentagon: draw the diagonals from one vertex. How many triangles? The check is the number of triangles.
6. So what is the angle sum of a pentagon? Typed. Plan for 5 × 180° and for 360°. This card surfaces the target misconception.
7. `[2P]` A hexagon. Part 1: the number of triangles from one vertex. Part 2: the angle sum.
8. A table of sides, triangles and angle sum for 3, 4, 5 and 6 sides, with the row for 8 sides blank. Type its two entries.
9. `[B]` A polygon with n sides cuts into n − 2 triangles. Angle sum = (n − 2) × 180°.

Section "Using the sum"
10. A pentagon with four angles given. Type the fifth.
11. A regular hexagon. Type the size of each interior angle.
12. A polygon's angle sum is given. How many sides does it have? Plan for the number of triangles.
13. `[2P]` `makeSplit` cutting a pentagon into 5 triangles from a point inside. 5 × 180° is not the angle sum. Part 1, choices: why not? The angles around the inside point are not angles of the pentagon (right); the triangles overlap; a pentagon cannot be cut that way. Part 2: type 5 × 180° minus the full turn at the point.
14. Choices: one more side is added to a polygon. Its angle sum goes up by 180° (right); goes up by 360°; depends on the polygon.
15. Claims. "A pentagon's angles add to 5 × 180°" (disagree). "Every quadrilateral's angles add to 360°, even one with a reflex angle" (agree). "A polygon with 10 sides cuts into 8 triangles from one vertex" (agree).

## Finish
- Cut a polygon into triangles from one vertex: there are 2 fewer triangles than sides.
- Angle sum = (number of sides − 2) × 180°.
- A quadrilateral's angles add to 360°.
- In a regular polygon, divide the angle sum by the number of angles.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
