# Carmesim design system

A gothic keep lit in crimson. The cards are the brightest thing on the table; everything else is velvet, dark wood and aged gold. Base tokens live in `style.css`, layout in `stage.css`, and the crimson identity in `noir.css`, loaded last: change colours and dressing there.

## Colour: one meaning each

| Token | Value | Use |
| --- | --- | --- |
| `--bg` `--s1` `--s2` `--s3` | `#090607` `#0B0708` `#150B0D` `#221013` | Night, panels, raised controls |
| `--ink` `--ink2` `--ink3` | `#E9E1D3` `#C8BCAB` `#A3957F` | Text, secondary, captions |
| `--wine` `--wine2` | `#8F101C` `#B01A29` | Main action, blood, bleed, danger, and the live phase |
| `--velvet` | `#36050B` | Table |
| `--brass` `--aged` | `#B69A62` `#D9BF86` | Frames; hover, focus and selection |
| `--steel` `--steel2` | `#5B7083` `#8DA2B5` | Reactions, the one cold colour |

## Key art and logo

`data/plate.js` holds the cathedral without its lettering, and the lettering as a transparent image. The logo is always that drawing: never retype it in a font. `js/key.js` draws the cathedral with parallax, fog and embers behind the opening and the menus, far and soft behind lists.

## Plates

Buttons and panels are struck plates with concave corners, one SVG each used as `border-image` (`--pl`, `--plh` hover, `--plp` main, `--pls` reaction, `--pli` the one way on, `--plf` panel).

## Prey and predator

A gilded channel runs along the top from each player to the next, with blood moving toward the prey. It never crosses the table.

## Motion

A vampire entering play rises in a ring of light; a card leaving play burns from below; your turn has one banner. The hand opens around the card you point at. Reduced motion removes all of it.
## Type

Cinzel for names and titles. Alegreya Sans for everything you read or count, with tabular figures. Sizes: `--fs-xs` 13, `--fs-s` 14, `--fs-m` 16, `--fs-l` 18, `--fs-xl` 20, `--fs-2xl` 26 px. Larger titles scale with the window. The player's Text setting multiplies game text.

## Elevation and texture

`--e1` contact, `--e2` panels on the table, `--e3` windows. Each is a 1 px top bevel, a contact shadow and a soft fall. `--grain` is a fine paper noise for panels. The table itself is worn velvet with a pressed rose window and a mahogany rim, drawn by `js/stage.js`; Settings, Graphics, Simple replaces it with CSS.

## Card material

Four layers over the art, all CSS (end of `stage.css`): linen weave (cards in hand and your own minions), bevel with uneven wear on the edge, spot varnish over the art only, struck gold and enamel for the numbers. The varnish follows the pointer through `--lx` and `--ly`. A dragged card trails on a damped spring and leans with its speed (`Drag.follow`). Simple graphics and reduced motion remove the varnish.

## Space and layout

Spacing 4, 8, 16, 24. From 1101 px up, two equal side columns (`--side`) keep the centre at exactly 50%. The stage keeps a fixed minimum height, so cards entering or leaving the chain do not move it.

## One home per fact

| Fact | Where it is read |
| --- | --- |
| Pool | The gem of each player |
| Turn, phase, round, total blood, VP | Right column |
| Who acts, target, bleed, stealth and intercept, result | Stage |
| Can I play this? | The card in hand: raised with a gold edge (now) or a steel edge (reaction) |
| Cost before confirming | The option or the main button |
| Full text, rulings, glossary | Card window, on request |

## Components

`.btn` (`.pri`, `.bad`), `.opt` (board decision; `.rct` answers, `.stk` strikes, `.axis` the one way on), `.sheet` (window), `.seg` (choice), `.more` (details on request), `.bdg` (badge), `.delta` (before and after).

## Symbols

- Card types: the official symbols from KRCG, embedded in `js/info.js` (`TYP`). Vampire and Imbued have no type symbol and keep a drawn one.
- Sects: when a minion uses a Discipline, its sect's symbol lights up over the card, with the Discipline under it. These are the official Fifth Edition symbols (`assets/sect`). Camarilla, Sabbat and Anarch have their own; everyone else takes the Vampire ankh.

## Wine glass

Every bar that lies over the table (log, status, stage, questions, Ash Heap, History, torpor) uses `--gl` or `--gl2` (translucent wine) with `--gb` (18 px blur). Windows that cover the table stay solid. Simple graphics and the system's reduced transparency setting make them opaque.
