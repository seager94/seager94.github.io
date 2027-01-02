# Brief: square-numbers

| | |
|---|---|
| Title | Square numbers and square roots |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N01, elaborations 1, 3 and 4 (squares of the natural numbers from 1 to 20 as square patterns; the two consecutive natural numbers a square root lies between, for example √43 is between 6 and 7; patterns in the list of square numbers, such as last digits and the differences between consecutive squares). SA: "Rational numbers can be represented in many equivalent ways". |
| Unit | Squares, primes and powers, lesson 1 of 5 |
| Copy from | `equivalent-fractions` (helpers, `makeAnswer`, `makeBlanks`, `makeChoices`, `makeClaims`, `whyBox`) |
| Also read | `makeArray` in `properties-with-letters`; `makeRL` in `fractions-on-the-number-line`; `makeMatch` in `factorised-form` |
| New components | `makeSquare`: an n by n array of square tiles drawn in SVG, with the side length labelled on two edges and the count hidden until the card is answered. A "grow" state adds one row and one column in blue (the L-shaped border), for the differences pattern. A still version for Why? panels. Draw tiles as a grid, not individual DOM nodes, so 20 by 20 stays light. |
| Target misconception | Squaring as doubling (7² = 14) and square root as halving (√36 = 18). No source claimed. |
| Terms | `square number`, `square root` |
| Model | A square of tiles: the number of tiles is the square number and the side length is the square root. |
| Not in this lesson | Squaring two-digit numbers with an area model (next lesson). Decimal values of square roots and the word "irrational" (Year 8). Square roots of numbers that are not perfect squares are only placed between two whole numbers. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 7, 11. The square root sign is written √ in text; set numbers under it with the frame's maths style.

## Cards

Section "Square arrays"
1. `[2P]` Hook: a square patio has 5 rows of 5 pavers. Part 1: how many pavers? Answer 25. Plan for 10 (5 + 5 or 5 × 2) and 20. Part 2: one more row and one more column make a 6 by 6 square. How many pavers now? Answer 36. Plan for 27 and 30.
2. 7² = ? The array is shown without its count. Answer 49. Plan for 14: 7 × 2 is two rows of 7; 7² is 7 rows of 7.
3. Choose every square number (multi): 16 (yes); 64 (yes); 81 (yes); 20 (no); 48 (no).
4. `[B]` A **square number** is a number of tiles that makes a square. 7² = 7 × 7 = 49, read "7 squared".

Section "Square roots"
5. A square is made from 81 tiles. How many tiles along each side? Answer 9. Plan for 40 or 41 (halved) and 20 (quartered).
6. √144 = ? Answer 12. Plan for 72: half of 144 is 72, but 72 × 72 is far more than 144.
7. `[2P]` Part 1: 13² = ? Answer 169. Plan for 26. Part 2: 14² = 196. So √196 = ? Answer 14. Plan for 98.
8. 20² = ? Answer 400. Plan for 40 and 200.
9. Match each square to its value (`makeMatch`): 11² with 121; 15² with 225; 12² with 144; 18² with 324.
10. `[B]` The **square root** undoes squaring: √81 = 9 because 9² = 81.

Section "Between two whole numbers"
11. `[2P]` √43 on a number line from 5 to 8. Part 1: 43 is between which two square numbers (two boxes)? Answer 36 and 49. Part 2: so √43 is between which two whole numbers? Answer 6 and 7. Plan for 21 and 22 (halved).
12. √90 is between which two whole numbers? Answer 9 and 10. Plan for 44 and 46, and 8 and 9.
13. A square garden has an area of 30 m². Its side length is (choices): between 5 m and 6 m (right); exactly 15 m; between 6 m and 7 m; exactly 7.5 m.

Section "Patterns"
14. The squares 1, 4, 9, 16, 25 go up by 3, 5, 7, 9. The grow picture shows the blue border from 10² to 11². How many tiles are in that border? Answer 21. Plan for 11, 20 and 22.
15. Square numbers end only in 0, 1, 4, 5, 6 or 9. Which of these cannot be a square number? Choices: 447 (right); 529; 361; 784.
16. Claims. "What is 9²?" Ava: "18, because 9 × 2 = 18." (disagree) Ben: "81. It is 9 rows of 9." (agree) Cam: "81. 8² is 64, and the border adds 8 + 9 = 17." (agree)

## Finish
- A square number counts the tiles in a square: n² = n × n.
- The square root is the side length of that square.
- A root that is not a whole number lies between two whole numbers.
- Each square is the one before plus the next odd number.

## Numbers
```python
import math
assert 5 * 5 == 25 and 6 * 6 == 36
assert 7 ** 2 == 49
sq = {n * n for n in range(1, 40)}
assert {16, 64, 81} <= sq and not ({20, 48} & sq)
assert math.isqrt(81) == 9 and math.isqrt(144) == 12
assert 13 ** 2 == 169 and 14 ** 2 == 196
assert 20 ** 2 == 400
assert [11 ** 2, 15 ** 2, 12 ** 2, 18 ** 2] == [121, 225, 144, 324]
assert 36 < 43 < 49 and 6 < math.sqrt(43) < 7
assert 81 < 90 < 100 and 9 < math.sqrt(90) < 10
assert 5 < math.sqrt(30) < 6
assert [b - a for a, b in zip([1, 4, 9, 16], [4, 9, 16, 25])] == [3, 5, 7, 9] and 11 ** 2 - 10 ** 2 == 21
assert {n * n % 10 for n in range(10)} == {0, 1, 4, 5, 6, 9}
assert 23 ** 2 == 529 and 19 ** 2 == 361 and 28 ** 2 == 784 and 447 not in sq
assert 9 ** 2 == 81 == 64 + 8 + 9
```
