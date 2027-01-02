# Brief: multiplying-fractions

| | |
|---|---|
| Title | Multiplying fractions |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N06, elaborations 3 and 4 (multiplication of fractions with rectangular arrays; commutative and associative properties, for example 2/3 of 1/2 as 1/2 of 2/3). SA: "Multiplying a positive number by a number greater than 0 and less than 1 results in a smaller number". |
| Unit | Calculating with fractions and decimals, lesson 2 of 4 |
| Copy from | `adding-fractions` (`makeRect`) |
| Also read | `makeWall` in `equivalent-fractions` (a strip of 12 in groups) |
| New components | An overlap mode for `makeRect`: columns shaded for one fraction, rows for the other, and the cells in both counted. |
| Target misconception | "Multiplication makes bigger" (Fischbein et al. 1985). Card 9 asks for a prediction before any calculation, and the claims card returns to it. |
| Terms | `numerator`, `denominator`, `simplest form` |
| Model | Area: a fraction of a fraction is the overlap in a rectangle (Siegler et al. 2010, recommendation 3). |
| Not in this lesson | Decimals (lesson 4). Dividing (next lesson). Negative fractions (Year 8). |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 5, 11.

## Cards

Section "A fraction of a fraction"
1. `[2P]` Hook: half a tray of lasagne is left. You eat 1/3 of what is left. The rectangle shows the half shaded. Part 1: shade 1/3 of the shaded half (student taps rows; check). Part 2: what fraction of the whole tray did you eat (`makeFrac`)? Answer 1/6. Plan for 1/3 (of the half, not the tray) and 2/5.
2. 1/2 of 1/4. Answer 1/8. Plan for 1/2 and 2/4.
3. 2/3 of 1/2, in simplest form. Answer 1/3. Plan for 2/6 (equal hint). The win line notes it equals 1/2 of 2/3.
4. `[B]` "**Of**" means multiply: 1/3 of 1/2 = 1/3 × 1/2 = 1/6.

Section "Why the tops and bottoms multiply"
5. `[2P]` 2/3 × 4/5 on a rectangle with 5 columns and 3 rows. Part 1: how many small pieces in the whole? Answer 15. Part 2: how many are shaded both ways? Answer 8, so 8/15.
6. 3/4 × 2/5, in simplest form. Answer 3/10. Plan for 6/20 (equal hint) and 5/9.
7. 3/5 × 2/3, in simplest form. Answer 2/5. Plan for 6/15 (equal hint).
8. `[B]` Multiply the **numerators** (pieces in the overlap). Multiply the **denominators** (pieces in the whole).

Section "Bigger or smaller?"
9. Before working it out: 12 × 3/4 will be (choices) more than 12; less than 12 (right); exactly 12. Plan for "more": 3/4 of 12 is only part of 12.
10. 3/4 of 12, with a strip of 12 in four groups. Answer 9. Plan for 16 (divided by 3/4) and 3.
11. `[2P]` Part 1: work out 20 × 1/2, 20 × 1 and 20 × 1 1/2 (three boxes). Answer 10, 20, 30. Part 2: choices. Multiplying 20 by a number less than 1 gives: less than 20 (right); more than 20; exactly 20.
12. 2/3 × 15. Answer 10. Plan for 30/45 and 5.

Section "Quick ways"
13. 4/9 × 3/4, in simplest form. Answer 1/3. Plan for 12/36 (equal hint). The why shows swapping the numerators: 3/9 × 4/4.
14. 1 1/2 × 4/5, typed in mixed-numeral boxes (`makeMixed`, as in `adding-fractions`), so a wrong mixed numeral is typed as worked. Answer 1 1/5. Plan for 1 2/5 or 1 4/10 (only the half multiplied), 1 3/10 (only the whole multiplied), 2 3/10 (added) and 6/5 (regroup): write 1 1/2 as 3/2 first. Changed 23 Dec 2026 with Sam's approval: the first version (1 1/2 × 2/3 in a whole-number box, answer 1) marked a student right who got 1 2/6 and typed only the 1.
15. A recipe uses 3/4 cup of rice. You make 2/3 of the recipe. How much rice, in simplest form? Answer 1/2. Plan for 6/12 (equal hint) and 17/12 (added).
16. Claims. "Is 8 × 1/4 bigger or smaller than 8?" Ava: "Bigger. Multiplying always makes a number bigger." (disagree) Ben: "Smaller. It is a quarter of 8, which is 2." (agree) Cam: "Smaller. 1/4 is less than 1, so you get less than one lot of 8." (agree)

## Finish
- "Of" means multiply.
- Numerator times numerator, denominator times denominator: the overlap over the whole.
- Multiplying by a number less than 1 gives less than you started with.
- You can multiply in either order.

## Numbers
```python
from fractions import Fraction as F
assert F(1, 3) * F(1, 2) == F(1, 6)
assert F(1, 2) * F(1, 4) == F(1, 8)
assert F(2, 3) * F(1, 2) == F(1, 3) == F(1, 2) * F(2, 3)
assert 5 * 3 == 15 and 2 * 4 == 8 and F(2, 3) * F(4, 5) == F(8, 15)
assert F(3, 4) * F(2, 5) == F(3, 10)
assert F(3, 5) * F(2, 3) == F(2, 5)
assert 12 * F(3, 4) == 9 < 12
assert [20 * F(1, 2), 20 * 1, 20 * (1 + F(1, 2))] == [10, 20, 30]
assert F(2, 3) * 15 == 10
assert F(4, 9) * F(3, 4) == F(1, 3) == F(3, 9) * F(4, 4)
assert (1 + F(1, 2)) * F(4, 5) == F(6, 5) == 1 + F(1, 5) == F(12, 10)
assert 1 + F(1, 2) * F(4, 5) == 1 + F(2, 5) and 1 * F(4, 5) + F(1, 2) == 1 + F(3, 10) and 1 + F(1, 2) + F(4, 5) == 2 + F(3, 10)
assert F(3, 4) * F(2, 3) == F(1, 2)
assert 8 * F(1, 4) == 2
```
