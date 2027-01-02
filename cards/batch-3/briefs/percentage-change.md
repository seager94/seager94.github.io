# Brief: percentage-change

| | |
|---|---|
| Title | Percentage increase and decrease |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N05, elaboration 2 (percentage increases and decreases, and explaining why it is an increase or a decrease: mark-ups, discounts, Goods and Services Tax, changes in populations or recycling rates). SA: "Mathematical modelling can be used to represent and solve practical problems, including in financial contexts, using rational numbers and percentages". |
| Unit | Percentage change and tax, lesson 1 of 3 |
| Copy from | `choosing-the-form` (percent bar with a piece added past 100% or taken off the end, `makeMoney`) |
| Also read | `percentage-of-an-amount` for `makeBar`; `makeDecimal` in `fractions-decimals-percentages`; `makeMatch` in `factorised-form`; `makePick` in `index-laws` |
| New components | A bar that runs past 100% (to 150%) with the original amount marked at 100%, and the multiplier written under the end of the new amount. |
| Target misconception | Treating a percentage as a number of dollars ("10% off means $10 off"); using the percentage itself as the multiplier for a discount (× 0.3 for 30% off); and taking GST as 10% of the price that already includes it (Parker and Leinhardt 1995). |
| Terms | `multiplier`, `GST`, `mark-up`, `discount` |
| Model | The percent bar: an increase makes more than 100% of the original; a decrease leaves less than 100%. The multiplier is that percentage as a decimal. |
| Not in this lesson | Repeated changes (next lesson). Compound interest (Year 10). Finding the original amount is limited to GST (card 15). |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 6, 13. This is the first lesson to use the single multiplier; Year 7 found the percentage and then added or subtracted it.

## Cards

Section "More than 100%"
1. `[2P]` Hook: a café adds 10% GST to a $40 bill. Part 1: the GST (`makeMoney`). Answer $4. Part 2: the total. Answer $44. Plan for $4 again and $50.
2. On the bar the total reaches past 100%. $44 is ?% of $40 (`makeAnswer`, suffix %). Answer 110. Plan for 10 and 44.
3. Write 110% as a decimal (`makeDecimal`). Answer 1.1. Plan for 110, 0.11 and 11. The win line: 40 × 1.1 = 44, in one step.
4. `[B]` An increase of 10% gives **110%** of the original. Multiplying by 1.1 does it in one step. That number is the **multiplier**.

Section "The multiplier"
5. Increase $80 by 25%. Answer $100. Plan for $20 (the increase alone) and $105.
6. `[2P]` A shop buys shoes for $60 and marks them up by 40%. Part 1: the multiplier (`makeDecimal`). Answer 1.4. Plan for 0.4 and 40. Part 2: the selling price. Answer $84. Plan for $24.
7. 20% off $150. The bar shows 80% left. Answer $120. Plan for $30 (the discount) and $130.
8. A jacket is 30% off. Which multiplier gives the sale price? Choices: 0.7 (right); 0.3; 1.3; 30. This card surfaces the target misconception: 0.3 gives the discount, not what is left.
9. Match each change to its multiplier (`makeMatch`): up 5% with 1.05; down 5% with 0.95; up 50% with 1.5; down 50% with 0.5.
10. `[B]` A decrease of 20% leaves **80%**: multiply by 0.8. A multiplier above 1 is an increase; below 1 is a decrease.

Section "Increase or decrease?"
11. Sort each multiplier (`makePick`: increase, decrease): 1.2 (increase); 1.03 (increase); 0.92 (decrease); 0.5 (decrease).
12. A town of 5000 people shrinks by 8%. How many people now (`makeAnswer`)? Answer 4600. Plan for 400 and 4992.
13. `[2P]` A household's recycling rises from 40 kg to 50 kg a month. Part 1: the increase as a percentage of the original. Answer 25. Plan for 10 (the kilograms) and 20 (out of 50). Part 2: the multiplier. Answer 1.25.
14. A $250 bike is now $200. What is the percentage decrease? Answer 20. Plan for 50 (the dollars) and 25 (out of 200).

Section "GST"
15. A price of $66 includes 10% GST. What was the price before GST? Answer $60. Plan for $59.40: the GST was 10% of the smaller, before-GST price, so divide by 1.1.
16. A plumber quotes $230 before GST. What is the price with 10% GST? Answer $253. Plan for $23 and $240.
17. Claims. "Reduce $90 by 10%." Ava: "$80. 10% off means take off 10." (disagree) Ben: "$81. 10% of 90 is 9." (agree) Cam: "$81. 90 × 0.9." (agree)

## Finish
- An increase of p% gives (100 + p)% of the original; a decrease leaves (100 − p)%.
- The multiplier is that percentage as a decimal.
- Above 1 is an increase; below 1 is a decrease.
- GST of 10%: multiply by 1.1 to add it; divide by 1.1 to take it off.

## Numbers
```python
from fractions import Fraction as F
assert F(10, 100) * 40 == 4 and 40 + 4 == 44 and F(44, 40) * 100 == 110 and 40 * F('1.1') == 44
assert 80 * F('1.25') == 100
assert 60 * F('1.4') == 84 and 60 * F('0.4') == 24
assert 150 * F('0.8') == 120
assert 1 - F('0.3') == F('0.7')
assert [1 + F('0.05'), 1 - F('0.05'), 1 + F('0.5'), 1 - F('0.5')] == [F('1.05'), F('0.95'), F('1.5'), F('0.5')]
assert 5000 * F('0.92') == 4600 and 5000 * F('0.08') == 400
assert F(50 - 40, 40) * 100 == 25 and F(50, 40) == F('1.25')
assert F(250 - 200, 250) * 100 == 20
assert 66 / F('1.1') == 60 and 66 * F('0.9') == F('59.4')
assert 230 * F('1.1') == 253
assert 90 * F('0.9') == 81
```
