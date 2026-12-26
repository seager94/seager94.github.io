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
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Choose data whose means are whole numbers or have one decimal place.
