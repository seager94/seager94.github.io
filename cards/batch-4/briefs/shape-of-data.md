# Brief: shape-of-data

| | |
|---|---|
| Title | The shape of a distribution |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST02 ("describe and compare the distribution of data, commenting on the shape, centre and spread including outliers"), elaborations 2 (compare groups with dot plots; describe symmetry or skewness), 3 (link clusters, gaps, symmetry and skewness to the mode, range and median; "positive skew", "negative skew", "symmetric", "bi-modal"; where the median and mean sit) and 4 (the median and mean are similar for symmetric distributions and different for skewed ones). SA: "Data can be organised and represented in different ways to inform, justify and persuade conclusions". |
| Unit | Displaying and comparing data, lesson 2 of 3 |
| Copy from | `median-mode-and-range` (`makeDotPlot` with two plots on one scale, `stats`); `choosing-an-average` (the dot that can be dragged, with mean and median markers); `stem-and-leaf-plots` (`stemPic`). |
| New components | `makeDotPlot` gains an outline option: a smooth curve drawn over the tops of the stacks, to show the shape. Several dots can be made draggable at once. |
| Target misconception | Reading a display one value at a time (the tallest stack, the largest value) and not as a whole distribution (Konold and Pollatsek 2002). Also naming a skew by where the values bunch instead of where the tail points. |
| Terms | `distribution`, `symmetric`, `skewed`, `bi-modal`, `outlier`, `median`, `mean` |
| Not in this lesson | Histograms and box plots (Year 9 and 10). Measures of spread other than the range. |

Scored cards: 13. Bridges: 2. Two-part: cards 7, 12.

All data is made up and the first card says so.

## Cards

Section "Seeing the whole shape"
1. Hook: three dot plots and one description ("most values are low, and a few are much higher"). Choices: which plot fits?
2. Match three dot plots to symmetric, skewed and bi-modal.
3. Choices: a dot plot with a tail stretching to the right. It is positively skewed (right); negatively skewed; symmetric. Feedback for "negatively skewed": the skew is named by the tail, not by where the dots bunch.
4. `[B]` Look at the whole **distribution**: where the values bunch, how far they spread, and whether there is a tail. A tail to the right is a positive skew. A tail to the left is a negative skew.

Section "Shape and the averages"
5. Choices: a symmetric dot plot. Its mean and median are about the same (right); the mean is much greater; the median is much greater.
6. Choices: a positively skewed dot plot. The mean is greater than the median (right); less than the median; the same.
7. `[2P]` A symmetric dot plot with three dots that can be dragged. Part 1: drag them to the right to make a tail, then choose which marker moved further: the mean (right) or the median. Part 2, choices: so in a positively skewed distribution the mean is greater than the median (right); less; the same.
8. Choices: the heights of a Year 1 class and their parents on one dot plot give two peaks. Why? Two different groups are mixed (right); the data was measured wrongly; the plot is skewed.
9. `[B]` **Symmetric**: the mean and median are close. **Skewed**: the mean is pulled towards the tail. Two peaks (**bi-modal**) often mean two groups.

Section "Comparing two groups"
10. Choices: two dot plots on one scale (travel time to school by bus and by bike). Which group has the greater median?
11. Choices: which group's times are more spread out?
12. `[2P]` A dot plot with a cluster, a gap and a second small cluster. Part 1: tap the gap. Part 2, choices: which story could explain the gap? One that fits the context (right) and two that do not.
13. Choices: three sentences comparing the two groups in card 10. Which is the best summary? One that compares centre and spread (right); one that reports a single largest value; one that only names the tallest stack. This card surfaces the target misconception.
14. Choose all that apply: which of these show the shape of the data and keep every value? A dot plot and a stem-and-leaf plot (right); the mean; the range.
15. Claims. "A plot with a long tail to the right is negatively skewed, because most of the dots are on the left" (disagree). "In a symmetric distribution the mean and the median are close" (agree). "To compare two groups, compare their largest values" (disagree).

## Finish
- Describe a distribution by its shape, its centre and its spread.
- Symmetric, positively skewed, negatively skewed, bi-modal.
- The mean is pulled towards a tail; the median is not.
- Compare two groups by centre and spread, not by single values.

## Numbers
All data is made up. Chosen by the run of 29 Dec 2026. Every card except 1, 2 and 15 is a choice card, so "wrong" below names the reasoning each wrong choice stands for.

1. Goals scored by the 12 players of three teams, on a line from 0 to 10. Team A 2, 3, 4, 4, 5, 5, 5, 5, 6, 6, 7, 8 (symmetric). Team B 1, 4, 6, 7, 8, 8, 8, 9, 9, 9, 9, 10 (most values high, a tail to the left). Team C 0, 1, 1, 1, 1, 2, 2, 2, 3, 4, 6, 9 (most values low, a few much higher). Answer Team C (shown third). Wrong: Team B (the mirror image), Team A.
2. Quiz scores out of 10 for three classes of 12. Plot A 1, 2, 2, 2, 2, 3, 3, 7, 8, 8, 8, 9 (bi-modal, and its two bunches do not mirror each other). Plot B 3, 4, 5, 5, 6, 6, 6, 6, 7, 7, 8, 9 (symmetric, one peak). Plot C 2, 5, 7, 8, 8, 9, 9, 9, 10, 10, 10, 10 (skewed). Answer: A bi-modal, B symmetric, C skewed.
3. Pets in 16 homes: 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 6, 9. The tail points right. Answer positively skewed (shown second). Wrong: negatively skewed (named by where the dots bunch), symmetric.
5. Hours of sleep for 16 students: 5, 6, 6, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9, 10, 10, 11. Mean 8, median 8. Answer: about the same (shown third).
6. Hours of video games for 13 students: 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 6, 9, 14. Mean 52 / 13 = 4, median 3. Answer: the mean is greater than the median (shown second).
7. Fixed dots 3, 4, 4, 5, 5, 5 and three blue dots that start at 6, 6, 7 (symmetric, mean 5, median 5) on a line from 1 to 15. The blue dots move between 6 and 15, so the median stays 5 wherever they go, and the choices open once all three are at 9 or more and at three different places (so that they make a tail, not a second stack). Shown answer 10, 12, 14: mean 62 / 9 = 6.9, median 5. Part 1 answer: the mean (shown second of two). Part 2 answer: greater than the median (shown second).
8. Heights to the nearest 5 cm, on a line from 100 to 190. Year 1 students 110, 115, 115, 120, 120, 120, 125, 125, 130. Parents 155, 160, 165, 165, 170, 170, 170, 175, 180, 185. Answer: two different groups are mixed (shown third).
10. Travel time to school to the nearest 5 minutes, 11 students in each group. Bike 5, 10, 10, 15, 15, 15, 20, 20, 25, 35, 40 (median 15, range 35). Bus 20, 25, 25, 25, 30, 30, 30, 30, 35, 35, 35 (median 30, range 15). Answer Bus (shown second). Wrong: Bike (it has the largest value, 40).
11. Same plots. Answer Bike, range 35 against 15 (shown first: the one card with the right choice first). Wrong: Bus (taller stacks), the same.
12. Minutes to finish a 2 km fun run, 17 students, on a line from 9 to 22: 9, 10, 10, 11, 11, 11, 12, 12, 12, 12, 13, 13, 14, then 20, 21, 21, 22. Part 1: any of 15, 16, 17, 18, 19 (no dots). Part 2: most ran and a few walked, 13 against 4 (shown third). Wrong: half ran and half walked, everyone ran at about the same pace.
13. The plots of card 10. Answer: the sentence with both medians (30 and 15) and both ranges (15 and 35), shown second. Wrong: the single largest value (40, by bike), the tallest stack (4 dots at 30 for the bus).
14. Answer: a dot plot and a stem-and-leaf plot. The Why? panel shows 12 quiz scores out of 40 as a stem-and-leaf plot: 12, 15, 18, 21, 23, 24, 24, 26, 27, 29, 33, 38 (mean 290 / 12, about 24.2; range 26).
15. Claims: a tail to the right is a positive skew (disagree with the claim); in a symmetric distribution the mean and median are close (agree); comparing largest values (disagree: in card 10 the bike has the largest value and the lower median).

```python
def med(a):
    a = sorted(a); n = len(a)
    return a[n // 2] if n % 2 else (a[n // 2 - 1] + a[n // 2]) / 2
mean = lambda a: sum(a) / len(a)
mirror = lambda a, c: sorted(2 * c - v for v in a)
skew = lambda a: sum((v - mean(a)) ** 3 for v in a)
peaks = lambda a: [v for v in set(a) if a.count(v) > a.count(v - 1) and a.count(v) > a.count(v + 1) and a.count(v) >= 3]
# 1
a1 = [2, 3, 4, 4, 5, 5, 5, 5, 6, 6, 7, 8]
b1 = [1, 4, 6, 7, 8, 8, 8, 9, 9, 9, 9, 10]
c1 = [0, 1, 1, 1, 1, 2, 2, 2, 3, 4, 6, 9]
assert mirror(a1, 5) == a1 and mirror(c1, 5) == b1 and skew(c1) > 0 > skew(b1) and len(a1) == len(b1) == len(c1) == 12
assert sum(v <= 2 for v in c1) == 8 and sum(v >= 6 for v in c1) == 2
# 2
a2 = [1, 2, 2, 2, 2, 3, 3, 7, 8, 8, 8, 9]
b2 = [3, 4, 5, 5, 6, 6, 6, 6, 7, 7, 8, 9]
c2 = [2, 5, 7, 8, 8, 9, 9, 9, 10, 10, 10, 10]
assert sorted(peaks(a2)) == [2, 8] and mirror(a2, 5) != a2 and mirror(b2, 6) == b2 and peaks(b2) == [6] and skew(c2) < 0 and not any(4 <= v <= 6 for v in a2) and b2 != a1
# 3
d3 = [0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 6, 9]
assert skew(d3) > 0 and max(d3) - med(d3) > med(d3) - min(d3) and len(d3) == 16
# 5
d5 = [5, 6, 6, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9, 10, 10, 11]
assert mirror(d5, 8) == d5 and mean(d5) == 8 and med(d5) == 8
# 6
d6 = [1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 6, 9, 14]
assert sum(d6) == 52 and mean(d6) == 4 and med(d6) == 3 and skew(d6) > 0
# 7
f7, own7, far7 = [3, 4, 4, 5, 5, 5], [6, 6, 7], [10, 12, 14]
assert mirror(f7 + own7, 5) == sorted(f7 + own7) and mean(f7 + own7) == 5 and med(f7 + own7) == 5
assert all(med(f7 + [x, y, z]) == 5 for x in range(6, 16) for y in range(6, 16) for z in range(6, 16))
assert sum(f7 + far7) == 62 and round(mean(f7 + far7), 1) == 6.9 and mean(f7 + [9, 9, 9]) > 5.5
# 8
kids, parents = [110, 115, 115, 120, 120, 120, 125, 125, 130], [155, 160, 165, 165, 170, 170, 170, 175, 180, 185]
assert sorted(peaks([v // 5 for v in kids + parents])) == [24, 34] and max(kids) < min(parents) - 20
# 10, 11, 13
bike = [5, 10, 10, 15, 15, 15, 20, 20, 25, 35, 40]
bus = [20, 25, 25, 25, 30, 30, 30, 30, 35, 35, 35]
assert len(bike) == len(bus) == 11 and med(bus) == 30 > med(bike) == 15 and max(bike) > max(bus)
assert max(bike) - min(bike) == 35 > max(bus) - min(bus) == 15
assert max(bus.count(v) for v in bus) == 4 > max(bike.count(v) for v in bike) and bus.count(30) == 4 and max(bike) == 40
# 12
run = [9, 10, 10, 11, 11, 11, 12, 12, 12, 12, 13, 13, 14, 20, 21, 21, 22]
assert [v for v in range(9, 23) if v not in run] == [15, 16, 17, 18, 19] and sum(v < 15 for v in run) == 13 and sum(v > 19 for v in run) == 4
# 14
q14 = [12, 15, 18, 21, 23, 24, 24, 26, 27, 29, 33, 38]
assert sum(q14) == 290 and round(mean(q14), 1) == 24.2 and max(q14) - min(q14) == 26
```
