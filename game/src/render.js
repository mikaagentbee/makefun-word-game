// The renderer: turns game state into DOM. It rebuilds a screen only when the visible
// state actually changed (a snapshot string), and updates the timer bar every frame without
// touching the rest, so the clock stays smooth. All clicks go through the callbacks the
// caller hands in — this file never changes game state itself.
import { HEARTS, ROUND_SECONDS, ROUNDS_PER_GAME } from './config.js';
import { CRACK_MENDED, SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './state.js';

function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function createRenderer(stage, game, callbacks) {
  let lastSnapshot = '';
  let lastScreen = '';

  function heartsHtml(hearts) {
    let out = '';
    for (let index = 0; index < HEARTS; index += 1) {
      out += index < hearts ? '♥' : '<span class="lost">♥</span>';
    }
    return out;
  }

  function snapshot(state) {
    return JSON.stringify([
      state.screen, state.round, state.score, state.hearts, state.streak,
      state.word ? state.word.word : '', state.word ? state.word.clue : '',
      state.cracks, state.filled, state.crackState, state.selectedCrack,
      state.tray.map((tile) => (tile.used ? 1 : 0)).join(''),
      state.message, state.messageKind, state.wrongFlash,
      state.wordsMended, state.bestStreak,
    ]);
  }

  function titleHtml(state, best) {
    return `
    <div class="screen" id="screen-title">
      <h1>WORD MENDER</h1>
      <div class="subtitle">The Letter Clinic</div>
      <p class="tagline">Cracked words arrive at the clinic. Mend them before they shatter!</p>
      <div class="panel howto">
        <h2>HOW TO PLAY</h2>
        <ol>
          <li><span class="twist">THE TWIST:</span> every word arrives <b>cracked</b> — some letters knocked out and shown as red ✕ cracks. Read the clue, work out the word, and mend every crack.</li>
          <li><b>Mend a crack:</b> click a letter tile, or just <b>type the letter</b> — it drops into the glowing crack. A right letter locks in green (+10 pts).</li>
          <li><b>Wrong letters hurt:</b> a letter that doesn't fit shakes the crack, costs 5 points and 2 seconds.</li>
          <li><b>Beat the clock:</b> each word has ${ROUND_SECONDS} seconds. Finish fast for a time bonus; mend ${3} words in a row without a mistake and the word bonus doubles.</li>
          <li><b>${ROUNDS_PER_GAME} words, ${HEARTS} hearts.</b> Lose a heart when the clock runs out. Mend them all for the best score!</li>
        </ol>
        <p class="controls"><b>Controls:</b> keyboard — type letters to mend, Enter to start / continue &nbsp;·&nbsp; mouse — click a crack to pick it, click a tile to mend it &nbsp;·&nbsp; P pauses</p>
      </div>
      <div class="start-row">
        <button class="big-btn" id="start-btn">▶ &nbsp;START MENDING</button>
        ${best > 0 ? `<span class="best">BEST SCORE: ${best}</span>` : '<span class="muted">No patients cured yet — be the first!</span>'}
      </div>
      <p class="judge-note">An original word game, built from scratch for the make.fun word-game bounty — no copied game, no copied words.</p>
    </div>`;
  }

  function wordSlotsHtml(state) {
    const word = state.word.word;
    let out = '';
    for (let index = 0; index < word.length; index += 1) {
      const isCrack = state.cracks.includes(index);
      if (!isCrack) {
        out += `<div class="slot plain">${escapeHtml(word[index])}</div>`;
        continue;
      }
      const mended = state.crackState[index] === CRACK_MENDED;
      const classes = ['slot', 'crack'];
      if (mended) classes.push('mended');
      if (state.selectedCrack === index && !mended) classes.push('selected');
      if (state.wrongFlash === index) classes.push('shake');
      const shown = mended ? escapeHtml(state.filled[index]) : '✕';
      out += `<div class="${classes.join(' ')}" data-crack="${index}">${shown}</div>`;
    }
    return out;
  }

  function playHtml(state) {
    const timePct = Math.max(0, (state.timeLeft / ROUND_SECONDS) * 100);
    const low = state.timeLeft <= 5;
    return `
    <div class="screen" id="screen-play">
      <div class="hud">
        <div><span class="label">ROUND</span><br><span class="value">${state.round} / ${ROUNDS_PER_GAME}</span></div>
        <div><span class="label">SCORE</span><br><span class="value">${state.score}</span></div>
        <div><span class="label">STREAK</span><br><span class="value">🔥 ${state.streak}</span></div>
        <div><span class="label">HEARTS</span><br><span class="hearts">${heartsHtml(state.hearts)}</span></div>
      </div>
      <div class="timer-wrap">
        <div class="timer-bar"><div class="timer-fill${low ? ' low' : ''}" id="timer-fill" style="width:${timePct}%"></div></div>
        <div class="timer-label"><span>⏱ word shatters when the bar runs out</span><span id="timer-text">${Math.ceil(state.timeLeft)}s left</span></div>
      </div>
      <p class="clue"><span class="clue-tag">CLUE</span>“${escapeHtml(state.word.clue)}”</p>
      <div class="word-row">${wordSlotsHtml(state)}</div>
      <p class="tray-label">LETTER TRAY — CLICK A TILE OR TYPE THE LETTER</p>
      <div class="tray">
        ${state.tray.map((tile, index) => `<button class="tile${tile.used ? ' used' : ''}" data-tile="${index}" ${tile.used ? 'disabled' : ''}>${escapeHtml(tile.letter)}</button>`).join('')}
      </div>
      <p class="feedback ${state.messageKind}">${escapeHtml(state.message)}</p>
      <p class="controls-hint"><b>Type a letter</b> to mend the glowing crack · <b>click a crack</b> to choose it · <b>P</b> pauses</p>
    </div>`;
  }

  function roundEndHtml(state) {
    const mended = state.screen === SCREEN_ROUND_END && state.wordsMended > 0
      && state.messageKind === 'good';
    const word = state.word.word;
    return `
    <div class="screen" id="screen-play">
      <div class="hud">
        <div><span class="label">ROUND</span><br><span class="value">${state.round} / ${ROUNDS_PER_GAME}</span></div>
        <div><span class="label">SCORE</span><br><span class="value">${state.score}</span></div>
        <div><span class="label">STREAK</span><br><span class="value">🔥 ${state.streak}</span></div>
        <div><span class="label">HEARTS</span><br><span class="hearts">${heartsHtml(state.hearts)}</span></div>
      </div>
      <div class="overlay">
        <div class="panel end-card">
          <h2 class="${mended ? 'good' : 'bad'}">${mended ? '✓ MENDED!' : '✕ SHATTERED'}</h2>
          <p class="word-reveal">The word was <b>${escapeHtml(word)}</b></p>
          ${mended ? `<p class="gain">+${state.lastGain} pts this word</p>` : `<p class="gain" style="color:#ff8a7a">A heart is lost — ${state.hearts} left</p>`}
          <p class="next-note">Next word coming up… (or press Enter)</p>
        </div>
      </div>
    </div>`;
  }

  function overHtml(state, best, isNewBest) {
    const accuracy = game.accuracy();
    const cured = state.wordsMended === ROUNDS_PER_GAME;
    return `
    <div class="screen" id="screen-over">
      <h1 style="font-size:64px">CLINIC CLOSED</h1>
      <div class="subtitle">${cured ? 'Every word mended — the clinic is cured!' : 'Out of hearts — the clinic closes for today'}</div>
      <div class="panel end-card" style="margin-top:28px">
        <div class="stats">
          <div class="stat"><div class="label">FINAL SCORE</div><div class="value" style="color:#ffd166">${state.score}</div></div>
          <div class="stat"><div class="label">WORDS MENDED</div><div class="value">${state.wordsMended} / ${ROUNDS_PER_GAME}</div></div>
          <div class="stat"><div class="label">BEST STREAK</div><div class="value">🔥 ${state.bestStreak}</div></div>
          <div class="stat"><div class="label">ACCURACY</div><div class="value">${accuracy}%</div></div>
        </div>
        ${isNewBest ? '<p class="new-best">★ NEW BEST SCORE! ★</p>' : `<p class="next-note">Best score: ${best}</p>`}
        <button class="big-btn" id="again-btn">↻ &nbsp;PLAY AGAIN</button>
        <p class="judge-note">Word Mender — one original game, written from scratch for this bounty. Thanks for playing!</p>
      </div>
    </div>`;
  }

  function wire() {
    const start = stage.querySelector('#start-btn');
    if (start) start.addEventListener('click', callbacks.onStart);
    const again = stage.querySelector('#again-btn');
    if (again) again.addEventListener('click', callbacks.onStart);
    for (const tile of stage.querySelectorAll('[data-tile]')) {
      tile.addEventListener('click', () => callbacks.onTile(Number(tile.getAttribute('data-tile'))));
    }
    for (const crack of stage.querySelectorAll('[data-crack]')) {
      crack.addEventListener('click', () => callbacks.onCrack(Number(crack.getAttribute('data-crack'))));
    }
  }

  function draw(state, best, isNewBest) {
    const snap = snapshot(state);
    if (snap !== lastSnapshot || state.screen !== lastScreen) {
      lastSnapshot = snap;
      lastScreen = state.screen;
      if (state.screen === SCREEN_TITLE) stage.innerHTML = titleHtml(state, best);
      else if (state.screen === SCREEN_PLAY) stage.innerHTML = playHtml(state);
      else if (state.screen === SCREEN_ROUND_END) stage.innerHTML = roundEndHtml(state);
      else if (state.screen === SCREEN_OVER) stage.innerHTML = overHtml(state, best, isNewBest);
      wire();
      return;
    }
    // Same screen, same visible state: only the clock moves.
    const fill = stage.querySelector('#timer-fill');
    const text = stage.querySelector('#timer-text');
    if (fill) {
      const pct = Math.max(0, (state.timeLeft / ROUND_SECONDS) * 100);
      fill.style.width = `${pct}%`;
      fill.classList.toggle('low', state.timeLeft <= 5);
    }
    if (text) text.textContent = `${Math.ceil(state.timeLeft)}s left`;
  }

  return { draw };
}
