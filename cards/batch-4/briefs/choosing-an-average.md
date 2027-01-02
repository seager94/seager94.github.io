# Brief: choosing-an-average

| | |
|---|---|
| Title | Outliers and choosing an average |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST01 ("make and justify decisions about which measures of central tendency provide useful insights"), elaborations 2 (how outliers may affect summary statistics) and 4 (measurements from a science experiment; identifying anomalies); AC9M7ST02, elaboration 5 (the mean and median with and without extremes; what might count as an unexpected or extreme value). SA: "Variation in data can be measured and used to describe and compare data sets". |
| Unit | Averages and spread, lesson 3 of 3 |
| Copy from | `median-mode-and-range` (`makeDotPlot`, `stats`); `the-mean` (`makeBalance`). |
| New components | `makeDotPlot` gains one dot the student can drag along the line, with markers for the mean and the median that move as it is dragged. |
| Target misconception | Treating the mean as the right average for every data set, and deleting any unusual value without asking where it came from (Mokros and Russell 1995, on which average represents a data set). |
| Terms | `outlier`, `mean`, `median`, `mode`, `range` |
| Not in this lesson | A rule for deciding what is an outlier (the 1.5 × IQR rule is Year 10). Here an outlier is a value that stands well apart from the rest. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so.

## Cards

Section "One unusual value"
1. Hook: a dot plot of weekly pocket money for seven friends. Drag the largest dot far to the right. Choices: which marker moved a long way? The mean (right); the median; both the same.
2. A dot plot with one value far from the rest. Tap the outlier.
3. `[2P]` A data set with one very large value. Part 1: type the mean. Part 2: type the mean without that value.
4. `[B]` An **outlier** is a value far from the rest. It pulls the mean towards it. The median hardly moves.

Section "Which average fits?"
5. Choices: pay at a small business where the owner earns far more than the six workers. Which average best describes a typical worker's pay? The median (right); the mean; the range. This card surfaces the target misconception.
6. Choices: test scores with no extreme values. The mean and the median are almost the same here (right); the mean is much higher; the median is much higher.
7. Choices: a canteen records which size of drink was sold most. That is the mode (right); the mean; the median.
8. `[2P]` Reaction times from a science experiment, in hundredths of a second, with one trial many times longer than the rest. Part 1: tap the unusual value. Part 2, choices: what should be done with it? Check how it was measured, and report the results with and without it (right); always delete it; keep it and say nothing.
9. `[B]` Choose the measure that fits the data and the question: the mean when there are no extreme values, the median when there are, the mode for the most common value.

Section "What an outlier changes"
10. A much larger value joins a data set. Three picks, each up, about the same or down: the mean (up); the median (about the same); the range (up).
11. Choices: two groups' times as two dot plots, one with an outlier. Using the medians, which group is typically faster?
12. Choices: an advertisement says "our average pay is" a large amount. The data is shown, with one very high value. Which summary is fairer? The median (right, with its value); the mean; the highest value.
13. A data set with one very small value. Type the mean. Then the win line gives the mean without it.
14. Choices: a class records heights in centimetres and one entry is ten times the size of the others. It is most likely a recording error to check and correct (right); a real outlier to report; the mode.
15. Claims. "The mean is always the best average to report" (disagree). "An outlier changes the mean more than it changes the median" (agree). "An unusual value should always be deleted" (disagree).

## Finish
- An outlier pulls the mean towards it and hardly moves the median.
- Mean for data with no extreme values; median when there are some; mode for the most common value.
- Ask where an unusual value came from before deciding what to do with it.
- Say which average you used.

## Numbers
Chosen by the build run on 29 Dec 2026. All data is made up.

1. Weekly pocket money of seven friends: $5, $10, $10, $15, $15, $20, $30, on a line from $0 to $100 in $5 steps. Mean $15, median $15. The largest dot is dragged right; at $100 the mean is $25 and the median is still $15. Answer: the mean. Wrong: the median; both the same.
2. Books read by eight students last term: 1, 8, 9, 9, 10, 10, 11, 12. Answer: tap 1. Wrong: 12 (the largest), 8 (the smallest of the group), 9 or 10 (a stack of two), any other dot. (numbers changed by the run: the outlier was the largest value on both tap cards, 2 and 8, so tapping the biggest was always right; here it is now the smallest)
3. Photos taken by six friends: 3, 1, 8, 2, 6, 40. Part 1: mean 10. Wrong: 60 (total), 12 (÷ 5), 6 (count), 4.5 (median), 4 (left the 40 out). Part 2: mean without 40 is 4. Wrong: 20 (total), 10 (unchanged), 12 (60 ÷ 5), 5 (count), 3 (median), 3.33 (20 ÷ 6).
5. Pay for an hour at a bakery: workers $24, $25, $26, $26, $27, $28 and the owner $96. Mean $36, median $26, range $72. Answer: the median. Wrong: the mean; the range.
6. Ten test scores out of 20: 11, 12, 13, 14, 14, 15, 16, 16, 17, 18. Mean 14.6, median 14.5. Answer: almost the same. Wrong: the mean is much higher; the median is much higher.
7. Drinks sold in a day: small 14, medium 31, large 9. Answer: the mode. Wrong: the mean; the median.
8. Reaction times (tapping a screen when it flashes) in hundredths of a second: 19, 22, 84, 20, 24, 18, 23. Part 1: tap 84. Wrong: 24 (the longest of the rest), 18 (the shortest), any other. Part 2: check how it was measured and report with and without it (mean 30 with it, 21 without). Wrong: always delete it; keep it and say nothing.
10. Ages at a party: 11, 11, 12, 12, 13, 13, then a grandmother aged 68 joins. Mean 12 to 20 (up), median 12 to 12 (about the same), range 2 to 57 (up).
11. Times for 100 m in seconds. Group A: 13, 17, 17, 18, 19, 20, 22 (median 18, mean 18; it has the fastest single time, so picking the group with the fastest runner fails. Numbers changed by the run for that reason). Group B: 14, 15, 15, 16, 16, 17, 33 (median 16, mean 18). Answer: Group B. Wrong: Group A (judging by the 33, by the fastest runner, or taking the larger median as better); the same (the means are equal).
12. Pay for a year in thousands of dollars: 50, 55, 55, 60, 60, 65, 250. The advertisement says $85,000 (the mean). Median $60,000. Answer: the median. Wrong: the mean; the highest value, $250,000.
13. Quiz scores out of 20: 16, 18, 5, 14, 19, 18. Answer: mean 15. The win line gives the mean without the 5, 17. Wrong: 17 (left the 5 out), 90 (total), 18 (÷ 5), 6 (count), 12 (halfway between 5 and 19).
14. Heights in cm: 152, 148, 160, 1550, 157, 149. 1550 is ten times 155. Answer: a recording error. Wrong: a real outlier to report; the mode.

```python
from statistics import mean, median, multimode
c1 = [5, 10, 10, 15, 15, 20, 30]
assert mean(c1) == 15 and median(c1) == 15 and all(v % 5 == 0 for v in c1)
d1 = c1[:-1] + [100]
assert mean(d1) == 25 and median(d1) == 15 and mean(d1) > sorted(d1)[-2] and (100 - 30) / 7 == 10
c2 = [1, 8, 9, 9, 10, 10, 11, 12]
assert min(c2) == 1 and sorted(c2)[1] == 8 and 8 - 1 == 7 and max(b - a for a, b in zip(sorted(c2)[1:], sorted(c2)[2:])) == 1 and c2.count(1) == 1 and max(c2) != 1
c3 = [3, 1, 8, 2, 6, 40]
assert sum(c3) == 60 and mean(c3) == 10 and 10 not in c3 and 10 not in (60, 60 / 5, len(c3), median(c3), 4) and median(c3) == 4.5
r3 = [v for v in c3 if v != 40]
assert sum(r3) == 20 and mean(r3) == 4 and 4 not in c3 and 4 not in (20, 10, 60 / 5, len(r3), median(r3), round(20 / 6, 2)) and median(r3) == 3
c5 = [24, 25, 26, 26, 27, 28, 96]
assert mean(c5[:-1]) == 26 and median(c5[:-1]) == 26 
assert sum(c1[:-1]) == 75 and (75 + 65) / 7 == 20 and (75 + 70) / 7 > 20 == max(c1[:-1])
assert mean(c5) == 36 and median(c5) == 26 and max(c5) - min(c5) == 72 and mean(c5) > sorted(c5)[-2] and len({36, 26, 72}) == 3
c6 = [11, 12, 13, 14, 14, 15, 16, 16, 17, 18]
assert sum(c6) == 146 and mean(c6) == 14.6 and median(c6) == 14.5 and abs(mean(c6) - median(c6)) < 0.5
c7 = {'small': 14, 'medium': 31, 'large': 9}
assert max(c7, key=c7.get) == 'medium' and sum(c7.values()) == 54
c8 = [19, 22, 84, 20, 24, 18, 23]
r8 = [v for v in c8 if v != 84]
assert mean(c8) == 30 and mean(r8) == 21 and 84 == 4 * 21 and max(r8) == 24 and min(r8) == 18 and 84 - 24 == 60 and sum(v < 30 for v in c8) == 6
c10 = [11, 11, 12, 12, 13, 13]
d10 = c10 + [68]
assert mean(c10) == 12 and median(c10) == 12 and max(c10) - min(c10) == 2 and sum(c10) == 72
assert mean(d10) == 20 and median(d10) == 12 and max(d10) - min(d10) == 57 and sum(d10) == 140
a11, b11 = [13, 17, 17, 18, 19, 20, 22], [14, 15, 15, 16, 16, 17, 33]
assert median(a11) == 18 and median(b11) == 16 and mean(a11) == mean(b11) == 18 and median(b11) < median(a11)
assert min(a11) < min(b11) and max(b11) > max(a11) and sorted(b11)[-2] == 17 and sum(a11) == sum(b11) == 126
c12 = [50, 55, 55, 60, 60, 65, 250]
assert mean(c12) == 85 and median(c12) == 60 and sum(v < 85 for v in c12) == 6 and len({85, 60, 250}) == 3
c13 = [16, 18, 5, 14, 19, 18]
r13 = [v for v in c13 if v != 5]
assert sum(c13) == 90 and mean(c13) == 15 and 15 not in c13 and 15 not in (mean(r13), 90, 90 / 5, len(c13), (5 + 19) / 2, median(c13), 20)
assert mean(r13) == 17 and 17 not in c13 and median(c13) == 17 and sum(v > 15 for v in c13) == 4
c14 = [152, 148, 160, 1550, 157, 149]
assert 1550 == 10 * 155 and c14.count(1550) == 1 and 1550 / 100 == 15.5 and multimode(c14) == c14
answers = ['mean', 1, 10, 'median', 'same', 'mode', 84, 'up-same-up', 'B', 'median', 15, 'error']
assert all(a != b for a, b in zip(answers, answers[1:]))
```
