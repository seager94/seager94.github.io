# Brief: powers-of-ten

| | |
|---|---|
| Title | Powers of 10 and expanded notation |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N03, elaborations 1 to 3 (index notation for powers of 10, for example 100 000 = 10⁵; the sequences 10, 100, 1000 and 10¹, 10², 10³; place value and expanded notation, for example 7000 = 7 × 10³ and 3750 = 3 × 10³ + 7 × 10² + 5 × 10¹). SA: "Rational numbers can be represented in many equivalent ways". |
| Unit | Squares, primes and powers, lesson 5 of 5 |
| Copy from | `prime-factors` (index boxes, repeated-factor tiles) |
| Also read | `makeMatch` in `factorised-form` |
| New components | `makePV`: a place value chart. Columns are headed by the place name and its power of 10; a number's digits sit in the columns; one column can be highlighted. Built in the DOM as a small table. A still version for Why? panels. |
| Target misconception | Reading the index as a multiplier (10³ = 30) and confusing the number of zeros with the number of digits (10⁵ "has 5 digits"). No source claimed. |
| Terms | `power`, `index`, `expanded notation`, `place value` |
| Model | Repeated-factor tiles of 10, then the place value chart. |
| Not in this lesson | 10⁰ and negative powers (Year 8 and Year 9): the ones place is written × 1. Scientific notation (Year 9). Decimals. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 7, 12.

## Cards

Section "Tens multiplied"
1. `[2P]` Hook: about one hundred thousand people fit in the MCG. Part 1: 100,000 = 10 × 10 × 10 × 10 × 10. How many 10s are multiplied? Answer 5. Part 2: so 100,000 = 10^☐. Answer 5. Plan for 6 (counted the digits).
2. 10³ = ? Answer 1000. Plan for 30: 10 × 3 is 30; 10³ is 10 × 10 × 10.
3. 10⁶ is (choices): one million (right); sixty; one hundred thousand; ten million.
4. How many digits does 10⁷ have when written out? Answer 8. Plan for 7: there are 7 zeros, and a 1 in front.
5. `[B]` A **power of 10**: 10ⁿ is 1 followed by n zeros.

Section "Place value"
6. The chart shows 7000. The 7 is in the 10^☐ column. Answer 3. Plan for 4.
7. `[2P]` 3750. Part 1: 3750 = 3 × 1000 + 7 × ☐ + 5 × ☐. Answer 100 and 10. Part 2: 3750 = 3 × 10^☐ + 7 × 10^☐ + 5 × 10^☐. Answer 3, 2 and 1.
8. 40,600 = 4 × 10^☐ + 6 × 10^☐. Answer 4 and 2. Plan for 5 and 3 (counted digits), and 4 and 3.
9. Write 5 × 10⁴ + 2 × 10² + 9 × 10¹ as one number. Answer 50,290. Plan for 5290 and 529.
10. 6208 = 6 × 10³ + 2 × 10² + 8 × ☐. Answer 1. Plan for 10: there is a zero in the tens column, so the 8 is in the ones.
11. `[B]` **Expanded notation** writes each digit times the power of 10 for its place.

Section "Use it"
12. `[2P]` A city has 2,400,000 people. Part 1: 2,400,000 = 2 × 10^☐ + 4 × 10^☐. Answer 6 and 5. Part 2: a city with ten times as many people has 2 × 10^☐ + 4 × 10⁶. Answer 7.
13. Which is larger, 9 × 10⁴ or 2 × 10⁵? Choices: 2 × 10⁵ (right); 9 × 10⁴; they are equal. Plan for 9 × 10⁴: the power of 10 matters more than the digit in front.
14. Match each power to its name (`makeMatch`): 10² with one hundred; 10⁴ with ten thousand; 10⁶ with one million; 10⁹ with one billion.
15. Zoe writes 305 = 3 × 10² + 5 × 10¹. Choices: wrong, the 5 is in the ones column: 3 × 10² + 5 × 1 (right); correct; wrong, it should be 3 × 10³ + 5 × 10¹.
16. Claims. "What is 10⁴?" Ava: "40, because 10 × 4 = 40." (disagree) Ben: "10,000. Four 10s multiplied." (agree) Cam: "10,000. A 1 with four zeros." (agree)

## Finish
- 10ⁿ is n tens multiplied: a 1 followed by n zeros.
- Each place is a power of 10.
- Expanded notation: digit times the power of 10 for its place.
- A zero digit means that power is skipped.

## Numbers
```python
assert 10 ** 5 == 100000
assert 10 ** 3 == 1000
assert 10 ** 6 == 1000000
assert len(str(10 ** 7)) == 8
assert 7000 == 7 * 10 ** 3
assert 3750 == 3 * 1000 + 7 * 100 + 5 * 10 == 3 * 10 ** 3 + 7 * 10 ** 2 + 5 * 10 ** 1
assert 40600 == 4 * 10 ** 4 + 6 * 10 ** 2
assert 5 * 10 ** 4 + 2 * 10 ** 2 + 9 * 10 ** 1 == 50290
assert 6208 == 6 * 10 ** 3 + 2 * 10 ** 2 + 8 * 1
assert 2400000 == 2 * 10 ** 6 + 4 * 10 ** 5 and 24000000 == 2 * 10 ** 7 + 4 * 10 ** 6
assert 2 * 10 ** 5 > 9 * 10 ** 4
assert [10 ** 2, 10 ** 4, 10 ** 6, 10 ** 9] == [100, 10000, 1000000, 1000000000]
assert 305 == 3 * 10 ** 2 + 5 * 1
assert 10 ** 4 == 10000
```
