# Brief: converting-with-rates

| | |
|---|---|
| Title | Converting with rates |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M05, elaboration 2 (use a conversion rate to convert between units, such as miles to kilometres; use currency exchange rates to find prices); AC9M8M07, elaboration 2 (convert money with exchange rates when planning and budgeting for travel). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Rates and scale, lesson 2 of 4 |
| Copy from | `rates` (`makeDouble`); `makeMoney` in `percentage-of-an-amount`; `makeTable` in `tables-to-rules`. |
| New components | None. `makeDouble` is used with two currencies or two units of length. |
| Target misconception | Multiplying when the conversion needs dividing (going the wrong way), and treating one unit of another currency as one dollar. No source claimed. |
| Terms | `exchange rate`, `rate`, `unit rate` |
| Not in this lesson | Fees and commission on currency exchange. Real exchange rates: every rate in this lesson is made up and rounded, and the first card that uses one says "real rates change every day". |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

Fixed fact (do not change): 1 mile is about 1.6 km. The exchange rates are made up by the run, each written as "A$1 = ..." with one easy to multiply by (such as 100 yen) and one that is a decimal less than 1.

## Cards

Section "Exchange rates"
1. Hook: a price in yen for a meal in Japan and a made-up rate of A$1 to a round number of yen. What is the price in Australian dollars? Typed.
2. An amount in Australian dollars. How many yen is that?
3. `[2P]` A rate where A$1 buys less than 1 of the other currency. Part 1: an amount of Australian dollars in that currency. Part 2: a price in that currency in Australian dollars. Plan for multiplying both times. This card surfaces the target misconception.
4. `[B]` An **exchange rate** is a rate: so many of one currency for 1 of another. Multiply to go one way and divide to go back.

Section "Does the answer make sense?"
5. Choices: with the rate from card 3, a ticket priced in the other currency costs more Australian dollars than its price number (right); fewer; the same.
6. A distance in miles. Type it in kilometres, using 1 mile ≈ 1.6 km.
7. A distance in kilometres. Type it in miles. Plan for multiplying by 1.6.
8. `[2P]` A travel budget: a stated number of nights at a nightly price in yen, plus a rail pass in yen. Part 1: the total in yen. Part 2: the total in Australian dollars.
9. `[B]` Check a conversion with sense: when one unit is worth less, you need more of them.

Section "Changing the units of a rate"
10. A speed in kilometres per hour. Type it in kilometres per minute.
11. A speed in kilometres per hour that is a multiple of 36. Type it in metres per second. The hint gives the steps: metres in an hour, then seconds in an hour.
12. A price for 500 g. Type the price per kilogram.
13. A currency table with three amounts to fill in, some each way.
14. Choices: the same item has a price in Australian dollars at home and a price in another currency overseas. Which is cheaper? Convert first.
15. Claims. "To change kilometres to miles, multiply by 1.6" (disagree). "If A$1 buys 100 yen, then 2500 yen is A$25" (agree). "If A$1 buys 0.6 of a euro, a 30 euro ticket costs A$18" (disagree).

## Finish
- A conversion is a rate: so many of one unit for 1 of another.
- Multiply one way, divide to go back.
- Check: the unit that is worth less needs the bigger number.
- To change the units of a rate, change one quantity at a time.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Keep the claims card's numbers.
