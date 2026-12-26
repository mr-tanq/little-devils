// Spoiler-sensitive. Questions written for The Devil's Choice, and the subject of every question that act may ask. They are in the bank like any other, so the other acts can deal them too.
import { almost, odd, order, pick, real } from './build.js'; import type { Question } from '../shared/types.js'; import type { Topic } from '../shared/info.js';

export const CHOICE: Question[] = [
  // ---- football and sports ----
  pick('ch-sp-01', 'POP', 'easy', 'How many holes are on a standard full golf course?', ['18', '12', '9', '24'], 'Nine is half a round. Eighteen has been the standard since the eighteenth century.', ['Golf course']),
  pick('ch-sp-02', 'POP', 'easy', 'In which sport do teams fight for the Stanley Cup?', ['Ice hockey', 'Baseball', 'American football', 'Basketball'], 'The NHL champions get it, and every player gets a day with it.', ['Stanley Cup']),
  pick('ch-sp-03', 'POP', 'easy', 'What is a score of zero called in tennis?', ['Love', 'Nil', 'Duck', 'Blank'], 'Nobody is quite sure why.', ['Tennis scoring system']),
  pick('ch-sp-04', 'POP', 'medium', 'Which country hosted the first men’s football World Cup, in 1930?', ['Uruguay', 'Brazil', 'Italy', 'France'], 'Uruguay hosted it, and won it.', ['1930 FIFA World Cup']),
  pick('ch-sp-05', 'POP', 'medium', 'What is a perfect score in ten-pin bowling?', ['300', '200', '250', '360'], 'Twelve strikes in a row.', ['Perfect game (bowling)']),
  pick('ch-sp-06', 'POP', 'medium', 'What colour is the jersey of the overall leader in the Giro d’Italia?', ['Pink', 'Yellow', 'Green', 'Polka dots'], 'The newspaper behind the race is printed on pink paper.', ['Giro d\'Italia']),
  pick('ch-sp-07', 'POP', 'easy', 'Which country does sprinter Usain Bolt come from?', ['Jamaica', 'Bahamas', 'United States', 'Trinidad and Tobago'], 'He ran the 100 metres in 9.58 seconds in 2009.', ['Usain Bolt']),
  pick('ch-sp-08', 'POP', 'medium', 'Which martial art has a name that means “gentle way”?', ['Judo', 'Karate', 'Taekwondo', 'Kendo'], 'Karate means empty hand. Kendo is the way of the sword.', ['Judo']),
  pick('ch-sp-09', 'POP', 'easy', 'Which footballer scored the “Hand of God” goal in 1986?', ['Diego Maradona', 'Pelé', 'Zico', 'Michel Platini'], 'Against England. Four minutes later he scored one of the best goals ever, with his feet.', ['The hand of God']),
  pick('ch-sp-10', 'POP', 'medium', 'Which country was the first to win five men’s football World Cups?', ['Brazil', 'Germany', 'Italy', 'Argentina'], 'The fifth came in 2002.', ['Brazil at the FIFA World Cup']),
  almost('ch-sp-11', 'POP', 'easy', 'To the nearest kilometre, how long is a marathon?', 42, 'kilometres', [10, 100], 'Exactly 42.195 kilometres.', ['Marathon']),
  almost('ch-sp-12', 'POP', 'medium', 'How high above the floor is a basketball rim, in centimetres?', 305, 'cm', [150, 500], 'Ten feet, for professionals and for you.', ['Basket (basketball)']),
  real('ch-sp-13', 'POP', 'medium', 'Tug of war was once an Olympic sport.', true, 'It was on the programme from 1900 to 1920.', ['Tug of war at the Summer Olympics']),
  real('ch-sp-14', 'POP', 'medium', 'Olympic gold medals are made of solid gold.', false, 'They are mostly silver, with a thin coat of gold. The last solid ones were given in 1912.', ['Olympic medal']),
  odd('ch-sp-15', 'POP', 'medium', 'Three of these are Grand Slam tennis tournaments. Which one is not?', ['Indian Wells', 'Wimbledon', 'Roland-Garros', 'US Open'], 'The fourth Grand Slam is the Australian Open.', ['Grand Slam (tennis)']),
  order('ch-sp-16', 'POP', 'easy', 'Sort these balls by size, smallest first.', ['Table tennis ball', 'Golf ball', 'Tennis ball', 'Basketball'], ['Smallest', 'Biggest'], 'A table tennis ball is 40 mm wide, a golf ball almost 43.', ['Ball (sports)', 'Golf ball']),
  order('ch-sp-17', 'POP', 'medium', 'Sort these sports by how many players one team has in play, fewest first.', ['Basketball', 'Indoor volleyball', 'Football', 'Rugby union'], ['Fewest', 'Most'], 'Five, six, eleven and fifteen.', ['Rugby union', 'Volleyball']),
  // ---- gaming ----
  pick('ch-ga-01', 'GEN', 'medium', 'What colour is Blinky, the ghost that chases Pac-Man?', ['Red', 'Pink', 'Orange', 'Cyan'], 'Pinky is pink, Inky is cyan, and Clyde is orange.', ['Ghosts (Pac-Man)']),
  pick('ch-ga-02', 'GEN', 'easy', 'What does a Creeper in Minecraft do when it gets close to you?', ['It explodes', 'It bites', 'It steals your tools', 'It throws arrows'], 'It hisses first. By then it is too late.', ['Creeper (Minecraft)']),
  pick('ch-ga-03', 'GEN', 'medium', 'What is the hero of The Legend of Zelda games called?', ['Link', 'Zelda', 'Ganon', 'Epona'], 'Zelda is the princess. Epona is the horse.', ['Link (The Legend of Zelda)']),
  pick('ch-ga-04', 'GEN', 'easy', 'What kind of animal is Sonic?', ['A hedgehog', 'A fox', 'A porcupine', 'An echidna'], 'The fox is Tails, and the echidna is Knuckles.', ['Sonic the Hedgehog (character)']),
  pick('ch-ga-05', 'GEN', 'medium', 'In which city was Tetris created?', ['Moscow', 'Tokyo', 'Seattle', 'London'], 'Alexey Pajitnov made it on a computer of the Soviet Academy of Sciences.', ['Tetris']),
  pick('ch-ga-06', 'GEN', 'medium', 'Which game made “the cake is a lie” famous?', ['Portal', 'Half-Life', 'BioShock', 'Fallout 3'], 'It is scribbled on a wall by somebody who had been promised cake.', ['The cake is a lie']),
  pick('ch-ga-07', 'GEN', 'easy', 'What floats above the head of the character you control in The Sims?', ['A green diamond', 'A red arrow', 'A golden halo', 'A blue heart'], 'Its name is the plumbob.', ['The Sims']),
  almost('ch-ga-08', 'GEN', 'easy', 'How many pieces stand on a chessboard when a game begins?', 32, 'pieces', [8, 64], 'Sixteen on each side.', ['Chess']),
  real('ch-ga-09', 'GEN', 'easy', 'Every classic Tetris piece is made of exactly four squares.', true, 'That is where the name comes from: tetra is four.', ['Tetromino']),
  real('ch-ga-10', 'GEN', 'medium', 'Lara Croft first appeared in the game Uncharted.', false, 'She first appeared in Tomb Raider, in 1996.', ['Lara Croft']),
  odd('ch-ga-11', 'GEN', 'medium', 'Three of these are the starters in Pokémon Red and Blue. Which one is not?', ['Pikachu', 'Bulbasaur', 'Charmander', 'Squirtle'], 'Pikachu became the first partner in Pokémon Yellow.', ['Pokémon Red, Blue, and Yellow']),
  order('ch-ga-12', 'GEN', 'medium', 'Put these consoles in order of release, oldest first.', ['Nintendo Entertainment System', 'PlayStation 2', 'Nintendo Wii', 'Nintendo Switch'], ['Oldest', 'Newest'], 'The Switch came in 2017, more than thirty years after the first one.', ['List of video game consoles']),
  // ---- dark and strange ----
  pick('ch-da-01', 'WTF', 'easy', 'Who wrote Dracula?', ['Bram Stoker', 'Mary Shelley', 'Edgar Allan Poe', 'Oscar Wilde'], 'It was published in 1897.', ['Dracula']),
  pick('ch-da-02', 'WTF', 'medium', 'In the novel Frankenstein, who is called Frankenstein?', ['The scientist', 'The monster', 'The castle', 'The assistant'], 'The creature never gets a name.', ['Frankenstein']),
  pick('ch-da-03', 'WTF', 'medium', 'What does the Latin phrase “memento mori” ask you to remember?', ['That you will die', 'Your enemies', 'The good times', 'To pay your debts'], 'Cheerful people used to keep it on their desk, next to a skull.', ['Memento mori']),
  pick('ch-da-04', 'WTF', 'medium', 'What is triskaidekaphobia the fear of?', ['The number 13', 'Black cats', 'Mirrors', 'Full moons'], 'Some hotels have no thirteenth floor for exactly this reason.', ['Triskaidekaphobia']),
  pick('ch-da-05', 'WTF', 'easy', 'Under which city do catacombs hold the bones of about six million people?', ['Paris', 'London', 'Vienna', 'Madrid'], 'The bones were moved there when the old cemeteries were full.', ['Catacombs of Paris']),
  pick('ch-da-06', 'WTF', 'hard', 'Which organ did the ancient Egyptians usually leave inside a mummy?', ['The heart', 'The brain', 'The liver', 'The stomach'], 'It would be weighed against a feather in the afterlife.', ['Mummy']),
  pick('ch-da-07', 'WTF', 'medium', 'What could hundreds of people in Strasbourg not stop doing in the summer of 1518?', ['Dancing', 'Laughing', 'Sleeping', 'Singing'], 'It lasted for weeks. Nobody knows for certain why.', ['Dancing plague of 1518']),
  pick('ch-da-08', 'WTF', 'easy', 'Which metal is said to stop a werewolf?', ['Silver', 'Gold', 'Copper', 'Lead'], 'Mostly thanks to books and films.', ['Silver bullet']),
  pick('ch-da-09', 'WTF', 'medium', 'Which flower guides the spirits home on Mexico’s Day of the Dead?', ['The marigold', 'The rose', 'The lily', 'The poppy'], 'Its colour and its smell are said to show the way.', ['Day of the Dead']),
  pick('ch-da-10', 'WTF', 'easy', 'In which country would you look for the Loch Ness Monster?', ['Scotland', 'Ireland', 'Norway', 'Canada'], 'The most famous photograph of it was a toy submarine with a head.', ['Loch Ness Monster']),
  almost('ch-da-11', 'WTF', 'easy', 'In which year did the Titanic sink?', 1912, 'year', [1850, 1950], 'On its very first voyage, in April.', ['Titanic']),
  real('ch-da-12', 'WTF', 'hard', 'A cockroach can live for days without its head.', true, 'It breathes through its body. In the end it dies of thirst.', ['Cockroach']),
  real('ch-da-13', 'WTF', 'hard', 'The people condemned in the Salem witch trials were burned at the stake.', false, 'Nineteen were hanged, and one man was pressed to death with stones.', ['Salem witch trials']),
  odd('ch-da-14', 'WTF', 'medium', 'Three of these plants eat insects. Which one does not?', ['Poison ivy', 'Venus flytrap', 'Sundew', 'Pitcher plant'], 'Poison ivy only makes you regret touching it.', ['Carnivorous plant', 'Toxicodendron radicans']),
  // ---- music ----
  pick('ch-mu-01', 'POP', 'easy', 'Who was known as the King of Pop?', ['Michael Jackson', 'Elvis Presley', 'Prince', 'George Michael'], 'Elvis was the King of Rock and Roll.', ['Michael Jackson']),
  pick('ch-mu-02', 'POP', 'medium', 'Who composed Swan Lake?', ['Tchaikovsky', 'Mozart', 'Chopin', 'Verdi'], 'Its first performance, in 1877, was not a success.', ['Swan Lake']),
  pick('ch-mu-03', 'POP', 'hard', 'Which instrument usually has 47 strings and seven pedals?', ['The concert harp', 'The harpsichord', 'The grand piano', 'The zither'], 'The pedals change the pitch of the strings.', ['Pedal harp']),
  pick('ch-mu-04', 'POP', 'easy', 'How many strings does a violin have?', ['Four', 'Five', 'Six', 'Three'], 'G, D, A and E.', ['Violin']),
  real('ch-mu-05', 'POP', 'medium', 'Beethoven was almost completely deaf when his Ninth Symphony was first performed.', true, 'He had to be turned around to see the audience clap.', ['Symphony No. 9 (Beethoven)']),
  odd('ch-mu-06', 'POP', 'medium', 'Three of these are woodwind instruments. Which one is not?', ['Trumpet', 'Flute', 'Clarinet', 'Oboe'], 'The trumpet is brass. The flute counts as a woodwind even when it is metal.', ['Woodwind instrument']),
  order('ch-mu-07', 'POP', 'easy', 'Sort these instruments by size, smallest first.', ['Violin', 'Viola', 'Cello', 'Double bass'], ['Smallest', 'Biggest'], 'The bigger the body, the deeper the voice.', ['String section']),
  // ---- the nineties and the noughties ----
  pick('ch-re-01', 'GEN', 'medium', 'What made Dolly the sheep famous in the nineties?', ['She was a clone', 'She went to space', 'She could count', 'She ran for mayor'], 'She was the first mammal cloned from an adult cell, born in 1996.', ['Dolly (sheep)']),
  pick('ch-re-02', 'GEN', 'easy', 'Which colour pill does Neo swallow in The Matrix?', ['Red', 'Blue', 'Green', 'White'], 'The blue one would have made a much shorter film.', ['Red pill and blue pill']),
  pick('ch-re-03', 'GEN', 'medium', 'Which 1991 Disney film became the first animated feature nominated for the Best Picture Oscar?', ['Beauty and the Beast', 'The Little Mermaid', 'Aladdin', 'The Lion King'], 'The Academy nominated the film for Best Picture at the 1992 ceremony.', ['https://www.oscars.org/events/25th-anniversary-beauty-and-beast-70mm']),
  pick('ch-re-04', 'GEN', 'hard', 'What is the yellow Teletubby called?', ['Laa-Laa', 'Po', 'Dipsy', 'Tinky-Winky'], 'Po is red, Dipsy is green, and Tinky-Winky is purple.', ['Teletubbies']),
  almost('ch-re-05', 'GEN', 'medium', 'In which year was the first Harry Potter book published?', 1997, 'year', [1980, 2010], 'The first edition had only 500 copies.', ['Harry Potter and the Philosopher\'s Stone']),
  real('ch-re-06', 'GEN', 'easy', 'Facebook began as a website for students of one university.', true, 'It was Harvard, in 2004.', ['Facebook']),
  odd('ch-re-07', 'GEN', 'medium', 'Three of these are Spice Girls. Which one is not?', ['Lucky Spice', 'Scary Spice', 'Sporty Spice', 'Baby Spice'], 'The other two were Ginger and Posh.', ['Spice Girls']),
];

const x = (kind: string, ...n: number[]) => n.map(i => `xp-dec26-${kind}-${String(i).padStart(3, '0')}`), of = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}-${String(i + 1).padStart(2, '0')}`),
  // Expansion I has holes in its numbers: single ones, and runs from … to ….
  one = (kind: string, ...n: (number | [number, number])[]) => n.flatMap(i => { const [from, to] = typeof i === 'number' ? [i, i] : i; return Array.from({ length: to - from + 1 }, (_, j) => `${kind}-${String(from + j).padStart(3, '0')}`); }),
  // Expansions II and III number their subjects alike.
  v = (kind: string, from: number, to: number) => ['v3', 'v4'].flatMap(pack => Array.from({ length: to - from + 1 }, (_, i) => `${pack}-${kind}-${String(from + i).padStart(3, '0')}`));
/** Picture rounds, lies and secret votes are not in here, and neither is anything from the drawers of the group this was made for: those stay in their own acts, whoever is playing. */
export const TOPICS: Record<Topic, string[]> = {
  music: ['pk-po-04', 'pk-po-10', 'or-po-02', 'od-ge-01', ...x('pick', 33, 38, 40, 47, 53), ...x('almost', 3), ...of('ch-mu', 7), ...v('pop', 1, 25), ...one('dc-music', [1, 26], 30)],
  screen: ['pk-po-01', 'pk-po-03', 'pk-po-06', 'pk-po-07', 'pk-po-08', 'al-po-01', 'rr-po-01', 'rr-po-02', 'or-po-01', 'od-po-01', ...x('pick', 48, 49, 50, 51), ...x('almost', 4), ...x('order', 5), ...v('pop', 29, 54), ...v('pop', 58, 59), ...one('dc-movies', [1, 2], [4, 26], 30)],
  sport: [...of('ch-sp', 17), ...v('world', 34, 55), ...one('dc-sports', [1, 4], [8, 10], [12, 15], [17, 26], 30)],
  retro: ['pk-ge-02', 'pk-ge-04', 'pk-ge-06', 'pk-ge-11', 'al-ge-01', 'al-ge-02', 'rr-ge-02', 'or-ge-01', ...x('pick', 36), ...of('ch-re', 7), ...v('gen', 1, 22), ...one('dc-nostalgia', [1, 23], [25, 26], 30)],
  gaming: ['pk-ge-03', 'pk-ge-09', 'pk-ge-10', 'or-ge-03', 'pk-po-09', 'rr-ge-01', ...x('pick', 32, 34), ...of('ch-ga', 12), ...v('gen', 25, 47), ...one('dc-gaming', [3, 6], [8, 11], [13, 20], [22, 26], 30)],
  dark: ['pk-wt-02', 'pk-wt-05', ...x('pick', 57, 59), ...of('ch-da', 14), ...v('wtf', 1, 28), ...one('dc-dark', [1, 8], [10, 16], 18, [20, 26], 30)],
  travel: [...of('pk-wo', 9), 'al-wo-01', 'al-wo-02', 'al-wo-04', 'rr-wo-01', 'rr-wo-02', 'rr-wo-03', 'rr-wo-04', 'or-wo-02', 'or-wo-03', 'od-wo-01', 'od-wo-02', 'pk-wt-03', ...x('pick', 41, 42, 43), ...x('real', 8), ...x('order', 4), ...v('world', 1, 30), ...one('dc-travel', [1, 26], 30)],
  science: ['pk-wt-01', 'al-wt-01', 'al-wt-02', 'al-wt-03', 'al-wt-04', 'rr-wt-01', 'rr-wt-02', 'rr-wt-03', 'rr-wt-04', 'or-wt-01', 'or-wt-02', 'od-wt-01', 'od-wt-02', ...x('pick', 37, 54, 55, 58, 60, 61, 62, 63, 64, 65, 66), ...x('real', 7, 11, 13), ...x('order', 6), ...x('odd', 4), ...v('gen', 50, 72), ...v('wtf', 32, 65), ...one('dc-science', [1, 26], 30), ...one('v2-wtf', 1, 5, 9, [12, 14], 20, 22, [24, 25], 28, [31, 32])],
};
const topic = new Map(Object.entries(TOPICS).flatMap(([t, l]) => l.map(id => [id, t as Topic] as const)));
export const topicOf = (id: string) => topic.get(id);
/** In the general drawers, but about home: a room that has not found the secret does not get these either. */
export const HOMELY = new Set(['pk-po-02', 'pk-po-05', 'pk-fo-06', 'pk-fo-08', 'pk-fo-10', ...x('pick', 52), 'dc-sports-006', 'dc-sports-007', 'dc-sports-011', 'dc-gaming-012', 'v2-food-024', 'v2-food-032']);
