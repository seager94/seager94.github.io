# Brief: fractions-on-the-number-line

| | |
|---|---|
| Title | Fractions on the number line |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N04, elaboration 4 (positive and negative fractions and mixed numerals on various intervals of the number line, including intervals not symmetrical about zero). SA: "Rational numbers can be represented in many equivalent ways". |
| Unit | Fractions, decimals and percentages, lesson 3 of 4 |
| Copy from | `equivalent-fractions` (extend `makeNL` and `nlSvg`) |
| Also read | `makeLine` in `inequalities` (a line with negative numbers) |
| New components | `makeRL`: a number line on any interval. Options: `lo`, `hi` (integers, may be negative), `den` (parts per unit), which marks are labelled, fixed points, tappable marks, and a zoom strip under the line for a finer scale. Labels are fractions or mixed numerals drawn with `svgFr`. A still version for Why? panels. Most later lessons copy this, so keep it self-contained. |
| Target misconception | Counting marks instead of equal jumps, and treating the whole drawn line as the unit, so 1/2 is put at the middle of a 0 to 2 line (Bright et al. 1988). For negatives: reading −1 1/2 as −1 + 1/2 and placing it between −1 and 0 (no source claimed). |
| Terms | `improper fraction`, `mixed numeral` |
| Model | The number line throughout (Siegler et al. 2010, recommendation 2). |
| Not in this lesson | Adding or subtracting on the line. Comparing integers is its own lesson; here negatives are only placed. Decimals (next lesson). |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 8, 13.

## Cards

Section "Past 1"
1. `[2P]` Hook: a recipe needs 1 3/4 cups of flour. Line 0 to 2 in quarters, only 0, 1 and 2 labelled. Part 1: tap 1 3/4. Plan for: 3/4, the 3rd mark after 1 counted from the 1 mark as "one". Part 2: how many quarter jumps from 0 to that point (`makeAnswer`). Answer 7, so 1 3/4 = 7/4.
2. Line 0 to 3 in thirds with a point at 7/3. Write the number as a mixed numeral (whole box, numerator box, denominator fixed at 3). Answer 2 1/3. Plan for: 7 and 3, 2 and 3.
3. Line 0 to 2 in fifths, only 0, 1 and 2 labelled. Tap 6/5. Plan for the 5/5 mark (counted the 0 mark as the first): count the jumps, not the marks.
4. `[B]` An **improper fraction** and a **mixed numeral** can name the same point: 7/4 = 1 3/4.

Section "What is the whole?"
5. Line 0 to 2 in halves. Tap 1/2. Plan for tapping 1: that is half of the line, but the whole is the distance from 0 to 1.
6. Line 2 to 4 in quarters (it does not start at 0). Tap 3 1/4. Plan for: 2 1/4 (first mark after the left end), 3 3/4.
7. Line 3 to 5 in thirds with a point at 4 2/3. Write the number (mixed numeral boxes, denominator typed). Answer 4 2/3. Plan for: 3 2/3, 4 2/6 or 5/6 (counted from the left end as if it were 0).

Section "Left of zero"
8. `[2P]` Line −2 to 2 in halves. Part 1: tap −1/2. Part 2: tap −1 1/2. Plan for −1/2 again: −1 1/2 is one and a half jumps left of 0, so it is further left than −1.
9. Line −1 to 0 in quarters with points at −3/4 and −1/4. Which number is greater? Choices: −1/4 (right), −3/4, they are equal. Plan for −3/4: 3/4 is more than 1/4, but left of 0 the number further right is greater.
10. Line −3 to 1 in halves (not symmetrical about zero). Tap −2 1/2. Plan for: −1 1/2, −3 1/2 is off the line, 2 1/2 counted from the left end.
11. `[B]` A **negative fraction** is the same distance from 0 as its positive partner, on the other side. −1 1/2 lies between −2 and −1.

Section "Any interval"
12. Line −1 to 0 in fifths with a point at −3/5. Choices: −3/5 (right), −2/5 (counted from −1), 3/5, −1 3/5.
13. `[2P]` Line −1 to 2 in quarters. Part 1: tap 3/4. Part 2: tap −3/4. The win line says they are opposites: the same distance from 0.
14. Line −2 to 0 in thirds. Tap −4/3. Plan for: −2/3 (counted 4 marks from −2), −1 2/3.
15. Which list is in order from least to greatest? Choices: −1 1/4, −1/2, 3/4 (right); −1/2, −1 1/4, 3/4; 3/4, −1/2, −1 1/4; −1/2, 3/4, −1 1/4.
16. Claims. "Where is −2 1/3 on the number line?" Ava: "Between −2 and −1, because it is −2 plus 1/3." (disagree) Ben: "Between −3 and −2. Go left 2, then another third." (agree) Cam: "It is the opposite of 2 1/3, so it is the same distance from 0 on the left." (agree)

## Finish
- Count equal jumps from 0, not marks.
- The whole is the distance from 0 to 1, whatever the line shows.
- A mixed numeral and an improper fraction can name the same point.
- Negative fractions mirror the positive ones; further left is less.

## Numbers
```python
from fractions import Fraction as F
assert 1 + F(3, 4) == F(7, 4)
assert F(7, 3) == 2 + F(1, 3)
assert F(6, 5) == 1 + F(1, 5)
assert (3 + F(1, 4) - 2) / F(1, 4) == 5          # 5th mark on the 2 to 4 line
assert (4 + F(2, 3) - 3) / F(1, 3) == 5          # 5th mark on the 3 to 5 line
assert -(1 + F(1, 2)) == F(-3, 2) and -2 < F(-3, 2) < -1
assert F(-1, 4) > F(-3, 4)
assert -3 < -(2 + F(1, 2)) < 1
assert F(-4, 3) == -(1 + F(1, 3)) and -2 < F(-4, 3) < 0
assert sorted([F(3, 4), F(-1, 2), -(1 + F(1, 4))]) == [-(1 + F(1, 4)), F(-1, 2), F(3, 4)]
assert -3 < -(2 + F(1, 3)) < -2
```
