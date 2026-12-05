// Letter height classes: the heart of Keyway. Every lowercase letter belongs to
// exactly one class by how far its shape rises above or drops below the line.
export const TALL_LETTERS = 'bdfhklt';
export const FLAT_LETTERS = 'aceimnorsuvwxz';
export const LOW_LETTERS = 'gjpqy';

export const HEIGHT = { TALL: 'TALL', FLAT: 'FLAT', LOW: 'LOW' };

const CLASS_OF = new Map();
for (const ch of TALL_LETTERS) CLASS_OF.set(ch, HEIGHT.TALL);
for (const ch of FLAT_LETTERS) CLASS_OF.set(ch, HEIGHT.FLAT);
for (const ch of LOW_LETTERS) CLASS_OF.set(ch, HEIGHT.LOW);

/** The height class of one lowercase letter, or null for anything else. */
export function heightOf(letter) {
  return CLASS_OF.get(letter) ?? null;
}

/** The one-letter height code of a letter: 'T', 'F' or 'L', or null. */
export function heightCodeOf(letter) {
  const h = heightOf(letter);
  if (h === HEIGHT.TALL) return 'T';
  if (h === HEIGHT.LOW) return 'L';
  if (h === HEIGHT.FLAT) return 'F';
  return null;
}

/** The height signature of a whole word, e.g. "plant" -> "TFLFF". */
export function signatureOf(word) {
  let out = '';
  for (const ch of word) {
    const h = heightOf(ch);
    if (h === null) return null;
    out += h === HEIGHT.TALL ? 'T' : h === HEIGHT.LOW ? 'L' : 'F';
  }
  return out;
}

/** True when the letter is a plain a-z letter the game can type. */
export function isTypeable(letter) {
  return CLASS_OF.has(letter);
}

/** The letters of one class, in tray order. */
export function lettersOf(height) {
  if (height === HEIGHT.TALL) return [...TALL_LETTERS];
  if (height === HEIGHT.LOW) return [...LOW_LETTERS];
  return [...FLAT_LETTERS];
}
