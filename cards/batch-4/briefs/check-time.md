# Brief: check-time (Level Check)

| | |
|---|---|
| Title | Level Check: Time |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M04 |
| Unit | Time. Lessons: `time-and-duration`, `time-zones`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `makeTime`, `makeTimeLine` and helpers from the two lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Eight new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 4 and 6 surface the target misconceptions. The run chooses the times; they must differ from the times in the two lessons. Every time-zone question prints the UTC offsets it uses, taken from the fixed facts in the `time-zones` brief.

## Questions
1. `from: time-and-duration`. A start and a finish across an hour. Type the duration in hours and minutes. Plan for the decimal subtraction.
2. `from: time-zones`. A time in Adelaide (UTC+9:30). Type the time in Perth (UTC+8).
3. `from: time-and-duration`. A 12-hour time in the evening. Type it in 24-hour time.
4. `from: time-zones`. Choices: a time on Tuesday morning in Sydney (UTC+10). What is the time and day in London (UTC+0)?
5. `from: time-and-duration`. A start time and a duration that crosses midnight. Type the finish time.
6. `from: time-zones`. A flight's local departure and arrival times and the two offsets. Type the duration. Plan for the difference in clock times.
7. `from: time-and-duration`. Choices: 2.75 hours is 2 hours 45 minutes (right); 2 hours 75 minutes; 275 minutes.
8. `from: time-zones`. Two offsets, one negative. How many hours apart are the two places?

## Numbers
Chosen by the run (2 Jan 2027). Offsets are the fixed facts of the `time-zones` lesson; none of these times is used in the two lessons.

1. Bushwalk from 13:40 to 17:05. Answer 3 h 25 min. Wrong: 3 h 65 min (17.05 − 13.40 as decimals), 4 h 35 min (hours and minutes taken away separately), 4 h 25 min (13 to 17 as 4 hours), 3 h 5 min (no first jump), 3 h 20 min (stops at 17:00).
2. 16:20 in Adelaide (UTC+9:30); Perth (UTC+8). Answer 14:50. Wrong: 17:50 (forward), 15:20 (1 hour only), 15:50 (30 minutes only), 14:20 (2 hours), 15:10 (minutes not regrouped), 08:20 (back 8 hours), 06:50 (back 9 h 30 min).
3. 9:35 pm. Answer 21:35. Wrong: 09:35 (no change), 19:35 (9 + 10), 20:35 and 22:35 (miscounted).
4. 7:00 am on Tuesday in Sydney (UTC+10); London (UTC+0), standard time for both, as in the `time-zones` lesson. Choices in the order shown: 5:00 pm on Monday; 9:00 pm on Monday (right); 5:00 pm on Tuesday (forward 10 hours); 9:00 pm on Tuesday (the day not changed).
5. Night bus leaves at 21:40, trip 3 h 45 min. Answer 01:25. Wrong: 24:85 and 25:25 (not regrouped), 00:25 (the hour in 85 minutes lost), 02:25, 00:40 (hours only), 22:25 (minutes only), 13:25, 17:55 (taken away).
6. Flight leaves Perth (UTC+8) at 10:50, lands in Sydney (UTC+10) at 17:05 local time. Answer 4 h 15 min. Wrong: 6 h 15 min (difference in clock times), 8 h 15 min (zone gap the wrong way), 4 h 55 min, 6 h 55 min and 8 h 55 min (decimals), 5 h 45 min and 7 h 45 min (hours and minutes taken away separately), 2 h (the zone gap).
7. 2.75 hours. Choices in the order shown: 2 hours 45 minutes (right); 2 hours 75 minutes; 275 minutes. (The brief's numbers.)
8. Tokyo (UTC+9) and Toronto (UTC−5), standard time. Answer 14 hours. Wrong: 4 (9 − 5), 9, 5, 45 (9 × 5).

```python
def t(h, m): return h * 60 + m
def hm(x): return divmod(x, 60)
PERTH, ADEL, TOKYO, SYD, LON, TOR = 480, 570, 540, 600, 0, -300

# 1
assert hm(t(17, 5) - t(13, 40)) == (3, 25)
assert round(17.05 - 13.40, 2) == 3.65 and (17 - 13, 40 - 5) == (4, 35)
assert (3, 25) not in [(3, 65), (4, 35), (4, 25), (3, 5), (3, 20)]
assert 3 not in (13, 40, 17, 5) and 25 not in (13, 40, 17, 5)
# 2
gap = ADEL - PERTH
assert gap == 90 and hm(t(16, 20) - gap) == (14, 50)
wrong2 = [t(16, 20) + 90, t(16, 20) - 60, t(16, 20) - 30, t(16, 20) - 120, t(15, 10), t(16, 20) - 480, t(16, 20) - 570]
assert [hm(w) for w in wrong2] == [(17, 50), (15, 20), (15, 50), (14, 20), (15, 10), (8, 20), (6, 50)] and t(14, 50) not in wrong2
# 3
assert 9 + 12 == 21 and 21 not in (9, 9 + 10, 20, 22)
# 4: minutes from the start of Saturday (Saturday 0, Sunday 1, Monday 2, Tuesday 3)
syd = 3 * 1440 + t(7, 0)
lon = syd - (SYD - LON)
assert divmod(lon, 1440) == (2, t(21, 0))            # 9:00 pm on Monday
assert hm((syd + 600) % 1440) == (17, 0)             # forward 10 hours: 5:00 pm on Tuesday
assert (syd + 600) // 1440 == 3
# 5
end = t(21, 40) + t(3, 45)
assert end == t(25, 25) and hm(end % 1440) == (1, 25)
assert 40 + 45 == 85 and 21 + 3 == 24
assert (t(22, 0) - t(21, 40), t(24, 0) - t(22, 0), end - t(24, 0)) == (20, 120, 85)
wrong5 = [t(0, 25), t(2, 25), t(0, 40), t(22, 25), t(13, 25), t(17, 55)]
assert t(1, 25) not in wrong5 and hm((t(21, 40) - t(3, 45))) == (17, 55) and hm((t(21, 40) + 180) % 1440) == (0, 40)
# 6
land_perth = t(17, 5) - (SYD - PERTH)
assert hm(land_perth) == (15, 5) and hm(land_perth - t(10, 50)) == (4, 15)
assert hm(t(17, 5) - t(10, 50)) == (6, 15) and hm(t(17, 5) + 120 - t(10, 50)) == (8, 15)
assert round(15.05 - 10.50, 2) == 4.55 and round(17.05 - 10.50, 2) == 6.55 and round(19.05 - 10.50, 2) == 8.55
assert (4, 15) not in [(6, 15), (8, 15), (4, 55), (6, 55), (8, 55), (5, 45), (7, 45), (2, 0)]
assert 4 not in (8, 10, 50, 17, 5) and 15 not in (8, 10, 50, 17, 5)
# 7
assert 2.75 * 60 == 165 and hm(165) == (2, 45) and 0.75 * 60 == 45
assert 165 != 2 * 60 + 75 and 165 != 275
# 8
assert (TOKYO - TOR) / 60 == 14 and 14 not in (9 - 5, 9, 5, 9 * 5)
```
