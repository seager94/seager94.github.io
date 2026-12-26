# Brief: multiplying-and-dividing-powers

| | |
|---|---|
| Title | Multiplying and dividing powers |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N02, elaborations 1 and 3 (the link between index form and expanded form for the product and quotient rules, for example 2³ × 2² as (2 × 2 × 2) × (2 × 2) = 2⁵; exploring the laws and seeing that the bases must be the same). SA: "Exponential laws describe patterns in operations involving exponential notation enabling efficient calculations". |
| Unit | Index laws with numbers, lesson 1 of 2 |
| Copy from | `index-laws` (the Year 9 lesson: repeated-factor tiles, `fracPic`, index boxes, `makePick`) |
| Also read | `prime-factors` for the batch 3 versions of `makeClaims` and `whyBox` |
| New components | None. |
| Target misconception | Multiplying the indices when multiplying powers (6³ × 6⁴ = 6¹²), multiplying the bases as well (7³ × 7² = 49⁵), and using the law across different bases (2⁴ × 5² = 10⁶). No source claimed. |
| Terms | `power`, `base`, `index` |
| Model | Strips of repeated factors: multiplying joins two strips; dividing cancels factors in a fraction. |
| Not in this lesson | Letters as bases and negative indices (Year 9). The zero index and powers of powers (next lesson). Every base here is a number and every index is a positive whole number. Year 9's `index-laws` then works as spaced review, so use the numbers in this brief: none repeats a calculation in that lesson. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 6, 14. Answers are typed as an index in a box beside a fixed base. Use "index" and "indices"; say "also called the exponent" once, in the first bridge.

## Cards

Section "Count the factors"
1. `[2P]` Hook: each fold doubles the layers in a sheet of paper. After 3 folds there are 2³ layers. Two more folds multiply that by 2². Part 1: how many 2s are multiplied altogether (`makeAnswer`)? Answer 5. Part 2: 2³ × 2² = 2^☐. Answer 5. Plan for 6. The win line: 32 layers.
2. 3² × 3³ = 3^☐, with the two strips joined. Answer 5. Plan for 6.
3. 6³ × 6⁴ = 6^☐. Answer 7. Plan for 12: count the factors, three and then four more.
4. 9⁴ × 9 = 9^☐. Answer 5. Plan for 4: a 9 on its own is 9¹.
5. `[B]` **Multiplying powers of the same base: add the indices.** The index (also called the exponent) counts the factors, and multiplying joins the two strips.

Section "Dividing"
6. `[2P]` 2⁷ ÷ 2³ as a fraction of tiles. Part 1: after cancelling pairs, how many 2s are left on top? Answer 4. Part 2: 2⁷ ÷ 2³ = 2^☐. Answer 4. Plan for 10.
7. 10⁷ ÷ 10³ = 10^☐. Answer 4. The why checks it: 10,000,000 ÷ 1000 = 10,000.
8. 3⁵ ÷ 3⁴ = 3^☐. Answer 1. Plan for 0 and 9.
9. 6⁸ ÷ 6² = 6^☐. Answer 6. Plan for 4: subtract the indices, do not divide them.
10. `[B]` **Dividing powers of the same base: subtract the indices.** Each factor underneath cancels one on top.

Section "Same base only"
11. 2⁴ × 5². Choices: it cannot be written as one power with this law; it is 16 × 25 = 400 (right); 10⁶; 10⁸; 7⁶.
12. Sort each (`makePick`: the law works, the law does not work): 4³ × 4⁵ (works); 9⁶ ÷ 9² (works); 7 × 7⁴ (works); 2⁴ × 5⁴ (does not); 3⁵ ÷ 2⁵ (does not).
13. Check with values: 2² × 2⁴ = 4 × 16 = ☐, and 2⁶ = ☐. Answer 64 and 64.

Section "Together"
14. `[2P]` 5³ × 5⁴ ÷ 5². Part 1: 5³ × 5⁴ = 5^☐. Answer 7. Part 2: then ÷ 5² gives 5^☐. Answer 5.
15. 4^☐ × 4³ = 4⁹. Answer 6. Plan for 3 and 12.
16. There are 2¹⁰ bytes in a kilobyte and 2¹⁰ kilobytes in a megabyte. A megabyte is 2^☐ bytes. Answer 20. Plan for 100.
17. Claims. "Simplify 7³ × 7²." Ava: "7⁶. Multiply the indices." (disagree) Ben: "7⁵. Three 7s, then two more." (agree) Cam: "49⁵. Multiply the bases and add the indices." (disagree)

## Finish
- An index counts repeated factors.
- Same base, multiplying: add the indices.
- Same base, dividing: subtract the indices.
- Different bases: the laws do not apply; work out the values.

## Numbers
```python
assert 2 ** 3 * 2 ** 2 == 2 ** 5 == 32
assert 3 ** 2 * 3 ** 3 == 3 ** 5
assert 6 ** 3 * 6 ** 4 == 6 ** 7
assert 9 ** 4 * 9 == 9 ** 5
assert 2 ** 7 // 2 ** 3 == 2 ** 4
assert 10 ** 7 // 10 ** 3 == 10 ** 4 == 10000
assert 3 ** 5 // 3 ** 4 == 3 ** 1
assert 6 ** 8 // 6 ** 2 == 6 ** 6
assert 2 ** 4 * 5 ** 2 == 400 and 400 not in (10 ** 6, 10 ** 8, 7 ** 6)
assert 4 ** 3 * 4 ** 5 == 4 ** 8 and 9 ** 6 // 9 ** 2 == 9 ** 4 and 7 * 7 ** 4 == 7 ** 5
assert 2 ** 2 * 2 ** 4 == 64 == 2 ** 6
assert 5 ** 3 * 5 ** 4 == 5 ** 7 and 5 ** 7 // 5 ** 2 == 5 ** 5
assert 4 ** 6 * 4 ** 3 == 4 ** 9
assert 2 ** 10 * 2 ** 10 == 2 ** 20
assert 7 ** 3 * 7 ** 2 == 7 ** 5
```
