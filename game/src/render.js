// Rendering: draws the game state into the page's DOM. No rules live here;
// every decision comes from game.js, locks.js and scoring.js.
import { HEIGHT, lettersOf } from './letters.js';
import { LOCK_COUNT } from './locks.js';
import { runSeconds } from './game.js';
import { speedBonus } from './scoring.js';

const $ = (id) => document.getElementById(id);

const NEED_LABEL = { TALL: 'TALL', FLAT: 'FLAT', LOW: 'LOW' };
const NEED_GLYPH = { TALL: '▲', FLAT: '▬', LOW: '▼' };

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Show exactly one screen section. */
export function showScreen(name) {
  for (const section of document.querySelectorAll('.screen')) {
    section.classList.toggle('hidden', section.id !== `screen-${name}`);
  }
}

/** Redraw everything from the current game state. */
export function renderAll(game) {
  showScreen(game.screen);
  renderHeader(game);
  if (game.screen === 'play' || game.screen === 'cracked') renderLock(game);
  renderTray(game);
  renderMessage(game);
  if (game.screen === 'cracked') renderCracked(game);
  if (game.screen === 'vault') renderVault(game);
  $('btn-file').classList.toggle('armed', game.fileMode);
  $('btn-file').textContent = game.fileMode ? 'FILING — click a chamber' : `FILE A CHAMBER (${game.filesLeft} left)`;
}

function renderHeader(game) {
  $('stat-lock').textContent = game.lock ? `LOCK ${game.lockIndex + 1} / ${LOCK_COUNT}` : '—';
  $('stat-score').textContent = `SCORE ${game.score}`;
  $('stat-time').textContent = formatTime(runSeconds(game));
  $('stat-files').textContent = `FILES ${game.filesLeft}`;
  renderLockStrip(game);
}

/** Five-lock progress strip: which lock, what twist it carries, what's open. */
const STRIP_TWISTS = ['', '', 'STAMP', 'LINK', 'STAMP'];
function renderLockStrip(game) {
  const strip = $('lock-strip');
  if (!strip) return;
  strip.innerHTML = '';
  for (let i = 0; i < LOCK_COUNT; i++) {
    const chip = document.createElement('span');
    chip.className = 'lock-chip';
    if (i < game.lockIndex || game.screen === 'vault') chip.classList.add('done');
    else if (i === game.lockIndex && game.screen !== 'howto') chip.classList.add('current');
    chip.textContent = i < game.lockIndex || game.screen === 'vault'
      ? `LOCK ${i + 1} ✓${STRIP_TWISTS[i] ? ` · ${STRIP_TWISTS[i]}` : ''}`
      : `LOCK ${i + 1}${STRIP_TWISTS[i] ? ` · ${STRIP_TWISTS[i]}` : ''}`;
    strip.appendChild(chip);
  }
}

function renderLock(game) {
  const lock = game.lock;
  const wrap = $('lock-chambers');
  wrap.innerHTML = '';
  const linkBar = document.createElement('div');
  linkBar.className = 'linkbar';
  linkBar.style.display = 'none';
  wrap.appendChild(linkBar);

  lock.pattern.forEach((height, i) => {
    const chamber = document.createElement('div');
    chamber.className = 'chamber';
    chamber.dataset.index = String(i);
    if (lock.filed.has(i)) chamber.classList.add('filed');
    if (lock.stamped && lock.stamped.chamber === i) chamber.classList.add('stamped');
    if (lock.linked && lock.linked.chambers.includes(i)) chamber.classList.add('linked');

    const pin = document.createElement('div');
    pin.className = 'pin';
    const check = game.lastCheck ? game.lastCheck[i] : null;
    if (check === 'match') pin.classList.add('match');
    else if (check === 'jam') pin.classList.add('jam');
    else if (check === 'open') pin.classList.add('match');
    chamber.appendChild(pin);

    const tooth = document.createElement('div');
    tooth.className = 'tooth';
    const letter = game.typed[i] ?? '';
    if (letter) {
      tooth.classList.add(heightClassOf(letter));
    } else {
      tooth.classList.add('empty');
    }
    const bar = document.createElement('div');
    bar.className = 'bar';
    tooth.appendChild(bar);
    const glyph = document.createElement('span');
    glyph.className = 'letter';
    glyph.textContent = letter || NEED_GLYPH[height];
    tooth.appendChild(glyph);
    chamber.appendChild(tooth);

    const need = document.createElement('div');
    need.className = 'need';
    if (lock.filed.has(i)) need.textContent = 'ANY';
    else if (lock.stamped && lock.stamped.chamber === i) need.textContent = `MUST BE “${lock.stamped.letter}”`;
    else if (lock.linked && lock.linked.chambers.includes(i)) {
      const other = lock.linked.chambers.find((c) => c !== i) + 1;
      need.textContent = `SAME AS #${other}`;
    } else need.textContent = NEED_LABEL[height];
    chamber.appendChild(need);

    wrap.appendChild(chamber);
  });

  // Copper bar joining a linked pair, measured from the chambers just built.
  if (lock.linked) {
    const [a, b] = lock.linked.chambers;
    const first = wrap.querySelector(`.chamber[data-index="${a}"]`);
    const second = wrap.querySelector(`.chamber[data-index="${b}"]`);
    if (first && second) {
      const left = first.offsetLeft + first.offsetWidth / 2;
      const right = second.offsetLeft + second.offsetWidth / 2;
      linkBar.style.display = 'block';
      linkBar.style.left = `${left}px`;
      linkBar.style.width = `${right - left}px`;
      linkBar.title = 'Linked pins — both chambers must hold the same letter';
    }
  }

  $('lock-title').textContent = `LOCK ${game.lockIndex + 1} — ${lock.length} chambers`;
  const kinds = [];
  if (lock.stamped) kinds.push(`one chamber is stamped “${lock.stamped.letter}”`);
  if (lock.linked) kinds.push('two chambers are linked — same letter in both');
  if (lock.filed.size > 0) kinds.push(`${lock.filed.size} chamber${lock.filed.size > 1 ? 's' : ''} filed hollow`);
  const elapsed = Math.max(0, Math.round((Date.now() - game.lockStartAt) / 1000));
  const cleanLeft = !game.jammedThisLock && game.filesUsedThisLock === 0;
  $('lock-bonuses').textContent = `Crack it now: +${speedBonus(elapsed)} speed · Clean pick ${cleanLeft ? '+50' : 'lost'}`;
}

function heightClassOf(letter) {
  if ('bdfhklt'.includes(letter)) return 'tall';
  if ('gjpqy'.includes(letter)) return 'low';
  return 'flat';
}

function renderTray(game) {
  const tray = $('tray');
  tray.innerHTML = '';
  for (const height of [HEIGHT.TALL, HEIGHT.FLAT, HEIGHT.LOW]) {
    const row = document.createElement('div');
    row.className = `tray-row tray-${height.toLowerCase()}`;
    const label = document.createElement('span');
    label.className = 'tray-label';
    label.textContent = height;
    row.appendChild(label);
    for (const letter of lettersOf(height)) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'tray-key';
      key.dataset.letter = letter;
      key.textContent = letter;
      if (game.worn.has(letter)) {
        key.classList.add('worn');
        key.title = 'Worn dull from the last lock';
      }
      row.appendChild(key);
    }
    tray.appendChild(row);
  }
  const note = $('wear-note');
  if (note) {
    if (game.worn.size > 0 && game.crackedWords.length > 0) {
      const lastWord = game.crackedWords[game.crackedWords.length - 1];
      note.textContent = `Dulled by Lock ${game.lockIndex} (“${lastWord}”): ${[...game.worn].join(' ')} — sharp again next lock. Vowels never wear out.`;
    } else {
      note.textContent = '';
    }
  }
}

function renderMessage(game) {
  const el = $('message');
  el.textContent = game.message.text;
  el.className = `message ${game.message.kind}`;
}

function renderCracked(game) {
  const entry = game.lockScores[game.lockScores.length - 1];
  if (!entry) return;
  $('cracked-title').textContent = `LOCK ${entry.lock} OPEN`;
  $('cracked-word').textContent = entry.word;
  $('cracked-lines').innerHTML = '';
  const lines = [
    [`Base — lock ${entry.lock}`, `+${entry.base}`],
    [`Speed — cracked in ${entry.seconds}s`, `+${entry.speed}`],
    ['Clean pick — no jam, no file', entry.clean > 0 ? `+${entry.clean}` : '—'],
  ];
  if (entry.filePenalty < 0) lines.push(['Files used', `${entry.filePenalty}`]);
  lines.push(['Lock total', `+${entry.total}`]);
  for (const [label, value] of lines) {
    const row = document.createElement('div');
    row.className = 'score-row';
    const a = document.createElement('span');
    a.textContent = label;
    const b = document.createElement('span');
    b.textContent = value;
    row.append(a, b);
    $('cracked-lines').appendChild(row);
  }
  $('cracked-next').textContent = entry.lock < LOCK_COUNT ? `NEXT LOCK →` : 'OPEN THE VAULT →';
}

function renderVault(game) {
  $('vault-score').textContent = String(game.score);
  $('vault-time').textContent = formatTime(runSeconds(game));
  const keys = $('vault-keys');
  keys.innerHTML = '';
  game.crackedWords.forEach((word, i) => {
    const keyEl = document.createElement('div');
    keyEl.className = 'vault-key';
    const label = document.createElement('div');
    label.className = 'vault-key-label';
    label.textContent = `LOCK ${i + 1}`;
    const teeth = document.createElement('div');
    teeth.className = 'vault-teeth';
    for (const ch of word) {
      const tooth = document.createElement('span');
      tooth.className = `vault-tooth ${heightClassOf(ch)}`;
      tooth.textContent = ch;
      teeth.appendChild(tooth);
    }
    keyEl.append(label, teeth);
    keys.appendChild(keyEl);
  });
  const table = $('vault-table');
  table.innerHTML = '';
  for (const entry of game.lockScores) {
    const row = document.createElement('div');
    row.className = 'score-row';
    const a = document.createElement('span');
    a.textContent = `Lock ${entry.lock} — ${entry.word} (${entry.seconds}s)`;
    const b = document.createElement('span');
    b.textContent = `+${entry.total}`;
    row.append(a, b);
    table.appendChild(row);
  }
  const total = document.createElement('div');
  total.className = 'score-row total';
  const a = document.createElement('span');
  a.textContent = 'TOTAL';
  const b = document.createElement('span');
  b.textContent = String(game.score);
  total.append(a, b);
  table.appendChild(total);
}
