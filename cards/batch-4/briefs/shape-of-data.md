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
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
