# Little Devils
**Good friends. Bad intentions.** A party game for one TV and 2 to 12 phones. Nobody installs an app.

> This repository contains every answer. If your friends might look, make it private.

## Play tonight
You need a computer with [Node.js](https://nodejs.org) 20 or newer, on the same Wi-Fi as the phones and the TV.

```
git clone https://github.com/mr-tanq/little-devils
cd little-devils
npm install
npm run party
```

It prints two addresses.

1. On the TV's browser, open the **On your Wi-Fi** address and choose **Host a game**. If the TV browser struggles, open it on the computer and connect that by HDMI.
2. Everyone scans the QR code, then picks a nickname and a creature. A selfie is optional.
3. Press **Start the game** on the TV, or use the host controls.

Keep the computer awake and the terminal open. Closing it ends the game.

### If something will not connect
| Problem | Try |
|---|---|
| Phones cannot open the address | Allow Node.js through the computer's firewall for private networks. Avoid guest Wi-Fi, which often stops devices from seeing each other. |
| The QR shows the wrong address | On the TV, open the printed Wi-Fi address, not `localhost`. |
| No live camera | Phones allow the in-page camera only over HTTPS. On home Wi-Fi the game opens the phone's own camera or photo picker instead. A drawn face always works. |
| A phone locks or drops out | Reopen the same page. The seat and score are kept. |
| No sound | Press **Turn sound on** on the TV. Browsers need one press first. |

## The game
**Start the game** plays the official Classic game, and nothing has to be set up first: ten acts, 31 rounds and three mini-games, mixed difficulty, party pace, powers and pictures on.

| Act | | Rounds |
|---|---|---|
| 1 | Warm-Up Act | 4 |
| 2 | The Grand Tour | 4 |
| 3 | Mini-game I | |
| 4 | Everyday Oddities | 5 |
| 5 | Party Lab | 5 |
| 6 | Mini-game II | |
| 7 | Smoke & Mirrors | 6 |
| | Intermission in Hell: two votes about the room, no points | 2 |
| 8 | The Devil's Choice | 4 |
| 9 | Mini-game III | |
| 10 | Grand Finale: The Last Bargain | 1 |

The three mini-games are drawn from eleven, never the same one twice, and first those the last game did not have. With fewer than three players there are none, and the acts are numbered without them. Quick (13 rounds, one mini-game) and Full (36 rounds, three) are still in the settings.

**What a host has already had:** no question, picture or mini-game subject comes back while there is a new one that fits, in this room or any later one. The browser that hosts keeps the list (`ld:history` in its local storage) under a random name; it goes along when a room is opened, and the server sends back each thing the moment it is on a screen. So it survives new rooms, refreshes, restarts and deployments without a database. It belongs to that browser: hosting from another device, a private window or cleared site data starts a new one. "Reset question history" is in the host controls, in the lobby and on the podium. A rehearsal keeps none. Code: `server/memory.ts`, `fair` in `server/deck.ts`.

**No accidents:** answers stay shut under ice, smoke and the bell, on the phone and on the server, and for 0.7 s after that (0.6 s on the server), longer while somebody is still hammering. Then only a touch that began on the open answers counts.

**The Devil's Choice:** six of eight subjects are on the table, or fewer (never under three) once a subject has no four new questions left. Everybody votes once, in secret, on their phone. The TV reads the votes out, and a light that slows down settles a tie, or picks one if nobody has voted. Everybody then gets four questions about the winner. The lists are in `content/choice.ts`; `offer` in `server/deck.ts` draws them first, so no other act can ask the same.

Ten kinds of round, eight powers and a secret last bet. Every act opens with the Devil's Draw: up to three private cards each (never more than the act has questions for them), one card per round at most, and whatever is left burns when the act ends. Right answers pay 10, 8, 6, 4, 2 and then 1 point, in the order they came in; a number guessed to the digit pays 15 to everybody who has it; which powers fit which round is in `WORKS` in `shared/info.ts`. Quick has 13 rounds, Classic 23 and Full 36. The lobby shows the longest each can take. Difficulty, powers, picture rounds and pace are under **Change**.

## Photos
Photos are optional and need consent. They are cropped on the phone, re-encoded by the server without metadata, and held in memory only. Only that room's players and its TV can load them. They go when the player removes them or leaves, or when the room closes.

## Art
All 80 required pictures are final: ten characters, host, powers, reactions, crown, logo and backgrounds. Only optional extras (a blinking face, a separate back layer, a special final-question background) are not drawn; the game hides them or uses another picture. See [docs/ASSET_MANIFEST.md](docs/ASSET_MANIFEST.md).

```
npm run art:status      what is still missing
npm run art:import      check and import files from art-source/
npm run art:preview -- "The Devil" selfie.jpg
```

## Selfies
The phone finds the face, frames it and evens out the light by itself. This runs on the phone with [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0), and its files come from this server, not from another company. Version 0.10.21 is pinned because newer ones send usage statistics. Only the finished 512 × 512 crop is uploaded, after the player agrees. Without a face finder or a camera, the player can still place a photo by hand or keep the cartoon face.

```
npx tsx tests/e2e/selfie.ts folder-with-mjpeg-clips
```

## Sound
Only the TV makes sound, after one press. Voice, music and effects have their own levels; the music steps back while the host talks, and a reveal is never covered by music.

- **Host:** every line is written in `shared/voice.ts` and recorded once on a computer with `scripts/voice.py` and `scripts/voice-master.py`; then `npx tsx scripts/voice-lengths.ts` measures them, because the scenes are timed by what is really said. The actor is invented: `scripts/host.wav` was made from a written description with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0). If the TV has no sound, most lines are written instead.
- **What he says and when:** `server/director.ts`. It looks only at what the server has settled (who answered when, points, powers, bets), picks at most one remark for a reveal and often none, never repeats a line within a game, saves what the room heard last time for later, remembers streaks, grudges and the lead for one game, and decides once per scene, so a refreshed TV hears the same show. Names of secret characters are sealed in `private/roster.bin` with `scripts/roster-voice.ts`.
- **The Devil's Recap:** after every act the TV shows one or two things that really happened, the table moving from the old scores to the new, and sometimes a prize worth nothing. After the break it shows the verdicts and how close it is before the last question. About 15 to 20 seconds, and only the host can skip it. `server/recap.ts` keeps the notes, `Director.recap` writes the scene and `client/src/recap.tsx` draws it.
- **Music:** six recordings the owner made with Suno: The Cursed Swan (after Tchaikovsky's Swan Lake) in the lobby, The Devil Thinks, Beautiful Little Lies, The Last Bargain, Intermission in Hell and Devil of the Night. Where each one plays is in `shared/music.ts`. Check the Suno plan's terms before using them outside a private party.
- **Effects:** built from scratch by `scripts/effects.py`, in the key of the theme. Simple live sounds stand in if a file is missing.

Raise `EDITION` in `client/src/sound.ts` after replacing any recording. Nothing is generated or sent anywhere during a game.

## Mini-games
The Devil Among Us, The Devil's Alibi, The Haunted Room, Drawing From Hell, The Infernal Orchestra, Don't Wake the Devil, One More Floor, The Cursed Candle, The Devil's Kitchen, Pillow Fight in Hell and The Cursed Derby are acts between the others. In the first everybody knows the secret word except one. In the second everybody invents an excuse for an absurd charge and the room votes. In the third a room changes while the lights are out. In the fourth everybody draws the same ridiculous thing. In the fifth every phone is an instrument. In the sixth everybody sneaks up to a sleeping devil. In the seventh a lift goes deeper and richer until the rope snaps. In the eighth a candle is thrown around until it explodes. In the ninth everybody shouts for ingredients that are on somebody else's phone. In the tenth pillows fly. In the eleventh six things that are not horses race, and everybody hides which one is theirs. **Mini-games** in the TV lobby opens them for practice, without points. How it works and what is still open is in [docs/MINIGAMES.md](docs/MINIGAMES.md).

## Rehearsal
**Watch a rehearsal** on the first page plays a Classic game with all eleven mini-games, about fifty minutes, with invented questions and pictures and pretend players who follow a script: every kind of round, every power, all the acts and every prize. It opens the secret characters by itself when the show starts and holds back none of the private lines, so it is for the host alone. It never uses a real question. A real phone can join too.

The scenes of each reveal follow the server's clock (`shared/beats.ts`), so a pause, a refresh or a late screen always lands on the right one.

```
npx tsx tests/e2e/rehearsal.ts
```

## Secret characters
In the lobby, five quick taps on your own character (or on the logo below it) open an extra set for the whole room. No password and no settings on the host.

- A room that has not found them plays an ordinary party game: `plansFor` in `server/deck.ts` swaps two acts for ordinary ones, and `bankFor` keeps their questions out of everything else that is drawn, the vote and the last question included. Finding them changes the next game in that room, never the one that is running.
- The drawings and names are in one sealed file, `private/roster.bin`. Its key is in `server/roster.ts`, so this only keeps them out of sight: anyone who reads the code can open it, and so can anyone who hosts a room and knows the taps.
- `scripts/roster-faces.py` lines up the supplied heads with the bodies; `scripts/roster-pack.ts` seals the result. git ignores everything else in `private/`.

## Play from a website
No computer needed on the night: the TV and the phones all open the same address.

1. Sign in at [render.com](https://render.com) with GitHub.
2. Open [this link](https://render.com/deploy?repo=https://github.com/mr-tanq/little-devils) and confirm. [render.yaml](render.yaml) holds the settings, including the free plan.
3. When it says **Live**, open the `onrender.com` address on the TV and choose **Host a game**.

Or choose **New > Web Service**, paste the repository address and enter: build `npm ci --include=dev && npm run build`, start `npm start`, instance type **Free**.

- The free plan sleeps after 15 quiet minutes and takes about a minute to wake. Open rooms keep it awake; a room is lost if it sleeps or redeploys. Do not deploy during a party.
- Any other host works if it runs one always-on Node process with WebSockets behind HTTPS. Set `TRUST_PROXY=1` there. Run **one instance only**, because rooms live in memory.

## Tests
| Command | Covers |
|---|---|
| `npm test` | 451 tests: scoring, question decks, room rules, sockets, photo access |
| `npm run test:e2e` | A full Classic game with six phone browsers and a TV browser, including reloads and a dropped connection. Then the screens at six sizes with twelve players and very long names |
| `npx tsx tests/e2e/powers.ts` | The Devil's Draw and the attack scenes: five against one, mirror, points and places |
| `npx tsx tests/e2e/layouts.ts 6` | The same screens with another number of players |
| `npx tsx tests/e2e/crowd.ts 12 show 3` | A whole rehearsal with any number of players, photographed on the TV and on two phones and checked for clipped, overlapping and tiny things. `games` for the eleven mini-games, `long` for very long names. With twelve it also checks that a thirteenth is turned away |
| `npx tsx tests/e2e/roster.ts` | Secret characters from five taps to the podium. `FAKE_ROSTER=1` uses invented ones |
| `npx tsx tests/e2e/accident.ts` | Hammering on every attack at two speeds and on three networks, texts that are taken back or never sent, and the host's history. Add `taps` or `text` for one half |
| `npx tsx tests/e2e/pictures.ts` | Every picture question once on a TV page; prints ids and counts only, saves nothing |
| `npx tsx tests/e2e/recap.ts` | The Devil's Recap with invented questions: `act` for a whole act really played, `gallery` for every kind of moment, `break` for the verdicts and the stakes before the last act |
| `npx tsx tests/e2e/break.ts` | The ice, the smoke, the dizziness, the moving answers of the Voodoo Curse and the Intermission. `ice`, `smoke`, `curse` or `rest` for one of them |
| `npx tsx tests/e2e/choice.ts` | The Devil's Choice with three real phones: the vote, a tie, nobody voting, a pause, a lost connection. The number of players goes at the end |
| `npx tsx tests/e2e/faces.ts` | No character is ever without a face, even when the pictures are slow |
| `npx tsx tests/e2e/exact.ts` | A number guessed to the digit, a short hand of cards, and the acts before the secret characters are found |
| `npx tsx tests/e2e/impostor.ts 6` | A whole round of The Devil Among Us with 5 to 12 phones |
| `npx tsx tests/e2e/alibi.ts 6` | A whole round of The Devil's Alibi with 3 to 12 phones |
| `npx tsx tests/e2e/haunted.ts 6` | A whole round of The Haunted Room with 3 to 12 phones |
| `npx tsx tests/e2e/drawing.ts 6` | A whole round of Drawing From Hell with 3 to 12 phones |
| `npx tsx tests/e2e/newer.ts sneak 6` | A whole round of Don't Wake the Devil; also `lift` and `candle` |
| `npx tsx tests/e2e/orchestra.ts 6` | A whole round of The Infernal Orchestra with 3 to 12 phones, and whether its sound is on time |
| `npx tsx tests/e2e/lobby.ts` | Every button of the phone's lobby, with normal and secret characters |
| `npx tsx tests/e2e/cast.ts face.jpg` | Pictures of all ten characters with every cartoon face and with a photo |

These use automated Chromium. The TV lobby, question and reveal were also opened in Chromium 69 (2018), standing in for an older TV. **No physical TV or phone has been tested.**

## Known limits
- Restarting the server ends every room.
- Not every fact has been looked up. See [content/REVIEW.md](content/REVIEW.md) (spoilers).

## Differences from the blueprint
- Short countdown and reading phases were added so everyone starts together.
- A Party or Brisk pace setting was added.
- Game lengths are calculated from the actual rounds rather than fixed.
