# Brief: similar-triangles

| | |
|---|---|
| Title | Similar triangles |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01 ("identify the conditions for ... similarity of triangles"), elaboration 4 (tests for similarity in problems involving plane shapes). SA: "Comparison of the measure of sides and angles between 2 triangles can establish a relationship of congruence or similarity from which unknown measures can be deduced". |
| Unit | Similarity, lesson 2 of 3 |
| Copy from | `similar-shapes` (`makeEnlarge`); `congruent-shapes` (`pairPic`); `angles-in-a-triangle` (`triAnglePic`); `angles-on-parallel-lines` (`anglePic`) for a line parallel to one side; `makePick` in `index-laws`. |
| New components | `nestPic(o)`: a triangle with a line drawn across it parallel to one side, making a smaller triangle inside the larger one; either triangle can be highlighted and lifted out so the two are seen side by side. |
| Target misconception | Matching sides by where they sit in the picture, and in a nested pair using part of a side where the whole side is needed. Also finding a missing side by a difference instead of a ratio (Hart 1984). |
| Terms | `similar`, `scale factor`, `corresponding sides` |
| Not in this lesson | Trigonometry (Year 9). Formal proofs of similarity. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 7.

## Cards

Section "Equal angles"
1. Hook: two triangles of different sizes with the same three angles. Choices: are they similar? Yes, equal angles give the same shape (right); no, they are different sizes; only if they are the same way up.
2. `[2P]` Two triangles, each with two angles given (the same two sizes). Part 1: type the third angle of each (one box). Part 2, choices: the triangles are similar (right); congruent; neither.
3. `pairPic` with two similar triangles, one turned. Tap the side that matches a named side (the one opposite the equal angle).
4. `[B]` Two triangles are **similar** if two angles of one equal two angles of the other. The third angles then match too.

Section "Sides in the same ratio"
5. Two triangles with all sides given, one a multiple of the other. Type the scale factor.
6. Choices: two triangles with all sides given, where two pairs fit a scale factor and the third does not. Similar? No (right); yes.
7. `[2P]` Two similar triangles with a pair of matching sides given and one more side of the first. Part 1: the scale factor. Part 2: the matching side of the second.
8. `nestPic`: lengths are given along one side (the part above the line and the part below it), with the short parallel side. Type the long parallel side. Plan for using only the lower part of the side. This card surfaces the target misconception.
9. `[B]` In similar triangles, matching sides are in the same ratio. Find the scale factor from a pair you know, then use it on the side you want.

Section "Using similar triangles"
10. A pole of stated height casts a shadow of stated length. At the same time a tree's shadow is a stated length. Type the height of the tree.
11. Three pairs of triangles. For each: similar because of equal angles; similar because of sides in the same ratio; not similar.
12. Choices: two triangles with two pairs of sides in the same ratio and the angles between them equal. Similar (right); not enough information; congruent.
13. Choices: two similar triangles have a scale factor of 1. They are congruent (right); not similar; the same triangle.
14. A ramp rises a stated height over a stated run. A longer ramp with the same slope has a stated run. Type its rise.
15. Claims. "Triangles with the same angles are similar" (agree). "If one side of a triangle is 2 longer than the matching side of a similar triangle, every side is 2 longer" (disagree). "Similar triangles with scale factor 1 are congruent" (agree).

## Finish
- Two equal angles are enough for similar triangles.
- Matching sides are opposite equal angles.
- Matching sides are in the same ratio: the scale factor.
- In a nested pair, use whole sides of each triangle.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
