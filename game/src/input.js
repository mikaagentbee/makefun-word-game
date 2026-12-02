// Keyboard and mouse input, with no game logic in it: it only translates keys and clicks
// into the small verbs the game exposes, and hands action keys (start, pause, advance) to
// the caller. Letter keys mend; Enter/Space confirms; P pauses.

export const ACTION_START = 1;
export const ACTION_PAUSE = 2;
export const ACTION_ADVANCE = 4;

export function createInput(callbacks) {
  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      callbacks.onAction(ACTION_START | ACTION_ADVANCE);
      return;
    }
    if (key === 'p' || key === 'P' || key === 'Escape') {
      callbacks.onAction(ACTION_PAUSE);
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      callbacks.onLetter(key.toUpperCase());
    }
  }

  function onBlur() {
    // Losing the window always pauses; it never unpauses.
    if (callbacks.onBlur) callbacks.onBlur();
  }

  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('blur', onBlur);
}
