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

Each polygon is drawn to scale from its interior angles, listed anticlockwise. A polygon that shows no sizes is still drawn from the angles given here.

1. A quadrilateral (88°, 97°, 81°, 94°, not labelled) cut by one diagonal into two triangles. Answer 360. Wrong: 180 (one triangle), 720 (4 × 180), 540 (3 × 180).
2. 78°, 104° and 95°. Answer 83. Wrong: 277 (the three added), 263 (540 − 277), 97 (277 − 180).
3. An arrowhead with angles 50°, 30°, 250° (reflex) and 30°, not labelled, and the diagonal from the reflex corner to the tip. Answer: 360° (the second choice). Wrong: 180°; more than 360°.
5. A pentagon (100°, 115°, 95°, 125°, 105°, not labelled). 2 diagonals from one vertex make 3 triangles. Answer 3. Wrong: 2 (the diagonals), 5 (the sides), 4.
6. The same pentagon, cut into 3 triangles. Answer 540. Wrong: 900 (5 × 180), 360, 180, 720 (4 × 180).
7. A hexagon (120°, 110°, 135°, 125°, 100°, 130°, not labelled). Part 1: 3 diagonals make 4 triangles. Answer 4. Wrong: 3 (the diagonals), 6 (the sides). Part 2: 720. Wrong: 1080 (6 × 180), 540 (3 × 180), 360.
8. Table rows: 3 sides, 1 triangle, 180°; 4, 2, 360°; 5, 3, 540°; 6, 4, 720°; then 8 sides. Answers 6 and 1080. Wrong: 5 triangles and 900° (the next row on, which is 7 sides), 8 triangles and 1440° (8 × 180).
10. A pentagon with 105°, 92°, 130° and 86°. Answer 127. Wrong: 413 (the four added), 53 (413 − 360), 307 (720 − 413), 487 (900 − 413).
11. A regular hexagon. Answer 120. Wrong: 60 (360 ÷ 6), 180 (1080 ÷ 6), 720 (the sum), 144 (720 ÷ 5), 90 (540 ÷ 6).
12. Angle sum 1260°. Answer 9 sides. Wrong: 7 (the triangles), 5 (7 − 2), 8.
13. A pentagon (110°, 98°, 122°, 104°, 106°, not labelled) cut into 5 triangles from a point inside. Part 1: the angles around the point are not angles of the pentagon (the third choice). Part 2: 5 × 180° − 360° = 540. Wrong: 900 (nothing taken away), 720 (900 − 180), 1260 (added).
14. One more side: the angle sum goes up by 180° (the first choice; the only card with the right choice first).
15. Claims: disagree, agree, agree.

The second bridge (not scored) uses the hexagon: 6 sides, 4 triangles, 720°. The Why? panels of cards 12 and 15 draw a regular 9-sided and a regular 10-sided polygon (7 and 8 triangles).

```python
tri = lambda n: n - 2
total = lambda n: (n - 2) * 180
# 1
assert 2 * 180 == 360 == total(4) and 88 + 97 + 81 + 94 == 360
assert all(w != 360 for w in (180, 4 * 180, 3 * 180))
# 2
assert 360 - 78 - 104 - 95 == 83 and 83 not in (78, 104, 95)
assert all(w != 83 for w in (78 + 104 + 95, 540 - 277, 277 - 180, 180 - 78, 180 - 95, 180 - 104))
# 3
assert 50 + 30 + 250 + 30 == 360 and 250 > 180
# 5 and 6
assert 100 + 115 + 95 + 125 + 105 == 540 == total(5) and tri(5) == 3 and 5 - 3 == 2
assert all(w != 3 for w in (2, 5, 4)) and all(w != 540 for w in (5 * 180, 360, 180, 720))
# 7
assert 120 + 110 + 135 + 125 + 100 + 130 == 720 == total(6) and tri(6) == 4 and 6 - 3 == 3
assert all(w != 4 for w in (3, 6)) and all(w != 720 for w in (6 * 180, 540, 360))
# 8
assert [(n, tri(n), total(n)) for n in (3, 4, 5, 6)] == [(3, 1, 180), (4, 2, 360), (5, 3, 540), (6, 4, 720)]
assert tri(8) == 6 and total(8) == 1080 and tri(7) == 5 and total(7) == 900 and 8 * 180 == 1440
# 10
assert 105 + 92 + 130 + 86 == 413 and 540 - 413 == 127 and 127 not in (105, 92, 130, 86)
assert all(w != 127 for w in (413, 413 - 360, 720 - 413, 900 - 413))
# 11
assert total(6) / 6 == 120 and all(w != 120 for w in (360 / 6, 1080 / 6, 720, 720 / 5, 540 / 6))
# 12
assert 1260 / 180 == 7 and 7 + 2 == 9 and total(9) == 1260 and all(w != 9 for w in (7, 5, 8))
# 13
assert 110 + 98 + 122 + 104 + 106 == 540 and 5 * 180 - 360 == 540 == total(5)
assert all(w != 540 for w in (900, 900 - 180, 900 + 360))
# 14
assert all(total(n + 1) - total(n) == 180 for n in range(3, 12))
# 15
assert 5 * 180 != total(5) and tri(10) == 8
# Why? pictures
assert total(9) / 9 == 140 and total(10) / 10 == 144
```
