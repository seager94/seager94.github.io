# Brief: hcf-and-lcm

| | |
|---|---|
| Title | HCF and LCM from prime factors |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N02, elaboration 3 (lowest common multiples and greatest common divisors, also called highest common factors, of pairs of natural numbers by comparing their prime factorisations). SA: "Numbers with repeated factors can be expressed using exponential notation". |
| Unit | Squares, primes and powers, lesson 4 of 5 |
| Copy from | `prime-factors` (prime tiles, `makeTree`) |
| Also read | `makePick` in `index-laws`; `makeRL` in `fractions-on-the-number-line` (multiples marked on a line) |
| New components | `makeShare`: two rows of prime tiles, one for each number. The student taps tiles to pair a tile in the top row with an equal tile in the bottom row; paired tiles move to a shared middle column. HCF is the product of the shared column; LCM is the shared column times everything left over. A still version for Why? panels. |
| Target misconception | Mixing up the two (giving a common multiple for the HCF), taking any common factor as the highest, and always multiplying the two numbers for the LCM. No source claimed. |
| Terms | `HCF`, `LCM`, `common factor`, `multiple`, `prime factors` |
| Model | Listing first (so the meaning is clear), then the paired prime tiles. |
| Not in this lesson | Three numbers at once. Algebraic terms (Year 8 factorising). |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 5, 10. Use "HCF" throughout and say once that it is also called the greatest common divisor.

## Cards

Section "Common factors"
1. `[2P]` Hook: two ribbons, 12 cm and 18 cm, are cut into equal pieces with nothing left over. What is the longest piece that works for both? Part 1: choose every number that divides both 12 and 18 (multi): 1 (yes); 2 (yes); 3 (yes); 6 (yes); 4 (no); 9 (no). Part 2: the highest of them. Answer 6.
2. Prime tiles: 12 = 2 × 2 × 3 and 18 = 2 × 3 × 3. Pair the tiles the two numbers share (student taps). Answer one 2 and one 3, so the HCF is 6. Plan for pairing both 2s.
3. The HCF of 20 and 30 (tiles 2 × 2 × 5 and 2 × 3 × 5). Answer 10. Plan for 5 and 60.
4. `[B]` The **highest common factor (HCF)** is the product of the prime factors the two numbers share.

Section "Common multiples"
5. `[2P]` Bus A leaves every 4 minutes and bus B every 6 minutes. Both leave at 9:00. Multiples of 4 and of 6 are marked on a line from 0 to 24. Part 1: after how many minutes do they next leave together? Answer 12. Plan for 24 and 2. Part 2: what time is that (choices)? 9:12 (right); 9:24; 9:10; 9:02.
6. Tiles: 4 = 2 × 2 and 6 = 2 × 3. The LCM needs every factor of both, with shared ones used once: 2 × 2 × 3 = ? Answer 12.
7. The LCM of 12 and 18. Answer 36. Plan for 216 (12 × 18) and 6 (the HCF).
8. Leo says the LCM of 6 and 8 is 48, because 6 × 8 = 48. What is the lowest common multiple? Answer 24. Plan for 48: it is a common multiple, but not the lowest; 6 and 8 share a factor of 2.
9. `[B]` The **lowest common multiple (LCM)** uses the shared factors once, times everything left over.

Section "Both"
10. `[2P]` 24 = 2³ × 3 and 36 = 2² × 3². Part 1: the HCF. Answer 12. Part 2: the LCM. Answer 72. Plan for 864.
11. Sort each problem by what it needs (`makePick`: HCF, LCM): the largest equal groups from 24 apples and 36 oranges (HCF); two lights flash every 8 s and every 12 s, and you want when they flash together (LCM); the largest square tile that fits a 40 cm by 60 cm space exactly (HCF); sausages in packs of 10 and rolls in packs of 8, bought so the numbers match (LCM).
12. Sausages come in packs of 10 and rolls in packs of 8. What is the smallest number of sausages that matches a whole number of packs of rolls? Answer 40. Plan for 80 and 2.
13. What is the largest square tile, in whole centimetres, that tiles a 40 cm by 60 cm space exactly? Answer 20. Plan for 10 and 120.
14. The HCF of 8 and 15. Answer 1. Plan for 0: 1 divides every number.
15. 40 = 2³ × 5 and 50 = 2 × 5². HCF = ☐ and LCM = ☐. Answer 10 and 200. Plan for 2000.
16. Claims. "What is the HCF of 8 and 12?" Ava: "24. Both go into 24." (disagree) Ben: "4. 8 = 2 × 2 × 2 and 12 = 2 × 2 × 3 share 2 × 2." (agree) Cam: "2, because 2 goes into both." (disagree)

## Finish
- A common factor divides both numbers; the HCF is the biggest one.
- A common multiple is in both times tables; the LCM is the smallest one.
- HCF: multiply the shared prime factors.
- LCM: shared factors once, times the rest.

## Numbers
```python
from math import gcd, lcm
assert [d for d in (1, 2, 3, 4, 6, 9) if 12 % d == 0 and 18 % d == 0] == [1, 2, 3, 6] and gcd(12, 18) == 6
assert gcd(20, 30) == 10
assert lcm(4, 6) == 12 and 2 * 2 * 3 == 12
assert lcm(12, 18) == 36 and 12 * 18 == 216
assert lcm(6, 8) == 24 and 6 * 8 == 48
assert 2 ** 3 * 3 == 24 and 2 ** 2 * 3 ** 2 == 36 and gcd(24, 36) == 12 and lcm(24, 36) == 72 and 24 * 36 == 864
assert gcd(24, 36) == 12 and lcm(8, 12) == 24 and gcd(40, 60) == 20 and lcm(10, 8) == 40
assert gcd(8, 15) == 1
assert 2 ** 3 * 5 == 40 and 2 * 5 ** 2 == 50 and gcd(40, 50) == 10 and lcm(40, 50) == 200
assert gcd(8, 12) == 4 and lcm(8, 12) == 24
```
