# Home Like Me — custom SVG icon design

## Goal

Replace the typographic arrow characters used as interface icons with a cohesive
custom SVG set that feels precise, architectural, and appropriate for the
site's restrained visual language.

## Approved direction

Use four thin-line icons built on the same 24 × 24 grid:

- `external` for WhatsApp, Instagram, TikTok, phone, and outbound calls to action;
- `forward` for internal navigation and project/service cards;
- `down` for the hero scroll link.
- `check` for the non-clickable list of items included in each service.

All icons use a 1.5 px stroke, square line caps, and simple geometric paths.
They inherit the surrounding text color, remain decorative with
`aria-hidden="true"`, and never replace the accessible text label.

## Interaction and layout

The icons sit in a shared `.ui-icon` wrapper so size and alignment remain
consistent. Card icons are larger than inline button icons. Hover motion follows
the icon's direction: external and forward icons move slightly diagonally or
horizontally, while the down icon moves vertically. Motion is disabled when the
visitor prefers reduced motion.

## Architecture

A single JavaScript helper renders the SVG markup by icon name. Existing
components call that helper instead of embedding repeated SVG or Unicode glyphs.
This keeps future project cards, service cards, and contact links consistent.

## Verification

Automated tests confirm that the old arrow characters are absent, all four SVG
variants are present, icons are hidden from assistive technology, and SVGs use
the shared view box. The complete site build must also pass before publication.
