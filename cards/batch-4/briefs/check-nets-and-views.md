# Brief: check-nets-and-views (Level Check)

| | |
|---|---|
| Title | Level Check: Nets and views |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP01 |
| Unit | Nets and views. Lessons: `nets`, `top-front-and-side-views`, `isometric-drawings`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take pictures and helpers from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 4 and 6 surface the target misconceptions. The run chooses the nets and buildings; they must differ from the ones in the three lessons.

## Questions
1. `from: nets`. Choose all that apply: four shapes of six squares. Which fold into a cube? Include the straight row.
2. `from: top-front-and-side-views`. A building. Shade its front view. The tallest stack in one column is at the back.
3. `from: isometric-drawings`. An isometric drawing with hidden cubes. How many cubes?
4. `from: top-front-and-side-views`. Choices: do the top, front and side views always fix exactly one building? No (right).
5. `from: nets`. Choices: which net folds into a triangular prism?
6. `from: isometric-drawings`. Choices: an isometric drawing and three top views with heights. Which matches?
7. `from: nets`. A cube net with one face marked. Tap the opposite face.
8. `from: top-front-and-side-views`. A top view with heights written in. How many cubes?
9. `from: isometric-drawings`. Choices: which drawing cannot hide a cube? A top view with heights (right).

## Numbers
The run chooses the nets and buildings and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.

Written by the run, 28 Dec 2026. A net of squares is a list of [column, row] cells. A building is a height map: rows of stack heights, the back row first. Isometric drawings are seen from the front right corner. Of the 11 nets of a cube, the lessons use seven (the cross, 1-4-1 with squares on the second and third, on the first and first, on the first and fourth, the 2-3-1 with its last square at the end, the 2-2-2 stairs and the 3-3); the nets here are others, apart from the straight row, which the brief asks for.

1. Shapes of six squares. A: row of four, a square above the first and a square below the third (folds). B: straight row of six (does not). C: row of two, row of three starting under the second, one square under the middle of the three (folds). D: row of four with squares above the first and the third (does not: both land on the same face). Answer A and C.
2. Building [[3,2,1],[1,1,2]] (changed by the run after the independent check: with [[3,2,2],[1,1,2]] the back row alone was the answer). Answer: front view 3, 2, 2. Wrong: 1, 1, 2 (front row only: the target misconception), 3, 2, 1 (back row only), 4, 3, 3 (stacks added), 2, 2, 2 (top view), 2, 2, 3 (from behind), a gap under a square.
3. Building [[1,3,2],[1,1,3]]. Answer 11 (layers 6, 3, 2). Wrong: 9 (cubes seen: the target misconception), 6 (stacks), 18 (faces seen), 10.
4. Views of [[2,1],[1,2]]: top all four squares, front 2, 2, side 2, 2. [[2,2],[1,2]] has the same views. No (right); Yes; Yes, as long as the top view has no gaps.
5. A: three rectangles 3 by 4 with equilateral triangles above the first and below the second (right). B: two rectangles with the two triangles. C: three rectangles with one triangle.
6. Building [[1,2,3],[1,1,1]]. Top views with heights: A [[3,2,1],[1,1,1]] (mirror image), B [[1,1,3],[1,1,1]] (the cubes seen in each stack), C [[1,2,3],[1,1,1]] (right).
7. Net: row of four, a square above the first (yellow) and a square below the second. Answer: the square below the second. Wrong: the far end of the row, the square joined to the yellow one, the other squares of the row.
8. Top view with heights [[2,1,1],[3,0,1],[1,2,1]]. Answer 12. Wrong: 8 (stacks), 6 (3 + 2 + 1, the squares of the front view), 3 (tallest stack), 9 (squares of the grid).
9. Building [[3,2],[2,1]], 8 cubes, drawn three ways. A top view with heights (right: 3 + 2 + 2 + 1 = 8); an isometric drawing (6 cubes seen); a side view (5 squares).

```python
from itertools import product
# ---- nets of unit squares: fold each one round a cube by rolling, and see whether six different faces are covered
def folds(cells):
    cells = [tuple(c) for c in cells]; seen = {cells[0]: ((0, 0, -1), (1, 0, 0), (0, 1, 0))}   # down, east, south
    todo = [cells[0]]
    while todo:
        c = todo.pop(); d, e, s = seen[c]; neg = lambda v: tuple(-x for x in v)
        for step, nxt in (((1, 0), (e, neg(d), s)), ((-1, 0), (neg(e), d, s)), ((0, 1), (s, e, neg(d))), ((0, -1), (neg(s), e, d))):
            n = (c[0] + step[0], c[1] + step[1])
            if n in cells and n not in seen: seen[n] = nxt; todo.append(n)
    return {c: seen[c][0] for c in cells}
closes = lambda cells: len(set(folds(cells).values())) == 6
def shape(cells):                                   # the same up to turning and flipping
    out = []
    for f in (1, -1):
        for r in range(4):
            pts = [(f * x, y) for x, y in cells]
            for _ in range(r): pts = [(-y, x) for x, y in pts]
            a = min(p[0] for p in pts); b = min(p[1] for p in pts); out.append(tuple(sorted((x - a, y - b) for x, y in pts)))
    return min(out)
lesson = [[[1,1],[1,0],[0,1],[2,1],[1,2],[1,3]], [[1,1],[0,1],[2,1],[1,0],[3,1],[2,2]], [[1,1],[0,1],[2,1],[0,0],[0,2],[3,1]],
          [[2,1],[1,1],[3,1],[1,0],[3,2],[0,0]], [[1,1],[2,1],[1,0],[2,2],[0,0],[3,2]], [[2,0],[1,0],[2,1],[0,0],[3,1],[4,1]],
          [[1,1],[0,1],[2,1],[3,1],[3,0],[0,2]], [[1,0],[0,0],[2,0],[1,1],[0,1],[2,1]]]
a13 = [[1,1],[0,1],[2,1],[3,1],[0,0],[2,2]]; row6 = [[x,0] for x in range(6)]; c231 = [[2,1],[1,1],[3,1],[1,0],[0,0],[2,2]]
same = [[1,1],[0,1],[2,1],[3,1],[0,0],[2,0]]; a12 = [[1,1],[0,1],[2,1],[3,1],[0,0],[1,2]]
assert closes(a13) and closes(c231) and not closes(row6) and not closes(same) and closes(a12)                    # questions 1 and 7
assert folds(same)[(0,0)] == folds(same)[(2,0)]                                                                  # D: both land on one face
assert all(shape(n) not in [shape(l) for l in lesson] for n in (a13, c231, same, a12)) and len({shape(n) for n in (a13, row6, c231, same, a12)}) == 5
f7 = folds(a12); opp = lambda v: tuple(-x for x in v)
assert f7[(1,2)] == opp(f7[(0,0)]) and all(f7[c] != opp(f7[(0,0)]) for c in ((0,1),(1,1),(2,1),(3,1)))          # question 7
# question 5: a triangular prism has 3 rectangles and 2 triangles
assert (3, 2) == (3, 2) and (2, 2) != (3, 2) and (3, 1) != (3, 2)
# ---- buildings and views
def views(h):
    return [[v > 0 for v in r] for r in h], [max(r[c] for r in h) for c in range(len(h[0]))], [max(r) for r in h][::-1]
total = lambda h: sum(map(sum, h))
b2 = [[3,2,1],[1,1,2]]
assert views(b2)[1] == [3,2,2] and b2[0][0] == 3 > b2[1][0] and b2[1][2] > b2[0][2] and b2[1] == [1,1,2] and b2[0] == [3,2,1] and [a + b for a, b in zip(*b2)] == [4,3,3] and [3,2,2][::-1] == [2,2,3]
assert len({(3,2,2), (1,1,2), (3,2,1), (4,3,3), (2,2,2), (2,2,3)}) == 6
b4 = [[2,1],[1,2]]
same4 = [h for h in ([list(p[:2]), list(p[2:])] for p in product(range(4), repeat=4)) if views(h) == views(b4)]
assert views(b4) == ([[True,True],[True,True]], [2,2], [2,2]) and [[2,2],[1,2]] in same4 and len(same4) > 1
b8 = [[2,1,1],[3,0,1],[1,2,1]]
assert total(b8) == 12 == 2 + 1 + 1 + 3 + 1 + 1 + 2 + 1 and sum(v > 0 for r in b8 for v in r) == 8 and sum(views(b8)[1]) == 6 == 3 + 2 + 1 and max(map(max, b8)) == 3 and 12 not in (8, 6, 3, 9)
# ---- isometric drawings: which cubes show (the model in the isometric-drawings brief)
P = lambda x, y, z: (x + y, x - y - 2 * z)
tri = lambda a, b, c: (a[0] + b[0] + c[0], a[1] + b[1] + c[1])
def faces(x, y, z):
    return {'T': [tri(P(x,y,z+1), P(x+1,y,z+1), P(x,y+1,z+1)), tri(P(x+1,y,z+1), P(x+1,y+1,z+1), P(x,y+1,z+1))],
            'L': [tri(P(x,y,z), P(x+1,y,z), P(x+1,y,z+1)), tri(P(x,y,z), P(x+1,y,z+1), P(x,y,z+1))],
            'R': [tri(P(x+1,y,z), P(x+1,y+1,z), P(x+1,y,z+1)), tri(P(x+1,y+1,z), P(x+1,y+1,z+1), P(x+1,y,z+1))]}
def render(h):
    R = len(h); pic = {}
    cubes = [(c, R - 1 - r, z) for r, row in enumerate(h) for c, v in enumerate(row) for z in range(v)]
    for q in sorted(cubes, key=lambda q: q[0] - q[1] + q[2]):
        for t, ts in faces(*q).items():
            for k in ts: pic[k] = (t, q)
    return pic
seen = lambda h: {v[1] for v in render(h).values()}
layers = lambda h: [sum(v > z for r in h for v in r) for z in range(max(map(max, h)))]
def stack_seen(h):
    R = len(h); s = seen(h)
    return [[sum((c, R - 1 - r, z) in s for z in range(v)) for c, v in enumerate(row)] for r, row in enumerate(h)]
def tops_show(h):
    R = len(h); tops = {v[1] for v in render(h).values() if v[0] == 'T'}
    return all((c, R - 1 - r, v - 1) in tops for r, row in enumerate(h) for c, v in enumerate(row) if v)
def only(h):
    R, C = len(h), len(h[0]); want = {k: v[0] for k, v in render(h).items()}
    alt = [[list(p[i*C:(i+1)*C]) for i in range(R)] for p in product(range(5), repeat=R*C)]
    return [g for g in alt if {k: v[0] for k, v in render(g).items()} == want] == [h]
b3 = [[1,3,2],[1,1,3]]
assert total(b3) == 11 and layers(b3) == [6,3,2] and len(seen(b3)) == 9 and len(set(render(b3).values())) == 18 and stack_seen(b3)[0][1] == 1 and tops_show(b3) and only(b3) and 11 not in (9, 6, 18, 10)
b6 = [[1,2,3],[1,1,1]]
assert stack_seen(b6) == [[1,1,3],[1,1,1]] != b6 and [r[::-1] for r in b6] == [[3,2,1],[1,1,1]] != b6 and tops_show(b6) and only(b6)
b9 = [[3,2],[2,1]]
assert total(b9) == 8 == 3 + 2 + 2 + 1 and len(seen(b9)) == 6 and stack_seen(b9)[0][0] == 1 and sum(views(b9)[2]) == 5 and tops_show(b9) and only(b9)
# none of these buildings is one from the three lessons
used = [[[0,1,0],[3,1,2]], [[2,2,1],[1,0,0],[1,0,0]], [[1,3,1],[1,1,2]], [[1,0,3],[2,1,0],[1,1,1]], [[3,2,1],[2,2,1]], [[3,1,1],[1,2,1]], [[2,1],[1,1],[1,2]], [[2,2],[1,1],[1,2]], [[2,3,0],[1,2,1],[0,1,4]], [[0,1,2],[1,1,1]],
        [[3,2,1],[2,1,1]], [[3,3,1],[2,1,1],[1,1,0]], [[3,1,2],[1,1,0]], [[2,1,0],[3,0,0],[1,1,1]], [[0,1,2],[3,1,0],[1,1,0]], [[2,3,0],[2,1,1]], [[3,2,0],[0,0,2]], [[2,0,0],[2,1,1]], [[2,3,0],[1,2,2]], [[2,2],[2,1]], [[3,2,2],[2,1,1]]]
assert all(b not in used for b in (b2, b3, b4, b6, b8, b9))
```
