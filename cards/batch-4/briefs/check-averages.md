# Brief: check-averages (Level Check)

| | |
|---|---|
| Title | Level Check: Averages and spread |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST01 |
| Unit | Averages and spread. Lessons: `median-mode-and-range`, `the-mean`, `choosing-an-average`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `makeDotPlot`, `stats` and helpers from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 4 and 6 surface the target misconceptions. The run chooses the data, which is made up and must differ from the data in the three lessons.

## Questions
1. `from: median-mode-and-range`. Seven values out of order. Type the median. Plan for the middle of the list as given.
2. `from: the-mean`. Five values. Type the mean.
3. `from: choosing-an-average`. A dot plot with one value far from the rest. Tap the outlier.
4. `from: the-mean`. Goals in six games, one of them 0. Type the mean. Plan for dividing by 5.
5. `from: median-mode-and-range`. A dot plot. Type the mode and the range (two boxes).
6. `from: choosing-an-average`. Choices: house prices in a street, one far higher than the rest. Which average best describes a typical house? The median (right).
7. `from: median-mode-and-range`. Eight values in order. Type the median. Plan for one of the two middle values.
8. `from: the-mean`. The mean of four numbers is given, and three of them. Type the fourth.
9. `from: choosing-an-average`. A much larger value joins a data set. Three picks: the mean, the median and the range each go up, stay about the same or go down.

## Numbers
Chosen by the build run on 29 Dec 2026. All data is made up, and no data set is one used in the three lessons.

1. Minutes seven students read for last night, as given: 34, 21, 59, 38, 30, 12, 27. Answer: median 30. Wrong: 38 (the middle of the list as given), 27 or 34 (next to the middle), 4 (the place), 7 (the count), 35.5 (halfway between the ends), 47 (the range), 31.57 (the mean). (numbers changed by the run: with 45 as the largest value the mean, 29.57, rounded to the answer)
2. Kilometres Zoe cycled on five days: 12, 5, 16, 8, 4. Answer: mean 9. Wrong: 45 (total), 8 (median), 5 (count), 10 (halfway between the ends), 11.25 (÷ 4).
3. Glasses of water eight students drank yesterday: 4, 5, 5, 6, 7, 7, 7, 16. Answer: tap 16. Wrong: 7 (the tallest stack), 4 (the smallest), 5, 6.
4. Goals in six futsal games: 5, 0, 2, 9, 1, 7. Answer: mean 4. Wrong: 4.8 (÷ 5, leaving out the game with 0), 24 (total), 6 (count), 3.5 (median), 4.5 (halfway between the ends).
5. Points ten players scored in a basketball game: 2, 3, 3, 5, 6, 8, 8, 8, 8, 11. Answer: mode 8, range 9. Wrong mode: 4 (the height of the stack), 7 (median), 11 (largest). Wrong range: 11 (largest), 10 (numbers on the line, and the count), 13 (largest + smallest), the two answers swapped.
6. House prices in a street, in thousands of dollars: 420, 450, 460, 480, 500, 510, 960. Mean $540,000, median $480,000. Answer: the median. Wrong: the mean; the highest price, $960,000.
7. A cricketer's runs in eight innings, in order: 4, 7, 11, 13, 19, 21, 26, 38. Answer: median 16. Wrong: 13 or 19 (one of the two middle values), 32 (their sum), 6 (the gap), 3 (half the gap), 4.5 (the place), 21 (halfway between the ends), 17.38 (the mean). (numbers changed by the run: with 30 as the largest value the mean, 16.375, rounded to the answer)
8. Four parcels have a mean mass of 10 kg. Three are 6 kg, 15 kg and 8 kg. Answer: 11 kg. Wrong: 10 (the mean), 40 (the total needed), 29 (the three so far), 1 (three lots of 10), 9.67 (the mean of the three), 14 or 13 (the mean add a count). (numbers changed by the run: with a mean of 9 and parcels of 5, 12 and 6, the mean add the count, 9 + 4, was the answer, 13)
9. Six dogs weigh 8, 9, 10, 10, 11 and 12 kg; then a dog of 66 kg joins. Mean 10 to 18 (up), median 10 to 10 (about the same), range 4 to 58 (up).

```python
from statistics import mean, median, multimode
q1 = [34, 21, 59, 38, 30, 12, 27]
assert median(q1) == 30 and q1[3] == 38 and 30 not in (q1[3], 4, len(q1), (12 + 59) / 2, max(q1) - min(q1), round(mean(q1))) and (12 + 59) / 2 == 35.5 and max(q1) - min(q1) == 47 and sorted(q1)[2:5] == [27, 30, 34]
q2 = [12, 5, 16, 8, 4]
assert sum(q2) == 45 and mean(q2) == 9 and 9 not in q2 and 9 not in (45, median(q2), len(q2), (4 + 16) / 2, 45 / 4) and median(q2) == 8
q3 = [4, 5, 5, 6, 7, 7, 7, 16]
assert max(q3) == 16 and sorted(q3)[-2] == 7 and 16 - 7 == 9 and multimode(q3) == [7] and q3.count(16) == 1 and max(b - a for a, b in zip(sorted(q3)[:-1], sorted(q3)[1:-1])) == 1
q4 = [5, 0, 2, 9, 1, 7]
assert sum(q4) == 24 and mean(q4) == 4 and 4 not in q4 and 24 / 5 == 4.8 and 4 not in (24, len(q4), median(q4), (0 + 9) / 2, 24 / 5) and median(q4) == 3.5
q5 = [2, 3, 3, 5, 6, 8, 8, 8, 8, 11]
assert multimode(q5) == [8] and q5.count(8) == 4 and max(q5) - min(q5) == 9 and median(q5) == 7 and 8 not in (4, median(q5), max(q5)) and 9 not in (max(q5), len(q5), 11 - 2 + 1, 11 + 2, median(q5))
q6 = [420, 450, 460, 480, 500, 510, 960]
assert mean(q6) == 540 and median(q6) == 480 and sum(v < 540 for v in q6) == 6 and len({540, 480, 960}) == 3
q7 = [4, 7, 11, 13, 19, 21, 26, 38]
assert q7 == sorted(q7) and median(q7) == 16 and 16 not in q7 and 16 not in (13, 19, 13 + 19, 19 - 13, (19 - 13) / 2, 4.5, (4 + 38) / 2, round(mean(q7))) and (4 + 38) / 2 == 21
q8 = [6, 15, 8]
assert 4 * 10 == 40 and sum(q8) == 29 and 40 - 29 == 11 and mean(q8 + [11]) == 10 and 11 not in q8 and 11 not in (10, 40, 29, 3 * 10 - 29, round(mean(q8), 2), 10 + 4, 10 + 3) and (29 + 10) / 4 == 9.75 and round(mean(q8), 2) == 9.67
q9 = [8, 9, 10, 10, 11, 12]
r9 = q9 + [66]
assert mean(q9) == 10 and median(q9) == 10 and max(q9) - min(q9) == 4 and sum(q9) == 60
assert mean(r9) == 18 and median(r9) == 10 and max(r9) - min(r9) == 58 and sum(r9) == 126
# none of these data sets is one used in the three lessons
used = [[161, 149, 170, 152, 158, 163, 155], [9, 22, 14, 31, 27, 18, 12, 25, 16], [3, 5, 8, 10, 14, 15, 19, 27], [3, 5, 5, 7, 8, 8, 10], [24, 31, 19, 27, 35, 22, 29],
        [12, 12, 12, 13, 13, 15, 18, 19, 19, 20, 21], [4, 6, 7, 9, 12], [7, 2, 6], [2, 9, 5, 8], [3, 8, 2, 5], [10, 4, 9, 15, 2], [2, 0, 7, 1, 5], [3, 9, 8, 12, 2, 8], [1, 2, 3, 5, 9],
        [12, 18, 13, 15], [1, 2, 2, 3, 4, 11, 12], [5, 10, 10, 15, 15, 20, 30], [1, 8, 9, 9, 10, 10, 11, 12], [3, 1, 8, 2, 6, 40], [24, 25, 26, 26, 27, 28, 96],
        [19, 22, 84, 20, 24, 18, 23], [11, 11, 12, 12, 13, 13, 68], [50, 55, 55, 60, 60, 65, 250], [16, 18, 5, 14, 19, 18]]
assert all(sorted(q) not in [sorted(u) for u in used] for q in (q1, q2, q3, q4, q5, q6, q7, q8, r9))
```
