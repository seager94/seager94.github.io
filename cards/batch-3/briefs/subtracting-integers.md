# Brief: subtracting-integers

| | |
|---|---|
| Title | Subtracting integers |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N07, elaboration 3 (subtracting integers using a number line) and elaboration 2 (the word "difference"). AC9M7N09, elaboration 1 (altitude above and below sea level). SA: "The inverse relationships between addition and subtraction and multiplication and division can be used to add, subtract, multiply or divide rational numbers". |
| Unit | Integers, lesson 3 of 3 |
| Copy from | `adding-integers` (`makeHop`) |
| Also read | `makeMatch` in `factorised-form`; `makePick` in `index-laws`; `makeTable` in `tables-to-rules` (a pattern table) |
| New components | A "difference" view of `makeHop`: two fixed points and one arrow from the second number to the first, labelled with its length and direction. |
| Target misconception | The minus sign read only one way. Students do not separate "subtract" from "negative", so 5 − (−3) becomes 2 and −1 − 4 becomes 3 (Vlassis 2004). |
| Terms | `difference`, `opposite`, `balance` |
| Model | Subtraction as the difference between two points, with direction. Then the inverse link named in the SA conceptual understanding: a − b = ? means ? + b = a. Then "subtracting a number is adding its opposite", reached from a pattern, not stated as a rule first. |
| Not in this lesson | Multiplying or dividing integers (Year 8). Negative fractions and decimals. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 6, 13.

## Cards

Section "Take away, and difference"
1. `[2P]` Hook: it is 3 °C and the temperature drops 5 °C overnight. Part 1: 3 − 5: tap where it ends. Answer −2. Plan for 2 and 8. Part 2: what is the difference between 3 °C and −2 °C (`makeAnswer`)? Answer 5. Plan for 1.
2. −1 − 4: start at −1 and jump 4 to the left. Answer −5. Plan for 3, −3 and 5.
3. A bird is 6 m above sea level and a fish is at −3 m. How far apart are they? Answer 9. Plan for 3: count the jumps from −3 up to 6. The win line writes it as 6 − (−3) = 9.
4. `[B]` Subtracting finds the **difference**: how far, and which way, to go from the second number to the first.

Section "Subtracting a negative"
5. A pattern table: 4 − 2 = 2, 4 − 1 = 3, 4 − 0 = 4, 4 − (−1) = ? Answer 5. Plan for 3: the answers go up by 1 each row.
6. `[2P]` Part 1: 4 − (−2). Answer 6. Plan for 2. Part 2: 4 + 2 is also 6. So subtracting −2 is the same as adding ? Answer 2.
7. ☐ + (−3) = 5, so 5 − (−3) = ☐ (one number goes in both boxes). Answer 8. Plan for 2.
8. −2 − (−6). Answer 4. Plan for −8 and −4.
9. −5 − (−1). Answer −4. Plan for −6 and 4.
10. `[B]` Subtracting a number is the same as adding its **opposite**: 4 − (−2) = 4 + 2.

Section "All mixed up"
11. Match each subtraction to an addition with the same answer (`makeMatch`): 3 − 7 with 3 + (−7); 3 − (−7) with 3 + 7; −3 − 7 with −3 + (−7).
12. −3 − 7. Answer −10. Plan for 4, −4 and 10.
13. `[2P]` A balance is −$12. The bank cancels a $5 fee it charged by mistake: −12 − (−5). Part 1: is the balance better or worse after the fee is cancelled? Choices: better (right); worse; the same. Part 2: the new balance. Answer −7. Plan for −17.
14. Kati Thanda-Lake Eyre is Australia's lowest point, 15 m below sea level. Mount Kosciuszko is 2228 m above sea level. What is the difference in height? Answer 2243. Plan for 2213. (Heights: Geoscience Australia.)
15. Sort each by the sign of its answer (`makePick`: positive, negative): 2 − 9 (negative); −2 − (−9) (positive); −9 − 2 (negative); 2 − (−9) (positive).
16. Claims. "What is 5 − (−3)?" Ava: "2. It is 5 take away 3." (disagree) Ben: "8. From −3 up to 5 is 8 jumps." (agree) Cam: "8. Taking away a debt of $3 is like gaining $3." (agree)

## Finish
- Subtracting finds the difference between two points.
- A subtraction can be checked with an addition.
- Subtracting a negative is adding its opposite.
- The first "−" in −3 − 7 is a sign; the second is an operation.

## Numbers
```python
assert 3 - 5 == -2 and 3 - (-2) == 5
assert -1 - 4 == -5
assert 6 - (-3) == 9
assert [4 - 2, 4 - 1, 4 - 0, 4 - (-1)] == [2, 3, 4, 5]
assert 4 - (-2) == 6 == 4 + 2
assert 8 + (-3) == 5 and 5 - (-3) == 8
assert -2 - (-6) == 4
assert -5 - (-1) == -4
assert 3 - 7 == 3 + (-7) and 3 - (-7) == 3 + 7 and -3 - 7 == -3 + (-7)
assert -3 - 7 == -10
assert -12 - (-5) == -7 > -12
assert 2228 - (-15) == 2243
assert [2 - 9 < 0, -2 - (-9) > 0, -9 - 2 < 0, 2 - (-9) > 0] == [True] * 4
assert 5 - (-3) == 8
```
