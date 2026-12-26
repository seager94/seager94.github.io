# Brief: congruence-sss-and-sas

| | |
|---|---|
| Title | Congruent triangles: SSS and SAS |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01 ("identify the conditions for congruence ... of triangles"), elaboration 3 (sufficient conditions to establish that 2 triangles are congruent). SA: "Comparison of the measure of sides and angles between 2 triangles can establish a relationship of congruence or similarity from which unknown measures can be deduced". |
| Unit | Congruence, lesson 2 of 3 |
| Copy from | `building-triangles` (`makeStrips`); `is-it-a-right-angle` (`makeOpen`: two sides and the angle between them); `congruent-shapes` (`pairPic`, `makeFit`); `angles-in-a-triangle` (`triAnglePic`); `makeOrder` in `backtracking`; `makePick` in `index-laws`. |
| New components | `makeTwin(host, o, ctx)`: the student builds a triangle from given facts (three sides with `makeStrips`; two sides and an angle with `makeOpen`) beside a "partner's" triangle built from the same facts and drawn turned or flipped. A button lays one on the other to show whether they must fit. When the facts allow two different triangles (two sides and an angle that is not between them), both are shown. |
| Target misconception | Thinking all six measurements are needed, and using two sides with an angle that is not between them. No source claimed. |
| Terms | `congruent`, `included angle`, `corresponding sides` |
| Not in this lesson | ASA and RHS (next lesson). Formal two-column proofs. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Three sides"
1. Hook: two students each make a triangle from strips of the same three lengths. Choices: must their triangles be congruent? Yes (right); only if they start with the same strip; no.
2. `makeTwin` with three sides: build the triangle and lay it on the partner's. The check is the fit.
3. `[2P]` Two triangles with three pairs of equal sides shown by tick marks. Part 1, choices: are they congruent? Yes (right). Part 2, choices: the reason is SSS (right); SAS; they look the same.
4. `[B]` SSS: if the three sides of one triangle equal the three sides of another, the triangles are **congruent**. You do not need to measure any angles.

Section "Two sides and the angle between"
5. `makeOpen` with two sides and the angle between them set to a stated size. Choices: how many different lengths can the third side have? One (right); two; any length.
6. Choices: two triangles with two pairs of equal sides and the angles between them equal. They are congruent by SAS (right); congruent by SSS; there is not enough information.
7. `makeTwin` with two sides and an angle that is not between them: two different triangles appear. Choices: must two triangles with these facts be congruent? No (right); yes. This card surfaces the target misconception.
8. `[2P]` Part 1: three pairs of marked triangles. For each: SSS, SAS, or not enough. Part 2: for the SAS pair, one angle of the first triangle is given; type the matching angle of the second.
9. `[B]` SAS: two sides and the **included angle**, the angle between those two sides.

Section "Using congruence"
10. A kite cut by its long diagonal into two triangles. The diagonal is a side of both. One angle is given. Type the matching angle in the other triangle (SSS).
11. A triangle with two named sides. Tap their included angle.
12. Choices: two triangles share a side. Which fact comes for free? The shared side is equal in both (right); the two triangles have equal areas; all the angles are equal.
13. Put the steps of an argument in order: three statements of equal parts, the name of the test, the conclusion.
14. Choices: why does a triangular frame made of three rods never change shape? Three side lengths fix one triangle: SSS (right); triangles have the fewest sides; the rods are stiff.
15. Claims. "You need to check all three sides and all three angles to know two triangles are congruent" (disagree). "Two sides and any equal angle are enough" (disagree). "Three equal sides are enough" (agree).

## Finish
- SSS: three sides.
- SAS: two sides and the included angle.
- The angle in SAS must be between the two sides.
- Once triangles are congruent, all their matching parts are equal.

## Numbers
The run chooses the triangles and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. For card 7 choose lengths and an angle that really give two triangles, and show both sets of measurements here.
