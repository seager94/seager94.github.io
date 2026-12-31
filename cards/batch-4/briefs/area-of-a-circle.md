# Brief: area-of-a-circle

| | |
|---|---|
| Title | Area of a circle |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M03, elaborations 1 (the area of a circle is between 2 and 4 radius squares; 3 × radius² as a rough estimate), 2 (a circle cut into smaller and smaller sectors and rearranged to look like a rectangle; a square grid) and 3 (practical problems; use one of radius, diameter, circumference or area to find the others, such as the edging for a round table given the area of its top). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Perimeter, area and circles, lesson 4 of 4 |
| Copy from | `circumference` (`arcPic`); `parts-of-a-circle` (`circlePic`); `area-of-composite-shapes` (`compPic`); `square-numbers` for squaring. |
| New components | `radiusSquares(o)`: a circle inside the square that just holds it, cut into four "radius squares" (each r by r), with a second square inside the circle joining the ends of two diameters (2 radius squares). `makeSectors(host, o, ctx)`: a circle cut into 4, 8, 16 or 32 sectors (a slider), which rearrange head to tail into a shape that gets closer to a rectangle; its height and width can be labelled. |
| Target misconception | Squaring the diameter, using the circumference formula for the area, and doubling the radius where it should be squared. No source claimed. |
| Terms | `area`, `radius`, `diameter`, `π`, `semicircle` |
| Not in this lesson | Sectors by angle (Year 10). Surface area and cylinders (Year 9). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8, 13.

Each card says how to give the answer (README convention 5).

## Cards

Section "About three radius squares"
1. Hook: `radiusSquares`. Choices: the circle's area is more than 4 radius squares; between 2 and 4 radius squares (right); less than 2 radius squares.
2. A circle with a stated radius. Estimate its area with 3 radius squares. Typed.
3. `[2P]` `makeSectors`: slide to more sectors. Part 1, choices: the height of the rearranged shape is the radius (right); the diameter; the circumference. Part 2, choices: its width is half the circumference, which is π × r (right); the whole circumference, 2 × π × r; the diameter, 2 × r.
4. `[B]` Area of a circle = π × r × r = πr². That is a little more than 3 radius squares.

Section "Using πr²"
5. A circle with its radius labelled. Type the area to one decimal place.
6. A circle with its diameter labelled. Type the area. Plan for π × diameter squared. This card surfaces the target misconception.
7. Choices: for a circle with a stated radius, two multiples of π are shown, one its circumference and one its area. Which is the area? The one with the radius squared (right).
8. `[2P]` A stated radius. Part 1, choices: the exact area as a multiple of π. Part 2: type it to one decimal place.
9. `[B]` The circumference is a length: 2πr, in centimetres. The area is πr², in square centimetres. Halve a diameter before you square.

Section "Parts, and working backwards"
10. A semicircle with its diameter labelled. Type the area.
11. A quarter circle with its radius labelled. Type the area.
12. A rectangle with a semicircle on one end. Type the total area.
13. `[2P]` The area of a round table top is given. Part 1: type the radius (divide by π, then take the square root). Part 2: type the length of edging needed to go around it.
14. Choices: one large pizza with a stated diameter, or two small ones with a smaller stated diameter. Which gives more pizza? The answer depends on the areas; the choices give each total as a multiple of π.
15. Claims. "With a diameter of 10 cm, the area is π × 10² cm²" (disagree). "The area of a circle is a bit more than 3 times its radius squared" (agree). "πr² and 2πr give the same number for every circle" (disagree).

## Finish
- Area = π × r².
- Use the radius: halve the diameter first.
- Area is in square units; circumference is a length.
- To go back from an area: divide by π, then take the square root.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Say which answers accept both the 3.14 value and the calculator value of π. On card 7 avoid a radius of 2, where the two formulas give the same number.

Written by the run on 31 Dec 2026. Typed decimal answers use π ≈ 3.14 and one decimal place. Only card 8 part 2 has a π-key answer that differs at that rounding (380.1 against 379.9); both are marked right. On every other card the 3.14 value and the π-key value round to the same answer. No card uses a radius where two of the formulas collide: 2 (πr² = 2πr), 4 for a semicircle (half the area = the circumference), 4 or 8 for a quarter circle (a quarter of the area = half or all of the circumference), or 8 for a semicircle (half the area = 2 × π × the diameter; the independent check found this on the first choice, a 16 m diameter, and the run changed card 10 to 18 m and card 8 from a radius of 9 cm to 11 cm so that the two cards do not share a circle).

1. Choices, no numbers: Fewer than 2; Between 2 and 4 (right); More than 4.
2. Radius 10 cm. Answer 300 cm² (3 × 10²). Wrong: 60 (10 × 2), 30 (3 × 10), 900 ((3 × 10)²), 400 (4 squares), 200 (2 squares), 100 (one square), 1200 (diameter squared), 314 (π).
3. Choices, no numbers. Part 1: the radius (right), the diameter, the circumference. Part 2: 2 × r; π × r (right); 2 × π × r.
5. Radius 5 cm. Answer 78.5 cm². Wrong: 31.4 (2πr), 15.7 (πr), 314 (diameter squared), 246.5 ((πr)²), 157 (2πr²), 75 (π as 3), 25 (r²), 28.1 (r² + π).
6. Diameter 14 cm. Answer 153.9 cm² (radius 7). Wrong: 615.4 (π × 14², the target misconception), 44.0 (π × 14), 22.0 (π × 7), 307.7 (2π × 7²), 87.9 (2π × 14), 196 (14²), 49 (7²), 147 (π as 3).
7. Radius 4 cm. Choices 8π (2πr, and 4 doubled), 16π (right), 64π (π × 8²).
8. Radius 11 cm. Part 1 choices 11π, 22π, 121π cm² (right). Part 2: 379.9 cm² (380.1 with the π key; both accepted). Wrong: 69.1 (22π), 34.5 (11π), 363 (π as 3), 121, 124.1 (121 + π).
10. Semicircle, diameter 18 m. Answer 127.2 m² (radius 9). Wrong: 254.3 (whole circle), 508.7 (π × 18² ÷ 2), 1017.4 (π × 18²), 28.3 (half the circumference), 56.5 (π × 18), 113.0 (2 × π × 18), 40.5 and 81 (no π), 121.5 (π as 3).
11. Quarter circle, radius 6 m. Answer 28.3 m². Wrong: 113.0 (whole circle), 56.5 (half), 9.4 (a quarter of the circumference), 37.7 (2πr), 4.7 (πr ÷ 4), 9 and 36 (no π), 27 (π as 3).
12. Rectangle 10 m by 6 m with a semicircle on a 6 m end. Answer 74.1 m² (60 + 14.13). Wrong: 60 (rectangle only), 14.1 (semicircle only), 88.3 (whole circle), 116.5 (6 m as the radius), 173.0 (both), 69.4 (half a circumference added), 78.8 (a circumference added), 73.5 (π as 3).
13. Area 2826 cm². Part 1: radius 30 cm, to the nearest centimetre (2826 ÷ 3.14 = 900; the π key gives 29.99). Wrong: 900 (no square root), 450 (halved), 53.2 (root of the area), 8873.6 (× π), 60 (diameter), 15. Part 2: edging 188 cm to the nearest centimetre (188.4 with 3.14, 188.5 with the π key). Wrong: 94 (π × r), 2826, 377 (doubled twice), 60, 180 (π as 3).
14. One pizza 30 cm across, two pizzas 20 cm across. Choices: two small, 40π against 30π (π × diameters); large, 900π against 800π cm² (diameters squared); large, 225π against 200π cm² (right). Adding the diameters gives the opposite answer (40 > 30).
15. Claims as the brief has them: disagree, agree, disagree. Check value: radius 5 cm gives 25π and 10π.

```python
import math
P = 3.14
r1 = lambda x: round(x + 1e-9, 1)
both = lambda f: r1(f(P)) == r1(f(math.pi))          # 3.14 and the π key agree at one decimal place
# 2
assert 3 * 10**2 == 300 and all(w != 300 for w in (3*10*2, 3*10, (3*10)**2, 4*100, 2*100, 100, 3*20**2, 314)) and 300 not in (10, 3)
# 5
assert r1(P * 5**2) == 78.5 and both(lambda p: p * 25)
assert all(r1(w) != 78.5 for w in (2*P*5, P*5, P*10**2, (P*5)**2, 2*P*25, 3*25, 25, 25 + P))
# 6
assert 14 / 2 == 7 and r1(P * 7**2) == 153.9 and both(lambda p: p * 49)
assert r1(P * 14**2) == 615.4 and all(r1(w) != 153.9 for w in (P*14**2, P*14, P*7, 2*P*49, 2*P*14, 14**2, 49, 3*49))
# 7
assert 4**2 == 16 and 2 * 4 == 8 and 8**2 == 64 and len({8, 16, 64}) == 3 and 4 != 2
# 8
assert 11**2 == 121 and 2 * 11 == 22 and len({11, 22, 121}) == 3
assert r1(121 * P) == 379.9 and r1(121 * math.pi) == 380.1
assert all(r1(w) not in (379.9, 380.1) for w in (22*P, 11*P, 121*3, 121, 121 + P, 22*math.pi, 11*math.pi, P*22**2))
# 10
assert 18 / 2 == 9 and r1(P * 9**2 / 2) == 127.2 and both(lambda p: p * 40.5)
assert all(r1(w) != 127.2 for p in (P, math.pi) for w in (p*81, p*18**2/2, p*18**2, p*18/2, p*18, 2*p*18, 2*p*9, p*9, p*9/2, p*81/4, 40.5, 81, 121.5, 2*p*81))
# 11
assert r1(P * 6**2 / 4) == 28.3 and both(lambda p: p * 9)
assert all(r1(w) != 28.3 for w in (P*36, P*36/2, 2*P*6/4, 2*P*6, P*6/4, 9, 36, 27, P*6, P*12**2/4))
# 12
assert 10 * 6 == 60 and 6 / 2 == 3 and round(P * 3**2 / 2, 2) == 14.13 and r1(60 + P * 4.5) == 74.1 and both(lambda p: 60 + p * 4.5)
assert all(r1(w) != 74.1 for w in (60, P*4.5, 60 + P*9, 60 + P*36/2, 60 + P*36, 60 + P*6/2, 60 + P*6, 60 + 3*4.5))
# 13
assert round(2826 / P, 6) == 900 and math.sqrt(900) == 30 and round(math.sqrt(2826 / math.pi)) == 30
assert all(round(w) != 30 for w in (2826/P, 2826/P/2, 2826/(2*P), math.sqrt(2826), 2826*P, 60, 15)) and 30 != 2826
assert round(2 * P * 30) == 188 and round(2 * math.pi * 30) == 188
assert all(round(w) != 188 for w in (P*30, 2826, 2*P*60, 60, 3*60))
# 14
assert (30 / 2)**2 == 225 and 2 * (20 / 2)**2 == 200 and 225 > 200 and 20 + 20 > 30 and 30**2 == 900 and 2 * 20**2 == 800
# 15
assert (10 / 2)**2 == 25 and 10**2 == 4 * 25 and 3 < math.pi < 3.2 and 5**2 != 2 * 5 and 2**2 == 2 * 2
# no answer repeats on consecutive cards
ans = [300, 78.5, 153.9, 16, 379.9, 127.2, 28.3, 74.1, 30, 188]
assert all(a != b for a, b in zip(ans, ans[1:]))
```
