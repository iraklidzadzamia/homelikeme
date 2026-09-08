# Google Ads Conversion Tracking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Отправлять в Google Ads четыре согласованные конверсии: два вторичных посещения и два основных этапа калькулятора.

**Architecture:** Базовый Google tag `AW-18436519359` подключается один раз в корневом Next.js layout и создаёт очередь `gtag` до загрузки внешнего скрипта. Маркетинговая главная отправляет свою конверсию из `public/site.js`, а клиентский калькулятор использует общий типизированный модуль и одноразовые маркеры, чтобы не отправлять этап повторно при возврате назад.

**Tech Stack:** Next.js, React, TypeScript, Vitest, Node.js test runner, Google tag (gtag.js).

## Global Constraints

- Использовать Google tag ID `AW-18436519359`.
- Не передавать стоимость конверсии: в Google Ads у всех четырёх действий выбрано «не использовать значение».
- `Главная — посещение` и `Калькулятор — посещение` остаются Secondary; `Калькулятор — первый шаг` и `Калькулятор — результат` — Primary.
- Не включать Enhanced Conversions.

---

### Task 1: Базовый Google tag и посещение главной

**Files:**
- Create: `tests/google-ads.test.mjs`
- Modify: `app/layout.tsx:1-25`
- Modify: `public/site.js:1-150`

**Interfaces:**
- Produces: глобальная функция `window.gtag`, готовая до запуска `public/site.js`.
- Produces: одно событие `conversion` с `send_to: "AW-18436519359/vQd7COjxvPEcEL_rm9dE"` только для `/`, `/en/` и `/ru/`.

- [ ] **Step 1: Write the failing test**

```js
assert.match(layout, /AW-18436519359/);
assert.match(site, /vQd7COjxvPEcEL_rm9dE/);
assert.match(site, /relativePath === "\/"/);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/google-ads.test.mjs`
Expected: FAIL because the Google Ads tag and the home conversion label are absent.

- [ ] **Step 3: Write minimal implementation**

```tsx
<Script id="google-ads-queue" strategy="beforeInteractive">
  {`window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};window.gtag('js',new Date());window.gtag('config','AW-18436519359');`}
</Script>
<Script async src="https://www.googletagmanager.com/gtag/js?id=AW-18436519359" strategy="afterInteractive" />
```

```js
if (relativePath === "/") window.gtag?.("event", "conversion", { send_to: "AW-18436519359/vQd7COjxvPEcEL_rm9dE" });
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/google-ads.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/layout.tsx public/site.js tests/google-ads.test.mjs
git commit -m "feat: add Google Ads site-visit conversion"
```

### Task 2: События калькулятора

**Files:**
- Create: `lib/ads/google-ads.ts`
- Create: `tests/calculator/google-ads.test.tsx`
- Modify: `components/calculator/CalculatorApp.tsx:1-175`

**Interfaces:**
- Produces: `trackGoogleAdsConversion(label: GoogleAdsConversionLabel): void`.
- Produces: Google Ads conversion calls for landing `LDcoCOvxvPEcEL_rm9dE`, first successful transition `FaNHCO7xvPEcEL_rm9dE`, and final screen `EFy8CL_8xfEcEL_rm9dE`.

- [ ] **Step 1: Write the failing test**

```tsx
expect(window.gtag).toHaveBeenCalledWith("event", "conversion", {
  send_to: "AW-18436519359/FaNHCO7xvPEcEL_rm9dE",
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/calculator/google-ads.test.tsx`
Expected: FAIL because no calculator conversion is sent.

- [ ] **Step 3: Write minimal implementation**

```ts
export function trackGoogleAdsConversion(label: GoogleAdsConversionLabel) {
  window.gtag?.("event", "conversion", { send_to: `AW-18436519359/${label}` });
}
```

```tsx
if (currentStep === 0 && step === 1 && !firstStepTracked.current) {
  trackGoogleAdsConversion(GOOGLE_ADS_CONVERSION_LABELS.calculatorFirstStep);
  firstStepTracked.current = true;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/calculator/google-ads.test.tsx`
Expected: PASS; landing, first-step and result labels are each sent once.

- [ ] **Step 5: Commit**

```bash
git add components/calculator/CalculatorApp.tsx lib/ads/google-ads.ts tests/calculator/google-ads.test.tsx
git commit -m "feat: track Google Ads calculator progress"
```

### Task 3: Полная проверка

**Files:**
- Modify: `package.json:14` only if the new Node test is not already included by the existing command.

**Interfaces:**
- Consumes: all tracking files from Tasks 1–2.
- Produces: clean production build and passing suite.

- [ ] **Step 1: Run the complete checks**

Run: `npm test && npx tsc --noEmit && npm run build:vercel`
Expected: all tests pass, TypeScript exits 0, and the build reports `Compiled successfully`.

- [ ] **Step 2: Inspect changed files**

Run: `git diff --check && git status --short`
Expected: no whitespace errors; only tracking-related files are changed.

- [ ] **Step 3: Commit the verified change**

```bash
git add app/layout.tsx public/site.js components/calculator/CalculatorApp.tsx lib/ads/google-ads.ts tests/google-ads.test.mjs tests/calculator/google-ads.test.tsx package.json
git commit -m "feat: add Google Ads conversion tracking"
```
