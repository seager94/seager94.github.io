# Brief: check-y8-percentages (Level Check)

| | |
|---|---|
| Title | Level Check: Percentage change and tax |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N05 |
| Unit | Percentage change and tax. Lessons: `percentage-change`, `repeated-percentage-change`, `income-tax`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the three lessons above. Use the tax table from the `income-tax` brief, unchanged. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 4, 5 and 6 surface the target misconceptions.

## Questions
1. `from: percentage-change`. Increase $70 by 20%. Answer $84. Plan for $14 and $90.
2. `from: repeated-percentage-change`. $300 goes up 10%, then up 10% again. Answer $363. Plan for $360.
3. `from: income-tax`. What is the tax on $50,000? Answer $5,520. Plan for $15,000.
4. `from: percentage-change`. Which multiplier takes 15% off? Choices: 0.85 (right); 0.15; 1.15; 15.
5. `from: repeated-percentage-change`. $40 goes up 50%, then down 50%. Answer $30. Plan for $40.
6. `from: income-tax`. A salary rises from $45,000 to $47,000. How much extra tax is paid? Answer $600. Plan for $10,080.
7. `from: percentage-change`. A price of $55 includes 10% GST. What was the price before GST? Answer $50. Plan for $49.50.
8. `from: repeated-percentage-change`. A population of 2000 falls 10% a year. How many after 2 years? Answer 1620. Plan for 1600.
9. `from: income-tax`. What is the tax on $30,000? Answer $1,770. Plan for $4,500.

## Numbers
```python
from fractions import Fraction as F
def tax(i):
    b = [(18200, 0), (45000, F(15, 100)), (135000, F(30, 100)), (190000, F(37, 100)), (10 ** 9, F(45, 100))]
    t, lo = F(0), 0
    for hi, r in b:
        t += max(0, min(i, hi) - lo) * r; lo = hi
    return t
assert 70 * F('1.2') == 84
assert 300 * F('1.1') ** 2 == 363
assert tax(50000) == 5520
assert 1 - F('0.15') == F('0.85')
assert 40 * F('1.5') * F('0.5') == 30
assert tax(47000) - tax(45000) == 600 and F(30, 100) * 47000 - tax(45000) == 10080
assert 55 / F('1.1') == 50 and 55 * F('0.9') == F('49.5')
assert 2000 * F('0.9') ** 2 == 1620
assert tax(30000) == 1770
```
