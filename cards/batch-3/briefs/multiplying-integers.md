# Brief: multiplying-integers

| | |
|---|---|
| Title | Multiplying and dividing integers |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N04, elaborations 1 and 3 (patterns to establish the rules for multiplying and dividing integers; the effect of sign, for example (−1)⁴ = 1 and (−1)⁵ = −1). SA: "Rational and irrational numbers can be expressed and represented in different forms depending on context and purpose". |
| Unit | Calculating with negatives, lesson 1 of 4 (first Year 8 Number unit, ahead of Year 8 Algebra) |
| Copy from | `adding-integers` (`makeHop`: equal jumps from 0) |
| Also read | `makeTable` in `tables-to-rules` (a pattern table); `makePick` in `index-laws`; `subtracting-integers` card 5 for the pattern-table layout |
| New components | A pattern table for products: rows such as 3 × (−4), 2 × (−4), 1 × (−4), 0 × (−4), (−1) × (−4), with the step between answers shown at the side. Build it from `makeTable`. |
| Target misconception | A negative times a negative is negative ("negatives stay negative"). The reverse error also appears: "two negatives make a positive" carried back into addition, so −3 + (−4) = 7. No source claimed for either. |
| Terms | `product`, `sign`, `integer` |
| Model | Repeated jumps on the number line for positive × negative. Patterns for negative × negative (the curriculum's own approach). Division as the inverse of multiplication. |
| Not in this lesson | Negative fractions and decimals (next two lessons). Order of operations (lesson 3). Letters. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 6, 12.

## Cards

Section "Repeated jumps"
1. `[2P]` Hook: a diver goes down 3 m every minute, starting at the surface. Part 1: where is the diver after 4 minutes: 4 × (−3)? Answer −12. Plan for 12 and −7. Part 2: after 6 minutes? Answer −18.
2. 5 × (−2). Answer −10. Plan for 10 and 3.
3. (−2) × 5. Answer −10. The win line: the order does not matter, so this is 5 × (−2) again.
4. `[B]` A positive times a negative is **negative**: equal jumps to the left of zero.

Section "Follow the pattern"
5. The pattern table: 3 × (−4) = −12, 2 × (−4) = −8, 1 × (−4) = −4, 0 × (−4) = 0. Each answer is 4 more than the one before. (−1) × (−4) = ? Answer 4. Plan for −4.
6. `[2P]` Carry the pattern on. Part 1: (−2) × (−4). Answer 8. Part 2: (−3) × (−4). Answer 12. Plan for −8 and −12.
7. (−6) × (−5). Answer 30. Plan for −30 and −11.
8. Sort each product by its sign (`makePick`: positive, negative): (−3) × 7 (negative); (−3) × (−7) (positive); 3 × (−7) (negative); 3 × 7 (positive).
9. `[B]` **Same signs** give a positive product. **Different signs** give a negative product.

Section "Dividing"
10. (−4) × 5 = −20, so −20 ÷ 5 = ? Answer −4. Plan for 4.
11. −20 ÷ (−4). Answer 5. Plan for −5: which number times −4 gives −20?
12. `[2P]` 36 ÷ (−9). Part 1: the sign of the answer. Choices: negative (right); positive. Part 2: the answer. Answer −4.
13. −42 ÷ (−6). Answer 7. Plan for −7 and −36.

Section "Lots of signs"
14. (−1)⁴ = ☐ and (−1)⁵ = ☐. Answer 1 and −1. Plan for −4 and −5, and for 1 and 1.
15. (−2)³ = ☐ and (−3)² = ☐. Answer −8 and 9. Plan for −6 and −6, and for 8 and −9.
16. Leo says −3 + (−4) = 7, "because two negatives make a positive". Choices: that rule is for multiplying and dividing; adding −3 and −4 gives −7 (right); Leo is correct; the answer is −1.
17. Claims. "What is (−5) × (−2)?" Ava: "−10. Negatives stay negative." (disagree) Ben: "10. Follow the pattern: 1 × (−2) = −2, 0 × (−2) = 0, (−1) × (−2) = 2, and keep going." (agree) Cam: "10. The signs are the same, so the product is positive." (agree)

## Finish
- Positive × negative is negative: repeated jumps left.
- Negative × negative is positive: the pattern forces it.
- Division follows the same sign rule, because it undoes multiplication.
- The sign rule is for × and ÷ only, not for + and −.

## Numbers
```python
assert 4 * (-3) == -12 and 6 * (-3) == -18
assert 5 * (-2) == -10 == (-2) * 5
assert [k * (-4) for k in (3, 2, 1, 0, -1, -2, -3)] == [-12, -8, -4, 0, 4, 8, 12]
assert (-6) * (-5) == 30
assert [(-3) * 7 < 0, (-3) * (-7) > 0, 3 * (-7) < 0, 3 * 7 > 0] == [True] * 4
assert (-4) * 5 == -20 and -20 / 5 == -4
assert -20 / (-4) == 5
assert 36 / (-9) == -4
assert -42 / (-6) == 7
assert (-1) ** 4 == 1 and (-1) ** 5 == -1
assert (-2) ** 3 == -8 and (-3) ** 2 == 9
assert -3 + (-4) == -7
assert (-5) * (-2) == 10 and [k * (-2) for k in (1, 0, -1)] == [-2, 0, 2]
```
