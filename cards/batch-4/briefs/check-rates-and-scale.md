# Brief: check-rates-and-scale (Level Check)

| | |
|---|---|
| Title | Level Check: Rates and scale |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M05, AC9M8M07 |
| Unit | Rates and scale. Lessons: `rates`, `converting-with-rates`, `comparing-rates-and-plans`, `scale-on-maps-and-plans`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `makeDouble`, `makeMap` and helpers from the four lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Ten new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 3, 6 and 8 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the four lessons. Exchange rates are made up and the question says so.

## Questions
1. `from: rates`. A stated number of items costs a stated amount. Type the cost of a different number. Plan for adding instead of scaling.
2. `from: scale-on-maps-and-plans`. A length on a 1 : n plan. Type the real length in metres.
3. `from: comparing-rates-and-plans`. Choices: two packs of different sizes and prices. Which is the better buy?
4. `from: converting-with-rates`. An amount of Australian dollars and a made-up rate. Type the amount in the other currency.
5. `from: rates`. A car's distance and time. Type its speed.
6. `from: converting-with-rates`. A price in another currency. Type it in Australian dollars. Plan for multiplying.
7. `from: comparing-rates-and-plans`. Two phone plans. Type the amount of data at which they cost the same.
8. `from: scale-on-maps-and-plans`. Choices: what does 1 : 20 mean?
9. `from: rates`. Litres used and distance travelled. Type the fuel use in litres per 100 km.
10. `from: scale-on-maps-and-plans`. A real length and its length on a plan. Type the scale as 1 : n.

## Numbers
Chosen by the run (cards/batch-4/README.md). None of these numbers is used in the four lessons. The exchange rates are made up and the questions say so.

1. 6 muffins cost $27; the cost of 10. Answer $45. Wrong: 31 (adding $4 for 4 more), 270 (27 x 10), 4.50 (one muffin), 18 (the 4 extra only), 16.20 (27 x 6 / 10).
2. Car park 8 cm long on a 1 : 400 plan. Answer 32 m. Wrong: 3200 (still in cm), 408 (adding), 8 (as it stands), 320, 50 (400 / 8), 0.02.
3. Choices, pasta sauce: 500 g jar for $3.20 (64c per 100 g); 750 g jar for $4.50 (60c per 100 g, right, second); they are the same. The lower price tag is the worse buy.
4. A$36 at A$1 = 25 baht. Answer 900 baht. Wrong: 1.44 (dividing), 61 (adding), 36, 25.
5. 234 km in 3 hours. Answer 78 km/h. Wrong: 702 (multiplying), 231 and 237, 117 (halving), 234.
6. S$60 at A$1 = S$0.80. Answer A$75. Wrong: 48 (multiplying), 60 (as it stands), 60.80 and 59.20, 12.
7. Plan A $18 a month + $2 per GB; Plan B $40 a month. Answer 11 GB. Wrong: 20 (40 / 2, fee ignored), 22 (the gap in dollars), 29 (fee added), 40.
8. Choices, 1 : 20: every real length is 20 cm more; 1 cm is 20 m; 1 cm is 20 cm (right, third).
9. 27 L for 360 km. Answer 7.5 L per 100 km. Wrong: 13.33 (km per litre), 0.075 (per km), 9 (27 / 3), 6.75 (27 / 4), 3.6, 27.
10. A fence 12 m long is 4 cm on a plan. Answer 1 : 300. Wrong: 3 (12 / 4), 48, 1200 (the fence in cm), 30, 3000, 0.33.

```python
from math import isclose
# 1
assert 27 / 6 == 4.5 and 10 * 4.5 == 45 and 45 not in (27 + 4, 27 * 10, 4.5, 4 * 4.5, 27 * 6 / 10, 27, 6, 10)
assert 4 * 4.5 == 18 and isclose(27 * 6 / 10, 16.2)
# 2
assert 8 * 400 == 3200 and 3200 / 100 == 32 and 32 not in (3200, 400 + 8, 8, 320, 400 / 8, 8 / 400, 400)
# 3
assert isclose(3.20 / 5, 0.64) and isclose(4.50 / 7.5, 0.60) and 4.50 / 750 < 3.20 / 500 and 3.20 < 4.50
assert isclose(3 * 3.20, 9.60) and 2 * 4.50 == 9
# 4
assert 36 * 25 == 900 and 900 not in (36 / 25, 36 + 25, 36, 25) and 36 / 25 == 1.44
# 5
assert 234 / 3 == 78 and 78 not in (234 * 3, 234 - 3, 234 + 3, 234 / 2, 234, 3)
# 6
assert isclose(60 / 0.8, 75) and isclose(60 * 0.8, 48) and 75 not in (48, 60, 60.8, 59.2, 12) and isclose(75 * 0.8, 60)
# 7
assert (40 - 18) / 2 == 11 and 18 + 2 * 11 == 40 and 11 not in (40 / 2, 40 - 18, (40 + 18) / 2, 40, 18, 2)
assert 18 + 2 * 20 == 58
# 9
assert 27 / 3.6 == 7.5 and isclose(27 / 360 * 100, 7.5) and 7.5 not in (27 / 3, 27 / 4, 3.6, 27, 360)
assert isclose(360 / 27, 13.33, abs_tol=0.01) and isclose(27 / 360, 0.075)
# 10
assert 12 * 100 / 4 == 300 and 300 not in (12 / 4, 12 * 4, 1200, 120 / 4, 12000 / 4, 4, 12) and 4 * 300 == 1200
```
