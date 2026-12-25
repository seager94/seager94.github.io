# Brief: sharing-in-a-ratio

| | |
|---|---|
| Title | Sharing in a ratio |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N08, elaborations 3 and 4 (sharing a quantity in a ratio, for example $20 in the ratio 2 : 3; realistic contexts, for example 500 mL at a concentration of 1 : 4 is 1/5 concentrate and 4/5 water, so 0.2 of 500 mL and 0.8 of 500 mL). SA: "Fractions, percentages, ratios and rates are different ways of representing a proportional relationship between quantities". |
| Unit | Ratios, lesson 2 of 2 |
| Copy from | `ratios` (`makeParts`, `makeCounters`, ratio boxes) |
| Also read | `makeMoney` in `percentage-of-an-amount` |
| New components | None. `makeParts` is used with a total over the bar and an amount on each part. |
| Target misconception | Using the ratio numbers as the amounts ($20 in 2 : 3 gives $2 and $3) or sharing equally whatever the ratio. Students do not treat the parts as equal units of an unknown size (Hart 1984). |
| Terms | `ratio` |
| Model | Part bar: count the parts, find one part, multiply. |
| Not in this lesson | Rates. Ratios with fractions or decimals as parts. Scale drawings. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 6, 9.

## Cards

Section "Equal parts"
1. `[2P]` Hook: Zoe and Leo earn $20 washing cars. Zoe worked 2 hours and Leo 3, so they share it 2 : 3. A bar of 5 parts under $20. Part 1: how many equal parts? Answer 5. Part 2: how much is each part ($)? Answer 4. Plan for 10 (halved) and 20.
2. So Zoe gets $☐ and Leo gets $☐. Answer 8 and 12. Plan for 2 and 3 (those are the numbers of parts), 10 and 10, and 12 and 8 (swapped).
3. Share $35 in the ratio 3 : 4. Answer 15 and 20. Plan for 3 and 4, and for amounts that do not add to 35.
4. `[B]` To share in a ratio: add the parts, find **one part**, then multiply.

Section "Other amounts"
5. Share 24 lollies in the ratio 1 : 3. Answer 6 and 18. Plan for 8 and 16 (divided by 3) and 12 and 12.
6. `[2P]` $48 is shared 1 : 2 : 3. Part 1: how much is one part? Answer 8. Part 2: how much is the largest share? Answer 24. Plan for 16.
7. An hour of homework is split between study and breaks in the ratio 5 : 1. How many minutes of each? Answer 50 and 10. Plan for 5 and 1, and 55 and 5.
8. Leo shares $30 in the ratio 1 : 2 as $15 and $15, "because there are two people". What should the shares be? Answer 10 and 20. Plan for 15 and 15: that is the ratio 1 : 1. This card surfaces the target misconception.

Section "Mixing"
9. `[2P]` Cordial is mixed 1 : 4, concentrate to water, to make 500 mL. Part 1: what fraction of the drink is concentrate (`makeFrac`)? Answer 1/5. Plan for 1/4. Part 2: how many millilitres of concentrate? Answer 100. Plan for 125.
10. How many millilitres of water in the same drink? Answer 400. Plan for 375.
11. Which calculation gives the water? Choices: 0.8 × 500 (right); 0.4 × 500; 500 ÷ 4; 0.2 × 500.
12. `[B]` A ratio of 1 : 4 means **1/5** of the whole and **4/5** of the whole.
13. Concrete is cement, sand and gravel in the ratio 1 : 2 : 3. A job needs 24 buckets altogether. How many buckets of gravel? Answer 12. Plan for 4 (one part), 8 (24 ÷ 3) and 6 (the number of parts). (Changed 25 Dec: with 12 buckets and sand, 12 ÷ 3 gave the right answer.)

Section "Working backwards"
14. Paint is mixed blue to white 2 : 5. You use 6 L of blue. How much white? Answer 15. Plan for 9 (added 4) and 30.
15. Ava and Ben share some money 3 : 2. Ava gets $18. How much was shared altogether? Answer 30. Plan for 12 (Ben's share) and 27.
16. Claims. "Share $40 in the ratio 3 : 5." Ava: "$3 and $5." (disagree) Ben: "There are 8 parts and each is $5, so $15 and $25." (agree) Cam: "3/8 of $40 is $15, and the rest is $25." (agree)

## Finish
- Add the parts to find how many there are.
- One part = total ÷ number of parts.
- Each share = its parts × one part; the shares add to the total.
- A ratio gives each share as a fraction of the whole.

## Numbers
```python
from fractions import Fraction as F
def share(total, *parts):
    one = F(total, sum(parts))
    return [one * p for p in parts]
assert share(20, 2, 3) == [8, 12] and F(20, 5) == 4
assert share(35, 3, 4) == [15, 20]
assert share(24, 1, 3) == [6, 18]
assert share(48, 1, 2, 3) == [8, 16, 24]
assert share(60, 5, 1) == [50, 10]
assert share(30, 1, 2) == [10, 20]
assert share(500, 1, 4) == [100, 400] and F(1, 5) == F('0.2') and F('0.8') * 500 == 400
assert share(24, 1, 2, 3) == [4, 8, 12] and F(24, 3) != 12 and 1 + 2 + 3 != 12
assert F(6, 2) * 5 == 15
assert F(18, 3) * (3 + 2) == 30
assert share(40, 3, 5) == [15, 25] and F(3, 8) * 40 == 15
```
