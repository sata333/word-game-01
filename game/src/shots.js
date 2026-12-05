// Screenshot mode: deterministic states for the maker's screenshots.
// `?shot=howto`, `?shot=play` or `?shot=end`, with an optional `&seed=N`.
// Every state is reached through the game's own functions, so the captures
// are real renders of real play, not mock-ups.
import { checkWord, exampleSolution } from './locks.js';
import { fileChamber, nextLock, startRun, submitWord, toggleFileMode, typeLetter } from './game.js';
import { renderAll } from './render.js';

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'howto') {
    game.screen = 'howto';
    renderAll(game);
    return true;
  }
  if (shot === 'play') {
    // Play locks 1-3 for real, then leave lock 4 (linked pair) mid-pick:
    // one chamber already filed hollow, one word jammed on a single pin.
    startRun(game);
    crackWithSolution(game);
    nextLock(game);
    crackWithSolution(game);
    nextLock(game);
    crackWithSolution(game);
    nextLock(game);
    toggleFileMode(game);
    fileChamber(game, 2);
    jamWithNearMiss(game);
    renderAll(game);
    return true;
  }
  if (shot === 'end') {
    // Play the whole run for real, with one jam and one filed chamber on
    // the way, so the vault screen shows five genuine forged keys.
    startRun(game);
    for (let i = 0; i < 5; i++) {
      if (i === 1) jamWithNearMiss(game);
      crackWithSolution(game);
      if (i < 4) nextLock(game);
    }
    renderAll(game);
    return true;
  }
  return false;
}

/** Crack the current lock with the first everyday word that fits it. */
function crackWithSolution(game) {
  const word = exampleSolution(game.list, game.lock, game.worn);
  if (!word) throw new Error('shot mode: no solution word');
  // Clear the key first: a previous jammed word may still be sitting in it.
  game.typed = '';
  game.lastCheck = null;
  for (const ch of word) typeLetter(game, ch);
  submitWord(game);
}

/**
 * Submit a real word that fits the lock's length but jams on exactly one
 * chamber — a near-miss, so the feedback reads as one pin holding, not a
 * blind guess. Falls back to any word with at least two matches if no
 * single-pin miss exists.
 */
function jamWithNearMiss(game) {
  const lock = game.lock;
  const candidates = game.list.byLength.get(lock.length) ?? [];
  const fitting = (word) => {
    if (game.worn.size > 0 && [...word].some((ch) => game.worn.has(ch))) return null;
    const { results, opened } = checkWord(word, lock);
    if (opened) return null;
    const jamCount = results.filter((r) => r === 'jam').length;
    const matchCount = results.filter((r) => r === 'match').length;
    return { jamCount, matchCount };
  };
  for (const word of candidates) {
    const score = fitting(word);
    if (score && score.jamCount === 1 && score.matchCount >= 4) {
      for (const ch of word) typeLetter(game, ch);
      submitWord(game);
      return;
    }
  }
  for (const word of candidates) {
    const score = fitting(word);
    if (score && score.jamCount >= 1 && score.matchCount >= 2) {
      for (const ch of word) typeLetter(game, ch);
      submitWord(game);
      return;
    }
  }
  // Fallback: type the solution's first letters only, no submit.
  const solution = exampleSolution(game.list, lock, game.worn);
  if (solution) {
    typeLetter(game, solution[0]);
    typeLetter(game, solution[1]);
  }
}
