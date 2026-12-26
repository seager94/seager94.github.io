# Brief: check-percentages (Level Check)

| | |
|---|---|
| Title | Level Check: Percentages and money |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N06, AC9M7N09 |
| Unit | Percentages and money. Lessons: `percentage-of-an-amount`, `choosing-the-form`, `one-amount-as-a-percentage`, `profit-and-loss`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Questions 5, 6, 7 and 10 surface the target misconceptions.

## Questions
1. `from: percentage-of-an-amount`. 30% of $70. Answer $21. Plan for $2.10 and $30.
2. `from: choosing-the-form`. 75% of 48. Answer 36. Plan for 12.
3. `from: one-amount-as-a-percentage`. 14 out of 20 as a percentage. Answer 70. Plan for 14.
4. `from: profit-and-loss`. A balance is $35. A debit of $50 goes through. New balance? Answer −15. Plan for 15 and 85.
5. `from: percentage-of-an-amount`. 5% of $60. Answer $3. Plan for $12 (60 ÷ 5).
6. `from: choosing-the-form`. A $120 bill has a 10% fee added. What is the new bill? Answer $132. Plan for $12 and $130.
7. `from: one-amount-as-a-percentage`. Which is the better score, 16 out of 20 or 30 out of 40? Choices: 16 out of 20 (right); 30 out of 40; the same.
8. `from: percentage-of-an-amount`. 15% of $40. Answer $6. Plan for $4 and $15.
9. `from: choosing-the-form`. 12.5% of 64. Answer 8. Plan for 16.
10. `from: profit-and-loss`. A stall costs $80 and takes $100. What is the percentage profit on the cost? Answer 25. Plan for 20.

## Numbers
```python
from fractions import Fraction as F
pct = lambda p, x: F(p) * x / 100
assert pct(30, 70) == 21
assert pct(75, 48) == 36
assert F(14, 20) * 100 == 70
assert 35 - 50 == -15
assert pct(5, 60) == 3
assert 120 + pct(10, 120) == 132
assert F(16, 20) > F(30, 40)
assert pct(15, 40) == 6
assert pct('12.5', 64) == 8
assert F(100 - 80, 80) * 100 == 25
```
