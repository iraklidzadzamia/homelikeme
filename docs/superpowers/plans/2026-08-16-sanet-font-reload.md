# Sanet Font Reload Stability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent Georgian display headings from flashing in a fallback font during page reload.

**Architecture:** Keep the existing local Sanet font and Georgian-only selector scope. Start the font request from both document heads—the Next.js layout used by Vercel and the static index used by Vinext/local development—and make the font face block fallback painting until the small local file is available.

**Tech Stack:** Next.js 16 root layout, static CSS, Node test runner, Vinext, Vercel/Next build.

## Global Constraints

- Do not change the English typography.
- Do not change which Georgian elements use Sanet.
- Keep `/fonts/sanet-georgian.otf` and its `U+10D0-10F0` Unicode range.
- Push the verified result to `origin/main` for immediate Vercel deployment.

---

### Task 1: Guard the initial font-loading contract

**Files:**
- Modify: `tests/font.test.mjs`
- Modify: `app/layout.tsx`
- Modify: `public/index.html`
- Modify: `public/site.css`

**Interfaces:**
- Consumes: `/fonts/sanet-georgian.otf` and the existing `Sanet Georgian` face.
- Produces: a document-head font preload and a no-fallback-paint font-display policy.

- [ ] **Step 1: Write the failing regression test**

Read `app/layout.tsx` and `public/index.html` in `tests/font.test.mjs` and assert
that both contain a font preload with `href="/fonts/sanet-georgian.otf"`,
`as="font"`, `type="font/otf"`, and anonymous CORS mode. Replace the existing
`font-display: swap` assertion with `font-display: block`.

- [ ] **Step 2: Run the focused test and verify RED**

Run: `node --test tests/font.test.mjs`

Expected: FAIL because the two document entry points have no Sanet preload and
the stylesheet still uses `font-display: swap`.

- [ ] **Step 3: Implement the minimal loading fix**

Add this resource hint inside the existing `<head>` in `app/layout.tsx`:

```tsx
<link
  rel="preload"
  href="/fonts/sanet-georgian.otf"
  as="font"
  type="font/otf"
  crossOrigin="anonymous"
/>
```

Add the equivalent lowercase-HTML resource hint before the stylesheet in
`public/index.html`:

```html
<link rel="preload" href="/fonts/sanet-georgian.otf" as="font" type="font/otf" crossorigin="anonymous" />
```

Change only the Sanet `@font-face` declaration in `public/site.css` from:

```css
font-display:swap
```

to:

```css
font-display:block
```

- [ ] **Step 4: Run focused and complete verification**

Run:

```bash
node --test tests/font.test.mjs tests/hydration.test.mjs
npm test
npm run build
npm run build:vercel
```

Expected: all tests and both production builds pass.

- [ ] **Step 5: Publish and verify**

Run:

```bash
git add app/layout.tsx public/index.html public/site.css tests/font.test.mjs docs/plans/2026-08-16-sanet-font-reload-design.md docs/superpowers/plans/2026-08-16-sanet-font-reload.md
git commit -m "fix: prevent Georgian font flash on reload"
git push origin main
```

Expected: `origin/main` advances to the verified commit and
`https://homelikeme.vercel.app/` serves the font preload and block policy.
