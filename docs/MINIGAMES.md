# Mini-games

All eleven are here: **The Devil Among Us**, **[The Devil's Alibi](#the-devils-alibi)**, **[The Haunted Room](#the-haunted-room)**, **[Drawing From Hell](#drawing-from-hell)**, **[The Infernal Orchestra](#the-infernal-orchestra)**, **[Don't Wake the Devil](#dont-wake-the-devil)**, **[One More Floor](#one-more-floor)**, **[The Cursed Candle](#the-cursed-candle)**, **[The Devil's Kitchen](#the-devils-kitchen)**, **[Pillow Fight in Hell](#pillow-fight-in-hell)** and **[The Cursed Derby](#the-cursed-derby)**. Each is an act of the show, between two others, and can be tried from the lobby (**Mini-games**). They need 3 players and are written for 5 or 6. The quiz questions, powers and their scoring are untouched.

## In the show
- `SPOTS` in `server/room.ts` holds the places: Quick has one, after its third act, Classic three (acts 3, 6 and 9) and Full three. None comes twice in a show, those the last show did not have go first, and nobody gets more than ten points for one. They are numbered like the other acts. Each mini-game makes a show about three and a half minutes longer.
- Their points count in the evening's total, and each gets a Devil's Recap like any other act. No powers are dealt for them.
- A show never plays the same one twice, and picks the ones the room has seen least. No word or charge comes back in the same room until all are used.
- A rehearsal plays every mini-game there is, so it has one more place for each that a real show leaves out.
- The lesson is shown until everybody in the room has had it. Each phone remembers which ones it has seen, also for the next room, and anybody can still ask for it on the Ready screen. A rehearsal always shows it.
- A subject that has been on the screen does not come back for the same host until all the others have. See "What a host has already had" in the README.
- It never stops the evening. With fewer than three people it is left out. If somebody does not tap Ready within two minutes the show goes on without it, and the host can skip it sooner.
- In the lobby it is practice: any number of rounds, and the points are shown but not kept.

# The Devil Among Us

## Decided
| Question | Answer |
|---|---|
| A tie for the most votes | The devil escapes. No second vote |
| Nobody votes | The round is cancelled, no points. The devil and the word stay secret |
| Reward | 10 for every innocent who voted for the caught devil, or 10 for a devil who escapes |
| Votes on the TV | Secret until the vote closes. Then the totals, who voted for whom, and the devil |
| Where it is played | Between acts, and from the lobby to try it |

## Still a proposal
Most of it is one line in `RULES` at the top of `server/mini/impostor.ts`.

| Question | Built as |
|---|---|
| Length of a clue | 24 characters, so two or three words fit |
| An innocent types the secret word, its plural or a close variant | Refused, with a message. The devil is never refused, and never told that they hit the word |
| Extra discussion time | 30 seconds, twice at most |
| The devil leaves for good | The round is cancelled without points, and nobody is told why. A player who only loses the connection keeps their role |
| Somebody innocent leaves for good | The round goes on. An attentive table can work out that they were not the devil |
| Somebody never taps Ready | The show waits two minutes. Practice in the lobby waits without a limit |

## The rules as built
Title 5 s, tutorial about 30 s, everybody ready, role 5 s, clue 20 s, discussion 60 s, vote 15 s, reveal 13 to 17 s depending on what the narrator has to say. Clue and vote close early once everybody has sent theirs. No role exists before the last player is ready. A missing clue is shown as "No clue"; a missing vote counts for nobody.

## How it is built
| Part | File |
|---|---|
| What every mini-game must offer, and what the room lends it | `server/mini/game.ts` |
| Rules and scoring of this one | `server/mini/impostor.ts` |
| Words, separate from the rules, with a slot for each language | `content/mini/words.ts` |
| What a screen may receive | `shared/mini.ts` |
| TV, phone, host's buttons, styles | `client/src/mini/` |

The room (`server/room.ts`) keeps the clock, pause, reconnection, stale taps and scoring. A mini-game supplies only its steps, so the next ones are a class, a screen for the TV and one for the phone, and a line in `server/mini/index.ts`.

**Secrets.** The server draws the devil and the word. Each phone receives its own role and nothing about the others; the TV and the host's phone receive neither role nor word before the reveal. Clues leave the server when the clue phase closes, votes when the vote closes. The word library is not in the files the phones download.

**Words.** 108 to start with, twelve in each of nine themes. None comes back in the same room until all are used. Add more in `content/mini/words.ts`; the tests check for doubles and length.

**Rehearsal.** It is part of **Watch a rehearsal**, and of **Mini-games** in its lobby. Pretend players write clues, vote and sometimes get it wrong. It uses its own invented words.

## Art
**Here:** the interrogation chamber and the reveal with the spotlight (art pack v1), in `art-source/backgrounds/`. The screens stand the players on its floor, and the second picture fades in when the devil is named. The tutorial follows the storyboard of the same pack, with the recorded narrator lines.

**Still welcome.** Everything is optional: until a file arrives, the existing art stands in for it. sRGB, no text in any picture, same ink lines and candlelight as the present set. PNG-32 means with transparency.

| Priority | Asset | Size | Format | What it has to do |
|---|---|---|---|---|
| 1 | Title lettering "The Devil Among Us" | 2000 x 1000 | PNG-32 | The one exception to "no text". Two lines. It drops in with a slam |
| 2 | Word card and Devil card | 900 x 1200 each | PNG-32 | Shown on phones. Same shape and same brightness, so a glance at a neighbour's phone gives nothing away. Middle 70% x 40% empty for the text |
| 2 | Card back | 900 x 1200 | PNG-32 | We flip it in code |
| 2 | Clue plaque | 1200 x 300 | PNG-32 | Pale, empty centre for dark text. Ends 120 px wide so the middle can stretch |
| 2 | Vote token (claw mark or wax seal) | 512 x 512 | PNG-32 | Read at about 70 px on the TV. The number sits on top |
| 2 | "The Devil" brand | 1000 x 400 | PNG-32 | Stamped on the devil at the reveal |
| 3 | Caught and Escaped emblems | 1024 x 1024 each | PNG-32 | One for each ending |
| 3 | Two more faces for each of the ten creatures: nervous, suspicious glance | 1024 x 1024 each, 20 files | PNG-32 | Same canvas and position as the present faces |

**Animation.** Send still pictures; movement is done in code, so it stays smooth on the TV's browser. If a picture needs parts that move alone (a swinging lamp, a flame), send each part as its own PNG-32 on the same full-size canvas. No video or GIF.

New files get their place when we see them.

### Tutorial beats
| Beat | On screen | Narrator |
|---|---|---|
| 1 | Six phones: five show PIZZA, one shows Blend in | Everybody gets the same secret word. Except one of you, who gets nothing but trouble. |
| 2 | Each writes one clue | see `imp-clue` in `shared/voice.ts` |
| 3 | The clues are out and they argue | see `imp-talk` |
| 4 | Each phone names a suspect | see `imp-vote` |
| 5 | The devil is revealed, the right voters are rewarded | see `imp-end` |

The times follow the recordings, so a new script needs new recordings.

## Tests
| Command | Covers |
|---|---|
| `npx vitest run tests/unit/impostor.test.ts` | Rules with 5 and 6 players, both endings, tie, missing clues and votes, reconnection, leaving, replay, skip, extra time, repeated words, its place in the show, points, what each screen receives at every step, and the quiz afterwards |
| `npx tsx tests/e2e/impostor.ts 6` | A whole round with a TV browser and that many phone browsers. Use 5, 6 or 10 |
| `npx tsx tests/e2e/impostor-rehearsal.ts` | A round with the pretend players of the rehearsal, then the quiz |
| `npx tsx tests/e2e/impostor-endings.ts` | The TV with the longest names: devil escapes, tie, no votes, cancelled round |

# The Devil's Alibi
One absurd charge. Everybody writes an excuse, the excuses go up without names, and the room votes for the funniest.

| Step | Time | What happens |
|---|---|---|
| Title, tutorial, ready | 5 s, about 30 s, everybody | As in the other mini-games |
| Charge | about 10 s | The host reads the room its rights. The charge appears on the TV and the phones |
| Write | 35 s | Up to 140 letters. Only the button sends it. Until the time is up it can be edited, and an unsent draft goes in by itself at the end. Once everybody has sent theirs, 3.5 s are left to take one back. The TV shows how many are in, never whose |
| Parade | 4 to 11 s each | One card at a time, longer for longer texts. The host reacts to every second one |
| All together | 9 s | The cards side by side. The host can open the vote sooner |
| Vote | 15 s | One vote, not for your own, no changes. Closes early |
| Reveal | about 11 s | Votes, authors, the winner in the light, points |

**Points.** 2 for each vote, 2 more for the most votes, 10 at most. Everybody who shares the first place gets the extra 2. In the show they count for the evening, in practice they are only shown. All numbers are in `ALIBI` at the top of `server/mini/alibi.ts`.

| It happens | The game does |
|---|---|
| Somebody writes nothing | No card, and they still vote |
| Typed but not sent when the time runs out | The phone sends it in the last second. A reload keeps the text too |
| Nobody writes | Round over, no points |
| Only one excuse | Nothing to vote for: its author is named, no points |
| Nobody votes | The authors are named, no winner, no points |
| A phone drops out | It finds its text, letter and vote where they were. The room does not wait for it longer than 5 seconds |
| Somebody leaves for good | An excuse nobody has read yet goes with them. After that it stays, or the gap would say whose it was |

**Secrets.** The order is shuffled when writing closes, so a letter says nothing about seats or speed. A phone is told only which letter is its own. The TV, the host's phone and the others learn authors and totals at the reveal. Who voted for what is never shown. Texts live in memory with the room and go nowhere else.

**Where the brief and the art pack differ.** The pack's README asks for 45 s of writing, 60 s of cards, 120 letters and 10 points for a win. The brief came with 35 s, 140 letters and points per vote marked as confirmed, so the brief is what was built.

**Charges.** 200 from the art pack, twenty in each of ten themes, in `content/mini/charges.ts`. The themes take turns. The rehearsal has three of its own.

**Art.** The infernal court and the parchment card of art pack v1. **Voice.** 39 new lines (`alb-*`), recorded with the same host. Each has its text on the screen, and the game goes on if a recording is missing. Nothing is outstanding.

| Test | Covers |
|---|---|
| `npx vitest run tests/unit/alibi.test.ts` | Points, limits, every rule above, what each screen receives, both mini-games in one show |
| `npx tsx tests/e2e/alibi.ts 6` | A whole round with a TV browser and 3 to 12 phone browsers |
| `npx tsx tests/e2e/alibi-endings.ts` | Ties, no votes, one excuse, no excuse, longest names and texts, and the rehearsal |

### To try by hand
Nothing here has been checked on real hardware.

1. TV: open the site, **Watch a rehearsal**, **Mini-games**, **The Devil's Alibi**. Is a full card readable from the sofa? Is the host louder than the music?
2. Samsung phones (Chrome and Samsung Internet): does the keyboard leave the charge and the button in view? Try Greek, emoji, swipe typing and dictation.
3. Lock a phone while writing and unlock it. The text should still be there.
4. Type something and do not send it. It should go in by itself at the end.
5. Look for your own card in the vote. It should be marked and closed.
6. Pause and resume from the host's phone while people write.

# The Haunted Room
A room to remember, a moment of darkness, and a few things that are no longer the same.

| Step | Time | What happens |
|---|---|---|
| Title, tutorial, ready | 5 s, about 35 s, everybody | The tutorial plays the fixed example of the art pack. On the Ready screen the host can change how hard it is |
| Door | 4 s | The name of the room, and how many things will change |
| Look | 25 s | The room, on the TV only |
| Dark | 3 s | Black, with a pair of eyes. Nothing flashes |
| Search | 25 s | The changed room on the TV and on every phone. Tap, tap again to undo, pinch, drag, lock. Closes early once everybody has locked |
| Reveal | about 18 s | Every change at once, then and now in turn, and then the scores. The phones show what each person found, missed and guessed |

**Points.** 10 for finding everything, and the same share of that for a part of the changes, at every difficulty: 2 each in a normal room, about 3 in an easy one and 1.4 in a hard one, rounded at the end. 1 less for each wrong mark. A move is one change, and either end finds it once. Whoever has the most wins, ties share it, and nobody wins with nothing. The numbers are in `HAUNTED` at the top of `server/mini/haunted.ts`.

| Hard as | Changes | Things in the room |
|---|---|---|
| Easy | 3 | 14 |
| Normal | 5 | 19 |
| Hard | 7 | 25, fewer where the room is small |

| It happens | The game does |
|---|---|
| Nobody locks | At 25 s the marks count as they stand |
| A phone reloads or drops out | It finds its marks. The room waits 5 seconds for it |
| Somebody marks the wall or the floor | A small ring, and a wrong answer. A second tap beside it takes it back |
| Dragging or pinching | Never marks anything |
| Somebody leaves for good | Their marks go with them |

**Secrets.** The server makes both rooms. The first is sent to the TV and the host's screen while it is on show, and never to a phone. The answers leave at the reveal. All 48 props are fetched each time, so what a phone downloads tells nothing.

**The rooms.** Six, each with its own places for things. A room comes back once the others have been seen. A change never touches the place of another, nothing appears that has a double in the room, and no two things look the same. `server/mini/haunting.ts` makes them, and the same dice give the same room.

**Built as a proposal.**
| Question | Built as |
|---|---|
| Difficulty | Normal, unless the host changes it on the Ready screen |
| A round below zero | Shown as it is. The evening's total stops at 0, as in the quiz |
| Whether players know how many things change | Yes, before they look |
| Marks per person | 20 at most |

**Art.** Rooms and props are the runtime files of art pack v1, in `client/public/haunted/`. The props were saved smaller for the phones; the atlases are in `art-source/haunted/`. **Voice.** 26 new lines (`hau-*`), recorded with the same host.

| Test | Covers |
|---|---|
| `npx vitest run tests/unit/haunted.test.ts` | 720 generated rooms, the example of the pack, taps, points, timing, what each screen receives, reconnection, host controls, the evening's total, the rehearsal |
| `npx tsx tests/e2e/haunted.ts 6 normal` | A whole round with a TV browser and 3 to 12 phones: upright, sideways, zoomed in, reloaded. Also `easy` and `hard` |

### To try by hand
Nothing here has been checked on real hardware.

1. TV: can you tell the props apart from the sofa? The dark ones, on the high shelves, are the test.
2. Samsung phones: pinch, drag and tap in Chrome and Samsung Internet. The page itself must not zoom.
3. Turn the phone while searching. The marks stay on their things.
4. Lock the phone's screen during the search and open it again.
5. Play Easy and Hard. Is Normal the right start for this group?

# Drawing From Hell
Everybody draws the same ridiculous thing with a finger. The drawings hang in a gallery without names, and the room votes for the funniest.

| Step | Time | What happens |
|---|---|---|
| Title, tutorial, ready | 5 s, about 30 s, everybody | The lesson uses three invented drawings |
| Subject | about 6 s | The same for everybody |
| Draw | 45 s | The TV shows how many are finished and no drawing. Closes early once everybody has sent theirs |
| Gallery | up to 30 s, 5 s after the last drawing | Each drawing alone and large, then all together. The host can open the vote sooner |
| Vote | 15 s | One vote, not for your own, no changes. Closes early |
| Reveal | about 10 s | Votes, artists, the winner, points |

**Points: a proposal, not decided.** The brief left them open. They are the points of The Devil's Alibi, so the room has one rule to remember: 2 for each vote, 2 more for the most votes, 10 at most. Everybody who shares the first place gets the extra 2. The limit of 10 keeps a big room from paying more than a small one. The numbers are in `DRAWING` at the top of `server/mini/drawing.ts`.

| It happens | The game does |
|---|---|
| Drawn but not sent when the time runs out | What is on the paper counts, with the line that is still under the finger |
| An empty paper, or only the eraser | No drawing, and they still vote |
| A reload or a lost connection | The paper is there again: from the phone, or else from the server |
| Nobody draws, one drawing, no votes, somebody leaves | As in The Devil's Alibi |

**The drawing engine.** `shared/drawing.ts` and `client/src/mini/canvas.tsx` know nothing about the game, so another one can use them.
- A drawing is a list of lines on a sheet of 1000 by 800 units, never pixels. It is sharp on every screen, and turning the phone moves nothing.
- It travels as text: a letter for ink and brush, the first point, and small steps. Points that change nothing are left out. A usual drawing is 1 to 5 KB, and 12 KB is the limit.
- No finger movement is sent. The phone sends the whole paper about a second after a line ends, so the server has it if the phone dies.
- The server reads every drawing before it keeps it: letters, inks, brushes, limits, and every point on the paper. Screens draw lines from it, so there is nothing in it to run.
- Drawings live in memory with the room and go nowhere else.

**Secrets.** As in The Devil's Alibi: shuffled letters, no artist before the reveal, and who voted for what is never shown. A phone gets the others' drawings when the vote opens.

**Subjects.** 60, ten in each of six themes, in `content/mini/prompts.ts`. The rehearsal has three of its own, and its pretend players really draw (`content/mini/doodles.ts`).

**Art.** The cursed atelier of art pack v1. The frames are made in CSS. **Voice.** 31 new lines (`drw-*`), recorded with the same host. Nothing is outstanding.

**Shared with The Devil's Alibi.** Both follow the same rules after the making, so these moved to `server/mini/contest.ts` and `client/src/mini/contest.tsx`. The Alibi plays exactly as before.

| Test | Covers |
|---|---|
| `npx vitest run tests/unit/drawing.test.ts` | The engine, what the server refuses, every rule above, what each screen receives, the evening's points, the rehearsal |
| `npx tsx tests/e2e/drawing.ts 6` | A whole round with a TV browser and 3 to 12 phones that really draw |
| `npx tsx tests/e2e/drawing-endings.ts` | Ties, no votes, one drawing, none, longest names, and the rehearsal |

### To try by hand
Nothing here has been checked on real hardware.

1. Samsung phones: draw fast, with a thumb, and with the side of the hand on the glass. Does the line keep up? Does the page stay still?
2. Swipe from the edge of the screen while drawing. Android's back gesture is the one thing a page cannot stop.
3. Turn the phone while drawing.
4. Keep the finger on the glass when the time runs out.
5. TV: are the drawings large enough together, from the sofa?

# The Infernal Orchestra
The TV plays "Devil of the Night". Every phone plays one instrument with three buttons: tap when a symbol reaches the line. The song goes on whatever happens.

| Step | Time | What happens |
|---|---|---|
| Title, tutorial, ready | 5 s, about 30 s, everybody | |
| Tuning | about 17 s | The TV clicks, and everybody taps along ten times. Each phone finds out how late the sound reaches it. Closes early once everybody is done |
| Rehearsal | about 17 s | The first 10 seconds of the song. Nothing counts. Left out when everybody has had the lesson before |
| Performance | 7 s and the song, 35 s | The baton counts 4, 3, 2, 1 |
| Verdict | about 12 s | The band's percentage, the best musician, points |

## The music has to feel right
**One clock.** The server says when the song begins, once: `startedAt` of the step plus `zero`. A phone and the TV each ask the server for the time (8 quick questions, then one every 3 seconds), trust the quickest answers, and count with `performance.now()`, which never jumps. No position is ever sent as "now", so a slow message moves nothing. (`client/src/clock.ts`)

**The TV is the only sound.** `perform()` in `client/src/sound.ts` unpacks the song beforehand and starts it on the audio clock so that it is heard at the planned moment, with the delay the browser reports for its own output taken off. It measures the song against the clock 8 times a second, and lets it run half a percent faster or slower until it fits. Only when it is more than 60 ms off does it jump. If the sound may only start late, it joins in at the right place.

**No timer moves a note.** Every frame on a phone asks where the song is and draws from that.

**The finger.** A tap counts from the moment the browser says the finger touched the glass.

**What no program can know** is how long the TV and an amplifier hold the sound back. That is what the tuning is for.

| Correction | Plus means | It changes |
|---|---|---|
| Sound, -250 to +250 ms | The TV sounds late for this player | Taps are judged that much later, and the symbols come later too, so they fit what is heard |
| Picture, -250 to +250 ms | This phone shows things late | The symbols are drawn that much sooner. Judging does not change |

Both stay on the phone, in its browser, and never touch the chart. They can be set by hand on the Ready screen: **Timing of this phone**. Uneven tapping is not believed, and the old value stays. Add `?timing` to a phone's address to see its clock.

| It happens | The game does |
|---|---|
| Pause | The song stops on every screen and goes on from the same place |
| The Wi-Fi blinks | The phone plays on, keeps its taps and sends them until the server has them |
| A reload | The phone gets its own taps back and joins in at the right place |
| Somebody joins or comes back after the start | They listen, and play the next one |
| The sound of the TV is still locked | The TV asks for a click |
| The host stops the song | The concert is called off, without points |

**Trust.** A phone says when it was tapped, because only it knows. The server takes a tap once, and refuses the future, anything outside the song, and more than a hand can do. It judges everything itself. It cannot tell an honest time from a clever program's; among friends that is fine.

## Charts
`shared/charts/devil-of-the-night.json`: track, file, length, tempo, version, difficulty, an offset for a recording that was cut again, every beat, and one part of 46 notes (`[millisecond, lane]`) for each of the seven instruments. Another song is another file.

`scripts/chart.py` made the draft. It finds the attacks in the recording, follows the beat (109 a minute, with the small pushes of the players), and picks notes that sit on a measured attack, on the beat or on the swung last third of it. Low notes go left and high ones right. Nothing is random. A second method found the same attacks within a few milliseconds.

**Nobody has listened to it yet.** The numbers and the picture have been checked, not the feeling. `npm run chart` opens the workshop: it plays the song with a click on every note, shows the attacks, and moves notes. Half an hour with it is worth more than any calculation.

## Judging and points
| Tap | Window | Worth |
|---|---|---|
| Perfect | within 80 ms | 3 |
| Good | within 160 ms | 2 |
| Missed | nobody tapped | 0 |
| Wrong | wrong button, twice, or too far off | -1 |
| In silence | more than 450 ms from any note | nothing |

A performance is the share of what that part can give, so no instrument is better than another. The band's percentage is the average of everybody who played. The longest run is shown and pays nothing.

**Points: a proposal, not decided.** A perfect performance is worth 8, in proportion, and the best musician gets 2 more. Whoever shares the first place gets them too. So 10 at most, like the other mini-games. The numbers are in `ORCHESTRA` at the top of `server/mini/orchestra.ts`, the windows in `WINDOW` in `shared/orchestra.ts`.

## Who plays what
An instrument belongs to a character, whoever plays them.

| Character | Instrument | Character | Instrument |
|---|---|---|---|
| Devil | Electric guitar | Ghost | Percussion |
| Vampire | Keyboards | Witch | Keyboards |
| Creature | Drums | Zombie | Bass |
| Mummy | Bass | Skeleton | Percussion |
| Werewolf | Trumpet | Reaper | Electric guitar, with an amplifier |

The secret characters have the instruments the owner gave them. They are in the sealed file; `scripts/roster-voice.ts` changes them.

## What goes wrong, beautifully
Snakes for strings, a tongue out of a guitar, a small devil out of an amplifier, a cymbal in the air, a trumpet that sneezes, a keyboard with teeth, and bats out of the drums for percussion. Each lasts a second and a half and stops nothing. When the whole band makes many mistakes within two seconds there is chaos for three seconds, at most every nine. The conductor has four moods, from the last five seconds of everybody.

The TV shows a missed note about 0.65 s later than the phone, because a tap may still be on its way.

**Art.** The stage is from art pack v1, the musicians and effects from v2. Every character is drawn with its instrument: the ten public ones in `client/public/orchestra/musicians`, the secret ones in the sealed file (`band` in `scripts/roster-voice.ts`). `scripts/orchestra-art.ts` prepares the public pack. Each fault has its drawing, two clouds rise in the chaos, stars mark a run of eight, and confetti falls on a good concert. On a phone a star or a burning note marks each hit.

Somebody with a selfie keeps their own face: character and instrument are then put together from two pictures, as in v1. The same happens when a drawing does not arrive. The conductor is the host. **Voice.** 24 new lines (`orc-*`), same host.

**There are no separate recordings of the instruments.** The full song plays all the time, and nobody can silence a part. With separate tracks, `perform()` could play them side by side on the same clock.

| Test | Covers |
|---|---|
| `npx vitest run tests/unit/orchestra.test.ts` | The chart, the windows to the millisecond, doubles, tuning, clocks, pause, late taps, points, the rehearsal |
| `npx tsx tests/e2e/orchestra.ts 6` | A whole round with 3 to 12 phones that really tap. It takes the sound that leaves the browser, finds it in the recording, and compares it with the clock |

### To try by hand
Nothing here has been checked on real hardware, and this game needs it more than the others.

1. The real TV with its real speakers. Tune, and look at what the phones say. Around 100 to 200 ms is normal.
2. One Samsung phone alone: after tuning, does tapping by ear give "Perfect"? If it says "a bit late" every time, tune again.
3. Two phones side by side: do the symbols reach the line together?
4. The Google TV Streamer: does the band move smoothly while the song plays?
5. Pause in the middle, and go on.
6. Turn the Wi-Fi of one phone off for two seconds during the song.
7. Listen with `npm run chart` and correct what feels wrong.

# Don't Wake the Devil
Red light, green light, in his bedroom. Everybody holds one big button to sneak to the treasure beside his bed, and lets go before he opens his eyes. `server/mini/sneak.ts`, `client/src/mini/sneak-tv.tsx`, `sneak-phone.tsx`.

| What | How |
|---|---|
| Sneaking | From 0 to 100. On tiptoe at first, and after two and a half seconds at a run (`shared/stealth.ts`) |
| Noise | He sleeps deeper or lighter by luck. Everybody who moves wears it down, whoever runs the most. The Z's get smaller |
| Turning over | "Hm?" for half a second to a second and a half. One time in three he goes back to sleep. Later in the night he sometimes wakes without any warning |
| Awake | Two or three seconds. The first 0.8 s nobody can be seen, and a release that was on its way for up to 0.3 s still counts from when the finger went up |
| Seen | Out, at once, without a point |
| End | When everybody is home or caught, or after 75 seconds. The last one still sneaking may finish |
| Points | 10, 8, 6, 5, 4, then 3. Never caught, but too slow: 1 for every 40. Caught: nothing |

A phone is never told what he does, so everybody has to look up. The numbers are in `SNEAK`.

# One More Floor
A lift to hell. Every floor has gold for everybody inside, or a warning. The second warning of the same kind cuts the rope, and those inside lose what they carry. After each floor everybody decides in secret: get out with it, or one more floor. `server/mini/lift.ts`, `lift-tv.tsx`, `lift-phone.tsx`.

| What | How |
|---|---|
| Trips | Three. The last one pays double |
| The shaft | Three each of raven, skull, gargoyle and pumpkin, and six with gold, shuffled for each trip. The first floor always has gold. Deeper is richer |
| Choosing | 6 seconds, 4.5 for one who is alone. Closes early, can be changed until then. Who says nothing stays in |
| Getting out | What they carry, and a share of the coins that could not be divided |
| The bottom | Floor 7. Whoever gets there walks out |
| Points | The richest gets 10, the others their share of that |

No screen knows the shaft, no phone sees a floor before the TV has, and nobody's choice is shown until the doors open. About two minutes; with very brave people and very good luck a little over three. The numbers are in `LIFT`.

# The Cursed Candle
Hot potato. One person holds it and has to solve something small on the phone before they can throw it at somebody. It goes off after 10 to 20 seconds. `server/mini/candle.ts`, `candle-tv.tsx`, `candle-phone.tsx`.

| What | How |
|---|---|
| Puzzles | Tap the flame out, tap the numbers in order, find a thing, find the one that is different. Never the same kind twice in a row. A mistake brings a new one |
| Throwing | At anybody except whoever threw it last |
| Rounds | Five. Whoever burned starts the next one |
| Points | 1 for whoever survives a candle, 2 for the one who threw it at the victim |
| A phone that is gone | Lets go after 1.5 s |

No screen is told when it goes off. The ticking gets faster by itself and means nothing. The numbers are in `CANDLE`.

## What the three share
`server/mini/act.ts` has the title, the lesson, Ready and the end; a game adds only its own steps. `Table.wake` calls `tick` a moment later within the same step, which the older games never needed: it is how the devil wakes and the candle goes off without any screen knowing when. A pause holds it. All art was there already: the forgotten bedroom, the dining room, the props of The Haunted Room, and the host's own poses. No music was added. **Voice.** 62 new lines (`snk-*`, `lft-*`, `cdl-*`), same host.

| Test | Covers |
|---|---|
| `npx vitest run tests/unit/newer.test.ts` | The rules, what each screen may know, late releases, pause, people who leave, points, length, the pretend players |
| `npx tsx tests/e2e/newer.ts sneak 6` | A whole practice round with three real phones that are held, tapped and thrown with. Also `lift` and `candle`, 4 to 9 players |

### To try by hand
Not checked on real hardware.

1. Don't Wake the Devil on the real TV: does letting go when he jumps up feel fair? If not, raise `grace` in `SNEAK`.
2. A real iPhone and a real Samsung: does holding the button open a menu or select text?
3. The Cursed Candle with six people: is 10 to 20 seconds right, or should it be shorter?
4. One More Floor: do six seconds give enough time to look at the TV, argue and choose?

# The Devil's Kitchen
Everybody cooks one soup, and everybody shouts. A phone shows what the soup needs, but the thing is on somebody else's shelf. `server/mini/kitchen.ts`, `kitchen-tv.tsx`, `kitchen-phone.tsx`; the pantry is `content/mini/pantry.ts`.

| What | How |
|---|---|
| Orders | One at a time on each phone, with a short clock that gets shorter every course. Never something from the own shelf |
| The right thing | Counts for whoever threw it in and for whoever shouted, and the soup gets better |
| A wrong thing | Burns the fingers for a moment and spoils the soup |
| Courses | Three. All the shelves change hands before the second and the third |
| Points | Up to 7 for what you did, compared with the busiest cook, and up to 3 for everybody when the soup is good |

The TV never says who is waiting for what, and no phone sees another shelf. If a phone goes away, nobody waits for its things.

# Pillow Fight in Hell
Everybody chooses at once and in secret: hit somebody, hide under the bed, or grab a pillow. Then it all happens on the TV. `server/mini/pillow.ts`, `pillow-tv.tsx`, `pillow-phone.tsx`.

| What | How |
|---|---|
| Hit | Costs a pillow. Whoever is hit loses one heart in a round, however many pillows arrive |
| Hide | Nothing hits you. Not twice in a row, and not at all once the bed is gone, from the sixth round |
| Ghosts | Whoever has no heart left pulls somebody's blanket away, and gets a point if that one is hit |
| Rounds | Seven at most, or until one is left |
| Points | 1 for a hit, 1 for a haunting, 2 for still standing, 1 for every heart left. Ten at most |

Nobody sees a choice before the pillows fly.

# The Cursed Derby
A race of six things that are not horses. Everybody owns one in secret, and before each leg pushes one or trips one. Everybody sees who did what. `server/mini/derby.ts`, `derby-tv.tsx`, `derby-phone.tsx`; the accidents are `content/mini/fates.ts`.

| What | How |
|---|---|
| Legs | Six. The last one counts double |
| Suspects | After the race every phone gets one other player and has to say which horse was theirs |
| Points | 6, 4, 3, 2, 1 or 0 for the place of your horse, 2 for a right guess, 2 if nobody guessed yours |
| More than six people | Some share a horse, without knowing it |

Only its owner's phone knows a horse before the end. The numbers of all three are in `KITCHEN`, `PILLOW` and `DERBY`.

## Art and voice of these three
The art was made for them: `client/public/newest` has the three places, the cauldron, the host with his spoon, the pillow, the blanket, the feathers and the six runners. The cauldron has a hole, and the soup behind it is drawn in code because it changes colour. The things in the pantry are the props of The Haunted Room. No music was added. **Voice.** 61 new lines (`ktc-*`, `plw-*`, `drb-*`), same host.

| Test | Covers |
|---|---|
| `npx vitest run tests/unit/newest.test.ts` | The rules, what each screen may know, pause, people who leave, points, length, the pretend players with 3 to 12 |
| `npx tsx tests/e2e/crowd.ts 12 kitchen,pillow,derby 2` | Whole practice rounds with any number of players, photographed and checked |

### To try by hand
Not checked on real hardware.

1. The Devil's Kitchen with real shouting: is there enough time for an order? If not, raise `patience` in `KITCHEN`.
2. Pillow Fight in Hell: is one round long enough to choose?
3. The Cursed Derby: do people understand from the lesson that everybody sees what they do?
