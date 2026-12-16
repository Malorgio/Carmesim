# Carmesim

Solo client for *Vampire: The Eternal Struggle* with bots and automatic rules, made for testing decks. Plain HTML, CSS and JavaScript: `index.html` opens straight in the browser.

## Download

Every push to `main` builds the installers in **Actions → desktop → Artifacts**. A `v1.0.0` tag publishes the same files in **Releases**.

| System | File |
| --- | --- |
| Windows x64 | `.exe` (NSIS), `.msi` and a portable executable |
| macOS Intel | `.dmg` and `.app.zip` (`x86_64-apple-darwin`) |
| macOS Apple Silicon | `.dmg` and `.app.zip` (`aarch64-apple-darwin`) |

No binary has a paid signature. On Windows, SmartScreen asks for **More info → Run anyway**. On macOS, open it once and allow it in **System Settings → Privacy & Security → Open Anyway**. Removing those warnings needs a Windows code signing certificate and an Apple Developer account with notarisation.

## Build

- `scripts/build-windows-lite.ps1`: light executable, only needs what ships with Windows; opens in the system Edge.
- `scripts/build-windows.ps1`: Tauri installers (Node, Rust and C++ Build Tools).
- `scripts/build-macos.sh [x86_64|aarch64|universal]`: app and DMG (Node, Rust and Xcode CLT).
- `node tests/smoke.mjs`: 60 full games between bots. `node tests/rules.mjs`: cards, hand eligibility, save and resume, settings, audio fallback.
- `python3 scripts/fetch-audio.py`: rebuilds `assets/audio` from the original CC0 files (macOS).

## Offline

Rules, texts, rulings, fonts, icons, music and effects ship with the game. Card art does not: it is downloaded from KRCG the first time a card appears and then kept on the device. Until then the card shows its text.

## Saving

A match is saved after each of your decisions and can be resumed from **Continue game**. The save holds the decks, the shuffle seed and your decisions, and is replayed when you come back. A damaged save, or one from a version with different rules, is removed with a notice; decks, profiles and settings are kept separately.

## Keyboard

Tab and arrows move, Enter or Space choose, Esc closes or cancels, `I` inspects a card, `H` opens the history, `P` pauses the bots, Space shows the next play, `M` mutes.

## Credits

Fan project with no official affiliation. *Vampire: The Eternal Struggle* and its texts belong to Paradox Interactive AB. Card data and rulings: [KRCG](https://static.krcg.org). Fonts Cinzel and Alegreya Sans: SIL Open Font License. Music and sound: see [CREDITS_AUDIO.md](CREDITS_AUDIO.md).

## Rendering

Cards and text are HTML. `js/stage.js` adds two WebGL2 canvases: the lit table and the blood in the medallions behind them, and at most 150 particles above. Materials are generated once into two 1024 px textures. Without WebGL2, after a lost context or with Settings > Graphics > Simple, the CSS table takes over. Reduce motion redraws only when the table changes.
