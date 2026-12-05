// The word list: loads game/data/words.json and groups every word by its
// (length, height signature) bucket, so the lock generator can ask exactly
// how many everyday words fit a given lock shape.
import { heightOf, signatureOf } from './letters.js';

export async function loadWordList() {
  const response = await fetch('data/words.json');
  if (!response.ok) throw new Error('word list failed to load');
  const data = await response.json();
  const words = data.words.filter((w) => typeof w === 'string' && /^[a-z]{5,7}$/.test(w));
  const byLength = new Map();
  const buckets = new Map();
  for (const word of words) {
    const sig = signatureOf(word);
    if (sig === null) continue;
    if (!byLength.has(word.length)) byLength.set(word.length, []);
    byLength.get(word.length).push(word);
    const key = `${word.length}:${sig}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(word);
  }
  return { words, byLength, buckets, wordSet: new Set(words) };
}

/** Every word of a length whose height signature is `sig`. */
export function wordsForPattern(list, length, sig) {
  return list.buckets.get(`${length}:${sig}`) ?? [];
}

/** How many words fit a pattern, ignoring letters in `banned` (key wear). */
export function fittingCount(list, length, sig, banned) {
  return wordsForPattern(list, length, sig).filter(
    (w) => ![...w].some((ch) => banned.has(ch)),
  ).length;
}

/** Words fitting a pattern, ignoring letters in `banned`, with an optional
 *  extra per-word test (stamped letters, linked pairs). */
export function fittingWords(list, length, sig, banned, extraTest) {
  return wordsForPattern(list, length, sig).filter(
    (w) => ![...w].some((ch) => banned.has(ch)) && (!extraTest || extraTest(w)),
  );
}

/** True when the word is in the game's dictionary. */
export function isKnownWord(list, word) {
  return list.wordSet.has(word);
}
