# Little Devils
**Good friends. Bad intentions.** A party game for one TV and 2 to 10 phones. Nobody installs an app.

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
Ten kinds of round, eight powers and a secret last bet. Every act opens with the Devil's Draw: three private cards each, one card per round at most, and whatever is left burns when the act ends. Right answers pay 10, 8, 6, 4, 2 and then 1 point, in the order they came in; which powers fit which round is in `WORKS` in `shared/info.ts`. Quick has 12 rounds, Classic 22 and Full 36. The lobby shows the longest each can take. Difficulty, powers, picture rounds and pace are under **Change**.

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

- **Host:** 74 lines, written in `shared/voice.ts`, recorded once on a computer with `scripts/voice.py` and `scripts/voice-master.py`. The actor is invented: `scripts/host.wav` was made from a written description with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0). If the TV has no sound, most lines are written instead.
- **Music:** six recordings the owner made with Suno: The Cursed Swan (after Tchaikovsky's Swan Lake) in the lobby, The Devil Thinks, Beautiful Little Lies, The Last Bargain, Intermission in Hell and Devil of the Night. Where each one plays is in `shared/music.ts`. Check the Suno plan's terms before using them outside a private party.
- **Effects:** built from scratch by `scripts/effects.py`, in the key of the theme. Simple live sounds stand in if a file is missing.

Raise `EDITION` in `client/src/sound.ts` after replacing any recording. Nothing is generated or sent anywhere during a game.

## Rehearsal
**Watch a rehearsal** on the first page plays a short show with invented questions and pretend players, clearly labelled. It never uses a real question, so the host can watch it without spoilers. A real phone can join too.

The scenes of each reveal follow the server's clock (`shared/beats.ts`), so a pause, a refresh or a late screen always lands on the right one.

```
npx tsx tests/e2e/rehearsal.ts
```

## Private characters
A group can add characters of its own. This repository is public, so their drawings and names must never be committed as they are: git ignores everything in `private/` except the one encrypted file the game reads, `private/roster.bin`.

- `scripts/roster-faces.py` lines up the supplied heads with the bodies; `scripts/roster-pack.ts` seals the result with AES-256-GCM.
- The server needs `ROSTER_KEY` (64 hexadecimal characters) and `ROSTER_WORD` (5 or more characters) in its environment. Without them, nothing changes in the game.
- In the lobby, five quick taps on your own character (or on the logo below it) ask for the word. One right answer opens the characters for that room only. Drawings then travel like photos: with a room token, never cached.
- The word is limited to a few guesses a minute. Anyone who is in an opened room can see the drawings, and can of course take a screenshot.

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
| `npm test` | 109 tests: scoring, question decks, room rules, sockets, photo access |
| `npm run test:e2e` | A full Classic game with six phone browsers and a TV browser, including reloads and a dropped connection. Then 36 screens at six sizes with ten players and very long names |
| `npx tsx tests/e2e/powers.ts` | The Devil's Draw and the attack scenes: five against one, mirror, points and places |
| `npx tsx tests/e2e/layouts.ts 6` | The same screens with another number of players |
| `npx tsx tests/e2e/roster.ts` | Private characters from five taps to the podium. `FAKE_ROSTER=1` uses invented ones |
| `npx tsx tests/e2e/cast.ts face.jpg` | Pictures of all ten characters with every cartoon face and with a photo |

These use automated Chromium. The TV lobby, question and reveal were also opened in Chromium 69 (2018), standing in for an older TV. **No physical TV or phone has been tested.**

## Known limits
- Restarting the server ends every room.
- Not every fact has been looked up. See [content/REVIEW.md](content/REVIEW.md) (spoilers).

## Differences from the blueprint
- Short countdown and reading phases were added so everyone starts together.
- A Party or Brisk pace setting was added.
- Game lengths are calculated from the actual rounds rather than fixed.
