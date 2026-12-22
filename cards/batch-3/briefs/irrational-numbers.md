# Brief: irrational-numbers

| | |
|---|---|
| Title | Irrational numbers |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N01, elaborations 1 and 4 (the real numbers include irrational numbers, which can be located approximately on the number line, for example 3.141 < π < 3.142; the ratio of circumference to diameter of any circle is the irrational value π). SA: "Rational and irrational numbers can be expressed and represented in different forms depending on context and purpose". |
| Unit | Real numbers, lesson 2 of 3 |
| Copy from | `terminating-and-recurring` |
| Also read | `makeRL` with its zoom strip in `fractions-on-the-number-line` and `rounding`; `makePick` in `index-laws`; `makeOrder` in `backtracking` |
| New components | A repeated zoom for `makeRL`: each tap of "zoom in" replaces the line with the tenth that holds the number (1 to 2, then 1.4 to 1.5, then 1.41 to 1.42), with the squares of the two ends shown under them. |
| Target misconception | That π equals 3.14 or 22/7, and that any decimal that "goes on forever" is irrational, so 0.3 recurring is irrational (Sirotic and Zazkis 2007). |
| Terms | `irrational number`, `rational number`, `square root`, `π`, `circumference`, `diameter` |
| Model | Trapping a number between closer and closer rational numbers on the number line. |
| Not in this lesson | Surd arithmetic or simplifying surds (Year 10). Pythagoras' theorem (Year 8 Measurement). A proof that √2 is irrational: state it. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 8, 14. Square roots and π go in choices or on the number line, never in typed boxes.

## Cards

Section "A number that will not settle"
1. `[2P]` Hook: a square has an area of exactly 2 m². How long is its side? Part 1: 1.4² = 1.96 and 1.5² = 2.25. The side is between ☐ and ☐ (`makeDecimal` twice). Answer 1.4 and 1.5. Part 2: zoom in. 1.41² = 1.9881 and 1.42² = 2.0164. Between ☐ and ☐. Answer 1.41 and 1.42.
2. Zoom again: 1.414² = 1.999396 and 1.415² = 2.002225. Choices: √2 is between 1.414 and 1.415 (right); √2 is exactly 1.414; √2 is exactly 1.415; √2 is between 1.415 and 1.416.
3. If you keep zooming, will the decimal for √2 ever stop or start repeating? Choices: no, it never stops and never repeats (right); yes, it stops eventually; yes, it starts to repeat.
4. `[B]` An **irrational number** cannot be written as a fraction of two whole numbers. Its decimal never ends and never repeats. √2 is irrational.

Section "Rational or irrational?"
5. Sort each (`makePick`: rational, irrational): √9 (rational); √2 (irrational); 0.3 recurring (rational); π (irrational); 22/7 (rational); −5 (rational); √10 (irrational); 1.25 (rational).
6. Zoe says 0.3 recurring is irrational "because it never ends". Choices: it is rational: it repeats, and it equals 1/3 (right); she is correct; it is irrational because it has no last digit. This card surfaces the target misconception.
7. Choose every square root that is a rational number (multi): √16 (yes); √25 (yes); √1 (yes); √17 (no); √20 (no).

Section "π"
8. `[2P]` Part 1: a wheel has a diameter of 10 cm and a circumference of about 31.4 cm. Circumference ÷ diameter is about ? (`makeDecimal`). Answer 3.14. Part 2: a plate has a diameter of 20 cm and a circumference of about 62.8 cm. Circumference ÷ diameter? Answer 3.14. The win line: every circle gives the same number, π.
9. π = 3.14159… On the zoomed line from 3.14 to 3.15, tap the gap that holds π. Answer: between 3.141 and 3.142.
10. 22/7 = 3.142857… and π = 3.141592… Is π equal to 22/7? Choices: no, 22/7 is slightly greater (right); yes; no, 22/7 is slightly less.
11. Which is closer to π: 3.14 or 22/7? Choices: 22/7 (right); 3.14; they are equally close. The why gives the two gaps: about 0.0013 and about 0.0016.
12. `[B]` **π** is the circumference of any circle divided by its diameter. It is irrational: 3.14 and 22/7 are close to π, not equal to it.

Section "On the number line"
13. 2.2² = 4.84 and 2.3² = 5.29. Tap the gap that holds √5 on a line from 2 to 3 in tenths. Answer: between 2.2 and 2.3.
14. `[2P]` √50. Part 1: between which two whole numbers? Answer 7 and 8. Part 2: closer to which? Choices: 7 (right); 8; exactly halfway. The why: 7² = 49 is 1 away from 50; 8² = 64 is 14 away.
15. Put in order from least to greatest (`makeOrder`): 3.5, π, 3, √10. Answer 3, π, √10, 3.5. The card gives √10 = 3.162…
16. Claims. "Is √7 rational or irrational?" Ava: "Rational. My calculator shows 2.645751311 and then stops." (disagree) Ben: "Irrational. 7 is not a perfect square, so its root never ends or repeats." (agree) Cam: "Irrational. It is between 2.6 and 2.7, but no fraction squares to exactly 7." (agree)

## Finish
- Irrational numbers cannot be written as fractions; their decimals never end or repeat.
- A recurring decimal is rational.
- The square root of a whole number that is not a perfect square is irrational.
- An irrational number still has an exact place on the number line; we trap it between rationals.

## Numbers
```python
import math
from fractions import Fraction as F
from decimal import Decimal as D
assert D('1.4') ** 2 == D('1.96') and D('1.5') ** 2 == D('2.25') and 1.4 < math.sqrt(2) < 1.5
assert D('1.41') ** 2 == D('1.9881') and D('1.42') ** 2 == D('2.0164') and 1.41 < math.sqrt(2) < 1.42
assert D('1.414') ** 2 == D('1.999396') and D('1.415') ** 2 == D('2.002225') and 1.414 < math.sqrt(2) < 1.415
assert math.isqrt(9) ** 2 == 9 and math.isqrt(10) ** 2 != 10 and math.isqrt(2) ** 2 != 2
assert [math.isqrt(n) ** 2 == n for n in (16, 25, 1, 17, 20)] == [True, True, True, False, False]
assert round(31.4 / 10, 2) == 3.14 == round(62.8 / 20, 2)
assert 3.141 < math.pi < 3.142
assert F(22, 7) > math.pi and str(22 / 7)[:8] == '3.142857' and str(math.pi)[:8] == '3.141592'
assert abs(22 / 7 - math.pi) < abs(math.pi - 3.14) and round(22 / 7 - math.pi, 4) == 0.0013 and round(math.pi - 3.14, 4) == 0.0016
assert D('2.2') ** 2 == D('4.84') and D('2.3') ** 2 == D('5.29') and 2.2 < math.sqrt(5) < 2.3
assert 7 < math.sqrt(50) < 7.5 and 50 - 49 == 1 and 64 - 50 == 14
assert 3 < math.pi < math.sqrt(10) < 3.5 and str(math.sqrt(10))[:5] == '3.162'
assert str(math.sqrt(7))[:11] == '2.645751311' and 2.6 < math.sqrt(7) < 2.7
```
