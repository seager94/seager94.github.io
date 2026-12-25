# Brief: classifying-quadrilaterals

| | |
|---|---|
| Title | Classifying quadrilaterals |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP02, elaboration 4 (describe, compare and contrast squares, rectangles, rhombuses, parallelograms, kites and trapeziums, explaining the relationships between these shapes). SA: "Shapes can be classified and compared by their geometrical properties". |
| Unit | Classifying shapes, lesson 3 of 4 |
| Copy from | `classifying-triangles` (`makeGeo`, the pegboard); `area-of-parallelograms` (`paraPic`); `makePick` in `index-laws`; `makeMatch` in `factorised-form`. |
| New components | `quadPic(o)`: a quadrilateral drawn to scale from its corners, with tick marks on equal sides, arrowheads on parallel sides and right-angle marks, all worked out from the corners. `makeQuad(host, o, ctx)`: `makeGeo` with four corners and a live list of properties (pairs of parallel sides, equal sides, right angles). `props(points)` returns those properties so that a check can ask for "a parallelogram that is not a rectangle". The next lesson and the Year 8 quadrilateral lessons copy these. |
| Target misconception | Keeping the families apart: a square is not a rectangle, a rectangle is not a parallelogram (de Villiers 1994; Fujita and Jones 2007). Also naming by the usual picture (a square on its corner is called a diamond). |
| Terms | `quadrilateral`, `parallelogram`, `rectangle`, `rhombus`, `trapezium`, `kite` |
| Not in this lesson | Diagonal properties and proofs with congruent triangles (Year 8). Do not ask whether a parallelogram is a trapezium, or whether a rhombus is a kite: textbooks differ on those, and no card may depend on them. |

Scored cards: 13. Bridges: 2. Two-part: cards 6, 12.

## Cards

Section "Named by properties"
1. Hook: a square drawn standing on one corner. Choices: is it still a square? Yes, it has four equal sides and four right angles (right); no, it is a diamond; no, a square has level sides.
2. A parallelogram with its marks. Tick each property that is true: opposite sides parallel; opposite sides equal; four right angles; four equal sides.
3. Match four marked shapes to trapezium, kite, rhombus and rectangle.
4. `[B]` A **quadrilateral** is named by its properties: parallel sides, equal sides, right angles. Not by which way up it is.

Section "Families"
5. Choices: which is true of every rectangle? Its opposite sides are parallel (right); all its sides are equal; none of its sides are parallel. The win line: so every rectangle is a parallelogram.
6. `[2P]` Part 1, choices: a rectangle is a quadrilateral with four right angles. Does a square have four right angles? Yes (right). Part 2, choices: so every square is a rectangle (right); every rectangle is a square; squares and rectangles are separate. This card surfaces the target misconception.
7. Choices: a rhombus has four equal sides. Which other shape always has four equal sides? Square (right); rectangle; trapezium. The win line: every square is a rhombus.
8. Three statements, each always, sometimes or never true: a rectangle is a square (sometimes); a square is a parallelogram (always); a parallelogram has exactly one pair of parallel sides (never).
9. `[B]` A square has every property of a **rectangle** and every property of a **rhombus**, so it is both. Rectangles and rhombuses are **parallelograms**.

Section "Make it and name it"
10. `makeQuad`: make a parallelogram that is not a rectangle.
11. `makeQuad`: make a kite that does not have four equal sides.
12. `[2P]` `makeQuad` starting from a rectangle. Part 1: move corners to make it a square. Part 2, choices: is your square still a rectangle? Yes, it still has four right angles (right); no.
13. Choices: "I have four right angles, and my sides are not all equal." The best name is rectangle (right); square; rhombus.
14. Choices: a shape has four equal sides and four right angles. It can be called a parallelogram, a rectangle, a rhombus or a square. Which name says the most about it? Square (right).
15. Claims. "A square is not a rectangle, because its sides are all equal" (disagree). "Every rectangle is a parallelogram" (agree). "A square turned onto its corner becomes a different shape" (disagree).

## Finish
- Quadrilaterals are named by their properties.
- Parallelograms: both pairs of opposite sides parallel.
- A rectangle is a parallelogram with right angles; a rhombus is a parallelogram with equal sides.
- A square is both a rectangle and a rhombus.

## Numbers
The run chooses the shapes and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
