# Brief: isometric-drawings

| | |
|---|---|
| Title | Isometric drawings |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP01, elaborations 4 (build objects by interpreting isometric drawings) and 5 (use isometric and square grid paper to draw views); "discuss and reason about the advantages and disadvantages of different representations". SA: "Objects can be represented in two-dimensions in different ways". |
| Unit | Nets and views, lesson 3 of 3 |
| Copy from | `top-front-and-side-views` (`makeBuild`, `viewGrid`, `views`). |
| New components | `isoPic(o)`: an isometric drawing of a cube building, generated from its height map and a viewing corner, on a grid of dots, with the top, left and right faces in three tones and the front marked with an arrow. Hidden cubes are not drawn. `makeBuild` gains an option to show its live drawing with `isoPic`, so the student builds on the base grid and sees the isometric drawing form. The student does not draw lines on dot paper: that is too fine for a phone. |
| Target misconception | Counting the faces or cubes that can be seen and missing the cubes underneath and behind (Battista and Clements 1996). |
| Terms | `isometric drawing`, `view`, `face` |
| Not in this lesson | Perspective drawings with vanishing points. Drawing freehand on isometric paper (standard lessons). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "Reading an isometric drawing"
1. Hook: an isometric drawing of a building in which at least two cubes cannot be seen. How many cubes? Typed. Plan for the number of cubes that show. This card surfaces the target misconception: on a wrong answer the building comes apart in layers.
2. `[2P]` A second building. Part 1: how many cubes in the bottom layer? Part 2: how many altogether?
3. Choices: an isometric drawing and three top views with heights. Which top view matches?
4. `[B]` An **isometric drawing** shows three faces of a solid at once. Every cube above the bottom layer sits on another cube, even when you cannot see that cube.

Section "Drawings and views"
5. Choices: an isometric drawing with the front marked. Which is its top view?
6. The same kind of drawing. Shade its front view on a grid.
7. `makeBuild`: build the solid shown in an isometric drawing. The check compares height maps.
8. `[2P]` Part 1: three views are given, build the solid. Part 2, choices: which of three isometric drawings shows your solid from the back-left corner?
9. `[B]` The same solid looks different from each corner. An arrow shows which side is the front.

Section "Which drawing for which job?"
10. Choices: which drawing shows the exact shape of the ground a building covers? The top view (right); an isometric drawing; the front view.
11. Choices: which drawing gives the best idea of the whole building at a glance? An isometric drawing (right); the side view; the top view without heights.
12. Choices: which drawing cannot hide a cube? A top view with heights written in (right); an isometric drawing; a front view.
13. Three pairs of isometric drawings. For each pair: the same solid seen from two corners, or two different solids?
14. An isometric drawing of a part-built box of stated size. How many more cubes complete the box? Typed.
15. Claims. "You can count the cubes in an isometric drawing by counting the cubes you can see" (disagree). "An isometric drawing shows three faces of a cube building at once" (agree). "A front view shows how far back each cube is" (disagree).

## Finish
- An isometric drawing shows the top and two sides together.
- Cubes can be hidden underneath and behind.
- Views are flat and exact; an isometric drawing gives the overall picture.
- Use more than one drawing when one of them hides something.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Record each building as its height map.
