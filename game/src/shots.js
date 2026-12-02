// The screenshot scenes behind ?shot=start|play|nearly|end. Each one plays the real rules
// forward from a fresh game with a fixed seed, steering it with scripted letter presses, so
// the frame is what a real game looks like and the same seed always gives the same frame.
// ?shot=play and ?shot=nearly show mid-round play; ?shot=end shows the game-over screen.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

function mendWord(game, wrongFirst) {
  const state = game.state;
  if (wrongFirst) {
    // One honest mistake first: a letter that is in the tray but not in this crack.
    const wrong = state.tray.find((tile) => tile.letter !== state.word.word[state.selectedCrack]);
    if (wrong) game.placeLetter(wrong.letter);
  }
  // Then mend every crack with the right letter, in order.
  for (const index of state.cracks) {
    game.selectCrack(index);
    game.placeLetter(state.word.word[index]);
  }
}

/**
 * Set the game to the named scene and return the screen to draw and the best score to show.
 * The game is left in the staged state; the caller paints it and sets window.__shotReady.
 */
export function stageShot(name, game) {
  const state = game.state;
  game.startGame();
  if (name === 'play') {
    // Round 3 in progress: two words mended, one wrong try on this word, two cracks filled.
    mendWord(game, false);
    game.advance();
    mendWord(game, false);
    game.advance();
    game.placeLetter(state.tray.find((tile) => tile.letter !== state.word.word[state.selectedCrack]).letter);
    const first = state.cracks[0];
    game.selectCrack(first);
    game.placeLetter(state.word.word[first]);
    state.timeLeft = 14;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'nearly') {
    // Round 7, streak of five, one crack left on a long word, clock half gone.
    for (let round = 0; round < 6; round += 1) {
      mendWord(game, false);
      game.advance();
    }
    const cracks = state.cracks.slice();
    for (let index = 0; index < cracks.length - 1; index += 1) {
      game.selectCrack(cracks[index]);
      game.placeLetter(state.word.word[cracks[index]]);
    }
    state.timeLeft = 11;
    state.message = 'One crack left — mend it!';
    state.messageKind = 'good';
    return { screen: SCREEN_PLAY, best: 620 };
  }
  if (name === 'end') {
    // A full game played through: 7 of 10 words mended, then the clock runs out in the
    // last three rounds until the hearts are gone — a real game-over screen.
    for (let round = 0; round < 7; round += 1) {
      mendWord(game, round === 2);
      game.advance();
    }
    for (let timeout = 0; timeout < 3; timeout += 1) {
      state.timeLeft = 0;
      game.step(0.01);
      if (state.screen !== SCREEN_OVER) game.advance();
    }
    return { screen: SCREEN_OVER, best: 512 };
  }
  // Anything else is the title screen: the cover shot.
  state.screen = SCREEN_TITLE;
  state.round = 0;
  state.score = 0;
  return { screen: SCREEN_TITLE, best: 512 };
}
