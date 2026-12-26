# Brief: translations-and-reflections

| | |
|---|---|
| Title | Translations and reflections |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP03, elaborations 1 (transform shapes in the Cartesian plane, describing and recording the transformations) and 2 (different ways to produce the same transformation). Translations, and reflections in the x-axis or the y-axis. SA: "Geometrical transformations of points and 2-dimensional shapes can be represented on a Cartesian plane". |
| Unit | Transformations, lesson 1 of 2 |
| Copy from | `plotting-points` (`makePlane`, `stillPlane`: the four-quadrant plane with tappable grid points); `makeBlanks` in the pilots for coordinates typed as two boxes; `makePick` in `index-laws`. |
| New components | `makeShape(host, o, ctx)`: on `makePlane`, a yellow shape (the object, corners labelled A, B, C) and a purple shape (the image, A′, B′, C′). Modes: place (the student taps the grid points of the image's corners in order); move (arrow buttons slide the image one unit at a time, and flip buttons reflect it in an axis); still (both are drawn). Grid points are at least 28 px apart at 390 px wide, so the plane shows −6 to 6 at most. `apply(points, t)` returns the image under a translation, a reflection in an axis or (for the next lesson) a rotation in quarter turns about a point. |
| Target misconception | Reflecting by sliding, so the image is not flipped, and reflecting in the other axis (Küchemann 1981). In translations, counting grid points, not steps. |
| Terms | `translation`, `reflection`, `image`, `coordinates` |
| Not in this lesson | Rotations (next lesson). Reflections in other lines. Enlargements (Year 8). Use shapes with no line of symmetry (a scalene right-angled triangle, an L or a flag), so that a slide and a flip can be told apart. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Translations"
1. Hook: a triangle and its image after a slide. The coordinates of A and A′ are given. Type the coordinates of B′, given B.
2. `makeShape` in move mode: translate the shape a stated number of units left and down. The check is the final position.
3. `[2P]` An object and its image. Part 1: type the translation as units right or left and units up or down. Part 2: type the image of a point that is not drawn, under the same translation. Plan for counting grid points (one too many).
4. `[B]` A **translation** slides every point the same distance in the same direction. Right or left changes x. Up or down changes y.

Section "Reflections"
5. A point and the y-axis as the mirror. Tap its image.
6. `makeShape` in place mode: reflect a triangle in the x-axis. Plan for an image that has been slid across the axis without flipping. This card surfaces the target misconception.
7. A point's coordinates are given. Type its image after a reflection in the y-axis. Plan for the other axis and for both signs changed.
8. `[2P]` An object and its image. Part 1, choices: which axis was the mirror? Part 2, choices: a reflection in the x-axis keeps x and changes the sign of y (right); keeps y and changes the sign of x; changes both signs.
9. `[B]` In a **reflection**, each point and its **image** are the same distance from the mirror line, on opposite sides, and the shape is flipped. In the x-axis, (x, y) goes to (x, −y). In the y-axis, (x, y) goes to (−x, y).

Section "Which one, and one after another"
10. Three pictures of an object and its image. For each: translation or reflection?
11. A translation followed by a second translation. Type the single translation that does the same job.
12. Choices: a shape is reflected in the y-axis, and its image is reflected in the y-axis again. Where does it end up? Where it started (right); twice as far from the axis; on the other side of the x-axis.
13. A triangle with one corner on the y-axis is reflected in the y-axis. Tap the corner that does not move.
14. A border pattern repeats one motif along a row. The coordinates of one point on two neighbouring motifs are given. Type the translation that takes each motif to the next.
15. Claims. "A reflection slides the shape to the other side of the axis without changing which way it faces" (disagree). "A translation changes the coordinates of every corner by the same amounts" (agree). "Reflecting in the x-axis changes the sign of the x-coordinate" (disagree).

## Finish
- Translation: every point moves the same distance in the same direction.
- Reflection: every point crosses the mirror line to the same distance on the other side, and the shape is flipped.
- x-axis as the mirror: y changes sign. y-axis as the mirror: x changes sign.
- Neither changes the size or shape.

## Numbers
The run chooses the shapes and coordinates and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Avoid points where two different transformations give the same image (a point on an axis, or a point with equal coordinates), except on card 13.
