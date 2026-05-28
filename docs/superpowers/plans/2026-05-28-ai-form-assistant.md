# AI Form Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Manifest V3 browser extension that offers an `AI Fill` action for the currently focused form field and fills it using current-page context.

**Architecture:** The extension is plain JavaScript with small focused modules. Shared logic for field detection, DOM context collection, value insertion, and AI response parsing lives in testable files under `src/shared`; Chrome-specific scripts wire those modules into the content script, background service worker, and options page.

**Tech Stack:** Chrome Extension Manifest V3, plain JavaScript modules, Node.js built-in test runner, CSS, static HTML.

---

## File Structure

- `package.json`: npm scripts for automated tests.
- `manifest.json`: Manifest V3 extension metadata, permissions, scripts, and options page.
- `src/shared/fields.js`: supported-field detection and safe value insertion.
- `src/shared/context.js`: focused-field context collection from labels, attributes, nearby containers, and tables.
- `src/shared/ai-response.js`: strict parsing and validation of AI JSON responses.
- `src/content/content.js`: page integration, focus tracking, floating button UI, context request, and result insertion.
- `src/content/content.css`: floating button and inline status styles.
- `src/background/background.js`: Chrome message handler and AI API request.
- `src/options/options.html`: configuration UI.
- `src/options/options.js`: storage-backed options behavior.
- `src/options/options.css`: options page styling.
- `tests/shared/*.test.js`: Node tests for shared behavior.
- `tests/fixtures/form-page.html`: local manual test page.

## Task 1: Project Test Harness

**Files:**
- Create: `package.json`
- Create: `tests/shared/fields.test.js`
- Create: `src/shared/fields.js`

- [ ] **Step 1: Write the failing field support test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { isSupportedField } from "../../src/shared/fields.js";

test("supports regular text entry fields", () => {
  const field = { tagName: "INPUT", type: "text", isContentEditable: false };
  assert.equal(isSupportedField(field), true);
});

test("rejects password fields", () => {
  const field = { tagName: "INPUT", type: "password", isContentEditable: false };
  assert.equal(isSupportedField(field), false);
});
```

- [ ] **Step 2: Add the test script**

```json
{
  "type": "module",
  "scripts": {
    "test": "node --test tests/**/*.test.js"
  }
}
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test`

Expected: FAIL because `src/shared/fields.js` does not export `isSupportedField`.

- [ ] **Step 4: Implement minimal field support**

```js
const SUPPORTED_INPUT_TYPES = new Set([
  "",
  "text",
  "search",
  "email",
  "number",
  "url",
  "tel"
]);

export function isSupportedField(element) {
  if (!element) return false;
  const tagName = String(element.tagName || "").toUpperCase();

  if (tagName === "TEXTAREA") return true;
  if (element.isContentEditable) return true;
  if (tagName !== "INPUT") return false;

  return SUPPORTED_INPUT_TYPES.has(String(element.type || "").toLowerCase());
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test`

Expected: PASS.

## Task 2: Context Collection

**Files:**
- Create: `src/shared/context.js`
- Create: `tests/shared/context.test.js`

- [ ] **Step 1: Write failing tests for labels and table headers**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { collectFieldContext } from "../../src/shared/context.js";

test("collects label and placeholder context", () => {
  const field = {
    tagName: "INPUT",
    id: "email",
    name: "customer_email",
    type: "text",
    placeholder: "name@example.com",
    value: "",
    required: false,
    getAttribute: () => null,
    closest: () => null
  };
  const doc = {
    title: "Customer Form",
    location: { origin: "https://example.test" },
    querySelectorAll: () => [{ textContent: "Contact email" }]
  };
  const context = collectFieldContext(field, doc);
  assert.equal(context.page.title, "Customer Form");
  assert.equal(context.field.name, "customer_email");
  assert.deepEqual(context.labels, ["Contact email"]);
});

test("collects table column and row context", () => {
  const headerRow = { cells: [{ textContent: "Item" }, { textContent: "Quantity" }] };
  const dataRow = { cells: [{ textContent: "Apples" }, { textContent: "" }] };
  const table = { rows: [headerRow, dataRow] };
  const cell = { cellIndex: 1, parentElement: dataRow };
  const field = {
    tagName: "INPUT",
    id: "",
    name: "",
    type: "text",
    placeholder: "",
    value: "",
    required: false,
    getAttribute: () => null,
    closest: (selector) => {
      if (selector === "td, th") return cell;
      if (selector === "table") return table;
      return null;
    }
  };
  const doc = {
    title: "",
    location: { origin: "https://example.test" },
    querySelectorAll: () => []
  };
  const context = collectFieldContext(field, doc);
  assert.equal(context.table.columnHeader, "Quantity");
  assert.equal(context.table.rowHeader, "Apples");
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`

Expected: FAIL because `collectFieldContext` is missing.

- [ ] **Step 3: Implement context collection**

Implement `collectFieldContext(field, doc = document)` with:

- `page.title`
- `page.origin`
- field `id`, `name`, `type`, `placeholder`, `ariaLabel`, `value`, `required`
- labels from `label[for]` and wrapping `label`
- nearest table column and row headers
- nearby parent text capped at 600 characters

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`

Expected: PASS.

## Task 3: AI Response Parsing

**Files:**
- Create: `src/shared/ai-response.js`
- Create: `tests/shared/ai-response.test.js`

- [ ] **Step 1: Write failing parser tests**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { parseAiValue } from "../../src/shared/ai-response.js";

test("parses strict JSON value", () => {
  assert.equal(parseAiValue('{"value":"Alice"}'), "Alice");
});

test("rejects empty and malformed responses", () => {
  assert.equal(parseAiValue('{"value":""}'), "");
  assert.equal(parseAiValue("not json"), "");
  assert.equal(parseAiValue('{"value":42}'), "");
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`

Expected: FAIL because `parseAiValue` is missing.

- [ ] **Step 3: Implement parser**

```js
export function parseAiValue(raw) {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed.value === "string" ? parsed.value : "";
  } catch {
    return "";
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`

Expected: PASS.

## Task 4: Extension Shell and Content UI

**Files:**
- Create: `manifest.json`
- Create: `src/content/content.js`
- Create: `src/content/content.css`

- [ ] **Step 1: Create Manifest V3 shell**

Add extension name, version, `storage` permission, `<all_urls>` host permissions for development, the content script, background service worker, and options page.

- [ ] **Step 2: Implement content script UI**

Use `isSupportedField`, `collectFieldContext`, and `setFieldValue`. On focus, show a floating `AI Fill` button beside the field. On click, send `{ type: "AI_FILL_FIELD", context }` to the background script and insert `response.value` if returned.

- [ ] **Step 3: Manually inspect unsupported fields**

Open the fixture page after Task 7 and confirm no button appears for password inputs.

## Task 5: Background AI API

**Files:**
- Create: `src/background/background.js`

- [ ] **Step 1: Implement message handler**

Handle `AI_FILL_FIELD` messages. Read `endpoint`, `model`, and `apiKey` from `chrome.storage.local`. Return `{ ok: false, error: "AI API is not configured." }` if any required setting is missing.

- [ ] **Step 2: Implement API call**

POST an OpenAI-compatible chat completion request to the configured endpoint. Ask the model to return strict JSON only: `{"value":"..."}`. Parse the response with `parseAiValue`.

- [ ] **Step 3: Handle failures**

Catch network and parsing failures and return `{ ok: false, error: "AI request failed." }`.

## Task 6: Options Page

**Files:**
- Create: `src/options/options.html`
- Create: `src/options/options.js`
- Create: `src/options/options.css`

- [ ] **Step 1: Build configuration form**

Fields: endpoint, model, API key. Buttons: save and clear.

- [ ] **Step 2: Persist settings**

Load and save values through `chrome.storage.local`. Show compact status text after save or clear.

## Task 7: Manual Test Fixture and Docs

**Files:**
- Create: `tests/fixtures/form-page.html`
- Modify: `README.md`

- [ ] **Step 1: Create manual form page**

Include a labeled input, placeholder-only input, table input, nested form field, password field, and prefilled input.

- [ ] **Step 2: Document local testing**

Update README with `npm test`, `chrome://extensions` loading, options configuration, and fixture-page testing.

## Task 8: Final Verification

**Files:**
- Modify as needed based on verification findings.

- [ ] **Step 1: Run automated tests**

Run: `npm test`

Expected: PASS.

- [ ] **Step 2: Validate extension files**

Run: `node --check src/content/content.js`, `node --check src/background/background.js`, and `node --check src/options/options.js`.

Expected: all pass.

- [ ] **Step 3: Commit implementation**

```bash
git add .
git commit -m "feat: add AI form assistant extension"
```
