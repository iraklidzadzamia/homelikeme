# Home Like Me — Sanet typography design

## Goal

Use the supplied Sanet typeface as a distinctive Georgian display voice without
reducing readability, changing the English typography, or making the site feel
like a generic font swap.

## Font preparation

Sanet is a legacy 1999 font whose Georgian glyphs are mapped to Latin keyboard
positions instead of modern Georgian Unicode code points. A build script will
create a project-owned web copy with the 33 Mkhedruli letters remapped to
`U+10D0–U+10F0`. The web font will expose only Georgian letters and a space so
Latin text cannot accidentally render as Georgian.

The original supplied file remains outside the project and unchanged. The
generated OpenType font is stored in `public/fonts/` and served locally.

## Typographic hierarchy

Sanet is used only when the document language is Georgian and only for display
roles:

- primary page and project titles;
- section headings;
- service and project card titles;
- large trust, pricing, FAQ, and contact statements.

Body copy, navigation, buttons, metadata, prices, and compact labels remain in
Manrope or DM Mono. The English version keeps the existing Georgia/Manrope
pairing.

## Designer configuration

Sanet has one regular weight, so it is always rendered at `400`. Georgian
headings use slightly more open tracking than the current Latin serif,
approximately `-0.015em`, and a line height around `1.06–1.16` depending on
scale. Internal page titles use a responsive mobile size so long Georgian words
wrap at natural spaces; `overflow-wrap` remains a final safety net on unusually
narrow screens.

Fallback order is `Sanet Georgian`, then Manrope, then Arial. The font face uses
`font-display: swap` and a Georgian `unicode-range`.

## Verification

Automated checks verify that the generated font contains the Georgian Unicode
range, excludes Latin letters, and is connected only to Georgian display
selectors. Production build and mobile browser checks verify that headings
render, wrap cleanly, and do not produce console errors.
