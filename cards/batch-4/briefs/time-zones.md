# Brief: time-zones

| | |
|---|---|
| Title | Time zones |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M04 ("using 12- and 24-hour time across multiple time zones"), elaborations 1 (convert from one zone to another, such as Perth compared with Suva or Toronto), 2 (planning meeting times across states and countries; the effect of daylight saving; the language of UTC+8, AEST and so on) and 3 (planning an international itinerary across time zones in Asia). SA: "Duration can be quantified using units of time, including 12- and 24-hour time, and compared across different time zones". |
| Unit | Time, lesson 2 of 2 |
| Copy from | `time-and-duration` (`makeTimeLine`, `makeTime`); `comparing-integers` and `adding-integers` for a number line that runs below and above zero. |
| New components | `makeZones(host, o, ctx)`: a strip of named places set out along a line of UTC offsets from −8 to +12, each with a clock showing its time and day. The student sets the time at one place with `makeTime` and the others follow; any clock can be hidden and asked for. |
| Target misconception | Moving the clock the wrong way (adding for a place that is behind), missing the change of day, and treating a half-hour zone as a whole hour. Also base-10 slips with time (Kamii and Russell 2012). |
| Terms | `time zone`, `UTC`, `24-hour time`, `duration` |
| Not in this lesson | The International Date Line as a topic. Longitude and why zones exist. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

Fixed facts (do not change; every card prints the offsets it uses). Standard time: Perth UTC+8; Adelaide and Darwin UTC+9:30; Brisbane, Sydney, Melbourne, Hobart and Canberra UTC+10; Singapore UTC+8; Tokyo UTC+9; Auckland UTC+12; Suva UTC+12; London UTC+0; Toronto UTC−5. Daylight saving in South Australia, New South Wales, Victoria, Tasmania and the ACT adds one hour from the first Sunday in October to the first Sunday in April; Queensland, Western Australia and the Northern Territory do not use it. Checked on 25 Dec 2026 against timeanddate.com: Toronto (UTC−5 in standard time, with daylight saving in the northern summer) and Suva (UTC+12 all year). The other offsets are long-standing standard times and were not re-checked. Use Toronto only in cards set in the northern winter, or say "standard time" on the card.

## Cards

Section "Ahead and behind"
1. Hook: it is a stated time in the evening in Adelaide. Perth is 1 hour 30 minutes behind. What time is it in Perth? Typed.
2. Sydney is 30 minutes ahead of Adelaide. A morning time in Adelaide is given. Type the time in Sydney.
3. `[2P]` Adelaide is UTC+9:30 and Tokyo is UTC+9. Part 1: how many minutes apart are they? Part 2: a time in Adelaide is given, type the time in Tokyo. Plan for moving the clock forward.
4. `[B]` A **time zone** is written as hours ahead of or behind **UTC**. A place with a larger offset is ahead: its clock shows a later time.

Section "Bigger gaps"
5. Adelaide (UTC+9:30) and London (UTC+0). An evening time in Adelaide. Type the time in London.
6. Sydney is UTC+10 and Toronto is UTC−5. How many hours apart are they? Typed. Plan for 5.
7. Choices: it is a stated morning time on Monday in Sydney. In Toronto it is the right time on Sunday (right); that time on Monday; that time on Tuesday. This card surfaces the target misconception.
8. `[2P]` In summer Adelaide uses daylight saving (UTC+10:30) and Brisbane does not (UTC+10). Part 1: in January, a time in Brisbane is given, type the time in Adelaide. Part 2: in July (Adelaide back at UTC+9:30), the same Brisbane time, type the time in Adelaide.
9. `[B]` Find the difference between the two UTC offsets. Move the clock forward for a place that is ahead and back for a place that is behind. Then check the day.

Section "Planning across zones"
10. Choices: a video call between Perth (UTC+8) and Auckland (UTC+12). Which Perth time puts the call between 8:00 and 20:00 in both places?
11. A flight leaves Adelaide (UTC+9:30) at a stated time and takes a stated number of hours to Singapore (UTC+8). Type the arrival time in Singapore.
12. A flight leaves Sydney (UTC+10) at a stated local time and lands in Tokyo (UTC+9) at a stated local time the same day. How long is the flight? Plan for the difference between the two clock times.
13. A trip in two legs with a wait between them, with each leg's local departure and arrival times and the offsets. Type the total travel time.
14. A match starts at a stated evening time on Saturday in London (UTC+0). Type the time in Adelaide (UTC+9:30), and choose the day.
15. Claims. "Perth is behind Adelaide, so add the difference to an Adelaide time to get Perth time" (disagree). "When it is midday Monday in Sydney (UTC+10), it is Sunday evening in Toronto (UTC−5)" (agree). "A flight's duration is its arrival clock time minus its departure clock time, whatever the time zones" (disagree).

## Finish
- A time zone is hours ahead of or behind UTC.
- The difference between two places is the difference between their offsets.
- Ahead: later clock. Behind: earlier clock. Check the day.
- For a flight, put both times in the same zone before finding the duration.

## Numbers
Chosen by the run (2 Jan 2027). Offsets are the brief's fixed facts and every card prints the ones it uses. Flight times are made up. A clock time is typed in two boxes (with an am/pm button for a 12-hour time).

1. 7:15 pm in Adelaide (UTC+9:30); Perth (UTC+8) is 1 hour 30 minutes behind. Answer 5:45 pm. Wrong: 8:45 pm (the wrong way), 6:15 pm (1 hour only), 6:45 pm (30 minutes only), 5:15 pm (2 hours), 5:85 (7.15 − 1.30).
2. 8:40 am in Adelaide; Sydney (UTC+10) is 30 minutes ahead. Answer 9:10 am. Wrong: 8:10 am (the wrong way), 9:40 am (a whole hour), 8:70 (no regrouping).
3. Adelaide UTC+9:30 and Tokyo UTC+9. Part 1: 30 minutes apart. Wrong: 60 (a whole hour), 0.5 (hours), 0.3 (the :30 read as a decimal). The 30 is in "UTC+9:30", as it must be with these two offsets. Part 2: 14:10 in Adelaide. Answer 13:40 in Tokyo. Wrong: 14:40 (the wrong way), 13:10 (a whole hour), 13:80 (14.10 − 0.30).
5. 8:15 pm in Adelaide (UTC+9:30). Answer 10:45 am in London (UTC+0). Wrong: 5:45 am (adding), 11:15 am (9 hours), 10:15 am (10 hours), 11:45 am (the 30 minutes taken off the hour wrongly), 10:45 pm.
6. Sydney UTC+10 and Toronto UTC−5, both in standard time. Answer 15 hours. Wrong: 5 (10 − 5), 10 (UTC to Sydney only).
7. 9:00 am on Monday in Sydney, 15 hours ahead of Toronto. Answer 6:00 pm on Sunday. Wrong: 6:00 pm on Monday, 6:00 pm on Tuesday.
8. Brisbane (UTC+10) at 11:45. Part 1, January, Adelaide on daylight saving (UTC+10:30): 12:15. Wrong: 11:15 (behind, as in winter), 12:45 (a whole hour), 11:75. Part 2, July, Adelaide at UTC+9:30: 11:15. Wrong: 12:15 (January's answer), 10:45 (a whole hour).
10. Perth (UTC+8) and Auckland (UTC+12), a call that starts between 08:00 and 20:00 in both. Choices 06:00, 10:00, 18:00, 21:00 in Perth. Answer 10:00 (14:00 in Auckland). Wrong: 18:00 (22:00 in Auckland; moving the clock the wrong way gives 14:00 and makes it look right), 06:00 and 21:00 (outside the hours in Perth).
11. Leaves Adelaide (UTC+9:30) at 10:05, flies for 7 hours 15 minutes to Singapore (UTC+8). Answer 15:50. Wrong: 17:20 (Adelaide time), 18:50 (the wrong way), 16:20 (1 hour), 16:50 (30 minutes), 08:35 (no flight added), 15:90 (17.20 − 1.30). (numbers changed by the run: it left at 10:50, and then adding and taking away as decimals, 10.50 + 7.15 = 17.65 and 17.65 − 1.30 = 16.35, gave the right 16:35.)
12. Leaves Sydney (UTC+10) at 09:40, lands in Tokyo (UTC+9) at 18:25 local time. Answer 9 hours 45 minutes. Wrong: 8 h 45 min (the two clock times), 7 h 45 min (the wrong way), 8 h 85 min and 9 h 85 min (decimals).
13. Leg 1: leaves Adelaide (UTC+9:30) 07:30, lands in Singapore (UTC+8) 13:20. Leg 2: leaves Singapore 15:05, lands in Tokyo (UTC+9) 22:50. Answer 15 hours 50 minutes (7 h 20 min, a wait of 1 h 45 min, 6 h 45 min). Wrong: 15 h 20 min (22:50 − 07:30), 14 h 50 min (the wrong way), 14 h 5 min (no wait), 13 h 35 min (the clock-time gaps of the two legs).
14. 7:30 pm on Saturday in London (UTC+0). Answer 5:00 am on Sunday in Adelaide (UTC+9:30). Wrong: 5:00 am on Saturday (the day missed), 10:00 am on Saturday (subtracting), 4:30 am (9 hours), 5:30 am (10 hours), 5:00 pm.
15. Claims, as in the brief: midday on Monday in Sydney is 9:00 pm on Sunday in Toronto.

```python
from datetime import datetime, timedelta, timezone
Z = lambda h, m=0: timezone(timedelta(hours=h, minutes=m) if h >= 0 else -timedelta(hours=-h, minutes=m))
PER, ADL, ADL_DST, BNE, SYD, TYO, SIN, AKL, LON, TOR = Z(8), Z(9, 30), Z(10, 30), Z(10), Z(10), Z(9), Z(8), Z(12), Z(0), Z(-5)
# days: 2 Jan 2027 is a Saturday, 3 a Sunday, 4 a Monday
T = lambda d, s, z: datetime(2027, 1, d, int(s[:2]), int(s[3:]), tzinfo=z)
there = lambda t, z: t.astimezone(z).strftime('%a %H:%M')
D = lambda h, m: timedelta(hours=h, minutes=m)
dec = lambda x: round(x, 2)
# 1
assert there(T(4, '19:15', ADL), PER) == 'Mon 17:45' and dec(7.15 - 1.30) == 5.85
assert '17:45' not in ('20:45', '18:15', '18:45', '17:15')
# 2
assert there(T(4, '08:40', ADL), SYD) == 'Mon 09:10' and 40 + 30 == 70
# 3
assert ADL.utcoffset(None) - TYO.utcoffset(None) == D(0, 30) and 30 not in (60, 0.5, 0.3)
assert there(T(4, '14:10', ADL), TYO) == 'Mon 13:40' and dec(14.10 - 0.30) == 13.8
# 5
assert there(T(4, '20:15', ADL), LON) == 'Mon 10:45' and (T(4, '20:15', LON) + D(9, 30)).strftime('%H:%M') == '05:45'
# 6
assert SYD.utcoffset(None) - TOR.utcoffset(None) == D(15, 0) and 10 - 5 != 15
# 7
assert there(T(4, '09:00', SYD), TOR) == 'Sun 18:00'
# 8
assert there(T(4, '11:45', BNE), ADL_DST) == 'Mon 12:15' and there(T(4, '11:45', BNE), ADL) == 'Mon 11:15'
# 10
ok = lambda s: all('08:00' <= T(4, s, PER).astimezone(z).strftime('%H:%M') <= '20:00' and T(4, s, PER).astimezone(z).day == 4 for z in (PER, AKL))
assert [ok(s) for s in ('06:00', '10:00', '18:00', '21:00')] == [False, True, False, False]
assert there(T(4, '10:00', PER), AKL) == 'Mon 14:00' and there(T(4, '18:00', PER), AKL) == 'Mon 22:00' and 18 - 4 == 14
# 11
land = T(4, '10:05', ADL) + D(7, 15)
assert there(land, ADL) == 'Mon 17:20' and there(land, SIN) == 'Mon 15:50' and there(T(4, '10:05', ADL), SIN) == 'Mon 08:35'
assert '15:50' not in ('17:20', '18:50', '16:20', '16:50', '08:35') and dec(10.05 + 7.15) == 17.2 and dec(17.20 - 1.30) == 15.9
# 12
assert T(4, '18:25', TYO) - T(4, '09:40', SYD) == D(9, 45) and there(T(4, '18:25', TYO), SYD) == 'Mon 19:25'
assert D(9, 45) not in (D(8, 45), D(7, 45)) and T(4, '18:25', SYD) - T(4, '09:40', SYD) == D(8, 45)
# 13
a, b, c, d = T(4, '07:30', ADL), T(4, '13:20', SIN), T(4, '15:05', SIN), T(4, '22:50', TYO)
assert (b - a, c - b, d - c) == (D(7, 20), D(1, 45), D(6, 45)) and d - a == D(15, 50) and there(d, ADL) == 'Mon 23:20'
assert D(15, 50) not in (D(15, 20), D(14, 50), D(14, 5), D(13, 35)) and D(7, 20) + D(6, 45) == D(14, 5)
# 14
assert there(T(2, '19:30', LON), ADL) == 'Sun 05:00' and (T(2, '19:30', LON) - D(9, 30)).strftime('%a %H:%M') == 'Sat 10:00'
# 15
assert there(T(4, '12:00', SYD), TOR) == 'Sun 21:00'
```
