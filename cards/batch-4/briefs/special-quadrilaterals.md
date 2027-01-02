# Brief: special-quadrilaterals

| | |
|---|---|
| Title | Rhombuses, rectangles, squares and kites |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP02, elaborations 1 (properties of squares, rectangles, rhombuses and kites using geometric properties and proof), 2 (properties related to side lengths, parallel sides, angles, diagonals and symmetry) and 3 (properties of triangles and quadrilaterals in designs such as car jacks and scissor lifts). SA: as for `properties-of-parallelograms`. |
| Unit | Quadrilaterals and angles, lesson 3 of 3 |
| Copy from | `properties-of-parallelograms` (`makeDiag` and its locks); `classifying-quadrilaterals` (`quadPic`, `props`); `finding-a-shorter-side` for the rhombus; `makeMatch` in `factorised-form`; `makePick` in `index-laws`. |
| New components | None. `makeDiag` is used locked as a rectangle, a rhombus and a kite. |
| Target misconception | Giving every parallelogram the special properties (equal diagonals, perpendicular diagonals), and mixing up which diagonal property belongs to which shape (de Villiers 1994; Fujita and Jones 2007). |
| Terms | `rhombus`, `rectangle`, `kite`, `diagonal`, `perpendicular` |
| Not in this lesson | Trapezium properties beyond one pair of parallel sides. Area formulas that use diagonals. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

Fixed facts (do not change). Rectangle: diagonals are equal and bisect each other. Rhombus: diagonals bisect each other at right angles and cut the corner angles in half. Square: all of these. Kite: diagonals are perpendicular; the one that is a line of symmetry cuts the other in half; the two angles between unequal sides are equal. Lines of symmetry: rectangle 2, rhombus 2, square 4, kite 1, other parallelograms 0.

## Cards

Section "Diagonals of rectangles and rhombuses"
1. Hook: `makeDiag` locked as a parallelogram, with a control that straightens it into a rectangle. Choices: what becomes true of the diagonals? They are now equal (right); they now meet at right angles; nothing changes.
2. `makeDiag` locked as a rhombus. Choices: the diagonals always meet at 90° (right); 60°; an angle that changes.
3. `[2P]` Part 1: for a rectangle and for a rhombus, pick yes or no for each of: diagonals equal; diagonals bisect each other; diagonals perpendicular. Part 2: the same three picks for a square (all yes).
4. `[B]` **Rectangle**: equal diagonals that bisect each other. **Rhombus**: diagonals that bisect each other at right angles. A square has both.

Section "Finding lengths and angles"
5. A rectangle whose diagonals cross at O, with the length from a corner to O given. Type the other diagonal.
6. A rhombus with both diagonals given (twice a 3, 4, 5 triangle or another triple). Type the side length.
7. One corner angle of a rhombus is given, with the diagonal through it. Type one of the two angles the diagonal makes there.
8. `[2P]` `makeDiag` locked as a kite. Part 1: tap the diagonal that is cut in half by the other. Part 2: three of the kite's angles are given (the unequal pair and one of the equal pair); type the fourth.
9. `[B]` **Kite**: two pairs of equal sides next to each other. Its diagonals are **perpendicular**, and the one that is a line of symmetry cuts the other in half.

Section "Which shape?"
10. Choices: "My diagonals are equal and bisect each other, and they are not perpendicular." Rectangle (right); rhombus; kite.
11. Choices: "My diagonals bisect each other at right angles, and they are not equal." Rhombus (right); rectangle; square. This card surfaces the target misconception.
12. Match five shapes to their number of lines of symmetry, using the fixed facts.
13. A car jack shaped as a rhombus with a stated side and a stated width across (one diagonal). Type its height (the other diagonal). The numbers use a Pythagorean triple.
14. Choices: a parallelogram with one right angle must be a rectangle (right); a rhombus; a kite.
15. Claims. "The diagonals of every parallelogram meet at right angles" (disagree). "A square's diagonals are equal and perpendicular" (agree). "Both diagonals of a kite are cut in half" (disagree).

## Finish
- Rectangle: equal diagonals.
- Rhombus: perpendicular diagonals.
- Square: both.
- Kite: perpendicular diagonals, and only one of them is cut in half.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
