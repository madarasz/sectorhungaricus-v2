# Sector Hungaricus branding

This folder is the source for the logo, the colours, the font and the rules for their use.
The base is the concept sheet: [concept-sheet.webp](concept-sheet.webp).

## Logo

The logo is a skull with a Hungarian shepherd's hat and a feather. The skull holds a fokos (shepherd's axe) in its teeth. One eye is a targeting lens.

The logo has two parts:

1. **Drawing**: the charcoal lines and areas.
2. **Die-cut**: the jagged shape behind the drawing. It looks like the edge of a sticker.

### Files

| File | Content | Use on |
| --- | --- | --- |
| [logo/logo-cream.svg](logo/logo-cream.svg) | Charcoal drawing on a cream die-cut | Gold, red, charcoal, black, photos |
| [logo/logo-gold.svg](logo/logo-gold.svg) | Charcoal drawing on a gold die-cut | Charcoal, black |
| [logo/logo-red.svg](logo/logo-red.svg) | Charcoal drawing on a red die-cut | Black, large sizes only |
| [logo/mark-charcoal.svg](logo/mark-charcoal.svg) | Charcoal drawing, no die-cut, transparent | Cream, white |
| [logo/app-icon.svg](logo/app-icon.svg), [logo/app-icon.png](logo/app-icon.png) | Cream logo on a charcoal square (PNG: 1024 px) | Favicon, app icon, social profile |

The SVG files have named paths (`die-cut`, `brim`, `crown`, `feather`, `skull`, `eye`, `axe` and others). You can animate or colour one part without a new drawing.

### Rules

- On a cream or white background, use `mark-charcoal.svg`. Do not use the gold logo there.
- Keep free space around the logo. The minimum is 1/8 of the logo width on each side.
- The minimum width is 40 px. For smaller sizes, use the app icon.
- Do not rotate, stretch, outline or shade the logo.
- Do not change the colours of the drawing. The drawing is always charcoal.
- Do not put the drawing without a die-cut on a photo or on a dark colour.

### Wordmark

The wordmark is the text "Sector Hungaricus" in Russo One. Put it to the right of the logo, centred vertically. There is no SVG file for the wordmark, because the site sets it as text.

## Colours

| Name | Hex | Use |
| --- | --- | --- |
| Gold | `#E5A922` | Home hero, selected items, club days, chart bars |
| Charcoal | `#211F1F` | Text, bands, filter panel, footer, beginner events |
| Red | `#C4161C` | Highlights, tournaments, the main button |
| Cream | `#F4F1E9` | Page background, text on dark colours |
| White | `#FFFFFF` | Cards with product photos on a cream page |

### Text contrast

WCAG AA needs 4.5 for normal text and 3.0 for large text.

| Text on background | Ratio | Result |
| --- | --- | --- |
| Charcoal on white | 16.4 | Use |
| Charcoal on cream | 14.5 | Use |
| Gold on black | 10.0 | Use |
| Charcoal on gold | 7.8 | Use |
| Gold on charcoal | 7.8 | Use |
| White on red | 6.0 | Use |
| Cream on red | 5.3 | Use |
| Red on cream | 5.3 | Use |
| Red on gold | 2.9 | Do not use for text |
| Red on charcoal | 2.7 | Do not use for text |
| Gold on cream | 1.9 | Do not use for text |

Colour must not be the only sign of a meaning. For example, each event in the calendar also shows its type as text.

## Typography

| Font | Use |
| --- | --- |
| [Russo One](https://fonts.google.com/specimen/Russo+One) | Headings, dates, numbers, buttons |
| [Golos Text](https://fonts.google.com/specimen/Golos+Text) 400, 500, 600 | Body text, menus, labels |

- Russo One is the font of the concept sheet. It has one weight. Do not use bold or italic with it.
- Golos Text is an addition. The concept sheet has no body font, and Russo One is hard to read in long text.
- Both fonts have the Hungarian letters ő and ű.
- The font files are in `src/fonts/`, with their licenses. `src/components/HtmlDocument.tsx` loads them. The build does not download fonts.
- `russo-one.woff2` is the full font, because its license does not let a changed font keep the name "Russo". `golos-text.woff2` has only the Latin letters and the weights 400 to 600.
- Write headings in sentence case, not in capital letters.

## Shapes

- **Jagged edge** (cut-out photos, sticker buttons): only on the home page. The cut-out miniatures are in `public/uploads/cutout-<team>.webp`: cream paper edge, transparent background.
- **Square corners**: cards, panels, buttons, colour bands on all other pages.
- **Full round ends**: filter chips and chart bars.
- No shadows and no gradients.

## Status

- The logo files are a new drawing of the logo on the concept sheet. In a comparison with the sheet, 99.7% of the pixels match.
- If the designer has the original vector file, replace these files with it. Keep the file names.
- The concept sheet also shows the text "est. 022.M03". The redesign does not use it.
