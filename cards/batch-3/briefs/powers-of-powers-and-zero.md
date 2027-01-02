# Brief: powers-of-powers-and-zero

| | |
|---|---|
| Title | Powers of powers and the zero index |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N02, elaborations 1, 2 and 4 (the power of a power rule from expanded form; the laws used together, for example the volume of a 2 cm cube enlarged to a 6 cm cube: 6³ ÷ 2³ = 2³ × 3³ ÷ 2³ = 3³; examples such as 3⁴ ÷ 3⁴ = 1 and 3⁴⁻⁴ = 3⁰ to show that n⁰ = 1). SA: "Exponential laws describe patterns in operations involving exponential notation enabling efficient calculations". |
| Unit | Index laws with numbers, lesson 2 of 2 |
| Copy from | `multiplying-and-dividing-powers` |
| Also read | the pattern ladder (`ladHTML`) and cards 1 to 7 of `zero-and-negative-indices` (the Year 9 lesson). Stop at the zero index: nothing below it. |
| New components | None. |
| Target misconception | Any number to the power 0 is 0. Also adding the indices for a power of a power: (7⁴)³ = 7⁷. No source claimed. |
| Terms | `power`, `base`, `index` |
| Model | Groups of repeated-factor strips for a power of a power. A ladder of powers stepping down for the zero index, then the dividing law giving the same result. |
| Not in this lesson | Negative indices and letter bases (Year 9). A general (ab)ⁿ rule: card 12 builds 6³ = 2³ × 3³ from expanded form for this one case only. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 7, 12.

## Cards

Section "A power of a power"
1. `[2P]` Hook: a game level has 3² rooms, each with 3² chests, each with 3² coins. That is (3²)³ coins. Part 1: (3²)³ = 3² × 3² × 3². How many 3s are multiplied altogether? Answer 6. Part 2: (3²)³ = 3^☐. Answer 6. Plan for 5. The win line: 729 coins.
2. (5²)⁴ = 5^☐. Answer 8. Plan for 6.
3. (7⁴)³ = 7^☐. Answer 12. Plan for 7: three groups of four factors.
4. 4³ × 4² = 4^☐ and (4³)² = 4^☐. Answer 5 and 6. Plan for both the same.
5. `[B]` **A power of a power: multiply the indices.** (aᵐ)ⁿ is n groups of m factors.

Section "The zero index"
6. The ladder: 3⁴ = 81, 3³ = 27, 3² = 9, 3¹ = 3. Each step down divides by 3. 3⁰ = ? Answer 1. Plan for 0.
7. `[2P]` 6³ ÷ 6³. Part 1: a number divided by itself is ? Answer 1. Part 2: the dividing law gives 6³ ÷ 6³ = 6^☐. Answer 0. The win line: so 6⁰ = 1.
8. 9⁰ = ? Answer 1. Plan for 0 and 9.
9. 4⁰ + 4¹ = ? Answer 5. Plan for 4 and 1.
10. Choose every expression equal to 1 (multi): 12⁰ (yes); 8² ÷ 8² (yes); 1⁶ (yes); 0 × 12 (no); 2⁰ + 2⁰ (no).
11. `[B]` Any number except 0, raised to the power 0, is **1**.

Section "The laws together"
12. `[2P]` 6³ ÷ 2³. Part 1: 6³ = (2 × 3) × (2 × 3) × (2 × 3) = 2^☐ × 3^☐. Answer 3 and 3. Part 2: 2³ × 3³ ÷ 2³ = 3^☐. Answer 3.
13. A 2 cm cube is enlarged to a 6 cm cube. How many times bigger is its volume (`makeAnswer`)? Answer 27. Plan for 3 and 9.
14. (2²)³ × 2⁴ = 2^☐. Answer 10. Plan for 9 and 24.
15. 5⁶ ÷ (5²)³ = ? (`makeAnswer`) Answer 1. Plan for 0 and 5.
16. (10³)² ÷ 10⁴ = ? Answer 100. Plan for 10 and 1000.
17. Claims. "What is 8⁰?" Ava: "0. Nothing is being multiplied." (disagree) Ben: "1. 8² ÷ 8² is 1, and the dividing law calls it 8⁰." (agree) Cam: "1. 64, then 8, then divide by 8 once more." (agree)

## Finish
- A power of a power: multiply the indices.
- Multiplying powers adds indices; a power of a power multiplies them.
- Any number except 0 to the power 0 is 1.
- Write each part as powers of the same base, then use the laws in turn.

## Numbers
```python
assert (3 ** 2) ** 3 == 3 ** 6 == 729
assert (5 ** 2) ** 4 == 5 ** 8
assert (7 ** 4) ** 3 == 7 ** 12
assert 4 ** 3 * 4 ** 2 == 4 ** 5 and (4 ** 3) ** 2 == 4 ** 6
assert [3 ** 4, 3 ** 3, 3 ** 2, 3 ** 1, 3 ** 0] == [81, 27, 9, 3, 1]
assert 6 ** 3 // 6 ** 3 == 1 == 6 ** 0
assert 9 ** 0 == 1
assert 4 ** 0 + 4 ** 1 == 5
assert [12 ** 0, 8 ** 2 // 8 ** 2, 1 ** 6, 0 * 12, 2 ** 0 + 2 ** 0] == [1, 1, 1, 0, 2]
assert 6 ** 3 == 2 ** 3 * 3 ** 3 and 6 ** 3 // 2 ** 3 == 3 ** 3 == 27
assert (2 ** 2) ** 3 * 2 ** 4 == 2 ** 10
assert 5 ** 6 // (5 ** 2) ** 3 == 1
assert (10 ** 3) ** 2 // 10 ** 4 == 100
assert 8 ** 0 == 1 and [64, 8, 8 // 8] == [8 ** 2, 8 ** 1, 1]
```
