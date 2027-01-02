# Brief: check-real-numbers (Level Check)

| | |
|---|---|
| Title | Level Check: Real numbers |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N01, AC9M8N03 |
| Unit | Real numbers. Lessons: `terminating-and-recurring`, `irrational-numbers`, `irrationals-in-measurement`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 4, 5 and 7 surface the target misconceptions.

## Questions
1. `from: terminating-and-recurring`. Write 5/8 as a decimal. Answer 0.625. Plan for 0.58 and 0.63.
2. `from: irrational-numbers`. Which of these is irrational? Choices: √40 (right); √36; 0.4 recurring; 3/11.
3. `from: irrationals-in-measurement`. A square has an area of 30 cm². Its side is between which two whole numbers? Answer 5 and 6. Plan for 14 and 16.
4. `from: terminating-and-recurring`. Does 5/12 terminate? Choices: no, 12 = 2² × 3 has a factor of 3 (right); yes, because 12 is even; yes, because 5 is prime.
5. `from: irrational-numbers`. Is π equal to 22/7? Choices: no, 22/7 is a close rational number (right); yes; no, π is 3.14 exactly.
6. `from: terminating-and-recurring`. 4/9 = 0.4444… Choices: 0.4 with a dot over the 4 (right); 0.4; 0.44; 0.45.
7. `from: irrationals-in-measurement`. The diagonal of a 1 m square is about (choices): 1.41 m (right); 1 m; 2 m; 1.5 m.
8. `from: irrational-numbers`. 3.4² = 11.56 and 3.5² = 12.25. √12 is between (choices): 3.4 and 3.5 (right); 3.5 and 3.6; 5 and 7; 3.3 and 3.4.
9. `from: terminating-and-recurring`. Write 9/20 as a decimal. Answer 0.45. Plan for 0.920 and 4.5.

## Numbers
```python
import math
from fractions import Fraction as F
from decimal import Decimal as D
assert F(5, 8) == F('0.625')
assert math.isqrt(40) ** 2 != 40 and math.isqrt(36) ** 2 == 36
assert 5 < math.sqrt(30) < 6
assert 12 == 2 ** 2 * 3 and F(5, 12).denominator % 3 == 0
assert F(22, 7) != math.pi
assert str(4 / 9)[:6] == '0.4444'
assert round(math.sqrt(2), 2) == 1.41
assert D('3.4') ** 2 == D('11.56') and D('3.5') ** 2 == D('12.25') and 3.4 < math.sqrt(12) < 3.5
assert F(9, 20) == F('0.45')
```
