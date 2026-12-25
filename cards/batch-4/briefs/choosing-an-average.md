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
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
