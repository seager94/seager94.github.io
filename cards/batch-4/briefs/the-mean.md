# Brief: the-mean

| | |
|---|---|
| Title | The mean |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST01 (calculate the mean), elaborations 1 (the mean and median as representative measures) and 3 (different data sets can have the same measures of central tendency; changing the data changes them). SA: "Variation in data can be measured and used to describe and compare data sets". |
| Unit | Averages and spread, lesson 2 of 3 |
| Copy from | `median-mode-and-range` (`makeDotPlot`, `stats`); `makeDecimal` in `fractions-decimals-percentages`. |
| New components | `makeLevel(host, values, ctx)`: one stack of blocks for each value. The student taps a tall stack and then a short one to move a block, until the stacks are level (a part block is drawn when the total does not share exactly). `makeBalance(host, values, ctx)`: a number line with a dot for each value, resting on a pivot that the student slides; it tips towards the heavier side and levels at the mean, and the distances of the dots below and above the pivot are shown as two totals. |
| Target misconception | Knowing the mean only as "add and divide", without seeing it as an equal share or a balance point: expecting the mean to be one of the values, and leaving a zero out of the count (Mokros and Russell 1995). |
| Terms | `mean`, `data set`, `median` |
| Not in this lesson | Outliers and which average to report (next lesson). Means from frequency tables. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so.

## Cards

Section "Levelling out"
1. Hook: `makeLevel` with three stacks (lollies that three friends have). Level them. How many does each have when they are shared equally? The check is that the stacks are level.
2. Four stacks. Level them, then type the equal share.
3. `[2P]` Four stacks whose total does not share into whole blocks. Part 1: how many blocks altogether? Part 2: the equal share, as a decimal. The win line: the mean does not have to be one of the values, or a whole number.
4. `[B]` The **mean** is the equal share: add all the values, then divide by how many values there are.

Section "Add and divide"
5. Five values. Type the mean.
6. Goals scored in five games, one of them 0. Type the mean. Plan for dividing by 4. This card surfaces the target misconception: the zero stack is shown in `makeLevel` on a wrong answer.
7. Choices: six values. Which calculation gives the mean? Their sum ÷ 6 (right); their sum ÷ the largest value; the middle value.
8. `[2P]` `makeBalance`. Part 1: slide the pivot until the line balances. Part 2: the distances below the pivot add to a stated total. What do the distances above it add to? The same total.
9. `[B]` The mean is the balance point of the data: the distances below it and the distances above it add to the same amount.

Section "Working with the mean"
10. Four test scores are given. What must the fifth be for the mean of the five to be a stated value?
11. A team's mean score over four games is given, then its score in game five. Type the new mean. Plan for the mean of the old mean and the new score.
12. Choices: every value in a data set goes up by 2. The mean goes up by 2 (right); stays the same; doubles.
13. `makeDotPlot`: build a data set of four values with a stated mean, not all equal. The check works out the mean from the dots.
14. A data set with most values low and two high. Type its mean and its median (two boxes). They differ.
15. Claims. "The mean is always one of the values in the data" (disagree). "To find the mean of 4, 0 and 5 you divide by 2, because the 0 does not count" (disagree). "If the mean of 5 numbers is 8, the numbers add to 40" (agree).

## Finish
- The mean is the equal share: total ÷ number of values.
- Every value counts, including a zero.
- The mean is the balance point of the data.
- The mean need not be one of the values.

## Numbers
Chosen by the run (29 Dec 2026). All data is made up. Every mean is a whole number or has one decimal place, and no mean on a typed card is one of the card's values.

1. Lollies: 7, 2, 6. Level at 5 each (total 15). The check is that the three stacks are level.
2. Points: 2, 9, 5, 8. Answer 6 (total 24). Wrong: 24 (the total), 4 (the number of players), 9 (the largest), 6.5 (the median), 5.5 (halfway between the smallest and largest).
3. Kilograms of apples: 3, 8, 2, 5. Part 1: total 18. Part 2: equal share 4.5. Wrong: 4 (the whole blocks only; also the median), 5 (rounded up), 4.2 (4 remainder 2 written as a decimal), 0.5 (the part block alone), 18 (the total).
5. Minutes of homework: 10, 4, 9, 15, 2. Answer 8 (total 40). Wrong: 40 (the total), 10 (divided by 4), 9 (the median), 5 (the number of values), 8.5 (halfway between the smallest and largest).
6. Goals in five games: 2, 0, 7, 1, 5. Answer 3 (total 15). Wrong: 3.75 (divided by 4, leaving out the game with 0), 15 (the total), 5 (the number of games), 2 (the median), 3.5 (halfway between the smallest and largest).
7. Six values: 3, 9, 8, 12, 2, 8 (total 42, mean 7). Answer: the sum ÷ 6. Wrong: the sum ÷ 12 (the largest value); the middle value, 8.
8. Dots at 1, 2, 3, 5, 9 on a line from 0 to 10; the pivot starts at 5. Part 1: it balances at 4 (total 20). Wrong: 3 (the median), 5 (the middle of the line, where it starts). Part 2: the distances below add to 3 + 2 + 1 = 6, and the distances above add to 1 + 5 = 6. Wrong: 2 (the number of dots above), 14 (the values 5 and 9 added), 1 and 5 (one distance). (Numbers changed by the run: the dots above were at 6 and 8, and the answer, 6, was the place of one of them.) The answer, 6, is the total stated in the prompt: that is the brief's idea for this card (the same total).
10. Test scores: 12, 18, 13, 15 (total 58); the mean of five is to be 16. Answer 22. Wrong: 16 (the mean as it stands), 80 (the total needed), 14.5 (the mean of the four), 6 (4 × 16 − 58), 58 (the total so far).
11. Mean 18 over four games (total 72), then 28 in game five. Answer 20. Wrong: 23 (the mean of 18 and 28), 25 (100 ÷ 4), 100 (the total), 46 (18 + 28), 72.
12. Every value goes up by 2: the mean goes up by 2. Example: 3, 4, 8 (mean 5) becomes 5, 6, 10 (mean 7, not 10).
13. Build four values on a number line from 1 to 10 with a mean of 6, not all equal. Any such set is accepted (total 24); Show me gives 3, 5, 7, 9.
14. Text messages: 1, 2, 2, 3, 4, 11, 12. Mean 5 (total 35), median 3, mode 2. Wrong: 35 (the total), 7 (the number of values), the two answers swapped. (Numbers changed by the run: the data was 1, 1, 2, 3, 3, 12, 13, where the median, 3, was also a mode.)
15. The mean of 3, 8, 2, 5 is 4.5, not one of the values. The mean of 4, 0, 5 is 9 ÷ 3 = 3, not 9 ÷ 2 = 4.5. Five numbers with a mean of 8 add to 40.

```python
from statistics import median, mean
c1 = [7, 2, 6]
assert sum(c1) == 15 and mean(c1) == 5 and 5 not in c1
c2 = [2, 9, 5, 8]
assert mean(c2) == 6 and 6 not in c2 and 6 not in (sum(c2), len(c2), max(c2), median(c2), (2 + 9) / 2) and median(c2) == 6.5
c3 = [3, 8, 2, 5]
assert sum(c3) == 18 and mean(c3) == 4.5 and 4.5 not in c3 and median(c3) == 4 and 18 // 4 == 4 and 18 % 4 == 2
assert 4.5 not in (4, 5, 4.2, 0.5, 18, median(c3), (2 + 8) / 2)
c5 = [10, 4, 9, 15, 2]
assert mean(c5) == 8 and 8 not in c5 and 8 not in (sum(c5), sum(c5) / 4, median(c5), len(c5), (2 + 15) / 2) and sum(c5) / 4 == 10 and median(c5) == 9
c6 = [2, 0, 7, 1, 5]
assert mean(c6) == 3 and 3 not in c6 and sum(c6) / 4 == 3.75 and 3 not in (sum(c6), len(c6), median(c6), (0 + 7) / 2) and median(c6) == 2
c7 = [3, 9, 8, 12, 2, 8]
assert sum(c7) == 42 and mean(c7) == 7 and sum(c7) / 12 != 7 and median(c7) == 8 and len(c7) not in c7
c8 = [1, 2, 3, 5, 9]
assert mean(c8) == 4 and 4 not in c8 and median(c8) == 3 and (0 + 10) / 2 == 5
assert sum(4 - v for v in c8 if v < 4) == 6 == sum(v - 4 for v in c8 if v > 4) and 6 not in c8 and 6 not in (2, 5 + 9, 1, 5, 3)
assert sum(v - 3 for v in c8) > 0 and sum(v - 5 for v in c8) < 0
c10 = [12, 18, 13, 15]
assert sum(c10) == 58 and mean(c10 + [22]) == 16 and 22 not in c10 and 22 not in (16, 80, mean(c10), 4 * 16 - 58, 58) and mean(c10) == 14.5
assert (4 * 18 + 28) / 5 == 20 and 20 not in (18, 28, (18 + 28) / 2, 100 / 4, 100, 18 + 28, 72)
b12, a12 = [3, 4, 8], [5, 6, 10]
assert a12 == [v + 2 for v in b12] and mean(b12) == 5 and mean(a12) == 7 and mean(a12) != 2 * mean(b12)
c13 = [3, 5, 7, 9]
assert mean(c13) == 6 and len(set(c13)) > 1 and min(c13) >= 1 and max(c13) <= 10
from statistics import multimode
c14 = [1, 2, 2, 3, 4, 11, 12]
assert sum(c14) == 35 and mean(c14) == 5 and median(c14) == 3 and 5 not in c14 and 5 not in (35, len(c14), (1 + 12) / 2) and multimode(c14) == [2] and sum(v < 5 for v in c14) == 5
assert mean([4, 0, 5]) == 3 and (4 + 0 + 5) / 2 == 4.5 and 5 * 8 == 40
```
