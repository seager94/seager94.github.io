# Brief: multiplying-and-dividing-decimals

| | |
|---|---|
| Title | Multiplying and dividing decimals |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N06, elaborations 1, 3, 4 and 5 (the decimal parts: multiplication and division of decimals using place value, arrays and estimation; regrouping in additive problems). SA: "Multiplying a positive number by a number greater than 0 and less than 1 results in a smaller number" and the matching statement for division. |
| Unit | Calculating with fractions and decimals, lesson 4 of 4 |
| Copy from | `fractions-decimals-percentages` (`makeHundred`, `makeDecimal`) |
| Also read | `makeRect` overlap mode in `multiplying-fractions`; `makeMoney` in `percentage-of-an-amount`; the "how many fit" line in `dividing-fractions` |
| New components | A rectangle mode for `makeHundred`: the student shades a block so many columns wide and so many rows high on the 10 by 10 grid, and the cells are counted. |
| Target misconception | Placing the decimal point by a rule copied from addition: 0.3 × 0.2 = 0.6 (Hiebert and Wearne 1985). Also "multiplication makes bigger" for decimals less than 1 (Fischbein et al. 1985). |
| Terms | `estimate` |
| Model | The hundred grid as a 1 by 1 square: tenths times tenths are hundredths. Then estimate first to place the decimal point. Division as "how many fit", and by making both numbers 10 or 100 times bigger. |
| Not in this lesson | Long multiplication or long division layouts. Negative decimals (Year 8). Year 6 already covers multiplying and dividing decimals by powers of 10. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 6, 13.

## Cards

Section "Tenths of tenths"
1. `[2P]` Hook: tilers price a job by the square metre. A tile is 0.3 m by 0.2 m; the grid is a 1 m square. Part 1: shade a block 0.3 wide and 0.2 high (student shades; check 3 columns by 2 rows). Part 2: each small cell is 0.01 of the square. 0.3 × 0.2 = ? (`makeDecimal`). Answer 0.06. Plan for 0.6: that would be 60 cells; count them.
2. 0.4 × 0.7 on the grid. Answer 0.28. Plan for 2.8 and 0.028.
3. 0.5 × 0.5. Answer 0.25. Plan for 2.5 and 1 (added).
4. `[B]` Tenths times tenths are **hundredths**: 3 tenths × 2 tenths = 6 hundredths.

Section "Estimate, then place the point"
5. 3 × 4 = 12. So 0.3 × 4 = ? Answer 1.2. Plan for 0.12 and 12.
6. `[2P]` 4.2 × 3.1. Part 1: estimate with 4 × 3 (`makeAnswer`). Answer 12. Part 2: 42 × 31 = 1302. Choices for 4.2 × 3.1: 1.302; 13.02 (right); 130.2; 1302.
7. 0.25 × 8. Answer 2. Plan for 0.2 and 20. The why shows it as a quarter of 8.
8. 1.5 kg of apples at $4.60 a kilogram (`makeMoney`). Answer $6.90. Plan for 6.10 (added) and 69.
9. 7 × 0.9. Answer 6.3. Plan for any answer above 7: 0.9 is less than 1, so the result is less than 7. Plan for 0.63.
10. `[B]` Estimate first. The estimate tells you where the **decimal point** goes.

Section "Dividing"
11. 6 ÷ 0.5 on a line 0 to 6 in halves. Answer 12. Plan for 3 (halved) and 1.2.
12. 1.2 ÷ 0.3: 12 tenths ÷ 3 tenths. Answer 4. Plan for 0.4 and 0.36.
13. `[2P]` 3.6 ÷ 0.4. Part 1: make both numbers 10 times bigger: 36 ÷ ? Answer 4. Part 2: so 3.6 ÷ 0.4 = ? Answer 9. Plan for 0.9 and 90.
14. 7.2 ÷ 6. Answer 1.2. Plan for 12 and 0.12.
15. A 2.4 m plank is cut into pieces 0.3 m long. How many pieces? Answer 8. Plan for 0.8 and 0.72.

Section "Quick ways"
16. 2.75 + 1.8 + 0.25: add the two that make a whole number first. Answer 4.8. Plan for 4.08 and 3.18.
17. Claims. "What is 0.2 × 0.4?" Ava: "0.8. 2 × 4 = 8, with one decimal place like the question." (disagree) Ben: "0.08. 2 tenths of 4 tenths is 8 hundredths." (agree) Cam: "It has to be less than 0.4, because 0.2 is less than 1. So 0.08." (agree)

## Finish
- Tenths times tenths are hundredths.
- Estimate first to place the decimal point.
- Dividing by a decimal less than 1 gives a bigger number.
- Make both numbers 10 times bigger and the quotient stays the same.

## Numbers
```python
from decimal import Decimal as D
assert D('0.3') * D('0.2') == D('0.06') and 3 * 2 == 6
assert D('0.4') * D('0.7') == D('0.28')
assert D('0.5') * D('0.5') == D('0.25')
assert D('0.3') * 4 == D('1.2')
assert 42 * 31 == 1302 and D('4.2') * D('3.1') == D('13.02') and 4 * 3 == 12
assert D('0.25') * 8 == 2
assert D('1.5') * D('4.60') == D('6.90')
assert 7 * D('0.9') == D('6.3')
assert 6 / D('0.5') == 12
assert D('1.2') / D('0.3') == 4
assert D('3.6') / D('0.4') == 9 == D(36) / 4
assert D('7.2') / 6 == D('1.2')
assert D('2.4') / D('0.3') == 8
assert D('2.75') + D('1.8') + D('0.25') == D('4.8')
assert D('0.2') * D('0.4') == D('0.08')
```
