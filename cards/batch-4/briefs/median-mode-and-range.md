# Brief: median-mode-and-range

| | |
|---|---|
| Title | Median, mode and range |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST01 (calculate the range, median and mode of data sets for numerical variables), elaborations 1 (summarising with a measure of centre helps make sense of data) and 3 (different data sets can have the same measures; changing the data changes them). SA: "Variation in data can be measured and used to describe and compare data sets". |
| Unit | Averages and spread, lesson 1 of 3 |
| Copy from | The pilots for `makeAnswer`, `makeChoices`, `makeClaims`, `whyBox`; `makeOrder` in `backtracking`; `makePick` in `index-laws`. |
| New components | `makeCards(host, values, ctx)`: a row of number cards that the student puts in order (tap two cards to swap them), then crosses off from both ends to find the middle. `makeDotPlot(host, o, ctx)`: a dot plot drawn from a list of values on a number line. Options: columns the student taps to add or remove a dot (columns at least 32 px wide), a marker for the median, a bracket for the range, and a second plot on the same scale underneath. `stats(values)` returns the median, mode or modes, range and mean. The other five statistics lessons copy these. |
| Target misconception | Taking the middle of the list as it was given (not ordered) as the median, picking one of two middle values, and giving the mode as how many times a value appears. No source claimed. |
| Terms | `median`, `mode`, `range`, `data set`, `dot plot` |
| Not in this lesson | The mean (next lesson). Outliers and choosing between averages (lesson 3). Quartiles and box plots (Year 9 and later). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

All data is made up and the first card says so (README convention 8).

## Cards

Section "The middle value"
1. Hook: `makeCards` with seven heights in centimetres, out of order. Put them in order and find the middle one. The check is the median. Plan for the middle card of the row as given. This card surfaces the target misconception.
2. `[2P]` Nine values out of order. Part 1: put them in order. Part 2: type the median.
3. Eight values in order, with two different middle values. Type the median. Plan for either middle value.
4. `[B]` The **median** is the middle value when the data is in order. With two middle values, it is halfway between them.

Section "Most often, and spread"
5. A dot plot of shoe sizes. Type the mode. Plan for the height of the tallest stack.
6. Choices: a data set where two values are tied for most often. It has two modes (right, naming them); no mode; a mode halfway between them.
7. A data set. Type the range. Plan for the largest value.
8. `[2P]` A dot plot of eleven values. Part 1: type the median. Part 2: type the range.
9. `[B]` The **mode** is the value that appears most often. The **range** is the largest value minus the smallest. It measures how spread out the data is.

Section "What they tell you"
10. Choices: two classes' quiz scores as two dot plots on one scale, with the same median and different ranges. Which class's scores are more spread out?
11. `makeDotPlot`: build a data set of five values with a stated median and a stated range. The check works out both from the student's dots.
12. The largest value in a data set is replaced by a much larger one. Two picks: the median goes up, stays the same (right) or goes down; the range goes up (right), stays the same or goes down.
13. Choices: a shoe shop records the sizes it sold in a week. Which measure tells it which size to order most of? The mode (right); the median; the range.
14. Five values in order with the largest one missing, and the range given. Type the missing value.
15. Claims. "The median of 9, 2, 7 is 2, because 2 is in the middle of the list" (disagree). "The range of 4, 6 and 15 is 11" (agree). "The mode is the number of times the most common value appears" (disagree).

## Finish
- Median: the middle value of the ordered data.
- Mode: the value that appears most often.
- Range: largest minus smallest, a measure of spread.
- Put the data in order first.

## Numbers
Chosen by the run (29 Dec 2026). All data is made up. A median of an odd number of values, and a mode, is always one of the values shown, so on cards 1, 2, 5 and 8 the right answer cannot be kept out of the picture; every planned wrong answer differs from it.

1. Heights in cm, as given: 161, 149, 170, 152, 158, 163, 155. Answer (the card left after ordering and crossing off): 158. Wrong: 152 (the middle card of the list as given).
2. Trip times in minutes, as given: 9, 22, 14, 31, 27, 18, 12, 25, 16. Part 1: in order 9, 12, 14, 16, 18, 22, 25, 27, 31. Part 2: median 18. Wrong: 27 (middle as given), 5 (the place of the middle card), 16 and 22 (the cards beside it), 20 (halfway between the smallest and largest), 9 (the number of values).
3. Pages read, in order: 3, 5, 8, 10, 14, 15, 19, 27. Answer 12. Wrong: 10 and 14 (one middle value), 24 (the two added, not halved), 4 (the gap between them), 2 (half the gap), 4.5 (the place of the middle), 15 (halfway between the smallest and largest). The mean is 12.625 (numbers changed by the run: the largest value was 24, and the mean, 12.25, rounded to the answer).
5. Shoe sizes on a dot plot, 16 values: one 4, two 5s, one 6, three 7s, two 8s, six 9s, one 10. Answer 9. Wrong: 6 (the height of the tallest stack), 10 (the largest), 16 (the number of dots), 7 (the middle of the number line, and the number of columns), 8 (the median).
6. Hours of sport: 3, 5, 5, 7, 8, 8, 10. Answer: two modes, 5 and 8. Wrong: no mode; a mode of 6.5 (halfway between them).
7. Top temperatures in °C, as given: 24, 31, 19, 27, 35, 22, 29. Answer 16. Wrong: 35 (the largest), 19 (the smallest), 54 (added), 5 (last card minus first), 27 (the median, and the middle card as given), 7 (the number of values).
8. Quiz scores out of 25 on a dot plot, 11 values: 12, 12, 12, 13, 13, 15, 18, 19, 19, 20, 21. Part 1: median 15. Wrong: 18 (the middle of the seven different scores), 12 (the mode), 16 and 17 (the middle of the number line, 16.5), 6 (the place of the middle dot), 11 (the number of dots). Part 2: range 9. Wrong: 21 (the largest), 12 (the smallest), 10 (the numbers on the line from 12 to 21), 33 (added), 7 (the number of different scores), 6 and 3 (from the median to an end).
10. Class A: 6, 9, 11, 12, 13, 15, 16, 18, 20 (median 13, range 14). Class B: 10, 11, 12, 12, 13, 14, 14, 15, 16 (median 13, range 6). Answer: Class A. Wrong: Class B (taller stacks); the same (equal medians).
11. Build five values on a number line from 1 to 10 with median 7 and range 6. Any such set is accepted; Show me gives 3, 5, 7, 8, 9. A set whose largest value is 6 cannot have median 7.
12. Pocket money in dollars: 4, 6, 7, 9, 12; the 12 becomes 40. The median stays at 7; the range goes up from 8 to 36.
13. No numbers (the shoe shop: the mode).
14. Scores in order 6, 9, 11, 14 and a missing largest; range 12. Answer 18. Wrong: 12 (the range as it stands), 26 (14 + 12), 23 (median 11 + 12), 6 (12 − 6), 2 (14 − 12).
15. Median of 9, 2, 7 is 7, not 2. Range of 4, 6, 15 is 11. Shoe sizes (card 5): the mode is 9 and it appears 6 times.

```python
from statistics import median, multimode, mean
rng = lambda d: max(d) - min(d)
c1 = [161, 149, 170, 152, 158, 163, 155]
assert median(c1) == 158 and c1[3] == 152 and c1[3] != 158 and sorted(c1) != c1 and sorted(c1)[::-1] != c1
c2 = [9, 22, 14, 31, 27, 18, 12, 25, 16]
assert sorted(c2) == [9, 12, 14, 16, 18, 22, 25, 27, 31] and median(c2) == 18 and c2[4] == 27
assert 18 not in (c2[4], 5, 16, 22, (9 + 31) / 2, len(c2)) and mean(c2) != 18
c3 = [3, 5, 8, 10, 14, 15, 19, 27]
assert c3 == sorted(c3) and median(c3) == 12 and 12 not in c3
assert 12 not in (10, 14, 10 + 14, 14 - 10, (14 - 10) / 2, 4.5, (3 + 27) / 2) and mean(c3) == 12.625 and round(mean(c3)) != 12
c5 = [4] + [5] * 2 + [6] + [7] * 3 + [8] * 2 + [9] * 6 + [10]
assert len(c5) == 16 and multimode(c5) == [9] and c5.count(9) == 6
assert 9 not in (c5.count(9), max(c5), len(c5), (4 + 10) / 2, len(set(c5)), median(c5), rng(c5)) and median(c5) == 8
c6 = [3, 5, 5, 7, 8, 8, 10]
assert multimode(c6) == [5, 8] and (5 + 8) / 2 == 6.5 and 6.5 not in c6
c7 = [24, 31, 19, 27, 35, 22, 29]
assert rng(c7) == 16 and 16 not in c7 and 16 not in (35, 19, 35 + 19, c7[-1] - c7[0], median(c7), len(c7)) and c7[-1] - c7[0] == 5 and median(c7) == 27
c8 = [12, 12, 12, 13, 13, 15, 18, 19, 19, 20, 21]
assert len(c8) == 11 and median(c8) == 15 and rng(c8) == 9 and multimode(c8) == [12]
assert median(sorted(set(c8))) == 18 and (12 + 21) / 2 == 16.5 and 15 not in (18, 12, 16, 17, 6, 11)
assert 9 not in c8 and 9 not in (21, 12, 21 - 12 + 1, 21 + 12, len(set(c8)), 21 - 15, 15 - 12) and len(set(c8)) == 7
a10 = [6, 9, 11, 12, 13, 15, 16, 18, 20]
b10 = [10, 11, 12, 12, 13, 14, 14, 15, 16]
assert median(a10) == median(b10) == 13 and rng(a10) == 14 and rng(b10) == 6 and len(a10) == len(b10) == 9
c11 = [3, 5, 7, 8, 9]
assert len(c11) == 5 and median(c11) == 7 and rng(c11) == 6 and 1 <= min(c11) and max(c11) <= 10
b12, a12 = [4, 6, 7, 9, 12], [4, 6, 7, 9, 40]
assert median(b12) == median(a12) == 7 and rng(b12) == 8 and rng(a12) == 36
c14 = [6, 9, 11, 14]
assert 6 + 12 == 18 and 18 > max(c14) and rng(c14 + [18]) == 12 and 18 not in (12, 14 + 12, 11 + 12, 12 - 6, 14 - 12)
assert median([9, 2, 7]) == 7 and [9, 2, 7][1] == 2 and rng([4, 6, 15]) == 11
```
