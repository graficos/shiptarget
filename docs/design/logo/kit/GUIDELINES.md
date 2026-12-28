# ShipTarget — Ready Stamp logo guidelines

> Working title: ShipTarget. The mark does not depend on the name and can ship unchanged if the product is renamed.

## 1. The logo

- **Idea:** A slightly tilted verdict tile (-6°) with a bold check cut out in negative space: stamped ready.
- **Imagotype:** The Ready Stamp. Solid geometric tile with true boolean cut-out check (`fill-rule="evenodd"`). Zero stroke lines; 100% scale fidelity down to 16 px.
- **Logotype:** Lexend 700, converted to outlines. Never retype it.
- **Brand mascot:** Separated from the logo mark. The mascot character is in development for illustrations, empty states and badge accessories, drawing from Utopian Scholastic motifs (maps, museum accession tags, catalog entries, archival plates).
- **Files:** `masters/` for SVG masters · `variants/` for monochrome exports · `web/` for favicons and app icons · `slides/` for presentation board.

### Which file to use

| Use                                            | File                                                                                                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Light backgrounds, full mark                   | `masters/shiptarget-horizontal-orange.svg`, `masters/shiptarget-stacked-orange.svg`, `masters/shiptarget-symbol-orange.svg`   |
| Dark chrome (header, footer, README, terminal) | `masters/shiptarget-horizontal-on-dark.svg`, `masters/shiptarget-stacked-on-dark.svg`, `masters/shiptarget-symbol-orange.svg` |
| Plain mono black (print, stamps, laser)        | `masters/shiptarget-horizontal.svg`, `masters/shiptarget-stacked.svg`, `masters/shiptarget-symbol.svg`                        |
| Plain mono white (dark print, inverted mono)   | `masters/shiptarget-horizontal-white.svg`, `masters/shiptarget-stacked-white.svg`, `masters/shiptarget-symbol-white.svg`      |
| Browser tab (favicon)                          | `web/favicon.svg`, `web/favicon.ico`                                                                                          |
| App and PWA icons                              | `web/icon-192.png`, `web/icon-512.png`, `web/apple-touch-icon.png`, `web/maskable-512.png`                                    |

## 2. Clear space

The unit is **1 × tile corner radius** (40 units on the 256 grid, or ~15% of the mark width). Keep at least 1 unit clear around the symbol on all sides. For lockups, clear space is 1 × cap height of the wordmark.

## 3. Minimum size

| Version            | Screen                        | Print      |
| ------------------ | ----------------------------- | ---------- |
| Horizontal lockup  | 96 px wide (about 22 px tall) | 24 mm wide |
| Stacked lockup     | 80 px wide                    | 20 mm wide |
| Ready Stamp symbol | 16 px (header mark, favicon)  | 5 mm       |
| Wordmark only      | 72 px wide                    | 18 mm wide |

Because the Ready Stamp uses solid boolean geometry with no stroke hairlines, it holds full legibility at 16 px.

## 4. Colour

| Role                         | Name          | HEX       | RGB           |
| ---------------------------- | ------------- | --------- | ------------- |
| Brand action, stamp tile     | Often Orange  | `#FF714E` | 255, 113, 78  |
| Dark header/footer, mono ink | Corbeau       | `#13131C` | 19, 19, 28    |
| Chrome background            | Blue Graphite | `#3A383F` | 58, 56, 63    |
| Light page ground            | Perfect White | `#F0EEEE` | 240, 238, 238 |
| Card sheets                  | White         | `#FFFFFF` | 255, 255, 255 |

The checkmark inside the stamp is a **negative-space cut-out**. On light backgrounds it shows the page/card ground; on dark backgrounds it shows the dark surface through the cut-out.

## 5. Typography

- **Display and logotype:** Lexend 700 (SIL Open Font License 1.1). Set in normal style, not italic.
- **Body and controls:** IBM Plex Sans 400 to 700.
- **Queries, data and labels:** IBM Plex Mono 400 to 700.
- Web fallback stack for display: `"Lexend", ui-sans-serif, system-ui, sans-serif`.
- Always use the outlined vector files for the logo. Live type in UI headers uses Lexend 700.

## 6. Utopian Scholastic aesthetic & notifications

- The product identity connects to **Utopian Scholasticism**: antique maps, museum accession tags, archival ledger marks, encyclopedia reference plates, and calm, honest arithmetic.
- **Notifications & watch feeds:** A primary product pillar. Feeds and alerts deliver calm, scheduled answers ("ready" and "unblocked" milestones) without noise or panic.

## 7. Don'ts

- Don't un-tilt or straighten the stamp tile (the -6° tilt gives it its signature stamp character).
- Don't separate the checkmark from the tile or stroke its edges.
- Don't add drop shadows, outer glows or gradients to the stamp.
- Don't recolour the stamp outside Often Orange, Corbeau or White.
- Don't stretch or distort the lockups.
- Don't recreate the wordmark by typing it; use the outlined masters.
