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
- `node tests/smoke.mjs`: 60 full games between bots. `node tests/rules.mjs`: cards, hand eligibility, save and resume, settings, audio fallback. `tests/progeny.sql` and `tests/race.sh`: the server, on an empty PostgreSQL.
- `python3 scripts/fetch-audio.py`: rebuilds `assets/audio` from the original CC0 files (macOS).

## Offline

Rules, texts, rulings, fonts, icons, music and effects ship with the game. Card backs, from KRCG, ship too. Card art does not: it is downloaded from KRCG the first time a card appears and then kept on the device. Until then the card shows its text.

## Saving

A match is saved after each of your decisions and can be resumed from **Continue Match**. The save holds the decks, the shuffle seed and your decisions, and is replayed when you come back. A damaged save, or one from a version with different rules, is removed with a notice; decks, profiles and settings are kept separately.

## Accounts

The game has two modes, chosen by `js/config.js`.

**With a server** (`url` filled in, see [server/README.md](server/README.md)), entry is by invitation. Three founders hold three Progeny Keys each; every later member up to generation 12 gets one, generation 13 gets none, and the community closes at 111 accounts. Members can open online tables, invite each other by code or by name, and let bots fill the empty seats. The profile holds the keys, the display name and the password; the Book of Lineages shows who brought whom. Decks, settings and match history stay on the device.

**Without a server** (`url` empty, as shipped), sign-in is local. A profile keeps its saves, record and crest on this device. The password is stored only as a salted, stretched SHA-256 hash, so a lost one cannot be recovered; if you type an email, only the part before the @ is kept. **Continue as Guest** needs nothing.

## Influence

One click on a vampire moves every transfer it can take, and shows the pool and blood you end with first. `+1` moves a single one. The rules still count each transfer.

## Opening and menus

The loading line moves when a file or task has really finished. The opening plays once each time the game starts; any key or click skips it, reduced motion leaves it out, and Settings > Graphics turns it off or plays it again.

## Collection

**Deck Builder**: card library, current deck and card inspection side by side. Filter by type, clan, Discipline, group and automation; click `+` and `−`, double-click, or drag a card in or out. Every change is saved. A preconstructed deck is never changed: the first edit makes a copy. The game has no card ownership, so numbers on a card are copies in the deck. **Codex** lists the turn, clans and Disciplines from the card database. **Profile** shows your record and the last 60 matches finished on this device.

## Soundtrack

The original score is written as code in `scripts/score.js` and rendered by `scripts/render-score.ps1` (Windows, system Edge, nothing to install). The match music has three layers in step with each other: calm, tension during an action or at 10 pool or less, and drama in combat. Settings > Sound > Soundtrack brings back the earlier CC0 tracks as **Classic**.

## Keyboard

Tab and arrows move, Enter or Space choose, Esc closes or cancels, `I` inspects a card, `H` opens the history, `P` pauses the bots, Space shows the next play, `M` mutes.

## Design

One token source, two territories: the interface (mobile and desktop) in a Diablo IV × Dark Souls language of warm black, stone and matte bronze; the board — velvet, card material, HUD — untouched. Colours, type, elevation, logo and icon rules and the place of each number are in [DESIGN.md](DESIGN.md).

## Credits

Fan project with no official affiliation. *Vampire: The Eternal Struggle* and its texts belong to Paradox Interactive AB. Card data, rulings, Discipline, card type and clan symbols, card backs: [KRCG](https://static.krcg.org). Sect symbols: Paradox Interactive, [World of Darkness community assets](https://www.paradoxinteractive.com/games/world-of-darkness/community/free-content). Fonts Cinzel and Alegreya Sans: SIL Open Font License. Music and sound: see [CREDITS_AUDIO.md](CREDITS_AUDIO.md).

## Rendering

Cards and text are HTML. `js/stage.js` adds two WebGL2 canvases: the lit table and the blood in the medallions behind them, and at most 150 particles above. Materials are generated once into two 1024 px textures. Without WebGL2, after a lost context or with Settings > Graphics > Simple, the CSS table takes over. Reduce motion redraws only when the table changes.
