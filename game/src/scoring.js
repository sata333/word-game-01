// Scoring: three transparent lines per lock, shown on the lock-cracked card.
export const BASE_POINTS = [100, 150, 200, 250, 300];
export const CLEAN_BONUS = 50;
export const FILE_PENALTY = 10;

/** Speed bonus: 50 points for a crack inside 10 seconds, fading to 0 at 35. */
export function speedBonus(seconds) {
  if (seconds <= 10) return 50;
  if (seconds >= 35) return 0;
  return Math.max(0, 50 - Math.round((seconds - 10) * 2));
}

/**
 * Points for one cracked lock.
 * `jammed` — any jam happened on this lock; `filesUsed` — chambers filed.
 */
export function lockPoints(lockIndex, seconds, jammed, filesUsed) {
  const clean = !jammed && filesUsed === 0;
  return {
    base: BASE_POINTS[lockIndex],
    speed: speedBonus(seconds),
    clean: clean ? CLEAN_BONUS : 0,
    filePenalty: -FILE_PENALTY * filesUsed,
    total:
      BASE_POINTS[lockIndex] +
      speedBonus(seconds) +
      (clean ? CLEAN_BONUS : 0) -
      FILE_PENALTY * filesUsed,
  };
}
