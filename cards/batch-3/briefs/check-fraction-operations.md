# Brief: check-fraction-operations (Level Check)

| | |
|---|---|
| Title | Level Check: Calculating with fractions and decimals |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N06 |
| Unit | Calculating with fractions and decimals. Lessons: `adding-fractions`, `multiplying-fractions`, `dividing-fractions`, `multiplying-and-dividing-decimals`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Mixing the four operations matters here: students must choose the operation as well as carry it out. Questions 1, 3, 4 and 6 surface the target misconceptions.

## Questions
1. `from: adding-fractions`. 1/3 + 1/4. Answer 7/12. Plan for 2/7.
2. `from: multiplying-fractions`. 2/5 × 3/4, in simplest form. Answer 3/10. Plan for 6/20 (equal hint) and 23/20 (added).
3. `from: dividing-fractions`. 3 ÷ 1/4. Answer 12. Plan for 3/4.
4. `from: multiplying-and-dividing-decimals`. 0.6 × 0.3. Answer 0.18. Plan for 1.8.
5. `from: adding-fractions`. 7/8 − 1/2. Answer 3/8. Plan for 6/6.
6. `from: multiplying-fractions`. Which of these is less than 10? Choices: 10 × 4/5 (right); 10 × 5/4; 10 ÷ 1/2; 10 ÷ 4/5.
7. `from: dividing-fractions`. 2/3 ÷ 1/6. Answer 4. Plan for 1/9.
8. `from: multiplying-and-dividing-decimals`. 4.8 ÷ 0.6. Answer 8. Plan for 0.8 and 80.
9. `from: adding-fractions`. 1 2/3 + 1/2, as a mixed numeral. Answer 2 1/6. Plan for 1 3/5.
10. `from: multiplying-fractions`. A 20 m rope: 3/4 of it is used. How many metres are used? Answer 15. Plan for 5 (what is left) and 26 2/3 (divided).

## Numbers
```python
from fractions import Fraction as F
from decimal import Decimal as D
assert F(1, 3) + F(1, 4) == F(7, 12)
assert F(2, 5) * F(3, 4) == F(3, 10)
assert 3 / F(1, 4) == 12
assert D('0.6') * D('0.3') == D('0.18')
assert F(7, 8) - F(1, 2) == F(3, 8)
assert 10 * F(4, 5) == 8 and 10 * F(5, 4) > 10 and 10 / F(1, 2) == 20 and 10 / F(4, 5) > 10
assert F(2, 3) / F(1, 6) == 4
assert D('4.8') / D('0.6') == 8
assert 1 + F(2, 3) + F(1, 2) == 2 + F(1, 6)
assert 20 * F(3, 4) == 15
```
