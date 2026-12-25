# Brief: comparing-rates-and-plans

| | |
|---|---|
| Title | Comparing pay rates and plans |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M07 (mathematical modelling of practical problems involving ratios and rates, including financial contexts; interpret solutions in terms of the situation and review the appropriateness of the model), elaboration 3 (rates of pay; comparing phone plans with different call rates and fees to find the best plan). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Rates and scale, lesson 3 of 4 |
| Copy from | `rates` (`makeDouble`, unit rates); `makeMoney` in `percentage-of-an-amount`; `rate-and-start-value` (a fixed amount plus a rate, and its graph on `makePlane`); `makeTable` in `tables-to-rules`. |
| New components | `makePlans(host, o, ctx)`: two plans as two lines on one graph (cost against amount used), drawn from each plan's fixed fee and rate, with a slider for the amount used and both costs read out. It can be `makePlane` with two lines and a marker. |
| Target misconception | Choosing the option with the lower price or the larger pack without putting both in the same unit, and leaving the fixed fee out of a plan (Lamon 2007, on comparing rates). |
| Terms | `unit rate`, `rate` |
| Not in this lesson | Income tax (see `income-tax`). Simultaneous equations (Year 9 and 10): the break-even point is found from a table or the graph. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "Best buys"
1. Hook: two bottles of the same juice in different sizes with different prices, where the larger costs more in total and less per litre. Choices: which is the better buy? This card surfaces the target misconception.
2. `[2P]` The same two bottles. Part 1: the price per litre of the first. Part 2: the price per litre of the second.
3. Two packs of different sizes. Compare by making the amount the same: type what a stated common amount of each would cost (two boxes).
4. `[B]` Compare two rates by putting both in the same unit: the price for one, or the price for the same amount.

Section "Pay"
5. Choices: two jobs, each with pay for a different number of hours. Which pays more per hour?
6. A weekday rate per hour and a Saturday rate of one and a half times as much. Type the pay for a stated number of Saturday hours.
7. Choices: one job pays a stated amount per week and another a stated amount per year. Which pays more in a year of 52 weeks?
8. `[2P]` Two phone plans: one with a monthly fee plus a price per gigabyte, one with a larger monthly fee and data included. Part 1: the cost of the first plan for a stated amount of data. Part 2, choices: which plan is cheaper for a larger stated amount? Plan for leaving out the fee.
9. `[B]` A plan with a fixed fee and a rate costs fee + rate × amount. Which plan is best depends on how much you use.

Section "It depends"
10. For how many gigabytes do the two plans in card 8 cost the same? Typed. A table of costs is offered as the hint.
11. `makePlans`: the two plans as lines. Choices: for which amounts of data is the first plan cheaper? Below the crossing point (right); above it; always.
12. Choices: the unit price says a 5 kg bag of rice is the best buy. When could the 1 kg bag be the better choice? When you would not use 5 kg before it spoils, or cannot carry or store it (right); never; when the 1 kg bag has a brighter label.
13. A special of "3 for" a stated price, or a stated price each. Type the least you can pay for 4.
14. Choices: a job at a stated hourly rate for a stated number of hours a week, or a salary of a stated amount a year. Which pays more in 52 weeks?
15. Claims. "The bigger pack is always the better buy" (disagree). "To compare two prices, find what each costs for the same amount" (agree). "The plan with the lowest monthly fee is always the cheapest" (disagree).

## Finish
- Put both options in the same unit before comparing.
- Unit price = price ÷ amount.
- A plan costs its fee plus rate × amount used.
- The best choice can depend on how much you need.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Use prices a student would recognise in Australia in 2026 and call them made up.
