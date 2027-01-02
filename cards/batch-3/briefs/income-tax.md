# Brief: income-tax

| | |
|---|---|
| Title | Income tax |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N05, elaboration 3 (personal income tax: interpreting tax tables to find the tax at various levels of income, including the overall percentage of income allocated to tax). SA: "Mathematical modelling can be used to represent and solve practical problems, including in financial contexts, using rational numbers and percentages". |
| Unit | Percentage change and tax, lesson 3 of 3 |
| Copy from | `percentage-change` (`makeBar`, `makeMoney`) |
| Also read | `makeTable` in `tables-to-rules`; `percentage-of-an-amount` for `dollars` and `commas` |
| New components | `makeBrackets`: an income bar cut at the tax thresholds. Each piece shows how many dollars of the income fall in that bracket and the rate on those dollars; the tax on each piece can be shown or left as a `?`. A still version for Why? panels. The tax table itself is a small DOM table shown on every card that needs it. |
| Target misconception | Moving into a higher bracket means all of the income is taxed at the higher rate, so a pay rise can leave a person worse off. A common public misunderstanding; no source claimed. |
| Terms | `tax bracket`, `income tax` |
| Model | The bracket bar: each rate applies only to the dollars inside its bracket. |
| Not in this lesson | The Medicare levy, offsets, deductions, HELP repayments, tax withheld from pay. Taxable income is given. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 5, 11.

**The tax table (fixed for this lesson).** Australian resident rates for 2026–27, from the Australian Taxation Office, "Tax rates – Australian resident" (ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents), read 22 December 2026. They do not include the Medicare levy.

| Taxable income | Tax on this income |
|---|---|
| 0 – $18,200 | Nil |
| $18,201 – $45,000 | 15c for each $1 over $18,200 |
| $45,001 – $135,000 | $4,020 plus 30c for each $1 over $45,000 |
| $135,001 – $190,000 | $31,020 plus 37c for each $1 over $135,000 |
| $190,001 and over | $51,370 plus 45c for each $1 over $190,000 |

Put the thresholds, rates and base amounts in one constant at the top of `lesson.js`, with a comment giving the source and the year, and show "ATO resident rates 2026–27" as a caption under the table. The 15% rate is legislated to drop to 14% from 1 July 2027, so this lesson needs its numbers updated then. No link is opened from the page.

## Cards

Section "The tax-free part"
1. `[2P]` Hook: your first job will come with a tax table. Ava earns $18,000 a year from a weekend job. Part 1: how much income tax does she pay (`makeMoney`)? Answer $0. Plan for $2,700. Part 2: Ben earns $28,200. How many of his dollars are over $18,200? Answer 10,000.
2. Ben pays 15c for each of those $10,000. His tax? Answer $1,500. Plan for $4,230 (15% of all of it).
3. What is the tax on an income of $45,000? Answer $4,020. The win line: that is the $4,020 in the next row of the table.
4. `[B]` **Tax brackets**: each rate applies only to the dollars inside that bracket.

Section "Two brackets"
5. `[2P]` An income of $60,000 on the bracket bar: $18,200 tax-free, $26,800 at 15%, the rest at 30%. Part 1: how many dollars are in the 30% bracket? Answer 15,000. Part 2: the total tax. Answer $8,520. Plan for $18,000 (30% of everything) and $4,500.
6. What is the tax on $90,000? Answer $17,520. Plan for $27,000.
7. Cam's pay rises from $45,000 to $46,000. How much extra tax does Cam pay? Answer $300. Plan for $9,780 (30% of $46,000 less the old tax) and $150. This card surfaces the target misconception.
8. So how much more does Cam take home in the year? Answer $700. Plan for a negative amount.
9. `[B]` A pay rise never leaves you with less. Only the **extra** dollars are taxed at the higher rate.

Section "Higher incomes"
10. What is the tax on $135,000? Answer $31,020. The win line: the next base amount in the table.
11. `[2P]` An income of $150,000. Part 1: how many dollars are over $135,000? Answer 15,000. Part 2: the tax. Answer $36,570. Plan for $55,500 (37% of everything).
12. What is the tax on $200,000? Answer $55,870. Plan for $90,000.

Section "Overall percentage"
13. The tax on $79,000 is $14,220. What percentage of the income is that (`makeAnswer`, suffix %)? Answer 18. Plan for 30.
14. Dee earns $79,000 and says "I'm in the 30% bracket, so I pay 30% tax." Choices: she pays 18% overall, because the first $18,200 is tax-free and the next $26,800 is taxed at 15% (right); she is correct; she pays 15% overall.
15. Who pays the greater overall percentage of income in tax: someone on $45,000 or someone on $79,000? Choices: $79,000 (right); $45,000; the same. The why: about 9% and 18%.
16. On $60,000 the tax is $8,520. What is left after tax for the year? Answer $51,480. Plan for $42,000.
17. Claims. "Jo's income rises from $135,000 to $136,000." Ava: "Now all of it is taxed at 37%, so Jo ends up with less." (disagree) Ben: "Only the extra $1,000 is taxed at 37%. That is $370 more tax." (agree) Cam: "Jo keeps $630 of the rise." (agree)

## Finish
- The first $18,200 is tax-free.
- Each rate applies only to the dollars in its bracket.
- The overall percentage is tax ÷ income, and it is below the top rate you reach.
- A pay rise always leaves you with more.

## Numbers
```python
from fractions import Fraction as F
BRACKETS = [(18200, F(0)), (45000, F(15, 100)), (135000, F(30, 100)), (190000, F(37, 100)), (None, F(45, 100))]
def tax(income):
    total, lower = F(0), 0
    for upper, rate in BRACKETS:
        top = income if upper is None else min(income, upper)
        if top > lower:
            total += (top - lower) * rate
        if upper is None or income <= upper:
            break
        lower = upper
    return total
assert tax(18000) == 0 and 28200 - 18200 == 10000 and tax(28200) == 1500
assert tax(45000) == 4020 and tax(135000) == 31020 and tax(190000) == 51370     # the table's base amounts
assert 45000 - 18200 == 26800 and 60000 - 45000 == 15000 and tax(60000) == 8520
assert tax(90000) == 17520
assert tax(46000) - tax(45000) == 300 and 1000 - 300 == 700
assert 150000 - 135000 == 15000 and tax(150000) == 36570
assert tax(200000) == 55870
assert tax(79000) == 14220 and F(14220, 79000) * 100 == 18
assert round(float(F(4020, 45000) * 100), 1) == 8.9
assert 60000 - tax(60000) == 51480
assert tax(136000) - tax(135000) == 370 and 1000 - 370 == 630
assert F(15, 100) * 28200 == 4230 and F(30, 100) * 60000 == 18000 and F(30, 100) * 90000 == 27000
```
