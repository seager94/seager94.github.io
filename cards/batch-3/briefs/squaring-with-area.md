# Brief: squaring-with-area

| | |
|---|---|
| Title | Squaring two-digit numbers |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N01, elaborations 2 and 5 (the distributive property and area diagrams to square two-digit numbers, for example 43² = (40 + 3)² = 40² + 2 × 40 × 3 + 3² = 1600 + 240 + 9 = 1849; the perimeter of a square floor tiled with square tiles, for example 144 tiles gives a perimeter of 48 tile lengths). |
| Unit | Squares, primes and powers, lesson 2 of 5 |
| Copy from | `area-model-expansion` (`makeArea` with numbers only, `makeBlanks`) |
| Also read | `square-numbers` for `makeSquare`, `makeClaims` and `whyBox` in the batch 3 style |
| New components | None. `makeArea` is used as a square split into tens and ones on both sides: four parts, each with a typed area. No letters anywhere in this lesson. |
| Target misconception | Squaring each part and adding: 43² = 40² + 3² = 1609. The two rectangles are left out. No source claimed. |
| Terms | `area`, `perimeter` |
| Model | Area model. The same model returns in Year 8 (`area-model-expansion`) and Year 9 (`expanding-binomials`) with letters. |
| Not in this lesson | Letters or a general rule in symbols. (a − b)². Decimals. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 6, 12.

## Cards

Section "Split the square"
1. `[2P]` Hook: a square hall is 13 m by 13 m and needs new flooring. The square is split 10 + 3 each way. Part 1: type the area of each of the four parts. Answer 100, 30, 30, 9. Part 2: the total area. Answer 169. Plan for 109 (left out the rectangles).
2. 12², split 10 + 2. Answer 144. Plan for 104 and 24.
3. 15², split 10 + 5. Answer 225. Plan for 125 and 30.
4. `[B]` (10 + 3)² = 10² + 2 × 10 × 3 + 3². Two squares and **two equal rectangles**.

Section "Two-digit squares"
5. 21², split 20 + 1. Answer 441. Plan for 401 and 42.
6. `[2P]` 43², split 40 + 3. Part 1: 40² = ? and 2 × 40 × 3 = ? (two boxes). Answer 1600 and 240. Part 2: 43² = ? Answer 1849. Plan for 1609.
7. Leo says 43² = 40² + 3² = 1609. The model is shown with his two squares shaded. Which parts did he leave out? Choices: the two 40 by 3 rectangles (right); the 3 by 3 square; nothing, he is correct. This card surfaces the target misconception.
8. 35². Answer 1225. Plan for 925 and 70.
9. 52². Answer 2704. Plan for 2504 and 104.
10. `[B]` Squaring a sum gives more than squaring each part and adding.

Section "Does it look right?"
11. 38² is closest to (choices): 1400 (right); 900; 1600; 76. The why uses 30² = 900 and 40² = 1600, with 38 much nearer 40, then 1444.

Section "Tiled floors"
12. `[2P]` A square floor is covered by 144 square tiles. Part 1: how many tiles along one side? Answer 12. Plan for 72 and 36. Part 2: what is the perimeter, in tile lengths? Answer 48. Plan for 24 and 144.
13. A square floor uses 400 tiles. What is its perimeter in tile lengths? Answer 80. Plan for 100 and 20.
14. A square floor has a perimeter of 36 tile lengths. How many tiles cover it? Answer 81. Plan for 9 and 36.
15. A square courtyard is covered by 225 pavers. A drain runs along one side. How many pavers long is the drain? Answer 15. Plan for 56 and 112.
16. Claims. "What is 23²?" Ava: "409. 20² is 400 and 3² is 9." (disagree) Ben: "529. 400 + 60 + 60 + 9." (agree) Cam: "529. 23 × 20 = 460, and 23 × 3 = 69." (agree)

## Finish
- Split the number into tens and ones on both sides of the square.
- Four parts: two squares and two equal rectangles.
- Squaring each part and adding misses the rectangles.
- From the number of tiles, the square root gives the side; four sides give the perimeter.

## Numbers
```python
import math
def parts(t, u):
    return [t * t, t * u, t * u, u * u]
assert parts(10, 3) == [100, 30, 30, 9] and sum(parts(10, 3)) == 169 == 13 ** 2
assert sum(parts(10, 2)) == 144 == 12 ** 2
assert sum(parts(10, 5)) == 225 == 15 ** 2
assert sum(parts(20, 1)) == 441 == 21 ** 2
assert 40 ** 2 == 1600 and 2 * 40 * 3 == 240 and 43 ** 2 == 1849 and 40 ** 2 + 3 ** 2 == 1609
assert 35 ** 2 == 1225 == sum(parts(30, 5))
assert 52 ** 2 == 2704 == sum(parts(50, 2))
assert 38 ** 2 == 1444 and min([1400, 900, 1600, 76], key=lambda v: abs(v - 1444)) == 1400
assert math.isqrt(144) == 12 and 4 * 12 == 48
assert math.isqrt(400) == 20 and 4 * 20 == 80
assert 36 / 4 == 9 and 9 ** 2 == 81
assert math.isqrt(225) == 15 and 15 ** 2 == 225
assert 23 ** 2 == 529 == 400 + 60 + 60 + 9 == 460 + 69 and 400 + 9 == 409
```
