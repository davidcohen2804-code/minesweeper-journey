# Minesweeper Journey — working rules

Two teams work on this game in parallel (David + his Claude, Yochai + his Claude). These rules keep us from breaking each other's work.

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
