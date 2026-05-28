import test from "node:test";
import assert from "node:assert/strict";
import { collectFieldContext } from "../../src/shared/context.js";

test("collects field attributes and explicit label context", () => {
  const field = {
    tagName: "INPUT",
    id: "email",
    name: "customer_email",
    type: "email",
    placeholder: "name@example.com",
    value: "",
    required: true,
    parentElement: null,
    getAttribute: (name) => name === "aria-label" ? "Email address" : null,
    closest: () => null
  };
  const doc = {
    title: "Customer Form",
    location: { origin: "https://example.test" },
    querySelectorAll: (selector) => selector === 'label[for="email"]'
      ? [{ textContent: "Contact email" }]
      : []
  };

  const context = collectFieldContext(field, doc);

  assert.deepEqual(context.page, {
    title: "Customer Form",
    origin: "https://example.test"
  });
  assert.equal(context.field.id, "email");
  assert.equal(context.field.name, "customer_email");
  assert.equal(context.field.type, "email");
  assert.equal(context.field.placeholder, "name@example.com");
  assert.equal(context.field.ariaLabel, "Email address");
  assert.equal(context.field.required, true);
  assert.deepEqual(context.labels, ["Contact email"]);
});

test("collects wrapping label text", () => {
  const wrappingLabel = { textContent: "Applicant name" };
  const field = {
    tagName: "INPUT",
    id: "",
    name: "",
    type: "text",
    placeholder: "",
    value: "",
    required: false,
    parentElement: null,
    getAttribute: () => null,
    closest: (selector) => selector === "label" ? wrappingLabel : null
  };
  const doc = {
    title: "",
    location: { origin: "https://example.test" },
    querySelectorAll: () => []
  };

  const context = collectFieldContext(field, doc);

  assert.deepEqual(context.labels, ["Applicant name"]);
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
    parentElement: null,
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

test("caps nearby parent text", () => {
  const parent = {
    textContent: `Section ${"x".repeat(800)}`,
    parentElement: null
  };
  const field = {
    tagName: "TEXTAREA",
    id: "",
    name: "",
    type: "",
    placeholder: "",
    value: "",
    required: false,
    parentElement: parent,
    getAttribute: () => null,
    closest: () => null
  };
  const doc = {
    title: "",
    location: { origin: "https://example.test" },
    querySelectorAll: () => []
  };

  const context = collectFieldContext(field, doc);

  assert.equal(context.nearbyText.length, 600);
  assert.match(context.nearbyText, /^Section x+/);
});
