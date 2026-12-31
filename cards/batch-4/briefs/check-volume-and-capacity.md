# Brief: check-volume-and-capacity (Level Check)

| | |
|---|---|
| Title | Level Check: Volume and capacity |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M02 |
| Unit | Volume and capacity. Lessons: `volume-of-right-prisms`, `capacity`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `prismPic`, `makeTank` and helpers from the two lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Eight new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 4 and 6 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the two lessons.

## Questions
1. `from: volume-of-right-prisms`. A prism with an L-shaped cross-section. Type the volume. Plan for the surrounding rectangle.
2. `from: capacity`. A tank with lengths in centimetres. Type its capacity in litres.
3. `from: volume-of-right-prisms`. The volume and the cross-section area are given. Type the length.
4. `from: capacity`. Choices: how many cubic centimetres are in 1 m³? 1,000,000 (right).
5. `from: volume-of-right-prisms`. A triangular prism with four labelled lengths. Type the volume. Plan for the product of all four.
6. `from: capacity`. A volume in cubic centimetres. Type it in litres. Plan for dividing by 100.
7. `from: capacity`. A tank's capacity and a tap's flow in litres per minute. How long to fill it?
8. `from: volume-of-right-prisms`. Two questions about a washing machine. For each, pick dimensions or capacity.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.

Written by the run, 1 Jan 2027. No number below is used in `volume-of-right-prisms` or `capacity` for the same kind of question.

1. An L-shaped cross-section 10 cm wide at the bottom, 9 cm high on the left, 4 cm wide at the top and 3 cm high on the right; the block is 7 cm long. Answer 378 cm³ (the L is 10 × 3 + 4 × 6 = 54 cm²). Wrong: 630 (the rectangle around the L), 462 (the corner counted twice), 294 (the upper piece taken as 3 cm high), 210 and 168 (one piece only), 7560 (every length multiplied), 54 (the area), 61 (area + length), 33 (the lengths added), 189 (halved). (numbers changed by the run: the L was 8 cm high, 350 cm³; its missing corner, 6 × 5, then had the same area as the bottom rectangle, 10 × 3, so taking the bottom rectangle away from the rectangle around the L gave the right area)
2. A fish tank 40 cm long, 20 cm wide and 35 cm high. Answer 28 L (28,000 cm³). Wrong: 280 (÷ 100), 2800 (÷ 10), 28,000 (not converted), 2.8 (÷ 10,000), 28,000,000 (× 1000), 95 (lengths added), 800, 700 and 1400 (two lengths only).
3. Volume 540 cm³, cross-section (a trapezium 10 cm and 8 cm wide, 4 cm high, not labelled) of area 36 cm². Answer 15 cm. Wrong: 504 (subtracted), 576 (added), 19,440 (multiplied), 7.5 (halved), 30 (doubled).
4. Choices 100, 1000, 10,000 and 1,000,000. Answer 1,000,000 (the last choice).
5. A triangular prism: base 8 cm, perpendicular height 3 cm, slanted sides 5 cm, length 9 cm. Answer 108 cm³ (the triangle is 12 cm²). Wrong: 1080 (all four multiplied), 216 (not halved), 180 (the slanted side as the height), 360 (the slanted side, not halved), 12 (the area), 21 (area + length), 54 (halved twice), 25 (the lengths added).
6. 8500 cm³. Answer 8.5 L. Wrong: 85 (÷ 100), 850 (÷ 10), 8500 (not converted), 0.85 (÷ 10,000), 8,500,000 (× 1000).
7. A bath holds 200 L and the tap runs at 8 L each minute. Answer 25 minutes. Wrong: 1600 (multiplied), 192 (subtracted), 208 (added), 0.04 (8 ÷ 200), 2.5 and 250 (a slip with the zeros).
8. A washing machine 60 cm wide, 60 cm deep and 85 cm high, with a drum capacity of 55 L. "How much space is there inside the drum?": its capacity. "Will it fit under a bench 90 cm high?": its dimensions.

```python
# 1
area = 10 * 3 + 4 * (9 - 3)
assert area == 54 and area == 4 * 9 + (10 - 4) * 3 == 10 * 9 - (10 - 4) * (9 - 3)
assert area * 7 == 378
wrong1 = [10 * 9 * 7, (10 * 3 + 4 * 9) * 7, (10 * 3 + 4 * 3) * 7, 10 * 3 * 7, 4 * 6 * 7, 10 * 3 * 4 * 9 * 7, 54, 54 + 7, 10 + 3 + 4 + 9 + 7, 378 / 2]
assert wrong1 == [630, 462, 294, 210, 168, 7560, 54, 61, 33, 189] and 378 not in wrong1
assert 378 not in (10, 3, 4, 9, 7) and (9 - 3) not in (10, 3, 4, 9, 7) and (10 - 4) not in (10, 3, 4, 9, 7)
# other routes: the rectangle around the L less the bottom rectangle, the bottom width times the upper height,
# the missing corner, the four labels of the L added and multiplied by the length, one piece of an upright cut
assert 378 not in [(10 * 9 - 10 * 3) * 7, 10 * (9 - 3) * 7, (10 - 4) * (9 - 3) * 7, (10 + 3 + 4 + 9) * 7, 4 * 9 * 7, (10 - 4) * 3 * 7]
assert (10 - 4) * (9 - 3) != 10 * 3 and 4 * 9 != 33 and (10 + 3 + 4 + 9) * 7 != 189
# 2
assert 40 * 20 * 35 == 28000 and 28000 / 1000 == 28
wrong2 = [28000 / 100, 28000 / 10, 28000, 28000 / 10000, 28000 * 1000, 40 + 20 + 35, 40 * 20, 20 * 35, 40 * 35]
assert wrong2 == [280, 2800, 28000, 2.8, 28000000, 95, 800, 700, 1400] and 28 not in wrong2 and 28 not in (40, 20, 35)
# 3
assert (10 + 8) / 2 * 4 == 36 and 540 / 36 == 15 and 36 * 15 == 540
wrong3 = [540 - 36, 540 + 36, 540 * 36, 15 / 2, 15 * 2]
assert wrong3 == [504, 576, 19440, 7.5, 30] and 15 not in wrong3 and 15 not in (540, 36)
# 4
assert 100 ** 3 == 1000000 and 100 * 100 == 10000 and 1000000 not in (100, 1000, 10000)
# 5
assert 3 ** 2 + (8 / 2) ** 2 == 5 ** 2
assert 8 * 3 / 2 == 12 and 12 * 9 == 108
wrong5 = [8 * 3 * 5 * 9, 8 * 3 * 9, 8 * 5 / 2 * 9, 8 * 5 * 9, 12, 12 + 9, 108 / 2, 8 + 3 + 5 + 9]
assert wrong5 == [1080, 216, 180, 360, 12, 21, 54, 25] and 108 not in wrong5 and 108 not in (8, 3, 5, 9)
# 6
assert 8500 / 1000 == 8.5
wrong6 = [8500 / 100, 8500 / 10, 8500, 8500 / 10000, 8500 * 1000]
assert wrong6 == [85, 850, 8500, 0.85, 8500000] and 8.5 not in wrong6
# 7
assert 200 / 8 == 25 and 25 * 8 == 200
wrong7 = [200 * 8, 200 - 8, 200 + 8, 8 / 200, 2.5, 250]
assert wrong7 == [1600, 192, 208, 0.04, 2.5, 250] and 25 not in wrong7 and 25 not in (200, 8)
# 8
assert 60 < 90 and 85 < 90
# no answer repeats
assert len({378, 28, 15, 1000000, 108, 8.5, 25}) == 7
```
