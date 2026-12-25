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
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
