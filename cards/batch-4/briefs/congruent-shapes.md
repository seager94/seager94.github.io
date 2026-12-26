# Brief: congruent-shapes

| | |
|---|---|
| Title | Congruent shapes |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01, elaborations 1 (what it means for shapes to be congruent or similar), 5 (compare sides and angles under a transformation: what changes, what stays the same) and 6 (2 shapes are congruent if one lies exactly on the other after translations, reflections and rotations; the matching sides and angles are equal). SA: "Congruency and similarity can be established and used for triangles and other shapes to describe position, location and properties". |
| Unit | Congruence, lesson 1 of 3 |
| Copy from | `translations-and-reflections` and `rotations` (`makeShape`, `apply`); `classifying-quadrilaterals` (`quadPic`); `makePick` in `index-laws`. |
| New components | `makeFit(host, o, ctx)`: two shapes on a grid. The student moves one with slide, flip and quarter-turn buttons to try to lay it exactly on the other; a fit is reported, and the moves used are listed. `pairPic(o)`: two shapes side by side with their corners lettered and any sides or angles labelled; sides and angles are tappable. The next five lessons copy both. |
| Target misconception | Calling a flipped or turned copy a different shape, calling an enlarged copy congruent, and matching sides by where they sit on the page. No source claimed. |
| Terms | `congruent`, `corresponding sides`, `transformation` |
| Not in this lesson | The tests for congruent triangles (next two lessons). Similar shapes (next unit). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "An exact fit"
1. Hook: `makeFit` with two L shapes, one flipped and turned. Lay one exactly on the other. The check is the fit.
2. Choices: a shape and a larger copy of it. Are they congruent? No, the same shape and a different size (right); yes, they are the same shape; yes, the angles match.
3. `[2P]` Part 1, choose all that apply: five shapes, which are congruent to shape A? A turned one, a flipped one and one that is both (right); an enlarged one; a stretched one. Part 2, choices: which transformations lay A on the flipped and turned one?
4. `[B]` **Congruent** shapes have the same shape and the same size. One fits exactly on the other after translations, reflections and rotations.

Section "Matching parts"
5. `pairPic` with two congruent triangles, one turned. Tap the side that matches a named side.
6. One angle of the first triangle is given. Type the size of the matching angle in the second.
7. Two congruent quadrilaterals, one turned, with some sides labelled. Type the side marked `?`. Plan for the side in the same place on the page. This card surfaces the target misconception.
8. `[2P]` Part 1: a shape is reflected. For each of side lengths, angles, area and which way it faces: changes, or stays the same. Part 2: a shape is enlarged. For each of side lengths and angles: changes, or stays the same.
9. `[B]` In congruent shapes, matching sides are equal and matching angles are equal. Name the corners in matching order: triangle ABC is congruent to triangle PQR means A matches P, B matches Q and C matches R.

Section "Congruent or not?"
10. Choices: triangle ABC is congruent to triangle PQR. Which side equals BC? QR (right); PQ; PR.
11. Three pairs of rectangles given by their side lengths. For each: congruent, or not. Include a pair with the same sides in the other order, and a pair with the same area and different sides.
12. Choices: two shapes have the same perimeter. They must be congruent; they might or might not be (right); they cannot be.
13. A shape with three possible cuts drawn. Tap the cut that makes two congruent pieces.
14. A triangle on a Cartesian plane and its image after a translation and a reflection. One side of the object is given. Type the length of the matching side of the image.
15. Claims. "A shape and its mirror image are not congruent, because one is back to front" (disagree). "Congruent shapes have equal matching sides and equal matching angles" (agree). "Two shapes with the same area are congruent" (disagree).

## Finish
- Congruent: same shape and same size.
- Slides, flips and turns do not change size or shape.
- Matching sides and matching angles are equal.
- The order of the letters tells you which parts match.

## Numbers
The run chooses the shapes and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Use shapes with no symmetry.
