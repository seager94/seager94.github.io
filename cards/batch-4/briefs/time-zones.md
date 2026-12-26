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
The run chooses the times and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts (use datetime with fixed offsets).
