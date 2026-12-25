# Brief: congruence-asa-and-rhs

| | |
|---|---|
| Title | Congruent triangles: ASA and RHS |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01, elaborations 3 (sufficient conditions for congruent triangles) and 4 (logical reasoning and tests for congruence in problems and proofs involving plane shapes). SA: as for `congruence-sss-and-sas`. |
| Unit | Congruence, lesson 3 of 3 |
| Copy from | `congruence-sss-and-sas` (`makeTwin`); `congruent-shapes` (`pairPic`); `angles-in-a-triangle` (`triAnglePic`); `finding-a-shorter-side` for the right-angled case; `makeOrder` in `backtracking`. |
| New components | `makeTwin` gains two modes: one side with an angle at each end, and a right angle with the hypotenuse and one other side. |
| Target misconception | Taking three equal angles as proof of congruence. No source claimed. |
| Terms | `congruent`, `included angle`, `hypotenuse`, `right angle` |
| Not in this lesson | Similar triangles (next unit), where equal angles are what matters. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Angles and a side"
1. Hook: two triangles with the same three angles, drawn so that their sizes cannot be compared until a button lays one on the other. Choices: must they be congruent? No, they can be different sizes (right); yes. This card surfaces the target misconception.
2. `makeTwin` with one side and an angle at each end. Build it and lay it on the partner's. The check is the fit.
3. `[2P]` Two triangles with two pairs of equal angles and the sides between them equal. Part 1, choices: congruent? Yes (right). Part 2, choices: the reason is ASA (right); SAS; AAA.
4. `[B]` ASA: two angles and a matching side. Three angles alone fix the shape of a triangle but not its size.

Section "The side must match"
5. Choices: two triangles with two pairs of equal angles and a pair of equal sides that are not between them but are in matching positions. Congruent? Yes: the third angles are equal too, by the angle sum (right); no; not enough information.
6. Choices: two triangles with the same two angles and one equal side that is opposite a different angle in each. Must they be congruent? No (right); yes.
7. `makeTwin` with a right angle, a hypotenuse and one other side. Choices: how many different triangles fit? One (right); two.
8. `[2P]` Part 1: four pairs of marked triangles. For each: SSS, SAS, ASA, RHS, or not enough. Part 2: for the RHS pair, type the third side (Pythagoras’ theorem).
9. `[B]` RHS: a **right angle**, the **hypotenuse** and one other side. The four tests are SSS, SAS, ASA and RHS.

Section "Reasoning with the tests"
10. Choices: two triangles with two pairs of equal sides and a pair of equal angles that are not between them. Congruent by SAS; not enough information (right); congruent by ASA.
11. A triangle with two equal sides and its height drawn to the third side, making two right-angled triangles. The third side's length is given. Type the length of half of it. The win line: the two triangles are congruent by RHS, so the height cuts that side in half.
12. Put the steps of that argument in order.
13. A written argument that ends "so the triangles are congruent (AAA)". Tap the step that is wrong.
14. Choices: two triangles are known to have two pairs of equal angles. Which one extra fact would prove them congruent? A pair of matching sides equal (right); the third angles equal; that they look the same size.
15. Claims. "Triangles with the same three angles are congruent" (disagree). "RHS needs the hypotenuse and one other side of two right-angled triangles to match" (agree). "Two angles and a matching side are enough" (agree).

## Finish
- ASA: two angles and a matching side.
- RHS: right angle, hypotenuse, one other side.
- Three equal angles do not make triangles congruent.
- Four tests: SSS, SAS, ASA, RHS.

## Numbers
The run chooses the triangles and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
