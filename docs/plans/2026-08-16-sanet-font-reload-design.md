# Home Like Me — Sanet reload stability design

**Date:** 2026-08-16

**Status:** Approved

## Problem

On a Georgian marketing page reload, display headings briefly render with the
fallback typeface and then switch to Sanet Georgian. The supplied recording
shows the fallback for roughly 200 milliseconds. This changes letter shapes,
line metrics, and wrapping during the visible reload.

The cause is the combination of a local font that is discovered only through
`site.css`, no font preload in the document head, and `font-display: swap`,
which explicitly allows the fallback to be painted while Sanet downloads.

## Solution

- Preload `/fonts/sanet-georgian.otf` from both document entry points: the
  Next.js root layout used by Vercel and the static index used by Vinext/local
  development. Both use anonymous CORS mode for the local OpenType font.
- Change the Sanet face from `font-display: swap` to `font-display: block` so
  Georgian display text is never painted with the wrong typeface during the
  short loading window.
- Keep the existing Georgian Unicode range, typography scope, fallback stack,
  font file, and English typography unchanged.

The font is local and approximately 19 KB, so the preload should finish before
the client-side marketing renderer inserts its headings. `block` is retained as
the correctness guarantee if rendering wins the race against the preload.

## Alternatives considered

- Preload with `swap`: reduces the race but still permits a fallback frame.
- Hide headings with JavaScript until `document.fonts.ready`: adds script and
  couples typography to client execution.
- Move the font to `next/font/local`: useful in a future server-rendering
  refactor, but disproportionate for the current static CSS renderer.

## Verification

- A source-level regression test verifies the preload attributes in both
  rendering paths and `font-display: block`.
- Existing font-scope tests continue to verify that Sanet applies only to
  Georgian display typography.
- Run the full test suite and both Vinext and Vercel/Next production builds.
- After pushing `main`, verify the production document and Georgian homepage in
  a browser.
