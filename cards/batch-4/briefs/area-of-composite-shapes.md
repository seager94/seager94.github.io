# Brief: area-of-composite-shapes

| | |
|---|---|
| Title | Area of composite and irregular shapes |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M01, elaborations 1 (the area of composite shapes by composing or decomposing), 2 (arrays and rectangles to approximate the area of irregular shapes, such as a swamp to be sprayed or a paddock to be seeded) and 3 (area by increasingly accurate covering, such as a finer grid). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Perimeter, area and circles, lesson 2 of 4 |
| Copy from | `perimeter-of-composite-shapes` (`compPic`); `area-of-triangles` and `area-of-parallelograms` for the part shapes. |
| New components | `makeCutShape(host, o, ctx)`: a composite shape on a grid. The student taps two points on its outline to draw one cut, the pieces are shaded in two colours, and each piece's sides are labelled. An option shows the surrounding rectangle and the piece that is missing. `makeCover(host, o, ctx)`: an irregular outline (a pond) over a square grid. The student taps squares to mark them as whole or part, and a toggle switches to a grid with squares half as wide. |
| Target misconception | Multiplying the two longest sides (the surrounding rectangle), and after a cut, using a whole side length for a piece that only has part of it. No source claimed. |
| Terms | `composite shape`, `area` |
| Not in this lesson | Parts of circles (see `area-of-a-circle`). A formula for the trapezium: here it is a rectangle and a triangle. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 7, 11.

## Cards

Section "Split and add"
1. Hook: an L-shaped floor on a grid of 1 m squares. How many tiles of 1 m² cover it? Typed. Plan for the surrounding rectangle.
2. `[2P]` `makeCutShape`: cut an L shape into two rectangles. Part 1: the area of one piece. Part 2: the total area.
3. Choices: the same L shape cut the other way. Is the total area the same? Yes (right); no, it depends on the cut.
4. `[B]` A **composite shape** is made of simpler shapes. Split it into shapes you know, find each area, then add.

Section "Other ways"
5. An L shape with no grid and six labelled sides. Type the area. Plan for the surrounding rectangle and for a piece given a whole side by mistake. This card surfaces the target misconception.
6. A rectangle with a smaller rectangle cut from one corner, shown with its surrounding rectangle. Type the area as the large area minus the missing piece.
7. `[2P]` A rectangle with a triangle on top (a house shape). Part 1: the area of the triangle. Part 2: the total area.
8. A trapezium with a right angle, cut into a rectangle and a triangle. Type the area.
9. `[B]` Two ways: add the parts, or take the surrounding rectangle and subtract what is missing.

Section "Irregular shapes"
10. `makeCover`: a pond on a grid of 1 m squares. Count the whole squares and the part squares. Choices: the best estimate of the area is whole squares plus half of the part squares (right, as a number); whole squares only; whole squares plus all the part squares.
11. `[2P]` The same pond. Part 1: the estimate from the 1 m grid. Part 2: on a grid with squares half as wide the counts are given; type the new estimate in square metres. The win line: a finer grid gives a closer estimate.
12. A paddock shaped as a composite shape, and seed at a stated number of kilograms per 100 m². Type the seed needed.
13. The total area of an L shape and all the lengths but one are given. Type the missing length.
14. Three worked splits of one shape. Tap the one that gives a piece the wrong length.
15. Claims. "The area of an L shape is its longest side times its widest side" (disagree). "You can find the area of a composite shape by subtracting from the rectangle around it" (agree). "A finer grid gives a closer estimate of an irregular area" (agree).

## Finish
- Split a composite shape into rectangles and triangles and add their areas.
- Or subtract the missing piece from the surrounding rectangle.
- Check that each piece has its own lengths.
- Estimate an irregular area with a grid: a finer grid is closer.

## Numbers
Chosen by the run on 30 Dec 2026. Shapes are given by their corner points in order, in the card's unit (x across, y up); every length on a picture is recomputed from them below. Slanted sides are the trap numbers (cards 7, 8 and 12).

1. L-shaped floor on a 1 m grid, corners (0,0) (7,0) (7,3) (4,3) (4,5) (0,5): three rows of 7 and two rows of 4. Answer 29 tiles. Wrong: 35 (7 × 5, the surrounding rectangle), 24 (the distance round), 21, 20, 8 or 9 (one part), 6 (the missing corner).
2. L shape on a 1 m grid, corners (0,0) (9,0) (9,3) (5,3) (5,7) (0,7); sides 9, 3, 4, 4, 5, 7 m. The student makes the cut. Cut straight down: pieces 5 × 7 = 35 and 4 × 3 = 12; cut straight across: 9 × 3 = 27 and 5 × 4 = 20. Part 1 answer: the smaller (purple) piece, 12 m² or 20 m². Wrong: the larger piece (35 or 27), a whole side used for the piece (9 × 3 = 27 after the cut down, 5 × 7 = 35 after the cut across), 47 (the whole shape), the piece's sides added (7 or 14, 9 or 18). Part 2 answer 47 m². Wrong: 63 (9 × 7, the surrounding rectangle), 62 (35 + 27, a whole side for one piece), 32 (the distance round), one piece alone. (numbers changed by the run: the shape was first 4 m high on the right, which made the piece after the cut down a 4 m square, and the distance round a 4 m square is 16, the same number as its area.)
3. The same L shape cut both ways. Answer: yes, the same total (35 + 12 = 27 + 20 = 47). Two choices; the right one is first (the only card where it is).
5. L-shaped courtyard, no grid, corners (0,0) (13,0) (13,4) (6,4) (6,9) (0,9); sides 13, 4, 7, 5, 6, 9 m. Answer 82 m² (13 × 4 + 6 × 5, or 6 × 9 + 7 × 4). Wrong: 117 (13 × 9, the two longest sides), 106 (13 × 4 + 6 × 9, a whole side for a piece), 87 (13 × 4 + 7 × 5), 89 (6 × 9 + 7 × 5), 44 (the distance round), 52, 54, 30 or 28 (one piece).
6. A 15 m by 8 m sheet with a 6 m by 3 m corner cut away, corners (0,0) (15,0) (15,5) (9,5) (9,8) (0,8). Answer 120 − 18 = 102 m². Wrong: 120 (the whole sheet), 138 (corner added), 18 (the corner), 111 (120 − 6 − 3), 46 (the distance round the sheet).
7. End wall: rectangle 8 m by 6 m with a triangle on top, base 8 m, perpendicular height 3 m, slanted sides 5 m each; corners (0,0) (8,0) (8,6) (4,9) (0,6). Part 1 answer ½ × 8 × 3 = 12 m². Wrong: 24 (no halving), 20 and 40 (slanted side as the height), 7.5 and 15 (slanted side as the base), 6 (half the base), 48 (the rectangle). Part 2 answer 48 + 12 = 60 m². Wrong: 72 (8 × 9, the surrounding rectangle, which is also 48 + 24), 48, 12, 68 or 88 (a wrong triangle), 30 (the distance round).
8. Trapezium with two right angles, corners (0,0) (13,0) (5,6) (0,6): bottom 13 m, top 5 m, left side 6 m, slanted side 10 m. Rectangle 5 × 6 = 30, triangle ½ × 8 × 6 = 24. Answer 54 m². Wrong: 78 (13 × 6, the surrounding rectangle, also 30 + 48), 69 (the whole 13 m as the triangle's base), 70, 60 and 55 (the slanted side used), 30, 24, 108 ((13 + 5) × 6), 34 (the distance round).
10. A made-up pond on a 7 by 5 grid of 1 m squares: a smooth closed curve through 12 points (below). 11 whole squares and 18 part squares. Choices 11 m², 20 m² (right: 11 + 18 ÷ 2), 29 m².
11. The same pond. Part 1 answer 20 m² (the same number as card 10, because the brief asks for the same pond on the same grid; here the counts are given and the answer is typed). Wrong: 11, 29, 9 (half the part squares), 14.5 (everything halved). Part 2: on 0.5 m squares, 56 whole and 40 part: 56 + 20 = 76 small squares, 76 ÷ 4 = 19 m². Wrong: 76 (small squares as square metres), 38 (÷ 2), 14 (whole squares only), 24 (every part square whole), 96. The curve's own area is about 19.1 m², so the finer grid is closer (0.1 away against 0.9).
12. Paddock, corners (0,0) (30,0) (30,12) (15,20) (0,20): sides 30, 12, 17 (slanted), 15, 20 m. Area 30 × 20 − ½ × 15 × 8 = 540 m². Seed 5 kg for every 100 m². Answer 27 kg. Wrong: 30 (the surrounding rectangle), 540 (the area), 5.4 (lots of 100 m²), 2700 (× 5), 108 (÷ 5), 33 (triangle added), 24 (triangle not halved).
13. L shape, corners (0,0) (13,0) (13,3) (6,3) (6,8) (0,8), area 69 m². Given: left side 8 m, top 6 m, the side down from the top 5 m, right side 3 m. The side across to the right side is the one to find; the bottom has no number (it would give the answer away). Answer 7 m (69 − 6 × 8 = 21, 21 ÷ 3). Wrong: 21 (stopped a step early), 48, 47 (69 minus the four lengths), 23 (69 ÷ 3), 13 (the whole bottom).
14. L shape, corners (0,0) (10,0) (10,3) (4,3) (4,8) (0,8); sides 10, 3, 6, 5, 4, 8 cm; area 50 cm². Dee: 4 × 8 + 6 × 3 (right). Leo: 10 × 8 − 6 × 5 (right). Mia: 10 × 3 + 4 × 8 (wrong: the top piece is 4 by 5; her sum gives 62). Answer: Mia, shown third.
15. Claims: disagree, agree, agree.

```python
from math import hypot
def area(p):
    return abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2
def sides(p):
    return [hypot(p[(i + 1) % len(p)][0] - p[i][0], p[(i + 1) % len(p)][1] - p[i][1]) for i in range(len(p))]

# 1
S1 = [(0, 0), (7, 0), (7, 3), (4, 3), (4, 5), (0, 5)]
assert area(S1) == 29 == 3 * 7 + 2 * 4 == 4 * 5 + 3 * 3 == 7 * 5 - 6
assert 29 not in (7 * 5, sum(sides(S1)), 21, 20, 8, 9, 6) and sum(sides(S1)) == 24
# 2 and 3
S2 = [(0, 0), (9, 0), (9, 3), (5, 3), (5, 7), (0, 7)]
assert sides(S2) == [9, 3, 4, 4, 5, 7] and area(S2) == 47
assert 5 * 7 + 4 * 3 == 47 == 9 * 3 + 5 * 4
assert 12 not in (35, 9 * 3, 47, 4 + 3, 2 * (4 + 3), 20) and 20 not in (27, 5 * 7, 47, 5 + 4, 2 * (5 + 4), 12)
assert 47 not in (9 * 7, 35 + 27, sum(sides(S2)), 35, 12, 27, 20) and sum(sides(S2)) == 32 and 35 + 27 == 62
# 5
S5 = [(0, 0), (13, 0), (13, 4), (6, 4), (6, 9), (0, 9)]
assert sides(S5) == [13, 4, 7, 5, 6, 9] and area(S5) == 82 == 13 * 4 + 6 * 5 == 6 * 9 + 7 * 4 == 13 * 9 - 7 * 5
assert 82 not in (13 * 9, 13 * 4 + 6 * 9, 13 * 4 + 7 * 5, 6 * 9 + 7 * 5, sum(sides(S5)), 52, 54, 30, 28, 13, 4, 7, 5, 6, 9)
assert (13 * 9, 13 * 4 + 6 * 9, 13 * 4 + 7 * 5, 6 * 9 + 7 * 5, sum(sides(S5))) == (117, 106, 87, 89, 44)
# 6
S6 = [(0, 0), (15, 0), (15, 5), (9, 5), (9, 8), (0, 8)]
assert area(S6) == 102 == 15 * 8 - 6 * 3 == 15 * 5 + 9 * 3 and sides(S6)[2:4] == [6, 3]
assert 102 not in (120, 120 + 18, 18, 120 - 6 - 3, 2 * (15 + 8)) and 2 * (15 + 8) == 46
# 7
S7 = [(0, 0), (8, 0), (8, 6), (4, 9), (0, 6)]
assert sides(S7) == [8, 6, 5, 5, 6] and area(S7) == 60 == 8 * 6 + 8 * 3 / 2
assert 8 * 3 / 2 == 12 and 12 not in (8 * 3, 8 * 5 / 2, 8 * 5, 5 * 3 / 2, 5 * 3, 4 * 3 / 2, 48, 8, 6, 5, 3)
assert 60 not in (8 * 9, 48, 12, 48 + 20, 48 + 40, sum(sides(S7))) and 48 + 24 == 8 * 9 == 72 and sum(sides(S7)) == 30
# 8
S8 = [(0, 0), (13, 0), (5, 6), (0, 6)]
assert sides(S8) == [13, 10, 5, 6] and area(S8) == 54 == 5 * 6 + 8 * 6 / 2 and 13 - 5 == 8
assert 54 not in (13 * 6, 30 + 13 * 6 / 2, 30 + 8 * 10 / 2, 30 + 10 * 6 / 2, 30 + 10 * 5 / 2, 30, 24, (13 + 5) * 6, sum(sides(S8)))
assert (13 * 6, 30 + 13 * 6 / 2, 30 + 8 * 10 / 2, 30 + 10 * 6 / 2, 30 + 10 * 5 / 2, sum(sides(S8))) == (78, 69, 70, 60, 55, 34)
# 10 and 11: the pond. The same curve and the same test points as lesson.js (pondPoly and coverCells).
POND = [(0.4, 2.5), (0.7, 0.9), (2.5, 0.5), (3.7, 0.7), (4.5, 0.2), (5.8, 0.8), (6.6, 2.2), (5.3, 3.5), (4.3, 3.2), (3.2, 4.7), (1.8, 4.3), (0.9, 3.5)]
def curve(pts, n=24):
    out, m = [], len(pts)
    for i in range(m):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        for j in range(n):
            t = j / n; u = 1 - t
            out.append(tuple(u ** 3 * p1[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * p2[k] for k in (0, 1)))
    return out
POLY = curve(POND)
EDGES = [(POLY[i], POLY[(i + 1) % len(POLY)]) for i in range(len(POLY))]
def inside(x, y):
    c = False
    for (x1, y1), (x2, y2) in EDGES:
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c
def counts(size, S):
    whole = part = 0
    fracs = []
    for c in range(int(7 / size)):
        for r in range(int(5 / size)):
            k = sum(inside((c + (i + 0.5) / S) * size, (r + (j + 0.5) / S) * size) for i in range(S) for j in range(S))
            whole += k == S * S; part += 0 < k < S * S
            if 0 < k < S * S: fracs.append(k / (S * S))
    return whole, part, fracs
W1, P1, F1 = counts(1, 20)
W2, P2, F2 = counts(0.5, 10)
assert (W1, P1) == (11, 18) and (W2, P2) == (56, 40)
assert min(F1) >= 0.05 and max(F1) <= 0.95          # no 1 m square is a sliver or all but full, so the count is clear
assert all(0.1 < x < 6.9 and 0.1 < y < 4.9 for x, y in POLY)   # the pond stays inside the grid
E1 = W1 + P1 / 2; N2 = W2 + P2 / 2; E2 = N2 / 4
assert E1 == 20 and N2 == 76 and E2 == 19
assert E1 not in (W1, W1 + P1, P1 / 2, (W1 + P1) / 2) and (W1 + P1, P1 / 2, (W1 + P1) / 2) == (29, 9, 14.5)
assert E2 not in (N2, N2 / 2, W2 / 4, (W2 + P2) / 4, W2 + P2, E1) and (N2 / 2, W2 / 4, (W2 + P2) / 4, W2 + P2) == (38, 14, 24, 96)
A = area(POLY)
assert round(A, 1) == 19.1 and abs(E2 - A) < 0.2 < 0.8 < abs(E1 - A)   # the finer grid is closer
# 12
S12 = [(0, 0), (30, 0), (30, 12), (15, 20), (0, 20)]
assert sides(S12) == [30, 12, 17, 15, 20] and area(S12) == 540 == 30 * 20 - 15 * 8 / 2
assert 540 / 100 * 5 == 27 and 27 not in (600 / 100 * 5, 540, 5.4, 540 * 5, 540 / 5, 660 / 100 * 5, 480 / 100 * 5, 30, 12, 17, 15, 20, 5, 100)
assert (600 / 100 * 5, 540 * 5, 540 / 5, 660 / 100 * 5, 480 / 100 * 5) == (30, 2700, 108, 33, 24)
# 13
S13 = [(0, 0), (13, 0), (13, 3), (6, 3), (6, 8), (0, 8)]
assert sides(S13) == [13, 3, 7, 5, 6, 8] and area(S13) == 69
assert (69 - 6 * 8) / 3 == 7 and 7 not in (69 - 6 * 8, 6 * 8, 69 - (8 + 6 + 5 + 3), 69 / 3, 13, 8, 6, 5, 3)
assert (69 - 6 * 8, 69 - (8 + 6 + 5 + 3), 69 / 3) == (21, 47, 23)
# 14
S14 = [(0, 0), (10, 0), (10, 3), (4, 3), (4, 8), (0, 8)]
assert sides(S14) == [10, 3, 6, 5, 4, 8] and area(S14) == 50
assert 4 * 8 + 6 * 3 == 50 and 10 * 8 - 6 * 5 == 50 and 10 * 3 + 4 * 5 == 50 and 10 * 3 + 4 * 8 == 62 != 50
```
