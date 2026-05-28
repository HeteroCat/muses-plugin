# Muses Plugin

Muses Plugin is a Chrome-compatible browser extension for AI-assisted form filling.

The first version focuses on a controlled single-field workflow:

1. The user clicks or focuses an input field on a web page.
2. The extension shows an `AI Fill` action near the field.
3. The extension reads nearby page and table context.
4. An AI model infers the value that belongs in the focused field.
5. The extension writes the value into that field after the user confirms the action.

## Current Status

This repository is being initialized. The first design spec is available at:

`docs/superpowers/specs/2026-05-28-ai-form-assistant-design.md`

## Development Goal

Build a Manifest V3 browser extension with:

- A content script for field detection, page-context collection, and value insertion.
- A background service worker for AI API calls.
- An options page for endpoint, model, and API key configuration.
- A local test page for manual extension testing.

## Local Usage

After implementation starts, load the extension in Chrome:

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click "Load unpacked".
4. Select this repository directory.

