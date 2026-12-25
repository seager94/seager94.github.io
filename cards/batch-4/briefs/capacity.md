# Brief: capacity

| | |
|---|---|
| Title | Volume and capacity |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M02 (volume and capacity of right prisms), elaborations 1 (the number of cubic centimetres in a cubic metre; one millilitre is equivalent to 1 cm³) and 4 (problems with dimensions, rates, volume and capacity, such as how long a tap takes to fill a pool). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Volume and capacity, lesson 2 of 2 |
| Copy from | `volume-of-rectangular-prisms` (`makeCubes`, `boxPic`); `volume-of-right-prisms`; `makeDecimal` in `fractions-decimals-percentages`; `makeMatch` in `factorised-form`. |
| New components | `makeTank(host, o, ctx)`: a rectangular tank drawn from its length, width and height, with a water level the student sets with a slider; the volume of water is shown in cubic centimetres and in litres, or hidden. `metreCube(o)`: a cube with 1 m edges drawn as 100 layers of 100 by 100 centimetre cubes (one layer drawn in full, the rest as lines), with a 10 cm cube beside it for scale. |
| Target misconception | Converting cubic units as if they were lengths (1 m³ taken as 100 cm³), and dividing cubic centimetres by 100 to get litres. No source claimed. |
| Terms | `capacity`, `volume` |
| Not in this lesson | Cylinders. Megalitres. Density and mass. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8, 11.

Fixed facts (do not change): 1 cm³ holds 1 mL. 1000 cm³ holds 1 L. 1 m³ = 1,000,000 cm³ and holds 1000 L, which is 1 kL.

## Cards

Section "Cubic centimetres and litres"
1. Hook: a cube with 10 cm edges. How many cubic centimetres? Typed. The win line: that cube holds exactly 1 litre.
2. A small box with a stated volume in cubic centimetres. How many millilitres does it hold?
3. `[2P]` A tank with its three lengths in centimetres. Part 1: the volume in cubic centimetres. Part 2: the capacity in litres.
4. `[B]` 1 cm³ holds 1 mL. 1000 cm³ holds 1 L. **Capacity** is how much a container holds.

Section "The cubic metre"
5. A volume in cubic centimetres. Type it in litres. Plan for dividing by 100.
6. Choices: `metreCube`. How many cubic centimetres are in 1 m³? 100; 10,000; 1,000,000 (right). This card surfaces the target misconception.
7. How many litres does 1 m³ hold? Typed.
8. `[2P]` A water tank with its three lengths in metres. Part 1: the volume in cubic metres. Part 2: the capacity in litres.
9. `[B]` 1 m³ = 1,000,000 cm³. It holds 1000 L, which is 1 kilolitre (kL).

Section "Filling and emptying"
10. `makeTank`: a tank with stated lengths, filled to a stated depth below the top. Type the litres of water in it. Plan for the full tank.
11. `[2P]` A pool with stated lengths and a tap that runs at a stated number of litres per minute. Part 1: the pool's capacity in litres. Part 2: how many hours to fill it.
12. A fish tank with a stated length and width. A stated number of litres is poured in. By how many centimetres does the water level rise?
13. Match four containers to a sensible unit for their capacity: a medicine cup (mL), a drink bottle (mL or L, as the choices allow), a car's fuel tank (L), a rainwater tank (kL).
14. Choices: two containers with the same capacity and different shapes, and a shelf of stated height. Which fits on the shelf?
15. Claims. "1 m³ is 100 cm³, because 1 m is 100 cm" (disagree). "A container with a volume of 2000 cm³ holds 2 L" (agree). "A tank 1 m by 1 m by 1 m holds 100 L" (disagree).

## Finish
- 1 cm³ holds 1 mL; 1000 cm³ holds 1 L.
- 1 m³ holds 1000 L (1 kL).
- Find the volume first, then change to units of capacity.
- Time to fill = capacity ÷ rate of flow.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
