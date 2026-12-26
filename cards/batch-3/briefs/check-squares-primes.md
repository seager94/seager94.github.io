# Brief: check-squares-primes (Level Check)

| | |
|---|---|
| Title | Level Check: Squares, primes and powers |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N01, AC9M7N02, AC9M7N03 |
| Unit | Squares, primes and powers. Lessons: `square-numbers`, `squaring-with-area`, `prime-factors`, `hcf-and-lcm`, `powers-of-ten`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the five lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Questions 6, 7, 9 and 10 surface the target misconceptions.

## Questions
1. `from: square-numbers`. √50 is between which two whole numbers? Answer 7 and 8. Plan for 24 and 26.
2. `from: squaring-with-area`. 32², with the area model. Answer 1024. Plan for 904 and 64.
3. `from: prime-factors`. 90 = 2 × 3^☐ × 5. Answer 2. Plan for 3.
4. `from: hcf-and-lcm`. The HCF of 18 and 24. Answer 6. Plan for 72 and 2.
5. `from: powers-of-ten`. Write 6 × 10⁴ + 3 × 10² as one number. Answer 60,300. Plan for 6300 and 63.
6. `from: square-numbers`. √64 = ? Answer 8. Plan for 32.
7. `from: squaring-with-area`. 24² = ? Answer 576. Plan for 416 (20² + 4²).
8. `from: prime-factors`. Which of these is prime? Choices: 29 (right); 27; 33; 39.
9. `from: hcf-and-lcm`. The LCM of 6 and 10. Answer 30. Plan for 60 and 2.
10. `from: powers-of-ten`. 10⁵ = ? Answer 100,000. Plan for 50.

## Numbers
```python
import math
from math import gcd, lcm
assert 7 < math.sqrt(50) < 8
assert 32 ** 2 == 1024 == 900 + 60 + 60 + 4
assert 90 == 2 * 3 ** 2 * 5
assert gcd(18, 24) == 6
assert 6 * 10 ** 4 + 3 * 10 ** 2 == 60300
assert math.isqrt(64) == 8
assert 24 ** 2 == 576 and 20 ** 2 + 4 ** 2 == 416
assert all(29 % d for d in range(2, 29)) and 27 % 3 == 0 and 33 % 3 == 0 and 39 % 3 == 0
assert lcm(6, 10) == 30
assert 10 ** 5 == 100000
```
