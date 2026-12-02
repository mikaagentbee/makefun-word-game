// Boot and the one loop: the world advances in fixed 1/60 s steps, and the renderer paints
// what is there. The game moves between four screens: title, play, round end and game over.
//
// ?seed=N fixes the word order. ?shot=start|play|nearly|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGame, SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './state.js';
import { ACTION_ADVANCE, ACTION_PAUSE, ACTION_START, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  const renderer = createRenderer(stage, game, {
    onStart() {},
    onTile() {},
    onCrack() {},
  });
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let isNewBest = false;
  let paused = false;
  let last = performance.now();
  let accumulator = 0;

  const renderer = createRenderer(stage, game, {
    onStart() {
      if (game.state.screen === SCREEN_TITLE || game.state.screen === SCREEN_OVER) {
        isNewBest = false;
        game.startGame();
        announce('Playing. Mend the cracked word!');
      }
    },
    onTile(tileIndex) {
      if (paused) return;
      game.placeTile(tileIndex);
    },
    onCrack(index) {
      if (paused) return;
      game.selectCrack(index);
    },
  });

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function endGame() {
    if (game.state.score > best) {
      best = game.state.score;
      isNewBest = true;
      saveBest(best);
    }
    announce(`Game over. Score ${game.state.score}. Best ${best}.`);
  }

  const input = createInput({
    onLetter(letter) {
      if (paused) return;
      if (game.state.screen === SCREEN_PLAY) game.placeLetter(letter);
    },
    onAction(actions) {
      if (actions & ACTION_START) {
        if (game.state.screen === SCREEN_TITLE || game.state.screen === SCREEN_OVER) {
          isNewBest = false;
          game.startGame();
          announce('Playing. Mend the cracked word!');
        } else if (game.state.screen === SCREEN_ROUND_END) {
          game.advance();
        }
      }
      if (actions & ACTION_PAUSE) {
        if (game.state.screen === SCREEN_PLAY) {
          paused = !paused;
          announce(paused ? 'Paused.' : 'Playing.');
        }
      }
    },
    onBlur() {
      if (game.state.screen === SCREEN_PLAY && !paused) {
        paused = true;
        announce('Paused.');
      }
    },
  });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (!paused && (game.state.screen === SCREEN_PLAY || game.state.screen === SCREEN_ROUND_END)) {
      while (accumulator >= STEP) {
        const before = game.state.screen;
        game.step(STEP);
        accumulator -= STEP;
        if (before === SCREEN_PLAY && game.state.screen === SCREEN_OVER) endGame();
        if (before === SCREEN_ROUND_END && game.state.screen === SCREEN_OVER) endGame();
        if (game.state.screen !== SCREEN_PLAY && game.state.screen !== SCREEN_ROUND_END) break;
      }
    } else {
      accumulator = 0;
    }
    // A finished game also ends through advance() (last round mended): catch it here.
    if (game.state.screen === SCREEN_OVER && !isNewBest && game.state.score > best) {
      best = game.state.score;
      isNewBest = true;
      saveBest(best);
    }
    renderer.draw(game.state, best, isNewBest);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Word Mender. Press Space or click Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
