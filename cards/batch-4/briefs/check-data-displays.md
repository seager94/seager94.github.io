# Brief: check-data-displays (Level Check)

| | |
|---|---|
| Title | Level Check: Displaying and comparing data |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST02, AC9M7ST03 |
| Unit | Displaying and comparing data. Lessons: `stem-and-leaf-plots`, `shape-of-data`, `investigating-with-data`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `stemPic`, `makeDotPlot`, `stats` and helpers from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 2, 3 and 8 surface the target misconceptions. The run chooses the data, which is made up and must differ from the data in the three lessons.

## Questions
1. `from: stem-and-leaf-plots`. A plot with its key and one leaf highlighted. Type the value.
2. `from: shape-of-data`. Choices: a dot plot with a tail to the left. It is negatively skewed (right); positively skewed; symmetric.
3. `from: investigating-with-data`. Choices: two dot plots and three conclusions. Which is best supported? The one that compares medians and notes the overlap (right).
4. `from: stem-and-leaf-plots`. A plot with an odd number of values. Type the median.
5. `from: shape-of-data`. Choices: a positively skewed dot plot. The mean is greater than the median (right).
6. `from: stem-and-leaf-plots`. A back-to-back plot. Choices: which group has the greater range?
7. `from: shape-of-data`. Match three dot plots to symmetric, skewed and bi-modal.
8. `from: stem-and-leaf-plots`. A plot whose key uses a decimal point. Type the highlighted value. Plan for the value without the point.
9. `from: investigating-with-data`. Choose all that apply: which changes would improve an investigation that compares two groups?

## Numbers
The run chooses the data and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.

All data is made up, and none of it is used in the three lessons.

1. Points scored by a basketball team in 11 games: 43, 47, 51, 52, 56, 58, 58, 60, 63, 65, 69, on stems 4, 5, 6. The ringed leaf is the 6 on the 5 row. Answer 56. Wrong: 6 (the leaf), 5 (the stem), 65 (stem and leaf swapped; also a value on the plot), 11 (added), 30 (multiplied).
2. Free throws made out of 12 by 15 players: 4, 7, 9, 10, 10, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12. The tail is on the left. Answer: negatively skewed. Wrong: positively skewed (named by where the dots bunch), symmetric.
3. Heights in cm of 11 seedlings grown without fertiliser: 8, 9, 10, 10, 11, 11, 12, 12, 13, 14, 19; and 11 grown with it: 10, 11, 12, 13, 13, 14, 14, 15, 15, 16, 17. Medians 11 and 14. Answer: the conclusion with both medians and the overlap. Wrong: the single tallest seedling (19 cm, without fertiliser, so the single value points the other way); "every seedling with fertiliser was taller".
4. Laps swum by 11 students: 23, 26, 28, 29, 31, 34, 35, 37, 39, 40, 42, on stems 2, 3, 4. Answer 34 (the 6th). Wrong: 4 (the leaf alone), 31 (the 5th), 35 (the 7th, and the middle leaf of the middle row), 33 (the mean, 33.1, rounded), 32.5 (halfway from 23 to 42), 6 (the position), 11 (the count).
5. Books read in the holidays by 13 students: 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 4, 7, 11. Median 2, mean 3. Answer: the mean is greater than the median.
6. Runs in nine innings. Ava (left): 18, 21, 24, 25, 29, 32, 36, 40, 47, range 29. Ben (right): 6, 13, 15, 22, 27, 28, 31, 35, 43, range 37. Answer: Ben. Ava has the highest score, so comparing the highest scores gives the wrong player; so does comparing the leaves without their stems (9 − 0 against 8 − 1).
7. Three dot plots on a line from 0 to 10, 12 values each. Plot A: 3, 3, 3, 4, 4, 4, 4, 5, 5, 6, 8, 10 (skewed). Plot B: 1, 2, 2, 2, 2, 3, 3, 8, 9, 9, 9, 10 (bi-modal, and not symmetric: the low bunch is bigger and further from the middle). Plot C: 2, 4, 5, 5, 6, 6, 6, 6, 7, 7, 8, 10 (symmetric, one peak).
8. Long jumps in metres by ten students: 2.6, 2.9, 3.1, 3.4, 3.4, 3.7, 3.8, 4.0, 4.2, 4.5, on stems 2, 3, 4 with the key 2 | 6 means 2.6 m. The ringed leaf is the 7 on the 3 row. Answer 3.7. Wrong: 37 (no decimal point), 7 (the leaf), 3 (the stem), 0.7, 7.3 (swapped), 10 (added).
9. Choose all that apply, no numbers. Answer: more students in each year level; the same number of throws for everyone. Wrong: leaving out the students with the shortest throws; a lighter ball for one group.

```python
def median(v):
    v = sorted(v); n = len(v)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2
mean = lambda v: sum(v) / len(v)
rng = lambda v: max(v) - min(v)
# 1
G1 = [43, 47, 51, 52, 56, 58, 58, 60, 63, 65, 69]
row5 = [v % 10 for v in G1 if v // 10 == 5]
assert row5 == [1, 2, 6, 8, 8] and row5.count(6) == 1 and 5 * 10 + 6 == 56
assert 56 not in (6, 5, 65, 5 + 6, 5 * 6)
# 2: the tail is on the left, so the mean is below the median
D2 = [4, 7, 9, 10, 10, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12]
assert len(D2) == 15 and median(D2) == 11 and round(mean(D2), 1) == 10.4 and max(D2) - median(D2) < median(D2) - min(D2)
# 3
W3 = [8, 9, 10, 10, 11, 11, 12, 12, 13, 14, 19]; F3 = [10, 11, 12, 13, 13, 14, 14, 15, 15, 16, 17]
assert len(W3) == len(F3) == 11 and median(W3) == 11 and median(F3) == 14
assert max(W3) == 19 > max(F3) == 17 and min(F3) < max(W3) and sum(1 for w in W3 if w >= min(F3)) == 9
assert sum(1 for f in F3 if f > median(W3)) == 9
# 4
L4 = [23, 26, 28, 29, 31, 34, 35, 37, 39, 40, 42]
assert len(L4) == 11 and median(L4) == 34 == L4[5] and L4[4] == 31 and L4[6] == 35
mid = [v for v in L4 if v // 10 == 3]
assert mid[len(mid) // 2] == 35 and round(mean(L4)) == 33 and (23 + 42) / 2 == 32.5
assert 34 not in (4, 31, 35, 33, 32.5, 6, 11)
# 5
B5 = [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 4, 7, 11]
assert len(B5) == 13 and median(B5) == 2 and sum(B5) == 39 and mean(B5) == 3 and mean(B5) > median(B5)
# 6
A6 = [18, 21, 24, 25, 29, 32, 36, 40, 47]; B6 = [6, 13, 15, 22, 27, 28, 31, 35, 43]
assert len(A6) == len(B6) == 9 and rng(A6) == 29 and rng(B6) == 37 and rng(B6) > rng(A6)
assert max(A6) > max(B6)
la = [v % 10 for v in A6]; lb = [v % 10 for v in B6]
assert max(la) - min(la) == 9 > max(lb) - min(lb) == 7
# 7
PA = [3, 3, 3, 4, 4, 4, 4, 5, 5, 6, 8, 10]; PB = [1, 2, 2, 2, 2, 3, 3, 8, 9, 9, 9, 10]; PC = [2, 4, 5, 5, 6, 6, 6, 6, 7, 7, 8, 10]
assert len(PA) == len(PB) == len(PC) == 12
assert sorted(12 - v for v in PC) == PC and sorted(12 - v for v in PB) != PB and sorted(12 - v for v in PA) != PA
assert all(PB.count(v) == 0 for v in (4, 5, 6, 7)) and PB.count(2) == 4 and PB.count(9) == 3
assert max(PA) - median(PA) > median(PA) - min(PA) and mean(PA) > median(PA)
# 8
J8 = [26, 29, 31, 34, 34, 37, 38, 40, 42, 45]
row3 = [v % 10 for v in J8 if v // 10 == 3]
assert row3 == [1, 4, 4, 7, 8] and row3.count(7) == 1 and 37 / 10 == 3.7
assert 3.7 not in (37, 7, 3, 0.7, 7.3, 10)
```
