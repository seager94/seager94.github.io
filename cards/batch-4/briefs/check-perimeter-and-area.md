# Brief: check-perimeter-and-area (Level Check)

| | |
|---|---|
| Title | Level Check: Perimeter, area and circles |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M01, AC9M8M03 |
| Unit | Perimeter, area and circles. Lessons: `perimeter-of-composite-shapes`, `area-of-composite-shapes`, `circumference`, `area-of-a-circle`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `compPic`, `arcPic`, `circlePic` and helpers from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 3, 6 and 8 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the four lessons. Each circle question says how to give the answer.

## Questions
1. `from: perimeter-of-composite-shapes`. An L shape with four of six sides labelled. Type the perimeter. Plan for the sum of the labelled sides.
2. `from: area-of-a-circle`. A radius is given. Type the area to one decimal place.
3. `from: area-of-composite-shapes`. An L shape with six labelled sides. Type the area. Plan for the surrounding rectangle.
4. `from: circumference`. A circumference is given. Type the diameter.
5. `from: perimeter-of-composite-shapes`. Choices: a rectangle with a notch cut from a corner. Its perimeter is the same as the rectangle's (right).
6. `from: area-of-a-circle`. A diameter is given. Type the area. Plan for π × diameter squared.
7. `from: area-of-composite-shapes`. A rectangle with a triangle on one side. Type the total area.
8. `from: circumference`. A semicircle with its diameter labelled. Type its perimeter. Plan for the curved edge only.
9. `from: area-of-composite-shapes`. Choices: a pond on a grid, with the numbers of whole and part squares given. The best estimate of its area.
10. `from: circumference`. A radius is given. Choices: the exact circumference as a multiple of π.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.

Written by the run on 31 Dec 2026. None of these shapes or circles is used in the four lessons. Typed circle answers use π ≈ 3.14. On questions 2 and 6 the π key gives a different answer at one decimal place; both are marked right. On questions 4 and 8 the two values round to the same answer.

1. L shape 10 m by 7 m: sides 10, 4, (4), (3), 6, 7 m, the two in brackets unlabelled. Answer 34 m. Wrong: 27 (labelled sides only), 31 and 30 (one missing side), 70 and 58 (areas), 17.
2. Radius 13 cm. Answer 530.7 cm² (530.9 with the π key; both accepted). Wrong: 81.6 (2πr), 40.8 (πr), 2122.6 (π × 26²), 507 (π as 3), 169 (r²).
3. L shape 12 m by 9 m: sides 12, 5, 7, 4, 5, 9 m. Answer 80 m² (60 + 20). Wrong: 108 (surrounding rectangle), 42 (perimeter), 105 (overlapping rectangles), 60, 45, 20, 35 (one part), 28 (the missing corner).
4. Circumference 157 cm. Answer 50 cm, to the nearest centimetre (157 ÷ 3.14 = 50; the π key gives 49.97). Wrong: 493 (× π), 25 (radius), 78.5 (halved), 52.3 (÷ 3), 153.86 (− π), 100.
5. A 4 m by 2 m rectangle cut from a corner of a 9 m by 6 m rectangle. Choices: smaller, larger, the same (right). Both perimeters are 30 m.
6. Diameter 24 cm. Answer 452.2 cm² (452.4 with the π key; both accepted). Wrong: 1808.6 (π × 24², the target misconception), 75.4 (π × 24), 37.7 (π × 12), 904.3 (2π × 12²), 150.7 (2π × 24), 576 (24²), 144 (12²), 432 (π as 3).
7. Rectangle 16 m by 5 m with a triangle on top: height 6 m, sloping sides 10 m. Answer 128 m² (80 + 48). Wrong: 176 (triangle not halved; also the surrounding rectangle), 160 (sloping side as the height), 240 (both), 80, 48, 46 (perimeter), 104.
8. Semicircle, diameter 20 m. Answer 51.4 m (31.4 + 20). Wrong: 31.4 (curved edge only), 82.8 (whole circumference + 20), 62.8, 41.4 (+ radius), 35.7 (π × 10 ÷ 2 + 20), 157 (area), 20, 50 (π as 3).
9. A made-up pond on a 5 by 4 grid of 1 m squares: 6 whole squares and 14 part squares (counted by the lesson's own `coverCells`). Choices 6 m², 13 m² (right), 20 m². The outline's own area is about 12.5 m².
10. Radius 16 cm. Choices 16π cm, 32π cm (right), 256π cm.

```python
import math
P = 3.14
r1 = lambda x: round(x + 1e-9, 1)
# 1
assert 10 - 6 == 4 and 7 - 4 == 3 and 10 + 4 + 4 + 3 + 6 + 7 == 34 == 2 * (10 + 7) and 10 + 4 + 6 + 7 == 27
assert all(w != 34 for w in (27, 31, 30, 70, 58, 17)) and 34 not in (10, 4, 6, 7)
# 2
assert 13**2 == 169 and r1(P * 169) == 530.7 and r1(math.pi * 169) == 530.9
assert all(r1(p * w) not in (530.7, 530.9) for p in (P, math.pi) for w in (26, 13, 26**2, 2 * 169)) and 3 * 169 == 507
# 3
assert 12 - 5 == 7 and 9 - 5 == 4 and 12 * 5 + 5 * 4 == 80 == 5 * 9 + 7 * 5 == 12 * 9 - 7 * 4
assert all(w != 80 for w in (12 * 9, 2 * (12 + 9), 12 * 5 + 5 * 9, 60, 45, 20, 35, 28))
# 4
assert round(157 / P, 6) == 50 and round(157 / math.pi) == 50
assert all(round(w) != 50 for w in (157 * P, 25, 157 / 2, 157 / 3, 157 - P, 100, 157 / P / 2, 157 / (2 * math.pi)))
# 5
assert 2 * (9 + 6) == 30 == 9 + (6 - 2) + 4 + 2 + (9 - 4) + 6
# 6
assert 24 / 2 == 12 and r1(P * 144) == 452.2 and r1(math.pi * 144) == 452.4 and r1(P * 24**2) == 1808.6
assert all(r1(p * w) not in (452.2, 452.4) for p in (P, math.pi) for w in (24**2, 24, 12, 2 * 144, 48, 72, 36)) and 3 * 144 == 432
# 7
assert 8**2 + 6**2 == 10**2 and 16 * 5 == 80 and 16 * 6 / 2 == 48 and 80 + 48 == 128
assert all(w != 128 for w in (80 + 16 * 6, 80 + 16 * 10 / 2, 80 + 16 * 10, 80, 48, 16 + 5 + 10 + 10 + 5, 16 * 11, 80 + 8 * 6 / 2))
# 8
assert r1(P * 20 / 2) == 31.4 and r1(P * 20 / 2 + 20) == 51.4 == r1(math.pi * 20 / 2 + 20)
assert all(r1(w) != 51.4 for p in (P, math.pi) for w in (p * 10, p * 20 + 20, p * 20, p * 10 + 10, p * 10 / 2 + 20, p * 100 / 2, 20, 50, p * 5 + 20, 2 * p * 20 / 2 + 20))
# 9
assert 6 + 14 / 2 == 13 and 6 + 14 == 20 and len({6, 13, 20}) == 3
# 10
assert 2 * 16 == 32 and 16**2 == 256 and len({16, 32, 256}) == 3
# no answer repeats on consecutive questions
ans = [34, 530.7, 80, 50, 'same', 452.2, 128, 51.4, 13, 32]
assert all(a != b for a, b in zip(ans, ans[1:]))
```
