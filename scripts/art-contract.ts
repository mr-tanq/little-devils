/**
 * The single source of truth for every illustrated asset. Coordinates are 0..1 of the asset's own canvas.
 * `npm run art:contract` regenerates the manifest, docs/ASSET_MANIFEST.md and the templates.
 */
export interface Aperture { cx: number; cy: number; rx: number; ry: number; rot: number }
export interface Creature { id: string; name: string; silhouette: string; look: string; aperture: Aperture; tail: [number, number]; fx: [number, number]; badge: [number, number]; body: string; dark: string; face: string }
export const GROUND = 0.94;
export const CREATURES: Creature[] = [
  { id: 'c01-bramble', name: 'Bramble', silhouette: 'Round, thorny ball on tiny legs', look: 'Uneven thorns all around, two crooked horns, stubby hands on hips', aperture: { cx: .5, cy: .52, rx: .23, ry: .25, rot: 0 }, tail: [.80, .74], fx: [.80, .20], badge: [.5, .87], body: '#7a4b63', dark: '#54324a', face: '#d99a86' },
  { id: 'c02-flutter', name: 'Flutter', silhouette: 'Tall, narrow and moth-like', look: 'Feathered antennae, ragged folded wings as a cloak, long thin legs', aperture: { cx: .5, cy: .40, rx: .19, ry: .235, rot: 0 }, tail: [.5, .56], fx: [.76, .16], badge: [.5, .72], body: '#8c7f9e', dark: '#5d5272', face: '#d8c9b4' },
  { id: 'c03-chomp', name: 'Chomp', silhouette: 'Square gremlin, wider than it should be', look: 'Big underbite whose teeth overlap the bottom of the face opening, one chipped horn', aperture: { cx: .5, cy: .46, rx: .24, ry: .23, rot: 0 }, tail: [.84, .78], fx: [.84, .16], badge: [.5, .82], body: '#6f8a5a', dark: '#4a6140', face: '#c9d9a0' },
  { id: 'c04-stitch', name: 'Patch', silhouette: 'Slumped, sleepy, stuffed', look: 'Visible stitches, odd patches, one floppy horn, a button on the chest', aperture: { cx: .5, cy: .44, rx: .21, ry: .25, rot: -4 }, tail: [.78, .80], fx: [.78, .18], badge: [.5, .80], body: '#b0705c', dark: '#7d4a3f', face: '#ecc9a5' },
  { id: 'c05-owl', name: 'Hoot', silhouette: 'Crooked little owl, leaning', look: 'Tufted brows of different heights, folded wings, enormous talons', aperture: { cx: .5, cy: .43, rx: .23, ry: .23, rot: 0 }, tail: [.5, .86], fx: [.80, .16], badge: [.5, .78], body: '#8a6a4f', dark: '#5c4434', face: '#ead3a8' },
  { id: 'c06-shade', name: 'Shade', silhouette: 'Restless shadow with mismatched ears', look: 'One long ear and one short, smoky lower edge instead of feet, thin fingers', aperture: { cx: .48, cy: .42, rx: .20, ry: .25, rot: 5 }, tail: [.66, .84], fx: [.76, .20], badge: [.48, .77], body: '#4d4a6b', dark: '#33314c', face: '#b9b2dc' },
  { id: 'c07-wick', name: 'Wick', silhouette: 'Lopsided candle that got ideas', look: 'Wax drips over the top of the face opening, bent wick with a small flame, saucer for feet', aperture: { cx: .5, cy: .50, rx: .19, ry: .24, rot: 0 }, tail: [.5, .16], fx: [.78, .26], badge: [.5, .83], body: '#d8c49a', dark: '#a08a62', face: '#f3dfb4' },
  { id: 'c08-bog', name: 'Bog', silhouette: 'Wide swamp thing, almost no neck', look: 'Two eye-bumps on top, dripping weeds, webbed hands, tiny crown of reeds', aperture: { cx: .5, cy: .46, rx: .24, ry: .22, rot: 0 }, tail: [.16, .80], fx: [.84, .22], badge: [.5, .80], body: '#4f8077', dark: '#335a55', face: '#a8d3bd' },
  { id: 'c09-shell', name: 'Yolko', silhouette: 'Cracked egg on long legs', look: 'Broken shell edge as a hat and a collar, small bat wings, dignified shoes', aperture: { cx: .5, cy: .41, rx: .21, ry: .25, rot: 0 }, tail: [.5, .52], fx: [.79, .16], badge: [.5, .73], body: '#d9cfc0', dark: '#a3978a', face: '#f0b58a' },
  { id: 'c10-kettle', name: 'Kettle', silhouette: 'Haunted teapot with an attitude', look: 'Lid as a hat, bent spout, handle as an arm on the hip, clawed feet', aperture: { cx: .48, cy: .53, rx: .22, ry: .225, rot: 0 }, tail: [.86, .52], fx: [.80, .20], badge: [.48, .84], body: '#a3504a', dark: '#6f3435', face: '#eab59b' },
];
export const EXPRESSIONS = [
  { id: 'idle', use: 'Lobby, waiting, thinking', required: true, direction: 'Deadpan, one eyebrow slightly suspicious' },
  { id: 'smug', use: 'Correct answer, podium, stealing points', required: true, direction: 'Crooked smirk, half-closed eyes' },
  { id: 'sulk', use: 'Wrong answer, missed answer', required: true, direction: 'Theatrical sulk, never humiliating' },
  { id: 'shock', use: 'Frozen, robbed, big reveals', required: true, direction: 'Wide eyes, tiny mouth' },
  { id: 'blink', use: 'Idle blink every few seconds', required: false, direction: 'Same as idle with closed eyes' },
];
export interface Asset { id: string; file: string; family: string; purpose: string; w: number; h: number; alpha: 'required' | 'none'; format: string; maxKB: number; shipW: number; placement: string; required: boolean }
const A = (id: string, file: string, family: string, purpose: string, w: number, h: number, alpha: Asset['alpha'], format: string, maxKB: number, shipW: number, placement: string, required = true): Asset => ({ id, file, family, purpose, w, h, alpha, format, maxKB, shipW, placement, required });
export const POWERS = ['ice', 'wobble', 'thief', 'mirror', 'double'] as const;
const pw: Record<string, [string, string]> = {
  ice: ['Three-pronged ice shard with a cartoon crack', 'Frost and cracks around the outside of the figure. Keep the middle 45% clear.'],
  wobble: ['Lopsided spiral bell', 'Swirls and small stars circling the head'],
  thief: ['Sneaky glove pinching a coin', 'Glove reaching in from the right edge towards the badge point'],
  mirror: ['Cracked hand mirror', 'Cracked glass panes in an arc in front of the figure, at most 50% opaque'],
  double: ['Two-tone “×2” stamp', 'Crooked two-tone stamp mark, lower third'],
};
export const ASSETS: Asset[] = [
  ...CREATURES.flatMap(c => [
    A(`${c.id}/shell`, `characters/${c.id}/shell.png`, 'Characters', `${c.name}: whole figure with a see-through face opening`, 1024, 1024, 'required', 'PNG-32', 1500, 512, 'Everywhere a player appears, layer 3'),
    ...EXPRESSIONS.map(e => A(`${c.id}/face-${e.id}`, `characters/${c.id}/face-${e.id}.png`, 'Characters', `${c.name}, cartoon face: ${e.direction.toLowerCase()}`, 512, 512, 'none', 'PNG-24', 500, 256, 'Behind the shell, layer 2', e.required)),
    A(`${c.id}/back`, `characters/${c.id}/back.png`, 'Characters', `${c.name}: tail, wings or flame that moves on its own`, 1024, 1024, 'required', 'PNG-32', 800, 512, 'Behind everything, layer 1', false),
  ]),
  ...([['idle', 'Arms folded, unimpressed'], ['point', 'Pointing to the viewer’s right (the code mirrors it for left)'], ['shrug', 'Big theatrical shrug'], ['gasp', 'Hands on cheeks, scandalised'], ['bow', 'Deep insincere bow']] as const).map(([p, d]) => A(`mc/${p}`, `mc/${p}.png`, 'Host mascot', `Master of ceremonies: ${d}`, 1000, 1250, 'required', 'PNG-32', 1500, 600, 'TV corner next to the quip. Feet on y = 0.96, x = 0.5', p === 'idle' || p === 'point' || p === 'gasp')),
  A('bg/lobby', 'backgrounds/lobby.png', 'Backgrounds', 'Crooked theatre at midnight, curtains half open', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV lobby'),
  A('bg/stage', 'backgrounds/stage.png', 'Backgrounds', 'Quiet version of the same stage for reading questions', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV questions and reveals. The code tints it for each round type'),
  A('bg/podium', 'backgrounds/podium.png', 'Backgrounds', 'Same stage, three uneven plinths, spotlight', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV podium. Plinth tops at y = 0.70 (centre), 0.76 (left), 0.80 (right); x = 0.50, 0.29, 0.71'),
  A('bg/final', 'backgrounds/final.png', 'Backgrounds', 'Same stage with the lights out and one candle-lit table', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV final wager and final question', false),
  A('bg/phone', 'backgrounds/phone.png', 'Backgrounds', 'Dark, very quiet backstage texture', 1080, 1920, 'none', 'PNG-24 or WebP', 3000, 720, 'Phone join and waiting screens only', false),
  A('logo/wordmark', 'logo/wordmark.png', 'Logo', 'LITTLE DEVILS wordmark on two lines, no tagline inside', 2000, 1000, 'required', 'SVG or PNG-32', 1500, 1200, 'TV lobby at about 620 px wide, phone home at about 260 px'),
  A('logo/mark', 'logo/mark.png', 'Logo', 'Small symbol that still reads at 32 px', 1024, 1024, 'required', 'SVG or PNG-32', 800, 512, 'Browser tab, phone header'),
  ...POWERS.map(p => A(`power/${p}/icon`, `powers/${p}-icon.png`, 'Powers', pw[p][0], 512, 512, 'required', 'SVG or PNG-32', 400, 192, 'Phone power buttons (56 px), TV announcements (160 px)')),
  ...POWERS.map(p => A(`power/${p}/overlay`, `powers/${p}-overlay.png`, 'Powers', pw[p][1], 1024, 1024, 'required', 'PNG-32', 1000, 512, 'On top of a character, same 1024 grid, layer 4')),
  A('fx/sweat', 'fx/sweat.png', 'Reaction overlays', 'One fat cartoon sweat drop', 256, 256, 'required', 'SVG or PNG-32', 150, 128, 'At the character’s fx point: wrong answers'),
  A('fx/stars', 'fx/stars.png', 'Reaction overlays', 'Cluster of three crooked stars', 256, 256, 'required', 'SVG or PNG-32', 150, 128, 'At the fx point: right answers'),
  A('fx/dots', 'fx/dots.png', 'Reaction overlays', 'Thought bubble with three dots', 256, 256, 'required', 'SVG or PNG-32', 150, 128, 'At the fx point: still thinking'),
  A('fx/crown', 'fx/crown.png', 'Reaction overlays', 'Bent crown', 512, 384, 'required', 'SVG or PNG-32', 300, 256, 'Winner on the podium, above the head'),
  A('fx/confetti', 'fx/confetti.png', 'Reaction overlays', 'Single crooked star, white, the code colours it', 128, 128, 'required', 'SVG or PNG-32', 60, 64, 'Podium confetti', false),
];
