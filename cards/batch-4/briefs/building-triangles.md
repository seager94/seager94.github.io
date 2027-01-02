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
Chosen by the run (28 Dec 2026). "Makes a triangle" means the two shorter lengths together are longer than the longest.

1. Strips 12 cm, 4 cm, 5 cm. 4 + 5 = 9, less than 12: a gap of 3 cm when both lie flat. Answer: the two short strips cannot reach each other. Wrong: they make a triangle; the short strips are too long.
2. Strips 10 cm, 6 cm, 7 cm. 6 + 7 = 13, more than 10. Answer: the ends meet (the 6 cm strip about 43.5° and the 7 cm strip about 36.2° up from flat).
3. Strips 14 cm, 6 cm, 8 cm. 6 + 8 = 14 exactly. Answer: they lie flat along the long strip. Wrong: a triangle; cannot reach.
5. Sets 8, 3, 4 (no: 7 < 8); 6, 10, 5 (yes: 11 > 10); 9, 2, 7 (no: 9 = 9); 7, 13, 7 (yes: 14 > 13).
6. Sides 5 cm and 9 cm. Third side from 3, 4, 6, 13, 14 cm. Answer: 6 and 13. Wrong: 3 (too short), 4 (5 + 4 = 9, flat), 14 (5 + 9 = 14, flat).
7. Sides 7 cm and 12 cm. Part 1: shorter than 19. Wrong: 12 and 7 (a given side), 18 (largest whole number), 5 (the difference), 84 (the product). Part 2: longer than 5. Wrong: 7 and 12 (a given side), 6 (smallest whole number), 19 (part 1), 0 or 1.
8. Rails 2 m, 5 m, 8 m. 2 + 5 = 7, less than 8: a gap of 1 m. Answer: No, 2 m + 5 m is less than 8 m. Wrong: any three rails work; 2 m + 8 m is more than 5 m; the rails are all different.
9. Strips 8 cm, 5 cm, 7 cm (5 + 7 = 12, more than 8). Answer: exactly one triangle. Wrong: two; as many as you like.
10. Frame of 4 strips (8, 5.5, 8, 5.5 units, not labelled). Part 1: it changes shape. Part 2: a brace between opposite corners (either diagonal). Wrong: two corners that are already joined.
12. Gate sagged into a parallelogram. Answer: a piece from corner to opposite corner. Wrong: a second rail across the middle; a taller post.
13. Frame of 5 strips. Answer 2 braces (5 − 3). Wrong: 1 (as for four strips), 0, 3 (the number of triangles), 5 (the number of strips, and of diagonals).
14. Answer: a triangle cannot change shape unless a side changes length. Wrong: least material; fewest corners.
15. Claims: any three lengths (disagree); 4 cm, 5 cm and 9 cm (disagree: 4 + 5 = 9); four strips can be pushed into a different shape (agree).

```python
from math import acos, degrees, sqrt, cos, radians

def tri(*s):
    s = sorted(s)
    return s[0] + s[1] > s[2]

# 1
assert not tri(12, 4, 5) and 4 + 5 == 9 and 12 - 9 == 3
# 2: the ends meet, at angles that fit under the picture's height of 5.6 units
assert tri(10, 6, 7) and 6 + 7 == 13
al = degrees(acos((36 + 100 - 49) / (2 * 6 * 10))); be = degrees(acos((49 + 100 - 36) / (2 * 7 * 10)))
assert abs(al - 43.5) < 0.1 and abs(be - 36.2) < 0.1 and al < 68 and be < 53
# 3: exactly the longest, so flat and not a triangle
assert 6 + 8 == 14 and not tri(14, 6, 8)
# 5
assert [tri(8, 3, 4), tri(6, 10, 5), tri(9, 2, 7), tri(7, 13, 7)] == [False, True, False, True]
assert 3 + 4 == 7 and 5 + 6 == 11 and 2 + 7 == 9 and 7 + 7 == 14
# 6: only 6 and 13 work, and the limits are 4 and 14
assert [x for x in (3, 4, 6, 13, 14) if tri(5, 9, x)] == [6, 13]
assert 9 - 5 == 4 and 9 + 5 == 14 and 5 + 3 == 8 and 5 + 6 == 11
# the Why? pictures of card 6 are drawn at the angles that give third sides of 6 cm and 13 cm
assert abs(sqrt(25 + 81 - 90 * cos(radians(38.94))) - 6) < 0.01 and abs(sqrt(25 + 81 - 90 * cos(radians(134.43))) - 13) < 0.01
# 7: every whole length from 6 to 18 works, 5 and 19 do not; no planned wrong answer is right
assert 7 + 12 == 19 and 12 - 7 == 5
assert [x for x in range(1, 30) if tri(7, 12, x)] == list(range(6, 19))
assert all(w != 19 for w in (12, 7, 18, 5, 84)) and all(w != 5 for w in (7, 12, 6, 19, 0, 1))
assert 19 not in (7, 12) and 5 not in (7, 12)
# the Why? pictures of card 7: third sides of 18.8 cm and 5.2 cm
assert abs(sqrt(49 + 144 - 168 * cos(radians(162.7))) - 18.8) < 0.01 and abs(sqrt(49 + 144 - 168 * cos(radians(8.9))) - 5.2) < 0.01
# 8
assert not tri(2, 5, 8) and 2 + 5 == 7 and 8 - 7 == 1 and 2 + 8 > 5
# 9
assert tri(8, 5, 7) and 5 + 7 == 12
al9 = degrees(acos((25 + 64 - 49) / (2 * 5 * 8))); be9 = degrees(acos((49 + 64 - 25) / (2 * 7 * 8)))
assert abs(al9 - 60) < 0.01 and be9 < 48
# 13: a frame of n strips needs n - 3 braces (n corners: 2n - 3 rods make it rigid, and it has n)
assert (2 * 5 - 3) - 5 == 2 and (2 * 4 - 3) - 4 == 1 and (2 * 3 - 3) - 3 == 0
assert all(w != 2 for w in (1, 0, 3, 5))
# 15
assert not tri(4, 5, 9) and 4 + 5 == 9
# no two cards use the same set of lengths
sets = [(4, 5, 12), (6, 7, 10), (6, 8, 14), (3, 4, 8), (5, 6, 10), (2, 7, 9), (7, 7, 13), (2, 5, 8), (5, 7, 8), (4, 5, 9)]
assert len(set(sets)) == len(sets)
```
