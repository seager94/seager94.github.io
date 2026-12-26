# Brief: rotations

| | |
|---|---|
| Title | Rotations and combined transformations |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP03 (rotations about a given point), elaborations 1 (transform shapes and record the transformations), 2 (different ways to produce the same transformation) and 3 (patterns from combinations of translations, reflections and rotations). SA: "Geometrical transformations of points and 2-dimensional shapes can be represented on a Cartesian plane". |
| Unit | Transformations, lesson 2 of 2 |
| Copy from | `translations-and-reflections` (`makeShape`, `apply`). |
| New components | `makeShape` gains a rotate mode: a marked centre, a turn-left and a turn-right button (a quarter turn each), and an arm drawn from the centre to one corner that turns with the shape. No new function is needed if `apply` already handles quarter turns about a point. |
| Target misconception | Turning a shape about its own middle or corner when another centre is given, and mixing up clockwise with anticlockwise (Küchemann 1981). |
| Terms | `rotation`, `image`, `transformation`, `origin` |
| Not in this lesson | Angles other than quarter, half and three-quarter turns. Rotational symmetry. Enlargements (Year 8). Use shapes with no symmetry, as in the last lesson. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Turning about a point"
1. Hook: an L shape near the origin and three possible images after a quarter turn clockwise about the origin. Choices: the right one; the anticlockwise one; one turned about the shape's own corner.
2. A point with given coordinates. Tap its image after a quarter turn clockwise about the origin. The arm from the origin is shown.
3. `[2P]` Part 1: tap the image of a point after a half turn about the origin. Part 2, choices: for a half turn, does it matter whether you turn clockwise or anticlockwise? No, both end in the same place (right); yes.
4. `[B]` A **rotation** turns every point about a fixed centre through the same angle. Each point stays the same distance from the centre.

Section "Shapes"
5. `makeShape` in place mode: rotate a triangle a quarter turn anticlockwise about the origin.
6. Rotate a shape a quarter turn about a marked point that is not the origin and not on the shape. Plan for a turn about the shape's own corner. This card surfaces the target misconception.
7. An object and its image after a quarter turn. Three points are marked. Tap the centre of rotation.
8. `[2P]` A point's coordinates are given. Part 1: type its image after a quarter turn anticlockwise about the origin. Part 2: type its image after a half turn about the origin.
9. `[B]` Half turn about the **origin**: both coordinates change sign. Quarter turn: the two numbers swap places and one changes sign. Check which one on the grid.

Section "Putting transformations together"
10. Three pictures of an object and its image. For each: translation, reflection or rotation?
11. Choices: a shape is reflected in the x-axis and its image is reflected in the y-axis. Which single transformation does the same job? A half turn about the origin (right); a translation; a reflection in the x-axis.
12. How many quarter turns clockwise end in the same place as one quarter turn anticlockwise? Typed.
13. Choose all that apply: which of these stay the same under a translation, a reflection or a rotation? Side lengths, angles and area (right); position; which way the shape faces.
14. A pinwheel pattern made from one triangle turned about a point in quarter turns. Choices: which transformation takes blade 1 to blade 2? A quarter turn about the centre (right); a reflection in the x-axis; a translation.
15. Claims. "To rotate a shape about the origin, turn it about its own middle" (disagree). "After a half turn about the origin, (3, −2) goes to (−3, 2)" (agree). "A rotation changes the lengths of the sides" (disagree).

## Finish
- A rotation needs a centre, an angle and a direction.
- Every point stays the same distance from the centre.
- Half turn about the origin: both coordinates change sign.
- Translations, reflections and rotations all keep the size and shape.

## Numbers
The run chooses the shapes and coordinates and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
