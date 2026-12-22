# Brief: choosing-the-form

| | |
|---|---|
| Title | Fraction, decimal or percentage? |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N06, elaborations 2 and 6 (choosing the representation that makes a calculation efficient, such as 12.5%, 1/8, 0.125; for example 12.5% of 96 as 1/8 of 96; contexts such as land use and energy accounts). SA: "Rational numbers can be represented in many equivalent ways". |
| Unit | Percentages and money, lesson 2 of 4 (after `percentage-of-an-amount`) |
| Copy from | `percentage-of-an-amount` (`makeBar`, `makeMoney`, `makeAnswer`) |
| Also read | `makeMatch` in `factorised-form`; `makeFrac` in `equivalent-fractions` |
| New components | None. `makeBar` is used with a bar that halves (50%, 25%, 12.5%) and, in section 3, with a piece added past 100% or taken off the end. |
| Target misconception | Giving the percentage amount as the final answer: the fee instead of the new bill, the discount instead of the sale price. Also treating the three forms as three different numbers (Moss and Case 1999). |
| Terms | `percentage`, `discount` |
| Model | Percent bar with benchmark fractions marked on it. |
| Not in this lesson | The single multiplier (× 1.10, × 0.75): that is Year 8 (`percentage-change`). Here an increase or decrease is always two steps: find the percentage, then add or subtract it. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 8, 11.

## Cards

Section "One number, three forms"
1. `[2P]` Hook: a store takes 25% off a $96 jacket. Part 1: 25% is the same as which fraction? Choices: 1/4 (right); 1/25; 2/5; 1/5. Part 2: so how much is taken off (`makeMoney`)? Answer $24. Plan for $25 and $2.40.
2. 50% of $37. Answer $18.50. Plan for 18 and 13.
3. 12.5% of 96, on a bar halved three times: 96, 48, 24, 12. Answer 12 (`makeAnswer`). Plan for 24 and 8. The win line names 12.5% = 1/8.
4. 20% of 45. Answer 9. Plan for 20 and 2.25. The why shows 20% as 1/5.
5. `[B]` Pick the **form** that makes the calculation short. 25% = 1/4 = 0.25: the same number each time.

Section "Which is quickest?"
6. Match each percentage to its fraction (`makeMatch`): 20% with 1/5; 25% with 1/4; 75% with 3/4; 12.5% with 1/8.
7. 75% of 80. Answer 60. Plan for 20 (one quarter) and 75.
8. `[2P]` 0.3 × 250. Part 1: 0.3 is the same as ?%. Answer 30. Plan for 3. Part 2: 30% of 250. Answer 75. Plan for 25 (only 10%).
9. 5% of 240: half of 10%. Answer 12. Plan for 24 and 48.
10. 11% of 300, using 1% first. Answer 33. Plan for 30 and 3.

Section "Add it on, take it off"
11. `[2P]` An energy bill is $180. A 10% late fee is added. Part 1: the fee (`makeMoney`). Answer $18. Part 2: the new bill. Answer $198. Plan for $18 again (that is the fee, not the bill) and $190.
12. A $60 pair of shoes is 25% off. What is the sale price? Answer $45. Plan for $15 (the discount) and $35.
13. Solar panels cut a $240 power bill by 12.5%. What is the new bill? Answer $210. Plan for $30 and $227.50.
14. `[B]` Find the percentage first. Then **add** it for an increase or **subtract** it for a discount.

Section "Compare"
15. Which is more: 30% of 50 or 50% of 30? Choices: they are equal (right); 30% of 50; 50% of 30. The why shows both are 15.
16. Claims. "A $80 jacket is 20% off. What is the sale price?" Ava: "$60. 20% off means $20 off." (disagree) Ben: "$64. One fifth of 80 is 16." (agree) Cam: "$64. 10% is $8, so 20% is $16, and 80 − 16 = 64." (agree)

## Finish
- 50%, 25%, 12.5%, 20% and 10% are 1/2, 1/4, 1/8, 1/5 and 1/10.
- Choose the form that makes the calculation short.
- An increase: find the percentage, then add it.
- A discount: find the percentage, then subtract it.

## Numbers
```python
from fractions import Fraction as F
pct = lambda p, x: F(p) * x / 100
assert pct(25, 96) == 24 == F(1, 4) * 96
assert pct(50, 37) == F('18.5')
assert pct('12.5', 96) == 12 == F(1, 8) * 96 and [96 / 2, 96 / 4, 96 / 8] == [48, 24, 12]
assert pct(20, 45) == 9
assert [F(20, 100), F(25, 100), F(75, 100), F('12.5') / 100] == [F(1, 5), F(1, 4), F(3, 4), F(1, 8)]
assert pct(75, 80) == 60
assert F('0.3') * 250 == 75 == pct(30, 250)
assert pct(5, 240) == 12
assert pct(11, 300) == 33
assert pct(10, 180) == 18 and 180 + 18 == 198
assert 60 - pct(25, 60) == 45
assert 240 - pct('12.5', 240) == 210
assert pct(30, 50) == pct(50, 30) == 15
assert 80 - pct(20, 80) == 64
```
