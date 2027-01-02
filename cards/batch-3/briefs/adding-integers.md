# Brief: adding-integers

| | |
|---|---|
| Title | Adding integers |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N07, elaboration 3 (adding integers using a number line). AC9M7N09, elaboration 1 (additive situations with positive and negative quantities, for example a lift with the ground floor as zero). SA: "The inverse relationships between addition and subtraction and multiplication and division can be used to add, subtract, multiply or divide rational numbers". |
| Unit | Integers, lesson 2 of 3 |
| Copy from | `comparing-integers` |
| Also read | `makeJumps` in `properties-with-letters`; `makePick` in `index-laws` |
| New components | `makeHop`: an integer number line with a start point and one or more jump arrows. The student sets where a jump ends by tapping a mark (and by arrow keys). Right-pointing jumps for adding a positive, left-pointing for adding a negative; each arrow carries its number. A still version for Why? panels. `subtracting-integers`, `multiplying-integers` and the Year 8 lessons copy it. |
| Target misconception | Treating the signs as decoration: adding the magnitudes and attaching a sign (−8 + 3 = −11), or "two negatives make a positive" (−3 + (−4) = 7). Students do not separate the sign of a number from the operation (Vlassis 2004). |
| Terms | `opposite`, `sign`, `balance` |
| Model | Jumps on the number line, with a lift and a bank balance as contexts (number line and net-worth contexts: Stephan and Akyuz 2012). |
| Not in this lesson | Subtracting integers (next lesson). Multiplying or dividing integers (Year 8). |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 7, 13.

## Cards

Section "Up and down"
1. `[2P]` Hook: a lift is at floor −2, in the basement car park, and goes up 5 floors. Part 1: tap where it stops. Answer 3. Plan for 7 and −7. Part 2: −2 + 5 = ? (`makeBlanks`). Answer 3.
2. 4 + (−6): start at 4 and jump 6 to the left. Answer −2. Plan for 10 and 2.
3. −3 + (−4). Answer −7. Plan for 7 (two negatives do not make a positive when adding: both jumps go left), 1 and −1.
4. `[B]` Adding a **positive** number is a jump to the right. Adding a **negative** number is a jump to the left.

Section "Signs"
5. −7 + 7. Answer 0. The win line names them as opposites.
6. −8 + 3. Answer −5. Plan for −11 (added the sizes), 5 (dropped the sign) and 11.
7. `[2P]` −9 + 12. Part 1: will the answer be positive or negative? Choices: positive (right); negative; zero. Part 2: the answer. Answer 3. Plan for −3 and 21.
8. 6 + (−10). Answer −4. Plan for 4 and 16.
9. Sort each sum by the sign of its answer (`makePick`: positive, negative, zero): −5 + 8 (positive); 5 + (−8) (negative); −5 + (−8) (negative); −8 + 8 (zero).
10. `[B]` Same signs: the jumps go the same way, so add the sizes. Different signs: the jumps go opposite ways, so find the difference; the longer jump decides the sign.

Section "Money and temperature"
11. A bank balance is −$15. $40 is deposited. New balance (`makeBlanks` with a $)? Answer 25. Plan for −55 and 55.
12. A balance is $20. Two payments of $18 come out: 20 + (−18) + (−18). Answer −16. Plan for 2 and 16.
13. `[2P]` −4 + 9 + (−6). Part 1: add the two negatives first: −4 + (−6). Answer −10. Part 2: −10 + 9. Answer −1. Plan for 1 and −19.
14. −2 + ☐ = −9. Answer −7. Plan for 7 and −11.
15. It is −6 °C at dawn. The temperature rises 4 °C by 9 am, then 5 °C more by noon. Temperature at noon? Answer 3. Plan for −15 and 15.
16. Claims. "What is −5 + 2?" Ava: "−7. 5 + 2 = 7, and keep the negative sign." (disagree) Ben: "−3. Start at −5 and jump 2 to the right." (agree) Cam: "−3. You owe $5 and pay back $2, so you still owe $3." (agree)

## Finish
- Adding a positive jumps right; adding a negative jumps left.
- Same signs: add the sizes. Different signs: find the difference.
- The longer jump decides the sign.
- A number and its opposite add to zero.

## Numbers
```python
assert -2 + 5 == 3
assert 4 + (-6) == -2
assert -3 + (-4) == -7
assert -7 + 7 == 0
assert -8 + 3 == -5
assert -9 + 12 == 3
assert 6 + (-10) == -4
assert [-5 + 8 > 0, 5 + (-8) < 0, -5 + (-8) < 0, -8 + 8 == 0] == [True] * 4
assert -15 + 40 == 25
assert 20 + (-18) + (-18) == -16
assert -4 + (-6) == -10 and -10 + 9 == -1 == -4 + 9 + (-6)
assert -2 + (-7) == -9
assert -6 + 4 + 5 == 3
assert -5 + 2 == -3
```
