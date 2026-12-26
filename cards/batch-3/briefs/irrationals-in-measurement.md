# Brief: irrationals-in-measurement

| | |
|---|---|
| Title | Irrational numbers in measurement |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N01, elaborations 2 and 3 (contexts that use irrational numbers, such as the side of a square of given area; the golden ratio in art and design; historical approximations to π in different societies). SA: "Rational and irrational numbers can be expressed and represented in different forms depending on context and purpose". |
| Unit | Real numbers, lesson 3 of 3 |
| Copy from | `irrational-numbers` |
| Also read | `makeSquare` in `square-numbers`; `makeDecimal` in `fractions-decimals-percentages` |
| New components | `makeDots`: a square dot grid (1 unit apart) with a square drawn on it, upright or tilted, and optional shading that cuts the surrounding upright square into the tilted square and four right triangles. Still pictures only, plus one card where the student taps the four corner dots. A still version for Why? panels. |
| Target misconception | The diagonal of a unit square is 1 unit ("one step") or 2 units ("one across and one up"). No source claimed. |
| Terms | `irrational number`, `rational number`, `square root`, `diagonal`, `area` |
| Model | Area first: find the area of a tilted square by cutting, then its side is the square root of that area. This reaches √2, √5 and √8 without Pythagoras' theorem. |
| Not in this lesson | Pythagoras' theorem by name or formula (AC9M8M06). Circle formulas (Year 8 Measurement). At most 2 cards on the golden ratio and 2 on the history of π, as below. No invented cultural content: the three historical values are the ones given, with their sources. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 7, 11. Lengths that are surds go in choices; decimals to a stated number of places are typed.

## Cards

Section "Tilted squares"
1. `[2P]` Hook: on a 1 cm dot grid, is the diagonal of a small square the same length as its side? A tilted square is drawn inside a 2 by 2 square by joining the midpoints of its sides: each side of the tilted square is a diagonal of a small square. Part 1: the tilted square is half of the 2 by 2 square. Its area in cm² (`makeAnswer`)? Answer 2. Part 2: so each side of the tilted square is (choices): √2 cm (right); 1 cm; 2 cm; 1.5 cm.
2. √2 = 1.414… The diagonal of a 1 m square paver is about (choices): 1.41 m (right); 1 m; 2 m; 1.14 m.
3. A tilted square is drawn on the dot grid inside a 3 by 3 square, with its corners at the dots (1, 0), (3, 1), (2, 3) and (0, 2) (no coordinates are shown to the student). The four corner triangles each have an area of 1. What is the area of the tilted square? Answer 5. Plan for 9 and 4.
4. So the side of that square is (choices): √5, about 2.24 (right); 2.5; 5; √3, about 1.73.
5. `[B]` A square with area A has a side of √A. When A is not a perfect square, the side length is **irrational**.

Section "Squares with a given area"
6. A square courtyard has an area of 20 m². Its side is between which two whole numbers of metres? Answer 4 and 5. Plan for 9 and 11 (halved) and 5 and 6.
7. `[2P]` A tilted square is drawn inside a 4 by 4 square by joining the midpoints of its sides. Part 1: its area. Answer 8. Part 2: its side is √8, which is between ☐ and ☐. Answer 2 and 3. The win line: √8 = 2.83 to 2 decimal places.
8. Choose every square whose side length is a rational number (multi): area 49 (yes); area 2.25 (yes); area 50 (no); area 12 (no). The why: 1.5² = 2.25.
9. A calculator gives √20 = 4.472135… To the nearest centimetre, how long is the side of a 20 m² square, in metres (`makeDecimal`, 2 decimal places)? Answer 4.47. Plan for 4.5 and 4.48.

Section "Paper and screens"
10. `[B]` An irrational length is exact. The decimal we measure and write is rounded.
11. `[2P]` A4 paper is 297 mm by 210 mm. Part 1: long side ÷ short side, to 2 decimal places (choices): 1.41 (right); 1.21; 1.61; 1.50. Part 2: fold it in half to get A5, 210 mm by 148.5 mm. Long ÷ short now (choices)? 1.41 (right); 0.71; 2.00; 1.21. The win line: every A size has the same shape, with sides in the ratio √2 to 1.
12. The diagonal of a square is √2 times its side. For a square tile with 10 cm sides, the diagonal to 1 decimal place is ? cm (`makeDecimal`, 1 place). Answer 14.1. Plan for 14.2, 10 and 20.

Section "The golden ratio"
13. A golden rectangle has long side ÷ short side of about 1.618. A photo frame is 13 cm by 8 cm. 13 ÷ 8 = ? (`makeDecimal`). Answer 1.625. The win line: close to golden, not exact.
14. The golden ratio is (1 + √5) ÷ 2 = 1.6180339… Choices: it is irrational, because it is built from √5 (right); it is rational, because it has a formula; it is rational, because 13/8 equals it.

Section "π through history"
15. Archimedes (Greece, about 250 BCE) showed that π is between 223/71 = 3.1408… and 22/7 = 3.1428… How many decimal places of π does that fix (`makeAnswer`)? Answer 2. Plan for 3 and 4. The win line: both values start 3.14.
16. Zu Chongzhi (China, about 480 CE) used 355/113 = 3.1415929… Compare π = 3.1415926… In which decimal place do they first differ? Answer 7. Plan for 6 and 8. The win line also mentions the Rhind papyrus (Egypt, about 1650 BCE), whose method gives 256/81 = 3.16…
17. Claims. "How long is the diagonal of a 1 cm square?" Ava: "1 cm, the same as the side." (disagree) Ben: "√2 cm. The square drawn on the diagonal has an area of 2 cm²." (agree) Cam: "2 cm: one across and one up." (disagree)

## Finish
- The side of a square is the square root of its area.
- Diagonals of squares are irrational lengths: side × √2.
- Measured lengths are rounded values of exact lengths.
- People have trapped π between fractions for more than two thousand years.

## Numbers
```python
import math
from fractions import Fraction as F
assert 2 * 2 / 2 == 2 and str(math.sqrt(2))[:5] == '1.414' and round(math.sqrt(2), 2) == 1.41
# shoelace area for the tilted square in the 3 by 3 box
pts = [(1, 0), (3, 1), (2, 3), (0, 2)]
area = abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]))) / 2
assert area == 5 == 3 * 3 - 4 * 1 and round(math.sqrt(5), 2) == 2.24
assert 4 < math.sqrt(20) < 5
assert 4 * 4 / 2 == 8 and 2 < math.sqrt(8) < 3 and round(math.sqrt(8), 2) == 2.83
assert math.sqrt(49) == 7 and 1.5 ** 2 == 2.25 and math.isqrt(50) ** 2 != 50 and math.isqrt(12) ** 2 != 12
assert str(math.sqrt(20))[:8] == '4.472135' and round(math.sqrt(20), 2) == 4.47
assert round(297 / 210, 2) == 1.41 == round(210 / 148.5, 2) and 297 / 2 == 148.5
assert round(10 * math.sqrt(2), 1) == 14.1
assert 13 / 8 == 1.625 and str((1 + math.sqrt(5)) / 2)[:9] == '1.6180339'
assert F(223, 71) < math.pi < F(22, 7) and str(223 / 71)[:6] == '3.1408' and str(22 / 7)[:6] == '3.1428'
assert str(355 / 113)[:9] == '3.1415929' and str(math.pi)[:9] == '3.1415926'
assert str(256 / 81)[:4] == '3.16'
```
