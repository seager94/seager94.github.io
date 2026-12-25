# Brief: check-y8-powers (Level Check)

| | |
|---|---|
| Title | Level Check: Index laws with numbers |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N02 |
| Unit | Index laws with numbers. Lessons: `multiplying-and-dividing-powers`, `powers-of-powers-and-zero`. |
| Copy from | `check-year8` for the Level Check shape (BUILD-RULES section 8); take helpers and components from the two lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Eight new questions, interleaved (Rohrer and Taylor 2007). Mixing the three laws is the point: the student has to decide whether to add, subtract or multiply the indices. Questions 4, 5, 6 and 7 surface the target misconceptions.

## Questions
1. `from: multiplying-and-dividing-powers`. 4³ × 4⁶ = 4^☐. Answer 9. Plan for 18.
2. `from: powers-of-powers-and-zero`. (2⁵)² = 2^☐. Answer 10. Plan for 7.
3. `from: multiplying-and-dividing-powers`. 9⁷ ÷ 9⁴ = 9^☐. Answer 3. Plan for 11.
4. `from: powers-of-powers-and-zero`. 11⁰ = ? Answer 1. Plan for 0 and 11.
5. `from: multiplying-and-dividing-powers`. 5² × 5⁶ = 5^☐. Answer 8. Plan for 12.
6. `from: powers-of-powers-and-zero`. (3²)⁵ = 3^☐. Answer 10. Plan for 7.
7. `from: multiplying-and-dividing-powers`. Which of these cannot be written as one power with an index law? Choices: 2⁵ × 5² (right); 2⁵ × 2²; 5⁵ ÷ 5²; (2⁵)².
8. `from: powers-of-powers-and-zero`. 10⁷ ÷ (10²)³ = ? Answer 10. Plan for 1 and 100 (adding the indices gives 10⁷ ÷ 10⁵). (Changed 25 Dec: with 10⁵ ÷ (10²)², adding and multiplying the indices both gave 10⁴.)

## Numbers
```python
assert 4 ** 3 * 4 ** 6 == 4 ** 9
assert (2 ** 5) ** 2 == 2 ** 10
assert 9 ** 7 // 9 ** 4 == 9 ** 3
assert 11 ** 0 == 1
assert 5 ** 2 * 5 ** 6 == 5 ** 8
assert (3 ** 2) ** 5 == 3 ** 10
assert 2 ** 5 * 5 ** 2 == 800
assert 10 ** 7 // (10 ** 2) ** 3 == 10 and 10 ** 7 // 10 ** (2 + 3) == 100
```
