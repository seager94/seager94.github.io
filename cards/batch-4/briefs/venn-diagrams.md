# Brief: venn-diagrams

| | |
|---|---|
| Title | Venn diagrams |
| Year, strand | Year 8 Probability |
| Curriculum | AC9M8P02, elaborations 1 (the language "at least", exclusive "or", inclusive "or" and "and"), 2 (the four probabilities add to 1; mutually exclusive events) and 3 (Venn diagrams or two-way tables to show the difference between events that are mutually exclusive, such as a head or a tail, and events that are not, such as blonde hair and blue eyes). SA: as for `two-way-tables`. |
| Unit | Two events, lesson 3 of 4 |
| Copy from | `two-way-tables` (`makeTwoWay`, the people view); `complementary-events` (the fraction boxes). |
| New components | `makeVenn(host, o, ctx)`: two overlapping circles inside a rectangle, giving four regions (first only, both, second only, neither). Each region can show a count, hold a box to type in, or be tapped to mark an event (regions at least 44 px across; the overlap is drawn wide). A people view drops dots into the regions. An option draws the circles apart, with no overlap. |
| Target misconception | Writing a circle's whole total in its "only" region without taking out the overlap, and forgetting the people outside both circles. No source claimed. |
| Terms | `Venn diagram`, `two-way table`, `probability`, `event` |
| Not in this lesson | Three circles. Set notation (the symbols for union and intersection). Conditional probability. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up. Every probability is for one person chosen at random from the whole group.

## Cards

Section "The overlap"
1. Hook: in a class, stated numbers play netball, play basketball and play both. How many play netball only? Typed. Plan for netball's whole total. This card surfaces the target misconception.
2. `makeVenn`: type the three regions inside the circles for that class.
3. `[2P]` The class size is given. Part 1: how many play neither? Part 2: the probability that a student chosen at random plays neither. Fraction boxes.
4. `[B]` In a **Venn diagram** the overlap is "both". Fill it in first: each circle's total includes the overlap. Everyone outside both circles is "neither".

Section "Regions and words"
5. Tap every region that fits "netball or basketball" (three regions).
6. Tap the region for "netball and basketball".
7. Tap the region for "netball but not basketball".
8. `[2P]` Part 1: a Venn diagram with its four numbers; type the four inner cells of the matching two-way table. Part 2: type the probability that a student plays exactly one of the two.
9. `[B]` A Venn diagram and a **two-way table** show the same four groups: both, first only, second only, neither.

Section "Together or not"
10. Choices: `makeVenn` with the circles apart, for "the coin shows a head" and "the coin shows a tail". What do circles with no overlap mean? The two events cannot happen together (right); they always happen together; one is twice as likely.
11. Choices: for "has blonde hair" and "has blue eyes", should the circles overlap? Yes, a person can be both (right); no; only if the group is large.
12. Three probabilities are given as decimals: both, first only, second only. Type the probability of neither.
13. The group size, the two circle totals and the number who are neither are given. Type the number who are both. The hint: how many are inside the circles altogether?
14. From a Venn diagram, type the number who are in at least one circle, and (second box) the number in exactly one.
15. Claims. "If 15 play netball and 5 of them also play basketball, the 'netball only' region is 15" (disagree). "The four regions of a Venn diagram for two events cover everyone once" (agree). "Circles that do not overlap show events that cannot happen together" (agree).

## Finish
- Fill in the overlap first.
- Only = the circle's total minus the overlap.
- Neither = the whole group minus everyone inside the circles.
- "Or" is everything inside the circles; "and" is the overlap.

## Numbers
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Keep the claims card's numbers.
