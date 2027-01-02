# Brief: angles-in-a-triangle

| | |
|---|---|
| Title | Angles in a triangle |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M05, elaboration 1 (show that the interior angles of a triangle add to 180°, for example by tearing the corners off a paper triangle); AC9M7M04, elaboration 4 (the exterior angle of a triangle equals the sum of the two opposite interior angles; the angle sum of a triangle from parallel lines). SA: "Parallel and intersecting lines have properties that can be used to deduce relationships between the angles formed". |
| Unit | Angles, lesson 3 of 4 |
| Copy from | `angles-on-parallel-lines` (`anglePic`, the angle wedges and arcs); `reasoning-with-angles` (`makeSteps`); `makeOrder` in `backtracking`. |
| New components | `makeTear(host, o, ctx)`: a triangle whose three corners the student drags (or taps "Tear") so that they sit side by side on a straight line. `makeTriAngles(host, o, ctx)`: a triangle with one vertex the student moves, the three angle sizes and their sum updating. `triAnglePic(o)`: a still triangle drawn to scale from two of its angles, with arcs, tick marks for equal sides, an optional side extended to show an exterior angle, and an optional line through the top parallel to the base. |
| Target misconception | Expecting a larger triangle to have a larger angle sum, and taking the exterior angle to be equal to the interior angle beside it. No source claimed. |
| Terms | `angle sum`, `interior angle`, `exterior angle` |
| Not in this lesson | Angle sums of other polygons (next lesson). The exterior angle sum of a polygon (Year 8). Naming triangles by sides and angles is in `classifying-triangles`; here "isosceles" and "equilateral" are explained in the card that uses them. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "Three corners make a straight line"
1. Hook: `makeTear`. Tear the corners off and fit them together. Choices: they make a right angle; a straight line (right); a full turn.
2. `[2P]` `makeTriAngles`: move a vertex and watch the three sizes. Part 1, choices: the sum changes as the triangle changes; the sum is always 180° (right); the sum is 180° only for some triangles. Part 2, choices: the same triangle drawn twice as large has an angle sum of 360°; 180° (right); 90°. This card surfaces the target misconception.
3. Two angles are given. Type the third.
4. `[B]` The **angle sum** of every triangle is 180°.

Section "Why it is always 180°"
5. A line through the top of a triangle, parallel to its base. Tap the angle at the top that equals the bottom-left angle (alternate angles).
6. Put the steps of the argument in order: two pairs of alternate angles; three angles on a straight line; so the three angles of the triangle add to 180°.
7. A right-angled triangle with one other angle given. Type the third. Feedback: the two smaller angles add to 90°.
8. `[2P]` A triangle with two equal sides (tick marks) and the angle between them given. Part 1: what do the other two angles add to? Part 2: type one of them. Plan for the Part 1 answer not halved.
9. A triangle with three equal sides. Type the size of each angle.
10. `[B]` Extend one side of a triangle to make an **exterior angle**. It equals the sum of the two interior angles opposite it.

Section "Exterior angles"
11. A triangle with one side extended. Tap the exterior angle. Plan for the interior angle beside it and for the reflex angle around the outside.
12. Two interior angles are given. Type the exterior angle at the third vertex. Plan for the third interior angle.
13. An exterior angle and one of the opposite interior angles are given. Type the other opposite interior angle.
14. Choices: can a triangle have two obtuse angles? No, two of them already pass 180° (right); yes, if it is large enough; yes, if two sides are equal.
15. Claims. "A bigger triangle has a bigger angle sum" (disagree). "An exterior angle equals the two opposite interior angles added" (agree). "An exterior angle is the same size as the interior angle next to it" (disagree).

## Finish
- The angles of every triangle add to 180°.
- The reason: a line through the top, parallel to the base, makes two pairs of alternate angles.
- Two equal sides give two equal angles.
- An exterior angle equals the sum of the two opposite interior angles.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Avoid triangles where a wrong method lands on the right size (for example a 60° third angle in an equilateral-looking triangle, or an exterior angle equal to an interior one).

Each triangle is drawn to scale with its base level. "Left", "right" and "top" are its three corners. No two cards share a triangle.

1. A triangle with angles 48° (left), 62° (right) and 70° (top), not labelled. The three torn corners fit along a line. Answer: a straight line (the second choice). Wrong: a right angle; a full turn.
2. The triangle starts at 54°, 46° and 80° and the student moves its top corner; every triangle it can make has whole-degree angles. Part 1: the sum is always 180° (the third choice). Wrong: it changes; 180° only for some. Part 2: the triangle twice as large has an angle sum of 180° (the second choice of 90°, 180°, 360°). Wrong: 360 (doubled), 90 (halved).
3. 47° and 64°. Answer 69. Wrong: 111 (the two added), 249 (360 − 111), 133 and 116 (180 minus one of them).
5. Triangle 41° (left), 76° (right), 63° (top), with a line through the top parallel to the base; no sizes shown. Answer: the angle at the top on the left of the triangle (alternate to the left angle). Wrong: the triangle's own top angle; the angle on the right (alternate to the right angle).
6. Triangle 57°, 51°, 72°, arcs only. Order: alternate angles; then those two and the top angle on a straight line; then the conclusion. The steps are shown as conclusion, alternate angles, straight line.
7. A right angle and 37°. Answer 53. Wrong: 143 (180 − 37), 127 (90 + 37), 37 (the same again).
8. Two equal sides with 44° between them. Part 1: the other two add to 136. Wrong: 68 (already halved), 224 (180 + 44), 44. Part 2: each is 68. Wrong: 136 (not halved), 92 (136 − 44), 44.
9. Three equal sides. Answer 60. Wrong: 180 (the sum), 90, 45.
11. Triangle 50°, 55° (right), 75°, base extended past the right corner; no sizes shown. Answer: the angle between the extension and the right side (125°). Wrong: the interior angle beside it (55°); the reflex angle around the outside of the corner (305°).
12. Interior angles 43° (left) and 81° (top). Exterior angle at the right corner: 124. Wrong: 56 (the third interior angle), 236 (360 − 124), 137 and 99 (180 minus one of them).
13. Exterior angle 131° at the left corner, opposite interior angle 58° (right). The other opposite interior angle (top): 73. Wrong: 49 (the interior angle beside the exterior angle), 189 (added), 122 (180 − 58).
14. Two obtuse angles pass 180° (the Why? picture uses 100° and 105°). Answer: no (the third choice).
15. Claims: disagree, agree, disagree.

The second bridge (not scored) uses 38° and 79° with an exterior angle of 117°.

```python
# 1
assert 48 + 62 + 70 == 180
# 2: the starting triangle; twice as large keeps its angles
assert 54 + 46 + 80 == 180 and 2 * 180 != 180 and 180 / 2 != 180
# 3
assert 180 - 47 - 64 == 69
assert 69 not in (47, 64) and all(w != 69 for w in (47 + 64, 360 - 111, 180 - 47, 180 - 64, 90 - 47))
# 5: alternate angles at the top
assert 41 + 76 + 63 == 180 and len({41, 76, 63}) == 3
# 6
assert 57 + 51 + 72 == 180
# 7
assert 180 - 90 - 37 == 53 and 90 - 37 == 53
assert 53 != 37 and all(w != 53 for w in (180 - 37, 90 + 37, 37, 180 - 90))
# 8
assert 180 - 44 == 136 and 136 / 2 == 68 and 44 + 68 + 68 == 180
assert all(w != 136 for w in (68, 180 + 44, 44)) and all(w != 68 for w in (136, 136 - 44, 44, 180 - 44 * 2))
# 9
assert 180 / 3 == 60 and all(w != 60 for w in (180, 90, 45))
# second bridge
assert 38 + 79 == 117 and 180 - (180 - 38 - 79) == 117
# 11
assert 50 + 55 + 75 == 180 and 180 - 55 == 125 and 360 - 55 == 305 and 50 + 75 == 125 and 125 != 55
# 12
assert 43 + 81 == 124 and 180 - (180 - 43 - 81) == 124
assert 124 not in (43, 81) and all(w != 124 for w in (180 - 43 - 81, 360 - 124, 180 - 43, 180 - 81, 81 - 43))
# 13
assert 131 - 58 == 73 and 180 - 131 == 49 and 49 + 58 + 73 == 180
assert 73 not in (131, 58) and all(w != 73 for w in (180 - 131, 131 + 58, 180 - 58, 180 - 131 + 58))
# 14
assert 100 + 105 > 180 and 91 + 91 > 180
# no answer repeats on consecutive typed cards
assert len({69, 53, 136, 68, 60, 124, 73}) == 7
```
