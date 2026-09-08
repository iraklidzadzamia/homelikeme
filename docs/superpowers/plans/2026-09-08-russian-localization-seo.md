# Russian Localization and SEO Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [ ]) syntax for tracking.

**Goal:** Deliver a native-feeling Russian version at /ru/ with correct SEO that uses https://homelikeme.vercel.app until a custom domain is purchased.

**Architecture:** Retain the static marketing-site renderer and Next.js calculator routes. Extend the shared locale model and calculator catalog from two languages to three, then add a Russian route family. Make the public URL origin explicit so static metadata, calculator metadata, estimate links, canonicals, alternates, and sitemap agree.

**Tech Stack:** Next.js 16, React 19, TypeScript, Vitest, Node test runner, static public/site.js renderer, Vercel.

## Global Constraints

- Primary public origin is exactly https://homelikeme.vercel.app until homelikeme.ge is live and connected to Vercel.
- Do not redirect visitors based on browser language, IP, or cookies.
- Russian copy must be original and informed by a documented competitor-language study; never copy competitor prose, claims, prices, case details, testimonials, or reviews.
- Preserve current calculation behaviour, price data, Georgian and English routes, and saved estimates.
- Google Ads conversion tracking and contact/social icons are outside this implementation.

---

## File Structure

- docs/research/2026-09-08-russian-localization-language-study.md — source links, terminology decisions, and original-copy guardrails.
- public/site.js — Russian marketing copy, project text, route detection, navigation paths, and Russian language switcher.
- public/index.html and scripts/build.mjs — public origin, three-language metadata, static routes, and alternate-aware sitemap.
- app/ru/calculator/page.tsx and app/ru/estimate/[id]/page.tsx — Russian calculator and saved-estimate routes.
- lib/calculator/types.ts, copy.ts and catalog.ts — Russian locale contract and copy.
- lib/calculator locale-dependent helpers, lib/server/estimate-api.ts and estimate-pdf.ts — Russian formatting, API and PDF support.
- tests/calculator and root tests — locale, route, API, copy, SEO and build verification.

### Task 1: Research Russian market language before producing copy

**Files:**
- Create: docs/research/2026-09-08-russian-localization-language-study.md

**Interfaces:**
- Consumes: docs/plans/2026-09-08-russian-localization-seo-design.md.
- Produces: approved terminology map for Tasks 2–4.

- [ ] **Step 1: Search current Russian-language market pages**

Search these themes and record at least five direct company pages: ремонт квартир Тбилиси, дизайн интерьера Тбилиси, калькулятор ремонта квартиры Тбилиси, строительство дома под ключ Тбилиси.

- [ ] **Step 2: Write the research document**

For every source, record its URL, page type, service labels, customer questions answered, information hierarchy, and CTA style. Include the following decision table:

| Intent | Approved Home Like Me wording | Avoid |
| --- | --- | --- |
| Turnkey renovation | ремонт под ключ | literal Georgian translation |
| Cost estimate | предварительная смета | точная цена |
| Design service | дизайн-проект интерьера | unexplained English loanwords |
| Construction | строительство частного дома | unverified promises |
| CTA | Рассчитать стоимость / Обсудить проект | copied CTA |

End the document with: Все русские формулировки в проекте написаны с нуля; исследование не является источником копирования текста.

- [ ] **Step 3: Review research against the guardrails**

Verify that every competitor statement is an observation, and no quoted marketing wording exceeds five consecutive words.

- [ ] **Step 4: Commit the research artifact**

~~~bash
git add docs/research/2026-09-08-russian-localization-language-study.md
git commit -m "docs: research Russian renovation site language"
~~~

### Task 2: Define a third-locale contract and cover it with tests

**Files:**
- Modify: lib/calculator/types.ts
- Modify: lib/server/estimate-api.ts
- Modify: tests/calculator/copy.test.ts
- Modify: tests/calculator/routes.test.tsx
- Modify: tests/calculator/estimate-api.test.ts

**Interfaces:**
- Consumes: Task 1 terminology map.
- Produces: CalculatorLocale = "ka" | "en" | "ru", a server API accepting ru, and Russian estimate URLs.

- [ ] **Step 1: Write failing copy tests**

Add assertions that shape(CALCULATOR_COPY.ru) equals shape(CALCULATOR_COPY.en), Russian steps have length 9, step index 4 is Отопление, and its title is Предварительная смета на ремонт.

- [ ] **Step 2: Write failing route and API tests**

Import RussianCalculatorPage from app/ru/calculator/page. Assert its H1 is Предварительная смета на ремонт and document.documentElement.lang is ru. Clone the valid API fixture with locale: "ru", expect 201, and expect the generated URL to end with /ru/estimate/est_0123456789abcdefghijklmnop.

- [ ] **Step 3: Run the tests and verify RED**

~~~bash
npx vitest run tests/calculator/copy.test.ts tests/calculator/routes.test.tsx tests/calculator/estimate-api.test.ts
~~~

Expected: failures because ru, its route, and server acceptance do not yet exist.

- [ ] **Step 4: Implement the smallest locale contract**

Change the locale union to include ru. Update API validation to accept ru and construct the language prefix with:

~~~ts
const prefix = payload.locale === "ka" ? "" : "/" + payload.locale;
~~~

- [ ] **Step 5: Run the same tests and verify GREEN**

Expected: every selected test passes.

- [ ] **Step 6: Commit the contract**

~~~bash
git add lib/calculator/types.ts lib/server/estimate-api.ts tests/calculator/copy.test.ts tests/calculator/routes.test.tsx tests/calculator/estimate-api.test.ts
git commit -m "feat: support Russian estimate locale"
~~~

### Task 3: Add native Russian calculator, estimate, catalog, and PDF copy

**Files:**
- Modify: lib/calculator/copy.ts, catalog.ts, money.ts, outputs.ts, rooms.ts, snapshot.ts
- Modify: lib/server/estimate-pdf.ts
- Modify: components/calculator/CalculatorHeader.tsx and PublicEstimate.tsx
- Create: app/ru/calculator/page.tsx and app/ru/estimate/[id]/page.tsx
- Modify: tests/calculator/copy.test.ts, money.test.ts, rooms.test.ts, estimate-pdf.test.ts

**Interfaces:**
- Consumes: locale contract from Task 2 and terminology map from Task 1.
- Produces: fully functional Russian calculator, saved estimate and PDF.

- [ ] **Step 1: Write failing Russian text tests**

Add these assertions:

~~~ts
expect(CALCULATOR_COPY.ru.actions.start).toBe("Рассчитать стоимость");
expect(CALCULATOR_COPY.ru.actions.next).toBe("Далее");
expect(CALCULATOR_COPY.ru.result.preliminary).toContain("предварительная");
expect(formatGel(150_000, "ru")).toContain("₾");
expect(formatRoomDisplayName(rooms, "living-1", "ru")).toBe("Гостиная");
~~~

Add one PDF view-model assertion for a Russian heading such as Работы и материалы.

- [ ] **Step 2: Run the focused tests and verify RED**

~~~bash
npx vitest run tests/calculator/copy.test.ts tests/calculator/money.test.ts tests/calculator/rooms.test.ts tests/calculator/estimate-pdf.test.ts
~~~

Expected: failures because Russian dictionaries and catalog text are absent.

- [ ] **Step 3: Write original Russian copy**

Add a ru dictionary structurally identical to existing dictionaries. Translate every title, step, control, validation message, result panel, WhatsApp message, PDF label and saved-draft message with the Task 1 terminology. No Georgian or English fallback string may remain on the Russian path.

- [ ] **Step 4: Extend catalog strings**

Change LocalizedText and text/active/deprecated helpers to carry ka, en, ru. Add Russian label, variant and customer-note text for every item while retaining item ID, price, currency, dependencies, status and inclusions.

- [ ] **Step 5: Generalize locale grammar**

Replace binary locale conditionals with explicit Russian branches where punctuation, numeric separator, unit, room phrase or PDF wording differs. Keep existing Georgian and English output unchanged.

- [ ] **Step 6: Add Russian routes and cross-language links**

Create calculator metadata:

~~~ts
export const metadata: Metadata = {
  title: "Калькулятор ремонта — Home Like Me",
  description: "Рассчитайте предварительную стоимость ремонта, работ и материалов в Тбилиси или Батуми.",
};
~~~

Render CalculatorApp with locale "ru". Add analogous Russian estimate route. Generalize calculator header and public-estimate switcher so each exposes all three equivalent routes.

- [ ] **Step 7: Run focused tests and verify GREEN**

Run the Step 2 command. Expected: all selected tests pass.

- [ ] **Step 8: Commit calculator localization**

~~~bash
git add app/ru components/calculator lib/calculator lib/server/estimate-pdf.ts tests/calculator
git commit -m "feat: add native Russian calculator"
~~~

### Task 4: Add research-led Russian marketing pages and navigation

**Files:**
- Modify: public/site.js
- Create: tests/russian-site-copy.test.mjs
- Modify: tests/copy.test.mjs

**Interfaces:**
- Consumes: Task 1 terminology study.
- Produces: Russian marketing renderer and equivalent language paths.

- [ ] **Step 1: Write a failing static-site test**

Create tests/russian-site-copy.test.mjs that reads public/site.js and asserts that it contains a ru dictionary, detects /ru and /ru/ as Russian, includes Ремонт, дизайн и строительство в Грузии, and includes Рассчитать стоимость ремонта.

- [ ] **Step 2: Run test and verify RED**

~~~bash
node --test tests/russian-site-copy.test.mjs
~~~

Expected: failure because Russian static content and route detection do not exist.

- [ ] **Step 3: Implement Russian marketing copy**

Add a ru object for all shared navigation, home, service, projects, contact, CTA, footer and error strings. Add Russian text for both project records. Each rendered Russian page must be fully Russian and written from scratch.

- [ ] **Step 4: Implement paths and language selection**

Extend locale detection and base handling for /ru and /ru/.... Replace the binary path logic with a three-language route builder that preserves logical paths, for example /ru/projects/slug ↔ /projects/slug ↔ /en/projects/slug. Add РУ, ქარ, and EN links to desktop navigation and preserve accessible mobile navigation.

- [ ] **Step 5: Run tests and verify GREEN**

~~~bash
node --test tests/russian-site-copy.test.mjs tests/copy.test.mjs
~~~

Expected: all tests pass.

- [ ] **Step 6: Commit marketing localization**

~~~bash
git add public/site.js tests/russian-site-copy.test.mjs tests/copy.test.mjs
git commit -m "feat: add Russian marketing pages"
~~~

### Task 5: Correct canonical origin, localized metadata, and sitemap

**Files:**
- Modify: public/index.html
- Modify: app/layout.tsx, app/calculator/page.tsx, app/en/calculator/page.tsx, app/ru/calculator/page.tsx
- Modify: scripts/build.mjs
- Create: tests/seo-locales.test.mjs
- Modify: tests/build.test.mjs

**Interfaces:**
- Consumes: three localized page families from Tasks 3 and 4.
- Produces: one Vercel-origin canonical and reciprocal language alternatives.

- [ ] **Step 1: Write failing SEO tests**

Create tests/seo-locales.test.mjs that asserts the sources use https://homelikeme.vercel.app, contain hreflang values ka, en, ru, never contain https://homelikeme.ge, and generate Russian sitemap entries.

- [ ] **Step 2: Run test and verify RED**

~~~bash
node --test tests/seo-locales.test.mjs
~~~

Expected: failure because current markup contains the unavailable .ge origin and no ru alternates.

- [ ] **Step 3: Centralize origin and static routes**

Set static build siteUrl to the exact Vercel origin. Add every Russian static route to the build list. Replace canonical, Open Graph image and Schema.org URLs that reference the unavailable domain.

- [ ] **Step 4: Add reciprocal language annotations**

For every equivalent static route, render a self-canonical and identical ka/en/ru alternate set. Generate XML sitemap with the XHTML namespace and the same full set of alternates in every URL node. Do not add x-default because no language-selector page exists.

- [ ] **Step 5: Add calculator route metadata**

Give all three calculator page modules a canonical and alternates.languages map for /calculator, /en/calculator, and /ru/calculator. Ensure default metadata uses the Vercel origin.

- [ ] **Step 6: Run SEO and build verification**

~~~bash
node --test tests/seo-locales.test.mjs tests/build.test.mjs
npm run build:vercel
~~~

Expected: all tests pass, production build succeeds, and generated sitemap contains Russian routes.

- [ ] **Step 7: Commit SEO implementation**

~~~bash
git add public/index.html app/layout.tsx app/calculator/page.tsx app/en/calculator/page.tsx app/ru/calculator/page.tsx scripts/build.mjs tests/seo-locales.test.mjs tests/build.test.mjs
git commit -m "fix: add Russian SEO alternates and live canonical origin"
~~~

### Task 6: Verify the release candidate

**Files:**
- Modify production files only if a verification command identifies a real defect.

**Interfaces:**
- Consumes: Tasks 1–5.
- Produces: a verified release candidate.

- [ ] **Step 1: Run all automated tests**

~~~bash
npm test
~~~

Expected: exit code 0.

- [ ] **Step 2: Run production build**

~~~bash
npm run build:vercel
~~~

Expected: exit code 0 with no compile, type or generation error.

- [ ] **Step 3: Inspect generated static SEO output**

~~~bash
npm run build
rg -n 'homelikeme\.ge|hreflang="ru"|/ru/' dist/client/index.html dist/client/sitemap.xml
~~~

Expected: no occurrence of homelikeme.ge; Russian entries are present.

- [ ] **Step 4: Review final change set**

~~~bash
git diff main~5..HEAD --check
git status --short
~~~

Expected: no whitespace errors and no uncommitted production changes.

- [ ] **Step 5: Commit only a real verification fix**

If verification required a source correction, add only the verified files and commit with:

~~~bash
git commit -m "fix: verify Russian localization release"
~~~

## Self-Review

- Spec coverage: Tasks 1 and 3 make the Russian text research-led and native; Tasks 2–4 localize every requested surface; Task 5 fixes the canonical domain and SEO; Task 6 verifies release readiness. Ads and contact icons remain explicitly deferred.
- Placeholder scan: every task has exact files, commands, expected outcomes, and output interfaces.
- Type consistency: CalculatorLocale is the single locale union; ru is accepted by the API, used by routes, and rendered from the same copy/catalog model.

