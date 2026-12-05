# Keyway — pick brass locks with words

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sata333/word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sata333/word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Keyway** is an original word game for the make.fun bounty
*Build a Word Game People Want to Play*. Pick five brass pin-tumbler locks by
forging words whose letters fit the locks — then open the vault.

## The twist

Every lowercase letter has a height: **TALL** letters rise high (`b d f h k l t`),
**FLAT** letters sit level (`a c e i m n o r s u v w x z`), **LOW** letters drop
below the line (`g j p q y`). Each lock chamber wants one height. Type a real
English word of the lock's length and slide it in as a key: matching chambers
snap green to the shear line, a wrong height jams red. Nobody thinks about
letter heights when finding words — until a lock makes them.

## The rules

1. **Read the lock.** Each chamber shows the letter height it wants.
2. **Forge a word.** A real English word of the lock's length. Matching pins
   snap green; mismatches jam red and cost the clean-pick bonus.
3. **Mind the wear.** The letters of the word that cracked a lock go dull —
   you cannot use them on the next lock.
4. **Watch for security pins.** Later locks stamp one chamber with a fixed
   letter, or link two chambers that must hold the same letter.
5. **Two files per run.** Press `F` (or the FILE button) and click a chamber to
   hollow it out — any letter fits, but the clean-pick bonus is lost.
6. **Open all five locks** to crack the vault. Faster cracks and clean picks
   score more: base points per lock, a speed bonus, and a clean-pick bonus.

## Controls

Type letters on the keyboard or click the brass tray · `Enter` inserts the key ·
`Backspace` erases · `F` files a chamber · `H` asks the locksmith for a hint.

## Play it

No install, no network. Serve `game/` with any static server and open
`game/index.html` in desktop Chrome:

```
node serve.ts   # then open http://localhost:8080
```

## Files

- `game/index.html` — page shell and the four screens (how-to, play, cracked, vault)
- `game/style.css` — the brass-and-dark-vault look
- `game/src/main.js` — boot: loads the word list, wires input, opens the how-to screen
- `game/src/game.js` — the game state: five locks, key wear, files, scoring
- `game/src/locks.js` — lock generation from real word buckets, security pins, word checking
- `game/src/words.js` — loads and buckets the word list
- `game/src/letters.js` — the three letter-height classes
- `game/src/render.js` — draws the lock, key, tray and screens
- `game/src/input.js` — keyboard and mouse input
- `game/src/sound.js` — synthesized WebAudio clicks, clunks and chimes
- `game/src/shots.js` — deterministic screenshot states (`?shot=howto|play|end`)
- `game/src/random.js` — seeded random numbers
- `game/data/words.json` — 2,704 everyday English words (5–7 letters), written for this game, plus their common -s / -ed / -ing forms
- `main.ts` — the make.fun hand-in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, copied unchanged from the kit

## Screenshots

The three screenshots in `screenshots/` are real renders of the game's own code:
`01-how-to-play.png` (how-to screen), `02-round-in-progress.png` (lock 4 mid-pick,
linked chambers and one filed chamber, one word jammed on a single pin), `03-round-end.png` (the open vault with
all five forged keys).

## License

MIT — see `LICENSE`.
