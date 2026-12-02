// The clinic's word list: every word is written here with its own clue, so the game
// needs no dictionary file and no network. Clues are plain hints, never the word itself.
// 52 words, 4 to 9 letters, grouped by length so rounds can grow harder as the game goes on.

export const WORDS = [
  // 4 letters — the warm-up round.
  { word: 'ECHO', clue: 'A sound that comes back to you' },
  { word: 'KITE', clue: 'It dances on a string in the wind' },
  { word: 'MOON', clue: 'It lights the night sky' },
  { word: 'FROG', clue: 'It hops and croaks by the pond' },
  { word: 'SNOW', clue: 'Cold white flakes that fall in winter' },
  { word: 'BOOK', clue: 'You open it to read a story' },
  { word: 'SONG', clue: 'You hum it, it has a tune' },
  { word: 'LEAF', clue: 'It falls from a tree in autumn' },
  { word: 'CAKE', clue: 'Baked for birthdays, with candles' },
  { word: 'SHIP', clue: 'It sails across the sea' },
  { word: 'STAR', clue: 'It twinkles far above at night' },
  { word: 'FISH', clue: 'It swims and never blinks' },
  { word: 'FIRE', clue: 'It burns, crackles and gives warmth' },
  // 5 letters.
  { word: 'APPLE', clue: 'A red fruit that keeps the doctor away' },
  { word: 'OCEAN', clue: 'A huge stretch of salty water' },
  { word: 'PIANO', clue: 'Eighty-eight keys, played with fingers' },
  { word: 'ROBOT', clue: 'A machine that does jobs for people' },
  { word: 'TIGER', clue: 'A striped big cat' },
  { word: 'CLOUD', clue: 'It floats in the sky and brings rain' },
  { word: 'RIVER', clue: 'Water that runs to the sea' },
  { word: 'LIGHT', clue: 'It chases the dark away' },
  { word: 'MUSIC', clue: 'Notes and rhythm you can dance to' },
  { word: 'DANCE', clue: 'Moving to the beat' },
  { word: 'BREAD', clue: 'Baked golden, sliced for sandwiches' },
  { word: 'HONEY', clue: 'Sweet gold made by bees' },
  { word: 'GHOST', clue: 'A spooky spirit that says boo' },
  // 6 letters.
  { word: 'BANANA', clue: 'A yellow fruit monkeys love' },
  { word: 'GUITAR', clue: 'Six strings you strum' },
  { word: 'JUNGLE', clue: 'A wild green forest full of animals' },
  { word: 'PUZZLE', clue: 'Pieces you fit together to see the picture' },
  { word: 'ROCKET', clue: 'It blasts off into space' },
  { word: 'CASTLE', clue: 'A stone home for kings and queens' },
  { word: 'DRAGON', clue: 'A fire-breathing beast of legend' },
  { word: 'PLANET', clue: 'Earth is one; it circles a star' },
  { word: 'BRIDGE', clue: 'It carries a road over water' },
  { word: 'MARKET', clue: 'Stalls full of fresh food and goods' },
  { word: 'GARDEN', clue: 'Flowers and vegetables grow here' },
  { word: 'WINTER', clue: 'The coldest season, snow and scarves' },
  // 7 letters.
  { word: 'LIBRARY', clue: 'A quiet place full of books to borrow' },
  { word: 'PENGUIN', clue: 'A bird that swims and waddles on ice' },
  { word: 'RAINBOW', clue: 'Colours arched across the sky after rain' },
  { word: 'VOLCANO', clue: 'A mountain that can erupt with lava' },
  { word: 'POPCORN', clue: 'It pops in a pan for movie night' },
  { word: 'BALLOON', clue: 'It floats up when you let go of the string' },
  { word: 'CUPCAKE', clue: 'A tiny cake with frosting on top' },
  { word: 'DOLPHIN', clue: 'A clever sea animal that leaps and clicks' },
  { word: 'COMPASS', clue: 'Its needle always points north' },
  { word: 'LANTERN', clue: 'A little lamp you carry in the dark' },
  // 8–9 letters — the final rounds.
  { word: 'ELEPHANT', clue: 'The biggest land animal, with a trunk' },
  { word: 'SUNSHINE', clue: 'Warm light on a clear day' },
  { word: 'SANDWICH', clue: 'Bread with something tasty between' },
  { word: 'FIREWORK', clue: 'It bursts with colour in the night sky' },
  { word: 'STARFISH', clue: 'A five-armed animal on the sea floor' },
  { word: 'BACKPACK', clue: 'You carry school things on your back in it' },
  { word: 'TREASURE', clue: 'Gold and jewels hidden in a chest' },
  { word: 'BUTTERFLY', clue: 'It starts as a caterpillar, then flies' },
  { word: 'SNOWFLAKE', clue: 'No two of these are ever alike' },
  { word: 'CHOCOLATE', clue: 'Sweet, brown and made from cocoa' },
];

/** Words of a given length, in list order. */
export function wordsOfLength(length) {
  return WORDS.filter((entry) => entry.word.length === length);
}
