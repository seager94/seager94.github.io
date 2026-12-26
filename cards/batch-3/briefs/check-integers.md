# Brief: check-integers (Level Check)

| | |
|---|---|
| Title | Level Check: Integers |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N07, AC9M7N09 |
| Unit | Integers. Lessons: `comparing-integers`, `adding-integers`, `subtracting-integers`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Mixing additions with subtractions is the point: the student has to read each sign. Questions 1, 5 and 6 surface the target misconceptions.

## Questions
1. `from: comparing-integers`. −12 ☐ −7: choose < or >. Answer <.
2. `from: adding-integers`. −6 + 9. Answer 3. Plan for −15 and −3.
3. `from: subtracting-integers`. 2 − 8. Answer −6. Plan for 6.
4. `from: comparing-integers`. Order from least to greatest: −1, −10, 4, 0. Answer −10, −1, 0, 4.
5. `from: adding-integers`. −4 + (−5). Answer −9. Plan for 9 and 1.
6. `from: subtracting-integers`. 3 − (−4). Answer 7. Plan for −1.
7. `from: adding-integers`. A lift at floor 6 goes down 9 floors. Which floor does it reach? Answer −3. Plan for 3 and 15.
8. `from: subtracting-integers`. −7 − 2. Answer −9. Plan for −5 and 5.
9. `from: comparing-integers`. Which is furthest from zero: −11, 9 or −3? Answer −11. Plan for 9.

## Numbers
```python
assert -12 < -7
assert -6 + 9 == 3
assert 2 - 8 == -6
assert sorted([-1, -10, 4, 0]) == [-10, -1, 0, 4]
assert -4 + (-5) == -9
assert 3 - (-4) == 7
assert 6 + (-9) == -3
assert -7 - 2 == -9
assert max([-11, 9, -3], key=abs) == -11
```
