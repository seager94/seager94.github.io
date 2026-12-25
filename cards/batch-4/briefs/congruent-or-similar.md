# Brief: congruent-or-similar

| | |
|---|---|
| Title | Congruent, similar or neither? |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP04 (design, create and test algorithms involving a sequence of steps and decisions that identify congruency or similarity of shapes, and describe how the algorithm works), elaborations 1 (list the criteria needed), 2 (a sorting algorithm such as a flow chart from the conditions for congruence and similarity of triangles) and 3 (evaluate algorithms for accuracy). SA: "Congruency and similarity can be established and used for triangles and other shapes to describe position, location and properties". |
| Unit | Similarity, lesson 3 of 3 |
| Copy from | `shape-flowcharts` (`makeFlow`, `runFlow`: trace, fill and order modes); `similar-triangles` and `congruent-shapes` (`pairPic`); `makeOrder` in `backtracking`. |
| New components | None. `makeFlow` is given charts whose input is a pair of shapes; `runFlow` is given the pair's side lengths and angles. |
| Target misconception | Writing a test that stops too early (unequal sides sent straight to "neither"), and comparing sides in the order they are listed instead of matching shortest with shortest. No source claimed. |
| Terms | `congruent`, `similar`, `scale factor`, `corresponding sides` |
| Not in this lesson | Writing code. Shapes other than triangles and rectangles. |

Scored cards: 13. Bridges: 2. Two-part: cards 7, 12.

## Cards

Section "Follow the test"
1. Hook: `makeFlow` in trace mode with a pair of congruent triangles. The questions are "Are the matching angles equal?" then "Is the scale factor 1?". The check is the end box (congruent).
2. Trace a pair that is similar and not congruent.
3. Trace a pair that is neither.
4. `[B]` To test two triangles: check the angles first (the same shape?), then compare matching sides (the same size?). A scale factor of 1 means **congruent**.

Section "Build and fix the test"
5. The chart with one question blank. Place the right question from three chips.
6. The chart with its end boxes blank. Place congruent, similar but not congruent, and neither.
7. `[2P]` A chart whose first question is "Are all matching sides equal?" and whose "no" arrow goes straight to "neither". Part 1: trace a similar pair; where does it end? (At "neither".) Part 2, choices: how should the chart be fixed? Send "no" on to a question about ratios or angles (right); remove the first question and stop; swap the end boxes. This card surfaces the target misconception.
8. Choose all that apply: which facts are needed to decide whether two rectangles are similar? Each rectangle's long side and short side (right); their colours; which way up they are; their areas alone.
9. `[B]` An algorithm must give the right answer for every pair. Test it with a congruent pair, a similar pair and a pair that is neither.

Section "Test the test"
10. Choices: a chart and its results for three test pairs. Which pair did the chart get wrong?
11. Put four steps for a side-length test in order: sort each triangle's sides from shortest to longest; divide each side of one by the matching side of the other; compare the three answers; decide (all 1: congruent; all equal: similar; otherwise neither).
12. `[2P]` Two triangles given by their side lengths. Part 1: type the three ratios (they are equal). Part 2, choices: congruent; similar but not congruent (right); neither.
13. Choices: a test for rectangles compares long side ÷ short side. Two rectangles with stated sides both give the same answer. They are similar (right); congruent; neither.
14. Choices: one triangle's sides are listed as 5, 3, 4 and another's as 6, 8, 10. Why does the test sort the sides first? So that shortest is matched with shortest (right); to make the numbers smaller; sorting is not needed.
15. Claims. "If the matching sides are not equal, the triangles are neither congruent nor similar" (disagree). "A test should be tried on pairs whose answer you already know" (agree). "Triangles with sides 3, 4, 5 and 6, 8, 10 are similar" (agree).

## Finish
- Same angles: the same shape. Scale factor 1 as well: congruent.
- Match shortest side with shortest before comparing.
- A flowchart should not stop before it has asked enough.
- Test an algorithm with pairs whose answer you know.

## Numbers
The run chooses the triangles and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
