# Brief: comparing-integers

| | |
|---|---|
| Title | Comparing and ordering integers |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N07, elaborations 1 and 2 (less-than and greater-than notation with integers, for example (−5) < (+2) and (−3) > (−6); the language of magnitude, difference and sign) and the ordering part of elaboration 3. |
| Unit | Integers, lesson 1 of 3 |
| Copy from | `fractions-on-the-number-line` (`makeRL` with `den: 1`) |
| Also read | `makeOrder` in `backtracking`; `makePick` in `index-laws` |
| New components | None beyond an integer setting for `makeRL` (every mark an integer, labels every 1, 2 or 5). |
| Target misconception | Ordering negatives by magnitude: "−8 is greater than −3 because 8 is greater than 3" (Bofferding 2014). |
| Terms | `integer`, `magnitude`, `opposite` |
| Model | Horizontal number line, with temperature, sea level and money as the contexts. Further left is less. |
| Not in this lesson | Adding or subtracting integers (next two lessons). Negative fractions and decimals. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 7, 13.

## Cards

Section "Below zero"
1. `[2P]` Hook: overnight it was −4 °C at Thredbo and 9 °C in Adelaide. Line −10 to 10. Part 1: tap −4. Plan for 4. Part 2: tap any temperature colder than −4 °C (any integer from −10 to −5 is right). Plan for −3 to 0: colder means further below zero.
2. Which is colder, −7 °C or −2 °C? Choices: −7 °C (right); −2 °C; the same. Plan for −2: 7 is more than 2, but −7 is further below zero.
3. Tap the number that is 3 less than 1. Answer −2. Plan for 2 and for −3.
4. `[B]` The **integers** are the whole numbers, their negatives and zero. On the number line, further left is less.

Section "Less than, greater than"
5. −5 ☐ 2: choose < or >. Answer <.
6. −3 ☐ −6. Answer >. Plan for <: −3 is to the right of −6.
7. `[2P]` Part 1: −8 ☐ −1. Answer <. Part 2: 8 ☐ 1. Answer >. The win line says the order flips on the other side of zero.
8. Choose every true statement (multi): −4 < −1 (true); 0 > −5 (true); −10 > −2 (false); −7 < −9 (false).
9. `[B]` **Magnitude** is the distance from zero. −8 has a greater magnitude than −3, but −8 is less than −3.

Section "Order"
10. Put in order from least to greatest (`makeOrder`): −3, 5, −8, 0. Answer −8, −3, 0, 5. Plan for −3 before −8.
11. Which has the greater magnitude, −9 or 4? Choices: −9 (right); 4; the same. Plan for 4: magnitude ignores the sign; −9 is 9 steps from zero.
12. What is the opposite of −6 (`makeBlanks`)? Answer 6. Plan for −6 and 0.
13. `[2P]` A diver is at −12 m, a fish at −30 m and a bird at 15 m (heights from sea level). Part 1: which is lowest? Choices: the fish (right); the diver; the bird. Part 2: write the three heights in order with <: ☐ < ☐ < ☐. Answer −30 < −12 < 15.
14. Balances: Ava −$20, Ben −$5, Cam $10. Whose balance is least? Choices: Ava (right); Ben; Cam. Plan for Ben: owing $5 is better than owing $20.
15. How many integers are between −3 and 2, not counting −3 and 2 (`makeAnswer`)? Answer 4. Plan for 5 and 6.
16. Claims. "Which is greater, −15 or −4?" Ava: "−15, because 15 is bigger than 4." (disagree) Ben: "−4. It is further right on the number line." (agree) Cam: "−4. Owing $4 is better than owing $15." (agree)

## Finish
- Further left on the number line is less.
- Magnitude is distance from zero; it is not the same as size order.
- For negatives, the bigger the magnitude, the smaller the number.
- Opposites are the same distance from zero.

## Numbers
```python
assert all(t < -4 for t in range(-10, -4))
assert -7 < -2
assert 1 - 3 == -2
assert -5 < 2 and -3 > -6 and -8 < -1 and 8 > 1
assert (-4 < -1) and (0 > -5) and not (-10 > -2) and not (-7 < -9)
assert sorted([-3, 5, -8, 0]) == [-8, -3, 0, 5]
assert abs(-9) > abs(4)
assert -(-6) == 6
assert sorted([-12, -30, 15]) == [-30, -12, 15]
assert min(-20, -5, 10) == -20
assert len([n for n in range(-2, 2)]) == 4
assert -4 > -15
```
