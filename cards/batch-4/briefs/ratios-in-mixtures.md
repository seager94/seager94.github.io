# Brief: ratios-in-mixtures

| | |
|---|---|
| Title | Ratios in recipes and mixtures |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M06, elaborations 1 (fractions to model ratio problems; part-part and part-whole relations), 2 (practical problems with ratios of length, capacity or mass: construction, design, food) and 3 (model with diagrams, for example mixing colours in different ratios and the strength of the result). The descriptor is a modelling one: formulate, solve, then interpret the answer in the situation. SA: "Measurable attributes of 2-dimensional shapes and 3-dimensional objects can be determined based on the known properties of the shape or solid". |
| Unit | Ratios, lesson 3 of 3 (added to the existing unit, after `sharing-in-a-ratio`; the unit's Level Check is already built and is not changed) |
| Copy from | `ratios` (`makeCounters`, `makeParts`, ratio boxes); `sharing-in-a-ratio` (the part bar with a total); `makeTable` in `tables-to-rules`; `makeFrac` in `equivalent-fractions`. |
| New components | `makeMix(host, o, ctx)`: two colours of paint tins that the student adds or removes; the swatch shows the mixed colour, worked out from the ratio, so equal ratios give the same colour and a different ratio visibly does not. A ratio table (`makeTable` with two rows) sits under it. |
| Target misconception | Adding the same amount to each part to make more of the same mix (Hart 1984). The earlier lessons met this once (`ratios` card 8); here it is the thread of the lesson. |
| Terms | `ratio`, `equivalent ratios` |
| Not in this lesson | Rates and unit prices (Year 8, `rates`). Scale on maps (Year 8). The golden ratio. Do not reuse the earlier lessons' contexts (cordial 1 : 4, concrete 1 : 2 : 3, paint 2 : 5, tins of yellow and blue 2 : 3). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8, 12.

## Cards

Section "Same mix, more of it"
1. Hook: `makeMix`. A colour recipe in a stated ratio. Make a larger batch of the same colour that uses a stated number of tins of the second colour. How many tins of the first? Plan for adding the same number to both. On a wrong answer the swatch shows a different colour.
2. `[2P]` A salad dressing, oil to vinegar, in a ratio table. Part 1: fill the column for double the recipe. Part 2: a stated amount of oil in millilitres, type the vinegar.
3. Choices: which mix is the same colour as the recipe? One made by adding the same number to each part; one made by multiplying each part (right); the recipe reversed. This card surfaces the target misconception.
4. `[B]` To make more of the same mix, **multiply** every part by the same number. Adding the same amount to each part changes the mix.

Section "Part to part, part to whole"
5. Mortar, cement to sand, by buckets. What fraction of the mortar is cement? Fraction boxes. Plan for part over part.
6. A bag of trail mix with its mass in kilograms, nuts to fruit by mass. How many grams of fruit? Plan for an answer in kilograms and for sharing by the wrong part.
7. Pancake batter, flour to milk in cups. The amount of milk is given. Type the flour. Plan for a difference (subtracting instead of scaling).
8. `[2P]` Two orange drinks with different concentrate to water ratios. Part 1: a ratio table rewrites both with the same amount of water. Part 2, choices: which is stronger? Plan for choosing the one with the larger numbers.
9. `[B]` Compare two mixes by making one part the same in both, or by the fraction of the whole.

Section "Lengths, and does it make sense?"
10. A screen with width to height in a stated ratio. The width is given. Type the height.
11. Choose all that apply: which print sizes keep a photo's width to height ratio? Three that multiply both lengths and two that add the same amount to both.
12. `[2P]` A recipe, flour to sugar. You have stated amounts of each, with not quite enough sugar for all the flour. Part 1: how much sugar would all the flour need? Part 2: so what is the most flour you can use? The win line says why the limit is the sugar.
13. Choices: a green that is yellow to blue 1 : 3. One more tin of each is added. The mix is now bluer; less blue (right); the same colour. Feedback gives the fraction of blue before and after.
14. A recipe for a stated number of muffins lists flour and sugar in grams. Type both amounts for a third as many muffins.
15. Claims. "To make more of a 2 : 3 mix, add 2 to each part" (disagree). "A mix that is 1 : 4 cement to sand is one-fifth cement" (agree). "Doubling both parts of a recipe keeps the taste the same" (agree).

## Finish
- More of the same mix: multiply every part by the same number.
- A ratio of 1 : 4 means 1 part out of 5, not 1 out of 4.
- Compare two mixes by making one part the same.
- Check the answer against the situation: one ingredient can run out first.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.

Chosen by the run on 27 Dec 2026. No context or ratio repeats one from `ratios` or `sharing-in-a-ratio`.

1. Pink paint, red to white 1 : 2. A bigger batch uses 8 tins of white. Answer 4 tins of red. Wrong: 7 (6 added to each), 1 (red unchanged), 8 (the same as the white), 2, 6.
2. Salad dressing, oil to vinegar 3 : 1 in tablespoons. Part 1, double: 6 and 2. Wrong: 4 and 2 (1 added to each), 5 and 3 (2 added to each), 9 and 3 (three times). Part 2: 150 mL of oil. Answer 50 mL of vinegar. Wrong: 148 (the difference of 2 kept), 450 (multiplied), 75 (halved), 147.
3. Orange paint, red to yellow 2 : 7. Choices: 5 red and 10 yellow (3 added to each), 6 red and 21 yellow (right), 7 red and 2 yellow (reversed). (numbers changed by the run: with 3 : 4 the patch for the mix made by adding looked the same as the recipe's.)
5. Mortar, cement to sand 1 : 5 by buckets. Answer 1/6 (any equal fraction). Wrong: 1/5 (part over part), 5/6 (the sand), 5/1, 1/4.
6. A 2 kg bag of trail mix, nuts to fruit 3 : 2 by mass. Answer 800 g of fruit. Wrong: 0.8 (kilograms), 1200 (the nuts), 1000 (2000 ÷ 2), 400 (one part), 667 (2000 ÷ 3), 2 and 2000.
7. Pancake batter, flour to milk 4 : 3 in cups. 15 cups of milk. Answer 20 cups of flour. Wrong: 16 (the difference of 1 kept), 14, 60 (15 × 4), 45 (15 × 3), 5 (the multiplier), 19 (4 + 15), 18 (15 + 3), 12 (4 × 3). (numbers changed by the run: with 9 cups of milk, 4 × 3 and 9 + 3 both gave the answer, 12.)
8. Orange drink A, concentrate to water 3 : 5; drink B 2 : 3. Part 1, both with 15 cups of water: A 9, B 10. Wrong: A 13 and B 14 (10 and 12 added), A 5 and B 3, A 15, B 15. Part 2: B is stronger (10 against 9 cups of concentrate for 15 of water; 2/5 against 3/8 of the drink). Wrong: A (larger numbers), the same.
10. A screen, width to height 16 : 9. Width 48 cm. Answer 27 cm. Wrong: 41 (the difference of 7 kept), 3 (the multiplier), 432 (48 × 9), 85 (the ratio upside down), 32 and 39.
11. A photo 10 cm wide and 15 cm high. Keep the ratio: 12 by 18, 20 by 30, 30 by 45. Do not: 15 by 20 (5 added to each), 20 by 25 (10 added to each).
12. Biscuits, flour to sugar 4 : 1. You have 800 g of flour and 170 g of sugar. Part 1: all the flour would need 200 g of sugar. Wrong: 3200 (multiplied), 170 (what you have), 630, 796 and 799 (subtracted), 160 (divided by 5). Part 2: the most flour is 680 g. Wrong: 800 (all of it), 770 (the 30 g shortfall taken off), 600 (800 − 200), 630, 200, 170, 42.5 (170 ÷ 4). (numbers changed by the run: with 150 g of sugar, 800 − 200 gave the answer, 600.)
13. Green paint, yellow to blue 1 : 3; one more tin of each makes 2 : 4. Blue was 3/4 of the mix and is now 4/6 = 2/3, so it is less blue. Wrong: bluer, the same colour.
14. 12 muffins use 240 g of flour and 90 g of sugar. For 4 muffins: 80 g and 30 g. Wrong: 60 and 22.5 (divided by 4, the number of muffins), 232 and 82 (8 taken from each), 120 and 45 (halved), 720 and 270 (multiplied).
15. Claims: add 2 to each part of a 2 : 3 mix (disagree: 4 : 5 is not 2 : 3); 1 : 4 cement to sand is one-fifth cement (agree); doubling both parts keeps the taste (agree).

```python
from fractions import Fraction as F
# 1
assert 8 // 2 * 1 == 4 and F(4, 8) == F(1, 2) and F(1 + 6, 2 + 6) != F(1, 2) and 4 not in (1, 2, 8, 7)
# 2
assert (3 * 2, 1 * 2) == (6, 2) and F(4, 2) != F(3, 1) and F(5, 3) != F(3, 1)
assert 150 // 3 == 50 and 150 % 3 == 0 and 50 not in (150 - 2, 150 * 3, 150 // 2, 150 - 3, 3, 1, 150)
# 3
assert F(6, 21) == F(2, 7) and F(2 + 3, 7 + 3) == F(5, 10) != F(2, 7) and F(7, 2) != F(2, 7)
# 5
assert F(1, 1 + 5) == F(1, 6) and F(1, 6) != F(1, 5)
# 6
assert 2 * 1000 // (3 + 2) * 2 == 800 and 2000 % 5 == 0 and 800 not in (1200, 1000, 400, 667, 2, 2000, 3)
# 7
assert 15 // 3 * 4 == 20 and 15 % 3 == 0 and F(20, 15) == F(4, 3) and 20 not in (15 + 1, 15 - 1, 15 * 4, 15 * 3, 5, 4 + 15, 15 + 3, 4 * 3, 4, 3, 15)
# 8
assert F(9, 15) == F(3, 5) and F(10, 15) == F(2, 3) and 10 > 9 and F(2, 5) > F(3, 8)
assert (9, 10) != (3 + 10, 2 + 12)
# 10
assert 48 // 16 * 9 == 27 and 48 % 16 == 0 and 27 not in (48 - 7, 3, 48 * 9, 16, 9, 48, 32, 39)
# 11
assert all(F(w, h) == F(10, 15) for w, h in [(12, 18), (20, 30), (30, 45)])
assert all(F(w, h) != F(10, 15) for w, h in [(15, 20), (20, 25)])
# 12
assert 800 // 4 == 200 and 200 > 170 and 170 * 4 == 680 and 680 < 800 and 800 - 680 == 120 and 200 - 170 == 30
assert 200 not in (800, 170, 4, 1, 3200, 630, 800 // 5) and 680 not in (800, 170, 800 - 30, 800 - 200, 800 - 170, 200)
# 13
assert F(3, 1 + 3) == F(3, 4) and F(4, 2 + 4) == F(2, 3) and F(2, 3) < F(3, 4)
# 14
assert 12 // 4 == 3 and (240 // 3, 90 // 3) == (80, 30) and 240 % 3 == 0 and 90 % 3 == 0
assert (80, 30) != (240 / 4, 90 / 4) and (80, 30) != (240 - 8, 90 - 8)
# 15
assert F(2 + 2, 3 + 2) != F(2, 3) and F(1, 1 + 4) == F(1, 5) and F(2 * 2, 3 * 2) == F(2, 3)
```
