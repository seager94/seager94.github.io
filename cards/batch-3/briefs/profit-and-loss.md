# Brief: profit-and-loss

| | |
|---|---|
| Title | Profit and loss |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N09, elaboration 3 (financial problems with profit and loss, credits and debits, gains and losses; for example a fundraising sausage sizzle and whether it made a percentage profit or loss). SA: "Mathematical modelling can be used to represent and analyse financial and other real-world situations and support informed decision-making". |
| Unit | Percentages and money, lesson 4 of 4 |
| Copy from | `one-amount-as-a-percentage` |
| Also read | `makeHop` in `adding-integers` (a running balance on a number line); `makeMoney` in `percentage-of-an-amount`; `makePick` in `index-laws`; `makeTable` in `tables-to-rules` |
| New components | A statement table: rows of credit or debit with a running-balance column the student fills in. Build it from `makeTable`. Balances may be negative, so those boxes use `makeBlanks`. |
| Target misconception | Taking percentage profit as a percentage of the selling price instead of the cost, and reading the takings as the profit (ignoring costs). No source claimed. |
| Terms | `profit`, `loss`, `credit`, `debit`, `balance` |
| Model | Money in and money out on a running balance (integers from the Integers unit), then profit over cost on the percent bar. |
| Not in this lesson | The single multiplier, mark-up and GST (Year 8). Elaboration 4 (traditional grain belt). |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 5, 10. Percentage profit is always a percentage of the cost; say so in each prompt that asks for it.

## Cards

Section "Profit or loss?"
1. `[2P]` Hook: the SRC runs a sausage sizzle. Costs: sausages $90, bread $30, sauce and gas $30. Takings: $240. Part 1: the total cost (`makeMoney`). Answer $150. Part 2: the profit. Answer $90. Plan for $240 (takings are not profit) and $390.
2. The next week it rains: costs $150, takings $120. Choices: a loss of $30 (right); a profit of $30; a loss of $270; a profit of $120.
3. Takings − costs for that week: 120 − 150 = ? (`makeBlanks`). Answer −30. Plan for 30: more went out than came in, so the result is negative.
4. `[B]` **Profit** = money in − money out. When that is negative, it is a **loss**.

Section "Credits and debits"
5. `[2P]` A statement: opening balance $50; debit $30 (stock); credit $80 (sales); debit $120 (hire). Part 1: the balance after the first two lines. Answer 100. Part 2: the balance after the hire. Answer −20. Plan for 20.
6. The balance is −$20. A credit of $65 arrives. New balance? Answer 45. Plan for 85 and −85.
7. Sort each line into credit or debit (`makePick`): sales $80 (credit); gas refill $25 (debit); donation $40 (credit); ice $10 (debit).
8. For those four lines, credits − debits = ? Answer 85. Plan for 155 (added everything) and 120.
9. `[B]` A **credit** adds to the balance. A **debit** subtracts from it. A balance can go below zero.

Section "Percentage profit"
10. `[2P]` The first sausage sizzle cost $150 and made a $90 profit. Part 1: profit over cost, in simplest form (`makeFrac`). Answer 3/5. Plan for 90/240 or 3/8 (that is profit over takings). Part 2: the percentage profit. Answer 60. Plan for 90.
11. A stall costs $200 to run and takes $250. What is the percentage profit on the cost? Answer 25. Plan for 50 (the dollars) and 20 (out of takings).
12. A stall costs $80 and takes $60. What is the percentage loss on the cost? Answer 25. Plan for 20 and 33.
13. Zoe buys a bike for $50 and sells it for $100. She says the profit is 50%, "because $50 is half of $100". Choices: the profit is 100% of the cost (right); 50% is correct; the profit is 200%. This card surfaces the target misconception.
14. Stall A costs $40 and makes a $20 profit. Stall B costs $200 and makes a $50 profit. Which made the better percentage profit? Choices: stall A (right); stall B; the same. The why shows 50% and 25%.

Section "Plan ahead"
15. A sausage in bread costs $1.20 to make and sells for $3. What is the profit on 100 of them? Answer $180. Plan for $300 and $1.80.
16. The barbecue costs $90 to hire. Each sausage makes $1.80 profit. How many must be sold to cover the hire (`makeAnswer`)? Answer 50. Plan for 30 (divided by the $3 price) and 75.
17. Claims. "You buy a jumper for $40 and sell it for $50. What is the percentage profit?" Ava: "10%, because the profit is $10." (disagree) Ben: "25%. $10 out of the $40 cost is one quarter." (agree) Cam: "20%. $10 out of $50." (disagree)

## Finish
- Profit = money in − money out; a negative result is a loss.
- Credits add to a balance; debits subtract.
- Percentage profit or loss is a percentage of the cost.
- Percentages compare events of different sizes.

## Numbers
```python
from fractions import Fraction as F
assert 90 + 30 + 30 == 150 and 240 - 150 == 90
assert 120 - 150 == -30
assert 50 - 30 + 80 == 100 and 100 - 120 == -20
assert -20 + 65 == 45
assert (80 + 40) - (25 + 10) == 85
assert F(90, 150) == F(3, 5) and F(90, 150) * 100 == 60 and F(90, 240) == F(3, 8)
assert F(250 - 200, 200) * 100 == 25 and F(50, 250) * 100 == 20
assert F(80 - 60, 80) * 100 == 25
assert F(100 - 50, 50) * 100 == 100
assert F(20, 40) * 100 == 50 > F(50, 200) * 100 == 25
assert 100 * (F('3') - F('1.20')) == 180
assert F(90) / F('1.80') == 50
assert F(50 - 40, 40) * 100 == 25 and F(10, 50) * 100 == 20
```
