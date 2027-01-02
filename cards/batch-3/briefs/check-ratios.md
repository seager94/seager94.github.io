# Brief: check-ratios (Level Check)

| | |
|---|---|
| Title | Level Check: Ratios |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N08 |
| Unit | Ratios. Lessons: `ratios`, `sharing-in-a-ratio`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the two lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Eight new questions, interleaved (Rohrer and Taylor 2007). Questions 3, 4 and 7 surface the target misconceptions.

## Questions
1. `from: ratios`. A picture of 4 yellow and 6 purple counters. The ratio of yellow to purple in simplest form. Answer 2 : 3. Plan for 4 : 6 and 3 : 2.
2. `from: sharing-in-a-ratio`. Share $45 in the ratio 4 : 5. Answer 20 and 25. Plan for 4 and 5.
3. `from: ratios`. A fruit mix is apple to pear 3 : 7. What fraction is apple? Answer 3/10. Plan for 3/7.
4. `from: sharing-in-a-ratio`. Share 36 stickers in the ratio 1 : 5. Answer 6 and 30. Plan for 18 and 18, and 1 and 5.
5. `from: ratios`. 5 : 2 = 20 : ☐. Answer 8. Plan for 17.
6. `from: sharing-in-a-ratio`. Cordial is mixed 1 : 3, concentrate to water, to make 2000 mL. How many millilitres of concentrate? Answer 500. Plan for 667 and 1000.
7. `from: ratios`. Which ratio is NOT equal to 6 : 9? Choices: 7 : 10 (right); 2 : 3; 12 : 18; 60 : 90.
8. `from: sharing-in-a-ratio`. Two people share money 2 : 3. The smaller share is $14. What is the larger share? Answer 21. Plan for 15.

## Numbers
```python
from fractions import Fraction as F
assert F(4, 6) == F(2, 3)
assert [F(45, 9) * 4, F(45, 9) * 5] == [20, 25]
assert F(3, 3 + 7) == F(3, 10)
assert [F(36, 6) * 1, F(36, 6) * 5] == [6, 30]
assert F(5, 2) == F(20, 8)
assert F(2000, 4) == 500
assert F(6, 9) == F(2, 3) == F(12, 18) == F(60, 90) and F(7, 10) != F(6, 9)
assert F(14, 2) * 3 == 21
```
