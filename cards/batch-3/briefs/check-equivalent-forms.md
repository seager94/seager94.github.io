# Brief: check-equivalent-forms (Level Check)

| | |
|---|---|
| Title | Level Check: Fractions, decimals and percentages |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N04, AC9M7N05 |
| Unit | Fractions, decimals and percentages. Lessons: `equivalent-fractions`, `fractions-decimals-percentages`, `fractions-on-the-number-line`, `rounding`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Each has `from`, targeted feedback and a `why`. Questions 9 and 10 surface the unit's target misconceptions.

## Questions
1. `from: equivalent-fractions`. 4/7 = ?/28. Answer 16. Plan for: 25 (added 21), 7.
2. `from: fractions-decimals-percentages`. Write 0.6 as a percentage. Answer 60. Plan for 6.
3. `from: fractions-on-the-number-line`. Line −2 to 1 in quarters. Tap −1 3/4. Plan for −1/4 (read as −1 + 3/4).
4. `from: rounding`. Round 5.96 to 1 decimal place. Answer 6.0. Plan for 6 and 5.9.
5. `from: equivalent-fractions`. Write 18/24 in simplest form. Answer 3/4. Plan for 9/12 and 6/8.
6. `from: fractions-decimals-percentages`. Write 9/25 as a decimal. Answer 0.36. Plan for 0.925, 9.25, 0.9.
7. `from: fractions-on-the-number-line`. Line 2 to 3 in quarters with a point at 2 3/4. Write the mixed numeral. Answer 2 3/4. Plan for 3/4 alone.
8. `from: rounding`. 205 students travel in buses that seat 40. 205 ÷ 40 = 5.125. How many buses? Answer 6. Plan for 5.
9. `from: equivalent-fractions`. Which is greater, 5/8 or 3/4? Choices: 3/4 (right), 5/8, equal. Plan for 5/8: bigger numbers do not mean a bigger fraction; write both in eighths.
10. `from: fractions-decimals-percentages`. Which is greatest: 0.4, 35% or 3/10? Answer 0.4. Plan for 35%.

## Numbers
```python
from fractions import Fraction as F
from decimal import Decimal as D, ROUND_HALF_UP
import math
assert F(4, 7) == F(16, 28)
assert F('0.6') * 100 == 60
assert -2 < -(1 + F(3, 4)) < -1
assert str(D('5.96').quantize(D('0.1'), rounding=ROUND_HALF_UP)) == '6.0'
assert F(18, 24) == F(3, 4)
assert F(9, 25) == F('0.36')
assert 2 < 2 + F(3, 4) < 3
assert 205 / 40 == 5.125 and math.ceil(205 / 40) == 6
assert F(3, 4) > F(5, 8)
assert max(F('0.4'), F(35, 100), F(3, 10)) == F('0.4')
```
