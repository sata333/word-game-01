// Input: physical keyboard plus the on-screen brass letter tray and buttons.
// Every action goes through game.js; this file only translates events.
import {
  eraseLetter,
  fileChamber,
  nextLock,
  startRun,
  submitWord,
  toggleFileMode,
  typeLetter,
  useHint,
} from './game.js';
import { renderAll } from './render.js';

export function wireInput(game) {
  const refresh = () => renderAll(game);
  game.onChange = refresh;

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen === 'howto' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      startRun(game);
      return;
    }
    if (game.screen === 'cracked' && event.key === 'Enter') {
      event.preventDefault();
      nextLock(game);
      return;
    }
    if (game.screen === 'vault' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      startRun(game);
      return;
    }
    if (game.screen !== 'play') return;
    if (event.key === 'Enter') {
      event.preventDefault();
      submitWord(game);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      eraseLetter(game);
    } else if (event.key === 'f' || event.key === 'F') {
      toggleFileMode(game);
    } else if (event.key === 'h' || event.key === 'H') {
      useHint(game);
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      typeLetter(game, event.key);
    }
  });

  document.getElementById('btn-start').addEventListener('click', () => startRun(game));
  document.getElementById('btn-insert').addEventListener('click', () => submitWord(game));
  document.getElementById('btn-clear').addEventListener('click', () => eraseLetter(game));
  document.getElementById('btn-file').addEventListener('click', () => toggleFileMode(game));
  document.getElementById('btn-hint').addEventListener('click', () => useHint(game));
  document.getElementById('btn-howto').addEventListener('click', () => {
    game.screen = 'howto';
    game.notify();
  });
  document.getElementById('cracked-next').addEventListener('click', () => {
    if (game.screen === 'vault') return;
    nextLock(game);
  });
  document.getElementById('btn-again').addEventListener('click', () => startRun(game));

  // Clicking a chamber files it when file mode is armed, otherwise it shows
  // what that chamber wants.
  document.getElementById('lock-chambers').addEventListener('click', (event) => {
    const chamber = event.target.closest('.chamber');
    if (!chamber) return;
    const index = Number(chamber.dataset.index);
    if (game.fileMode) {
      fileChamber(game, index);
    } else {
      const lock = game.lock;
      let text;
      if (lock.filed.has(index)) text = `Chamber ${index + 1} is filed hollow — any letter fits.`;
      else if (lock.stamped && lock.stamped.chamber === index) text = `Chamber ${index + 1} is stamped — it must hold “${lock.stamped.letter.toUpperCase()}”.`;
      else if (lock.linked && lock.linked.chambers.includes(index)) text = `Chamber ${index + 1} is linked — it must match its partner.`;
      else text = `Chamber ${index + 1} wants a ${lock.pattern[index]} letter.`;
      game.setMessage(text);
      game.notify();
    }
  });

  // The letter tray is a live keyboard: click a letter to type it.
  document.getElementById('tray').addEventListener('click', (event) => {
    const key = event.target.closest('.tray-key');
    if (!key) return;
    typeLetter(game, key.dataset.letter);
  });
}
