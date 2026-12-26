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
