# Carmesim design system

One system, one source of tokens, two territories. The **interface** — opening,
login, menu, Decks, Profile, Settings, New Match, Online, editor, Tutorial,
Card Library, Codex, Lineages and modals, on mobile **and desktop** — speaks
Diablo IV refined by Dark Souls austerity: warm near-black, translucent stone
panels, matte aged bronze with lozenges and fine tracery, pale hairlines,
deep red only at selection, call to action and focus, spaced bone serif,
meta labels ruled with filets, a heavy vignette over the cathedral. The
**board** is not touched: velvet, card material, game HUD, gameplay motion
and the reading rules below stay exactly as they were, on desktop too. The
only bridge is chromatic — both territories read the same colour tokens, so
crossing from interface to board never breaks.

Tokens live in one place (`style.css`, with the interface dressing in the
interface stylesheet loaded after it). No screen invents its own colours.

## Colour: one meaning each

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0a0908` | Warm black: page, theme colour, icon ground |
| `--s1` `--s2` `--s3` | `#0B0708` `#150B0D` `#221013` | Stone panels (translucent over the cathedral), raised controls |
| `--ink` `--ink2` `--ink3` | `#E9E1D3` `#C8BCAB` `#A3957F` | Bone text `#e6dcc4`, secondary, captions and meta |
| `--wine` `--wine2` | `#8F101C` `#B01A29` | Deep red `#8c1620`, brightening to `#c1272d` only at focus: main action, blood, bleed, danger, the live phase, selection |
| `--bronze` | `#8a735c` | **Interface** frames: matte aged bronze, lozenges, tracery |
| `--brass` `--aged` | `#B69A62` `#D9BF86` | **Board** gold only: card frames, hover, focus and selection on the table |
| hairline | `rgba(190,178,152,.34)` | Pale rules; lists are hairlines, not boxes |
| `--velvet` | `#36050B` | Table, board only |
| `--steel` `--steel2` | `#5B7083` `#8DA2B5` | Reactions, the one cold colour, board only |

Bronze is the interface metal; gold belongs to the board and the cards.
Crimson is spent only at the focal point — never as decoration.

## Key art, logo and icon

`data/plate.js` holds the cathedral plate without its lettering, the sky-only
plate for the opening parallax, and the lettering as a transparent image.
The cathedral plate stays. `js/key.js` draws it with parallax, fog and embers
behind the opening and the menus, far and soft behind lists, under a warm
black veil, vignette and grain.

The logo is Felipe's own lettering (`assets/key/logo.png`, source
`assets/key/logo-source.jpg`), treated in bone on transparency
(`logo-pale.png` and `logo-red.png` are the spare treatments). It is always
that drawing: **never retype it in a font**, never redraw or re-space it.
The canvas keeps the 1062/323 aspect every screen already uses, so it drops
in without layout change. A transparent or vector original from Felipe
replaces the file byte for byte when it arrives; until then the treated
raster is the logo.

The app icon is the approved high-relief crimson C in its bronze frame
(`assets/icon/`, Android `mipmap-*`, `src-tauri/icons/`). It ships whole:
web favicon and manifest icons, Android legacy mipmaps full-bleed plus an
adaptive icon with the framed art fitted inside the safe zone so no launcher
mask crops the frame, and the Tauri/desktop set (`.ico` also feeds the light
Windows launcher). Never crop, recolour or stretch it; regenerate sizes
from the 1024 master instead.

## Interface components

- **Button plate**: dark or deep-red plate, bronze frame, side lozenges.
  The current plate is a placeholder for Felipe's own active/inactive button
  SVG, swapped in as `border-image` exactly like the board plates (`--pl*`)
  when it arrives — same mechanism, no layout change.
- **Stone panel**: translucent ground, double bronze frame, lozenge corners,
  inner hairline. Replaces brown boxes and heavy gothic frames.
- **Menu**: large serif items; selection is filets plus red lozenges; groups
  carry a meta label (Play / Collection / World).
- **Tabs** with a red lozenge on the active one; **chips** for archetype and
  discipline; **list rows** on hairlines alone, selection a red veil.
- **Medallion** in a bronze ring (Profile, Lineages); **inventory grid**
  mini-cards in bronze, the selected one in red (Library, editor).
- **Modal** over a darkened ground; red sliders, lozenge toggles, steppers.
- Desktop unfolds the same components and tokens at desktop scale; the
  desktop layout itself is not reinterpreted — same screens, same hierarchy,
  the new material. Anything that would move a desktop layout is shown as a
  preview and approved before it is coded.

A component that does not exist yet is born inside the system — tokens,
lozenge, hairline — and is shown before it enters. No asset, art, logo or
text comes from Blizzard or FromSoftware: the language is inspired, the
content is Carmesim's.

## Type

Cinzel for names, titles, buttons and menus, with wide letterspacing.
Alegreya Sans for everything you read or count, with tabular figures. Meta
labels are 10.5 px with .34em tracking and filets, and never smaller than
readable on a phone. Sizes: `--fs-xs` 13, `--fs-s` 14, `--fs-m` 16,
`--fs-l` 18, `--fs-xl` 20, `--fs-2xl` 26 px. Larger titles scale with the
window. The player's Text setting multiplies game text.

## Motion

Restrained. The approved opening parallax stays; the interface adds no new
animation beyond quiet fades and the selection settling. On the board, a
vampire entering play rises in a ring of light, a card leaving play burns
from below, your turn has one banner, and the hand opens around the card you
point at. Reduced motion removes all of it, interface and board alike.

## The board (untouched)

### Plates

Board buttons and panels are struck plates with concave corners, one SVG
each used as `border-image` (`--pl`, `--plh` hover, `--plp` main, `--pls`
reaction, `--pli` the one way on, `--plf` panel).

### Prey and predator

A gilded channel runs along the top from each player to the next, with blood
moving toward the prey. It never crosses the table.

### Elevation and texture

`--e1` contact, `--e2` panels on the table, `--e3` windows. Each is a 1 px
top bevel, a contact shadow and a soft fall. `--grain` is a fine paper noise
for panels. The table itself is worn velvet with a pressed rose window and a
mahogany rim, drawn by `js/stage.js`; Settings, Graphics, Simple replaces it
with CSS.

### Card material

Four layers over the art, all CSS (end of `stage.css`): linen weave (cards in
hand and your own minions), bevel with uneven wear on the edge, spot varnish
over the art only, struck gold and enamel for the numbers. The varnish
follows the pointer through `--lx` and `--ly`. A dragged card trails on a
damped spring and leans with its speed (`Drag.follow`). Simple graphics and
reduced motion remove the varnish.

### Space and layout

Spacing 4, 8, 16, 24. From 1101 px up, two equal side columns (`--side`)
keep the centre at exactly 50%. The stage keeps a fixed minimum height, so
cards entering or leaving the chain do not move it.

### One home per fact

| Fact | Where it is read |
| --- | --- |
| Pool | The gem of each player |
| Turn, phase, round, total blood, VP | Right column |
| Who acts, target, bleed, stealth and intercept, result | Stage |
| Can I play this? | The card in hand: raised with a gold edge (now) or a steel edge (reaction) |
| Cost before confirming | The option or the main button |
| Full text, rulings, glossary | Card window, on request |

### Components

`.btn` (`.pri`, `.bad`), `.opt` (board decision; `.rct` answers, `.stk`
strikes, `.axis` the one way on), `.sheet` (window), `.seg` (choice), `.more`
(details on request), `.bdg` (badge), `.delta` (before and after).

### Symbols

- Card types: the official symbols from KRCG, embedded in `js/info.js` (`TYP`). Vampire and Imbued have no type symbol and keep a drawn one.
- Sects: when a minion uses a Discipline, its sect's symbol lights up over the card, with the Discipline under it. These are the official Fifth Edition symbols (`assets/sect`). Camarilla, Sabbat and Anarch have their own; everyone else takes the Vampire ankh.

### Wine glass

Every bar that lies over the table (log, status, stage, questions, Ash Heap,
History, torpor) uses `--gl` or `--gl2` (translucent wine) with `--gb` (18 px
blur). Windows that cover the table stay solid. Simple graphics and the
system's reduced transparency setting make them opaque.
