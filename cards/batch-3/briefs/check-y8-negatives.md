# Brief: check-y8-negatives (Level Check)

| | |
|---|---|
| Title | Level Check: Calculating with negatives |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N04, AC9M8N05 |
| Unit | Calculating with negatives. Lessons: `multiplying-integers`, `adding-negative-fractions`, `multiplying-negative-fractions`, `negatives-in-context`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Mixing additions with multiplications matters here: each sign rule is easy alone, and the errors come from using the wrong one. Questions 2, 5, 7 and 8 surface the target misconceptions.

## Questions
1. `from: multiplying-integers`. (−7) × 6. Answer −42. Plan for 42 and −1.
2. `from: adding-negative-fractions`. −3/4 + 1/2. Answer −1/4. Plan for −5/4 and 1/4.
3. `from: multiplying-negative-fractions`. (−2/5) × (−5/8), in simplest form. Answer 1/4. Plan for −1/4 and 10/40 (equal hint).
4. `from: negatives-in-context`. The temperature goes from −2.5 °C to 4 °C. What is the change? Answer 6.5. Plan for 1.5.
5. `from: multiplying-integers`. (−8) × (−3). Answer 24. Plan for −24 and −11.
6. `from: adding-negative-fractions`. −1.4 − 2.6. Answer −4. Plan for 1.2 and 4.
7. `from: multiplying-negative-fractions`. −2 + 3 × (−4). Answer −14. Plan for −4.
8. `from: negatives-in-context`. The mean of −6, −2 and 5. Answer −1. Plan for 1 and 4.33.
9. `from: multiplying-integers`. −45 ÷ (−9). Answer 5. Plan for −5.
10. `from: multiplying-negative-fractions`. −7.2 ÷ 0.9. Answer −8. Plan for 8 and −0.8.

## Numbers
```python
from fractions import Fraction as F
assert (-7) * 6 == -42
assert F(-3, 4) + F(1, 2) == F(-1, 4)
assert F(-2, 5) * F(-5, 8) == F(1, 4)
assert 4 - F('-2.5') == F('6.5')
assert (-8) * (-3) == 24
assert F('-1.4') - F('2.6') == -4
assert -2 + 3 * (-4) == -14 and (-2 + 3) * (-4) == -4
assert F(-6 + -2 + 5, 3) == -1
assert -45 / (-9) == 5
assert F('-7.2') / F('0.9') == -8
```
