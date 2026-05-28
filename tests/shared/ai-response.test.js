import test from "node:test";
import assert from "node:assert/strict";
import { parseAiValue } from "../../src/shared/ai-response.js";

test("parses strict JSON value", () => {
  assert.equal(parseAiValue('{"value":"Alice"}'), "Alice");
});

test("trims string values", () => {
  assert.equal(parseAiValue('{"value":"  Alice  "}'), "Alice");
});

test("rejects empty and malformed responses", () => {
  assert.equal(parseAiValue('{"value":""}'), "");
  assert.equal(parseAiValue("not json"), "");
  assert.equal(parseAiValue('{"value":42}'), "");
  assert.equal(parseAiValue('{"text":"Alice"}'), "");
});
