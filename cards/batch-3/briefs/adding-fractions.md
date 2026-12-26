# Brief: adding-fractions

| | |
|---|---|
| Title | Adding and subtracting fractions |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N06, elaborations 1 and 5 (addition and subtraction of fractions, for example with rectangular arrays with dimensions equal to the denominators; regrouping and partitioning). SA: "The inverse relationships between addition and subtraction and multiplication and division can be used to add, subtract, multiply or divide rational numbers". |
| Unit | Calculating with fractions and decimals, lesson 1 of 4 |
| Copy from | `equivalent-fractions` (strips, fraction boxes, `gradeFrac`) |
| New components | `makeRect`: a rectangle cut into columns by one denominator and rows by the other. Options: `cols`, `rows`, which columns and which rows are shaded, whether the student taps to shade, and a "slide together" state that shows both shaded amounts as small cells side by side. A still version for Why? panels. `multiplying-fractions` copies it. |
| Target misconception | Adding numerators and adding denominators: 1/2 + 1/3 = 2/5 (whole number bias, Ni and Zhou 2005). The model has to show why parts must be the same size first (Siegler et al. 2010, recommendation 3). |
| Terms | `common denominator`, `simplest form`, `mixed numeral`, `denominator` |
| Model | Rectangle cut both ways (the curriculum's own model), then strips for subtraction, then symbols. |
| Not in this lesson | Decimals (lesson 4 of this unit). Negative fractions (Year 8). Multiplying or dividing fractions. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 7, 12. Mixed-numeral answers use a whole box and two fraction boxes.

## Cards

Section "Same-size parts"
1. `[2P]` Hook: Zoe ate 1/2 of a tray of brownies and Leo ate 1/3 of it. The tray is cut in halves one way and thirds the other. Part 1: how many equal pieces is the tray cut into (`makeAnswer`)? Answer 6. Part 2: 1/2 is ? sixths and 1/3 is ? sixths (two boxes). Answer 3 and 2.
2. So 1/2 + 1/3 = ? (`makeFrac`). Answer 5/6. Plan for 2/5: 2/5 is less than 1/2, and adding cannot make less; count the sixths. Plan for 2/6.
3. Strips: 1/4 + 1/4, answer in simplest form. Answer 1/2. Plan for 2/8 (the pieces are still quarters; only the count changes) and 2/4 (equal hint).
4. `[B]` A **common denominator** cuts both fractions into parts of the same size. Then count the parts.

Section "Add"
5. 2/3 + 1/4 on a 3 by 4 rectangle. Boxes: 2/3 = ?/12, 1/4 = ?/12, sum = ?/12. Answer 8, 3, 11.
6. 1/2 + 3/8 with strips (halves over eighths). Answer 7/8. Plan for 4/10. Accept 14/16 with the hint that eighths were enough.
7. `[2P]` 3/4 + 2/5. Part 1: as twentieths, ?/20 + ?/20 = ?/20. Answer 15, 8, 23. Part 2: write 23/20 as a mixed numeral. Answer 1 3/20.
8. Zoe says 1/2 + 1/3 = 2/5. Strips show 1/2 and 2/5. Choices: 2/5 is less than 1/2, so it cannot be the sum (right); 2/5 is correct; 2/5 is too big. This card surfaces the target misconception.

Section "Subtract"
9. 5/6 − 1/2, answer in simplest form. Answer 1/3. Plan for 4/4 (subtracted tops and bottoms), 2/6 (equal hint).
10. 3/4 − 2/3. Answer 1/12. Plan for 1/1 and 1/7.
11. `[B]` Subtracting works the same way: same-size parts first, then take away.
12. `[2P]` 2 1/4 m of ribbon; 1/2 m is cut off. Part 1: 2 1/4 = ?/4 and 1/2 = ?/4. Answer 9 and 2. Part 2: what is left, as a mixed numeral. Answer 1 3/4.

Section "Quick ways"
13. 1/4 + 2/3 + 3/4: add the quarters first. Answer as a mixed numeral: 1 2/3. Plan for 6/11.
14. 1 1/2 + 2 3/4: wholes, then fractions. Answer 4 1/4. Plan for 3 4/6 and 3 5/4 (right amount; regroup the 5/4).
15. A tank is 3/5 full. 1/4 of the tank is used. What fraction of the tank is left? Answer 7/20. Plan for 2/1 and 3/20 (that is 1/4 of 3/5, a different question).
16. Claims. "What is 1/3 + 1/6?" Ava: "2/9. Add the tops, add the bottoms." (disagree) Ben: "1/3 is 2/6, so it is 3/6, which is 1/2." (agree) Cam: "1/6 is half of 1/3, so it is one and a half thirds. That is 1/2." (agree)

## Finish
- Add or subtract only parts of the same size.
- A common denominator comes from equivalent fractions.
- The denominator names the part; it does not get added.
- Check the size: a sum is bigger than each part.

## Numbers
```python
from fractions import Fraction as F
assert F(1, 2) == F(3, 6) and F(1, 3) == F(2, 6) and F(1, 2) + F(1, 3) == F(5, 6)
assert F(2, 5) < F(1, 2)
assert F(1, 4) + F(1, 4) == F(1, 2)
assert F(2, 3) == F(8, 12) and F(1, 4) == F(3, 12) and F(2, 3) + F(1, 4) == F(11, 12)
assert F(1, 2) + F(3, 8) == F(7, 8)
assert F(3, 4) == F(15, 20) and F(2, 5) == F(8, 20) and F(3, 4) + F(2, 5) == F(23, 20) == 1 + F(3, 20)
assert F(5, 6) - F(1, 2) == F(1, 3)
assert F(3, 4) - F(2, 3) == F(1, 12)
assert 2 + F(1, 4) == F(9, 4) and F(9, 4) - F(1, 2) == F(7, 4) == 1 + F(3, 4)
assert F(1, 4) + F(2, 3) + F(3, 4) == 1 + F(2, 3)
assert 1 + F(1, 2) + 2 + F(3, 4) == 4 + F(1, 4)
assert F(3, 5) - F(1, 4) == F(7, 20)
assert F(1, 3) + F(1, 6) == F(1, 2)
```
