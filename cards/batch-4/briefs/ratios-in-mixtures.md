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
