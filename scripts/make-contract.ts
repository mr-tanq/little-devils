import { mkdirSync, writeFileSync, existsSync, readFileSync, copyFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ASSETS, CREATURES, EXPRESSIONS, GROUND } from './art-contract.js';
import { standIn } from './stand-ins.js';
import { SCENES } from '../content/scenes.js';
import { PICTURES } from '../content/pictures.js';

const BLINK: Record<string, string> = {"bl-01": "Two shelves of 7 bottles each: 5 green, 3 purple, 3 red, 3 yellow", "bl-02": "6 candles in a row: 4 burning, 2 out", "bl-03": "5 cats in a row: orange, grey, pink with a crown, purple, white", "bl-04": "9 bats in a night sky with a moon, none hidden or touching", "bl-05": "One large clock with numbers. Short hand just past 7, long hand on 3", "bl-06": "5 ghosts in a row, each under one balloon: red, yellow, blue, green, purple", "bl-07": "A table with a skull, cup, crown, fish, hat, key and mushroom. No umbrella", "bl-08": "8 pumpkins: 5 smiling, 3 sad", "bl-09": "5 upright books (red, blue, green, purple, orange) and 1 yellow book lying flat", "bl-10": "5 devils: red with umbrella, purple with fish, green with crown, blue with bottle, pink with balloon", "bl-11": "8 hooks numbered 1 to 8, a key on each except number 6", "bl-12": "3 mushrooms: small with 3 spots, the biggest with 5, medium with 7", "bl-13": "A night sky with an umbrella in front of the moon. 2 bats and a ghost elsewhere", "bl-14": "A spider with 8 clear legs, 5 of them wearing socks", "bl-15": "4 framed portraits: cat, skull, ghost upside down, devil"};
const OUT = 'client/public/art', MAN = 'client/src/art/manifest.json';
const write = (f: string, s: string | Buffer) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };
const old = existsSync(MAN) ? JSON.parse(readFileSync(MAN, 'utf8')) : { assets: {} };
const assets: Record<string, { file: string; final: boolean }> = {};
for (const a of ASSETS) {
  if (old.assets[a.id]?.final) { assets[a.id] = old.assets[a.id]; continue; }
  const s = standIn(a.id); if (!s) continue;
  const file = a.file.replace(/\.png$/, '.svg');
  write(`${OUT}/${file}`, s); assets[a.id] = { file, final: false };
}
write(MAN, JSON.stringify({ version: 1, ground: GROUND, creatures: CREATURES.map(({ id, name, aperture, tail, fx, badge }) => ({ id, name, aperture, tail, fx, badge })), assets }, null, 1));

// Templates: one guide per creature plus the stage safe area.
const px = (n: number) => Math.round(n * 1024);
const png = (svg: string) => new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng();
const T = (x: number, y: number, t: string, c = '#131218', s = 22) => `<text x="${x}" y="${y}" font-size="${s}" font-family="DejaVu Sans, Liberation Sans" fill="${c}">${t}</text>`;
for (const c of CREATURES) {
  const a = c.aperture, k = 2 * Math.max(a.rx, a.ry);
  write(`docs/templates/${c.id}.png`, png(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#fff"/><path d="${Array.from({ length: 9 }, (_, i) => `M${(i + 1) * 102.4} 0V1024M0 ${(i + 1) * 102.4}H1024`).join('')}" stroke="#ddd" fill="none"/><rect x="51" y="41" width="922" height="922" fill="none" stroke="#5b8def" stroke-width="4" stroke-dasharray="14 10"/>${T(60, 72, 'Keep all art inside the blue line', '#2b57b0')}<path d="M0 ${px(GROUND)}H1024" stroke="#3f9d5f" stroke-width="4"/>${T(60, px(GROUND) + 30, 'Feet stand here: y = ' + px(GROUND), '#22703d')}<rect x="${px(a.cx - k / 2)}" y="${px(a.cy - k / 2)}" width="${px(k)}" height="${px(k)}" fill="none" stroke="#999" stroke-width="3" stroke-dasharray="6 6"/><ellipse cx="${px(a.cx)}" cy="${px(a.cy)}" rx="${px(a.rx)}" ry="${px(a.ry)}" transform="rotate(${a.rot} ${px(a.cx)} ${px(a.cy)})" fill="#ff00ff" fill-opacity=".35" stroke="#c000c0" stroke-width="5"/>${T(px(a.cx) - 120, px(a.cy), 'FACE OPENING', '#700070', 28)}${T(px(a.cx) - 150, px(a.cy) + 34, `centre ${px(a.cx)}, ${px(a.cy)}`, '#700070')}${T(px(a.cx) - 150, px(a.cy) + 62, `size ${px(a.rx * 2)} x ${px(a.ry * 2)}, turn ${a.rot}°`, '#700070')}${([['tail', c.tail, '#c0392b'], ['fx', c.fx, '#e08a00'], ['badge', c.badge, '#2b57b0']] as const).map(([n, p, col]) => `<circle cx="${px(p[0])}" cy="${px(p[1])}" r="12" fill="${col}"/>${T(px(p[0]) + 18, px(p[1]) + 8, n, col)}`).join('')}${T(330, 30, c.id + ' template, 1024 x 1024', '#131218')}</svg>`));
}
write('docs/templates/stage-safe-area.png', png(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#24212E"/><rect x="64" y="36" width="1152" height="648" fill="none" stroke="#F47B6B" stroke-width="3" stroke-dasharray="12 8"/><rect x="128" y="86" width="1024" height="500" fill="#131218" stroke="#C9EF78" stroke-width="3"/>${T(150, 126, 'Quiet zone: text sits here. Dark, low contrast, no detail.', '#C9EF78', 24)}${T(76, 62, 'TV safe area (5%)', '#F47B6B', 18)}${T(150, 640, 'Player strip: x 0.10 to 0.90, y 0.83 to 0.97. Keep the floor plain.', '#F3E7D2', 20)}${T(500, 706, 'Decoration belongs outside the quiet zone', '#E4BA6D', 18)}</svg>`));
// Contact sheet of the stand-ins, assembled exactly as the game does it.
const sheet = CREATURES.map((c, i) => { const a = c.aperture, k = 2 * Math.max(a.rx, a.ry) * 1024; const inner = (id: string) => standIn(id)!.replace(/^<svg[^>]*>|<\/svg>$/g, ''); const e = ['idle', 'smug', 'sulk', 'shock'][i % 4];
  return `<g transform="translate(${(i % 5) * 400} ${Math.floor(i / 5) * 440}) scale(.39)"><rect x="20" y="20" width="984" height="1060" rx="40" fill="#24212E"/><g>${inner(`${c.id}/back`)}</g><clipPath id="k${i}"><ellipse cx="${a.cx * 1024}" cy="${a.cy * 1024}" rx="${a.rx * 1040}" ry="${a.ry * 1040}" transform="rotate(${a.rot} ${a.cx * 1024} ${a.cy * 1024})"/></clipPath><g clip-path="url(#k${i})"><g transform="translate(${a.cx * 1024 - k / 2} ${a.cy * 1024 - k / 2}) scale(${k / 512})">${inner(`${c.id}/face-${e}`)}</g></g>${inner(`${c.id}/shell`).replace(/id="h"/, `id="h${i}"`).replace(/url\(#h\)/, `url(#h${i})`)}${T(400, 1050, c.name, '#F3E7D2', 52)}</g>`; }).join('');
write('docs/character-sheet-stand-ins.png', png(`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="880"><rect width="2000" height="880" fill="#131218"/>${sheet}</svg>`));

const rows = (f: string) => ASSETS.filter(a => a.family === f).map(a => `| \`${a.file}\` | ${a.purpose} | ${a.w} × ${a.h} | ${a.alpha === 'required' ? 'Transparent' : 'Opaque'} | ${a.format} | ${a.maxKB >= 1000 ? a.maxKB / 1000 + ' MB' : a.maxKB + ' KB'} | ${a.placement} | ${a.required ? 'Yes' : 'Optional'} |`).join('\n');
const head = '| File | What it shows | Size (px) | Background | Format | Max size | Where it is used | Needed |\n|---|---|---|---|---|---|---|---|\n';
const n3 = (n: number) => n.toFixed(3).replace(/0$/, '');
const must = ASSETS.filter(a => a.required).length;
write('docs/ASSET_MANIFEST.md', `# Little Devils: asset manifest

Version 1. Generated from \`scripts/art-contract.ts\` by \`npm run art:contract\`. Do not edit by hand.

**${must} files are needed for release.** Another ${ASSETS.length - must} are optional. The game already runs with stand-ins for all of them, so art can arrive in any order.

## How to hand over art

1. Put finished files in \`art-source/\`, using the exact paths below.
2. Run \`npm run art:import\`. It checks size, transparency and the face opening, then shrinks each file for the game.
3. Each imported file replaces its stand-in. No game code changes. \`npm run art:status\` lists what is still a stand-in.

SVG is accepted wherever the format column says so. Same path, \`.svg\` ending.

## Make these first

1. **One complete character** (\`c01-bramble\`: shell and four faces). Send it alone, so we can test the opening with a real photo before the other nine are drawn.
2. **\`backgrounds/stage.png\`**, because it is on screen most of the game.
3. **\`logo/wordmark.png\`**.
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
| 1 | \`back.png\`: tail, wings or flame (optional) | Art |
| 2 | \`face-*.png\` **or** the player’s photo, cut to the opening | Art / player |
| 3 | \`shell.png\`: the whole figure, with a transparent face opening | Art |
| 4 | Power overlay (ice, wobble, thief, mirror, double) | Art |
| 5 | Reaction overlay at the \`fx\` point | Art |

The photo sits **behind** the shell. Anything that should overlap the face, such as horns, a fringe, teeth, wax drips or the rim of the opening, is simply part of the shell. No separate foreground file is needed.

### Shell rules

- 1024 × 1024, transparent outside the figure. Do not crop: every layer shares this same grid.
- Keep the figure inside x 51 to 973 and y 41 to 963. Feet touch y = ${px(GROUND)} (0.94).
- Leave the face opening **transparent**. If your tool cannot do that, fill it with flat magenta \`#FF00FF\` and the importer will cut it out.
- The opening may be hand-drawn and wobbly, but it must match the ellipse below to within 20 px. Shell details may overlap up to 15% of it, only at the edges. Keep the centre clear for eyes, nose and mouth.
- Draw a visible rim around the opening, 10 to 18 px thick. It hides the edge of the photo.

### Face files

- 512 × 512, square and **opaque to every edge**. The face fills the dashed square on the template, and the opening trims it.
- Keep eyes, nose and mouth inside the middle 70%.
- All expressions of one character use the same skin colour and the same eye position.

| Expression | Shown when | Direction | Needed |
|---|---|---|---|
${EXPRESSIONS.map(e => `| \`face-${e.id}.png\` | ${e.use} | ${e.direction} | ${e.required ? 'Yes' : 'Optional'} |`).join('\n')}

Photos never change expression. For photo players the code uses movement and reaction overlays instead.

### Coordinates

Normalised 0 to 1, with x from the left and y from the top. Multiply by 1024 for pixels. Every character has a drawn guide in \`docs/templates/\`.

| Character | Opening centre (x, y) | Opening radius (x, y) | Turn | Face square: left, top, side | \`tail\` pivot | \`fx\` point | \`badge\` point |
|---|---|---|---|---|---|---|---|
${CREATURES.map(c => { const a = c.aperture, k = Math.max(a.rx, a.ry); return `| \`${c.id}\` | ${n3(a.cx)}, ${n3(a.cy)} | ${n3(a.rx)}, ${n3(a.ry)} | ${a.rot}° | ${n3(a.cx - k)}, ${n3(a.cy - k)}, ${n3(2 * k)} | ${c.tail.join(', ')} | ${c.fx.join(', ')} | ${c.badge.join(', ')} |`; }).join('\n')}

- \`tail\`: the point \`back.png\` swings around.
- \`fx\`: centre of the sweat drop, stars or thought bubble.
- \`badge\`: where the thief’s glove aims and the ×2 stamp lands.

If a drawing works better with a different opening, tell us the new numbers. They are data, not code. Agree on them before drawing the expressions.

### Movement

The code moves the whole figure as one piece, pivoting at the feet (0.5, 0.94): breathing, squash and stretch, hop, wobble, shiver and freeze. \`back.png\` swings up to 8° around \`tail\`. Nothing else is jointed, so arms and legs are part of the shell. Leave 5% of empty space around the figure for movement.

### The ten characters

These briefs are a starting point. Silhouettes may change as long as the opening fits.

| Character | Silhouette | Details |
|---|---|---|
${CREATURES.map(c => `| \`${c.id}\` (${c.name}) | ${c.silhouette} | ${c.look} |`).join('\n')}

### Character files

${CREATURES.map(c => `- \`characters/${c.id}/\`: \`shell.png\`, \`face-idle.png\`, \`face-smug.png\`, \`face-sulk.png\`, \`face-shock.png\`, optional \`face-blink.png\` and \`back.png\``).join('\n')}

Shell: PNG-32, up to 1.5 MB. Faces: PNG-24, up to 500 KB. Back: PNG-32, up to 800 KB.

## Host mascot

${head}${rows('Host mascot')}

## Backgrounds

Text sits on top of these. See \`docs/templates/stage-safe-area.png\`.

- Quiet zone, x 0.10 to 0.90 and y 0.12 to 0.81: average brightness under 20%, no sharp detail, no light spots.
- Put curtains, props, moonlight and crooked architecture in the outer 10% on each side and along the top.
- Also crops to 4:3, so nothing important in the outer 12.5% on the left and right that must stay visible.

${head}${rows('Backgrounds')}

## Logo

${head}${rows('Logo')}

The tagline “Good friends. Bad intentions.” is set as live text by the code.

## Powers

Overlays use the character grid: 1024 × 1024, same feet line, face normally between y 0.18 and 0.75. Never cover the middle of the face with more than 50% opacity.

${head}${rows('Powers')}

## Reaction overlays

${head}${rows('Reaction overlays')}

## Quiz images

**You do not need to supply any.** All 30 picture questions already have finished original drawings, checked against their answers. They are part of the content, not stand-ins.

You may restyle them to match your characters. The answer depends on what is visible, so a new version must follow the constraint exactly, and the question is checked again after import. Source files go in \`art-source/quiz/\`, with no text and no answer in the picture apart from the numbers listed.

### Blink & Miss It: 1600 × 900, opaque

| File | Question | Answer | The picture must show exactly |
|---|---|---|---|
${SCENES.map(s => `| \`quiz/${s.id}.png\` | ${s.q} | ${s.options[0]} | ${BLINK[s.id]} |`).join('\n')}

### Mystery Reveal: 1200 × 900, opaque

One object, centred, filling 60 to 80% of the picture, on a plain background. The importer makes the three disguised stages itself.

| File | Answer | Wrong options it must not look like when clear | Disguise |
|---|---|---|---|
${PICTURES.map(p => `| \`quiz/${p.id}.png\` | ${p.options[0]} | ${p.options.slice(1).join(', ')} | ${{ pixel: 'Pixels', blur: 'Blur', zoom: 'Close-up' }[p.variant]} |`).join('\n')}

## Starting prompt for an image tool

Use this for a shell, with the character’s template attached as a layout reference:

> Original character for an adult party game. [silhouette and details from the table]. Mischievous gothic comedy, dry and deadpan, black ink illustration with visible hand-cut edges, subtle print grain, muted colours, thin warm-bone rim light from the upper left. Full body, facing the viewer, standing. Where the face would be there is one large empty oval opening, filled with flat magenta #FF00FF, placed exactly as in the reference. No face, no text, no shadow on the ground, transparent background, 1024 × 1024. Do not resemble any existing film, series or game character.

Image tools rarely hit the opening exactly. If a drawing is off, send it anyway with the real centre and size of the opening.

## Licence

By adding a file you confirm that it is original and yours to use. Sound needs nothing from you: the game makes its own cues.
`);
void copyFileSync;
console.log(`${ASSETS.length} assets in the contract, ${must} needed`);
