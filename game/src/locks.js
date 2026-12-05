// Lock generation: every lock is chosen from a real bucket of everyday words,
// never from a raw random pattern, so no lock is a brick wall or a pushover.
// Difficulty rises across the five locks of a run.
import { heightCodeOf } from './letters.js';
import { shuffled } from './random.js';
import { fittingCount, fittingWords } from './words.js';

// One entry per lock: its length, the solution-count band the pattern must
// fall in (after key wear), and which security pin it introduces.
const LOCK_PLAN = [
  { length: 5, min: 6, max: 30, security: 'none', mixed: true },
  { length: 5, min: 5, max: 25, security: 'none', mixed: false },
  { length: 6, min: 4, max: 15, security: 'stamped', mixed: false },
  { length: 6, min: 3, max: 12, security: 'linked', mixed: false },
  { length: 7, min: 3, max: 10, security: 'stamped', mixed: false },
];

export const LOCK_COUNT = LOCK_PLAN.length;

/**
 * Build one lock for a run. `banned` holds the worn letters (key wear) that
 * no solution may use. Returns null only when no fair pattern exists at all.
 */
export function buildLock(list, rand, lockIndex, banned) {
  const plan = LOCK_PLAN[lockIndex];
  const keys = shuffled(rand, [...list.buckets.keys()].filter((k) => k.startsWith(`${plan.length}:`)));
  for (const key of keys) {
    const sig = key.slice(2);
    if (plan.mixed && !(sig.includes('T') && sig.includes('F') && sig.includes('L'))) continue;
    const count = fittingCount(list, plan.length, sig, banned);
    if (count < plan.min || count > plan.max) continue;
    const lock = { index: lockIndex, length: plan.length, pattern: [...sig], stamped: null, linked: null, filed: new Set() };
    if (plan.security === 'stamped' && !addStampedPin(list, rand, lock, banned)) continue;
    if (plan.security === 'linked' && !addLinkedPair(list, rand, lock, banned)) continue;
    return lock;
  }
  // Relaxed fallback: any pattern with at least two fitting words.
  for (const key of keys) {
    const sig = key.slice(2);
    if (fittingCount(list, plan.length, sig, banned) >= 2) {
      return { index: lockIndex, length: plan.length, pattern: [...sig], stamped: null, linked: null, filed: new Set() };
    }
  }
  return null;
}

/** Stamp one chamber with a fixed letter, keeping at least 3 solutions. */
function addStampedPin(list, rand, lock, banned) {
  const chambers = shuffled(rand, lock.pattern.map((_, i) => i));
  for (const i of chambers) {
    const height = lock.pattern[i];
    const letters = [...'abcdefghijklmnopqrstuvwxyz'].filter((ch) => heightCodeOf(ch) === height && !banned.has(ch));
    for (const letter of shuffled(rand, letters)) {
      const remaining = fittingWords(list, lock.length, lock.pattern.join(''), banned, (w) => w[i] === letter);
      if (remaining.length >= 3 && remaining.length <= 18) {
        lock.stamped = { chamber: i, letter };
        return true;
      }
    }
  }
  return false;
}

/** Link two chambers with a copper bar: both must hold the same letter. */
function addLinkedPair(list, rand, lock, banned) {
  const pairs = [];
  for (let i = 0; i < lock.length; i++) {
    for (let j = i + 1; j < lock.length; j++) {
      if (lock.pattern[i] === lock.pattern[j]) pairs.push([i, j]);
    }
  }
  for (const [i, j] of shuffled(rand, pairs)) {
    const height = lock.pattern[i];
    const letters = [...'abcdefghijklmnopqrstuvwxyz'].filter((ch) => heightCodeOf(ch) === height && !banned.has(ch));
    for (const letter of shuffled(rand, letters)) {
      const remaining = fittingWords(list, lock.length, lock.pattern.join(''), banned, (w) => w[i] === letter && w[j] === letter);
      if (remaining.length >= 2 && remaining.length <= 14) {
        lock.linked = { chambers: [i, j], letter };
        return true;
      }
    }
  }
  return false;
}

/**
 * Check a submitted word against a lock. Returns one result per chamber:
 * 'match', 'jam' (wrong height, wrong stamped letter or broken link), or
 * 'open' (filed), plus the reason each jammed chamber held, so the feedback
 * can say *why* it held instead of lumping every jam together.
 */
export function checkWord(word, lock) {
  const results = [];
  const reasons = [];
  for (let i = 0; i < lock.length; i++) {
    if (lock.filed.has(i)) {
      results.push('open');
      reasons.push(null);
      continue;
    }
    const ch = word[i];
    const code = heightCodeOf(ch);
    if (code !== lock.pattern[i]) {
      results.push('jam');
      reasons.push('height');
      continue;
    }
    if (lock.stamped && lock.stamped.chamber === i && ch !== lock.stamped.letter) {
      results.push('jam');
      reasons.push('stamped');
      continue;
    }
    if (lock.linked && lock.linked.chambers.includes(i)) {
      const other = lock.linked.chambers.find((c) => c !== i);
      if (word[other] !== ch) {
        results.push('jam');
        reasons.push('linked');
        continue;
      }
    }
    results.push('match');
    reasons.push(null);
  }
  return { results, reasons, opened: results.every((r) => r !== 'jam') };
}

/** One example solution word for a lock (for hints and demo play). */
export function exampleSolution(list, lock, banned) {
  const words = fittingWords(list, lock.length, lock.pattern.join(''), banned, (w) => {
    if (lock.stamped && w[lock.stamped.chamber] !== lock.stamped.letter) return false;
    if (lock.linked) {
      const [a, b] = lock.linked.chambers;
      if (w[a] !== w[b]) return false;
    }
    return true;
  });
  return words.length > 0 ? words[0] : null;
}
