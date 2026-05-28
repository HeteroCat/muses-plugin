import test from "node:test";
import assert from "node:assert/strict";
import { isSupportedField, setFieldValue } from "../../src/shared/fields.js";

test("supports regular text entry fields", () => {
  const field = { tagName: "INPUT", type: "text", isContentEditable: false };
  assert.equal(isSupportedField(field), true);
});

test("supports textarea and contenteditable fields", () => {
  assert.equal(isSupportedField({ tagName: "TEXTAREA", isContentEditable: false }), true);
  assert.equal(isSupportedField({ tagName: "DIV", isContentEditable: true }), true);
});

test("rejects sensitive and unsupported input fields", () => {
  assert.equal(isSupportedField({ tagName: "INPUT", type: "password", isContentEditable: false }), false);
  assert.equal(isSupportedField({ tagName: "INPUT", type: "file", isContentEditable: false }), false);
  assert.equal(isSupportedField({ tagName: "SELECT", isContentEditable: false }), false);
});

test("sets regular input values and dispatches input and change events", () => {
  const events = [];
  const field = {
    tagName: "INPUT",
    value: "",
    dispatchEvent: (event) => events.push(event.type)
  };

  setFieldValue(field, "Alice");

  assert.equal(field.value, "Alice");
  assert.deepEqual(events, ["input", "change"]);
});

test("sets contenteditable text content and dispatches input and change events", () => {
  const events = [];
  const field = {
    tagName: "DIV",
    isContentEditable: true,
    textContent: "",
    dispatchEvent: (event) => events.push(event.type)
  };

  setFieldValue(field, "Editable value");

  assert.equal(field.textContent, "Editable value");
  assert.deepEqual(events, ["input", "change"]);
});
