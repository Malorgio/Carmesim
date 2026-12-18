# Carmesim design system

One game, one material: obsidian ground, aged bronze lit from the top left,
crimson and ember only where there is heat (the main action, blood, danger,
the live phase). The references are Diablo IV and Dark Souls for mood; no
art, logo or text comes from them.

## Where things live

| File | Holds |
| --- | --- |
| `tokens.css` | Every colour, size, distance, curve and frame. Loaded first |
| `ui.css` | The current look of the interface and of the frames on the table. Loaded last, so it wins |
| `assets/ui/*.svg` | Frames and ornaments. Replace a file and the whole game follows |
| `style.css` … `lineage.css` | Structure and gameplay motion. Older names (`--ink`, `--aged`, `--pl`) are mapped to the tokens by `ui.css` |

No screen invents its own colour or distance. `mobile.css` and
`interface.css` are gone; `ui.css` replaces both.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--c-void` `--c-panel` `--c-raised` `--c-sunken` | `#09090B` `#111015` `#1A171E` `#0B0A0D` | Ground, panels, raised controls, wells |
| `--c-gold` `--c-bronze` `--c-iron` | `#B89968` `#8C734B` `#4A3B26` | Metal: light, body, shadow |
| `--c-wine` `--c-crimson` | `#6E0D15` `#A61723` | Main action, blood, selection |
| `--c-ember` `--c-flame` | `#FF4D1A` `#FF9E2C` | Heat on hover and focus only |
| `--c-steel` `--c-steel-hi` | `#5B7083` `#A9BCCD` | Reactions on the table, the one cold colour |
| `--c-title` `--c-body-hi` `--c-body` `--c-meta` | `#EDE6D6` `#CDC4B4` `#A89F91` `#8B8275` | Text, in that order of weight |
| `--c-off` | `#686158` | Disabled and decoration. Never for copy: the contrast is too low |

Disciplines are one bone tone. Shape carries the level: square is basic,
diamond is superior.

## Space

Steps of 4 and 8: 4, 8, 12, 16, 24, 32, 48, 64. `--gut` is the only distance
between two framed panels, and from the top bar to the first panel: 24 px,
12 px on phones. The bar and the pages share one column,
`min(1680px, 100% - 64px)`, so the logo, the frames and the gear line up.

On the table, cards side by side keep 12 px between them (8 px in the
opponents' back row).

## Type

Cinzel, uppercase, tracked .1em to .12em, for names, titles and buttons.
Alegreya Sans with tabular figures for everything read or counted. Sizes:
title 24, section 18, body 16, small 14, meta 13. The player's Text setting
multiplies game text.

## Logo and icon

The logo is Felipe's lettering, `assets/key/logo.svg`. Never retype, redraw
or re-space it; `--logo-ar` is its aspect.

The app icon is the approved high-relief crimson C in its bronze frame
(`assets/icon/`, Android `mipmap-*`, `src-tauri/icons/`). It ships whole:
web favicon and manifest icons, Android legacy mipmaps full-bleed plus an
adaptive icon with the framed art fitted inside the safe zone so no launcher
mask crops the frame, and the Tauri/desktop set (`.ico` also feeds the light
Windows launcher). Never crop, recolour or stretch it; regenerate sizes
from the 1024 master instead.

## Components

- **Primary button** (`.btn.pri`, `.cta`): crimson banner held by forged iron
  ends with a fleur-de-lis. One per screen.
- **Secondary** (`.btn`, `.opt`): chamfered iron plate. `.opt.main` main,
  `.stk` strike, `.rct` answer, `.axis` the one way on, `.pass` quiet.
- **Panel** (`--fr-panel`, `--fr-modal`, `--fr-table`): thin bronze band and an
  iron strap with one nail in each corner. Table panels are smoked glass: the
  table shows through, the words stay clear.
- **Window** (`.sheet`): footer buttons centred. Scrolled text is clipped
  inside the iron.
- **Ruby** (`--dia`): marks where you are, in the bar, the menu and the table.
- **Orb**: clear dark glass, blood inside, window light on top, forged ring.
  Pool, capacity and the live phase are the same object. Every player's orb
  and name have the same size, yours included.
- **Blood cost** (`cost-blood.svg`): a drop of vitae half full. Pool cost stays
  a gold coin.
- **The Edge** (`edge.svg`): a medal with the trisnake, on the holder's orb.
- **Card preview** (`#peek`): the printed card with a hairline of dark iron.
  No gold: the card brings its own border.
- **Key hints**: an option's number is a plain numeral inside its button. The
  keys of the table tools show only for the button you point at.

## Quiet surfaces

Iron frames belong to what you act on: windows, the table, the panel that
starts a match. Lists, filters, the library, the editor and the profile rest
on the ground. Space comes first, then tone (`--q-fill`), then one hairline
(`--q-line`). Never a frame inside a frame.

- **Search** is one floating pill, with a placeholder that shows what to type.
- **Filters** are pills (`.chip`, `chips()`); a choice among a few settings is
  one segmented pill (`.seg`, `seg()`).
- **Rare or destructive actions** wait behind three dots (`dots()`).
- **Radius**: `--r-pill` for search, pills and tracks, `--r-panel` (16) for
  quiet surfaces. Buttons and windows keep their chamfer.
- **Waiting** is drawn as the shape of what is coming (`.skel`, `.lci::before`),
  never as a spinner. Art fades in.
- **Empty** says what will live here and offers the way there (`.none`).
- **Copy**: plain words, no title that repeats the content. Running text is
  16 px at 1.6, up to `--measure` (66 characters).
- No inline style for spacing or size. Inline values only carry data
  (a bar's width, a custom property).

## Hover

200 ms, `--e-forge`. Hover changes light and colour. It never changes size,
padding, font or letterspacing, and never moves a neighbour. Two traps:

- A rule for `:hover` outweighs the base rule of a component with its own
  layout. Write shared states as `.x, .x:where(:hover)`.
- Only cards may rise on hover, and only with `transform`.

Pressed is `scale(.97) translateY(1px)`. Only `transform` and `opacity`
animate. Reduced motion and the game's calm setting stop all of it.

## The table

### One home per fact

| Fact | Where it is read |
| --- | --- |
| Pool | The gem of each player |
| Turn, phase, round, total blood, VP | Right column |
| Who acts, target, bleed, stealth and intercept, result | Stage |
| Can I play this? | The card in hand: raised with a gold edge (now) or a steel edge (reaction) |
| Cost before confirming | The option or the main button |
| Full text, rulings, glossary | Card window, on request |

- The gold rim runs at the edge of the screen. Nothing sits on it.
- **Player window**: orb with − and +, hand and piles drawn as cards, what is
  in play with its blood, then the ash heap darkened.
- **Piles**: count and name on a soft shade, no plates. The ash heap shows the
  last cards burned, stacked and dark, so they never read as active.
- **Small cards** show art, capacity and blood. The name is in the preview.
- **A card you can pick** has one thin line of light, never a thick border.
- **Influence**: equal columns. With little room the choices take the place of
  the hand, which cannot be used then, instead of covering the table.
- Up to 1100 px the log bar steps aside while you decide. History keeps it.

### Prey and predator

A gilded channel runs along the top from each player to the next, with blood
moving toward the prey. It never crosses the table.

### Card material

Four layers over the art, all CSS (end of `stage.css`): linen weave (cards in
hand and your own minions), bevel with uneven wear on the edge, spot varnish
over the art only, struck gold and enamel for the numbers. The varnish
follows the pointer through `--lx` and `--ly`. A dragged card trails on a
damped spring and leans with its speed (`Drag.follow`). Simple graphics and
reduced motion remove the varnish.

### Symbols

- Card types: the official symbols from KRCG, embedded in `js/info.js` (`TYP`). Vampire and Imbued have no type symbol and keep a drawn one.
- Sects: when a minion uses a Discipline, its sect's symbol lights up over the card, with the Discipline under it. These are the official Fifth Edition symbols (`assets/sect`). Camarilla, Sabbat and Anarch have their own; everyone else takes the Vampire ankh.

## Screens

| Width | Layout |
| --- | --- |
| up to 820 px | Phone: bottom bar, windows rise from below, one player at a time |
| 821 to 1100 px | Phases and tools in one line on top, log as a bar |
| 1101 px and up | Two equal side columns, centre at exactly 50% |
| 821 px and up, 500 px high or less | Phone held sideways: no log, no key hints |

Touch targets are 48 px with 8 px between them. Safe areas come from
`--safe-t`, `--safe-r`, `--safe-b` and `--safe-l`. No screen scrolls sideways
except the row of players on a phone.
