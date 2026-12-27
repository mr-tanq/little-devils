// Secret words for The Devil Among Us. Only the server reads this file. A word needs an id that never changes, a theme, and its text in each language. `also` lists other ways to say it, so nobody can give the word away as a clue.
export type Theme = 'things' | 'food' | 'animals' | 'places' | 'jobs' | 'travel' | 'leisure' | 'music' | 'screen';
export interface Word { id: string; theme: Theme; text: { en: string } & Partial<Record<string, string>>; also?: string[] }
const list = (theme: Theme, words: string) => words.split(',').map((x): Word => { const [en, ...also] = x.trim().split('/').map(y => y.trim()); return { id: `${theme}-${en.toLowerCase().replace(/[^a-z]+/g, '-')}`, theme, text: { en }, ...(also.length ? { also } : {}) }; });
/** Pizza is not in here: it is the example in the tutorial. */
export const WORDS: Word[] = [
  ...list('things', 'Umbrella/brolly, Mirror, Candle, Alarm clock/alarm, Toothbrush, Suitcase/luggage, Sofa/couch, Fridge/refrigerator, Ladder, Sunglasses/shades, Key, Blanket'),
  ...list('food', 'Chocolate/choc, Coffee, Pancakes/pancake, Garlic, Ice cream, Popcorn, Cheese, Sushi, Honey, Hot dog, Soup, Champagne/prosecco'),
  ...list('animals', 'Penguin, Cat/kitten, Octopus, Elephant, Parrot, Shark, Horse/pony, Hedgehog, Bee/bees, Crocodile/alligator, Owl, Camel'),
  ...list('places', 'Beach, Library, Hospital, Casino, Supermarket, Gym, Castle, Cinema/movie theatre, Church, Prison/jail, Farm, Museum'),
  ...list('jobs', 'Dentist, Pilot, Firefighter/fireman, Hairdresser/barber, Chef/cook, Teacher, Detective, Taxi driver, Lifeguard, Plumber, Waiter/waitress, Astronaut'),
  ...list('travel', 'Airport, Passport, Camping/campsite, Train, Hotel, Cruise, Road trip, Map, Bicycle/bike, Souvenir, Hitchhiking, Ferry/boat'),
  ...list('leisure', 'Karaoke, Bowling, Yoga, Chess, Fishing, Skiing/ski, Gardening/garden, Poker, Dancing/dance, Barbecue/bbq, Knitting, Swimming/swim'),
  ...list('music', 'Guitar, Drums/drum, Piano, Violin, Opera, Concert, Headphones/earphones, Choir, DJ, Accordion, Festival, Lullaby'),
  ...list('screen', 'Vampire, Superhero, Cartoon, Zombie, Soap opera, Western, Quiz show/game show, Red carpet, Horror film/horror movie, Documentary, Remote control/remote, Sequel'),
];
/** The rehearsal has words of its own, so the host can watch a whole round and spoil nothing. `hints` is what the pretend players write. */
export const REHEARSAL: (Word & { hints: string[] })[] = [
  { id: 'demo-cauldron', theme: 'things', text: { en: 'Cauldron' }, hints: ['Bubbles', 'Witch', 'Heavy', 'Stirring', 'Green', 'Kitchen', 'Soup', 'Iron', 'Potion', 'Steam', 'Fire', 'Round'] },
  { id: 'demo-cobweb', theme: 'things', text: { en: 'Cobweb' }, hints: ['Corner', 'Spider', 'Sticky', 'Attic', 'Dust', 'Silk', 'Ceiling', 'Thread', 'Broom', 'Flies', 'Window', 'Haunted'] },
  { id: 'demo-graveyard', theme: 'places', text: { en: 'Graveyard' }, hints: ['Quiet', 'Fog', 'Stones', 'Midnight', 'Shovel', 'Flowers', 'Gates', 'Moon', 'Ghosts', 'Candles', 'Ravens', 'Marble'] },
];
export const BLUFFS = ['Classic', 'Old', 'Night', 'Family', 'Useful', 'Dark', 'Weekend', 'Cheap', 'Winter', 'Loud', 'Popular', 'Tiny'];
