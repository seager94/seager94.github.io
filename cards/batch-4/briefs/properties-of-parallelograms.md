# Brief: properties-of-parallelograms

| | |
|---|---|
| Title | Properties of parallelograms |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP02 (establish properties of quadrilaterals using congruent triangles and angle properties, and solve related problems explaining reasoning), elaborations 1 (properties of parallelograms using geometric properties and proof) and 2 (properties related to side lengths, parallel sides, angles, diagonals and symmetry). SA: "Relationships and properties of congruent and similar triangles can be used to deduce the properties of quadrilaterals". |
| Unit | Quadrilaterals and angles, lesson 2 of 3 |
| Copy from | `classifying-quadrilaterals` (`quadPic`, `makeQuad`, `props`); `congruence-asa-and-rhs` and `congruence-sss-and-sas` (`pairPic`, the tests); `reasoning-with-angles` (`makeSteps`); `makeOrder` in `backtracking`. |
| New components | `makeDiag(host, o, ctx)`: `makeQuad` with both diagonals drawn. The point where they cross is marked, and the four part-lengths, the two whole lengths and the angle between the diagonals are shown and update as a corner moves. A lock keeps the shape a parallelogram (or, next lesson, a rectangle, rhombus or kite) while it is dragged. |
| Target misconception | Reading a property off one drawing (the diagonals of a parallelogram look equal, or look as if they cut the corner angles in half), and using the property itself as its own reason. No source claimed. |
| Terms | `parallelogram`, `diagonal`, `congruent`, `alternate angles` |
| Not in this lesson | Rectangles, rhombuses, squares and kites (next lesson). Vector or coordinate proofs. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Sides and angles"
1. Hook: `makeDiag` locked as a parallelogram. Drag a corner and watch the diagonals. Choices: which is always true? They cut each other in half (right); they are equal; they meet at right angles.
2. A parallelogram cut by one diagonal into two triangles. Tap a pair of alternate angles made by the diagonal and a pair of parallel sides.
3. `[2P]` Part 1: put the steps of the argument in order: two pairs of alternate angles are equal; the diagonal is a side of both triangles; the triangles are congruent (ASA). Part 2, choices: so in a parallelogram, opposite sides are equal (right); all four sides are equal; the diagonal is equal to a side.
4. `[B]` In a **parallelogram**, opposite sides are equal and opposite angles are equal. The reason: a diagonal cuts it into two **congruent** triangles.

Section "Diagonals"
5. A parallelogram with its sides given as lengths. Type the side marked `?`.
6. One angle of a parallelogram is given. Type the angle next to it. Plan for the same size (that is the opposite angle).
7. The diagonals of a parallelogram cross at O. The length from one corner to O is given. Type the whole diagonal.
8. `[2P]` The two small triangles on opposite sides of O. Part 1, choices: which test shows they are congruent? ASA, from a pair of opposite sides and two pairs of alternate angles (right); AAA; SSS. Part 2, choices: so the diagonals bisect each other (right); are equal; are perpendicular.
9. `[B]` The **diagonals** of a parallelogram bisect each other: each cuts the other in half. They are not usually equal.

Section "Using the properties"
10. Choices: which is not true of every parallelogram? The diagonals are equal (right); opposite sides are equal; opposite angles are equal. This card surfaces the target misconception.
11. `makeDiag` unlocked: move the corners until the diagonals bisect each other. Choices: the shape you made is a parallelogram (right); a kite; a trapezium.
12. Three corners of a parallelogram on a Cartesian plane are given, in order. Tap the fourth.
13. Two sides of a parallelogram that meet at a corner are given. Type its perimeter.
14. Choices: a parallelogram that is not a rectangle or a rhombus has how many lines of symmetry? None, though a half turn about its centre fits it onto itself (right); 2; 4.
15. Claims. "The diagonals of every parallelogram are equal" (disagree). "Opposite angles of a parallelogram are equal" (agree). "Angles next to each other in a parallelogram add to 180°" (agree).

## Finish
- Opposite sides of a parallelogram are equal; opposite angles are equal.
- Angles next to each other add to 180°.
- The diagonals bisect each other.
- Each property is proved with congruent triangles, not read off a drawing.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
