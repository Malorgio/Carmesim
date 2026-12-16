# Carmesim design system

Contained luxury: few elements, matte materials, room to breathe. The cards are the brightest thing on the table. Tokens live in `:root` (`style.css`); layout lives in `stage.css`, loaded last.

## Colour: one meaning each

| Token | Value | Use |
| --- | --- | --- |
| `--s1` `--s2` `--s3` | `#0B0C0E` `#111317` `#171A20` | Table, panels, raised controls |
| `--ink` `--ink2` `--ink3` | `#E8E4DC` `#BDB8AE` `#9A968E` | Text, secondary, captions (all AA on `--s3`) |
| `--wine` `--wine2` | `#7A1F2B` `#9E2A38` | Main action, blood, bleed, danger. Nothing else |
| `--steel` `--steel2` | `#5B7083` `#8DA2B5` | Reactions, response windows, neutral information |
| `--silver` | `#D6D0C4` | Hover, and cards you can play now |
| `--aged` | `#B8A272` | Keyboard focus, the current selection, the Edge. Nothing else |
| `--hair` `--hair2` | ivory at 10% and 20% | 1 px dividers and control edges |

## Type

Cinzel for names and titles. Alegreya Sans for everything you read or count, with tabular figures. Sizes: `--fs-xs` 13, `--fs-s` 14, `--fs-m` 16, `--fs-l` 18, `--fs-xl` 20, `--fs-2xl` 26 px. Larger titles scale with the window. The player's Text setting multiplies game text.

## Elevation and texture

`--e1` contact, `--e2` panels on the table, `--e3` windows. Each is a 1 px top bevel, a contact shadow and a soft fall. `--grain` is a fine paper noise for panels. The table itself is lit slate, drawn by `js/stage.js`; Settings, Graphics, Simple replaces it with CSS.

## Card material

Four layers over the art, all CSS (end of `stage.css`): linen weave (cards in hand and your own minions), bevel with uneven wear on the edge, spot varnish over the art only, struck pewter and enamel for the numbers. The varnish follows the pointer through `--lx` and `--ly`. A dragged card trails on a damped spring and leans with its speed (`Drag.follow`). Simple graphics and reduced motion remove the varnish.

## Space and layout

Spacing 4, 8, 16, 24. From 1101 px up, two equal side columns (`--side`) keep the centre at exactly 50%. The stage keeps a fixed minimum height, so cards entering or leaving the chain do not move it.

## One home per fact

| Fact | Where it is read |
| --- | --- |
| Pool | The gem of each player |
| Turn, phase, round, total blood, VP | Right column |
| Who acts, target, bleed, stealth and intercept, result | Stage |
| Can I play this? | The card in hand: raised with a silver edge (now) or a steel edge (reaction) |
| Cost before confirming | The option or the main button |
| Full text, rulings, glossary | Card window, on request |

## Components

`.btn` (`.pri`, `.bad`), `.opt` (board decision; `.rct` answers, `.stk` strikes, `.axis` the one way on), `.sheet` (window), `.seg` (choice), `.more` (details on request), `.bdg` (badge), `.delta` (before and after).

## Symbols

- Card types: the official symbols from KRCG, embedded in `js/info.js` (`TYP`). Vampire and Imbued have no type symbol and keep a drawn one.
- Sects: when a minion uses a Discipline, its sect's symbol lights up over the card, with the Discipline under it. These are the official Fifth Edition symbols (`assets/sect`). Camarilla, Sabbat and Anarch have their own; everyone else takes the Vampire ankh.

## Smoked glass

Every bar that lies over the table (log, status, stage, questions, Ash Heap, History, torpor) uses `--gl` or `--gl2` (translucent steel, 17% to 42%) with `--gb` (18 px blur). Windows that cover the table stay solid. Simple graphics and the system's reduced transparency setting make them opaque.
