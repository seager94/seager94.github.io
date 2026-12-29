# Brief: stem-and-leaf-plots

| | |
|---|---|
| Title | Stem-and-leaf plots |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST02 (create numerical data displays including stem-and-leaf plots; determine the range, median and mode), elaborations 1 (an ordered stem-and-leaf plot of class heights in centimetres, with stems given) and 2 (split or back-to-back plots to compare groups). SA: "Data can be organised and represented in different ways to inform, justify and persuade conclusions". |
| Unit | Displaying and comparing data, lesson 1 of 3 |
| Copy from | `median-mode-and-range` (`makeCards`, `stats`); `makeOrder` in `backtracking`. |
| New components | `makeStem(host, o, ctx)`: a stem-and-leaf plot with its stems given and a key under it. Values wait in a tray; the student taps a value and then the stem it belongs to, and its leaf is added to that row. Leaves on a row can be put in order (tap two to swap). Options: a second group on the left for a back-to-back plot (its leaves read outwards from the stem), a decimal key, rows that can be tapped. `stemPic(o)`: the still version. Leaves are at least 28 px wide. |
| Target misconception | Writing the whole value as the leaf, leaving the leaves out of order, and reading a leaf without its stem or its key. No source claimed. |
| Terms | `stem-and-leaf plot`, `median`, `mode`, `range` |
| Not in this lesson | Describing shape (next lesson). Stems split in two. Histograms and box plots. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so. Use heights in centimetres with stems 14, 15 and 16 for the main data set.

## Cards

Section "Stems and leaves"
1. Hook: a plot of class heights that is nearly complete, and one more height to add. Tap its stem, then type its leaf. Plan for the whole value typed as the leaf.
2. A plot with its key. One leaf is highlighted. Type the value it stands for. Plan for the leaf alone.
3. `[2P]` `makeStem`. Part 1: place five values on the plot. Part 2: put the leaves on one row in order.
4. `[B]` A **stem-and-leaf plot** splits each value into a stem and a leaf (the last digit). The leaves are in order, and a key says how to read them: 15 | 7 means 157 cm.

Section "Reading the plot"
5. How many values are in the plot? Typed. Plan for the number of stems.
6. Type the range of the data in a plot.
7. A plot with an odd number of values. Type the median.
8. `[2P]` Part 1: type the mode (a value whose leaf repeats on one row). Part 2: how many students are taller than a stated height?
9. `[B]` An ordered plot keeps every value, so the range, the median and the mode can be read straight from it.

Section "Keys and two groups"
10. A plot of times in seconds whose key uses a decimal point (2 | 3 means 2.3 s). Type the highlighted value. Plan for the value without the decimal point. This card surfaces the target misconception.
11. A back-to-back plot of two classes. One leaf on the left side is highlighted. Type its value.
12. Choices: from the same back-to-back plot, which class has the greater median?
13. A plot with one mistake: a row whose leaves are out of order, or a leaf written as a whole value. Tap the row with the mistake.
14. Choices: a stem with no leaves is still written in the plot. Why? It shows the gap in the data (right); every stem must have a leaf; it is the key.
15. Claims. "In the plot, 16 | 2 5 means the single value 1625" (disagree). "You can find the median from an ordered stem-and-leaf plot without rewriting the data" (agree). "The number of stems tells you how many values there are" (disagree).

## Finish
- Stem: the leading digits. Leaf: the last digit.
- Leaves go in order, and the key says how to read a row.
- Every value is kept, so the range, median and mode can be read from the plot.
- A back-to-back plot compares two groups on the same stems.

## Numbers
All data is made up. Heights are in cm, with stems 14, 15 and 16 unless a line says otherwise. Chosen by the run of 29 Dec 2026.

1. Plot 146, 148, 149, 151, 153, 154, 157, 158, 160, 162, 165. New height 159: stem 15, leaf 9. Wrong: 159 (the whole value as the leaf), 15 (the stem), 59, 1 or 5 (a digit of the stem); stem 14 or 16. The leaf is the last digit of the height in the prompt, which cannot be avoided.
2. Plot 142, 145, 147, 147, 150, 153, 154, 156, 158, 159, 161, 164. The leaf 4 on stem 16 is highlighted. Answer 164. Wrong: 4 (the leaf alone), 16 (the stem), 20 (stem add leaf), 416 (leaf first), 1614 (the whole row).
3. On the plot, in the order collected: 156, 141, 163, 152. To place: 148, 159, 167, 151, 154. Part 1: each on its stem (14: 148; 15: 159, 151, 154; 16: 167). Part 2: the 15 row starts 6 2 and then the student's three leaves, so it is never in order; in order it is 1 2 4 6 9.
5. Plot 143, 149, 150, 152, 152, 155, 156, 158, 161, 164. Answer 10. Wrong: 3 (the stems), 13 (stems and leaves), 9 (152 counted once), 6 (the longest row).
6. Plot 143, 146, 147, 151, 153, 155, 155, 158, 160, 162, 169. Answer 169 - 143 = 26. Wrong: 6 (last leaf take first leaf, 9 - 3), 2 (the stems, 16 - 14), 25 (last stem add last leaf, 16 + 9), 169, 143, 312 (added), 11 (the count). (numbers changed by the run: the shortest was 144, and then 16 + 9, the last stem add its leaf, gave the answer, 25, as it does for any tallest height when the shortest is 144)
7. Plot 145, 148, 150, 152, 154, 156, 158, 159, 161, 163, 165, 166, 168 (13 values). Median 158 (the 7th). Wrong: 8 (the leaf alone), 7 (its place), 15 (the middle stem), 154 or 155 (the middle of the middle row), 156.5 (halfway between the ends), 13 (the count).
8. Plot 146, 146, 149, 152, 152, 152, 156, 157, 160, 164, 166, 168, 168 (13 values). Part 1: mode 152. Wrong: 2 (the leaf), 3 (how many times), 6 (the leaf written most often on the whole plot: 146, 146, 156, 166), 146 or 168 (twice each), 15. Part 2: taller than 152 cm: 7. Wrong: 10 (152 counted in), 5 (the 16 row only), 9 (every leaf more than 2), 3 (shorter than 152).
10. 20 m sprint times in seconds, stems 3, 4, 5, key 4 | 2 means 4.2 s: 3.6, 3.8, 3.9, 4.0, 4.2, 4.2, 4.5, 4.7, 5.1, 5.4. The leaf 4 on stem 5 is highlighted. Answer 5.4. Wrong: 54 (no decimal point), 4, 5, 0.4, 4.5 (the wrong way round), 9.
11. Quiz marks out of 50, stems 2, 3, 4. Class A (left): 21, 24, 26, 28, 30, 31, 37, 38, 39, 41, 49. Class B (right): 25, 29, 31, 34, 36, 38, 42, 44, 46. The outermost leaf on the left of stem 3 (9) is highlighted. Answer 39. Wrong: 93 (read left to right), 9, 3, 12. The key uses another row: 8 | 2 | 5 means 28 in Class A and 25 in Class B.
12. Same plot. Median of A is the 6th of 11: 31. Median of B is the 5th of 9: 36. Answer Class B. Class A has more students and the highest mark, so neither of those wrong reasons gives Class B; counting Class A's left side in reading order (the wrong end of each row) gives 38, and the middle leaf of its 3 row gives 37, so those give Class A too. (numbers changed by the run: Class A's 3 row was 0 2 3 5 7, and counting it from the wrong end gave 35, still below 36, so the wrong method gave the right class)
13. Stems 13 to 16: 13 | 8 9, 14 | 2 5 7 7, 15 | 0 6 3 8 9, 16 | 1 4. Answer: the 15 row (6 is written before 3). Wrong: the 14 row (a repeated leaf is allowed), the 13 or 16 row (a short row is allowed).
14. Stems 14 to 17: 143, 147, 160, 162, 165, 168, 171, 174; stem 15 has no leaves. Answer: it shows the gap in the data.
15. Claims: 16 | 2 5 is two values, 162 and 165 (disagree); the median can be read from an ordered plot (agree); the number of stems is not the number of values (disagree).

```python
stem = lambda v: v // 10
leaf = lambda v: v % 10
def med(a):
    a = sorted(a); n = len(a)
    return a[n // 2] if n % 2 else (a[n // 2 - 1] + a[n // 2]) / 2
# 1
d1 = [146, 148, 149, 151, 153, 154, 157, 158, 160, 162, 165]
assert stem(159) == 15 and leaf(159) == 9 and 159 not in d1 and max(v for v in d1 if stem(v) == 15) < 159
# 2
d2 = [142, 145, 147, 147, 150, 153, 154, 156, 158, 159, 161, 164]
assert 16 * 10 + 4 == 164 and 164 in d2 and len({164, 4, 16, 16 + 4, 416, 1614}) == 6
# 3
pre3, tray3 = [156, 141, 163, 152], [148, 159, 167, 151, 154]
assert sorted(leaf(v) for v in pre3 + tray3 if stem(v) == 15) == [1, 2, 4, 6, 9]
assert [leaf(v) for v in pre3 if stem(v) == 15] == [6, 2] and len([v for v in tray3 if stem(v) == 15]) == 3
assert all(sum(stem(v) == s for v in tray3) <= 1 and sum(stem(v) == s for v in pre3) == 1 for s in (14, 16)) and 148 > 141 and 167 > 163
# 5
d5 = [143, 149, 150, 152, 152, 155, 156, 158, 161, 164]
assert len(d5) == 10 and len({10, 3, 10 + 3, len(set(d5)), max(sum(stem(v) == s for v in d5) for s in (14, 15, 16))}) == 5
# 6
d6 = [143, 146, 147, 151, 153, 155, 155, 158, 160, 162, 169]
assert max(d6) - min(d6) == 26 and len({26, leaf(max(d6)) - leaf(min(d6)), 16 - 14, stem(max(d6)) + leaf(max(d6)), stem(min(d6)) + leaf(min(d6)), 169, 143, 169 + 143, len(d6)}) == 9
# 7
d7 = [145, 148, 150, 152, 154, 156, 158, 159, 161, 163, 165, 166, 168]
row15 = [v for v in d7 if stem(v) == 15]
assert len(d7) == 13 and med(d7) == 158 and med(row15) == 155 and (min(d7) + max(d7)) / 2 == 156.5 and leaf(158) != 7
# 8
d8 = [146, 146, 149, 152, 152, 152, 156, 157, 160, 164, 166, 168, 168]
count = lambda x: d8.count(x)
assert max(set(d8), key=count) == 152 and count(152) == 3 and sorted(count(x) for x in set(d8))[-2] == 2
assert sum(leaf(v) == 6 for v in d8) == 4 > sum(leaf(v) == 2 for v in d8) == 3
taller = sum(v > 152 for v in d8)
assert taller == 7 and len({7, sum(v >= 152 for v in d8), sum(stem(v) == 16 for v in d8), sum(leaf(v) > 2 for v in d8), sum(v < 152 for v in d8)}) == 5
assert med(d8) == 156 and max(d8) - min(d8) == 22
# 10
d10 = [36, 38, 39, 40, 42, 42, 45, 47, 51, 54]          # tenths of a second
assert 54 / 10 == 5.4 and 54 in d10 and len({5.4, 54, 4, 5, 0.4, 4.5, 9}) == 7
# 11 and 12
a11 = [21, 24, 26, 28, 30, 31, 37, 38, 39, 41, 49]
b11 = [25, 29, 31, 34, 36, 38, 42, 44, 46]
assert max(v for v in a11 if stem(v) == 3) == 39 and 93 not in a11 + b11 and 39 not in b11
assert med(a11) == 31 and med(b11) == 36 and med(b11) > med(a11) and len(a11) > len(b11) and max(a11) > max(b11)
wrong_end = [v for s in (2, 3, 4) for v in sorted((x for x in a11 if stem(x) == s), reverse=True)]
assert wrong_end[5] == 38 > med(b11) and med([v for v in a11 if stem(v) == 3]) == 37 > med([v for v in b11 if stem(v) == 3])
# 13
rows13 = {13: [8, 9], 14: [2, 5, 7, 7], 15: [0, 6, 3, 8, 9], 16: [1, 4]}
assert [s for s, r in rows13.items() if r != sorted(r)] == [15]
# 14
d14 = [143, 147, 160, 162, 165, 168, 171, 174]
assert not [v for v in d14 if stem(v) == 15] and all(any(stem(v) == s for v in d14) for s in (14, 16, 17))
# 15
assert [16 * 10 + 2, 16 * 10 + 5] == [162, 165]
```
