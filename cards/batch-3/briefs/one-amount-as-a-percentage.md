# Brief: one-amount-as-a-percentage

| | |
|---|---|
| Title | One amount as a percentage of another |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N09, elaboration 2 (modelling proportion: the proportion of students at a school disco, of bottle cost to recycling refund, of a school site that is green space; 55% of Year 7 attended; 23% of the school voted yes). SA: "Mathematical modelling can be used to represent and analyse financial and other real-world situations and support informed decision-making". |
| Unit | Percentages and money, lesson 3 of 4 |
| Copy from | `percentage-of-an-amount` (`makeBar`) |
| Also read | `makeFrac`, `missFr` and `gradeFrac` in `equivalent-fractions` |
| New components | None. `makeBar` is used the other way round: the amounts are known and the percentage is the `?`. |
| Target misconception | Comparing counts instead of proportions (40 out of 50 "beats" 18 out of 20), and choosing the wrong whole (Parker and Leinhardt 1995). |
| Terms | `percentage`, `simplest form` |
| Model | Part over whole as a fraction, then out of 100, on the percent bar. |
| Not in this lesson | Percentage change (Year 8). Elaboration 4 (traditional grain belt) is left to the standard lesson; do not add cultural content. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 6, 10.

## Cards

Section "Part out of whole"
1. `[2P]` Hook: is 18 out of 20 a better quiz score than 40 out of 50? Part 1: 18/20 = ?/100. Answer 90. Part 2: 40/50 = ?/100. Answer 80. The win line: 90% beats 80%, even though 40 is more than 18.
2. 11 of the 20 students in a class went to the disco. What percentage is that (`makeAnswer`, suffix %)? Answer 55. Plan for 11 and 31.
3. 12 out of 25 as a percentage. Answer 48. Plan for 12 and 37.
4. `[B]` To write one amount as a **percentage of another**: part over whole, then out of 100.

Section "Awkward wholes"
5. 30 out of 40: simplify first. Answer 75. Plan for 30 and 70.
6. `[2P]` 45 out of 150. Part 1: the fraction in simplest form. Answer 3/10. Plan for 9/30 (equal hint). Part 2: as a percentage. Answer 30. Plan for 45.
7. $48 saved towards an $80 pair of headphones. Answer 60. Plan for 48, 80 (the price) and 32. (Changed 25 Dec: with $36 of $60 the price itself, 60, was marked right.)
8. A hike takes 5 hours and the lunch stop is 45 minutes. What percentage of the hike is the lunch stop? Answer 15. Plan for 9 (45 ÷ 5, or 45 out of 500), 45 and 75: put both amounts in minutes first. (Changed 25 Dec: cents over dollars gives the right number without changing units, because 10 ÷ 2.50 = 4.)
9. `[B]` Use the **same units** for both amounts. Then part ÷ whole.

Section "Which whole?"
10. `[2P]` In a class of 25, 10 students walk to school and 15 do not. Part 1: what percentage walk? Answer 40. Part 2: Zoe says "10 out of 15, so about 67%". Which whole did she use by mistake? Choices: only the students who do not walk (right); the whole class; the students who walk.
11. A school site is 5 hectares and 2 hectares of it is green space. What percentage is green space? Answer 40. Plan for 2 and 25.
12. In Year 7, 60 of 150 students voted yes. In Year 8, 50 of 100 voted yes. Which year had the greater percentage voting yes? Choices: Year 8 (right); Year 7; the same. Plan for Year 7: 60 is more than 50, but out of a bigger group.
13. 23% of a school's 300 students voted yes. How many students is that? Answer 69. (A question from the previous lesson, on purpose.) Plan for 23 and 13.

Section "More than the whole"
14. A fundraiser's target was $200 and it raised $250. What percentage of the target was raised? Answer 125. Plan for 80 and 50.
15. A netball shooter scores 21 goals from 28 shots. What percentage of shots scored? Answer 75. Plan for 21 and 7.
16. Claims. "Write 9 out of 12 as a percentage." Ava: "9%. Nine is the part." (disagree) Ben: "9/12 is 3/4, and 3/4 is 75%." (agree) Cam: "A quarter of 12 is 3, so 9 is three quarters. That is 75%." (agree)

## Finish
- Part over whole, then out of 100.
- Simplify first when the whole does not go into 100.
- Percentages compare groups of different sizes fairly.
- Check which amount is the whole.

## Numbers
```python
from fractions import Fraction as F
as_pct = lambda a, b: F(a, b) * 100
assert as_pct(18, 20) == 90 and as_pct(40, 50) == 80
assert as_pct(11, 20) == 55
assert as_pct(12, 25) == 48
assert as_pct(30, 40) == 75
assert F(45, 150) == F(3, 10) and as_pct(45, 150) == 30
assert as_pct(48, 80) == 60 and 80 != 60
assert as_pct(45, 300) == 15 and F(45, 5) != 15 and as_pct(45, 500) != 15
assert as_pct(10, 25) == 40 and round(as_pct(10, 15)) == 67
assert as_pct(2, 5) == 40
assert as_pct(60, 150) == 40 < as_pct(50, 100) == 50
assert F(23, 100) * 300 == 69
assert as_pct(250, 200) == 125
assert as_pct(21, 28) == 75
assert as_pct(9, 12) == 75
```
