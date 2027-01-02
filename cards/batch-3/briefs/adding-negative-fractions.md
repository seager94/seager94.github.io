# Brief: adding-negative-fractions

| | |
|---|---|
| Title | Adding and subtracting negative fractions and decimals |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N04, elaboration 2, the additive part (efficient strategies, including regrouping with the commutative and associative properties, for problems with positive and negative integers, fractions and decimals). SA: "Rational and irrational numbers can be expressed and represented in different forms depending on context and purpose". |
| Unit | Calculating with negatives, lesson 2 of 4 |
| Copy from | `adding-integers` (`makeHop`) |
| Also read | `makeRL` in `fractions-on-the-number-line`; `makeFrac` and `gradeFrac` in `equivalent-fractions`; `makeDecimal` in `fractions-decimals-percentages`; `adding-fractions` for common denominators |
| New components | Signed inputs. `makeFrac` gains an option that lets the numerator be negative (the sign is typed in the numerator box; the denominator stays positive). `makeDecimal` gains an option for a negative value. `makeHop` works on a line marked in halves, quarters or tenths. |
| Target misconception | Doing the fraction or decimal arithmetic on the sizes and attaching a sign afterwards: −1/2 + 3/4 = −5/4; −0.5 − 0.3 = −0.2. The sign of a number and the operation are not kept apart (Vlassis 2004). |
| Terms | `simplest form`, `common denominator`, `opposite`, `balance` |
| Model | The Year 7 integer number line with finer steps: nothing about the direction rules changes. |
| Not in this lesson | Multiplying and dividing (next lesson). Mixed numerals with unlike signs beyond card 9. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 6, 12. Fraction answers accept any equivalent fraction unless the card says simplest form.

## Cards

Section "Same line, smaller steps"
1. `[2P]` Hook: at 6 am it is −1.5 °C. By 9 am it has risen 2.5 °C. Line −3 to 3 in halves. Part 1: tap the 9 am temperature. Answer 1. Plan for −4 and 4. Part 2: by midnight it has dropped 3.5 °C from there. The temperature (`makeDecimal`)? Answer −2.5. Plan for 2.5 and 4.5.
2. −1/2 + 3/4 on a line in quarters. Answer 1/4. Plan for −5/4 (added the sizes, kept the sign) and −1/4.
3. −0.6 + (−0.3). Answer −0.9. Plan for 0.9 and −0.3.
4. `[B]` The integer rules still hold. Adding a negative is a jump left, whatever the size of the jump.

Section "Fractions"
5. −2/3 + 1/6, in simplest form. Answer −1/2. Plan for −3/6 (equal hint), −5/6 and 1/2.
6. `[2P]` 1/4 − 5/8. Part 1: as eighths it is 2/8 − 5/8. The answer will be (choices): negative (right); positive; zero. Part 2: the answer. Answer −3/8. Plan for 3/8 and −4/4.
7. −3/4 − 1/2. Answer −5/4. Plan for −1/4 and 5/4. The win line also writes it as −1 1/4.
8. −1/2 − (−3/4). Answer 1/4. Plan for −5/4 and −1/4.
9. −1 1/2 + 2 1/4. Answer 3/4. Plan for −3 3/4 and 3 3/4.
10. `[B]` Subtracting a negative is adding its **opposite**. That is true for fractions and decimals too.

Section "Decimals and money"
11. 2.4 − 5. Answer −2.6. Plan for 2.6 and −3.4.
12. `[2P]` A bank balance is −$12.50. $30 is deposited, then a payment of $21.75 comes out. Part 1: the balance after the deposit. Answer 17.50. Part 2: the balance after the payment. Answer −4.25. Plan for 4.25 and −39.25.
13. −3.25 + 1.5. Answer −1.75. Plan for −4.75 and 1.75.
14. −0.8 − (−1.3). Answer 0.5. Plan for −2.1 and −0.5.

Section "Quick ways"
15. −2.7 + 4.5 + (−1.3): add the two negatives first. Answer 0.5. Plan for 8.5 and −0.5.
16. 3/5 + (−1/4) + 2/5: add the fifths first. Answer 3/4. Plan for 4/14 and 5/4.
17. Claims. "What is −1/4 + 1/2?" Ava: "−3/4. 1/4 + 1/2 = 3/4, then keep the negative." (disagree) Ben: "1/4. Start at −1/4 and jump two quarters to the right." (agree) Cam: "1/4. It is the same as 1/2 − 1/4." (agree)

## Finish
- The number line rules for integers work for every rational number.
- Find a common denominator first, then follow the signs.
- Subtracting a negative is adding its opposite.
- Regroup to add the numbers that go together.

## Numbers
```python
from fractions import Fraction as F
assert F('-1.5') + F('2.5') == 1 and 1 - F('3.5') == F('-2.5')
assert F(-1, 2) + F(3, 4) == F(1, 4)
assert F('-0.6') + F('-0.3') == F('-0.9')
assert F(-2, 3) + F(1, 6) == F(-1, 2)
assert F(1, 4) - F(5, 8) == F(-3, 8)
assert F(-3, 4) - F(1, 2) == F(-5, 4) == -(1 + F(1, 4))
assert F(-1, 2) - F(-3, 4) == F(1, 4)
assert -(1 + F(1, 2)) + 2 + F(1, 4) == F(3, 4)
assert F('2.4') - 5 == F('-2.6')
assert F('-12.50') + 30 == F('17.50') and F('17.50') - F('21.75') == F('-4.25')
assert F('-3.25') + F('1.5') == F('-1.75')
assert F('-0.8') - F('-1.3') == F('0.5')
assert F('-2.7') + F('4.5') + F('-1.3') == F('0.5')
assert F(3, 5) + F(-1, 4) + F(2, 5) == F(3, 4)
assert F(-1, 4) + F(1, 2) == F(1, 4)
```
