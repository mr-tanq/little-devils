# Little Devils: asset manifest

Version 1. Generated from `scripts/art-contract.ts` by `npm run art:contract`. Do not edit by hand.

**72 files are needed for release.** Another 25 are optional. The game already runs with stand-ins for all of them, so art can arrive in any order.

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
- Draw a visible rim around the opening, 10 to 18 px thick. It hides the edge of the photo.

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
| `c01-bramble` | 0.50, 0.52 | 0.23, 0.25 | 0° | 0.25, 0.27, 0.50 | 0.8, 0.74 | 0.8, 0.2 | 0.5, 0.87 |
| `c02-flutter` | 0.50, 0.40 | 0.19, 0.235 | 0° | 0.265, 0.165, 0.47 | 0.5, 0.56 | 0.76, 0.16 | 0.5, 0.72 |
| `c03-chomp` | 0.50, 0.46 | 0.24, 0.23 | 0° | 0.26, 0.22, 0.48 | 0.84, 0.78 | 0.84, 0.16 | 0.5, 0.82 |
| `c04-stitch` | 0.50, 0.44 | 0.21, 0.25 | -4° | 0.25, 0.19, 0.50 | 0.78, 0.8 | 0.78, 0.18 | 0.5, 0.8 |
| `c05-owl` | 0.50, 0.43 | 0.23, 0.23 | 0° | 0.27, 0.20, 0.46 | 0.5, 0.86 | 0.8, 0.16 | 0.5, 0.78 |
| `c06-shade` | 0.48, 0.42 | 0.20, 0.25 | 5° | 0.23, 0.17, 0.50 | 0.66, 0.84 | 0.76, 0.2 | 0.48, 0.77 |
| `c07-wick` | 0.50, 0.50 | 0.19, 0.24 | 0° | 0.26, 0.26, 0.48 | 0.5, 0.16 | 0.78, 0.26 | 0.5, 0.83 |
| `c08-bog` | 0.50, 0.46 | 0.24, 0.22 | 0° | 0.26, 0.22, 0.48 | 0.16, 0.8 | 0.84, 0.22 | 0.5, 0.8 |
| `c09-shell` | 0.50, 0.41 | 0.21, 0.25 | 0° | 0.25, 0.16, 0.50 | 0.5, 0.52 | 0.79, 0.16 | 0.5, 0.73 |
| `c10-kettle` | 0.48, 0.53 | 0.22, 0.225 | 0° | 0.255, 0.305, 0.45 | 0.86, 0.52 | 0.8, 0.2 | 0.48, 0.84 |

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
| `c01-bramble` (Bramble) | Round, thorny ball on tiny legs | Uneven thorns all around, two crooked horns, stubby hands on hips |
| `c02-flutter` (Flutter) | Tall, narrow and moth-like | Feathered antennae, ragged folded wings as a cloak, long thin legs |
| `c03-chomp` (Chomp) | Square gremlin, wider than it should be | Big underbite whose teeth overlap the bottom of the face opening, one chipped horn |
| `c04-stitch` (Patch) | Slumped, sleepy, stuffed | Visible stitches, odd patches, one floppy horn, a button on the chest |
| `c05-owl` (Hoot) | Crooked little owl, leaning | Tufted brows of different heights, folded wings, enormous talons |
| `c06-shade` (Shade) | Restless shadow with mismatched ears | One long ear and one short, smoky lower edge instead of feet, thin fingers |
| `c07-wick` (Wick) | Lopsided candle that got ideas | Wax drips over the top of the face opening, bent wick with a small flame, saucer for feet |
| `c08-bog` (Bog) | Wide swamp thing, almost no neck | Two eye-bumps on top, dripping weeds, webbed hands, tiny crown of reeds |
| `c09-shell` (Yolko) | Cracked egg on long legs | Broken shell edge as a hat and a collar, small bat wings, dignified shoes |
| `c10-kettle` (Kettle) | Haunted teapot with an attitude | Lid as a hat, bent spout, handle as an arm on the hip, clawed feet |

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

## Backgrounds

Text sits on top of these. See `docs/templates/stage-safe-area.png`.

- Quiet zone, x 0.10 to 0.90 and y 0.12 to 0.81: average brightness under 20%, no sharp detail, no light spots.
- Put curtains, props, moonlight and crooked architecture in the outer 10% on each side and along the top.
- Also crops to 4:3, so nothing important in the outer 12.5% on the left and right that must stay visible.

| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |
|---|---|---|---|---|---|---|---|
| `backgrounds/lobby.png` | Crooked theatre at midnight, curtains half open | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV lobby | Yes |
| `backgrounds/stage.png` | Quiet version of the same stage for reading questions | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV questions and reveals. The code tints it for each round type | Yes |
| `backgrounds/podium.png` | Same stage, three uneven plinths, spotlight | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV podium. Plinth tops at y = 0.70 (centre), 0.76 (left), 0.80 (right); x = 0.50, 0.29, 0.71 | Yes |
| `backgrounds/final.png` | Same stage with the lights out and one candle-lit table | 2560 × 1440 | Opaque | PNG-24 or WebP | 6 MB | TV final wager and final question | Optional |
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
| `powers/ice-overlay.png` | Frost and cracks around the outside of the figure. Keep the middle 45% clear. | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/wobble-overlay.png` | Swirls and small stars circling the head | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/thief-overlay.png` | Glove reaching in from the right edge towards the badge point | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/mirror-overlay.png` | Cracked glass panes in an arc in front of the figure, at most 50% opaque | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |
| `powers/double-overlay.png` | Crooked two-tone stamp mark, lower third | 1024 × 1024 | Transparent | PNG-32 | 1 MB | On top of a character, same 1024 grid, layer 4 | Yes |

## Reaction overlays

| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |
|---|---|---|---|---|---|---|---|
| `fx/sweat.png` | One fat cartoon sweat drop | 256 × 256 | Transparent | SVG or PNG-32 | 150 KB | At the character’s fx point: wrong answers | Yes |
| `fx/stars.png` | Cluster of three crooked stars | 256 × 256 | Transparent | SVG or PNG-32 | 150 KB | At the fx point: right answers | Yes |
| `fx/dots.png` | Thought bubble with three dots | 256 × 256 | Transparent | SVG or PNG-32 | 150 KB | At the fx point: still thinking | Yes |
| `fx/crown.png` | Bent crown | 512 × 384 | Transparent | SVG or PNG-32 | 300 KB | Winner on the podium, above the head | Yes |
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
