# Brief: fractions-decimals-percentages

| | |
|---|---|
| Title | Fractions, decimals and percentages |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N04, elaboration 3 (equivalence between fraction, decimal and percentage, using manipulatives, number lines or diagrams). SA: "Rational numbers can be represented in many equivalent ways". |
| Unit | Fractions, decimals and percentages, lesson 2 of 4 (after `equivalent-fractions`) |
| Copy from | `equivalent-fractions` |
| Also read | `makeAnswer` with a suffix in `percentage-of-an-amount` |
| New components | `makeHundred` (a 10 by 10 grid; tap a cell to shade up to it, counting along rows; option to show a half cell; a still version for Why? panels). `makeDecimal` (typed decimal; see batch README, convention 4). Later lessons copy both from here, so keep them self-contained. |
| Target misconception | Reading the digits across forms: 0.5 = 5%, 0.07 = 0.7, 1/4 = 0.4 or 0.14. Students treat the three notations as unrelated symbols (Moss and Case 1999) and misread decimal places (Resnick et al. 1989). |
| Terms | `percentage`, `simplest form`, `denominator` |
| Model | Hundred grid first (per cent as "out of 100"), then the 0 to 1 number line from `equivalent-fractions`. |
| Not in this lesson | Percentage of an amount (unit 6). Recurring decimals (Year 8). Rounding (next lesson but one). |

Scored cards: 13. Bridges: 3. Two-part: cards 1, 5, 12.

## Cards

Section "Out of 100"
1. `[2P]` Hook: a phone shows 16% battery. The grid has 16 cells shaded. Part 1: what fraction of the grid is shaded, as ?/100 (one box, `missFr`). Answer 16. Part 2: write 16/100 in simplest form (`makeFrac`). Answer 4/25. Plan for: 8/50 (equal, not simplest), 16/100 retyped.
2. The same grid. Write 16 hundredths as a decimal (`makeDecimal`). Answer 0.16. Plan for: 1.6 (more than one whole grid), 0.016, 16.
3. A grid with 7 cells shaded. Choices: which pair matches? 7% and 0.07 (right); 7% and 0.7; 70% and 0.7; 0.7% and 0.07. Plan for 0.7: that is 7 tenths, which is 7 whole columns.
4. `[B]` **Per cent** means "out of 100". 16% = 16/100 = 0.16: three ways to write one number. Show the grid with all three labels.

Section "Fraction to percentage"
5. `[2P]` Part 1: shade 1/4 of the grid (student shades; check 25 cells). Part 2: 1/4 = ?% (`makeAnswer`, suffix %). Answer 25. Plan for: 4, 14, 40.
6. 3/5 = ?/100 (`missFr`), shown beside a strip cut in fifths over a strip of 100. Answer 60. Then the win line names it as 60%. Plan for: 35, 30 (multiplied only by 10), 20.
7. Write 7/20 as a decimal. Answer 0.35. Plan for: 0.72, 7.2, 0.7, 3.5.
8. Number line 0 to 1 in tenths with a point at 0.4. Choose every name for this point (multi): 2/5 (yes), 40% (yes), 0.40 (yes), 4/100 (no), 1/4 (no). Plan for leaving out 0.40: a zero on the end does not change the number.
9. `[B]` To change a fraction to a percentage, write it **out of 100**: 3/5 = 60/100 = 60%.

Section "Back to a fraction"
10. Write 45% as a fraction in simplest form. Answer 9/20. Plan for: 45/100 (equal hint), 4/5, 45/10.
11. Write 0.8 as a fraction in simplest form. Answer 4/5. Plan for: 8/100 (0.8 is 8 tenths), 8/10 (equal hint).
12. `[2P]` A grid with 12 and a half cells shaded: 12.5%. Part 1: as a decimal. Answer 0.125. Plan for: 12.5, 1.25, 0.12. Part 2: 0.125 = 125/1000; write it in simplest form. Answer 1/8. The win line notes that the next unit uses 12.5% = 1/8.
13. `[B]` A percentage or a decimal is a fraction with a hidden denominator: **100** for a percentage, **10, 100, 1000** for a decimal.

Section "Compare"
14. Three shops: 1/4 off, 0.3 off, 28% off. Which is the biggest discount? Answer 0.3 off. Plan for 28%: the biggest digits are not the biggest number; write all three as percentages. Plan for 1/4.
15. A crowd is 1.25 times last year's. Write 1.25 as a percentage. Answer 125. Plan for: 1.25, 12.5, 25.
16. Claims. "Is 0.5 the same as 5%?" Ava: "Yes. The digits are the same." (disagree) Ben: "No. 0.5 is 5 tenths, which is 50 hundredths, so it is 50%." (agree) Cam: "No. 5% is 5 hundredths, which is 0.05." (agree)

## Finish
- Per cent means out of 100.
- Fraction to percentage: write it out of 100.
- A decimal's last place gives the denominator.
- To compare, put every number in the same form.

## Numbers
```python
from fractions import Fraction as F
assert F(16, 100) == F(4, 25) == F('0.16')
assert F(7, 100) == F('0.07')
assert F(1, 4) == F(25, 100)
assert F(3, 5) == F(60, 100)
assert F(7, 20) == F('0.35')
assert F('0.4') == F(2, 5) == F(40, 100) == F('0.40') and F('0.4') != F(4, 100) and F('0.4') != F(1, 4)
assert F(45, 100) == F(9, 20)
assert F('0.8') == F(4, 5)
assert F('0.125') == F(125, 1000) == F(1, 8) == F('12.5') / 100
assert max(F(1, 4), F('0.3'), F(28, 100)) == F('0.3')
assert F('1.25') * 100 == 125
assert F('0.5') == F(50, 100) and F(5, 100) == F('0.05')
```
