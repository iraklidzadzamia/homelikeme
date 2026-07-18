# Home Like Me — Sanet typography implementation

1. Add a failing test for the generated Unicode font and Georgian-only CSS
   application.
2. Add a deterministic font conversion script that remaps Sanet's legacy Latin
   keyboard positions to modern Mkhedruli Unicode.
3. Generate `public/fonts/sanet-georgian.otf` and validate all 33 mappings with
   the project-owned OpenType test.
4. Add the local font face and a Georgian display-font token to the stylesheet.
5. Apply the token to Georgian headings while preserving the English and body
   typography.
6. Tune line height, tracking, and mobile sizes, then run the complete build.
7. Publish the validated version to the existing Home Like Me site.
