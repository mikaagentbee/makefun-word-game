// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// stage; the renderer scales it to the window, so no rule below depends on the screen size.
// Word Mender: cracked words arrive at the clinic, the player mends them with letter tiles
// before the word shatters.

export const STAGE = { width: 1280, height: 720 };

/** Rounds in one full game. */
export const ROUNDS_PER_GAME = 10;

/** Seconds on the clock for each word; the crack spreads as it runs out. */
export const ROUND_SECONDS = 25;

/** Hearts: a lost heart when the clock runs out or a word is abandoned. */
export const HEARTS = 3;

/** Points for each letter mended in the right crack. */
export const LETTER_POINTS = 10;

/** Bonus for finishing a word, plus this many points per second left on the clock. */
export const WORD_BONUS = 50;
export const TIME_BONUS_PER_SECOND = 2;

/** A wrong letter costs points and seconds. */
export const WRONG_POINTS = 5;
export const WRONG_TIME_PENALTY = 2;

/** Streak of words mended without a wrong letter: at this streak the word bonus doubles. */
export const STREAK_BONUS_AT = 3;

/** How many decoy letters ride in the tray beside the real ones. */
export const DECOYS = 4;

/** How long the "MENDED!" panel stays up before the next word (seconds). */
export const ROUND_END_SECONDS = 1.6;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-mender.best';

export const PALETTE = {
  backdrop: '#141a26',
  panel: '#1e2635',
  panelEdge: '#33405a',
  title: '#ffd166',
  text: '#eef1f5',
  muted: '#9aa5b8',
  crack: '#e5534b',
  crackDark: '#7a2b26',
  good: '#4ade80',
  goodDark: '#14532d',
  tile: '#f4ead5',
  tileText: '#232a38',
  tray: '#232c3e',
  accent: '#4fc3f7',
  heart: '#ff6b81',
  timer: '#ffd166',
  timerLow: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
