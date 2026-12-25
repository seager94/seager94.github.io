# Brief: angles-on-parallel-lines

| | |
|---|---|
| Title | Angles on parallel lines |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M04, elaboration 2 (identify relationships between alternate, corresponding and co-interior angles for a pair of parallel lines cut by a transversal). SA: "Parallel and intersecting lines have properties that can be used to deduce relationships between the angles formed". Builds on Year 6: angles on a straight line, angles at a point and vertically opposite angles. |
| Unit | Angles, lesson 1 of 4 |
| Copy from | The pilots for `makeAnswer`, `makeChoices`, `makeClaims`, `whyBox`; `makeMatch` in `factorised-form`. |
| New components | `makeAngles(host, o, ctx)`: two lines and a transversal, drawn from the transversal's angle and from whether the two lines are parallel (arrowheads mark parallel lines). The eight angles are tappable wedges at least 32 px across, each can show an arc and its size, and the student can turn the transversal with a handle (or plus and minus buttons) while the sizes update. An option slides the first crossing along the transversal onto the second. `anglePic(o)`: the still version. The next three lessons copy both. |
| Target misconception | Calling co-interior angles equal, and using the three rules when the lines are not parallel. No source claimed. |
| Terms | `parallel lines`, `transversal`, `corresponding angles`, `alternate angles`, `co-interior angles` |
| Not in this lesson | Reasons written as full arguments and testing whether lines are parallel (next lesson). Angles in triangles. Constructions with compass and ruler (standard lessons). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "One crossing, copied"
1. Hook: one line crossed by another, with one angle given. Type the angle beside it on the straight line.
2. `[2P]` The same crossing. Part 1: type the angle vertically opposite the given one. Part 2: tap every angle at the crossing that equals the given one.
3. A second line, parallel to the first, crosses the same transversal. The first crossing slides along the transversal onto the second. Tap the angle at the second crossing that sits in the same position as the marked angle.
4. `[B]` A **transversal** crosses two lines. When the lines are parallel, **corresponding angles** (same position at each crossing) are equal.

Section "Alternate and co-interior"
5. Tap the angle that is alternate to the marked one (between the lines, on the other side of the transversal).
6. One angle is given. Type its alternate angle.
7. One angle is given. Type its co-interior angle. Plan for the same size as the given angle. This card surfaces the target misconception.
8. `[2P]` Turn the transversal and watch one pair of co-interior angles. Part 1, choices: they are always equal; they always add to 180° (right); there is no pattern. Part 2: one of the pair is given, type the other.
9. `[B]` **Alternate angles** are equal. **Co-interior angles** add to 180°. Both rules need parallel lines.

Section "Name it, then use it"
10. Match three marked pairs of angles to their names: corresponding, alternate, co-interior.
11. One angle is given. Type a named angle elsewhere in the diagram (the student chooses the rule).
12. One angle is given. Tap every other angle in the diagram that equals it (three of the other seven).
13. Two lines that are not parallel (no arrowheads, and visibly so), with one angle given. Choices: the corresponding angle is the same size; is 180° minus it; cannot be found from this (right).
14. A ladder: the rungs are parallel and a brace crosses two of them. One angle between the brace and a rung is given. Type the co-interior angle at the next rung.
15. Claims. "Co-interior angles are equal when the lines are parallel" (disagree). "Alternate angles are equal when the lines are parallel" (agree). "Corresponding angles are equal for any two lines" (disagree).

## Finish
- A transversal crossing two parallel lines makes the same four angles at each crossing.
- Corresponding angles are equal. Alternate angles are equal.
- Co-interior angles add to 180°.
- The rules only hold when the lines are parallel.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Avoid 90° and 45° as given angles, and avoid pairs where the wrong rule gives the right size.
