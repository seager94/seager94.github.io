# Brief: prime-factors

| | |
|---|---|
| Title | Prime factors |
| Year, strand | Year 7 Number |
| Curriculum | AC9M7N02, elaborations 1 and 2 (natural numbers as products of powers of prime factors, by repeated division or factor trees, for example 48 = 6 × 8 = 2 × 3 × 2 × 2 × 2 = 3 × 2⁴; the powers of 2, 3 and 5). SA: "Numbers with repeated factors can be expressed using exponential notation". |
| Unit | Squares, primes and powers, lesson 3 of 5 |
| Copy from | `square-numbers` |
| Also read | the repeated-factor tiles (`ftile`, `tiles`) and `treeSvg` in `index-laws`; `makeBlanks` with an index box in `index-laws` |
| New components | `makeTree`: a factor tree. The student taps a number that is not prime and picks one of its factor pairs from a short list; prime leaves turn yellow and cannot be split. Options: the starting number, a forced first split, and a finished state. A still version for Why? panels. Prime tiles: the row of prime factors as tiles in order, grouped by prime. `hcf-and-lcm` copies both. |
| Target misconception | That the prime factors depend on how the tree is started (Zazkis and Campbell 1996). Also stopping at a factor that is not prime (36 = 4 × 9), counting 1 as a prime, and reading an index as a multiplier (2⁵ = 10). |
| Terms | `prime number`, `prime factors`, `factor`, `factor tree`, `index`, `index notation` |
| Model | Factor tree, then prime tiles, then index notation. |
| Not in this lesson | HCF and LCM (next lesson). Index laws (Year 8). Divisibility tests beyond 2, 3 and 5. |

Scored cards: 14. Bridges: 2. Two-part: cards 1, 6, 14.

## Cards

Section "Break it down"
1. `[2P]` Hook: online banking stays secure because huge numbers are hard to split into primes. Start small: 12. Part 1: 12 = 3 × ☐. Answer 4. Part 2: 4 is not prime; split it: 12 = 3 × ☐ × ☐. Answer 2 and 2.
2. Build the factor tree for 30 until every branch ends in a prime (student taps). Answer 2, 3, 5 in any order.
3. Choose every prime number (multi): 2 (yes); 17 (yes); 23 (yes); 1 (no); 9 (no); 21 (no). Plan for 1: a prime has exactly two factors, and 1 has only one. Plan for leaving out 2.
4. `[B]` **Prime factors**: keep splitting until every branch ends in a prime number.

Section "Index notation"
5. 8 = 2 × 2 × 2 = 2^☐. Answer 3. Plan for 4 and 6.
6. `[2P]` 48. Part 1: build the tree, starting 6 × 8. Answer leaves 2, 3, 2, 2, 2. Part 2: 48 = 2^☐ × 3. Answer 4. Plan for 5 and 8.
7. 72 = 2^☐ × 3^☐. Answer 3 and 2. Plan for 2 and 3 (swapped).
8. Zoe starts 60 = 6 × 10 and Leo starts 60 = 4 × 15. Both trees are shown finished. Do they end with the same prime factors? Choices: yes, always: 2 × 2 × 3 × 5 (right); no, a different start gives different primes; only if both start with the smallest factor. This card surfaces the target misconception.
9. 100 = 2^☐ × 5^☐. Answer 2 and 2. Plan for 10 and 10, and 1 and 2.
10. `[B]` **Index notation**: 2 × 2 × 2 × 2 = 2⁴. The index (also called the exponent) counts the repeated factors. Every number has exactly one set of prime factors.

Section "Powers of 2, 3 and 5"
11. 2⁵ = ☐ and 2⁷ = ☐, with the doubling list 1, 2, 4, 8, 16 shown. Answer 32 and 128. Plan for 10 and 14.
12. 3⁴ = ☐, and 243 = 3^☐. Answer 81 and 5. Plan for 12.
13. 5³ = ☐, and 625 = 5^☐. Answer 125 and 4. Plan for 15.
14. `[2P]` Part 1: 2⁵ = ? Answer 32. Part 2: 5² = ? Answer 25. The win line: swapping the base and the index changes the number, and neither is 10.
15. Which number is 2² × 3 × 7 (`makeAnswer`)? Answer 84. Plan for 42 and 49.
16. Claims. "Write 36 as a product of prime factors." Ava: "4 × 9." (disagree) Ben: "2² × 3²." (agree) Cam: "6 × 6, then split each 6: 2 × 3 × 2 × 3." (agree)

## Finish
- Split until every factor is prime.
- Any tree for a number ends with the same primes.
- An index counts repeated factors: 2⁴ = 2 × 2 × 2 × 2.
- 1 is not a prime number.

## Numbers
```python
def pf(n):
    out, d = [], 2
    while n > 1:
        while n % d == 0:
            out.append(d); n //= d
        d += 1
    return out
assert pf(12) == [2, 2, 3]
assert pf(30) == [2, 3, 5]
isprime = lambda n: n > 1 and pf(n) == [n]
assert [isprime(n) for n in (2, 17, 23, 1, 9, 21)] == [True, True, True, False, False, False]
assert pf(8) == [2, 2, 2]
assert pf(48) == [2, 2, 2, 2, 3] and 6 * 8 == 48
assert pf(72) == [2, 2, 2, 3, 3]
assert pf(60) == [2, 2, 3, 5] and 6 * 10 == 60 == 4 * 15
assert pf(100) == [2, 2, 5, 5]
assert 2 ** 5 == 32 and 2 ** 7 == 128
assert 3 ** 4 == 81 and 3 ** 5 == 243
assert 5 ** 3 == 125 and 5 ** 4 == 625
assert 5 ** 2 == 25
assert 2 ** 2 * 3 * 7 == 84
assert pf(36) == [2, 2, 3, 3]
```
