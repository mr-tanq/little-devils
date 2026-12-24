# Little Devils: asset manifest

Version 1. Generated from `scripts/art-contract.ts` by `npm run art:contract`. Do not edit by hand.

**80 files are needed for release.** Another 49 are optional. The game already runs with stand-ins for all of them, so art can arrive in any order.

## How to hand over art

1. Put finished files in `art-source/`, using the exact paths below.
2. Run `npm run art:import`. It checks size, transparency and the face opening, then shrinks each file for the game.
3. Each imported file replaces its stand-in. No game code changes. `npm run art:status` lists what is still a stand-in.

SVG is accepted wherever the format column says so. Same path, `.svg` ending.

## Make these first

1. **One complete character** (`c01-bramble`: shell and four faces). Send it alone, so we can test the opening with a real photo before the other nine are drawn.
2. **`backgrounds/stage.png`**, because it is on screen most of the game.
3. **`logo/wordmark.png`**.
4. The other nine characters, then the host mascot, powers and reactions.

## Shared style

| Colour | Hex | Use |
|---|---|---|
| Near-black | #131218 | Ink and background |
| Charcoal aubergine | #24212E | Panels |
| Warm bone | #F3E7D2 | Text, highlights |
| Scarlet | #D94146 | Main accent, buttons, active |
| Burgundy | #7A1F2B | Wrong answers (with a cross), panels in darker shades |
| Burnt coral | #F47B6B | Danger, comic error |
| Muted lilac | #AD96E5 | Magic, powers |
| Muted amber | #E4BA6D | Gold, score |

- The figures stand on near-black, so give each one a thin warm-bone or lighter rim. Black outlines alone will disappear.
- Light always comes from the upper left.
- No lettering inside any image except the wordmark and the “×2” stamp.
- Characters must be recognisable at 90 px tall. Test by shrinking.

## Characters

### Layers, from back to front

| Layer | File | Who supplies it |
|---|---|---|
| 0 | Coloured disc in the player’s chosen colour | Code |
| 1 | `back.png`: tail, wings or flame (optional) | Art |
| 2 | `face-*.png` **or** the player’s photo, cut to the opening | Art / player |
| 3 | `shell.png`: the whole figure, with a transparent face opening | Art |
| 4 | Power overlay (ice, wobble, thief, mirror, double) | Art |
| 5 | Reaction overlay at the `fx` point | Art |

The photo sits **behind** the shell. Anything that should overlap the face, such as horns, a fringe, teeth, wax drips or the rim of the opening, is simply part of the shell. No separate foreground file is needed.

### Shell rules

- 1024 × 1024, transparent outside the figure. Do not crop: every layer shares this same grid.
- Keep the figure inside x 51 to 973 and y 41 to 963. Feet touch y = 963 (0.94).
- Leave the face opening **transparent**. If your tool cannot do that, fill it with flat magenta `#FF00FF` and the importer will cut it out.
- The opening may be hand-drawn and wobbly, but it must match the ellipse below to within 20 px. Shell details may overlap up to 15% of it, only at the edges. Keep the centre clear for eyes, nose and mouth.
- Draw a visible, unbroken rim around the opening, at least 8 px thick. It hides the edge of the photo.

### Face files

- 512 × 512, square and **opaque to every edge**. The face fills the dashed square on the template, and the opening trims it.
- Keep eyes, nose and mouth inside the middle 70%.
- All expressions of one character use the same skin colour and the same eye position.

| Expression | Shown when | Direction | Needed |
|---|---|---|---|
| `face-idle.png` | Lobby, waiting, thinking | Deadpan, one eyebrow slightly suspicious | Yes |
| `face-smug.png` | Correct answer, podium, stealing points | Crooked smirk, half-closed eyes | Yes |
| `face-sulk.png` | Wrong answer, missed answer | Theatrical sulk, never humiliating | Yes |
| `face-shock.png` | Frozen, robbed, big reveals | Wide eyes, tiny mouth | Yes |
| `face-blink.png` | Idle blink every few seconds | Same as idle with closed eyes | Optional |

Photos never change expression. For photo players the code uses movement and reaction overlays instead.

### Coordinates

Normalised 0 to 1, with x from the left and y from the top. Multiply by 1024 for pixels. Every character has a drawn guide in `docs/templates/`.

| Character | Opening centre (x, y) | Opening radius (x, y) | Turn | Face square: left, top, side | `tail` pivot | `fx` point | `badge` point |
|---|---|---|---|---|---|---|---|
| `c01-bramble` | 0.515, 0.409 | 0.183, 0.197 | 0° | 0.319, 0.212, 0.393 | 0.8, 0.74 | 0.7583, 0.2813 | 0.5154, 0.7257 |
| `c02-flutter` | 0.502, 0.385 | 0.184, 0.204 | 0° | 0.298, 0.181, 0.409 | 0.5, 0.56 | 0.7465, 0.2522 | 0.502, 0.7093 |
| `c03-chomp` | 0.524, 0.367 | 0.195, 0.208 | 0° | 0.316, 0.159, 0.416 | 0.84, 0.78 | 0.7791, 0.2319 | 0.5236, 0.6949 |
| `c04-stitch` | 0.528, 0.376 | 0.201, 0.213 | 0° | 0.315, 0.163, 0.426 | 0.78, 0.8 | 0.7892, 0.2373 | 0.5281, 0.7086 |
| `c05-owl` | 0.496, 0.375 | 0.193, 0.201 | 0° | 0.295, 0.174, 0.403 | 0.5, 0.86 | 0.749, 0.2444 | 0.4959, 0.6966 |
| `c06-shade` | 0.513, 0.371 | 0.179, 0.231 | 0° | 0.282, 0.141, 0.462 | 0.66, 0.84 | 0.7521, 0.2215 | 0.5128, 0.7222 |
| `c07-wick` | 0.529, 0.452 | 0.18, 0.225 | 0° | 0.304, 0.228, 0.45 | 0.5, 0.16 | 0.7695, 0.3063 | 0.5291, 0.7973 |
| `c08-bog` | 0.502, 0.399 | 0.253, 0.225 | 0° | 0.248, 0.145, 0.506 | 0.16, 0.8 | 0.8147, 0.2525 | 0.5015, 0.7435 |
| `c09-shell` | 0.501, 0.331 | 0.236, 0.274 | 0° | 0.227, 0.056, 0.549 | 0.5, 0.52 | 0.7966, 0.1525 | 0.5011, 0.7254 |
| `c10-kettle` | 0.506, 0.388 | 0.215, 0.228 | 0° | 0.277, 0.159, 0.457 | 0.86, 0.52 | 0.7808, 0.239 | 0.5057, 0.736 |

- `tail`: the point `back.png` swings around.
- `fx`: centre of the sweat drop, stars or thought bubble.
- `badge`: where the thief’s glove aims and the ×2 stamp lands.

If a drawing works better with a different opening, tell us the new numbers. They are data, not code. Agree on them before drawing the expressions.

### Movement

The code moves the whole figure as one piece, pivoting at the feet (0.5, 0.94): breathing, squash and stretch, hop, wobble, shiver and freeze. `back.png` swings up to 8° around `tail`. Nothing else is jointed, so arms and legs are part of the shell. Leave 5% of empty space around the figure for movement.

### The ten characters

These briefs are a starting point. Silhouettes may change as long as the opening fits.

| Character | Silhouette | Details |
|---|---|---|
| `c01-bramble` (The Devil) | Small, proud devil | Two ridged horns, pointed ears, white collar, high boots, arrow tail |
| `c02-flutter` (The Vampire) | Neat vampire in a wide cape | White streak in the hair, tall red collar, waistcoat, brooch |
| `c03-chomp` (The Creature) | Stitched-together creature | Messy hair, neck bolts, red scarf, tailcoat |
| `c04-stitch` (The Mummy) | Mummy coming undone | Loose bandages, tufts of hair, red sash |
| `c05-owl` (The Werewolf) | Shaggy werewolf | Uneven ears, thick mane, torn shirt, bushy tail, big claws |
| `c06-shade` (The Ghost) | Ragged floating ghost | Smoky wisps, torn hem, no feet |
| `c07-wick` (The Witch) | Witch under an enormous hat | Bent red hat, wild curls, short cape, belt |
| `c08-bog` (The Zombie) | Sleepy zombie | Exposed brow, large ears, torn shirt, bare knees |
| `c09-shell` (The Skeleton) | Well-dressed skeleton | Cracked skull, open red coat, visible ribs |
| `c10-kettle` (The Reaper) | Small, patient reaper | Deep hood, long robe, rope belt with a moon charm |

### Character files

- `characters/c01-bramble/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c02-flutter/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c03-chomp/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c04-stitch/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c05-owl/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c06-shade/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c07-wick/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c08-bog/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c09-shell/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`
- `characters/c10-kettle/`: `shell.png`, `face-idle.png`, `face-smug.png`, `face-sulk.png`, `face-shock.png`, optional `face-blink.png` and `back.png`

Shell: PNG-32, up to 1.5 MB. Faces: PNG-24, up to 500 KB. Back: PNG-32, up to 800 KB.

## Host mascot

| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |
|---|---|---|---|---|---|---|---|
| `mc/idle.png` | Master of ceremonies: Arms folded, unimpressed | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV corner next to the quip. Feet on y = 0.96, x = 0.5 | Yes |
| `mc/point.png` | Master of ceremonies: Pointing to the viewer’s right (the code mirrors it for left) | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV corner next to the quip. Feet on y = 0.96, x = 0.5 | Yes |
| `mc/shrug.png` | Master of ceremonies: Big theatrical shrug | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV corner next to the quip. Feet on y = 0.96, x = 0.5 | Optional |
| `mc/gasp.png` | Master of ceremonies: Hands on cheeks, scandalised | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV corner next to the quip. Feet on y = 0.96, x = 0.5 | Yes |
| `mc/bow.png` | Master of ceremonies: Deep insincere bow | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV corner next to the quip. Feet on y = 0.96, x = 0.5 | Optional |
| `mc/evil-laugh.png` | Master of ceremonies: Laughing at somebody’s misfortune | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV, during reveals, attacks and the recap. Feet on y = 0.96, x = 0.5. The older poses stand in for it | Optional |
| `mc/facepalm.png` | Master of ceremonies: Hand over the face | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV, during reveals, attacks and the recap. Feet on y = 0.96, x = 0.5. The older poses stand in for it | Optional |
| `mc/slow-clap.png` | Master of ceremonies: A slow, ironic clap | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV, during reveals, attacks and the recap. Feet on y = 0.96, x = 0.5. The older poses stand in for it | Optional |
| `mc/suspicious.png` | Master of ceremonies: Chin in hand, one eye narrowed | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV, during reveals, attacks and the recap. Feet on y = 0.96, x = 0.5. The older poses stand in for it | Optional |
| `mc/impressed.png` | Master of ceremonies: Reluctant thumb up, wide eyes | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV, during reveals, attacks and the recap. Feet on y = 0.96, x = 0.5. The older poses stand in for it | Optional |
| `mc/grand-finale.png` | Master of ceremonies: Arms wide open | 1000 × 1250 | Transparent | PNG-32 | 1.5 MB | TV, during reveals, attacks and the recap. Feet on y = 0.96, x = 0.5. The older poses stand in for it | Optional |

## Backgrounds

Text sits on top of these. See `docs/templates/stage-safe-area.png`.

- Quiet zone, x 0.10 to 0.90 and y 0.12 to 0.81: average brightness under 20%, no sharp detail, no light spots.
- Put curtains, props, moonlight and crooked architecture in the outer 10% on each side and along the top.
- Also crops to 4:3, so nothing important in the outer 12.5% on the left and right that must stay visible.

| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |
|---|---|---|---|---|---|---|---|
| `backgrounds/recap.png` | The theatre between two acts, footlights lit | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV recap after an act. The stage stands in for it | Optional |
| `backgrounds/lobby.png` | Crooked theatre at midnight, curtains half open | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV lobby | Yes |
| `backgrounds/stage.png` | Quiet version of the same stage for reading questions | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV questions and reveals. The code tints it for each round type | Yes |
| `backgrounds/podium.png` | Same stage, three uneven plinths, spotlight | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV podium. Plinth tops at y = 0.70 (centre), 0.76 (left), 0.80 (right); x = 0.50, 0.29, 0.71 | Yes |
| `backgrounds/final.png` | Same stage with the lights out and one candle-lit table | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV final wager and final question | Optional |
| `backgrounds/mini-impostor.png` | Gothic interrogation chamber by candlelight | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV, The Devil Among Us. bg/final stands in for it. See docs/MINIGAMES.md | Optional |
| `backgrounds/mini-impostor-reveal.png` | The same chamber with one spotlight in the middle | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV, The Devil Among Us, from the moment the devil is named. The devil stands at x = 0.50, y = 0.93 | Optional |
| `backgrounds/mini-alibi.png` | The infernal court, scales above an empty dark stage | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV, The Devil’s Alibi, the whole round. The scales end at y = 0.25 | Optional |
| `backgrounds/mini-drawing.png` | The cursed atelier, easel and frames around an empty dark middle | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV, Drawing From Hell, the whole round. Free from x = 0.19 to 0.80 | Optional |
| `backgrounds/mini-orchestra.png` | The infernal stage: curtains, a dark organ at the back, an empty floor | 1600 × 900 | Opaque | PNG-24 or WebP | 6 MB | TV, The Infernal Orchestra, the whole round. The band stands on y = 0.81 | Optional |
| `backgrounds/phone.png` | Dark, very quiet backstage texture | 1080 × 1920 | Opaque | PNG-24 or WebP | 3 MB | Phone join and waiting screens only | Optional |

## Logo

| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |
|---|---|---|---|---|---|---|---|
| `logo/wordmark.png` | LITTLE DEVILS wordmark on two lines, no tagline inside | 2000 × 1000 | Transparent | SVG or PNG-32 | 1.5 MB | TV lobby at about 620 px wide, phone home at about 260 px | Yes |
| `logo/mark.png` | Small symbol that still reads at 32 px | 1024 × 1024 | Transparent | SVG or PNG-32 | 800 KB | Browser tab, phone header | Yes |

The tagline “Good friends. Bad intentions.” is set as live text by the code.

## Powers

Overlays use the character grid: 1024 × 1024, same feet line, face normally between y 0.18 and 0.75. Never cover the middle of the face with more than 50% opacity.

| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |
|---|---|---|---|---|---|---|---|
| `powers/ice-icon.png` | Three-pronged ice shard with a cartoon crack | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/wobble-icon.png` | Lopsided spiral bell | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/thief-icon.png` | Sneaky glove pinching a coin | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/mirror-icon.png` | Cracked hand mirror | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/double-icon.png` | Two-tone “×2” stamp | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/smoke-icon.png` | Little iron cauldron or bomb with a skull, pouring out curling dark smoke | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/luck-icon.png` | Four-leaf clover in crimson and gold with two small devil horns | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/voodoo-icon.png` | Original gothic rag doll: burlap, button eyes, stitched mouth, two pins, small red heart | 512 × 512 | Transparent | SVG or PNG-32 | 400 KB | Phone power buttons (56 px), TV announcements (160 px) | Yes |
| `powers/ice-overlay.png` | Frost and cracks around the outside of the figure. Keep the middle 45% clear. | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/wobble-overlay.png` | Swirls and small stars circling the head | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/thief-overlay.png` | Glove reaching in from the right edge towards the badge point | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/mirror-overlay.png` | Cracked glass panes in an arc in front of the figure, at most 50% opaque | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/double-overlay.png` | Crooked two-tone stamp mark, lower third | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/smoke-overlay.png` | Thick curling smoke rising along both sides and over the feet. Keep the middle 45% clear. | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/luck-overlay.png` | Gold sparks and small crimson clovers floating around the outside of the figure | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/voodoo-overlay.png` | Three long pins with round heads stuck in from the edges, and a loose loop of red thread around the figure | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `cards/back.png` | Back of a cursed playing card: burgundy, tarnished gold frame, horned emblem in the middle, the same upside down | 1024 × 1536 | Transparent | PNG-32 | 4 MB | The Devil’s Draw, on the TV and on every phone | Yes |
| `cards/front.png` | Empty face of the same card: title line, room for the icon, lower explanation. The game writes the words | 1024 × 1536 | Transparent | PNG-32 | 4 MB | Every power card on a phone | Yes |

## Reaction overlays

| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |
|---|---|---|---|---|---|---|---|
| `fx/sweat.png` | One fat cartoon sweat drop | 256 × 256 | Transparent | SVG or PNG-32 | 150 KB | At the character’s fx point: wrong answers | Yes |
| `fx/stars.png` | Cluster of three crooked stars | 256 × 256 | Transparent | SVG or PNG-32 | 150 KB | At the fx point: right answers | Yes |
| `fx/dots.png` | Thought bubble with three dots | 256 × 256 | Transparent | SVG or PNG-32 | 150 KB | At the fx point: still thinking | Yes |
| `fx/crown.png` | Bent crown | 512 × 384 | Transparent | SVG or PNG-32 | 300 KB | Winner on the podium, above the head | Yes |
| `fx/gloom-cloud.png` | A small rain cloud | 1024 × 1024 | Transparent | PNG-32 | 900 KB | TV reveals and the recap, one at a time | Optional |
| `fx/streak-flames.png` | Flames with an open middle | 1024 × 1024 | Transparent | PNG-32 | 900 KB | TV reveals and the recap, one at a time | Optional |
| `fx/bat-flurry.png` | Three bats | 1024 × 1024 | Transparent | PNG-32 | 900 KB | TV reveals and the recap, one at a time | Optional |
| `fx/exact-burst.png` | A ring of sparks with an open middle | 1024 × 1024 | Transparent | PNG-32 | 900 KB | TV reveals and the recap, one at a time | Optional |
| `fx/confetti.png` | Single crooked star, white, the code colours it | 128 × 128 | Transparent | SVG or PNG-32 | 60 KB | Podium confetti | Optional |

## Quiz images

**You do not need to supply any.** All 30 picture questions already have finished original drawings, checked against their answers. They are part of the content, not stand-ins.

You may restyle them to match your characters. The answer depends on what is visible, so a new version must follow the constraint exactly, and the question is checked again after import. Source files go in `art-source/quiz/`, with no text and no answer in the picture apart from the numbers listed.

### Blink & Miss It: 1600 × 900, opaque

| File | Question | Answer | The picture must show exactly |
|---|---|---|---|
| `quiz/bl-01.png` | How many potion bottles were green? | 5 | Two shelves of 7 bottles each: 5 green, 3 purple, 3 red, 3 yellow |
| `quiz/bl-02.png` | How many candles were burning? | 4 | 6 candles in a row: 4 burning, 2 out |
| `quiz/bl-03.png` | What colour was the cat wearing the crown? | Pink | 5 cats in a row: orange, grey, pink with a crown, purple, white |
| `quiz/bl-04.png` | How many bats were in the sky? | 9 | 9 bats in a night sky with a moon, none hidden or touching |
| `quiz/bl-05.png` | What time did the big clock show? | 7:15 | One large clock with numbers. Short hand just past 7, long hand on 3 |
| `quiz/bl-06.png` | What colour was the balloon of the ghost in the middle? | Blue | 5 ghosts in a row, each under one balloon: red, yellow, blue, green, purple |
| `quiz/bl-07.png` | Which of these was NOT on the table? | An umbrella | A table with a skull, cup, crown, fish, hat, key and mushroom. No umbrella |
| `quiz/bl-08.png` | How many pumpkins looked sad? | 3 | 8 pumpkins: 5 smiling, 3 sad |
| `quiz/bl-09.png` | What colour was the book lying flat on the shelf? | Yellow | 5 upright books (red, blue, green, purple, orange) and 1 yellow book lying flat |
| `quiz/bl-10.png` | What was the green devil holding up? | A crown | 5 devils: red with umbrella, purple with fish, green with crown, blue with bottle, pink with balloon |
| `quiz/bl-11.png` | Which numbered hook had no key? | 6 | 8 hooks numbered 1 to 8, a key on each except number 6 |
| `quiz/bl-12.png` | How many spots did the biggest mushroom have? | 5 | 3 mushrooms: small with 3 spots, the biggest with 5, medium with 7 |
| `quiz/bl-13.png` | What was floating in front of the moon? | An umbrella | A night sky with an umbrella in front of the moon. 2 bats and a ghost elsewhere |
| `quiz/bl-14.png` | How many of the spider’s legs were wearing socks? | 5 | A spider with 8 clear legs, 5 of them wearing socks |
| `quiz/bl-15.png` | Whose portrait was hanging upside down? | The ghost | 4 framed portraits: cat, skull, ghost upside down, devil |

### Mystery Reveal: 1200 × 900, opaque

One object, centred, filling 60 to 80% of the picture, on a plain background. The importer makes the three disguised stages itself.

| File | Answer | Wrong options it must not look like when clear | Disguise |
|---|---|---|---|
| `quiz/my-gp-01.png` | A Greek temple | A piano, A radiator, A birthday cake | Pixels |
| `quiz/my-gp-02.png` | A bison | A bear, A walnut, A haystack | Close-up |
| `quiz/my-nl-01.png` | A windmill | A lighthouse, A rocket, A ceiling fan | Pixels |
| `quiz/my-nl-02.png` | A bicycle | A pair of glasses, A wheelchair, A drum kit | Blur |
| `quiz/my-nl-03.png` | A wooden shoe | A canoe, A banana, A slipper | Close-up |
| `quiz/my-nl-04.png` | A tulip | A torch, A lollipop, A flamingo | Blur |
| `quiz/my-wo-01.png` | A hot-air balloon | A light bulb, An ice cream, A parachutist | Pixels |
| `quiz/my-wo-02.png` | A lighthouse | A barber’s pole, A chess rook, A chimney | Close-up |
| `quiz/my-fo-01.png` | A pineapple | A hand grenade, A hedgehog, A parrot | Blur |
| `quiz/my-fo-02.png` | A pretzel | A shoelace, A snake, A pair of glasses | Pixels |
| `quiz/my-ge-01.png` | A cassette tape | A camera, A toaster, A game cartridge | Pixels |
| `quiz/my-ge-02.png` | A game controller | A telephone, A bow tie, A bat | Close-up |
| `quiz/my-po-01.png` | An electric guitar | An axe, A lobster, A tennis racket | Blur |
| `quiz/my-wt-01.png` | An octopus | A chandelier, A jellyfish, A bunch of carrots | Close-up |
| `quiz/my-wt-02.png` | A snail | A cinnamon roll, A teapot, A wheelbarrow | Pixels |

## Starting prompt for an image tool

Use this for a shell, with the character’s template attached as a layout reference:

> Original character for an adult party game. [silhouette and details from the table]. Mischievous gothic comedy, dry and deadpan, black ink illustration with visible hand-cut edges, subtle print grain, muted colours, thin warm-bone rim light from the upper left. Full body, facing the viewer, standing. Where the face would be there is one large empty oval opening, filled with flat magenta #FF00FF, placed exactly as in the reference. No face, no text, no shadow on the ground, transparent background, 1024 × 1024. Do not resemble any existing film, series or game character.

Image tools rarely hit the opening exactly. If a drawing is off, send it anyway with the real centre and size of the opening.

## Licence

By adding a file you confirm that it is original and yours to use. Sound needs nothing from you: the game makes its own cues.
