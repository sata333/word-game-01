// Keyway's game state: one run is five locks, then the vault opens.
// All rules live here; render.js only draws this state, input.js only feeds it.
import { isTypeable } from './letters.js';
import { mulberry32 } from './random.js';
import { buildLock, checkWord, exampleSolution, LOCK_COUNT } from './locks.js';
import { isKnownWord } from './words.js';
import { lockPoints } from './scoring.js';
import { sounds } from './sound.js';

export const FILES_PER_RUN = 2;

export function createGame(list, seed) {
  const rand = mulberry32(seed);
  const game = {
    list,
    rand,
    screen: 'howto',
    lockIndex: 0,
    lock: null,
    typed: '',
    lastCheck: null,
    worn: new Set(),
    filesLeft: FILES_PER_RUN,
    score: 0,
    lockScores: [],
    crackedWords: [],
    jammedThisLock: false,
    filesUsedThisLock: 0,
    fileMode: false,
    lockStartAt: 0,
    runStartAt: 0,
    message: { text: 'Forge a word that fits the lock.', kind: 'info' },
    onChange: null,
  };
  game.notify = () => {
    if (typeof game.onChange === 'function') game.onChange();
  };
  game.setMessage = (text, kind = 'info') => {
    game.message = { text, kind };
  };
  return game;
}

/** Begin a fresh run from the how-to screen. */
export function startRun(game) {
  game.lockIndex = 0;
  game.worn = new Set();
  game.filesLeft = FILES_PER_RUN;
  game.score = 0;
  game.lockScores = [];
  game.crackedWords = [];
  game.runStartAt = Date.now();
  startLock(game);
  game.screen = 'play';
  game.setMessage('Lock 1 of 5 — type a word that fits every chamber.');
  game.notify();
}

/** Set up the current lock: fresh typed word, fresh jam state, fresh clock. */
export function startLock(game) {
  const lock = buildLock(game.list, game.rand, game.lockIndex, game.worn);
  if (lock === null) throw new Error('no fair lock could be built');
  game.lock = lock;
  game.typed = '';
  game.lastCheck = null;
  game.jammedThisLock = false;
  game.filesUsedThisLock = 0;
  game.fileMode = false;
  game.lockStartAt = Date.now();
}

/** Type one letter into the key. Worn letters are refused with a dull thud. */
export function typeLetter(game, letter) {
  if (game.screen !== 'play') return;
  const ch = letter.toLowerCase();
  if (!isTypeable(ch)) return;
  if (game.worn.has(ch)) {
    sounds.worn();
    game.setMessage(`"${ch}" is worn dull from the last lock — pick another letter.`, 'warn');
    game.notify();
    return;
  }
  if (game.typed.length >= game.lock.length) return;
  game.typed += ch;
  game.lastCheck = null;
  sounds.key();
  game.notify();
}

/** Delete the last typed letter. */
export function eraseLetter(game) {
  if (game.screen !== 'play' || game.typed.length === 0) return;
  game.typed = game.typed.slice(0, -1);
  game.lastCheck = null;
  sounds.erase();
  game.notify();
}

/** Insert the key and turn it: the lock either opens or jams. */
export function submitWord(game) {
  if (game.screen !== 'play') return;
  const word = game.typed;
  if (word.length < game.lock.length) {
    game.setMessage(`The key is short — the lock needs ${game.lock.length} letters.`, 'warn');
    sounds.notWord();
    game.notify();
    return;
  }
  if (!isKnownWord(game.list, word)) {
    sounds.notWord();
    game.setMessage(`"${word}" is not in the locksmith's dictionary.`, 'warn');
    game.notify();
    return;
  }
  const { results, reasons, opened } = checkWord(word, game.lock);
  game.lastCheck = results;
  if (opened) {
    crackLock(game, word);
    return;
  }
  game.jammedThisLock = true;
  sounds.jam();
  const held = (reason) =>
    results.map((r, i) => (r === 'jam' && reasons[i] === reason ? i + 1 : null)).filter((n) => n !== null);
  const listChambers = (nums) =>
    nums.length > 1 ? `${nums.slice(0, -1).join(', ')} and ${nums[nums.length - 1]}` : String(nums[0]);
  const parts = [];
  const heightJams = held('height');
  if (heightJams.length > 0) parts.push(`chamber${heightJams.length > 1 ? 's' : ''} ${listChambers(heightJams)} ${heightJams.length > 1 ? 'are' : 'is'} the wrong height`);
  const stampJams = held('stamped');
  if (stampJams.length > 0 && game.lock.stamped) {
    parts.push(`chamber ${listChambers(stampJams)} must hold “${game.lock.stamped.letter}”`);
  }
  const linkJams = held('linked');
  if (linkJams.length > 0) parts.push(`chambers ${listChambers(linkJams)} must match each other`);
  game.setMessage(`JAMMED — ${parts.join('; ')}. The matching pins stayed green; rework the word.`, 'bad');
  game.notify();
}

/** A lock opens: score it, wear its letters, and show the cracked card. */
export function crackLock(game, word) {
  const seconds = Math.max(0, Math.round((Date.now() - game.lockStartAt) / 1000));
  const points = lockPoints(game.lockIndex, seconds, game.jammedThisLock, game.filesUsedThisLock);
  game.score += points.total;
  game.lockScores.push({ lock: game.lockIndex + 1, word, seconds, ...points });
  game.crackedWords.push(word);
  // Key wear: the word's consonants go dull for the next lock only.
  // Vowels are never worn — otherwise common words would starve the next lock.
  game.worn = new Set([...word].filter((ch) => !'aeiou'.includes(ch)));
  sounds.crack();
  if (game.lockIndex + 1 >= LOCK_COUNT) {
    game.screen = 'vault';
    sounds.vault();
    game.setMessage('The vault is open.', 'good');
  } else {
    game.screen = 'cracked';
    game.setMessage(
      `CLICK! Lock ${game.lockIndex + 1} open — "${word}" forged the key. +${points.total} points.`,
      'good',
    );
  }
  game.notify();
}

/** Move on to the next lock after the cracked card. */
export function nextLock(game) {
  game.lockIndex += 1;
  startLock(game);
  game.screen = 'play';
  const lastWord = game.crackedWords[game.crackedWords.length - 1];
  game.setMessage(
    lastWord
      ? `Lock ${game.lockIndex + 1} of 5 — the consonants of "${lastWord}" are worn dull for this lock.`
      : `Lock ${game.lockIndex + 1} of 5 — type a word that fits every chamber.`,
  );
  game.notify();
}

/** Arm or disarm file mode: the next chamber clicked gets hollowed out. */
export function toggleFileMode(game) {
  if (game.screen !== 'play') return;
  if (game.filesLeft <= 0) {
    game.setMessage('No files left — the toolkit is empty.', 'warn');
    game.notify();
    return;
  }
  game.fileMode = !game.fileMode;
  game.setMessage(
    game.fileMode
      ? 'File armed — click a chamber to hollow it out. Any letter will fit it.'
      : 'File put away.',
  );
  game.notify();
}

/** Hollow out one chamber so any letter height fits it. */
export function fileChamber(game, index) {
  if (game.screen !== 'play' || !game.fileMode) return;
  if (game.lock.filed.has(index)) return;
  game.lock.filed.add(index);
  game.filesLeft -= 1;
  game.filesUsedThisLock += 1;
  game.fileMode = false;
  sounds.file();
  game.setMessage(`Chamber ${index + 1} filed hollow — any letter fits it now. Clean-pick bonus lost for this lock.`, 'warn');
  game.notify();
}

/** A hint: the first everyday word that would open this lock. */
export function hintWord(game) {
  return exampleSolution(game.list, game.lock, game.worn);
}

/**
 * Ask the locksmith for a hint. A hint costs the clean-pick bonus for this
 * lock, so it is a real trade, not a free answer.
 */
export function useHint(game) {
  const word = hintWord(game);
  if (!word) return null;
  game.jammedThisLock = true;
  game.setMessage(`A locksmith whispers: “${word}” would open this lock. Clean-pick bonus lost.`, 'info');
  game.notify();
  return word;
}

/** Elapsed run time in seconds. */
export function runSeconds(game) {
  if (!game.runStartAt) return 0;
  return Math.max(0, Math.round((Date.now() - game.runStartAt) / 1000));
}
