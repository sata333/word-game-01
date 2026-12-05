// Boot: load the word list, build the game, wire input, and open the
// how-to screen (or a deterministic screenshot state when ?shot= is set).
import { createGame } from './game.js';
import { loadWordList } from './words.js';
import { wireInput } from './input.js';
import { renderAll } from './render.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? String(Date.now() % 2147483647));

loadWordList()
  .then((list) => {
    const game = createGame(list, seed);
    wireInput(game);
    if (!applyShot(game, params)) renderAll(game);
    // Keep the clock ticking once a second while a run is live.
    window.setInterval(() => {
      if (game.screen === 'play' || game.screen === 'cracked') {
        const el = document.getElementById('stat-time');
        if (el && game.runStartAt) {
          const total = Math.max(0, Math.round((Date.now() - game.runStartAt) / 1000));
          el.textContent = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
        }
      }
    }, 1000);
  })
  .catch((err) => {
    document.getElementById('message').textContent = `The locksmith's dictionary failed to load: ${err.message}`;
    document.getElementById('message').className = 'message bad';
  });
