const NEARBY_TEXT_LIMIT = 600;

export function collectFieldContext(field, doc = document) {
  return {
    page: {
      title: cleanText(doc.title),
      origin: doc.location?.origin || ""
    },
    field: collectFieldAttributes(field),
    labels: collectLabels(field, doc),
    table: collectTableContext(field),
    nearbyText: collectNearbyText(field)
  };
}

function collectFieldAttributes(field) {
  return {
    id: field.id || "",
    name: field.name || "",
    type: field.type || "",
    placeholder: field.placeholder || "",
    ariaLabel: field.getAttribute?.("aria-label") || "",
    value: field.isContentEditable ? field.textContent || "" : field.value || "",
    required: Boolean(field.required)
  };
}

function collectLabels(field, doc) {
  const labels = [];

  if (field.id && typeof doc.querySelectorAll === "function") {
    for (const label of doc.querySelectorAll(`label[for="${cssEscape(field.id)}"]`)) {
      pushClean(labels, label.textContent);
    }
  }

  const wrappingLabel = field.closest?.("label");
  pushClean(labels, wrappingLabel?.textContent);

  return [...new Set(labels)];
}

function collectTableContext(field) {
  const cell = field.closest?.("td, th");
  const table = field.closest?.("table");
  const row = cell?.parentElement;

  if (!cell || !table || !row) {
    return {
      columnHeader: "",
      rowHeader: "",
      rowText: "",
      columnText: ""
    };
  }

  const columnIndex = Number.isInteger(cell.cellIndex) ? cell.cellIndex : -1;
  const rows = Array.from(table.rows || []);
  const rowCells = Array.from(row.cells || []);
  const headerRow = rows[0];
  const headerCells = Array.from(headerRow?.cells || []);

  return {
    columnHeader: cleanText(headerCells[columnIndex]?.textContent),
    rowHeader: cleanText(rowCells[0]?.textContent),
    rowText: cleanText(rowCells.map((item) => item.textContent).join(" ")),
    columnText: cleanText(rows.map((item) => item.cells?.[columnIndex]?.textContent || "").join(" "))
  };
}

function collectNearbyText(field) {
  let node = field.parentElement;
  const chunks = [];

  while (node && chunks.join(" ").length < NEARBY_TEXT_LIMIT) {
    pushClean(chunks, node.textContent);
    node = node.parentElement;
  }

  return cleanText(chunks.join(" ")).slice(0, NEARBY_TEXT_LIMIT);
}

function pushClean(list, value) {
  const text = cleanText(value);
  if (text) list.push(text);
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function cssEscape(value) {
  if (globalThis.CSS?.escape) return globalThis.CSS.escape(value);
  return String(value).replace(/["\\]/g, "\\$&");
}
