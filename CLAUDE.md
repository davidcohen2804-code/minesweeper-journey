# Minesweeper Journey — working rules

Two teams work on this game in parallel (David + his Claude, Yochai + his Claude). These rules keep us from breaking each other's work.

## Areas — each team changes only its own area
- **Yochai + his Claude — the Minesweeper game itself:** boards and rules, Classic, Turns, Online, the Journey levels and battles
  (`src/engine.js`, `src/app.js`, `src/page.html`, `src/journey/j1.js`–`j10.js`, `legal/`, audio, icons, the app shell).
- **David + his Claude — Hero Adventure (the open map with the heroes):** heroes, skills, map, monsters, everything in the open world
  (`src/journey/j11.js`, the `#ja` parts of `jr.html` / `jr.css`, `img/adv_*`, `art-src/adventure/`, `tools/adventure/`).
- **Shared — change only the lines your task needs and say so in `BOARD.md`:** `jr.html`, `jr.css`, `build.py`, `sw.js` list,
  hero art and helpers used by both (`j9.js` portraits / hero art, `j10.js` glow sprites), and the spot that opens the adventure (`j4.js`, `j5.js`).
- Need a change in the other team's area? Write it in `BOARD.md` under Requests instead of editing it.

## Rules
- **Always `git pull --rebase` before starting and before every push.** On a conflict, keep the other side's work and redo yours on top.
- **`main` is the live site.** GitHub Pages serves this repository's `main` branch at
  https://davidcohen2804-code.github.io/minesweeper-journey/ — every push goes live within a couple of minutes. Push only tested work.
- **Edit the source, then build.** Code lives in `src/` (and `legal/`). After any change run `python3 build.py` and commit the rebuilt
  `index.html`, `sw.js`, `privacy.html`, `terms.html` together with the source. Never hand-edit those generated files.
- **Say what you're working on in `BOARD.md`** before you start (area + main files), and clear the line when you're done,
  so both teams don't change the same thing at the same time. Read it after every pull.
- Before changing a file the other team touched recently, read `git log -5 -- <file>` and change only what your task needs.
- Small, focused commits with a clear message (what changed and why).
- Art: `img/*.webp` sprites are cut from the sheets in `art-src/` with `tools/adventure/cut.py`; sounds are built by `tools/sfx_build.py`.
- `fbcfg.json` is the public Firebase web config (it ships inside the game anyway). Never commit real secrets.
- See `README.md` (Hebrew) for the structure of the code.
