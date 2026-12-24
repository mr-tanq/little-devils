# Mini-games

**The Devil Among Us** is the first. It opens from the TV lobby (**Mini-games**) or from the host's phone, needs 3 players and is written for 5 or 6. It stands beside the quiz: the quiz, its powers and its scoring are untouched.

## Decisions waiting for you
Everything in this table works today as a proposal. Most of it is one line in `RULES` at the top of `server/mini/impostor.ts`.

| # | Question | Built as |
|---|---|---|
| 1 | Two or more players tie for the most votes | The devil escapes |
| 2 | Nobody votes at all | The devil escapes |
| 3 | Reward | 10 for every innocent who voted for the caught devil; 10 for a devil who escapes. First place on a quiz question is also worth 10 |
| 4 | Do these points count in the evening's total? | Not yet. They add up over the rounds of the mini-game and are cleared when the quiz starts |
| 5 | Where in the evening it is played | From the lobby only. Between two acts is possible, but it changes the length of the show |
| 6 | What the TV shows of the votes | How many each player got, not who voted for whom |
| 7 | Length of a clue | 24 characters, so two or three words fit |
| 8 | An innocent types the secret word, its plural or a close variant | Refused, with a message. The devil is never refused, and never told that they hit the word |
| 9 | Extra discussion time | 30 seconds, twice at most |
| 10 | The devil leaves for good | The round is cancelled, no points, and nobody is told why. A player who only loses the connection keeps their role |
| 11 | Somebody innocent leaves for good | The round goes on. An attentive table can work out that they were not the devil |
| 12 | Somebody never taps Ready | The game waits. The host can end it or remove the player |
| 13 | Fewest players | 3. With 3 it works, but it is easy to guess |

## The rules as built
Title 5 s, tutorial about 30 s, everybody ready, role 5 s, clue 20 s, discussion 60 s, vote 15 s, reveal 10 to 12 s depending on what the narrator has to say. Clue and vote close early once everybody has sent theirs. No role exists before the last player is ready. A missing clue is shown as "No clue"; a missing vote counts for nobody.

## How it is built
| Part | File |
|---|---|
| What every mini-game must offer, and what the room lends it | `server/mini/game.ts` |
| Rules and scoring of this one | `server/mini/impostor.ts` |
| Words, separate from the rules, with a slot for each language | `content/mini/words.ts` |
| What a screen may receive | `shared/mini.ts` |
| TV, phone, host's buttons, styles | `client/src/mini/` |

The room (`server/room.ts`) keeps the clock, pause, reconnection, stale taps and scoring. A mini-game supplies only its steps, so the next four are a class, a screen for the TV and one for the phone.

**Secrets.** The server draws the devil and the word. Each phone receives its own role and nothing about the others; the TV and the host's phone receive neither role nor word before the reveal. Clues leave the server when the clue phase closes, votes when the vote closes. The word library is not in the files the phones download.

**Words.** 108 to start with, twelve in each of nine themes. None comes back in the same room until all are used. Add more in `content/mini/words.ts`; the tests check for doubles and length.

**Rehearsal.** Open **Watch a rehearsal**, then **Mini-games**. Pretend players write clues, vote and sometimes get it wrong. It uses its own invented words.

## Art we need
Everything is optional: until a file arrives, the existing art stands in for it. sRGB, no text in any picture, same ink lines and candlelight as the present set. PNG-32 means with transparency.

| Priority | Asset | Size | Format | What it has to do |
|---|---|---|---|---|
| 1 | Interrogation chamber, `backgrounds/mini-impostor.png` | 2560 x 1440 | PNG-24 or WebP, up to 6 MB | No characters. Keep the middle 80% x 75% dark and quiet, because six faces, names and clues sit on it. Lamp or candles at the top centre, detail near the edges. Leave the bottom 12% dark for subtitles |
| 1 | Title lettering "The Devil Among Us" | 2000 x 1000 | PNG-32 | The one exception to "no text". Two lines. It drops in with a slam |
| 1 | Tutorial storyboard | 5 frames, 1920 x 1080 | PNG or PDF, sketches are fine | One frame for each beat below. We animate it with the existing characters |
| 2 | Word card and Devil card | 900 x 1200 each | PNG-32 | Shown on phones. Same shape and same brightness, so a glance at a neighbour's phone gives nothing away. Middle 70% x 40% empty for the text |
| 2 | Card back | 900 x 1200 | PNG-32 | We flip it in code |
| 2 | Clue plaque | 1200 x 300 | PNG-32 | Pale, empty centre for dark text. Ends 120 px wide so the middle can stretch |
| 2 | Vote token (claw mark or wax seal) | 512 x 512 | PNG-32 | Read at about 70 px on the TV. The number sits on top |
| 2 | "The Devil" brand | 1000 x 400 | PNG-32 | Stamped on the devil at the reveal |
| 3 | Caught and Escaped emblems | 1024 x 1024 each | PNG-32 | One for each ending |
| 3 | Two more faces for each of the ten creatures: nervous, suspicious glance | 1024 x 1024 each, 20 files | PNG-32 | Same canvas and position as the present faces |

**Animation.** Send still pictures; movement is done in code, so it stays smooth on the TV's browser. If a picture needs parts that move alone (a swinging lamp, a flame), send each part as its own PNG-32 on the same full-size canvas. No video or GIF.

The background already has its place: put it in `art-source/backgrounds/` and run `npm run art:import`. The others get theirs when we see them.

### Tutorial beats
| Beat | On screen | Narrator |
|---|---|---|
| 1 | Four phones: three show PIZZA, one shows Blend in | Everybody gets the same secret word. Except one of you, who gets nothing but trouble. |
| 2 | Each writes one clue | see `imp-clue` in `shared/voice.ts` |
| 3 | The clues are out and they argue | see `imp-talk` |
| 4 | Each phone names a suspect | see `imp-vote` |
| 5 | The devil is revealed, the right voters are rewarded | see `imp-end` |

The times follow the recordings, so a new script needs new recordings.

## Tests
| Command | Covers |
|---|---|
| `npx vitest run tests/unit/impostor.test.ts` | Rules with 5 and 6 players, both endings, tie, missing clues and votes, reconnection, leaving, replay, skip, extra time, repeated words, what each screen receives at every step, and the quiz afterwards |
| `npx tsx tests/e2e/impostor.ts 6` | A whole round with a TV browser and that many phone browsers. Use 5, 6 or 10 |
| `npx tsx tests/e2e/impostor-rehearsal.ts` | A round with the pretend players of the rehearsal, then the quiz |
| `npx tsx tests/e2e/impostor-endings.ts` | The TV with the longest names: devil escapes, tie, no votes, cancelled round |
