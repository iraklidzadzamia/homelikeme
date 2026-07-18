# Home Like Me — custom SVG icon implementation

1. Add a source test that fails while Unicode arrow glyphs remain and verifies
   the required accessible SVG variants.
2. Add a shared `icon(name)` renderer with `external`, `forward`, `down`, and
   `check` paths.
3. Replace every interface arrow in headers, footers, cards, contact links,
   buttons, and the 404 page.
4. Replace glyph-specific CSS selectors with shared icon sizing, placement, and
   directional hover motion.
5. Run the icon test, full test suite, and production build.
6. Publish the validated source to the existing Home Like Me site.
