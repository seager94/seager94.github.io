# Brief: ratios

| | |
|---|---|
| Title | What is a ratio? |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N08, elaborations 1 and 2 (ratios shown with counters, for example 1:4 and 1:1:2; part-part and part-whole relations, for example a set divided 1:2 has 3 parts). SA: "Fractions, percentages, ratios and rates are different ways of representing a proportional relationship between quantities". |
| Unit | Ratios, lesson 1 of 2 |
| Copy from | `equivalent-fractions` (helpers, `makeFrac`, `gradeFrac`, strips) |
| Also read | `makeBar` in `equations-from-stories`; `makePick` in `index-laws` |
| New components | `makeCounters`: two or three groups of counters in rows; the student taps + and − to set each group; an option to draw the counters in equal sets. `makeParts`: one bar cut into equal parts, each part belonging to a group, with an amount on each part or a `?`. Ratio input is boxes with colons (`makeBlanks`, "☐ : ☐"). Still versions of both for Why? panels. `sharing-in-a-ratio` copies both. |
| Target misconception | Additive reasoning: adding the same number to both parts is thought to keep the ratio (2:3 and 4:5 "both differ by one") (Hart 1984; Lamon 2007). Also part-part read as part-whole: 2:3 taken as 2/3 of the total. |
| Terms | `ratio`, `equivalent ratios`, `simplest form`, `rate` |
| Model | Counters, then a part bar, before any procedure (Siegler et al. 2010, recommendation 4). First group yellow, second purple (batch README, convention 1). |
| Not in this lesson | Sharing an amount in a ratio (next lesson). Rate problems (Year 8): card 15 only shows a rate as another way to write the relationship. Ratios with fractions or decimals as parts. |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 7, 11.

## Cards

Section "Comparing groups"
1. `[2P]` Hook: cordial is mixed 1 cup of cordial for every 4 cups of water. Part 1: build the mix for 1 cup of cordial with counters (1 yellow, 4 purple). Part 2: now make it with 2 cups of cordial; how many cups of water (student sets the counters; check 2 and 8)? Plan for 5 water (added 1 to each).
2. A picture of 3 yellow and 5 purple counters. The ratio of yellow to purple is ☐ : ☐. Answer 3 : 5. Plan for 5 : 3 and 3 : 8.
3. The same picture. The ratio of purple to yellow is ☐ : ☐. Answer 5 : 3. Plan for 3 : 5: the order follows the words.
4. A smoothie uses banana, mango and milk in the ratio 1 : 1 : 2. Make it with 8 counters (three groups). Answer 2, 2, 4. Plan for 1, 1, 2 (only 4 counters) and 3, 3, 2.
5. `[B]` A **ratio** compares groups, in order. 3 : 5 means 3 of the first for every 5 of the second.

Section "The same ratio"
6. 2 : 3 = 6 : ☐, with counters drawn in three equal sets. Answer 9. Plan for 7 (added 4 to both).
7. `[2P]` 12 yellow and 8 purple counters. Part 1: put them into 4 equal sets: each set has ☐ yellow and ☐ purple. Answer 3 and 2. Part 2: the ratio in simplest form, ☐ : ☐. Answer 3 : 2. Plan for 6 : 4 (equal, not simplest).
8. Zoe mixes 2 tins of yellow paint with 3 tins of blue. Leo adds 2 more tins of each, making 4 : 5. Is Leo's mix the same colour? Choices: no, the same colour needs 4 : 6 (right); yes, he added the same to both; yes, both mixes differ by one tin. This card surfaces the target misconception.
9. Choose every ratio equal to 4 : 6 (multi): 2 : 3 (yes); 8 : 12 (yes); 5 : 7 (no); 6 : 4 (no).
10. `[B]` **Equivalent ratios**: multiply or divide every part by the same number. Adding the same number to each part changes the mix.

Section "Parts and wholes"
11. `[2P]` In a class the ratio of students who walk to students who ride is 2 : 3, shown as a bar. Part 1: how many equal parts in the whole bar? Answer 5. Part 2: what fraction of the class walk (`makeFrac`)? Answer 2/5. Plan for 2/3: 3 is the other group, not the whole class.
12. A netball team's wins to losses are 3 : 1. What fraction of its games did it win? Answer 3/4. Plan for 3/1 and 1/3.
13. 1/4 of the lollies in a bag are red and the rest are blue. The ratio of red to blue is ☐ : ☐. Answer 1 : 3. Plan for 1 : 4.
14. Concrete mix is sand to cement 4 : 1. What percentage of the mix is cement (`makeAnswer`, suffix %)? Answer 20. Plan for 25 and 4.

Section "Other ways to write it"
15. $6 buys 2 kg of oranges, shown as a part bar. Written as a rate, that is $☐ for each kilogram. Answer 3. Plan for 12 and 1/3. One card only: no rate problem solving in Year 7.
16. 3 out of every 4 seats on a bus are full. Choose every statement that describes the bus (multi): 3/4 of the seats are full (yes); 75% of the seats are full (yes); full to empty is 3 : 1 (yes); full to empty is 3 : 4 (no).
17. Claims. "Orange to yellow is 2 : 3. What fraction of the mix is orange?" Ava: "2/3. The ratio says 2 and 3." (disagree) Ben: "2/5. There are 2 orange parts out of 5 parts altogether." (agree) Cam: "40%, because 2 parts out of 5 is 40 out of 100." (agree)

## Finish
- A ratio compares groups, in order.
- Equivalent ratios come from multiplying or dividing every part.
- Add the parts to get the whole: 2 : 3 means 2/5 and 3/5.
- A ratio, a fraction, a percentage and a rate can describe the same relationship.

## Numbers
```python
from fractions import Fraction as F
assert F(1, 4) == F(2, 8)
assert F(1, 4) != F(2, 5)
assert 2 + 2 + 4 == 8 and (2, 2, 4) == tuple(2 * k for k in (1, 1, 2))
assert F(2, 3) == F(6, 9)
assert 12 / 4 == 3 and 8 / 4 == 2 and F(12, 8) == F(3, 2)
assert F(2, 3) == F(4, 6) != F(4, 5)
assert F(4, 6) == F(2, 3) == F(8, 12) and F(4, 6) != F(5, 7) and F(4, 6) != F(6, 4)
assert 2 + 3 == 5 and F(2, 2 + 3) == F(2, 5)
assert F(3, 3 + 1) == F(3, 4)
assert F(1, 4) / F(3, 4) == F(1, 3)
assert F(1, 4 + 1) * 100 == 20
assert 6 / 2 == 3
assert F(3, 4) * 100 == 75 and F(3, 4) / F(1, 4) == 3
assert F(2, 5) * 100 == 40
```
