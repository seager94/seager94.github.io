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
