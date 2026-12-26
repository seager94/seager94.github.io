# Brief: rounding

| | |
|---|---|
| Title | Rounding and estimating |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N05, elaborations 1 to 3 (the two consecutive integers a rational number lies between; rounding to a number of decimal places to suit the context; checking that the accuracy suits the purpose). SA: "Rational numbers can be approximated to support judgements of magnitude and reasonableness". |
| Unit | Fractions, decimals and percentages, lesson 4 of 4 |
| Copy from | `fractions-on-the-number-line` (`makeRL` with its zoom strip) |
| Also read | `makeDecimal` in `fractions-decimals-percentages`; `makeMoney` in `percentage-of-an-amount` |
| New components | None. `makeDecimal` is used with a stated number of places, so the typed digits must match exactly (4.0, not 4). |
| Target misconception | Rounding in a chain (2.449 to 2.45 to 2.5); dropping a final zero that the accuracy needs (3.96 to 1 decimal place given as 4); rounding by rule when the context decides (3.2 tins of paint means 4 tins). No source claimed. |
| Terms | `rounding`, `decimal places`, `estimate`, `integer` |
| Model | Zoomed number line: the number sits between two marks of the coarser scale and is closer to one of them. |
| Not in this lesson | Significant figures. Rounding negative decimals (negatives appear only in "between which integers"). |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 7, 15.

## Cards

Section "Between which whole numbers?"
1. `[2P]` Hook: a 100 m sprint is timed at 9.58 seconds. Line 9 to 10 in tenths with the point. Part 1: 9.58 is between which two whole numbers (two boxes). Answer 9 and 10. Part 2: which is it closer to (choices 9, 10, the same distance). Answer 10.
2. 17/5 is between which two whole numbers (two boxes). Answer 3 and 4. Plan for: 17 and 18, 5 and 17, 2 and 3.
3. −2.3 is between which two integers (two boxes, in order on the line). Answer −3 and −2. Plan for −2 and −1: −2.3 is to the left of −2.
4. `[B]` **Rounding** swaps a number for the nearest mark on a coarser scale. To the nearest whole number, 9.58 rounds to 10.

Section "Decimal places"
5. Zoom of 3.4 to 3.5 in hundredths with a point at 3.47. Round 3.47 to 1 decimal place. Answer 3.5. Plan for: 3.4, 3.47, 4.
6. Zoom of 6.2 to 6.3 with a point at 6.25, exactly halfway. Round 6.25 to 1 decimal place. Answer 6.3. Plan for 6.2: it is exactly halfway, and the convention is to round up.
7. `[2P]` Part 1: round 2.449 to 2 decimal places. Answer 2.45. Part 2: round 2.449 to 1 decimal place. Answer 2.4. Plan for 2.5: go back to 2.449, not 2.45; 2.449 is less than halfway between 2.4 and 2.5.
8. Round 3.96 to 1 decimal place. Answer 4.0 (the prompt asks for 1 decimal place and the marker checks it). Plan for: 4 (right size, but show the tenths digit), 3.9, 3.10.
9. Round 0.0683 to 2 decimal places. Answer 0.07. Plan for: 0.06, 0.068, 0.1.
10. `[B]` **Decimal places** are the digits after the decimal point. Look at the next digit: 5 or more rounds up, 4 or less stays.

Section "What suits the context?"
11. A calculator shows 12.3456 for a price in dollars. Round it to the nearest cent (`makeMoney`). Answer $12.35. Plan for: 12.34, 12.3, 12.
12. A wall needs 3.2 tins of paint. Paint is sold in whole tins. How many tins to buy (`makeAnswer`)? Answer 4. Plan for 3: three tins leave part of the wall unpainted.
13. Pens cost $3 each and you have $20. 20 ÷ 3 = 6.67 (2 decimal places). How many pens can you buy? Answer 6. Plan for 7: seven pens cost $21.
14. Quotes for a renovation add to $18,462. For a rough budget, round to the nearest $100 (`makeAnswer` with a $ prefix). Answer 18,500. Plan for: 18,400, 18,460, 18,000.

Section "Estimate to check"
15. `[2P]` A calculator gives 4.8 × 21.3 = 1022.4. Part 1: round each number to the nearest ten or whole number that is easy, 5 × 20, and work it out. Answer 100. Part 2: choices. The calculator answer is: about right; about 10 times too big (right); about 10 times too small. The win line gives 102.24.
16. Claims. "Round 7.449 to 1 decimal place." Ava: "7.4. The next digit is 4, so it stays." (agree) Ben: "7.5. 7.449 rounds to 7.45, and 7.45 rounds to 7.5." (disagree) Cam: "7.4. On the number line 7.449 is closer to 7.4 than to 7.5." (agree)

## Finish
- Rounding picks the nearest mark on a coarser scale.
- Look only at the next digit; never round twice.
- Keep a final zero if the accuracy asks for it.
- The context can decide: round up for tins, down for whole items you can afford.

## Numbers
```python
from decimal import Decimal as D, ROUND_HALF_UP
from fractions import Fraction as F
import math
r = lambda x, places: D(x).quantize(D(1).scaleb(-places), rounding=ROUND_HALF_UP)
assert 9 < 9.58 < 10 and 10 - 9.58 < 9.58 - 9
assert 3 < F(17, 5) < 4
assert -3 < -2.3 < -2
assert str(r('3.47', 1)) == '3.5'
assert str(r('6.25', 1)) == '6.3'
assert str(r('2.449', 2)) == '2.45' and str(r('2.449', 1)) == '2.4'
assert str(r('3.96', 1)) == '4.0'
assert str(r('0.0683', 2)) == '0.07'
assert str(r('12.3456', 2)) == '12.35'
assert math.ceil(3.2) == 4
assert 20 // 3 == 6 and str(r(str(20 / 3), 2)) == '6.67' and 7 * 3 == 21
assert round(18462, -2) == 18500
assert D('4.8') * D('21.3') == D('102.24') and 5 * 20 == 100
assert str(r('7.449', 1)) == '7.4'
```
