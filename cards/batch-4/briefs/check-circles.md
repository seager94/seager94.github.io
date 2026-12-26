# Brief: check-circles (Level Check)

| | |
|---|---|
| Title | Level Check: Circles |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M03 |
| Unit | Circles. Lessons: `parts-of-a-circle`, `pi-and-circumference`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take pictures and helpers from the two lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Eight new questions, interleaved (Rohrer and Taylor 2007). Questions 2, 5 and 6 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the two lessons. Use π ≈ 3.14 and say so in each question that needs it.

## Questions
1. `from: parts-of-a-circle`. The diameter is given. Type the radius. Plan for doubling.
2. `from: pi-and-circumference`. A radius is given. Type the circumference to one decimal place. Plan for π × radius.
3. `from: parts-of-a-circle`. A circle with a radius, a diameter and a line that misses the centre. Tap the diameter.
4. `from: pi-and-circumference`. A circumference is given. Type the diameter to the nearest whole number.
5. `from: pi-and-circumference`. Choices: a small coin and a large plate. Circumference ÷ diameter is: larger for the plate; the same for both (right); larger for the coin.
6. `from: parts-of-a-circle`. Choices: which statement is true? Every diameter passes through the centre (right); every line across a circle is a diameter; a radius is twice a diameter.
7. `from: pi-and-circumference`. A wheel's diameter is given. How far does it roll in 10 turns? Typed, in metres.
8. `from: parts-of-a-circle`. Four equal circles in a row just fit a strip of a given length. Type the radius of one.

## Numbers
The run chose the numbers (26 Dec 2026), all different from the two lessons'. Questions that need π say "Use π ≈ 3.14", and each was chosen so that the calculator value of π gives the same answer at the rounding asked for; no tolerance is needed.

1. Diameter 26 cm. Answer 13 cm. Wrong: 52 (doubled), 26 (the diameter), 6.5 (halved twice).
2. Radius 15 cm. Answer 94.2 cm (3.14 × 30; calculator π gives 94.25, which is 94.2 to one decimal place). Wrong: 47.1 (π × radius), 30 (stopped at the diameter), 90 (3 × d), 188.4 (doubled twice), 706.5 (π × 15 × 15).
3. A circle of radius 5 units with a line across that misses the centre by 2.8, a radius and a diameter. Answer: the diameter. Wrong: the radius, the line that misses the centre.
4. Circumference 204.1 cm. Answer 65 cm (204.1 ÷ 3.14 = 65; calculator π gives 64.97). Wrong: 641 (multiplied by π), 32.5 (the radius), 102 (halved), 68 (divided by 3), 201 (subtracted).
5. A coin and a plate, drawn 2.5 cm and 25 cm across (the sizes are only in Why?). Answer: the same for both (shown second). Wrong: larger for the plate, larger for the coin.
6. Answer: every diameter passes through the centre (shown third). Wrong: every line across a circle is a diameter; a radius is twice as long as a diameter.
7. A wheelbarrow wheel, diameter 40 cm, 10 turns. Answer 12.6 m to one decimal place (3.14 × 40 = 125.6 cm, × 10 = 1256 cm = 12.56 m; calculator π gives 12.57 m). Wrong: 1256 (not changed to metres), 125.6 (one turn in cm), 1.3 (one turn in metres), 6.3 (π × radius), 25.1 (doubled first), 4 (10 widths, no π), 12 (3 × d), 12.56 (not rounded).
8. Four circles along a strip 136 cm long. Answer 17 cm (136 ÷ 4 = 34, ÷ 2). Wrong: 34 (the diameter), 68 (136 ÷ 2), 8.5 (halved once too often), 136.

```python
import math
pi = math.pi
r1 = lambda x: round(x + 1e-9, 1)
# 1
assert 26 / 2 == 13 and 13 not in (52, 26, 6.5)
# 2
assert r1(3.14 * 2 * 15) == 94.2 and r1(pi * 30) == 94.2
assert r1(3.14 * 15) == 47.1 and 3 * 30 == 90 and r1(3.14 * 60) == 188.4 and r1(3.14 * 225) == 706.5
assert 94.2 not in (47.1, 30, 90, 188.4, 706.5, 15)
# 3
assert 2.8 < 5 and 2 * math.sqrt(5 * 5 - 2.8 * 2.8) < 2 * 5
# 4
assert round(204.1 / 3.14, 6) == 65 and round(204.1 / pi) == 65
assert round(204.1 * 3.14) == 641 and 65 / 2 == 32.5 and round(204.1 / 2) == 102 and round(204.1 / 3) == 68 and round(204.1 - 3.14) == 201
assert 65 not in (641, 32.5, 102, 68, 201, 204.1)
# 5
assert round(3.14 * 2.5, 2) == 7.85 and round(3.14 * 25, 1) == 78.5 and round(7.85 / 2.5, 2) == round(78.5 / 25, 2) == 3.14
# 7
assert round(3.14 * 40, 1) == 125.6 and round(10 * 125.6) == 1256 and 1256 / 100 == 12.56 and r1(12.56) == 12.6 and r1(10 * pi * 40 / 100) == 12.6
assert r1(1.256) == 1.3 and r1(10 * 3.14 * 20 / 100) == 6.3 and r1(10 * 3.14 * 80 / 100) == 25.1 and 10 * 40 / 100 == 4 and 10 * 3 * 40 / 100 == 12
assert 12.6 not in (1256, 125.6, 1.3, 6.3, 25.1, 4, 12, 12.56, 40, 10)
# 8
assert 136 / 4 == 34 and 34 / 2 == 17 and 17 not in (34, 68, 8.5, 136)
# none of these numbers is an answer or a given length in the two lessons
lessons = {4, 8, 7, 14, 18, 9, 12, 6, 5, 10, 11, 22, 66, 33, 30, 28.3, 37.7, 50, 157, 471, 141.3, 45, 120, 38, 20, 62.8, 31.4, 15.7, 3.1}
assert not lessons & {26, 13, 94.2, 204.1, 65, 40, 12.6, 136, 17}
```
