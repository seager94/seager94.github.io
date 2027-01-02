# Brief: check-angles (Level Check)

| | |
|---|---|
| Title | Level Check: Angles |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M04, AC9M7M05 |
| Unit | Angles. Lessons: `angles-on-parallel-lines`, `reasoning-with-angles`, `angles-in-a-triangle`, `angles-in-polygons`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take pictures and helpers from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Questions 2, 5, 7 and 9 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the four lessons.

## Questions
1. `from: angles-in-a-triangle`. Two angles of a triangle are given. Type the third.
2. `from: angles-on-parallel-lines`. Parallel lines and a transversal, one angle given. Type its co-interior angle. Plan for the same size.
3. `from: angles-in-polygons`. Type the angle sum of a hexagon. Plan for 6 × 180°.
4. `from: reasoning-with-angles`. Choices: one angle is given and an equal angle is marked. Why are they equal? Alternate angles on parallel lines (right); corresponding angles on parallel lines; co-interior angles.
5. `from: angles-in-a-triangle`. Two interior angles are given. Type the exterior angle at the third vertex. Plan for the third interior angle.
6. `from: angles-on-parallel-lines`. One angle is given. Tap every other angle in the diagram equal to it.
7. `from: reasoning-with-angles`. Choices: a pair of co-interior angles that do not add to 180°, drawn so the lines look parallel. Are the lines parallel? No (right), with the reason; yes, they look parallel; not enough to tell.
8. `from: angles-in-polygons`. Three angles of a quadrilateral are given. Type the fourth.
9. `from: angles-in-polygons`. A polygon's angle sum is given. How many sides? Plan for the number of triangles.
10. `from: angles-in-a-triangle`. A triangle with two equal sides and the angle between them given. Type one of the other angles. Plan for the unhalved answer.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.

Chosen by the run on 27 Dec 2026. Each question's numbers differ from the numbers shown in the four lessons, apart from question 3, where the brief fixes the hexagon (720°).

1. Triangle with angles 39° (left) and 82° (top). Answer 59. Wrong: 121 (the two added), 141 and 98 (only one taken from 180), 239 (taken from 360).
2. Transversal at 32° to two parallel lines; the given angle is 148°. Answer 32. Wrong: 148 (the same size), 212 (taken from 360), 58 (90 taken away).
3. Hexagon. Answer 720. Wrong: 1080 (6 × 180), 900 (5 × 180), 540 (3 × 180), 360, 180, 120 (one angle of a regular hexagon).
4. Transversal at 119°; the two marked angles are both 61° (lower right at the top crossing, upper left at the bottom crossing). Answer: alternate angles on parallel lines. Wrong: corresponding, co-interior.
5. Triangle with interior angles 45° and 89°. Exterior angle at the third vertex: 134. Wrong: 46 (the third interior angle), 135 and 91 (one given angle taken from 180), 44 (the difference), 226 (taken from 360).
6. Transversal at 42°; the given angle is 138° (lower right at the bottom crossing). Answer: the three other 138° angles (upper left and lower right at the top crossing, upper left at the bottom crossing). Wrong: any of the four 42° angles.
7. Co-interior angles 142° and 40° (total 182°; the lines are 2° apart). Answer: not parallel. Wrong: yes, they look parallel; not enough to tell.
8. Quadrilateral with angles 74°, 101° and 87°. Answer 98. Wrong: 262 (the three added), 278 (taken from 540), 82 (180 used), 458 (taken from 720).
9. Angle sum 1800°. Answer 12 sides. Wrong: 10 (the number of triangles), 8 (2 taken away), 11, 5 (divided by 360).
10. Isosceles triangle, 114° between the equal sides. Answer 33. Wrong: 66 (not halved), 57 (114 halved), 114, 246.

```python
# 1
assert 180 - 39 - 82 == 59 and 39 + 82 == 121
assert 59 not in (39, 82, 121, 180 - 39, 180 - 82, 360 - 121, 82 - 39)
# 2
assert 180 - 148 == 32 and 32 not in (148, 360 - 148, 148 - 90)
# 3
assert (6 - 2) * 180 == 720 and 720 not in (6 * 180, 5 * 180, 3 * 180, 360, 180, 720 // 6)
# 4: with the transversal at 119 degrees, the lower right and upper left angles are 180 - 119
assert 180 - 119 == 61
# 5
assert 45 + 89 == 134 and 180 - (180 - 45 - 89) == 134 and 180 - 45 - 89 == 46
assert 134 not in (46, 45, 89, 180 - 45, 180 - 89, 89 - 45, 360 - 134)
# 6
assert 180 - 42 == 138 and 138 != 42
# 7
assert 142 + 40 == 182 and 142 + 40 != 180 and (180 - 38, 38 - (-2)) == (142, 40)
# 8
assert 360 - 74 - 101 - 87 == 98 and 74 + 101 + 87 == 262
assert 98 not in (74, 101, 87, 262, 540 - 262, 262 - 180, 720 - 262)
# 9
assert 1800 // 180 == 10 and 1800 % 180 == 0 and 10 + 2 == 12 and (12 - 2) * 180 == 1800
assert 12 not in (10, 10 - 2, 11, 1800 // 360)
# 10
assert (180 - 114) // 2 == 33 and (180 - 114) % 2 == 0 and 114 + 33 + 33 == 180
assert 33 not in (180 - 114, 114 // 2, 114, 360 - 114)
# no answer repeats on consecutive questions
typed = [59, 32, 720, None, 134, None, None, 98, 12, 33]
assert all(a is None or a != b for a, b in zip(typed, typed[1:]))
```
