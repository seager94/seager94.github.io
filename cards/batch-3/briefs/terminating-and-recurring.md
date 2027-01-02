# Brief: terminating-and-recurring

| | |
|---|---|
| Title | Terminating and recurring decimals |
| Year, strand | Year 8 Number |
| Curriculum | AC9M8N03, elaborations 1 and 2 (when a fraction has a terminating decimal, from the prime factorisation of its denominator, for example 7/24 does not terminate and 7/25 = 0.28 does; terminating, recurring and non-terminating decimals and their notation, such as 1/3 written with a dot over the 3). SA: "Rational and irrational numbers can be expressed and represented in different forms depending on context and purpose". |
| Unit | Real numbers, lesson 1 of 3 (before the irrational-number lessons, whose definition depends on it) |
| Copy from | `fractions-decimals-percentages` (`makeDecimal`, `missFr`, `makeFrac`) |
| Also read | prime tiles in `prime-factors`; `makePick` in `index-laws` |
| New components | `makeDivide`: a division worked one digit at a time. Each step shows the remainder, "bring down a zero", the next digit and the new remainder; remainders already seen are ringed in blue so the repeat is visible. Options: numerator, denominator, how many steps are shown, and whether the student steps it with a button. A still version for Why? panels. Recurring decimals are written with a dot over the first and last repeating digit; draw the dot with CSS on a span (not a combining character), with an aria-label such as "0.3 recurring". |
| Target misconception | A calculator display is the whole decimal: 2 ÷ 3 = 0.666666667 "ends in 7", and 1/3 = 0.33. No source claimed. |
| Terms | `terminating decimal`, `recurring decimal`, `prime factors`, `denominator`, `simplest form` |
| Model | The remainder cycle: there are only so many possible remainders, so a division either reaches 0 or repeats. Then prime factors of the denominator. |
| Not in this lesson | Converting a recurring decimal to a fraction. The claim that 0.9 recurring equals 1. The word "irrational" (next lesson). |

Scored cards: 15. Bridges: 2. Two-part: cards 1, 7, 10.

## Cards

Section "Stops or repeats?"
1. `[2P]` Hook: split $1 three ways and a cent is always left over. Why? Part 1: write 1/4 as a decimal. Answer 0.25. Part 2: now 1 ÷ 3, one digit at a time: 10 ÷ 3 = 3 remainder 1, then 10 ÷ 3 again. What is the next digit? Answer 3. The win line: the remainder is 1 every time, so the 3s never stop.
2. 1 ÷ 6, stepped: digits 1, 6, 6, 6 with the remainder 4 repeating. Which digit repeats forever (`makeAnswer`)? Answer 6. Plan for 1 and 16.
3. Sort each fraction (`makePick`: terminating, recurring), with its decimal shown to 6 places: 1/2 (terminating); 3/8 (terminating); 7/20 (terminating); 1/3 (recurring); 2/9 (recurring); 5/6 (recurring).
4. `[B]` A **terminating** decimal stops. A **recurring** decimal repeats a block of digits forever. A dot marks what repeats: 0.3 with a dot over the 3.

Section "Writing recurring decimals"
5. 2/3 = 0.6666… Choices: 0.6 with a dot over the 6 (right); 0.6; 0.67; 0.66.
6. 5/11 = 0.454545… The repeating block is the two digits ☐ ☐. Answer 4 and 5. Plan for 5 and 4.
7. `[2P]` 1 ÷ 7, stepped: remainders 3, 2, 6, 4, 5, 1, then 3 again. Part 1: how many digits are in the repeating block? Answer 6. Part 2: why can the block for sevenths never be longer than 6 digits? Choices: there are only 6 possible remainders that are not 0 (right); 7 − 1 is always the answer for any denominator; calculators show 6 digits.
8. A calculator shows 2 ÷ 3 = 0.666666667. Does 2/3 terminate? Choices: no, the calculator rounded the last digit (right); yes, it ends in 7; yes, it has 9 decimal places. This card surfaces the target misconception.

Section "Predict from the denominator"
9. 10 = 2 × 5 and 100 = 2² × 5². Choose every denominator that divides exactly into 10, 100 or 1000 (multi): 4 (yes); 8 (yes); 20 (yes); 25 (yes); 3 (no); 6 (no).
10. `[2P]` 7/25. Part 1: 25 = 5^☐. Answer 2. Part 2: 7/25 = ☐/100, so 7/25 = 0.28. Answer 28. Plan for 175.
11. 7/24, with 24 = 2³ × 3 as prime tiles. Choices: it does not terminate, because of the factor 3 (right); it terminates, because 24 is even; it terminates, because 7 is prime.
12. 3/12. Choices: it terminates, because 3/12 = 1/4 (right); it recurs, because 12 has a factor of 3; it recurs, because 3 is odd. The win line: simplify first.
13. Sort each fraction, given with its denominator's prime factors (`makePick`: terminating, recurring): 9/40, 2³ × 5 (terminating); 11/125, 5³ (terminating); 5/18, 2 × 3² (recurring); 4/15, 3 × 5 (recurring).
14. `[B]` In simplest form, a fraction **terminates** only when its denominator has no prime factors other than 2 and 5.

Section "Use it"
15. Write 3/8 as a decimal. Answer 0.375. Plan for 0.38 and 3.8. The why: 8 = 2³, so thousandths.
16. Which is greater: 0.3 recurring or 0.33? Choices: 0.3 recurring (right); 0.33; they are equal. Plan for "equal": 0.333… has a 3 in the thousandths place and 0.33 has a 0.
17. Claims. "Is 1/3 equal to 0.33?" Ava: "Yes. That is what a calculator shows to 2 decimal places." (disagree) Ben: "No. 0.33 is 33/100, and 3 × 0.33 is only 0.99." (agree) Cam: "No. The 3s go on forever, so write 0.3 with a dot." (agree)

## Finish
- A division either reaches a remainder of 0 or repeats a remainder.
- A dot marks the repeating digits.
- Simplify, then look at the denominator: only 2s and 5s means it terminates.
- A calculator rounds; it does not show a recurring decimal in full.

## Numbers
```python
from fractions import Fraction as F
def expand(n, d, steps):
    digits, rems, r = [], [], n % d
    for _ in range(steps):
        r *= 10; digits.append(r // d); r %= d; rems.append(r)
    return digits, rems
def pf(n):
    out, p = [], 2
    while n > 1:
        while n % p == 0:
            out.append(p); n //= p
        p += 1
    return out
term = lambda n, d: set(pf(F(n, d).denominator)) <= {2, 5}
assert F(1, 4) == F('0.25')
assert expand(1, 3, 3) == ([3, 3, 3], [1, 1, 1])
assert expand(1, 6, 4) == ([1, 6, 6, 6], [4, 4, 4, 4])
assert [term(*f) for f in ((1, 2), (3, 8), (7, 20), (1, 3), (2, 9), (5, 6))] == [True, True, True, False, False, False]
assert expand(2, 3, 4)[0] == [6, 6, 6, 6]
assert expand(5, 11, 6)[0] == [4, 5, 4, 5, 4, 5]
assert expand(1, 7, 7) == ([1, 4, 2, 8, 5, 7, 1], [3, 2, 6, 4, 5, 1, 3])
assert round(2 / 3, 9) == 0.666666667
assert [1000 % d == 0 for d in (4, 8, 20, 25, 3, 6)] == [True, True, True, True, False, False]
assert pf(25) == [5, 5] and F(7, 25) == F(28, 100)
assert pf(24) == [2, 2, 2, 3] and not term(7, 24)
assert F(3, 12) == F(1, 4) and term(3, 12)
assert pf(40) == [2, 2, 2, 5] and pf(125) == [5, 5, 5] and pf(18) == [2, 3, 3] and pf(15) == [3, 5]
assert [term(9, 40), term(11, 125), term(5, 18), term(4, 15)] == [True, True, False, False]
assert F(3, 8) == F('0.375')
assert F(1, 3) > F('0.33') and 3 * F('0.33') == F('0.99')
```
