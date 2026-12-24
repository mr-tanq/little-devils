/**
 * The single source of truth for every illustrated asset. Coordinates are 0..1 of the asset's own canvas.
 * `npm run art:contract` regenerates the manifest, docs/ASSET_MANIFEST.md and the templates.
 */
export interface Aperture { cx: number; cy: number; rx: number; ry: number; rot: number }
export interface Creature { id: string; name: string; silhouette: string; look: string; aperture: Aperture; tail: [number, number]; fx: [number, number]; badge: [number, number]; body: string; dark: string; face: string }
export const GROUND = 0.94;
export const CREATURES: Creature[] = [
  { id: 'c01-bramble', name: 'The Devil', silhouette: 'Small, proud devil', look: 'Two ridged horns, pointed ears, white collar, high boots, arrow tail', aperture: { cx: 0.51541, cy: 0.4091, rx: 0.18289, ry: 0.19662, rot: 0 }, tail: [.80, .74], fx: [0.7583, 0.2813], badge: [0.5154, 0.7257], body: '#7a4b63', dark: '#54324a', face: '#d99a86' },
  { id: 'c02-flutter', name: 'The Vampire', silhouette: 'Neat vampire in a wide cape', look: 'White streak in the hair, tall red collar, waistcoat, brooch', aperture: { cx: 0.50205, cy: 0.38497, rx: 0.1844, ry: 0.20432, rot: 0 }, tail: [.5, .56], fx: [0.7465, 0.2522], badge: [0.502, 0.7093], body: '#8c7f9e', dark: '#5d5272', face: '#d8c9b4' },
  { id: 'c03-chomp', name: 'The Creature', silhouette: 'Stitched-together creature', look: 'Messy hair, neck bolts, red scarf, tailcoat', aperture: { cx: 0.5236, cy: 0.367, rx: 0.19549, ry: 0.20791, rot: 0 }, tail: [.84, .78], fx: [0.7791, 0.2319], badge: [0.5236, 0.6949], body: '#6f8a5a', dark: '#4a6140', face: '#c9d9a0' },
  { id: 'c04-stitch', name: 'The Mummy', silhouette: 'Mummy coming undone', look: 'Loose bandages, tufts of hair, red sash', aperture: { cx: 0.52812, cy: 0.37569, rx: 0.20104, ry: 0.21288, rot: 0 }, tail: [.78, .80], fx: [0.7892, 0.2373], badge: [0.5281, 0.7086], body: '#b0705c', dark: '#7d4a3f', face: '#ecc9a5' },
  { id: 'c05-owl', name: 'The Werewolf', silhouette: 'Shaggy werewolf', look: 'Uneven ears, thick mane, torn shirt, bushy tail, big claws', aperture: { cx: 0.49591, cy: 0.37523, rx: 0.19308, ry: 0.20135, rot: 0 }, tail: [.5, .86], fx: [0.749, 0.2444], badge: [0.4959, 0.6966], body: '#8a6a4f', dark: '#5c4434', face: '#ead3a8' },
  { id: 'c06-shade', name: 'The Ghost', silhouette: 'Ragged floating ghost', look: 'Smoky wisps, torn hem, no feet', aperture: { cx: 0.51284, cy: 0.37149, rx: 0.17931, ry: 0.23076, rot: 0 }, tail: [.66, .84], fx: [0.7521, 0.2215], badge: [0.5128, 0.7222], body: '#4d4a6b', dark: '#33314c', face: '#b9b2dc' },
  { id: 'c07-wick', name: 'The Witch', silhouette: 'Witch under an enormous hat', look: 'Bent red hat, wild curls, short cape, belt', aperture: { cx: 0.52905, cy: 0.45248, rx: 0.18044, ry: 0.22485, rot: 0 }, tail: [.5, .16], fx: [0.7695, 0.3063], badge: [0.5291, 0.7973], body: '#d8c49a', dark: '#a08a62', face: '#f3dfb4' },
  { id: 'c08-bog', name: 'The Zombie', silhouette: 'Sleepy zombie', look: 'Exposed brow, large ears, torn shirt, bare knees', aperture: { cx: 0.50154, cy: 0.39862, rx: 0.25317, ry: 0.22485, rot: 0 }, tail: [.16, .80], fx: [0.8147, 0.2525], badge: [0.5015, 0.7435], body: '#4f8077', dark: '#335a55', face: '#a8d3bd' },
  { id: 'c09-shell', name: 'The Skeleton', silhouette: 'Well-dressed skeleton', look: 'Cracked skull, open red coat, visible ribs', aperture: { cx: 0.50106, cy: 0.33094, rx: 0.23557, ry: 0.27446, rot: 0 }, tail: [.5, .52], fx: [0.7966, 0.1525], badge: [0.5011, 0.7254], body: '#d9cfc0', dark: '#a3978a', face: '#f0b58a' },
  { id: 'c10-kettle', name: 'The Reaper', silhouette: 'Small, patient reaper', look: 'Deep hood, long robe, rope belt with a moon charm', aperture: { cx: 0.50567, cy: 0.38754, rx: 0.21515, ry: 0.22845, rot: 0 }, tail: [.86, .52], fx: [0.7808, 0.239], badge: [0.5057, 0.736], body: '#a3504a', dark: '#6f3435', face: '#eab59b' },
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
export const POWERS = ['ice', 'wobble', 'thief', 'mirror', 'double', 'smoke', 'luck', 'voodoo'] as const;
const pw: Record<string, [string, string]> = {
  ice: ['Three-pronged ice shard with a cartoon crack', 'Frost and cracks around the outside of the figure. Keep the middle 45% clear.'],
  wobble: ['Lopsided spiral bell', 'Swirls and small stars circling the head'],
  thief: ['Sneaky glove pinching a coin', 'Glove reaching in from the right edge towards the badge point'],
  mirror: ['Cracked hand mirror', 'Cracked glass panes in an arc in front of the figure, at most 50% opaque'],
  double: ['Two-tone “×2” stamp', 'Crooked two-tone stamp mark, lower third'],
  smoke: ['Little iron cauldron or bomb with a skull, pouring out curling dark smoke', 'Thick curling smoke rising along both sides and over the feet. Keep the middle 45% clear.'],
  luck: ['Four-leaf clover in crimson and gold with two small devil horns', 'Gold sparks and small crimson clovers floating around the outside of the figure'],
  voodoo: ['Original gothic rag doll: burlap, button eyes, stitched mouth, two pins, small red heart', 'Three long pins with round heads stuck in from the edges, and a loose loop of red thread around the figure'],
};
export const ASSETS: Asset[] = [
  ...CREATURES.flatMap(c => [
    A(`${c.id}/shell`, `characters/${c.id}/shell.png`, 'Characters', `${c.name}: whole figure with a see-through face opening`, 1024, 1024, 'required', 'PNG-32', 1500, 512, 'Everywhere a player appears, layer 3'),
    ...EXPRESSIONS.map(e => A(`${c.id}/face-${e.id}`, `characters/${c.id}/face-${e.id}.png`, 'Characters', `${c.name}, cartoon face: ${e.direction.toLowerCase()}`, 512, 512, 'none', 'PNG-24', 500, 256, 'Behind the shell, layer 2', e.required)),
    A(`${c.id}/back`, `characters/${c.id}/back.png`, 'Characters', `${c.name}: tail, wings or flame that moves on its own`, 1024, 1024, 'required', 'PNG-32', 800, 512, 'Behind everything, layer 1', false),
  ]),
  ...([['idle', 'Arms folded, unimpressed'], ['point', 'Pointing to the viewer’s right (the code mirrors it for left)'], ['shrug', 'Big theatrical shrug'], ['gasp', 'Hands on cheeks, scandalised'], ['bow', 'Deep insincere bow']] as const).map(([p, d]) => A(`mc/${p}`, `mc/${p}.png`, 'Host mascot', `Master of ceremonies: ${d}`, 1000, 1250, 'required', 'PNG-32', 1500, 600, 'TV corner next to the quip. Feet on y = 0.96, x = 0.5', p === 'idle' || p === 'point' || p === 'gasp')),
  ...([['evil-laugh', 'Laughing at somebody’s misfortune'], ['facepalm', 'Hand over the face'], ['slow-clap', 'A slow, ironic clap'], ['suspicious', 'Chin in hand, one eye narrowed'], ['impressed', 'Reluctant thumb up, wide eyes'], ['grand-finale', 'Arms wide open']] as const).map(([p, d]) => A(`mc/${p}`, `mc/${p}.png`, 'Host mascot', `Master of ceremonies: ${d}`, 1000, 1250, 'required', 'PNG-32', 1500, 600, 'TV, during reveals, attacks and the recap. Feet on y = 0.96, x = 0.5. The older poses stand in for it', false)),
  ...([['trigger-happy', 'Lightning on a clock face'], ['public-enemy', 'A horned eye in the crosshairs'], ['suspiciously-innocent', 'A devil with a halo'], ['master-manipulator', 'A mask on strings'], ['big-brain', 'A brain with horns'], ['dead-last', 'A gravestone and a wilting flower'], ['comeback-devil', 'An arrow rising from the flames']] as const).map(([p, d]) => A(`award/${p}`, `awards/${p}.png`, 'Devil Awards', `Medal: ${d}`, 1024, 1024, 'required', 'PNG-32', 1500, 384, 'The recap, next to the player who earned it', false)),
  A('bg/recap', 'backgrounds/recap.png', 'Backgrounds', 'The theatre between two acts, footlights lit', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV recap after an act. The stage stands in for it', false),
  A('bg/lobby', 'backgrounds/lobby.png', 'Backgrounds', 'Crooked theatre at midnight, curtains half open', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV lobby'),
  A('bg/stage', 'backgrounds/stage.png', 'Backgrounds', 'Quiet version of the same stage for reading questions', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV questions and reveals. The code tints it for each round type'),
  A('bg/podium', 'backgrounds/podium.png', 'Backgrounds', 'Same stage, three uneven plinths, spotlight', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV podium. Plinth tops at y = 0.70 (centre), 0.76 (left), 0.80 (right); x = 0.50, 0.29, 0.71'),
  A('bg/final', 'backgrounds/final.png', 'Backgrounds', 'Same stage with the lights out and one candle-lit table', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV final wager and final question', false),
  A('bg/mini-impostor', 'backgrounds/mini-impostor.png', 'Backgrounds', 'Gothic interrogation chamber by candlelight', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV, The Devil Among Us. bg/final stands in for it. See docs/MINIGAMES.md', false),
  A('bg/mini-impostor-reveal', 'backgrounds/mini-impostor-reveal.png', 'Backgrounds', 'The same chamber with one spotlight in the middle', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV, The Devil Among Us, from the moment the devil is named. The devil stands at x = 0.50, y = 0.93', false),
  A('bg/mini-alibi', 'backgrounds/mini-alibi.png', 'Backgrounds', 'The infernal court, scales above an empty dark stage', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV, The Devil’s Alibi, the whole round. The scales end at y = 0.25', false),
  A('bg/mini-drawing', 'backgrounds/mini-drawing.png', 'Backgrounds', 'The cursed atelier, easel and frames around an empty dark middle', 2560, 1440, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV, Drawing From Hell, the whole round. Free from x = 0.19 to 0.80', false),
  A('bg/mini-orchestra', 'backgrounds/mini-orchestra.png', 'Backgrounds', 'The infernal stage: curtains, a dark organ at the back, an empty floor', 1600, 900, 'none', 'PNG-24 or WebP', 6000, 1920, 'TV, The Infernal Orchestra, the whole round. The band stands on y = 0.81', false),
  A('mini/alibi-card', 'minigames/alibi-card.png', 'Mini-games', 'An empty sheet of parchment with a gold frame and a seal', 1451, 961, 'required', 'PNG-32', 4000, 960, 'TV, The Devil’s Alibi. Text goes in x 0.12 to 0.88, y 0.15 to 0.80', false),
  A('bg/phone', 'backgrounds/phone.png', 'Backgrounds', 'Dark, very quiet backstage texture', 1080, 1920, 'none', 'PNG-24 or WebP', 3000, 720, 'Phone join and waiting screens only', false),
  A('logo/wordmark', 'logo/wordmark.png', 'Logo', 'LITTLE DEVILS wordmark on two lines, no tagline inside', 2000, 1000, 'required', 'SVG or PNG-32', 1500, 1200, 'TV lobby at about 620 px wide, phone home at about 260 px'),
  A('logo/mark', 'logo/mark.png', 'Logo', 'Small symbol that still reads at 32 px', 1024, 1024, 'required', 'SVG or PNG-32', 800, 512, 'Browser tab, phone header'),
  ...POWERS.map(p => A(`power/${p}/icon`, `powers/${p}-icon.png`, 'Powers', pw[p][0], 512, 512, 'required', 'SVG or PNG-32', 400, 192, 'Phone power buttons (56 px), TV announcements (160 px)')),
  ...POWERS.map(p => A(`power/${p}/overlay`, `powers/${p}-overlay.png`, 'Powers', pw[p][1], 1024, 1024, 'required', 'PNG-32', 1000, 512, 'On top of a character, same 1024 grid, layer 4')),
  A('card/back', 'cards/back.png', 'Powers', 'Back of a cursed playing card: burgundy, tarnished gold frame, horned emblem in the middle, the same upside down', 1024, 1536, 'required', 'PNG-32', 4000, 512, 'The Devil’s Draw, on the TV and on every phone'),
  A('card/front', 'cards/front.png', 'Powers', 'Empty face of the same card: title line, room for the icon, lower explanation. The game writes the words', 1024, 1536, 'required', 'PNG-32', 4000, 512, 'Every power card on a phone'),
  A('fx/sweat', 'fx/sweat.png', 'Reaction overlays', 'One fat cartoon sweat drop', 256, 256, 'required', 'SVG or PNG-32', 150, 128, 'At the character’s fx point: wrong answers'),
  A('fx/stars', 'fx/stars.png', 'Reaction overlays', 'Cluster of three crooked stars', 256, 256, 'required', 'SVG or PNG-32', 150, 128, 'At the fx point: right answers'),
  A('fx/dots', 'fx/dots.png', 'Reaction overlays', 'Thought bubble with three dots', 256, 256, 'required', 'SVG or PNG-32', 150, 128, 'At the fx point: still thinking'),
  A('fx/crown', 'fx/crown.png', 'Reaction overlays', 'Bent crown', 512, 384, 'required', 'SVG or PNG-32', 300, 256, 'Winner on the podium, above the head'),
  ...([['gloom-cloud', 'A small rain cloud'], ['streak-flames', 'Flames with an open middle'], ['bat-flurry', 'Three bats'], ['exact-burst', 'A ring of sparks with an open middle']] as const).map(([p, d]) => A(`fx/${p}`, `fx/${p}.png`, 'Reaction overlays', d, 1024, 1024, 'required', 'PNG-32', 900, 512, 'TV reveals and the recap, one at a time', false)),
  A('fx/confetti', 'fx/confetti.png', 'Reaction overlays', 'Single crooked star, white, the code colours it', 128, 128, 'required', 'SVG or PNG-32', 60, 64, 'Podium confetti', false),
];
