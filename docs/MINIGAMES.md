# Mini-games

Four of five are here: **The Devil Among Us**, **[The Devil's Alibi](#the-devils-alibi)**, **[The Haunted Room](#the-haunted-room)** and **[Drawing From Hell](#drawing-from-hell)**. Each is an act of the show, between two others, and can be tried from the lobby (**Mini-games**). They need 3 players and are written for 5 or 6. The quiz questions, powers and their scoring are untouched.

## In the show
- `SPOTS` in `server/room.ts` holds the places: Quick has one, after its third act, Classic two and Full three. Each mini-game makes a show about three and a half minutes longer.
- Their points count in the evening's total, and each gets a Devil's Recap like any other act. No powers are dealt for them.
- A show never plays the same one twice, and picks the ones the room has seen least. No word or charge comes back in the same room until all are used.
- A rehearsal plays every mini-game there is, so it has one more place for each that a real show leaves out.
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
| Write | 35 s | Up to 140 letters. Closes early once everybody has sent theirs. The TV shows how many are in, never whose |
| Parade | 4 to 11 s each | One card at a time, longer for longer texts. The host reacts to every second one |
| All together | 15 s | The cards side by side. The host can open the vote sooner |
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
| `npx tsx tests/e2e/alibi.ts 6` | A whole round with a TV browser and 3 to 10 phone browsers |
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
| Look | 20 s | The room, on the TV only |
| Dark | 3 s | Black, with a pair of eyes. Nothing flashes |
| Search | 25 s | The changed room on the TV and on every phone. Tap, tap again to undo, pinch, drag, lock. Closes early once everybody has locked |
| Reveal | about 18 s | Every change at once, then and now in turn, and then the scores. The phones show what each person found, missed and guessed |

**Points.** 2 for each change found, 1 less for each wrong mark. A move is one change, and either end finds it once. Whoever has the most wins, ties share it, and nobody wins with nothing. The numbers are in `HAUNTED` at the top of `server/mini/haunted.ts`.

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
| `npx tsx tests/e2e/haunted.ts 6 normal` | A whole round with a TV browser and 3 to 10 phones: upright, sideways, zoomed in, reloaded. Also `easy` and `hard` |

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
| Gallery | 30 s | Each drawing alone and large, then all together. The host can open the vote sooner |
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
| `npx tsx tests/e2e/drawing.ts 6` | A whole round with a TV browser and 3 to 10 phones that really draw |
| `npx tsx tests/e2e/drawing-endings.ts` | Ties, no votes, one drawing, none, longest names, and the rehearsal |

### To try by hand
Nothing here has been checked on real hardware.

1. Samsung phones: draw fast, with a thumb, and with the side of the hand on the glass. Does the line keep up? Does the page stay still?
2. Swipe from the edge of the screen while drawing. Android's back gesture is the one thing a page cannot stop.
3. Turn the phone while drawing.
4. Keep the finger on the glass when the time runs out.
5. TV: are the drawings large enough together, from the sofa?
