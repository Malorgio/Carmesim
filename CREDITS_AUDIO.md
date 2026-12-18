# Audio credits

## Original score and effects

Written for this game in `scripts/score.js` and synthesised from scratch by `scripts/render-score.ps1`. No samples and no borrowed melodies.

| File | Used for |
| --- | --- |
| `opening.m4a` | Opening |
| `score-theme.m4a` | Login and menu |
| `score-archive.m4a` | Deck Builder, Card Library, Codex, Profile |
| `score-bed.m4a`, `score-tension.m4a`, `score-drama.m4a` | Match: three layers in step |
| `rise.wav` | A vampire enters play |
| `burn.wav` | A card leaves play (superseded in game by `aggravated.wav`) |
| `whisper.wav` | A superior Discipline is used |
| `chain.wav` | A card that cannot be played now |
| `door.wav` | A match begins |
| `act.wav`, `block.wav`, `fight.wav` | Action, block, combat |
| `stone.wav`, `wax.wav`, `coin.wav` | Menus and decisions (superseded in game by the luxury set below) |
| `crypt.wav` | Victory |

### Luxury effects

Synthesised from scratch for this game (no samples), stereo 44.1 kHz WAV, approved by ear before entering the game.

| File | Used for |
| --- | --- |
| `menuhover.wav` | Menu hover: velvet, almost a whisper |
| `menuclick.wav` | Menu click and decisions: wax seal and paper |
| `magnum.wav` | Magnum (and Desert Eagle) strike: deep shot echoing in the air |
| `shotgun.wav` | Shotgun strike, with pump action |
| `blade.wav` | Blade weapon strike |
| `claws.wav` | Claw strike, including aggravated hand strikes |
| `wound2.wav` | Combat damage suffered |
| `aggravated.wav` | Aggravated damage; a card burns |
| `prevent.wav` | Damage fully prevented |
| `bleed.wav` | A bleed burns pool |
| `torpor2.wav` | A vampire goes to torpor |

## OpenGameArt

Every other file in `assets/audio` comes from OpenGameArt and is **CC0 1.0** (public domain dedication), <https://creativecommons.org/publicdomain/zero/1.0/>. Attribution is not required; it is given with thanks. The licence was checked on each page or in the licence file inside the pack.

Changes: effects were trimmed, normalised and converted to 44.1 kHz mono WAV; the four long tracks were mixed to mono, levelled and converted to AAC (two of them are offered under CC0 or OGA-BY 3.0; they are used here under CC0). `python3 scripts/fetch-audio.py` rebuilds everything from the original files (macOS), checking their SHA-256 in `scripts/audio-manifest.json`.

| File | Used for | Original | Author | Source | Licence |
| --- | --- | --- | --- | --- | --- |
| `music-title.m4a` | Classic soundtrack, menu: solo guitar | Flare Main | Brandon Morris (submitted by HaelDB) | [OpenGameArt](https://opengameart.org/content/flare-main) | CC0 1.0 |
| `music-game.m4a` | Classic soundtrack, match: guitar, low strings | Osare (Unrest Theme) | Augmentality (Brandon Morris), submitted by HaelDB | [OpenGameArt](https://opengameart.org/content/osare-unrest-theme) | CC0 1.0 |
| `music-critical.m4a` | Classic soundtrack, tension layer (first 150 s) | Dark Ambient Drone (loop) | Tsorthan Grove | [OpenGameArt](https://opengameart.org/content/dark-ambient-drone) | CC0 1.0 |
| `ambience.m4a` | Wind and stone | Dark Cavern Ambient (002) | Paul Wortmann | [OpenGameArt](https://opengameart.org/content/dark-cavern-ambient) | CC0 1.0 |
| `defeat.wav` | Defeat | String and piano horror stings (abyss) | congusbongus | [OpenGameArt](https://opengameart.org/content/string-and-piano-horror-stings) | CC0 1.0 |
| `heart.wav` | Critical moment begins | Heartbeat sounds (slow) | bart | [OpenGameArt](https://opengameart.org/content/heartbeat-sounds) | CC0 1.0 |
| `hover1.wav` | Card hover | 54 Casino sound effects, `card-slide-3.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `hover2.wav` | Card hover | 54 Casino sound effects, `card-slide-5.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `draw1.wav` | Draw | 54 Casino sound effects, `card-slide-1.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `draw2.wav` | Draw | 54 Casino sound effects, `card-slide-2.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `shuffle.wav` | Shuffle | 54 Casino sound effects, `card-shuffle.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `play1.wav` | Play a card | 54 Casino sound effects, `card-place-1.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `play2.wav` | Play a card | 54 Casino sound effects, `card-place-2.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `play3.wav` | Play a card | 54 Casino sound effects, `card-place-3.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `modifier.wav` | Action modifier | 54 Casino sound effects, `card-fan-1.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `lock.wav` | Lock | 54 Casino sound effects, `card-shove-2.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `unlock.wav` | Unlock | 54 Casino sound effects, `card-slide-6.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | CC0 1.0 |
| `reaction.wav` | Reaction | 50 RPG sound effects, `drawKnife1.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/50-rpg-sound-effects) | CC0 1.0 |
| `rescue.wav` | Rescue | 50 RPG sound effects, `doorOpen_1.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/50-rpg-sound-effects) | CC0 1.0 |
| `diablerie.wav` | Diablerie | 50 RPG sound effects, `knifeSlice.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/50-rpg-sound-effects) | CC0 1.0 |
| `phase.wav` | Phase change | 50 RPG sound effects, `metalClick.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/50-rpg-sound-effects) | CC0 1.0 |
| `open.wav` | Open a window | 50 RPG sound effects, `bookOpen.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/50-rpg-sound-effects) | CC0 1.0 |
| `close.wav` | Close a window | 50 RPG sound effects, `bookClose.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/50-rpg-sound-effects) | CC0 1.0 |
| `vote.wav` | Vote | 50 RPG sound effects, `bookPlace1.ogg` | Kenney | [OpenGameArt](https://opengameart.org/content/50-rpg-sound-effects) | CC0 1.0 |
| `blood1.wav` | Blood | 100 CC0 SFX, `plop_01.ogg` | rubberduck | [OpenGameArt](https://opengameart.org/content/100-cc0-sfx) | CC0 1.0 |
| `blood2.wav` | Blood | 100 CC0 SFX, `plop_02.ogg` | rubberduck | [OpenGameArt](https://opengameart.org/content/100-cc0-sfx) | CC0 1.0 |
| `wound.wav` | Wound | 100 CC0 SFX, `hit_02.ogg` | rubberduck | [OpenGameArt](https://opengameart.org/content/100-cc0-sfx) | CC0 1.0 |
| `pool.wav` | Pool loss | 100 CC0 SFX, `hit_03.ogg` | rubberduck | [OpenGameArt](https://opengameart.org/content/100-cc0-sfx) | CC0 1.0 |
| `torpor.wav` | Torpor | 100 CC0 SFX, `slam_02.ogg` | rubberduck | [OpenGameArt](https://opengameart.org/content/100-cc0-sfx) | CC0 1.0 |
| `turn.wav` | Turn change | 100 CC0 SFX, `bell_01.ogg` | rubberduck | [OpenGameArt](https://opengameart.org/content/100-cc0-sfx) | CC0 1.0 |
| `victory.wav` | Victory | 100 CC0 SFX, `gong_01.ogg` | rubberduck | [OpenGameArt](https://opengameart.org/content/100-cc0-sfx) | CC0 1.0 |

## Fallback

If a file cannot load, the game plays the same cue with the Web Audio API, so it is never silent: a plucked string (Karplus-Strong) in D Phrygian, a filtered low drone, and wind made from filtered noise. The distant bell, the low pulse of the tension layer and the closing chords are always synthesised. No melody is copied from another game.
