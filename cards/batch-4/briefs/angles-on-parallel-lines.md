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

In each picture the two lines are level and the transversal's angle is measured from them. "Top" and "bottom" are the two crossings.

1. One crossing; the angle on the upper right is 65°. Answer: the angle beside it (upper left) is 115°. Wrong: 65 (the same), 25 (to make 90°), 295 (to make 360°), 180 (the whole line).
2. Another crossing; the angle on the upper left is 130°. Part 1: its vertically opposite angle is 130° (equal angles are the idea of the card, so the answer is the number in the prompt). Wrong: 50 (the angle beside it), 230 (to make 360°). Part 2: of the other three angles, only the vertically opposite one (lower right) is 130°; the two beside it are 50°.
3. Transversal at 70°; the marked angle is at the top crossing, upper left, 110°. Answer: the upper left angle at the bottom crossing. Wrong: lower right (same size, other position), upper right and lower left (70°).
5. Transversal at 55°; the marked angle is at the top crossing, lower left. No sizes are shown. Answer: the upper right angle at the bottom crossing. Wrong: upper left at the bottom crossing (co-interior), lower left (corresponding), lower right (outside the lines), and the three angles at the same crossing.
6. Transversal at 128°; the angle at the top crossing, lower right, is 52°. Answer: its alternate angle (bottom crossing, upper left) is 52° (equal angles again, so the answer is the number in the prompt). Wrong: 128 (to make 180°), 38 (to make 90°), 308 (to make 360°).
7. Transversal at 112°; the angle at the top crossing, lower right, is 68°. Answer: its co-interior angle (bottom crossing, upper right) is 112°. Wrong: 68 (the same: the target misconception), 22 (to make 90°), 292 (to make 360°).
8. Part 1: the transversal starts at 75° (the pair reads 105° and 75°) and turns from 35° to 145°. Answer: they always add to 180°, the second choice. The Why? shows 120° and 60°, then 50° and 130°. Part 2: the transversal is at 124°; one angle is 56°. Answer 124°. Wrong: 56 (the same), 34 (to make 90°), 304 (to make 360°).
10. Three pictures with no sizes: A marks an alternate pair (transversal at 65°), B a co-interior pair (115°), C a corresponding pair (75°). Answer: corresponding C, alternate A, co-interior B.
11. Transversal at 77°; the angle at the bottom crossing, lower right, is 103°. Answer: the corresponding angle (top crossing, lower right) is 103° (equal angles, so the answer is the number in the prompt). Wrong: 77 (to make 180°, the co-interior rule used on the wrong pair), 257 (to make 360°), 13 (103 − 90).
12. Transversal at 62°; the angle at the top crossing, lower left, is 62°. Answer: three of the other seven are 62° (vertically opposite, alternate, corresponding). The other four are 118°. Wrong: tapping the co-interior angle or an angle beside it.
13. Not parallel: the top line is level and the bottom line slopes down to the right by 13°. Transversal at 72°; the angle at the top crossing, upper right, is 72°, and its corresponding angle measures 85°. Answer: the rules cannot give its size, the third choice. Wrong: 72° (the same), 108° (180° − 72°).
14. Ladder: the brace makes 64° with the lower rung. Answer: its co-interior angle at the upper rung is 116°. Wrong: 64 (the same: the target misconception), 26 (to make 90°), 296 (to make 360°).
15. Claims as briefed: disagree, agree, disagree. The Why? picture has the transversal at 75°: a co-interior pair of 105° and 75°, and an alternate pair of 105° and 105°.

```python
assert 180 - 65 == 115 and 115 not in (65, 90 - 65, 360 - 65, 180)
assert 180 - 130 == 50 and 130 not in (50, 360 - 130) and 130 != 90
assert 180 - 70 == 110 and 110 != 70
assert 180 - 128 == 52 and 52 not in (128, 90 - 52, 360 - 52)
assert 180 - 68 == 112 and 112 not in (68, 90 - 68, 360 - 68)
assert 180 - 75 == 105 and 105 + 75 == 180 and 120 + 60 == 180 and 50 + 130 == 180
assert all(a != 180 - a for a in range(35, 146) if a != 90)
assert 180 - 56 == 124 and 124 not in (56, 90 - 56, 360 - 56)
assert 180 - 77 == 103 and 103 not in (77, 360 - 103, 103 - 90)
assert 180 - 62 == 118 and 62 != 118
assert 72 - (-13) == 85 and 85 not in (72, 180 - 72) and 180 - 72 == 108
assert 180 - 64 == 116 and 116 not in (64, 90 - 64, 360 - 64)
assert len({65, 130, 110, 52, 68, 56, 103, 62, 72, 64}) == 10 and not {90, 45} & {65, 130, 110, 52, 68, 56, 103, 62, 72, 64}
assert [115, 130, 52, 112, 124, 103, 116] == [180 - 65, 130, 52, 180 - 68, 180 - 56, 103, 180 - 64]
```
