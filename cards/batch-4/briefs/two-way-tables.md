# Brief: two-way-tables

| | |
|---|---|
| Title | Two-way tables |
| Year, strand | Year 8 Probability |
| Curriculum | AC9M8P02 (all possible combinations for 2 events, using two-way tables, tree diagrams and Venn diagrams, to determine probabilities of specific outcomes), elaborations 1 (the language "at least", exclusive "or", inclusive "or" and "and"), 2 (Pr(A and B) + Pr(A and not B) + Pr(not A and B) + Pr(not A and not B) = 1; mutually exclusive events have Pr(A and B) = 0) and 3 (two-way tables to show events that are, and are not, mutually exclusive). SA: "The sample space for 2 events can be presented diagrammatically in a variety of ways to determine the probabilities of specific outcomes, including compound events". |
| Unit | Two events, lesson 2 of 4 |
| Copy from | `complementary-events` (`makeTiles`, the fraction boxes); `makeTable` in `tables-to-rules`; `census-or-sample` (`makePop`: people as dots). |
| New components | `makeTwoWay(host, o, ctx)`: a table for two yes-or-no questions with a total for each row and column and a grand total. Cells can show a count, hold a box to type in, or be tapped to mark an event (cells at least 44 px). A "people" view shows the same group as dots that slide into the four cells. |
| Target misconception | For "A or B", adding the two totals and so counting the "both" cell twice; and reading "or" as "one but not the other". No source claimed. |
| Terms | `two-way table`, `probability`, `event` |
| Not in this lesson | Conditional probability (Year 10): every probability here is out of the whole group, and no card asks "given that". Venn diagrams (next lesson). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up. Every probability is for one person chosen at random from the whole group, and the card says so.

## Cards

Section "Four groups"
1. Hook: a class sorted by two questions (plays a sport; plays an instrument), shown as dots sliding into a table. How many students do both? Typed.
2. A table with its totals and one inner cell missing. Type it.
3. `[2P]` A table with two inner cells and one total missing. Part 1: type the two cells. Part 2: type the grand total.
4. `[B]` A **two-way table** sorts one group by two questions. The four inner cells hold everyone exactly once, and each row and column adds to its total.

Section "And, or"
5. One student is chosen at random. The probability that they do both. Fraction boxes.
6. The probability that they play a sport. Fraction boxes. Plan for the "both" cell only.
7. Tap every cell that fits "plays a sport or plays an instrument" (three cells), then type the probability. Plan for the sum of the two totals over the grand total. This card surfaces the target misconception.
8. `[2P]` "A sport or an instrument, but not both." Part 1: tap the cells (two). Part 2: type the probability.
9. `[B]` "And" is one cell. "Or" means one or the other or both: three cells. Adding the two totals counts the "both" cell twice.

Section "All four add to 1"
10. Three of the four inner probabilities are given as fractions with the same denominator. Type the fourth.
11. The probability that a student does at least one of the two. Fraction boxes. The hint: 1 minus the probability of neither.
12. A description in words of a group of 40 (how many do the first thing, how many the second, how many both). Type the two cells for "only the first" and "neither".
13. Choices: a table for "walks to school" and "catches the bus", where the "both" cell is 0. The two events cannot happen together, so here the probability of "or" is the sum of the two (right); the table is wrong; the events are complementary.
14. A made-up survey of 200 customers by two questions. Type the probability that a customer chosen at random is in one named inner cell, as a decimal.
15. Claims. "To find the probability of A or B, add the two totals and divide by the grand total" (disagree). "The four inner cells of a two-way table add to the grand total" (agree). "'A or B' leaves out the people who are both" (disagree).

## Finish
- A two-way table has four inner groups: both, only the first, only the second, neither.
- "And" is one cell; "or" is three.
- The four probabilities add to 1.
- At least one = 1 − neither.

## Numbers
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Choose tables where the "both" cell is not zero (except card 13) and where adding the two totals gives a clearly different answer.
