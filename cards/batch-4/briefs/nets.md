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

Written by the run, 27 Dec 2026. Most cards here are about shapes, so "numbers" are the nets, the faces and the edges.

1. Tiles A: 2 by 3 rectangle, B: cross (right), C: plus sign of 5 squares. Wrong: A (six squares, but two pairs land together), C (5 faces, no lid).
2. Net: a row of four squares, one square above the second and one below the third. Part 1: the first square of the row is yellow; answer the third square of the row (two along). Wrong: the second (joined, so a neighbour), the fourth (far end, wraps round to be a neighbour), either flap. Part 2: the top edge of the upper flap is yellow; answer the top edge of the fourth square of the row. Wrong: any of the other 12 outside edges (each is shown with the edge it really joins).
3. A: row of four with a square above and below its first square (folds). B: straight row of six (does not). C: rows of 2, 3 and 1 (folds). D: 2 by 3 rectangle (does not). E: three rows of two in a staircase (folds). Answer A, C, E. Wrong: B or D chosen (counting six squares); one of A, C, E left out.
5. Box 8 cm by 5 cm by 3 cm. Answer 2, 2, 2. Wrong: 1, 1, 1 (the faces that can be seen); any three that do not add to 6; 4, 1, 1 and the like.
6. Prism 4 by 3 by 2 units (no lengths shown). Net: four rectangles in a row (4 by 2, 3 by 2, 4 by 2, 3 by 2) and a 4 by 3 above the first. A: below the first (works). B: below the second, turned (works). C: above the third (does not: it lands on the face the rectangle above the first covers). Answer C. Wrong: A, B (B looks wrong because it is turned).
7. Answer 2 triangles and 3 rectangles. Wrong: 2 and 2 (the rectangle underneath is missed), 3 and 2 (shapes swapped).
8. Part 1: A square pyramid, B cube, C triangular prism (ends 3, 4, 5 units), D rectangular prism (3 by 2 by 1). Answer cube B, rectangular prism D, triangular prism C, square pyramid A. Part 2: the left side (3 units) of the top triangle is yellow; answer the top edge of the left-hand rectangle (3 units). Wrong: the top edge of the right-hand rectangle (4 units, joins the other side), a side of a triangle, any other outside edge.
10. A: square with 4 triangles (right). B: square with 3 triangles (one side open). C: fan of 4 triangles (no base). Square 3 units, triangles 3 units high.
11. Triangular prism net, equilateral ends. Answer 5 faces, 9 edges. Wrong: 3 faces (rectangles only); 14 edges (lines in the flat net), 18 (every side of every shape), 10 (outside lines), 6 (vertices).
12. Box 12 cm long, 7 cm wide, 4 cm high; cross-shaped net with the column back, top, front, bottom. Answer 4 + 7 + 4 + 7 = 22 cm. Wrong: 23 (12 + 7 + 4), 11 (7 + 4), 20 (the net's width, 4 + 12 + 4), 38 and 32 (using the 12 cm edges), 28 and 16 (four times one height).
13. Net: rows 2, 6, 5 and (under the 5) 3, blue, empty. Answer 7 − 6 = 1. Wrong: 4 (7 − 3, the joined face; it is the number for the empty face), 2, 3, 5, 6 (already on the net). Only four numbers are shown, so "the number that is missing" does not give the answer.
14. A: four rectangles and two triangles (one rectangle lands on another). B: three rectangles with both triangles on the same end (they land together). C: three rectangles, a triangle at each end on different rectangles (right). Ends 2 units, length 6 units, no lengths shown.
15. Ava disagree, Ben agree, Cam agree.

How each net was checked: the block below folds every net from its faces and hinges (a second implementation, in Python, of what `prepNet` in lesson.js does) and asserts which faces land together, which outside edges meet and which faces are opposite. The cube shapes are also checked by rolling a cube over the squares.

```python
import math
def fold(faces):
    # faces: [(pts, parent, angle)]; returns each face's corners in space when folded
    def turn(p, a, u, th):
        v = (p[0]-a[0], p[1]-a[1], p[2]); c, s = math.cos(th), math.sin(th); d = u[0]*v[0] + u[1]*v[1]
        return (a[0] + v[0]*c + u[1]*v[2]*s + u[0]*d*(1-c), a[1] + v[1]*c - u[0]*v[2]*s + u[1]*d*(1-c), v[2]*c + (u[0]*v[1] - u[1]*v[0])*s)
    hinge = {}
    for i, (pts, par, ang) in enumerate(faces):
        if par is None: continue
        q = faces[par][0]
        for e in range(len(pts)):
            a, b = pts[e], pts[(e+1) % len(pts)]
            if any(math.dist(a, x) < 1e-6 for x in q) and any(math.dist(b, x) < 1e-6 for x in q):
                L = math.dist(a, b); u = ((b[0]-a[0])/L, (b[1]-a[1])/L)
                m = (sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts))
                hinge[i] = (a, u, 1 if u[0]*(m[1]-a[1]) - u[1]*(m[0]-a[0]) > 0 else -1, e)
    out = []
    for i, (pts, par, ang) in enumerate(faces):
        P = [(p[0], p[1], 0.0) for p in pts]; j = i
        while faces[j][1] is not None:
            a, u, s, _ = hinge[j]; P = [turn(p, a, u, s*math.radians(faces[j][2])) for p in P]; j = faces[j][1]
        out.append(P)
    return out, hinge
mid = lambda P: tuple(sum(p[k] for p in P)/len(P) for k in range(3))
same = lambda p, q: math.dist(p, q) < 1e-4
def clash(faces):
    F, _ = fold(faces); M = [mid(P) for P in F]
    return [i for i in range(len(M)) if any(j != i and same(M[i], M[j]) for j in range(len(M)))]
def partner(faces, f, e):
    F, _ = fold(faces); a, b = F[f][e], F[f][(e+1) % len(F[f])]
    return [(g, d) for g in range(len(F)) for d in range(len(F[g])) if (g, d) != (f, e)
            and ((same(a, F[g][d]) and same(b, F[g][(d+1) % len(F[g])])) or (same(b, F[g][d]) and same(a, F[g][(d+1) % len(F[g])])))]
def opposite(faces, f):
    F, _ = fold(faces); M = [mid(P) for P in F]; c = mid(M)
    return [g for g in range(len(M)) if g != f and same(tuple(M[f][k] + M[g][k] for k in range(3)), tuple(2*c[k] for k in range(3)))]
def grid(cells):
    out = []
    for i, c in enumerate(cells):
        par = None if i == 0 else c[2] if len(c) > 2 else next(j for j in range(i) if abs(cells[j][0]-c[0]) + abs(cells[j][1]-c[1]) == 1)
        out.append(([(c[0], c[1]), (c[0]+1, c[1]), (c[0]+1, c[1]+1), (c[0], c[1]+1)], par, 90))
    return out
rect = lambda x, y, w, h, par=None, ang=90: ([(x, y), (x+w, y), (x+w, y+h), (x, y+h)], par, ang)
def rolls(cells):
    # roll a cube over the squares: True if the six squares land on six different faces
    cells = [tuple(c[:2]) for c in cells]; start = cells[0]; seen = {start: ('D', 'N', 'E')}
    opp = {'U': 'D', 'D': 'U', 'N': 'S', 'S': 'N', 'E': 'W', 'W': 'E'}; todo = [start]
    while todo:
        c = todo.pop(); d, n, e = seen[c]
        for dx, dy, new in ((1, 0, (e, n, opp[d])), (-1, 0, (opp[e], n, d)), (0, -1, (n, opp[d], e)), (0, 1, (opp[n], d, e))):
            q = (c[0]+dx, c[1]+dy)
            if q in cells and q not in seen: seen[q] = new; todo.append(q)
    return len(cells) == 6 and len({v[0] for v in seen.values()}) == 6

cross = [(1, 1), (1, 0), (0, 1), (2, 1), (1, 2), (1, 3)]
six23 = [(1, 0), (0, 0), (2, 0), (1, 1), (0, 1, 3), (2, 1, 3)]
plus5 = [(1, 1), (1, 0), (0, 1), (2, 1), (1, 2)]
c2 = [(1, 1), (0, 1), (2, 1), (1, 0), (3, 1), (2, 2)]
tee = [(1, 1), (0, 1), (2, 1), (0, 0), (0, 2), (3, 1)]
row6 = [(2, 0), (1, 0), (3, 0), (0, 0), (4, 0), (5, 0)]
n231 = [(2, 1), (1, 1), (3, 1), (1, 0), (3, 2), (0, 0)]
n222 = [(1, 1), (2, 1), (1, 0), (2, 2), (0, 0), (3, 2)]
die = [(2, 0), (1, 0), (2, 1), (0, 0), (3, 1), (4, 1)]
cube8 = [(1, 1), (0, 1), (2, 1), (3, 1), (3, 0), (0, 2)]
# cards 1, 3, 8, 13, 15: which shapes of squares fold into a cube
for net in (cross, c2, tee, n231, n222, die, cube8): assert rolls(net) and clash(grid(net)) == []
for net in (six23, row6): assert not rolls(net) and len(clash(grid(net))) == 4
assert len(plus5) == 5 and clash(grid(plus5)) == [] and not rolls(plus5)
# card 2: square 1 is the first of the row, 2 the third, 4 the fourth, 3 the flap above; edge 0 of a square is its top
assert opposite(grid(c2), 1) == [2] and opposite(grid(c2), 0) == [4] and opposite(grid(c2), 3) == [5]
assert partner(grid(c2), 3, 0) == [(4, 0)] and partner(grid(c2), 1, 0) == [(3, 3)]
# card 13: faces 0 to 5 carry 5, 6, 3, 2, blue, empty
assert opposite(grid(die), 4) == [1] and opposite(grid(die), 5) == [2] and opposite(grid(die), 3) == [0]
assert 7 - 6 == 1 and 7 - 3 == 4 and 2 + 5 == 7 and 1 not in (2, 6, 5, 3, 7) and 7 - 3 != 1 and 7 - 2 != 1
# card 5
assert [2, 2, 2] != [1, 1, 1] and 2 + 2 + 2 == 6 and 2 not in (8, 5, 3)
# card 6: the net with the sixth rectangle at A, B or C
box6 = lambda extra: [rect(0, 3, 4, 2), rect(4, 3, 3, 2, 0), rect(7, 3, 4, 2, 1), rect(11, 3, 3, 2, 2), rect(0, 0, 4, 3, 0)] + extra
assert clash(box6([rect(0, 5, 4, 3, 0)])) == [] and clash(box6([rect(4, 5, 3, 4, 1)])) == [] and clash(box6([rect(7, 0, 4, 3, 2)])) == [4, 5]
# cards 8 and 12: the other rectangular prisms
assert clash([rect(2, 2, 3, 1), rect(2, 0, 3, 2, 0), rect(2, 3, 3, 2, 0), rect(2, 5, 3, 1, 2), rect(0, 2, 2, 1, 0), rect(5, 2, 2, 1, 0)]) == []
box12 = [rect(4, 4, 12, 7), rect(4, 0, 12, 4, 0), rect(4, 11, 12, 4, 0), rect(4, 15, 12, 7, 2), rect(0, 4, 4, 7, 0), rect(16, 4, 4, 7, 0)]
assert clash(box12) == [] and all(len(partner(box12, f, e)) == 1 for f, e in ((1, 0), (3, 2), (4, 3), (5, 1)))
assert 4 + 7 + 4 + 7 == 22 and 12 + 7 + 4 == 23 and 7 + 4 == 11 and 4 + 12 + 4 == 20 and 2 * (12 + 7) == 38 and 2 * (12 + 4) == 32
assert 22 not in (23, 11, 20, 38, 32, 28, 16, 12, 7, 4)
# card 8 part 2: the 3, 4, 5 triangular prism. Faces: 0 middle rectangle, 1 left, 2 right, 3 top triangle, 4 bottom triangle
A = math.degrees(math.acos(0.6))
tri345 = [rect(3, 2.4, 5, 4), rect(0, 2.4, 3, 4, 0, 180 - A), rect(8, 2.4, 4, 4, 0, 90 + A), ([(3, 2.4), (4.8, 0), (8, 2.4)], 0, 90), ([(3, 6.4), (8, 6.4), (4.8, 8.8)], 0, 90)]
assert abs(math.dist((3, 2.4), (4.8, 0)) - 3) < 1e-9 and abs(math.dist((4.8, 0), (8, 2.4)) - 4) < 1e-9
assert clash(tri345) == [] and partner(tri345, 3, 0) == [(1, 0)] and partner(tri345, 3, 1) == [(2, 0)] and partner(tri345, 1, 3) == [(2, 1)]
# cards 7, 11, 14: prisms with equilateral ends
def strip(s, ln, n, tris, base=0):
    th = s * math.sqrt(3) / 2
    f = [([(i*s, th), (i*s+s, th), (i*s+s, th+ln), (i*s, th+ln)], None if i == base else i+1 if i < base else i-1, 120) for i in range(n)]
    for r, side in tris:
        x = r * s
        f.append(([(x, th), (x+s/2, 0), (x+s, th)] if side == 'top' else [(x, th+ln), (x+s, th+ln), (x+s/2, 2*th+ln)], r, 90))
    return f
tri11 = strip(3, 5, 3, [(1, 'top'), (1, 'bottom')])
assert clash(tri11) == [] and len(tri11) == 5
sides = sum(len(f[0]) for f in tri11); folds = sum(1 for f in tri11 if f[1] is not None)
assert sides == 18 and folds == 4 and sides - folds == 14 and sides - 2 * folds == 10 and folds + (sides - 2 * folds) // 2 == 9
assert 9 not in (14, 18, 10, 6) and 5 != 3
assert clash(strip(2, 6, 3, [(0, 'top'), (2, 'bottom')])) == []
assert clash(strip(2, 6, 3, [(0, 'top'), (2, 'top')])) == [3, 4]
assert clash(strip(2, 6, 4, [(1, 'top'), (1, 'bottom')], 1)) == [0, 3]
# card 10: square 3, triangles 3 high. The four triangles close at one point; with three, or with no square, a face is missing
sq = [(3, 3), (6, 3), (6, 6), (3, 6)]
tris = [[(3, 3), (4.5, 0), (6, 3)], [(6, 3), (9, 4.5), (6, 6)], [(6, 6), (4.5, 9), (3, 6)], [(3, 6), (0, 4.5), (3, 3)]]
pyr = [(sq, None, 90)] + [(t, 0, 120) for t in tris]
assert math.isclose(math.degrees(math.acos(1.5 / 3)), 60) and clash(pyr) == [] and all(len(partner(pyr, f, e)) == 1 for f in (1, 2, 3, 4) for e in (0, 1))
F, _ = fold(pyr); assert all(same(F[1][1], F[k][1]) for k in (2, 3, 4))
assert len(pyr) == 5 and len(pyr) - 1 == 4 and len([sq] + tris[:3]) == 4
```
