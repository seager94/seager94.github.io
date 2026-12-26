# Brief: reasoning-with-angles

| | |
|---|---|
| Title | Reasoning with parallel lines |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M04, elaborations 3 (how angle properties are used in designs such as scissor lifts and folding tables) and 4 (geometric reasoning with the angle relationships of parallel lines and transversals); "use them to solve problems and explain reasons". SA: "Parallel and intersecting lines have properties that can be used to deduce relationships between the angles formed". |
| Unit | Angles, lesson 2 of 4 |
| Copy from | `angles-on-parallel-lines` (`makeAngles`, `anglePic`); `makeOrder` in `backtracking`; `makePick` in `index-laws`. |
| New components | `makeSteps(host, steps, ctx)`: an argument set out in rows. Each row has an angle for the student to type and a reason to choose from a short list (corresponding angles, parallel lines; alternate angles, parallel lines; co-interior angles, parallel lines; vertically opposite angles; angles on a straight line). A row is right only when both are right, and the feedback says which part is wrong. |
| Target misconception | Giving a size with no reason or the wrong reason, and taking lines to be parallel because they look parallel. No source claimed. |
| Terms | `corresponding angles`, `alternate angles`, `co-interior angles`, `vertically opposite angles`, `supplementary angles` |
| Not in this lesson | Angles in triangles and polygons (next two lessons). Formal proof layout with "because" symbols. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 7.

## Cards

Section "Give the reason"
1. Hook: parallel lines, a transversal, one angle given and a second angle marked with the same size already written in. Choices: why are they equal? Corresponding angles on parallel lines (right); alternate angles on parallel lines; vertically opposite angles.
2. `makeSteps`, one row: type the marked angle and choose its reason (co-interior angles).
3. `[2P]` The marked angle has no direct rule with the given angle. Part 1: type an angle in between, with its reason. Part 2: type the marked angle, with its reason.
4. `[B]` Every step has a size and a **reason**. Say the condition as well: "alternate angles, parallel lines".

Section "Two steps and more"
5. Two rows: a corresponding angle, then the angle beside it on a straight line.
6. Put the three steps of a written argument in order, from the given angle to the marked one.
7. `[2P]` A bend between two parallel lines (a zig-zag). A third line, parallel to both, is drawn through the bend. Part 1: type the two parts of the angle at the bend (two alternate angles). Part 2: type the whole angle.
8. A parallelogram with one angle given. Two rows of co-interior angles lead to the opposite angle. Plan for calling the opposite angle co-interior with the given one.
9. `[B]` When no rule links two angles, go through an angle in between, or draw one more parallel line.

Section "Are the lines parallel?"
10. Choices: two lines and a transversal with a pair of corresponding angles of equal size written in. Are the lines parallel? Yes, corresponding angles are equal (right); no; there is not enough to tell.
11. Choices: a pair of co-interior angles that add to a little more than 180°, drawn so the lines look parallel. Are they parallel? No, co-interior angles on parallel lines add to 180° (right); yes, they look parallel; yes, the angles are close enough. This card surfaces the target misconception.
12. `makeAngles` with a tilt handle on the top line: tilt it until the two lines are parallel, using the sizes of a pair of alternate angles. The check is that the two sizes match.
13. A folding table: the top is parallel to the floor and the legs cross. The angle between one leg and the floor is given. Type the angle between that leg and the table top, and choose the reason.
14. A worked solution in three rows with one wrong reason. Tap the row with the mistake.
15. Claims. "Two lines are parallel if they look the same distance apart in the diagram" (disagree). "If a pair of alternate angles are equal, the lines are parallel" (agree). "An answer of 65° is complete without a reason" (disagree).

## Finish
- Each step is a size and a reason.
- A reason includes its condition: parallel lines.
- Use an angle in between when there is no direct rule.
- Equal corresponding or alternate angles, or co-interior angles that add to 180°, show that lines are parallel.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.

In each picture the two lines are level and the transversal's angle is measured from them. "Top" and "bottom" are the two crossings. A row is a size and a reason.

1. Transversal at 67°; the upper right angle at each crossing is 67°. Answer: corresponding angles, parallel lines (the third choice). Wrong: vertically opposite; alternate.
2. Transversal at 76°; the angle at the top crossing, lower left, is 76°. Angle a (bottom crossing, upper left) is 104°, co-interior angles. Wrong: 76 (the same), 14 (to make 90°); the reason alternate.
3. Transversal at 62°; the angle at the top crossing, upper left, is 118°. Part 1: a (top crossing, lower right) is 118°, vertically opposite angles. Wrong: 62 (the angle beside it). Part 2: b (bottom crossing, upper right) is 62°, co-interior with a. Wrong: 118 (the same), 28 (118 − 90).
5. Transversal at 57°; the angle at the top crossing, upper right, is 57°. a (bottom crossing, upper right) is 57°, corresponding angles. b (beside a) is 123°, angles on a straight line. Wrong: 123 for a; 57 and 33 for b.
6. Transversal at 53°; the given angle (top crossing, upper left) is 127°. Steps in order: y = 127° (vertically opposite), z = 127° (corresponds to y), x = 53° (on a straight line with z). The steps are shown as z, x, y.
7. Zig-zag: 35° at the top line and 48° at the bottom line. Part 1: a = 35° and b = 48°, each alternate angles. Wrong: the two swapped, 145 and 132 (180° minus each). Part 2: the whole angle is 83°. Wrong: 13 (the difference), 97 (180 − 83), 35 or 48 (one part).
8. Parallelogram with 66° at the lower left. b (lower right) is 114°, co-interior. c (upper right, opposite the 66°) is 66°, co-interior with b. Wrong: 66 and 24 for b; 114 for c (treating c as co-interior with the 66° angle).
10. Corresponding angles of 71° and 71°, no arrowheads. Answer: yes, parallel (the second choice).
11. Co-interior angles of 122° and 60° (the lines are 2° apart, so they look close to parallel in a picture drawn to scale). They add to 182°. Answer: not parallel (the first choice, the only card with the right choice first).
12. Transversal at 64°; the top line starts tilted by 7°, so the alternate angles read 57° and 64°. It tilts from −12° to 12° in steps of 1°. Answer: tilt 0, both 64°.
13. Folding table: a leg makes 54° with the floor. a (between that leg and the top, on the other side of the leg) is 54°, alternate angles. Wrong: 126 (180 − 54), 36 (to make 90°).
14. Transversal at 78°; the given angle is 102°. Zoe's rows: a = 78° (angles on a straight line, right), b = 78° (alternate angles, wrong: a and b are corresponding), c = 78° (vertically opposite, right). Answer: row 2.
15. Claims as briefed: disagree, agree, disagree. The Why? picture is card 12's start: lines 7° apart, alternate angles 57° and 64°.

```python
assert 180 - 76 == 104 and 104 not in (76, 90 - 76)
assert 180 - 62 == 118 and 180 - 118 == 62 and 62 not in (118, 118 - 90)
assert 180 - 57 == 123 and 123 not in (57, 90 - 57)
assert 180 - 53 == 127 and 180 - 127 == 53
assert 35 + 48 == 83 and 83 not in (48 - 35, 180 - 83, 35, 48) and 180 - 35 == 145 and 180 - 48 == 132
assert 180 - 66 == 114 and 180 - 114 == 66 and 114 not in (66, 90 - 66)
assert 71 == 71 and 122 + 60 == 182 and 182 != 180 and 180 - 58 == 122 and 58 + 2 == 60
assert 64 - 7 == 57 and 57 != 64 and all(64 - t != 64 for t in range(-12, 13) if t != 0)
assert 180 - 54 == 126 and 54 not in (126, 90 - 54)
assert 180 - 78 == 102 and 180 - 102 == 78
assert len({67, 76, 118, 57, 127, 35, 48, 66, 71, 122, 64, 54, 102}) == 13 and not {90, 45} & {67, 76, 118, 57, 127, 35, 48, 66, 71, 122, 60, 64, 54, 102}
```
