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
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts (use the statistics module).
