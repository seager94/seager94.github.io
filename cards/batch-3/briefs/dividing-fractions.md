# Brief: dividing-fractions

| | |
|---|---|
| Title | Dividing fractions |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N06, elaborations 3 and 4 (division of fractions with fraction walls and arrays; efficient strategies). SA: "Dividing a positive number by a number greater than 0 and less than 1 results in a larger number" and "The inverse relationships between addition and subtraction and multiplication and division can be used to add, subtract, multiply or divide rational numbers". |
| Unit | Calculating with fractions and decimals, lesson 3 of 4 |
| Copy from | `multiplying-fractions` |
| Also read | `makeWall` in `equivalent-fractions`; `makeRL` in `fractions-on-the-number-line` (jumps of a fraction along a line) |
| New components | A "how many fit" view of `makeRL`: equal jumps of a given fraction drawn from 0, counted as the student taps. |
| Target misconception | "Division makes smaller" (Fischbein et al. 1985), and using invert-and-multiply with no sense of the size of the answer (Tirosh 2000). Card 1 asks for a prediction before any calculation. |
| Terms | `reciprocal`, `mixed numeral` |
| Model | Division as "how many of these fit", on a number line and strips. Then the inverse: a ÷ b = ? means ? × b = a. The reciprocal rule comes last, from the model. |
| Not in this lesson | Decimals (next lesson). Negative fractions (Year 8). |

Scored cards: 14. Bridges: 3. Two-part: cards 1, 7, 11.

## Cards

Section "How many fit?"
1. `[2P]` Hook: a 3 m ribbon is cut into pieces 1/2 m long. Part 1 (prediction, locked before the line appears): the number of pieces will be (choices) more than 3 (right); fewer than 3; exactly 3. Part 2: the line 0 to 3 in halves; count the pieces (`makeAnswer`). Answer 6.
2. 2 ÷ 1/4, with two whole strips cut in quarters. Answer 8. Plan for 1/2 (that is 2 × 1/4) and 1/8.
3. 4 ÷ 2/3 on a line 0 to 4 in thirds, jumps of 2/3. Answer 6. Plan for 8/3 (multiplied) and 12 (counted thirds, not jumps).
4. `[B]` **Dividing** asks "how many of these fit?" Pieces smaller than 1 fit more than once in each whole, so the answer is bigger than the number you started with.

Section "A fraction divided by a fraction"
5. 3/4 ÷ 1/8, strips. Answer 6. Plan for 3/32 and 4.
6. 1/2 ÷ 1/6. Answer 3. Plan for 1/12 and 1/3.
7. `[2P]` 5/6 ÷ 1/3, strips in sixths. Part 1: how many whole thirds fit in 5/6? Answer 2 (with one sixth left over). Part 2: the leftover sixth is what fraction of one third? Answer 1/2, so the result is 2 1/2.
8. `[B]` Write both in the same-size parts, then divide the counts: 5 sixths ÷ 2 sixths = 5/2.

Section "The link with multiplying"
9. 6 × 1/2 = 3, so 3 ÷ 1/2 = ? Answer 6. Plan for 1 1/2.
10. 3 ÷ 1/2 has the same answer as 3 × ? Answer 2. Plan for 1/2.
11. `[2P]` 4 ÷ 2/3 again, without the line. Part 1: how many thirds in 4? Answer 12. Part 2: jumps of 2 thirds: 12 ÷ 2. Answer 6. The win line writes it as 4 × 3/2.
12. 2/5 ÷ 3/4 (`makeFrac`). Answer 8/15. Plan for 6/20 or 3/10 (multiplied without flipping) and 15/8 (flipped the wrong fraction).
13. `[B]` Dividing by a fraction is the same as multiplying by its **reciprocal** (the fraction turned upside down): ÷ 2/3 is × 3/2.

Section "Does the answer make sense?"
14. Sort each into "less than 8" or "more than 8" (`makePick`): 8 ÷ 2 (less); 8 ÷ 1/2 (more); 8 × 1/2 (less); 8 ÷ 4/5 (more).
15. Which multiplication checks that 6 ÷ 3/4 = 8? Choices: 8 × 3/4 = 6 (right); 6 × 3/4 = 8; 8 × 4/3 = 6; 6 × 8 = 48.
16. A jug holds 2 1/2 litres. A glass holds 1/4 litre. How many glasses can be filled? Answer 10. Plan for 5/8 and 2.
17. Claims. "What is 10 ÷ 1/2?" Ava: "5. Dividing by a half is halving." (disagree) Ben: "20. Twenty halves fit in 10." (agree) Cam: "20, because 20 × 1/2 = 10." (agree)

## Finish
- Dividing asks how many fit.
- Dividing by a number less than 1 gives more than you started with.
- Division undoes multiplication, so check with a multiplication.
- Dividing by a fraction is multiplying by its reciprocal.

## Numbers
```python
from fractions import Fraction as F
assert 3 / F(1, 2) == 6 > 3
assert 2 / F(1, 4) == 8
assert 4 / F(2, 3) == 6
assert F(3, 4) / F(1, 8) == 6
assert F(1, 2) / F(1, 6) == 3
assert F(5, 6) / F(1, 3) == F(5, 2) == 2 + F(1, 2) and F(5, 6) - 2 * F(1, 3) == F(1, 6) and F(1, 6) / F(1, 3) == F(1, 2)
assert 6 * F(1, 2) == 3 and 3 / F(1, 2) == 6 == 3 * 2
assert 4 * 3 == 12 and 12 / 2 == 6 == 4 * F(3, 2)
assert F(2, 5) / F(3, 4) == F(8, 15)
assert 8 / 2 == 4 and 8 / F(1, 2) == 16 and 8 * F(1, 2) == 4 and 8 / F(4, 5) == 10
assert 6 / F(3, 4) == 8 and 8 * F(3, 4) == 6
assert (2 + F(1, 2)) / F(1, 4) == 10
assert 10 / F(1, 2) == 20 and 20 * F(1, 2) == 10
```
