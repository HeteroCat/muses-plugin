# AI Form Assistant Browser Extension Design

## Goal

Build a Chrome-compatible browser extension that helps fill a single focused input field by using information already visible on the current page. When the user clicks into a form field, the extension offers an "AI Fill" action. After confirmation, it reads relevant page and form context, asks an AI model what value belongs in that field, and writes the returned value into the active field.

## Scope

The first version fills one field at a time. It does not manage a personal profile database, parse pasted source text, or batch-fill a whole form. The AI should rely on current-page context only.

Supported fields:

- Text inputs, search inputs, email inputs, number inputs, URL inputs, telephone inputs, textareas, and contenteditable text fields.
- Empty fields and already-filled fields, with the same explicit user action required before writing.

Out of scope for the first version:

- Password fields and payment fields.
- File inputs, date pickers, complex custom widgets, and rich editors beyond simple contenteditable fields.
- Automatic fill immediately on focus.
- Whole-page or table-wide batch filling.

## User Experience

When the user focuses a supported input field, a small floating button appears near the field. The button label is "AI Fill". Clicking it starts context collection and AI generation. While the request is running, the button shows a loading state. On success, the generated value is inserted into the focused field and native `input` and `change` events are dispatched. If no useful value can be inferred, the extension displays a short "Not enough context" message and leaves the field unchanged.

The first version uses explicit confirmation for each fill to reduce accidental writes in sensitive forms. A future setting can add an automatic mode after the interaction is proven reliable.

## Architecture

The extension uses Manifest V3 and has three main parts:

- Content script: runs on web pages, listens for focus/click events, detects supported fields, positions the floating button, collects DOM context, sends fill requests, and writes results back to the field.
- Background service worker: receives context from the content script, calls the configured AI API, validates the response shape, and returns either a value or an error.
- Options page: stores AI API configuration, including endpoint, model, and API key, using `chrome.storage.local`.

API keys must not be injected into page JavaScript. They are read only by extension code and used from the background service worker.

## Context Collection

For the focused field, the content script collects a compact context object:

- Page title and current URL origin.
- Field attributes: `name`, `id`, `type`, `placeholder`, `aria-label`, current value, and whether it is required.
- Associated labels from `<label for>`, wrapping `<label>`, and nearby accessible text.
- Table context when the field is inside a table: column header, row header, nearby row cells, and nearby column cells.
- Nearby container text from parent elements, capped to avoid sending the full page.

The first version should keep payloads small and deterministic. It should prefer close semantic context over broad page scraping.

## AI Contract

The background service worker sends the collected context to the AI model with instructions to return strict JSON:

```json
{"value":"text to insert"}
```

If the model cannot infer a value from the provided page information, it must return:

```json
{"value":""}
```

The extension only uses the `value` field. Any malformed response, non-string value, or empty value is treated as a non-fill result.

## Error Handling

The content script leaves the field unchanged when:

- The API is not configured.
- The active element changed before the response returns.
- The AI returns an empty value.
- The request fails or times out.
- The focused field is unsupported or sensitive.

Errors are surfaced through the floating button or a small inline status near it. The extension should avoid `alert()` and should not block normal page interaction.

## Permissions

Initial permissions:

- `storage` for API configuration.
- `activeTab` and content script host access for current-page interaction.

Host permissions should be kept broad enough for manual testing during development but can be narrowed before publishing if the target sites are known.

## Testing

Manual test cases:

- A simple labeled form field.
- A placeholder-only field.
- A table cell input with column and row context.
- A field inside a nested form container.
- Unsupported sensitive fields such as password inputs.
- Missing API configuration.
- AI returning an empty value.

Implementation should include a local test HTML page with representative forms so the extension can be loaded unpacked and tested without depending on external sites.

## Future Enhancements

- Optional automatic fill on focus.
- User profile or company profile data as an additional context source.
- Pasted text extraction as an additional context source.
- Batch fill for a selected form or table row.
- Per-site enablement and field exclusion rules.
