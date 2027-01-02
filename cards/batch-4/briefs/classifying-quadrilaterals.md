# Brief: classifying-quadrilaterals

| | |
|---|---|
| Title | Classifying quadrilaterals |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP02, elaboration 4 (describe, compare and contrast squares, rectangles, rhombuses, parallelograms, kites and trapeziums, explaining the relationships between these shapes). SA: "Shapes can be classified and compared by their geometrical properties". |
| Unit | Classifying shapes, lesson 3 of 4 |
| Copy from | `classifying-triangles` (`makeGeo`, the pegboard); `area-of-parallelograms` (`paraPic`); `makePick` in `index-laws`; `makeMatch` in `factorised-form`. |
| New components | `quadPic(o)`: a quadrilateral drawn to scale from its corners, with tick marks on equal sides, arrowheads on parallel sides and right-angle marks, all worked out from the corners. `makeQuad(host, o, ctx)`: `makeGeo` with four corners and a live list of properties (pairs of parallel sides, equal sides, right angles). `props(points)` returns those properties so that a check can ask for "a parallelogram that is not a rectangle". The next lesson and the Year 8 quadrilateral lessons copy these. |
| Target misconception | Keeping the families apart: a square is not a rectangle, a rectangle is not a parallelogram (de Villiers 1994; Fujita and Jones 2007). Also naming by the usual picture (a square on its corner is called a diamond). |
| Terms | `quadrilateral`, `parallelogram`, `rectangle`, `rhombus`, `trapezium`, `kite` |
| Not in this lesson | Diagonal properties and proofs with congruent triangles (Year 8). Do not ask whether a parallelogram is a trapezium, or whether a rhombus is a kite: textbooks differ on those, and no card may depend on them. |

Scored cards: 13. Bridges: 2. Two-part: cards 6, 12.

## Cards

Section "Named by properties"
1. Hook: a square drawn standing on one corner. Choices: is it still a square? Yes, it has four equal sides and four right angles (right); no, it is a diamond; no, a square has level sides.
2. A parallelogram with its marks. Tick each property that is true: opposite sides parallel; opposite sides equal; four right angles; four equal sides.
3. Match four marked shapes to trapezium, kite, rhombus and rectangle.
4. `[B]` A **quadrilateral** is named by its properties: parallel sides, equal sides, right angles. Not by which way up it is.

Section "Families"
5. Choices: which is true of every rectangle? Its opposite sides are parallel (right); all its sides are equal; none of its sides are parallel. The win line: so every rectangle is a parallelogram.
6. `[2P]` Part 1, choices: a rectangle is a quadrilateral with four right angles. Does a square have four right angles? Yes (right). Part 2, choices: so every square is a rectangle (right); every rectangle is a square; squares and rectangles are separate. This card surfaces the target misconception.
7. Choices: a rhombus has four equal sides. Which other shape always has four equal sides? Square (right); rectangle; trapezium. The win line: every square is a rhombus.
8. Three statements, each always, sometimes or never true: a rectangle is a square (sometimes); a square is a parallelogram (always); a parallelogram has exactly one pair of parallel sides (never).
9. `[B]` A square has every property of a **rectangle** and every property of a **rhombus**, so it is both. Rectangles and rhombuses are **parallelograms**.

Section "Make it and name it"
10. `makeQuad`: make a parallelogram that is not a rectangle.
11. `makeQuad`: make a kite that does not have four equal sides.
12. `[2P]` `makeQuad` starting from a rectangle. Part 1: move corners to make it a square. Part 2, choices: is your square still a rectangle? Yes, it still has four right angles (right); no.
13. Choices: "I have four right angles, and my sides are not all equal." The best name is rectangle (right); square; rhombus.
14. Choices: a shape has four equal sides and four right angles. It can be called a parallelogram, a rectangle, a rhombus or a square. Which name says the most about it? Square (right).
15. Claims. "A square is not a rectangle, because its sides are all equal" (disagree). "Every rectangle is a parallelogram" (agree). "A square turned onto its corner becomes a different shape" (disagree).

## Finish
- Quadrilaterals are named by their properties.
- Parallelograms: both pairs of opposite sides parallel.
- A rectangle is a parallelogram with right angles; a rhombus is a parallelogram with equal sides.
- A square is both a rectangle and a rhombus.

## Numbers
Chosen by the run (cards/batch-4/README.md). Every shape is given by its corners, in order round the shape, in whole units, and then by how far the picture is turned. The marks on a picture (tick marks, arrowheads, right-angle squares) are worked out from the corners by `props`, and the block below works them out again.

1. A square of side 3, corners (0,0), (3,0), (3,3), (0,3), turned 45 degrees so that it stands on a corner. Answer: yes, it has four equal sides and four right angles (the second of three choices). Wrong: it is a diamond; a square has level sides.
2. A parallelogram, corners (0,0), (5,0), (7,3), (2,3). Answer: opposite sides parallel and opposite sides equal, and not the other two. Wrong: four right angles (it has none); four equal sides (5 units and about 3.6 units).
3. A, a kite: (2,0), (4,3), (2,4), (0,3), turned 115 degrees. B, a rectangle 3 by 2, turned 20 degrees. C, a trapezium: (0,0), (6,0), (4,3), (1,3), turned 15 degrees the other way, with no equal sides. D, a rhombus of side 5: (0,0), (5,0), (8,4), (3,4), turned 10 degrees the other way. Answer: trapezium C, kite A, rhombus D, rectangle B. Wrong: rhombus matched to A, the shape that looks most like a diamond.
5. A rectangle 5 by 3. Answer: its opposite sides are parallel (third choice). Wrong: all its sides are equal; none of its sides are parallel.
6. A square of side 4, turned 20 degrees. Part 1 answer: yes, always (second choice). Part 2 answer: every square is a rectangle (third choice); the Why? panel adds a rectangle 5 by 2. Wrong: every rectangle is a square; separate families.
7. A rhombus of side 5: (0,0), (5,0), (9,3), (4,3). Answer: square (first choice; the one card with the right choice first). After the answer a square of side 5 is drawn beside it. Wrong: rectangle; trapezium.
8. Answers: sometimes, always, never. The Why? panel shows a rectangle 6 by 2 and a square of side 2.
10. Pegboard, 7 dots across and 5 up. Start: (1,1), (5,0), (5,3), (2,4), which has no parallel sides. Any parallelogram that is not a rectangle is accepted. Show me: (1,1), (4,1), (5,3), (2,3). Wrong: a rectangle; one pair of parallel sides; none.
11. Pegboard. Start: the parallelogram (0,1), (4,0), (6,3), (2,4), whose equal sides are opposite each other. Any shape with two pairs of equal sides that meet, and not four equal sides, is accepted. Show me: (3,0), (5,3), (3,4), (1,3), with sides of about 3.6 and 2.2 units. Wrong: four equal sides; equal sides opposite each other.
12. Pegboard. Start: the rectangle (1,1), (5,1), (5,3), (1,3), 4 by 2. Part 1: any square is accepted, level or tilted. Show me: (1,1), (3,1), (3,3), (1,3), side 2. Wrong: still a rectangle that is not a square; a rhombus with no right angles. Part 2 answer: yes, it still has four right angles (second of two choices).
13. No picture until the card is answered; then a rectangle 7 by 3, turned 25 degrees. Answer: rectangle (third choice). Wrong: square; rhombus.
14. A square of side 6 with all its marks. Answer: square (fourth choice, in the order the prompt names them). Wrong: parallelogram, rectangle, rhombus (each true, each says less).
15. Answers: disagree, agree, disagree.

Right choices by position: second (1), third (5), second (6 part 1), third (6 part 2), first (7), second (12 part 2), third (13), fourth (14).

```python
from itertools import product

def props(p):
    v = [(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]) for i in range(4)]
    cross = lambda a, b: a[0] * b[1] - a[1] * b[0]
    dot = lambda a, b: a[0] * b[0] + a[1] * b[1]
    turn = [cross(v[i], v[(i + 1) % 4]) for i in range(4)]
    if 0 in turn:
        return None
    side = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    cut = lambda a, b, c, d: side(a, b, c) * side(a, b, d) < 0 and side(c, d, a) * side(c, d, b) < 0
    if cut(p[0], p[1], p[2], p[3]) or cut(p[1], p[2], p[3], p[0]):
        return None
    d2 = [dot(a, a) for a in v]
    par = [cross(v[0], v[2]) == 0, cross(v[1], v[3]) == 0]
    way = sum(cross(p[i], p[(i + 1) % 4]) for i in range(4)) > 0
    right = sum(dot(v[i - 1], v[i]) == 0 and (turn[i - 1] > 0) == way for i in range(4))   # 90 degrees inside the shape, not 270
    alleq = len(set(d2)) == 1
    kite = (d2[0] == d2[1] and d2[2] == d2[3]) or (d2[1] == d2[2] and d2[3] == d2[0])
    return dict(par=sum(par), right=right, alleq=alleq, opp=[d2[0] == d2[2], d2[1] == d2[3]], kite=kite, d2=d2,
                pgram=sum(par) == 2, rect=right == 4, rhombus=alleq, square=alleq and right == 4)

def box(w, h):
    return [(0, 0), (w, 0), (w, h), (0, h)]

# 1: a square, whichever way it is turned (turning is done after the properties are worked out)
q = props(box(3, 3)); assert q['square'] and q['right'] == 4 and q['alleq']
# 2: opposite sides parallel and equal; no right angles; sides not all equal
q = props([(0, 0), (5, 0), (7, 3), (2, 3)])
assert q['pgram'] and q['opp'] == [True, True] and q['right'] == 0 and not q['alleq'] and sorted(set(q['d2'])) == [13, 25]
# 3: each shape has the properties of its own name and of no other name on the card
A = props([(2, 0), (4, 3), (2, 4), (0, 3)]); B = props(box(3, 2)); C = props([(0, 0), (6, 0), (4, 3), (1, 3)]); D = props([(0, 0), (5, 0), (8, 4), (3, 4)])
assert A['kite'] and A['par'] == 0 and not A['alleq'] and A['right'] == 0 and sorted(A['d2']) == [5, 5, 13, 13]
assert B['rect'] and not B['alleq'] and not B['kite']
assert C['par'] == 1 and C['right'] == 0 and len(set(C['d2'])) == 4 and not C['kite']
assert D['rhombus'] and D['right'] == 0 and D['d2'] == [25] * 4 and D['pgram']
assert sum(x['par'] == 1 for x in (A, B, C, D)) == 1 and sum(x['alleq'] for x in (A, B, C, D)) == 1 and sum(x['rect'] for x in (A, B, C, D)) == 1
assert sum(x['kite'] and not x['alleq'] for x in (A, B, C, D)) == 1
# 5: a rectangle that is a parallelogram and is not a square (so "all its sides are equal" is false of it)
q = props(box(5, 3)); assert q['rect'] and q['pgram'] and not q['alleq']
# 6: a square has four right angles; the 5 by 2 rectangle is not a square
assert props(box(4, 4))['right'] == 4 and props(box(4, 4))['square']
q = props(box(5, 2)); assert q['rect'] and not q['square']
# 7: a rhombus that is not a square, and a square with the same side
q = props([(0, 0), (5, 0), (9, 3), (4, 3)]); assert q['rhombus'] and q['right'] == 0 and q['d2'] == [25] * 4
assert props(box(5, 5))['rhombus'] and props(box(5, 5))['square']
# 8: sometimes (6 by 2 is not a square, 2 by 2 is), always (a square has 2 pairs of parallel sides), never
assert props(box(6, 2))['rect'] and not props(box(6, 2))['square'] and props(box(2, 2))['rect'] and props(box(2, 2))['square'] and props(box(2, 2))['pgram']
# 10: the start is not an answer, Show me is, and no rectangle is accepted
ok10 = lambda q: q is not None and q['pgram'] and not q['rect']
s10 = props([(1, 1), (5, 0), (5, 3), (2, 4)]); assert s10['par'] == 0 and not ok10(s10)
assert ok10(props([(1, 1), (4, 1), (5, 3), (2, 3)]))
# 11: the start is a parallelogram (equal sides opposite), not a kite; Show me is a kite with sides of two lengths
ok11 = lambda q: q is not None and q['kite'] and not q['alleq']
s11 = props([(0, 1), (4, 0), (6, 3), (2, 4)]); assert s11['pgram'] and s11['opp'] == [True, True] and not s11['kite'] and not ok11(s11)
w11 = props([(3, 0), (5, 3), (3, 4), (1, 3)]); assert ok11(w11) and sorted(w11['d2']) == [5, 5, 13, 13]
assert round(13 ** 0.5, 1) == 3.6 and round(5 ** 0.5, 1) == 2.2
# 12: the start is a rectangle and not a square; Show me is a square and still a rectangle
s12 = props([(1, 1), (5, 1), (5, 3), (1, 3)]); assert s12['rect'] and not s12['square'] and sorted(s12['d2']) == [4, 4, 16, 16]
w12 = props([(1, 1), (3, 1), (3, 3), (1, 3)]); assert w12['square'] and w12['rect'] and w12['d2'] == [4] * 4
# every square that can be made on the board is a rectangle (part 2 has one answer whatever the student built),
# and each pegboard card has many answers
dots = [(x, y) for x in range(7) for y in range(5)]
n10 = n11 = n12 = 0
for p in product(dots, repeat=4):
    if len(set(p)) < 4: continue
    q = props(p)
    if q is None: continue
    n10 += ok10(q); n11 += ok11(q)
    if q['square']:
        n12 += 1; assert q['rect'] and q['pgram']
assert n10 > 100 and n11 > 100 and n12 > 100
# a corner that points inwards at 270 degrees is not a right angle
assert props([(0, 0), (0, 3), (1, 1), (3, 2)])['right'] == 0 and props([(0, 0), (1, 1), (0, 2), (2, 1)])['right'] == 0
# 13: four right angles and sides not all equal
q = props(box(7, 3)); assert q['rect'] and not q['alleq'] and not q['rhombus']
# 14: all four names are true of the square
q = props(box(6, 6)); assert q['pgram'] and q['rect'] and q['rhombus'] and q['square']
# no two cards use the same shape (the side vectors of the shape each card shows before it is answered)
shown = [box(3, 3), [(0, 0), (5, 0), (7, 3), (2, 3)], box(3, 2), box(5, 3), box(4, 4), [(0, 0), (5, 0), (9, 3), (4, 3)], [(1, 1), (5, 0), (5, 3), (2, 4)], [(0, 1), (4, 0), (6, 3), (2, 4)], box(4, 2), box(6, 6)]
keys = [tuple(sorted(props(p)['d2'])) + (props(p)['right'],) for p in shown]
assert len(set(keys)) == len(keys)
```
