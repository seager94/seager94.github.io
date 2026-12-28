# Brief: check-transformations (Level Check)

| | |
|---|---|
| Title | Level Check: Transformations |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP03 |
| Unit | Transformations. Lessons: `translations-and-reflections`, `rotations`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `makeShape` and `apply` from the two lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Eight new questions, interleaved (Rohrer and Taylor 2007). Questions 2, 4 and 6 surface the target misconceptions. The run chooses the shapes and coordinates; they must differ from the ones in the two lessons.

## Questions
1. `from: translations-and-reflections`. An object and its image. Type the translation as units across and units up or down.
2. `from: translations-and-reflections`. Reflect a triangle in the y-axis by placing the image's corners. Plan for a slide.
3. `from: rotations`. A point is given. Type its image after a half turn about the origin.
4. `from: rotations`. Rotate a shape a quarter turn clockwise about a marked point that is not on the shape. Plan for a turn about the shape's own corner.
5. `from: translations-and-reflections`. A point is given. Type its image after a reflection in the x-axis.
6. `from: rotations`. Choices: an L shape and three images. Which is a quarter turn anticlockwise about the origin?
7. `from: translations-and-reflections`. Three pictures. For each: translation, reflection or rotation?
8. `from: rotations`. Choices: a reflection in the x-axis followed by a reflection in the y-axis is the same as a half turn about the origin (right).

## Numbers
Written by the run (29 Dec 2026). None of these shapes or points is used in the two lessons. A quarter turn anticlockwise about the origin sends (x, y) to (−y, x); clockwise sends it to (y, −x); a half turn sends it to (−x, −y).

1. Triangle A (2, −4), B (5, −4), C (5, −2) and its image A′ (−5, 2), B′ (−2, 2), C′ (−2, 4). Answer 7 left and 6 up. Wrong: 8 and 7 (counting grid points), 7 right and 6 down (image back to object), 6 and 7 (the numbers the other way round), a wrong direction.
2. Triangle A (−4, 2), B (−2, 2), C (−2, 5), reflected in the y-axis. Answer A′ (4, 2), B′ (2, 2), C′ (2, 5). Wrong: any slide (the target misconception), the reflection in the x-axis (−4, −2), (−2, −2), (−2, −5), a half turn (4, −2), (2, −2), (2, −5).
3. (−6, 4), half turn about the origin. Answer (6, −4). Wrong: (6, 4) and (−6, −4) (reflections), (4, 6) and (−4, −6) (quarter turns), (−4, 6) and (4, −6).
4. Triangle A (−4, −5), B (−2, −5), C (−2, −2), quarter turn clockwise about P (−5, −4), on a grid from −7 to 2 each way. Answer A′ (−6, −5), B′ (−6, −7), C′ (−3, −7). Wrong: a turn about its own corner A, B or C (the target misconception; all six such images fit on the grid), anticlockwise about P (−4, −3), (−4, −1), (−7, −1), a half turn about P, a slide.
5. (−3, 5), reflected in the x-axis. Answer (−3, −5). Wrong: (3, 5) (the y-axis), (3, −5) (both signs), (5, −3) and the other swaps.
6. L shape with corners (1, 2), (4, 2), (4, 3), (2, 3), (2, 4), (1, 4). Quarter turn anticlockwise about the origin: picture C, with the corner (1, 2) going to (−2, 1). Wrong: picture A (turned anticlockwise about its own corner (1, 2)), picture B (clockwise, corner at (2, −1)).
7. Picture A: (−4, 1), (−2, 1), (−2, 4) slid 6 right. Picture B: (2, 1), (4, 1), (2, 4) turned a half turn about the origin. Picture C: (−4, 1), (−1, 1), (−1, 3) reflected in the x-axis. Answer: translation, rotation, reflection.
8. Triangle A (2, 2), B (3, 5), C (6, 3), reflected in the x-axis to (2, −2), (3, −5), (6, −3), then in the y-axis to (−2, −2), (−3, −5), (−6, −3). Answer: a half turn about the origin. Wrong: a quarter turn clockwise about the origin (2, −2), (5, −3), (3, −6); a translation.

```python
def rot(pts, turns, c=(0, 0)):
    out = []
    for x, y in pts:
        x, y = x - c[0], y - c[1]
        for _ in range(turns % 4):
            x, y = -y, x          # one quarter turn anticlockwise
        out.append((x + c[0], y + c[1]))
    return out
fx = lambda pts: [(x, -y) for x, y in pts]
fy = lambda pts: [(-x, y) for x, y in pts]
sl = lambda pts, dx, dy: [(x + dx, y + dy) for x, y in pts]
inside = lambda pts, x0, x1, y0, y1: all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in pts)
moves = lambda a, b: {(q[0] - p[0], q[1] - p[1]) for p, q in zip(a, b)}

# 1
T1 = [(2, -4), (5, -4), (5, -2)]
assert sl(T1, -7, 6) == [(-5, 2), (-2, 2), (-2, 4)] and (-7, 6) not in [(-8, 7), (7, -6), (-6, 7), (6, 7), (7, 6)]
assert -5 - 2 == -7 and 2 - (-4) == 6
# 2
T2 = [(-4, 2), (-2, 2), (-2, 5)]
I2 = fy(T2)
assert I2 == [(4, 2), (2, 2), (2, 5)] and len(moves(T2, I2)) > 1          # not a slide
assert fx(T2) == [(-4, -2), (-2, -2), (-2, -5)] and rot(T2, 2) == [(4, -2), (2, -2), (2, -5)] and I2 not in (fx(T2), rot(T2, 2))
assert all(inside(s, -5, 5, -5, 5) for s in (T2, I2, fx(T2), rot(T2, 2), sl(T2, 6, 0)))
# 3
assert rot([(-6, 4)], 2) == [(6, -4)] and (6, -4) not in [(6, 4), (-6, -4), (4, 6), (-4, -6), (-4, 6), (4, -6), (-6, 4)]
assert rot([(-6, 4)], 1) == [(-4, -6)] and rot([(-6, 4)], -1) == [(4, 6)]
# 4
T4, P4 = [(-4, -5), (-2, -5), (-2, -2)], (-5, -4)
I4 = rot(T4, -1, P4)
assert I4 == [(-6, -5), (-6, -7), (-3, -7)]
own4 = [rot(T4, s, c) for c in T4 for s in (1, -1)]
assert rot(T4, 1, P4) == [(-4, -3), (-4, -1), (-7, -1)]
assert all(w != I4 and sorted(w) != sorted(I4) for w in own4 + [rot(T4, 1, P4), rot(T4, 2, P4)])
assert all(inside(w, -7, 2, -7, 2) for w in own4 + [T4, I4, rot(T4, 1, P4)])
assert P4 not in T4 and all(len(moves(T4, w)) > 1 for w in own4 + [I4])     # no turn is also a slide
# 5
assert fx([(-3, 5)]) == [(-3, -5)] and (-3, -5) not in [(3, 5), (3, -5), (5, -3), (-5, -3), (5, 3), (-5, 3), (-3, 5)]
# 6
L6 = [(1, 2), (4, 2), (4, 3), (2, 3), (2, 4), (1, 4)]
A6, B6, C6 = rot(L6, 1, (1, 2)), rot(L6, -1), rot(L6, 1)
assert C6[0] == (-2, 1) and B6[0] == (2, -1) and A6[0] == (1, 2)
assert len({tuple(sorted(s)) for s in (A6, B6, C6)}) == 3 and all(inside(s, -5, 5, -5, 5) for s in (L6, A6, B6, C6))
# 7
TA, TB, TC = [(-4, 1), (-2, 1), (-2, 4)], [(2, 1), (4, 1), (2, 4)], [(-4, 1), (-1, 1), (-1, 3)]
assert sl(TA, 6, 0) == [(2, 1), (4, 1), (4, 4)] and rot(TB, 2) == [(-2, -1), (-4, -1), (-2, -4)] and fx(TC) == [(-4, -1), (-1, -1), (-1, -3)]
assert all(inside(s, -5, 5, -4, 4) for s in (TA, sl(TA, 6, 0), TB, rot(TB, 2), TC, fx(TC)))
# 8
T8 = [(2, 2), (3, 5), (6, 3)]
assert fx(T8) == [(2, -2), (3, -5), (6, -3)] and fy(fx(T8)) == [(-2, -2), (-3, -5), (-6, -3)] == rot(T8, 2)
assert rot(T8, -1) == [(2, -2), (5, -3), (3, -6)] != rot(T8, 2) and len(moves(T8, rot(T8, 2))) > 1
d2 = lambda a, b: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
assert len({d2(T8[0], T8[1]), d2(T8[1], T8[2]), d2(T8[0], T8[2])}) == 3      # scalene
# shapes used in the two lessons (their Numbers sections): none is repeated here
used = [[(-5, 1), (-1, 1), (-5, 4)], [(-1, 1), (2, 1), (2, 3)], [(-5, -4), (-2, -4), (-5, -2)], [(2, 1), (5, 1), (2, 5)], [(-6, 1), (-2, 1), (-2, 4)],
        [(-4, 1), (-1, 1), (-4, 3)], [(-4, -1), (-2, -1), (-4, 2)], [(1, 1), (4, 1), (4, 3)], [(-6, -1), (-4, -1), (-6, 2)], [(1, -2), (5, -2), (5, -4)],
        [(-4, 0), (0, 3), (-2, 5)], [(2, 2), (5, 2), (5, 4)], [(1, 1), (3, 1), (1, 4)], [(3, 2), (5, 2), (5, 5)], [(1, 1), (3, 1), (3, 4)],
        [(1, 1), (4, 1), (1, 3)], [(2, 2), (4, 2), (2, 5)], [(2, 2), (5, 2), (2, 4)], [(0, 0), (4, 0), (4, 2)]]
assert all(t not in used for t in (T1, T2, T4, TA, TB, TC, T8, sl(T1, -7, 6), I2, I4, sl(TA, 6, 0), rot(TB, 2), fx(TC), rot(T8, 2)))
```
