# Brief: repeated-percentage-change

| | |
|---|---|
| Title | Repeated percentage change |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N05, elaboration 4 (percentage increase or decrease over extended time periods, such as market trends and effects on population or the environment). SA: "Mathematical modelling can be used to represent and solve practical problems, including in financial contexts, using rational numbers and percentages". |
| Unit | Percentage change and tax, lesson 2 of 3 |
| Copy from | `percentage-change` (bar past 100%, multipliers) |
| Also read | `makeTable` in `tables-to-rules` (a year-by-year table) |
| New components | A two-step bar: the first change is drawn, then the new amount becomes the 100% of a second bar underneath, so the second percentage is visibly a percentage of a different amount. |
| Target misconception | Percentages add: 10% then 10% is 20%; a 20% rise then a 20% fall returns to the start (Parker and Leinhardt 1995). |
| Terms | `multiplier`, `discount` |
| Model | Each change multiplies the current amount. The second bar's 100% is the first bar's result. |
| Not in this lesson | The compound interest formula (Year 10). Finding the number of periods. Powers of the multiplier are written out as repeated multiplication; card 11 names 1.1³ once. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 5, 11.

## Cards

Section "Twice in a row"
1. `[2P]` Hook: a $100 concert ticket goes up 10%, and later goes up 10% again. Part 1: the price after the first rise (`makeMoney`). Answer $110. Part 2: the price after the second rise. Answer $121. Plan for $120.
2. Why $121 and not $120? Choices: the second 10% is 10% of $110, not of $100 (right); there was a rounding error; the second rise was 11%.
3. $200 is increased by 50%, then by 50% again. Answer $450. Plan for $400.
4. `[B]` Each change is a percentage of the **new** amount. Multiply by the multiplier each time.

Section "Up, then down"
5. `[2P]` A $100 jacket goes up 20%, then is discounted 20%. Part 1: the price after the rise. Answer $120. Part 2: the price after the discount. Answer $96. Plan for $100.
6. Why is it not back at $100? Choices: 20% of $120 is more than 20% of $100 (right); the shop kept $4 as a fee; a discount is always bigger than a rise.
7. $80 goes down 50%, then up 50%. Answer $60. Plan for $80.
8. What single multiplier is the same as up 20% then down 20% (`makeDecimal`)? Answer 0.96. Plan for 1 and 0.4. The why: 1.2 × 0.8, in either order.
9. `[B]` A rise and then an equal fall does not return to the start: the two percentages are of different amounts.

Section "Over many periods"
10. A town of 10,000 people grows 10% a year. How many people after 2 years (`makeAnswer`)? Answer 12,100. Plan for 12,000.
11. `[2P]` The same town after 3 years. Part 1: the multiplier is 1.1 × 1.1 × 1.1 = 1.1^☐. Answer 3. Part 2: the population. Answer 13,310. Plan for 13,000.
12. The table shows 10,000, 11,000, 12,100, 13,310. How many people were added in year 3? Answer 1210. Plan for 1000: the same percentage of a bigger town is more people.
13. A $20,000 car loses 10% of its value each year. What is it worth after 2 years? Answer $16,200. Plan for $16,000.
14. A lake's fish population of 4000 falls 25% a year. How many after 2 years? Answer 2250. Plan for 2000.
15. Houses in a suburb rise 5% a year for 2 years from $600,000. The price then? Answer $661,500. Plan for $660,000.
16. Waste sent to landfill falls 20% each year from 500 tonnes. How many tonnes after 3 years? Answer 256. Plan for 200.
17. Claims. "A price rises 10% and then falls 10%. How does it compare with the start?" Ava: "The same. Up 10, down 10." (disagree) Ben: "Lower. The 10% fall is taken from a bigger amount." (agree) Cam: "1% lower, because 1.1 × 0.9 = 0.99." (agree)

## Finish
- Each change multiplies the current amount.
- Percentages of different amounts cannot be added.
- Up then down by the same percentage ends below the start.
- Growth by a fixed percentage adds more each period; decline removes less each period.

## Numbers
```python
from fractions import Fraction as F
assert 100 * F('1.1') == 110 and 110 * F('1.1') == 121
assert 200 * F('1.5') ** 2 == 450
assert 100 * F('1.2') == 120 and 120 * F('0.8') == 96
assert 80 * F('0.5') * F('1.5') == 60
assert F('1.2') * F('0.8') == F('0.96') == F('0.8') * F('1.2')
assert 10000 * F('1.1') ** 2 == 12100 and 10000 * F('1.1') ** 3 == 13310
assert [10000 * F('1.1') ** k for k in range(4)] == [10000, 11000, 12100, 13310] and 13310 - 12100 == 1210
assert 20000 * F('0.9') ** 2 == 16200
assert 4000 * F('0.75') ** 2 == 2250
assert 600000 * F('1.05') ** 2 == 661500
assert 500 * F('0.8') ** 3 == 256
assert F('1.1') * F('0.9') == F('0.99')
```
