// The game's rules and state, with no drawing and no browser in it: rounds, cracked words,
// the letter tray, scoring, hearts, streaks and the clock. The renderer only reads this
// state; input only calls the small verbs below. Nothing here touches the DOM, so a playtest
// can drive a whole game from plain Node.
import {
  DECOYS,
  HEARTS,
  LETTER_POINTS,
  ROUND_END_SECONDS,
  ROUND_SECONDS,
  ROUNDS_PER_GAME,
  STREAK_BONUS_AT,
  TIME_BONUS_PER_SECOND,
  WORD_BONUS,
  WRONG_POINTS,
  WRONG_TIME_PENALTY,
} from './config.js';
import { WORDS } from './words.js';
import { pickInt, shuffled } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_OVER = 'over';

/** A crack is still open (no letter in it yet). */
export const CRACK_OPEN = 0;
/** A letter was mended into the crack correctly. */
export const CRACK_MENDED = 1;

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** How many letters a word of this length arrives with cracked out. */
export function crackCountFor(length) {
  if (length <= 4) return 2;
  if (length <= 6) return 3;
  return 4;
}

/** The crack positions: spread out, never the first letter, never two in a row. */
function pickCracks(random, length) {
  const count = crackCountFor(length);
  const spots = [];
  for (let index = 1; index < length; index += 1) spots.push(index);
  const chosen = [];
  const pool = shuffled(random, spots);
  for (const spot of pool) {
    if (chosen.length >= count) break;
    if (chosen.includes(spot - 1) || chosen.includes(spot + 1)) continue;
    chosen.push(spot);
  }
  // Short words can run out of spread spots; fill whatever is left.
  for (const spot of pool) {
    if (chosen.length >= count) break;
    if (!chosen.includes(spot)) chosen.push(spot);
  }
  return chosen.sort((a, b) => a - b);
}

/** The tray: the cracked letters plus decoys, shuffled, so the answer is never spelled out. */
function buildTray(random, word, cracks) {
  const needed = cracks.map((index) => word[index]);
  const decoys = [];
  while (decoys.length < DECOYS) {
    const letter = LETTERS[pickInt(random, LETTERS.length)];
    if (word.includes(letter) || decoys.includes(letter)) continue;
    decoys.push(letter);
  }
  return shuffled(random, needed.concat(decoys)).map((letter) => ({ letter, used: false }));
}

export function createGame(random) {
  const state = {
    screen: SCREEN_TITLE,
    round: 0,
    score: 0,
    hearts: HEARTS,
    streak: 0,
    bestStreak: 0,
    wordsMended: 0,
    lettersMended: 0,
    wrongTries: 0,
    word: null,
    cracks: [],
    filled: {},
    crackState: {},
    tray: [],
    selectedCrack: -1,
    selectedTile: -1,
    timeLeft: ROUND_SECONDS,
    roundEndTimer: 0,
    message: '',
    messageKind: '',
    wrongFlash: -1,
    flashTimer: 0,
    lastGain: 0,
    roundGain: 0,
    usedWordIndexes: [],
  };

  /** The word for this round: short words early, long words late, never repeated in a game. */
  function pickWord() {
    const targetLength = state.round <= 2 ? 4 : state.round <= 4 ? 5 : state.round <= 6 ? 6 : state.round <= 8 ? 7 : 8;
    const pool = WORDS.map((entry, index) => ({ entry, index }))
      .filter(({ entry, index }) => entry.word.length === targetLength && !state.usedWordIndexes.includes(index));
    const fallback = WORDS.map((entry, index) => ({ entry, index }))
      .filter(({ index }) => !state.usedWordIndexes.includes(index));
    const choice = (pool.length > 0 ? pool : fallback)[pickInt(random, (pool.length > 0 ? pool : fallback).length)];
    state.usedWordIndexes.push(choice.index);
    return choice.entry;
  }

  function startRound() {
    const entry = pickWord();
    const cracks = pickCracks(random, entry.word.length);
    state.word = entry;
    state.cracks = cracks;
    state.filled = {};
    state.crackState = {};
    for (const index of cracks) state.crackState[index] = CRACK_OPEN;
    state.tray = buildTray(random, entry.word, cracks);
    state.selectedCrack = cracks[0];
    state.selectedTile = -1;
    state.timeLeft = ROUND_SECONDS;
    state.roundGain = 0;
    state.lastGain = 0;
    state.message = 'Mend every crack before the word shatters!';
    state.messageKind = '';
    state.screen = SCREEN_PLAY;
  }

  function startGame() {
    state.round = 1;
    state.score = 0;
    state.hearts = HEARTS;
    state.streak = 0;
    state.bestStreak = 0;
    state.wordsMended = 0;
    state.lettersMended = 0;
    state.wrongTries = 0;
    state.usedWordIndexes = [];
    state.message = '';
    startRound();
  }

  /** The next empty crack after `from` (wraps), or -1 when the word is whole. */
  function nextOpenCrack(from) {
    const open = state.cracks.filter((index) => state.crackState[index] === CRACK_OPEN);
    if (open.length === 0) return -1;
    for (const index of open) if (index > from) return index;
    return open[0];
  }

  function finishWord() {
    const timeBonus = Math.round(state.timeLeft) * TIME_BONUS_PER_SECOND;
    const streakBonus = state.streak >= STREAK_BONUS_AT ? WORD_BONUS : 0;
    const gain = WORD_BONUS + timeBonus + streakBonus;
    state.score += gain;
    state.roundGain += gain;
    state.lastGain = gain;
    state.wordsMended += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.message = streakBonus > 0
      ? `MENDED! +${gain} pts — streak bonus doubled the word bonus!`
      : `MENDED! +${gain} pts (${WORD_BONUS} word + ${timeBonus} time bonus)`;
    state.messageKind = 'good';
    state.roundEndTimer = ROUND_END_SECONDS;
    state.screen = SCREEN_ROUND_END;
  }

  function loseHeart(reason) {
    state.hearts -= 1;
    state.streak = 0;
    if (state.hearts <= 0) {
      state.screen = SCREEN_OVER;
      state.message = reason;
      return;
    }
    state.message = reason;
    state.messageKind = 'bad';
    state.roundEndTimer = ROUND_END_SECONDS;
    state.screen = SCREEN_ROUND_END;
  }

  /**
   * Try the letter in the selected crack. A right letter mends the crack (+points); a wrong
   * one costs points and seconds and the crack shakes. Returns 'right' | 'wrong' | 'ignored'.
   */
  function placeLetter(letter) {
    if (state.screen !== SCREEN_PLAY || state.selectedCrack < 0) return 'ignored';
    const upper = letter.toUpperCase();
    const crack = state.selectedCrack;
    const wanted = state.word.word[crack];
    if (upper === wanted) {
      state.filled[crack] = upper;
      state.crackState[crack] = CRACK_MENDED;
      state.lettersMended += 1;
      state.score += LETTER_POINTS;
      state.roundGain += LETTER_POINTS;
      state.lastGain = LETTER_POINTS;
      const tile = state.tray.find((item) => !item.used && item.letter === upper);
      if (tile) tile.used = true;
      state.selectedTile = -1;
      if (state.cracks.every((index) => state.crackState[index] === CRACK_MENDED)) {
        finishWord();
        return 'right';
      }
      state.selectedCrack = nextOpenCrack(crack);
      state.message = `${upper} fits! +${LETTER_POINTS} pts — keep mending.`;
      state.messageKind = 'good';
      return 'right';
    }
    state.wrongTries += 1;
    state.score = Math.max(0, state.score - WRONG_POINTS);
    state.roundGain = Math.max(0, state.roundGain - WRONG_POINTS);
    state.timeLeft = Math.max(0, state.timeLeft - WRONG_TIME_PENALTY);
    // The crack stays open — the shake is only a flash, shown by the renderer.
    state.wrongFlash = crack;
    state.flashTimer = 0.6;
    state.message = `${upper} doesn't belong here. −${WRONG_POINTS} pts, −${WRONG_TIME_PENALTY}s.`;
    state.messageKind = 'bad';
    return 'wrong';
  }

  /** Click a tile in the tray: place it straight into the selected crack. */
  function placeTile(tileIndex) {
    const tile = state.tray[tileIndex];
    if (!tile || tile.used) return 'ignored';
    state.selectedTile = tileIndex;
    return placeLetter(tile.letter);
  }

  function selectCrack(index) {
    if (state.screen !== SCREEN_PLAY) return;
    if (!state.cracks.includes(index)) return;
    if (state.crackState[index] === CRACK_MENDED) return;
    state.selectedCrack = index;
    state.selectedTile = -1;
  }

  /** One fixed step: the clock runs only while a word is being mended. */
  function step(dt) {
    if (state.flashTimer > 0) {
      state.flashTimer -= dt;
      if (state.flashTimer <= 0) state.wrongFlash = -1;
    }
    if (state.screen === SCREEN_PLAY) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        loseHeart(`Time ran out — ${state.word.word} shattered. A heart is lost.`);
      }
    } else if (state.screen === SCREEN_ROUND_END) {
      state.roundEndTimer -= dt;
      if (state.roundEndTimer <= 0) advance();
    }
  }

  /** Move on: next word, or the end screen when the rounds or the hearts run out. */
  function advance() {
    if (state.screen === SCREEN_OVER) return;
    if (state.hearts <= 0) {
      state.screen = SCREEN_OVER;
      return;
    }
    if (state.round >= ROUNDS_PER_GAME) {
      state.screen = SCREEN_OVER;
      return;
    }
    state.round += 1;
    startRound();
  }

  /** How many of the game's words were mended, for the end screen. */
  function accuracy() {
    const tries = state.lettersMended + state.wrongTries;
    return tries === 0 ? 100 : Math.round((state.lettersMended / tries) * 100);
  }

  return {
    state,
    startGame,
    startRound,
    placeLetter,
    placeTile,
    selectCrack,
    nextOpenCrack,
    step,
    advance,
    accuracy,
    pickWord,
  };
}
