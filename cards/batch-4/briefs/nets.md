# Brief: nets

| | |
|---|---|
| Title | Nets of prisms and pyramids |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP01, elaborations 1 (take packaging apart to find its shapes and nets) and 2 (which nets make a cube, a rectangular prism, a triangular prism or a pyramid). SA: "Objects can be represented in two-dimensions in different ways". |
| Unit | Nets and views, lesson 1 of 3 |
| Copy from | `volume-of-rectangular-prisms` (`boxPic`), `volume-of-prisms` (`prismPic`) for the solids; `makeMatch` in `factorised-form`. |
| New components | `makeNet(host, o, ctx)`: a net drawn from a list of faces (squares, rectangles, triangles) and the edges they share. Faces and edges are tappable (at least 32 px). Tapping an edge highlights the edge it meets when the net is folded, from a pairing table in the net's data. A "Fold" button shows the net folding into its solid; a CSS 3D fold is wanted for the cube nets, and a sequence of still frames is acceptable for the others (say which in the log). |
| Target misconception | Any six joined squares fold into a cube: counting the faces without checking where they land. No source claimed. |
| Terms | `net`, `face`, `edge`, `prism`, `pyramid` |
| Not in this lesson | Surface area. Views and isometric drawings (next two lessons). Cylinders and cones. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

Fixed facts (do not change): a cube has 11 different nets. Six squares in a straight row do not fold into a cube, and neither does any shape that contains a 2 by 2 block of squares (so a 2 by 3 rectangle does not). The cross (a row of four with one square on each side) does.

## Cards

Section "Unfolding a cube"
1. Hook: choices, three flat shapes made of squares. Which one folds into a cube? A cross (right); a 2 by 3 rectangle; a shape with only five squares.
2. `[2P]` `makeNet` with a cube net and one face marked. Part 1: tap the face that ends up opposite the marked face. Part 2: one edge is marked, tap the edge that joins it.
3. Choose all that apply: five shapes, each of six squares. Which fold into a cube? Use the fixed facts: three that do and two that do not (the straight row and the 2 by 3 rectangle). This card surfaces the target misconception; wrong picks fold on screen and show two faces landing together.
4. `[B]` A **net** is a flat shape that folds into a solid. It has every **face** once, joined so that no two faces land on top of each other.

Section "Prisms"
5. A labelled box. Its net has six rectangles: how many of each size? Three boxes to type in.
6. A net of a rectangular prism with one face missing and three marked places where it could go. Choices: which place does not work?
7. Choices: the net of a triangular prism is made of 2 triangles and 3 rectangles (right); 3 triangles and 2 rectangles; 2 triangles and 2 rectangles.
8. `[2P]` Part 1: match four solids to their nets (cube, rectangular prism, triangular prism, square pyramid). Part 2: on the triangular prism's net, one side of a triangle is marked. Tap the rectangle edge it joins.
9. `[B]` A **prism's** net has two matching ends and one rectangle for each side of the end.

Section "Pyramids and packaging"
10. Choices: which net folds into a square pyramid? A square with a triangle on each side (right); a square with triangles on three sides; four triangles in a row.
11. A net of a triangular prism. How many faces, and how many edges, will the solid have? Two boxes. Plan for counting the edges of the flat net.
12. A box with given length, width and height is unfolded into a cross-shaped net. How long is the net from top to bottom? Plan for length + width + height.
13. A die: opposite faces add to 7. A cube net shows some of the numbers. Type the number that goes on the blank face.
14. Choices: a chocolate box shaped as a triangular prism is cut along some edges and laid flat. Which drawing could be its net? Three drawings, one with the triangles on the same long side of the rectangles in a way that cannot fold.
15. Claims. "Any six squares joined edge to edge fold into a cube" (disagree). "A triangular prism has 5 faces, so its net has 5 shapes" (agree). "A square pyramid's net has 1 square and 4 triangles" (agree).

## Finish
- A net has every face of the solid once.
- The faces must be joined so that none overlap when folded.
- Prism: two matching ends and a rectangle for each side of the end.
- Pyramid: one base and a triangle for each side of the base.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. For each net used, record in this section how you checked that it does or does not fold.
