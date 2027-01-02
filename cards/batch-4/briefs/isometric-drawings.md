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

Written by the run, 28 Dec 2026. Each building is a height map: rows of stack heights, the back row first. Every isometric drawing is seen from the front right corner unless a corner is named, so the top, the front (drawn on the left) and the right-hand side show. "Seen" means at least part of one face of the cube shows in the drawing. The python block draws each building on the triangle grid of the dot paper and works out which cubes show.

1. Building [[3,2,1],[2,1,1]]. Answer 10 (layers 6, 3, 1). Wrong: 7 (cubes seen: the target misconception), 6 (stacks), 17 (faces seen), 3 (tallest stack). On a wrong answer the three layers are shown pulled apart, without counts.
2. Building [[3,3,1],[2,1,1],[1,1,0]]. Part 1: bottom layer, answer 8. Wrong: 9 (a full 3 by 3 square; also the cubes seen), 5 (bottom cubes seen), 13 (all cubes), 3 (layers). Part 2: answer 13 (layers 8, 3, 2). Wrong: 9 (cubes seen), 8 (bottom layer only), 11 (8 + 3), 10 (8 + 2), 21 (faces seen).
3. Building [[3,1,2],[1,1,0]]. Top views with heights: A [[2,1,2],[1,1,0]] (the cubes seen in each stack), B [[3,1,2],[1,1,0]] (right), C [[2,1,3],[0,1,1]] (mirror image).
5. Building [[2,1,0],[3,0,0],[1,1,1]]. Top views: A the top view turned a quarter turn (the right-hand side at the bottom), B the mirror image, C the top view (right).
6. Building [[0,1,2],[3,1,0],[1,1,0]]. Answer: front view 3, 1, 2. Wrong: 1, 3, 2 (the view from the right), 2, 3, 1 (the view from the left), 2, 1, 3 (from behind), 1, 1, 0 (front row only), 4, 3, 2 (stacks added), the top view shaded, a gap under a square. (Building changed by the run after the independent check: with [[3,0,1],[1,2,0],[0,1,1]] the view from the left was also 3, 2, 1.)
7. Building [[2,3,0],[2,1,1]], 9 cubes. The check compares height maps. Wrong: the mirror image [[0,3,2],[1,1,2]], rows swapped [[2,1,1],[2,3,0]], the cubes seen in each stack [[1,3,0],[2,1,1]], stacks on the wrong squares, a stack of the wrong height.
8. Views of [[3,2,0],[0,0,2]] (7 cubes): top three squares (back left, back middle, front right), front 3, 2, 2, side 2, 3. Part 1: this is the only building with these views. Part 2: drawings of the student's solid from A the front left corner, B the back left corner (right), C the back right corner. The four corner drawings are all different and every stack shows in each. (Building changed by the run after the independent check: [[3,1,0],[1,1,2]] had a stack that could not be seen from the front right or the back left.)
10. Building [[2,0,0],[2,1,1]] drawn three ways. The top view (right); an isometric drawing; the front view.
11. Building [[2,3,0],[1,2,2]] drawn three ways. An isometric drawing (right); the side view; the top view without heights.
12. Building [[2,2],[2,1]], 7 cubes, drawn three ways. A top view with heights (right: 2 + 2 + 2 + 1 = 7); an isometric drawing (6 cubes seen); a front view (4 squares).
13. Every stack shows in all six drawings (corners changed by the run after the independent check: from the back left a stack of pair A was hidden, and the second drawing of pair C could also have been the first solid). Pair A: [[2,0],[1,1]] from the front right and from the back right: same. Pair B: [[3,0],[1,1]] from the front right and [[1,0],[3,1]] from the back left: different (5 cubes each; the stack of 3 is at the end of the L in one and at its corner in the other). Pair C: [[2,1],[1,1]] from the front right (5 cubes, 4 seen) and [[2,1],[1,0]] from the back right (4 cubes, 4 seen; it matches no drawing of the first solid): different.
14. Building [[3,2,2],[2,1,1]] in a box 3 wide, 2 deep and 3 high. Answer 7 (18 − 11). Wrong: 10 (18 − 8 cubes seen), 18 (the box), 11 (cubes there now), 8 (3 + 2 + 3), 5 (stacks that are too short; also 3 + 2). (Building changed by the run after the independent check: with [[3,3,2],[3,1,1]] the answer was 5, which is 3 + 2 from the prompt.)
15. Dee disagree, Leo agree, Mia disagree.

```python
from itertools import product
P = lambda x, y, z: (x + y, x - y - 2 * z)                       # a cube corner on the dot paper
tri = lambda a, b, c: (a[0] + b[0] + c[0], a[1] + b[1] + c[1])   # a triangle of the dot paper
def faces(x, y, z):                                              # top, left (front) and right face, two triangles each
    return {'T': [tri(P(x,y,z+1), P(x+1,y,z+1), P(x,y+1,z+1)), tri(P(x+1,y,z+1), P(x+1,y+1,z+1), P(x,y+1,z+1))],
            'L': [tri(P(x,y,z), P(x+1,y,z), P(x+1,y,z+1)), tri(P(x,y,z), P(x+1,y,z+1), P(x,y,z+1))],
            'R': [tri(P(x+1,y,z), P(x+1,y+1,z), P(x+1,y,z+1)), tri(P(x+1,y+1,z), P(x+1,y+1,z+1), P(x+1,y,z+1))]}
def render(h):                                                   # nearer cubes (larger x - y + z) paint over further ones
    R = len(h); pic = {}
    cubes = [(c, R - 1 - r, z) for r, row in enumerate(h) for c, v in enumerate(row) for z in range(v)]
    for q in sorted(cubes, key=lambda q: q[0] - q[1] + q[2]):
        for t, ts in faces(*q).items():
            for k in ts: pic[k] = (t, q)
    return pic
seen = lambda h: {v[1] for v in render(h).values()}
nfaces = lambda h: len(set(render(h).values()))
total = lambda h: sum(map(sum, h))
layers = lambda h: [sum(v > z for r in h for v in r) for z in range(max(map(max, h)))]
def stack_seen(h):
    R = len(h); s = seen(h)
    return [[sum((c, R - 1 - r, z) in s for z in range(v)) for c, v in enumerate(row)] for r, row in enumerate(h)]
def tops_show(h):                                                # every stack shows part of its top face
    R = len(h); tops = {v[1] for v in render(h).values() if v[0] == 'T'}
    return all((c, R - 1 - r, v - 1) in tops for r, row in enumerate(h) for c, v in enumerate(row) if v)
def picture(h):                                                  # the drawing, moved to a standard place
    p = [(k, v[0]) for k, v in render(h).items()]; a = min(k[0] for k, _ in p); b = min(k[1] for k, _ in p)
    return frozenset(((k[0] - a, k[1] - b), t) for k, t in p)
def turn(h, corner):                                             # the corner nearest the viewer becomes the front right
    R, C = len(h), len(h[0])
    if corner == 'BL': return [[h[R-1-i][C-1-j] for j in range(C)] for i in range(R)]
    if corner == 'FL': return [[h[j][C-1-i] for j in range(R)] for i in range(C)]
    if corner == 'BR': return [[h[R-1-j][i] for j in range(R)] for i in range(C)]
    return h
def views(h):
    return [[v > 0 for v in r] for r in h], [max(r[c] for r in h) for c in range(len(h[0]))], [max(r) for r in h][::-1]
mirror = lambda h: [r[::-1] for r in h]
def only(h):                                                     # no other building on the same base has this drawing
    R, C = len(h), len(h[0]); want = {k: v[0] for k, v in render(h).items()}
    alt = [[list(p[i*C:(i+1)*C]) for i in range(R)] for p in product(range(5), repeat=R*C)]
    return [g for g in alt if {k: v[0] for k, v in render(g).items()} == want] == [h]
# card 1
a1 = [[3,2,1],[2,1,1]]
assert total(a1) == 10 and layers(a1) == [6,3,1] and len(seen(a1)) == 7 and nfaces(a1) == 17 and sum(v > 0 for r in a1 for v in r) == 6
assert 10 not in (7, 6, 17, 3) and tops_show(a1) and only(a1)
# cards 2, 5 and 6 (each drawing on a 3 by 3 base was checked against every other building up to 3 high outside this block: 262,144 buildings)
a2 = [[3,3,1],[2,1,1],[1,1,0]]
assert layers(a2) == [8,3,2] and total(a2) == 13 and len(seen(a2)) == 9 and sum(1 for q in seen(a2) if q[2] == 0) == 5 and nfaces(a2) == 21
assert 8 not in (9, 5, 13, 3) and 13 not in (9, 8, 11, 10, 21) and 8 + 3 == 11 and 8 + 2 == 10 and tops_show(a2)
# card 3
a3 = [[3,1,2],[1,1,0]]
assert stack_seen(a3) == [[2,1,2],[1,1,0]] != a3 and mirror(a3) == [[2,1,3],[0,1,1]] != a3 and tops_show(a3) and only(a3)
# card 5: three different top views
a5 = [[2,1,0],[3,0,0],[1,1,1]]
t5 = [views(turn(a5, 'BR'))[0], views(mirror(a5))[0], views(a5)[0]]
assert t5[0] != t5[2] and t5[1] != t5[2] and t5[0] != t5[1] and tops_show(a5)
# card 6
a6 = [[0,1,2],[3,1,0],[1,1,0]]
f6, right6 = views(a6)[1], views(a6)[2]
assert f6 == [3,1,2] and right6 == [1,3,2] and right6[::-1] == [2,3,1] and f6[::-1] == [2,1,3] and a6[-1] == [1,1,0] and [sum(r[c] for r in a6) for c in range(3)] == [4,3,2] and tops_show(a6)
assert len({tuple(v) for v in (f6, right6, right6[::-1], f6[::-1], a6[-1], [4,3,2])}) == 6
# card 7
a7 = [[2,3,0],[2,1,1]]
assert total(a7) == 9 and stack_seen(a7) == [[1,3,0],[2,1,1]] != a7 and mirror(a7) == [[0,3,2],[1,1,2]] and a7[::-1] != a7 and tops_show(a7) and only(a7)
# card 8: the buildings with the three views, and their drawings from the four corners
g8 = [[3,2,0],[0,0,2]]
fits = [h for h in ([list(p[:3]), list(p[3:])] for p in product(range(5), repeat=6)) if views(h) == views(g8)]
assert fits == [g8] and views(g8) == ([[True,True,False],[False,False,True]], [3,2,2], [2,3]) and total(g8) == 7
assert len({picture(turn(g8, c)) for c in ('FR', 'FL', 'BL', 'BR')}) == 4 and all(tops_show(turn(g8, c)) for c in ('FR', 'FL', 'BL', 'BR'))
assert g8[0][0] == 3 and g8[1][2] == 2 and g8[0][2] == 0 and g8[1][0] == 0   # the nearest square from the back left, front right, back right and front left
# cards 10 to 12
h10 = [[2,0,0],[2,1,1]]; h11 = [[2,3,0],[1,2,2]]; h12 = [[2,2],[2,1]]
assert views(h10)[1] == [2,1,1] and views(h11)[2] == [2,3] and tops_show(h10) and tops_show(h11)
assert total(h12) == 7 == 2 + 2 + 2 + 1 and len(seen(h12)) == 6 and sum(views(h12)[1]) == 4 and tops_show(h12)
# card 13
pa = [[2,0],[1,1]]; px = [[3,0],[1,1]]; py = [[1,0],[3,1]]; pu = [[2,1],[1,1]]; pv = [[2,1],[1,0]]
same = lambda a, b: any(turn(a, c) == b for c in ('FR', 'FL', 'BL', 'BR'))
shown = [pa, turn(pa, 'BR'), px, turn(py, 'BL'), pu, turn(pv, 'BR')]
assert all(tops_show(h) and only(h) for h in shown) and [len(seen(h)) for h in shown] == [4, 4, 5, 5, 4, 4]
assert picture(pa) != picture(turn(pa, 'BR')) and total(px) == total(py) == 5 and not same(px, py)
assert total(pu) == 5 and layers(pu) == [4,1] and total(pv) == 4 and not same(pu, pv)
assert picture(turn(pv, 'BR')) not in {picture(turn(pu, c)) for c in ('FR', 'FL', 'BL', 'BR')}
# card 14
a14 = [[3,2,2],[2,1,1]]
assert 3 * 2 * 3 == 18 and total(a14) == 11 == 3 + 2 + 2 + 2 + 1 + 1 and 18 - 11 == 7 and len(seen(a14)) == 8 and 18 - 8 == 10 and 3 + 2 + 3 == 8
assert sum(v < 3 for r in a14 for v in r) == 5 and [3 - v for r in a14 for v in r] == [0,1,1,1,2,2] and 7 not in (10, 18, 11, 8, 5, 3 + 2, 3 * 2, 3, 2) and tops_show(a14) and only(a14)
```
