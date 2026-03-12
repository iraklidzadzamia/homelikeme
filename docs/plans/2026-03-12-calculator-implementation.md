# Calculator Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the placeholder calculator with the confirmed construction, topography, geology, and renovation rules, and submit structured calculator leads through WhatsApp only.

**Architecture:** Extract pricing and calculation rules into a small pure logic module so they can be tested independently from the DOM. Keep the current modal UI, but expand the HTML with conditional subforms and a live summary block, then wire both pages to the shared calculator logic and WhatsApp message builder.

**Tech Stack:** Static HTML, CSS, vanilla JavaScript, ES modules, Node built-in test runner

---

### Task 1: Create a testable calculator core

**Files:**
- Create: `calculator-core.js`
- Create: `tests/calculator-core.test.mjs`
- Modify: `index.html`
- Modify: `index.ge.html`

**Step 1: Write the failing test**

Create `tests/calculator-core.test.mjs` with failing coverage for:

- construction pricing by frame type and materials mode
- architectural project add-on
- pool add-on
- renovation `ჩვენი პროექტით` pricing
- renovation `თქვენი პროექტით` summed labor pricing

Use Node's built-in test runner and assert against the confirmed `₾` values.

**Step 2: Run test to verify it fails**

Run: `node --test tests/calculator-core.test.mjs`
Expected: FAIL because `calculator-core.js` does not exist yet

**Step 3: Write minimal implementation**

Create `calculator-core.js` exporting:

- the confirmed rate tables
- helpers for construction totals
- helpers for renovation totals
- helper formatters for numeric vs `individual estimate` results

Update both HTML files so the existing script tag can load module-based code later:

- change `<script src="script.js"></script>` to `<script type="module" src="script.js"></script>`

**Step 4: Run test to verify it passes**

Run: `node --test tests/calculator-core.test.mjs`
Expected: PASS for the initial covered cases

**Step 5: Commit**

```bash
git add calculator-core.js tests/calculator-core.test.mjs index.html index.ge.html
git commit -m "feat: add testable calculator core"
```

### Task 2: Add topography and geology calculation coverage

**Files:**
- Modify: `calculator-core.js`
- Modify: `tests/calculator-core.test.mjs`

**Step 1: Write the failing test**

Extend `tests/calculator-core.test.mjs` with failing cases for:

- full topographic survey by area band and complexity
- point staking by point count
- topography overflow cases returning `individual estimate`
- geology formula by points, depth, soil rate, and report type

**Step 2: Run test to verify it fails**

Run: `node --test tests/calculator-core.test.mjs`
Expected: FAIL on the newly added cases

**Step 3: Write minimal implementation**

Extend `calculator-core.js` with:

- topography band lookup helpers
- point staking lookup helpers
- geology formula helpers
- summary line helpers so the DOM layer can reuse normalized output

**Step 4: Run test to verify it passes**

Run: `node --test tests/calculator-core.test.mjs`
Expected: PASS for all construction, topography, geology, and renovation cases

**Step 5: Commit**

```bash
git add calculator-core.js tests/calculator-core.test.mjs
git commit -m "feat: add topography and geology rules"
```

### Task 3: Rebuild calculator markup in both pages

**Files:**
- Modify: `index.html`
- Modify: `index.ge.html`

**Step 1: Write the failing test**

Write down a manual smoke checklist before editing:

- construction tab shows frame type, materials mode, and add-ons
- topography reveals a nested mode selector
- geology reveals drilling fields
- renovation shows a mode selector
- renovation labor mode shows all area-based and point-based fields
- lead form has name and phone only

**Step 2: Run test to verify it fails**

Run: open the current calculator in the browser
Expected: FAIL because the current modal does not contain the agreed fields and still contains email

**Step 3: Write minimal implementation**

Update both HTML files to:

- remove the old placeholder structure that cannot express the new rules
- add conditional containers for:
  - topography mode selection
  - full topography inputs
  - point staking inputs
  - geology inputs
  - renovation mode selection
  - renovation labor item inputs
- add a summary block placeholder
- remove the email input
- rename the submit action to a WhatsApp-specific CTA
- add the `შავი კარკასი` note about reinforcement and concrete

**Step 4: Run test to verify it passes**

Run: refresh the page and inspect the modal
Expected: all required field groups exist in both languages and email is gone

**Step 5: Commit**

```bash
git add index.html index.ge.html
git commit -m "feat: rebuild calculator markup"
```

### Task 4: Update styles for conditional sections and summary

**Files:**
- Modify: `style.css`

**Step 1: Write the failing test**

Write a manual checklist for:

- nested subforms are visually grouped
- summary block is readable
- long forms stay usable on mobile
- helper note for `შავი კარკასი` is visible but not noisy

**Step 2: Run test to verify it fails**

Run: open the page with the new markup and inspect the modal
Expected: FAIL because the new structures are either unstyled or inherit broken spacing

**Step 3: Write minimal implementation**

Add CSS for:

- conditional field groups
- nested option cards or panels
- inline helper/note text
- calculation breakdown block
- individual-estimate state
- mobile spacing for the longer form

**Step 4: Run test to verify it passes**

Run: manually resize the viewport and re-open the modal
Expected: the calculator remains readable on desktop and mobile

**Step 5: Commit**

```bash
git add style.css
git commit -m "feat: style expanded calculator"
```

### Task 5: Wire DOM behavior to the calculator core

**Files:**
- Modify: `script.js`
- Modify: `calculator-core.js`

**Step 1: Write the failing test**

Add failing unit cases in `tests/calculator-core.test.mjs` for:

- breakdown line generation
- WhatsApp payload formatting for numeric totals
- WhatsApp payload formatting for `individual estimate`

Also note a manual failure checklist:

- selected add-ons do not currently reveal the required nested inputs
- total and summary do not yet match the agreed rules
- WhatsApp message does not include structured details

**Step 2: Run test to verify it fails**

Run:

- `node --test tests/calculator-core.test.mjs`
- manual calculator smoke test in browser

Expected: unit failures for the new formatters and visible browser failures for the unconnected UI

**Step 3: Write minimal implementation**

Refactor `script.js` to:

- import helpers from `calculator-core.js`
- read the new DOM structure
- show/hide conditional groups
- compute the current calculator state
- render a live breakdown and total
- mark unsupported ranges as `individual estimate`
- require name and phone
- build the structured WhatsApp message
- open WhatsApp with the encoded message

**Step 4: Run test to verify it passes**

Run:

- `node --test tests/calculator-core.test.mjs`
- manual browser smoke test

Expected:

- all unit tests pass
- total updates correctly
- summary matches selections
- WhatsApp opens with structured message text

**Step 5: Commit**

```bash
git add script.js calculator-core.js tests/calculator-core.test.mjs
git commit -m "feat: connect calculator behavior to whatsapp lead flow"
```

### Task 6: Final localization and regression pass

**Files:**
- Modify: `index.html`
- Modify: `index.ge.html`
- Modify: `script.js`
- Modify: `style.css`

**Step 1: Write the failing test**

Create a final manual checklist:

- English and Georgian pages expose the same logic
- both pages show `₾`
- the main page WhatsApp CTA still works as a direct-contact link
- calculator submission remains separate from direct contact
- individual-estimate cases are understandable in both languages

**Step 2: Run test to verify it fails**

Run the checklist against both pages
Expected: catch any mismatched labels, stale dollar signs, or broken direct-contact links

**Step 3: Write minimal implementation**

Fix any remaining copy, formatting, localization, or regression issues discovered in the final pass.

**Step 4: Run test to verify it passes**

Run:

- `node --test tests/calculator-core.test.mjs`
- final manual smoke pass on `index.html`
- final manual smoke pass on `index.ge.html`

Expected: all checks pass

**Step 5: Commit**

```bash
git add index.html index.ge.html script.js style.css calculator-core.js tests/calculator-core.test.mjs
git commit -m "fix: finalize calculator localization and regression updates"
```
