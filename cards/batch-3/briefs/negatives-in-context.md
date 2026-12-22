# Brief: negatives-in-context

| | |
|---|---|
| Title | Negative numbers in context |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N05, elaboration 1 (weather and environmental contexts, including temperature and sea depths, with operations on positive and negative rational numbers; for example average temperature increases and decreases). SA: "Mathematical modelling can be used to represent and solve practical problems, including in financial contexts, using rational numbers and percentages". |
| Unit | Calculating with negatives, lesson 4 of 4 |
| Copy from | `adding-negative-fractions` (`makeHop` in tenths and halves, signed `makeDecimal`) |
| Also read | `makeTable` in `tables-to-rules` (a table of readings); `makeMoney` in `percentage-of-an-amount` |
| New components | A vertical setting for `makeHop` and `makeRL`, used as a thermometer and as a depth scale. If a vertical line does not fit at 1366 x 650, keep the line horizontal and label the ends "colder / warmer" or "deeper / higher". |
| Target misconception | Dropping the signs when finding a total or a mean (the mean of −4, 2 and −1 worked out from 4, 2 and 1), and giving the end value when asked for the change. No source claimed. |
| Terms | `mean`, `difference` |
| Model | Change = end − start, on the number line. A mean change is a total change shared equally. |
| Not in this lesson | Statistics beyond the mean of a short list. Rates as a topic (Year 8 Measurement). Percentages (unit 4 of Year 8 Number). |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 6, 11.

## Cards

Section "Temperature"
1. `[2P]` Hook: an alpine weather station records overnight lows of −4 °C, −1 °C and 2 °C. Part 1: the total of the three readings. Answer −3. Plan for 7. Part 2: the mean low. Answer −1. Plan for 1 and 2.33.
2. The temperature goes from −6.5 °C to 2 °C. What is the change (`makeDecimal`, sign allowed)? Answer 8.5. Plan for 4.5 and −8.5.
3. It is 3.5 °C and the temperature falls 1.5 °C each hour for 4 hours. The temperature then? Answer −2.5. Plan for 2 and 9.5.
4. `[B]` **Change** = end − start. A negative change is a decrease.

Section "Sea depths"
5. A submarine at −120 m rises 45 m. Its new depth reading? Answer −75. Plan for −165 and 75.
6. `[2P]` A diver leaves the surface and descends 0.5 m each second for 30 seconds. Part 1: the diver's position. Answer −15. Part 2: the diver then rises one third of the way back to the surface. The new position? Answer −10. Plan for −5 and −20.
7. A drone is at 35.5 m and a wreck is at −18 m. How far apart are they? Answer 53.5. Plan for 17.5.
8. Three dives reach −12 m, −20 m and −16 m. What is the mean? Answer −16. Plan for 16.

Section "Average change"
9. Over 5 years a glacier's length changes by −12 m, −8 m, +3 m, −15 m and −8 m. What is the total change? Answer −40. Plan for −46 (treated +3 as −3) and 46.
10. What is the mean change per year for that glacier? Answer −8. Plan for 8 and −10.
11. `[2P]` The temperature goes from 4 °C to −8 °C over 6 hours. Part 1: the change. Answer −12. Plan for −4 and 12. Part 2: the mean change per hour. Answer −2.
12. Leo finds the mean of −4, 2 and −1 by adding 4 + 2 + 1 and dividing by 3. Choices: he dropped the signs; the total is −3, so the mean is −1 (right); he is correct; the mean is 7.
13. `[B]` Mean change = total change ÷ number of periods. Keep the signs when you add.

Section "Money"
14. A market stall's results for four months are −$2,400, $1,100, −$700 and $3,000. What is the total for the four months? Answer 1,000. Plan for 7,200 and −1,000.
15. What is the mean result per month? Answer 250. Plan for 1,800.
16. A share price falls $0.35 a day for 4 days from $12.60. What is the price then (`makeMoney`)? Answer $11.20. Plan for $12.25 and $14.00.
17. Claims. "The temperature went from −3 °C to 5 °C. What was the change?" Ava: "2 °C, because 5 − 3 = 2." (disagree) Ben: "8 °C, because 5 − (−3) = 8." (agree) Cam: "8 °C. It is 3 up to zero, then 5 more." (agree)

## Finish
- Change = end − start; the sign tells you up or down.
- Keep every sign when you add a list.
- A mean can be negative.
- Check the answer against the story: colder, deeper and owing are all further below zero.

## Numbers
```python
from fractions import Fraction as F
assert -4 + -1 + 2 == -3 and F(-3, 3) == -1
assert 2 - F('-6.5') == F('8.5')
assert F('3.5') + 4 * F('-1.5') == F('-2.5')
assert -120 + 45 == -75
assert 30 * F('-0.5') == -15 and -15 + F(15, 3) == -10
assert F('35.5') - (-18) == F('53.5')
assert F(-12 + -20 + -16, 3) == -16
assert sum([-12, -8, 3, -15, -8]) == -40 and F(-40, 5) == -8
assert -8 - 4 == -12 and F(-12, 6) == -2
assert F(-4 + 2 + -1, 3) == -1 and 4 + 2 + 1 == 7
assert -2400 + 1100 - 700 + 3000 == 1000 and 1000 / 4 == 250
assert F('12.60') - 4 * F('0.35') == F('11.20')
assert 5 - (-3) == 8
```
