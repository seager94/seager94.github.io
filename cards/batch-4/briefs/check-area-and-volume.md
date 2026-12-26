# Brief: check-area-and-volume (Level Check)

| | |
|---|---|
| Title | Level Check: Area and volume |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M01, AC9M7M02 |
| Unit | Area and volume. Lessons: `area-of-triangles`, `area-of-parallelograms`, `volume-of-rectangular-prisms`, `volume-of-prisms`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take pictures and helpers from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 2, 4 and 7 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the four lessons.

## Questions
1. `from: volume-of-rectangular-prisms`. A labelled box. Type the volume. Plan for the sum of the edges.
2. `from: area-of-triangles`. A triangle with base, perpendicular height and a slanted side labelled. Type the area. Plan for the slanted side and for no halving.
3. `from: area-of-parallelograms`. The area and the base of a parallelogram are given. Type the perpendicular height.
4. `from: volume-of-prisms`. A triangular prism with four labelled lengths. Type the volume. Plan for base × height × length.
5. `from: area-of-triangles`. Choices: two triangles between the same parallel lines on the same base, one leaning. Which has the greater area? They are the same (right).
6. `from: volume-of-rectangular-prisms`. A block of unit cubes with hidden cubes. How many cubes? Plan for the visible cubes.
7. `from: area-of-parallelograms`. A parallelogram with base, slanted side and height labelled. Type the area. Plan for base × slanted side.
8. `from: volume-of-prisms`. Choose all that apply: which solids are prisms? Two prisms, one pyramid, one cone.
9. `from: area-of-triangles`. A triangle's area and base are given. Type the perpendicular height. Plan for area ÷ base.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.

1. A box 6 cm long, 5 cm wide, 3 cm high. Answer 90 cm³. Wrong: 14 (the edges added), 30 (one layer), 18 and 15 (one face), 33 (6 × 5 + 3), 126 (the six faces).
2. A triangle: base 13 cm, perpendicular height 6 cm, slanted side 10 cm (the top is 8 cm along, so 6-8-10). Answer 39 cm². Wrong: 65 (slanted side as the height), 78 (no halving), 130 (both), 30 and 60 (slanted side with the height), 19 (13 + 6), 29 (all three added).
3. A parallelogram: area 135 cm², base 15 cm. Answer 9 cm. Wrong: 120 (subtracted), 150 (added), 18 (doubled as for a triangle), 4.5 (halved), 2025 (multiplied).
4. A triangular prism: base 18 cm, perpendicular height 12 cm, slanted sides 15 cm (9-12-15), length 5 cm. Answer 540 cm³. Wrong: 1080 (base × height × length), 675 (slanted side as the height), 1350 (both), 108 (the triangle), 216 (18 × 12), 270 (halved twice, or 18 × 15), 135 (half of 18 × 15), 113 (108 + 5), 50 (the four added).
5. Two triangles on the same 6 cm base, tops on a parallel line 7 cm above it, at 2 cm (A) and 11 cm (B) along. They are the same: 21 cm² each. Choices: Triangle A, Triangle B, They are the same.
6. A block of cubes 4 long, 3 wide, 3 high. Answer 36. Wrong: 24 (cubes that can be seen), 33 (squares on the three faces seen), 12 (one layer), 9 (the side), 10 (the edges added).
7. A parallelogram: base 16 cm, perpendicular height 5 cm, slanted sides 13 cm (the top is 12 cm along, so 5-12-13). Answer 80 cm². Wrong: 208 (base × slanted side), 40 (halved), 65 (slanted side × height), 104 (slanted side, halved), 34 (all three added), 58 (the distance around), 21 (16 + 5).
8. Four solids: A a square pyramid, B a triangular prism, C a cone, D a rectangular prism standing on its end. Answer: B and D.
9. A triangle: area 70 cm², base 14 cm. Answer 10 cm. Wrong: 5 (area ÷ base), 2.5 (halved first), 140 (doubled only), 35 (half the area), 56 and 84 (subtracted, added), 490 (half of 14 × 70), 980 (14 × 70).

```python
assert 6 * 5 * 3 == 90 and 90 not in (6 + 5 + 3, 6 * 5, 6 * 3, 5 * 3, 6 * 5 + 3, 2 * (30 + 18 + 15)) and 2 * (30 + 18 + 15) == 126
assert 8 ** 2 + 6 ** 2 == 10 ** 2 and 13 * 6 / 2 == 39
assert 39 not in (13 * 10 / 2, 13 * 6, 13 * 10, 10 * 6 / 2, 10 * 6, 13 + 6, 13 + 6 + 10) and 13 * 10 / 2 == 65
assert 135 / 15 == 9 and 9 not in (135 - 15, 135 + 15, 2 * 135 / 15, 135 / 15 / 2, 135 * 15) and 9 not in (135, 15)
assert 9 ** 2 + 12 ** 2 == 15 ** 2 and 18 * 12 / 2 == 108 and 108 * 5 == 540
assert 540 not in (18 * 12 * 5, 18 * 15 / 2 * 5, 18 * 15 * 5, 108, 18 * 12, 108 * 5 / 2, 18 * 15, 18 * 15 / 2, 108 + 5, 18 + 12 + 15 + 5) and 18 * 15 / 2 * 5 == 675
assert 6 * 7 / 2 == 21
assert 4 * 3 * 3 == 36 and 36 - (4 - 1) * (3 - 1) * (3 - 1) == 24 and 4 * 3 + 4 * 3 + 3 * 3 == 33 and 36 not in (24, 33, 12, 9, 4 + 3 + 3)
assert 12 ** 2 + 5 ** 2 == 13 ** 2 and 16 * 5 == 80
assert 80 not in (16 * 13, 16 * 5 / 2, 13 * 5, 16 * 13 / 2, 16 + 13 + 5, 2 * (16 + 13), 16 + 5) and 16 * 13 == 208
assert 2 * 70 / 14 == 10 and 10 not in (70 / 14, 70 / 2 / 14, 2 * 70, 70 / 2, 70 - 14, 70 + 14, 14 * 70 / 2) and 10 not in (70, 14)
assert len({90, 39, 9, 540, 36, 80, 10}) == 7
```
