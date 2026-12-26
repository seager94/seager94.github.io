# Brief: building-triangles

| | |
|---|---|
| Title | Which lengths make a triangle? |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP02, elaborations 1 (strips of paper made into triangles and quadrilaterals; the rigidity of triangles against the flexibility of quadrilaterals) and 2 (triangles from 3 given side lengths; "Can any 3 lengths be used to form the sides of a triangle?"). SA: "Shapes can be classified and compared by their geometrical properties". |
| Unit | Classifying shapes, lesson 1 of 4 |
| Copy from | `area-of-parallelograms` (`makeLean` in hinge mode: a hinged four-strip frame); `makePick` in `index-laws`. |
| New components | `makeStrips(host, o, ctx)`: three strips drawn to scale. The longest lies flat and the student swings the other two from its ends (drag the free ends, or two sliders) to try to make them meet; a gap or an overlap is shown, and the strips snap together when they can meet. `makeFrame(host, o, ctx)`: a frame of 3, 4 or 5 hinged strips with a "Push" control. A triangle does not move; the others change shape until the student adds a brace by tapping two corners. |
| Target misconception | Expecting any three lengths to make a triangle. No source claimed. |
| Terms | `quadrilateral`, `diagonal` |
| Not in this lesson | Naming triangles (next lesson). Constructions with compass and ruler (standard lessons). The words "triangle inequality". |

Scored cards: 13. Bridges: 2. Two-part: cards 7, 10.

## Cards

Section "Do the ends meet?"
1. Hook: `makeStrips` with one long strip and two short ones that cannot reach each other. Try to make a triangle, then choose: it makes a triangle; the two short strips cannot reach each other (right); the short strips are too long.
2. Three lengths that do work. Make the triangle. The check is that the ends meet.
3. Three lengths where the two shorter ones add to exactly the longest. Choices: they make a triangle; they lie flat along the long strip (right); they cannot reach.
4. `[B]` Three lengths make a triangle only when the two shorter lengths together are **longer** than the longest.

Section "Test without building"
5. Four sets of three lengths. For each: makes a triangle, or does not. Include one set where the two shorter lengths add to exactly the longest. This card surfaces the target misconception.
6. Choose all that apply: two sides are given. Which of five lengths could be the third side?
7. `[2P]` Two sides are given. Part 1: the third side must be shorter than what length? Part 2: and longer than what length?
8. Three fence rails of stated lengths. Choices: can they make a triangular garden bed? The reason is part of each choice.
9. Choices: how many different triangles can be made with three stated lengths that do work? Exactly one, though it can be turned or flipped (right); two; as many as you like.

Section "Rigid or not"
10. `[2P]` `makeFrame` with four strips. Part 1: push it, then choose: it keeps its shape; it changes shape (right). Part 2: tap two corners to add one brace that stops it moving.
11. `[B]` Three side lengths fix one triangle, so a triangle is rigid. Four side lengths do not fix a quadrilateral. A **diagonal** brace turns it into two triangles.
12. Choices: a garden gate has sagged into a parallelogram. Which extra piece of timber stops it? One from corner to opposite corner (right); a second rail across the middle; a taller post.
13. `makeFrame` with five strips. What is the smallest number of braces that makes it rigid? Typed, then shown.
14. Choices: why do roof trusses and bridges use triangles? A triangle cannot change shape unless a side changes length (right); triangles use the least material; triangles have the fewest corners.
15. Claims. "Any three lengths make a triangle if you arrange them the right way" (disagree). "Lengths of 4, 5 and 9 make a triangle" (disagree). "A frame of four strips can be pushed into a different shape without bending any strip" (agree).

## Finish
- The two shorter sides together must be longer than the longest side.
- If they add to exactly the longest, the triangle is flat.
- Three sides fix one triangle: it is rigid.
- A quadrilateral is not rigid until a diagonal splits it into triangles.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
