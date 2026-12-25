# Brief: volume-of-rectangular-prisms

| | |
|---|---|
| Title | Volume of rectangular prisms |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M02, elaborations 1 (build a rectangular prism from unit cubes; the volume is the product of the 3 edge lengths, or the area of the base times the height) and 3 (floor area and number of floors of a building). SA: "Measurable attributes of 2-dimensional shapes and 3-dimensional objects can be determined based on the known properties of the shape or solid". |
| Unit | Area and volume, lesson 3 of 4 |
| Copy from | The pilots for `makeAnswer`, `makeChoices`, `makeClaims`, `whyBox`. No earlier lesson draws solids. |
| New components | `makeCubes(host, o, ctx)`: a rectangular prism built from unit cubes, drawn in an oblique view from length, width and height, one layer at a time (an "Add a layer" button; layers shaded alternately; an option to lift the top layers to show the hidden cubes). `boxPic(o)`: a still rectangular prism, to scale, with its three edges labelled and no cubes. The next lesson and the Year 7 Space lessons copy both. |
| Target misconception | Counting only the cubes or faces that can be seen, without the layer structure (Battista and Clements 1996). Also adding the three edge lengths. |
| Terms | `volume`, `prism` |
| Not in this lesson | Triangular prisms (next lesson). Capacity in litres (Year 8). Surface area. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "Layers of cubes"
1. Hook: a block built from unit cubes, with at least one cube hidden from view. How many cubes make the block? Typed. Plan for the number of cubes that can be seen and for the number of square faces that can be seen. This card surfaces the target misconception: on a wrong answer the layers lift apart.
2. `[2P]` A larger block. Part 1: how many cubes in the bottom layer? Part 2: how many cubes in the whole block? Plan for layer + layers (added) and for one layer only.
3. `makeCubes`: the bottom layer is given. Add layers until the block holds a stated number of cubes. The check is the number of layers.
4. `[B]` **Volume** counts the cubes that fill a space. A cube with 1 cm edges is 1 cm³. Volume = cubes in one layer × number of layers.

Section "Length × width × height"
5. A labelled box with no cubes drawn. Type the volume. Plan for the sum of the three edges and for length × width only.
6. Choose all that apply: which boxes have the same volume as box A? One is box A turned on its side, one has different edges with the same product, one has the same edge total and a different product.
7. Choices: lengths in cm, so the volume is in: cm; cm²; cm³ (right). Feedback: three lengths are multiplied.
8. `[2P]` A room: the floor area and the height are given, not the length and width. Part 1: choices, which calculation gives the volume? floor area × height (right); floor area + height; floor area × height × height. Part 2: type the volume.
9. `[B]` Volume of a rectangular prism = length × width × height = **area of the base × height**.

Section "Using it"
10. A building: the floor area of one floor, the number of floors and the height of each floor. Type the volume. Plan for floor area × number of floors (the height of a floor is left out).
11. The volume and two edges are given. Type the third edge.
12. A cube with a given edge. Type the volume. Plan for 3 × edge and for edge × edge.
13. Choices: a box's height is doubled and its base stays the same. Its volume: doubles (right); goes up by 2; is 8 times as large.
14. A fish tank: length, width and tank height are given, and the water is filled to a lower depth. Type the volume of the water. Plan for the volume of the whole tank.
15. Claims. Three students and one box: one adds the three edges (disagree); one multiplies the three edges (agree); one counts the cubes on the outside faces of a drawing (disagree).

## Finish
- Volume counts the unit cubes that fill a solid, including the ones you cannot see.
- Cubes in one layer × number of layers.
- Volume = length × width × height = area of the base × height.
- Volume is measured in cubic units: cm³, m³.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
