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
Chosen by the build run. Every block and box is drawn from its three edge lengths in one oblique view (length across, width going back at half length, height up), so the pictures are to scale. "Seen" means the cubes with a face on the front, the top or the right-hand side of the drawing.

1. A block 3 cubes long, 2 wide and 3 high. Answer 18. Wrong: 14 (the cubes that can be seen), 21 (the square faces that can be seen), 15 (the squares on the front and the top, or on the front and the side), 6 (one layer), 8 (3 + 2 + 3). (First chosen as 3 by 2 by 2, answer 12; changed after the independent check, because the squares on the front and the top, 6 + 6, also gave 12.)
2. A block 5 cubes long, 3 wide and 4 high. Part 1 (the bottom layer) answer 15. Wrong: 8 (5 + 3), 5 (the front row), 20 (the front face), 12 (the side face), 60 (the whole block). Part 2 (the whole block) answer 60. Wrong: 19 (15 + 4), 15 (one layer), 36 (the cubes that can be seen), 47 (the square faces that can be seen), 12 (5 + 3 + 4).
3. A bottom layer 4 cubes long and 2 wide (8 cubes). Target 40 cubes. Answer 5 layers (up to 7 can be added). Wrong: any other number of layers.
5. A box 6 cm by 4 cm by 5 cm. Answer 120. Wrong: 15 (the three edges added), 24 (length × width), 30 and 20 (two other edges multiplied), 29 (6 × 4 + 5).
6. Box A 4 cm by 3 cm by 2 cm (24 cm³, edges total 9). B: 3 by 2 by 4 (box A on its side, 24). C: 6 by 2 by 2 (24, edges total 10). D: 5 by 2 by 2 (20, edges total 9). Right: B and C.
7. A box 8 cm by 5 cm by 2 cm (80 cm³). Answer cm³. Wrong: cm, cm².
8. A room with a floor area of 24 m² and a height of 3 m (drawn 6 m by 4 m by 3 m; the 6 and the 4 are not labelled). Part 1: floor area × height. Part 2 answer 72. Wrong: 27 (24 + 3), 216 (24 × 3 × 3), 24 (the floor area).
10. A building: 200 m² on each floor, 4 floors, each floor 3 m high (drawn 20 m by 10 m by 12 m). Answer 2400. Wrong: 800 (floor area × number of floors), 600 (one floor), 207 (added).
11. Volume 140 cm³, length 7 cm, width 4 cm. Answer 5. Wrong: 20 (140 ÷ 7, one step early), 35 (140 ÷ 4), 112 (140 − 28), 129 (140 − 7 − 4), 28 (7 × 4).
12. A cube with 5 cm edges. Answer 125. Wrong: 15 (3 × 5), 25 (5 × 5), 75 (25 × 3), 150 (the six faces). (First chosen as 4 cm; changed after the independent check, because 4 × 4 = 4 + 4 + 4 + 4, so adding around a face and multiplying by 4 also gave 64.)
13. A box 7 cm by 2 cm by 3 cm (42 cm³); its height is doubled to 6 cm (84 cm³). Answer: doubles. Wrong: goes up by 2; is 8 times as large.
14. A tank 30 cm long, 20 cm wide and 25 cm high, with water 15 cm deep. Answer 9000. Wrong: 15,000 (the whole tank), 6000 (the empty part), 600 (the base), 65 (30 + 20 + 15), 75 (30 + 20 + 25).
15. A box 5 cm by 3 cm by 2 cm, drawn as cubes. Ava: 5 + 3 + 2 = 10 (disagree). Ben: 5 × 3 × 2 = 30 cm³ (agree). Cam: counts the 22 cubes that can be seen in the drawing (disagree).

```python
seen = lambda l, w, h: l * w * h - (l - 1) * (w - 1) * (h - 1)   # cubes with a face on the front, top or right side
faces = lambda l, w, h: l * w + l * h + w * h                    # square faces on those three sides
# 1
assert 3 * 2 * 3 == 18 and seen(3, 2, 3) == 14 and faces(3, 2, 3) == 21
assert 18 not in (seen(3, 2, 3), faces(3, 2, 3), 3 * 3 + 3 * 2, 3 * 3 + 2 * 3, 3 * 2 + 2 * 3, 3 * 2, 2 * 3 * 2, 3 + 2 + 3, 3, 2)
# 2
assert 5 * 3 == 15 and 15 not in (5 + 3, 5, 3, 5 * 4, 3 * 4, 5 * 3 * 4)
assert 15 * 4 == 60 == 5 * 3 * 4 and seen(5, 3, 4) == 36 and faces(5, 3, 4) == 47
assert 60 not in (15 + 4, 15, seen(5, 3, 4), faces(5, 3, 4), 5 + 3 + 4)
# 3
assert 4 * 2 == 8 and 40 / 8 == 5 and 5 <= 7 and 5 not in (40 / 4, 40 / 2, 40 - 8, 4, 2, 8, 40)
# 5
assert 6 * 4 * 5 == 120 and 120 not in (6 + 4 + 5, 6 * 4, 6 * 5, 4 * 5, 6 * 4 + 5, 6, 4, 5)
# 6
assert 4 * 3 * 2 == 3 * 2 * 4 == 6 * 2 * 2 == 24 and 5 * 2 * 2 == 20 != 24
assert 4 + 3 + 2 == 5 + 2 + 2 == 9 and 6 + 2 + 2 == 10 != 9
# 7
assert 8 * 5 * 2 == 80
# 8
assert 6 * 4 == 24 and 24 * 3 == 72 and 72 not in (24 + 3, 24 * 3 * 3, 24, 3)
# 10
assert 20 * 10 == 200 and 4 * 3 == 12 and 200 * 4 * 3 == 2400
assert 2400 not in (200 * 4, 200 * 3, 200 + 4 + 3, 200, 4, 3)
# 11
assert 140 / (7 * 4) == 5 and 7 * 4 * 5 == 140 and 5 not in (140 / 7, 140 / 4, 140 - 7 * 4, 140 - 7 - 4, 7 * 4, 140, 7, 4)
# 12
assert 5 ** 3 == 125 and 125 not in (3 * 5, 5 * 5, 5 * 5 * 3, 6 * 5 * 5, 4 * 5 * 5, 12 * 5, 5)
# 13
assert 7 * 2 * 3 == 42 and 7 * 2 * 6 == 84 == 2 * 42 and 84 not in (42 + 2, 8 * 42)
# 14
assert 30 * 20 * 15 == 9000 and 15 < 25
assert 9000 not in (30 * 20 * 25, 30 * 20 * (25 - 15), 30 * 20, 30 + 20 + 15, 30 + 20 + 25, 30, 20, 25, 15)
# 15
assert 5 * 3 * 2 == 30 and 5 + 3 + 2 == 10 and seen(5, 3, 2) == 22 and 30 not in (10, 22, faces(5, 3, 2))
```
