# Brief: check-pythagoras (Level Check)

| | |
|---|---|
| Title | Level Check: Pythagoras’ theorem |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M06 |
| Unit | Pythagoras’ theorem. Lessons: `pythagoras-theorem`, `finding-a-shorter-side`, `is-it-a-right-angle`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `rightTri`, `pythPic` and helpers from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 2, 5 and 7 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the three lessons.

## Questions
1. `from: pythagoras-theorem`. Two shorter sides are given. Type the hypotenuse. Plan for their sum and for c².
2. `from: finding-a-shorter-side`. The hypotenuse and one shorter side are given. Type the other. Plan for adding the squares.
3. `from: is-it-a-right-angle`. Choices: three side lengths. Is the triangle right-angled? Give both numbers in the feedback.
4. `from: pythagoras-theorem`. A right-angled triangle turned on its side. Tap the hypotenuse.
5. `from: finding-a-shorter-side`. Three triangles, each with a `?` on a different side. For each: add the squares, or subtract?
6. `from: pythagoras-theorem`. Two shorter sides whose squares add to a number that is not a square. Type the hypotenuse to one decimal place.
7. `from: is-it-a-right-angle`. Choices: three side lengths where c² is more than a² + b². The triangle is obtuse-angled (right).
8. `from: finding-a-shorter-side`. A ladder of stated length reaches a stated height. How far is its foot from the wall?
9. `from: is-it-a-right-angle`. Choose all that apply: which sets are Pythagorean triples?

## Numbers
The run chose these numbers (1 Jan 2027). None is a triangle used in the three lessons.

1. Shorter sides 28 m and 45 m. Answer 53. Wrong: 73 (the sides added), 2809 (c², no square root), 1404.5 (c² halved), 35.2 (squares subtracted), 17 (lengths subtracted), 146 (doubled in place of squared), 1260 (28 × 45).
2. Hypotenuse 65 cm, shorter side 33 cm. Answer 56. Wrong: 72.9 and 5314 (squares added), 32 (lengths subtracted), 3136 (no square root), 1568 (halved), 64 (doubled in place of squared), 1024 (subtracted then squared), 98 (lengths added).
3. Sides written 30 cm, 18 cm, 24 cm. 18² + 24² = 324 + 576 = 900 = 30². Answer: yes, right-angled. Wrong: no, with the last side (24) as c: 30² + 18² = 1224 against 576; cannot be told.
4. A right-angled triangle with shorter sides in the ratio 5 to 8 and no labels, turned so that its hypotenuse is upright on the left and both shorter sides slope. Answer: the upright side. Wrong: each sloping side.
5. Triangle A: hypotenuse 14 cm, side 9 cm, ? on the other shorter side (subtract). Triangle B: shorter sides 6 cm and 13 cm, ? on the hypotenuse, which lies along the bottom (add). Triangle C: hypotenuse 16 cm, side 10 cm, ? on the other shorter side (subtract). Answer: subtract, add, subtract.
6. Shorter sides 8 cm and 11 cm. c² = 185, c = 13.60 (calculator 13.6015). Answer 13.6, to one decimal place. Wrong: 19 (added), 185 (no square root), 92.5 (halved), 7.5 (squares subtracted, 7.55), 88 (8 × 11), 38 (doubled).
7. Sides written 6 cm, 13 cm, 10 cm (the longest in the middle, because question 3 has it first). 6² + 10² = 136, 13² = 169, so c² is more. Answer: obtuse-angled. Wrong: acute-angled (the last side, 10, as c: 6² + 13² = 205 against 100; the first side, 6, as c: 269 against 36), right-angled.
8. Ladder 4.1 m, reaches 4 m up the wall. Answer 0.9 m. Wrong: 5.7 and 32.81 (squares added), 0.1 (lengths subtracted), 0.81 (no square root), 0.405 (halved), 0.2 (doubled), 8.1 (lengths added).
9. Sets (7, 11, 13), (21, 28, 35), (8, 10, 12), (11, 60, 61), (14, 48, 50). Answer: (21, 28, 35), (11, 60, 61) and (14, 48, 50). (7, 11, 13) misses by one (170 against 169); (8, 10, 12) goes up in equal steps (164 against 144).

```python
from math import sqrt, isclose
# 1
assert 28**2 + 45**2 == 2809 == 53**2
assert all(w != 53 for w in (28 + 45, 2809, 2809 / 2, round(sqrt(45**2 - 28**2), 1), 45 - 28, 2 * 28 + 2 * 45, 28 * 45))
assert 53 not in (28, 45)
# 2
assert 65**2 - 33**2 == 3136 == 56**2
assert all(w != 56 for w in (round(sqrt(65**2 + 33**2), 1), 65**2 + 33**2, 65 - 33, 3136, 3136 / 2, 2 * (65 - 33), (65 - 33)**2, 65 + 33))
assert 56 not in (65, 33)
# 3
assert 18**2 + 24**2 == 324 + 576 == 900 == 30**2
assert 30**2 + 18**2 == 1224 != 24**2 and 30**2 + 24**2 != 18**2
# 5
assert 14 > 9 and 16 > 10
assert sqrt(14**2 - 9**2) < 14 and sqrt(16**2 - 10**2) < 16 and sqrt(6**2 + 13**2) > 13
# 6
assert 8**2 + 11**2 == 185 and round(sqrt(185), 1) == 13.6 and abs(sqrt(185) - 13.6) < 0.05
assert all(w != 13.6 for w in (8 + 11, 185, 185 / 2, round(sqrt(11**2 - 8**2), 1), 8 * 11, 2 * 8 + 2 * 11))
# 7
assert 6**2 + 10**2 == 136 and 13**2 == 169 and 169 > 136
assert 13**2 + 6**2 == 205 > 10**2          # the last side as c points to acute-angled, the wrong answer
assert 13**2 + 10**2 == 269 > 6**2           # so does the first side as c
assert 6 + 10 > 13                           # the three lengths do make a triangle
# 8
assert isclose(4.1**2 - 4**2, 0.81) and isclose(sqrt(4.1**2 - 4**2), 0.9)
assert all(not isclose(w, 0.9) for w in (round(sqrt(4.1**2 + 4**2), 1), 4.1**2 + 4**2, 4.1 - 4, 0.81, 0.81 / 2, 2 * (4.1 - 4), 4.1 + 4))
assert 0.9 not in (4.1, 4)
# 9
assert 21**2 + 28**2 == 35**2 and 11**2 + 60**2 == 61**2 and 14**2 + 48**2 == 50**2
assert 7**2 + 11**2 == 170 and 13**2 == 169 and 8**2 + 10**2 == 164 and 12**2 == 144
# none of these triangles is in the three lessons
used = [(3,4,5),(5,12,13),(20,21,29),(9,12,15),(70,240,250),(6,8,10),(8,15,17),(7,24,25),(12,16,20),(15,36,39),(10,24,26),(12,35,37),(15,20,25),(16,30,34),(20,48,52)]
for t in [(28,45,53),(33,56,65),(18,24,30),(21,28,35),(11,60,61),(14,48,50)]:
    assert t not in used
```
