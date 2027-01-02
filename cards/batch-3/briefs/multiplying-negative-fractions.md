# Brief: multiplying-negative-fractions

| | |
|---|---|
| Title | Multiplying and dividing negative fractions and decimals |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N04, elaboration 2, the multiplicative part (efficient strategies, including regrouping, for problems with positive and negative integers, fractions and decimals) and the four operations together. SA: "Rational and irrational numbers can be expressed and represented in different forms depending on context and purpose". |
| Unit | Calculating with negatives, lesson 3 of 4 |
| Copy from | `adding-negative-fractions` (signed `makeFrac` and `makeDecimal`) |
| Also read | `multiplying-integers` (sign cards, `makePick`); `multiplying-fractions` and `dividing-fractions` for the fraction methods |
| New components | None. |
| Target misconception | Choosing the sign of a product from the bigger number, as in addition ("6 is bigger than 1/2, so (−1/2) × 6 is positive"). Also working strictly left to right: −3 + 2 × (−5) = 5. No source claimed. |
| Terms | `sign`, `reciprocal`, `simplest form`, `order of operations` |
| Model | Sign first, then size. The fraction and decimal methods are the Year 7 ones; only the sign is new. |
| Not in this lesson | Powers of fractions. Brackets inside brackets. Letters. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 7, 12.

## Cards

Section "Sign first"
1. `[2P]` Hook: a freezer cools by 0.5 °C every minute. Part 1: the change after 8 minutes: 8 × (−0.5). Answer −4. Plan for 4 and −0.4. Part 2: the freezer started at 3 °C: 3 + 8 × (−0.5). Answer −1. Plan for −5.5 (worked left to right) and 7.
2. (−1/2) × 6. Answer −3. Plan for 3: the sign of a product does not come from the bigger number.
3. (−2/3) × (−3/4), in simplest form. Answer 1/2. Plan for −1/2 and 6/12 (equal hint).
4. Sort each by the sign of its answer (`makePick`: positive, negative): (−0.2) × 0.5 (negative); (−1/3) × (−9) (positive); 0.4 ÷ (−2) (negative); (−6) ÷ (−1/2) (positive).
5. `[B]` Find the **sign** first: same signs positive, different signs negative. Then multiply or divide the sizes.

Section "Fractions and decimals"
6. (−3/5) × 2/3, in simplest form. Answer −2/5. Plan for 2/5 and −6/15 (equal hint).
7. `[2P]` (−0.3) × (−0.4). Part 1: the sign. Choices: positive (right); negative. Part 2: the answer. Answer 0.12. Plan for 1.2 and −0.12.
8. −4.5 ÷ 0.5. Answer −9. Plan for 9 and −2.25.
9. (−3/4) ÷ (−3/8). Answer 2. Plan for −2 and 9/32.
10. `[B]` Dividing by a fraction is still multiplying by its reciprocal. The sign rule does not change.

Section "Order of operations"
11. −3 + 2 × (−5). Answer −13. Plan for 5: multiply before adding.
12. `[2P]` (−2)² − 10 ÷ (−5). Part 1: (−2)² = ☐ and 10 ÷ (−5) = ☐. Answer 4 and −2. Plan for −4. Part 2: 4 − (−2). Answer 6. Plan for 2.
13. −8 ÷ 4 − 3 × (−2). Answer 4. Plan for −8 and 10.
14. (6 − 10) × (−3). Answer 12. Plan for −12 and 36.

Section "Quick ways"
15. (−25) × 7 × (−4): multiply −25 and −4 first. Answer 700. Plan for −700.
16. (−0.5) × 18 × (−2): multiply −0.5 and −2 first. Answer 18. Plan for −18 and 9.
17. Claims. "What is (−1/2) × (−8)?" Ava: "−4. There are negatives, so the answer is negative." (disagree) Ben: "4. Half of 8 is 4, and same signs give a positive." (agree) Cam: "4. (−1/2) × 8 is −4, and changing 8 to −8 flips the sign." (agree)

## Finish
- Sign first, then size.
- The sign of a product never depends on which number is bigger.
- Multiply and divide before adding and subtracting; brackets and powers come first.
- Regroup to multiply the pair that makes a round number.

## Numbers
```python
from fractions import Fraction as F
assert 8 * F('-0.5') == -4 and 3 + 8 * F('-0.5') == -1
assert F(-1, 2) * 6 == -3
assert F(-2, 3) * F(-3, 4) == F(1, 2)
assert [F('-0.2') * F('0.5') < 0, F(-1, 3) * (-9) > 0, F('0.4') / (-2) < 0, (-6) / F(-1, 2) > 0] == [True] * 4
assert F(-3, 5) * F(2, 3) == F(-2, 5)
assert F('-0.3') * F('-0.4') == F('0.12')
assert F('-4.5') / F('0.5') == -9
assert F(-3, 4) / F(-3, 8) == 2
assert -3 + 2 * (-5) == -13 and (-3 + 2) * (-5) == 5
assert (-2) ** 2 == 4 and 10 / (-5) == -2 and (-2) ** 2 - 10 / (-5) == 6
assert -8 / 4 - 3 * (-2) == 4
assert (6 - 10) * (-3) == 12
assert (-25) * 7 * (-4) == 700
assert F('-0.5') * 18 * (-2) == 18
assert F(-1, 2) * (-8) == 4
```
