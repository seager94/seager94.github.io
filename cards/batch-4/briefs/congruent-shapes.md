# Brief: congruent-shapes

| | |
|---|---|
| Title | Congruent shapes |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01, elaborations 1 (what it means for shapes to be congruent or similar), 5 (compare sides and angles under a transformation: what changes, what stays the same) and 6 (2 shapes are congruent if one lies exactly on the other after translations, reflections and rotations; the matching sides and angles are equal). SA: "Congruency and similarity can be established and used for triangles and other shapes to describe position, location and properties". |
| Unit | Congruence, lesson 1 of 3 |
| Copy from | `translations-and-reflections` and `rotations` (`makeShape`, `apply`); `classifying-quadrilaterals` (`quadPic`); `makePick` in `index-laws`. |
| New components | `makeFit(host, o, ctx)`: two shapes on a grid. The student moves one with slide, flip and quarter-turn buttons to try to lay it exactly on the other; a fit is reported, and the moves used are listed. `pairPic(o)`: two shapes side by side with their corners lettered and any sides or angles labelled; sides and angles are tappable. The next five lessons copy both. |
| Target misconception | Calling a flipped or turned copy a different shape, calling an enlarged copy congruent, and matching sides by where they sit on the page. No source claimed. |
| Terms | `congruent`, `corresponding sides`, `transformation` |
| Not in this lesson | The tests for congruent triangles (next two lessons). Similar shapes (next unit). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "An exact fit"
1. Hook: `makeFit` with two L shapes, one flipped and turned. Lay one exactly on the other. The check is the fit.
2. Choices: a shape and a larger copy of it. Are they congruent? No, the same shape and a different size (right); yes, they are the same shape; yes, the angles match.
3. `[2P]` Part 1, choose all that apply: five shapes, which are congruent to shape A? A turned one, a flipped one and one that is both (right); an enlarged one; a stretched one. Part 2, choices: which transformations lay A on the flipped and turned one?
4. `[B]` **Congruent** shapes have the same shape and the same size. One fits exactly on the other after translations, reflections and rotations.

Section "Matching parts"
5. `pairPic` with two congruent triangles, one turned. Tap the side that matches a named side.
6. One angle of the first triangle is given. Type the size of the matching angle in the second.
7. Two congruent quadrilaterals, one turned, with some sides labelled. Type the side marked `?`. Plan for the side in the same place on the page. This card surfaces the target misconception.
8. `[2P]` Part 1: a shape is reflected. For each of side lengths, angles, area and which way it faces: changes, or stays the same. Part 2: a shape is enlarged. For each of side lengths and angles: changes, or stays the same.
9. `[B]` In congruent shapes, matching sides are equal and matching angles are equal. Name the corners in matching order: triangle ABC is congruent to triangle PQR means A matches P, B matches Q and C matches R.

Section "Congruent or not?"
10. Choices: triangle ABC is congruent to triangle PQR. Which side equals BC? QR (right); PQ; PR.
11. Three pairs of rectangles given by their side lengths. For each: congruent, or not. Include a pair with the same sides in the other order, and a pair with the same area and different sides.
12. Choices: two shapes have the same perimeter. They must be congruent; they might or might not be (right); they cannot be.
13. A shape with three possible cuts drawn. Tap the cut that makes two congruent pieces.
14. A triangle on a Cartesian plane and its image after a translation and a reflection. One side of the object is given. Type the length of the matching side of the image.
15. Claims. "A shape and its mirror image are not congruent, because one is back to front" (disagree). "Congruent shapes have equal matching sides and equal matching angles" (agree). "Two shapes with the same area are congruent" (disagree).

## Finish
- Congruent: same shape and same size.
- Slides, flips and turns do not change size or shape.
- Matching sides and matching angles are equal.
- The order of the letters tells you which parts match.

## Numbers
Chosen by the run (2 Jan 2027). No shape has a line of symmetry, except the rectangles of cards 11 to 13, which the brief asks for. Lengths on a grid are in grid units.

1. An L shape with corners (0,0), (2,0), (2,1), (1,1), (1,3), (0,3) on a 10 by 6 grid, starting at (1,1). The purple L is the same shape turned over and given a quarter turn clockwise, with its bottom left-hand corner at (6,3). The answer is the fit; a slide and a turn alone never give it.
2. Shape A: corners (0,0), (3,0), (2,2), (0,2). Shape B: every length doubled (6 along the bottom, 4 high). Right: not congruent (same shape, different size).
3. Triangle A: right-angled, 2 along the bottom and 3 high. B: A after a quarter turn. C: A turned over. D: A turned over and turned. E: every side 1.5 times as long (3 and 4.5). F: 3 along the bottom and 3 high. Part 1 answer: B, C and D. Part 2 answer: a reflection, a rotation and a translation (a rotation and a translation give B, not D).
5. Triangle ABC with AB = 7 cm, BC = 6 cm, AC = 4 cm; the purple copy is turned so that its 4 cm side is along the bottom, its 6 cm side on the left and its 7 cm side on the right. Answer: the bottom side. Wrong: the side on the left (where AC is in ABC), the longest side.
6. Triangle ABC with angles 40° at A (bottom left), 60° at B (bottom right), 80° at C; the purple triangle is ABC turned over, with the angle marked ? at its bottom left. Answer 60. Wrong: 40 (the same place on the page), 80, 180, 120, 100, 140.
7. ABCD with AB = 6 cm, BC = 4 cm, CD = 5 cm, DA = 3 cm and a right angle at A; the purple copy is turned clockwise so that the image of BC is along the bottom, marked ?. Answer 4. Wrong: 6 (the bottom side of ABCD: the same place on the page), 3, 5, 18 (the perimeter).
8. The L of card 1 and its mirror image: side lengths, angles and area stay the same; the way it faces changes. Then the L and a copy with every length doubled: side lengths change, angles stay the same.
10. Triangle DEF is congruent to triangle XYZ. DF = XZ. Wrong: XY (= DE), YZ (= EF). (Changed by the run from the brief's ABC, PQR and BC: the bridge before this card gives BC = QR as its example, so the brief's question only asked the student to read that line again.)
11. Rectangles 3 cm by 8 cm and 8 cm by 3 cm: congruent. 4 cm by 6 cm and 3 cm by 8 cm (both 24 cm²): not. 6 cm by 10 cm and 3 cm by 5 cm (same shape, half the size): not.
12. Same perimeter: might or might not be congruent. Example in the feedback: a 6 cm by 2 cm rectangle and a 4 cm square, both 16 cm round.
13. A 6 by 4 rectangle. Cut 1: (2,4) to (2,1) to (6,1), an L and a rectangle of 12 squares each, not congruent. Cut 2: (2,4) to (2,2) to (4,2) to (4,0), two L shapes of 12 squares, congruent by a half turn about (3,2) (right). Cut 3: straight down at x = 2, pieces of 8 and 16 squares.
14. Triangle A(1,2), B(5,2), C(5,5): AB = 4, BC = 3, AC = 5. Reflected in the y-axis, then translated 6 down: (−1,−4), (−5,−4), (−5,−1). The side marked ? is the image of AC. Answer 5. Wrong: 4, 3, 7 (3 + 4), 6 (the distance moved), 12 (the perimeter).
15. Claims: a mirror image is congruent (disagree with Mia); equal matching sides and angles (agree with Leo); same area (disagree with Zoe: 4 cm by 6 cm and 3 cm by 8 cm are both 24 cm²).

```python
from math import dist, sqrt, isclose, atan2, cos, sin, acos, degrees, radians

def sides(p): return [dist(p[i], p[(i + 1) % len(p)]) for i in range(len(p))]
def area(p): return abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2
def norm(p):
    x0, y0 = min(q[0] for q in p), min(q[1] for q in p)
    return sorted((round(q[0] - x0, 6), round(q[1] - y0, 6)) for q in p)
def cw(p): return [(q[1], -q[0]) for q in p]          # a quarter turn clockwise
def mir(p): return [(-q[0], q[1]) for q in p]          # turned over
def turns(p): return [norm(p), norm(cw(p)), norm(cw(cw(p))), norm(cw(cw(cw(p))))]
def by_turning(a, b): return norm(b) in turns(a)       # b is a turned and slid, with no flip
def congruent(a, b): return by_turning(a, b) or by_turning(mir(a), b)

# 1
L = [(0, 0), (2, 0), (2, 1), (1, 1), (1, 3), (0, 3)]
goal = cw(mir(L))
assert area(L) == 4 and congruent(L, goal) and not by_turning(L, goal)
assert len({tuple(t) for t in turns(L) + turns(mir(L))}) == 8           # no symmetry: all 8 ways round differ
gx = [q[0] - min(r[0] for r in goal) + 6 for q in goal]; gy = [q[1] - min(r[1] for r in goal) + 3 for q in goal]
assert 0 <= min(gx) and max(gx) <= 10 and 0 <= min(gy) and max(gy) <= 6
# 2
A2 = [(0, 0), (3, 0), (2, 2), (0, 2)]; B2 = [(2 * x, 2 * y) for x, y in A2]
assert not congruent(A2, B2) and all(isclose(b, 2 * a) for a, b in zip(sides(A2), sides(B2))) and area(B2) == 4 * area(A2)
# 3
A = [(0, 0), (2, 0), (0, 3)]; B = cw(A); C = mir(A); D = [(-y, x) for x, y in C]
E = [(1.5 * x, 1.5 * y) for x, y in A]; F = [(0, 0), (3, 0), (0, 3)]
assert by_turning(A, B) and congruent(A, C) and congruent(A, D)
assert not by_turning(A, C) and not by_turning(A, D)                    # C and D need a reflection
assert not congruent(A, E) and not congruent(A, F)
assert norm(D) != norm(C) and norm(D) != norm(mir(C))                   # D is not C slid: it needs the rotation too
# 5
T = [(0, 0), (7, 0), (29 / 14, sqrt(16 - (29 / 14) ** 2))]
s5 = sides(T)
assert isclose(s5[0], 7) and isclose(s5[1], 6) and isclose(s5[2], 4) and min(s5) == s5[2]
a = radians(180) - atan2(T[2][1], T[2][0])
T2 = [(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)) for x, y in T]
assert isclose(T2[2][1], T2[0][1], abs_tol=1e-9) and T2[1][1] > 5       # the image of AC is level, at the bottom
assert abs(T2[1][0] - T2[2][0]) < 0.5 and T2[1][0] < T2[0][0]          # the image of BC is nearly upright, on the left
# 6
assert 40 + 60 + 80 == 180 and 60 not in (40, 80, 180, 120, 100, 140)
b6 = 6 * sin(radians(60)) / sin(radians(80)); P = [(0, 0), (6, 0), (b6 * cos(radians(40)), b6 * sin(radians(40)))]
def ang(p, i): 
    v, u, w = p[i], p[i - 1], p[(i + 1) % 3]
    return degrees(acos(((u[0] - v[0]) * (w[0] - v[0]) + (u[1] - v[1]) * (w[1] - v[1])) / dist(u, v) / dist(w, v)))
assert [round(ang(P, i)) for i in range(3)] == [40, 60, 80]
M = mir(P); assert M[1][0] == min(q[0] for q in M)                       # turned over, B is on the left
# 7
x = (36 + sqrt(36 * 36 - 4 * 5 * 56)) / 10; Q = [(0, 0), (6, 0), (x, 2 * x - 6), (0, 3)]
assert all(isclose(u, v) for u, v in zip(sides(Q), [6, 4, 5, 3])) and 4 not in (6, 3, 5, 18) and sum([6, 4, 5, 3]) == 18
t = -atan2(Q[2][1] - Q[1][1], Q[2][0] - Q[1][0])
Q2 = [(px * cos(t) - py * sin(t), px * sin(t) + py * cos(t)) for px, py in Q]
assert isclose(Q2[1][1], Q2[2][1]) and isclose(Q2[1][1], min(q[1] for q in Q2))   # the image of BC is the bottom side
# 8
L2 = [(2 * px, 2 * py) for px, py in L]
assert sorted(sides(mir(L))) == sorted(sides(L)) and area(mir(L)) == area(L) and not by_turning(L, mir(L))
assert sides(L2) != sides(L) and area(L2) == 16
# 11
assert sorted((3, 8)) == sorted((8, 3)) and 4 * 6 == 3 * 8 == 24 and sorted((4, 6)) != sorted((3, 8))
assert 6 / 3 == 10 / 5 == 2 and sorted((6, 10)) != sorted((3, 5))
# 12
assert 2 * (6 + 2) == 4 * 4 == 16 and sorted((6, 2)) != sorted((4, 4))
# 13
c1 = ([(0, 0), (6, 0), (6, 1), (2, 1), (2, 4), (0, 4)], [(2, 1), (6, 1), (6, 4), (2, 4)])
c2 = ([(0, 0), (4, 0), (4, 2), (2, 2), (2, 4), (0, 4)], [(4, 0), (6, 0), (6, 4), (2, 4), (2, 2), (4, 2)])
c3 = ([(0, 0), (2, 0), (2, 4), (0, 4)], [(2, 0), (6, 0), (6, 4), (2, 4)])
assert [area(p) for p in c1] == [12, 12] and not congruent(*c1)
assert [area(p) for p in c2] == [12, 12] and congruent(*c2)
assert sorted((6 - px, 4 - py) for px, py in c2[0]) == sorted(c2[1])    # a half turn about (3, 2)
assert [area(p) for p in c3] == [8, 16] and not congruent(*c3)
# 14
A14 = [(1, 2), (5, 2), (5, 5)]; I14 = [(-px, py - 6) for px, py in A14]
assert sides(A14) == [4, 3, 5] and sides(I14) == [4, 3, 5] and I14 == [(-1, -4), (-5, -4), (-5, -1)]
assert 5 not in (4, 3, 4 + 3, 6, 4 + 3 + 5)
```
