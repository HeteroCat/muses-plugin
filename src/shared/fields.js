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

export function setFieldValue(element, value) {
  if (element.isContentEditable) {
    element.textContent = value;
  } else {
    element.value = value;
  }

  dispatchFieldEvent(element, "input");
  dispatchFieldEvent(element, "change");
}

function dispatchFieldEvent(element, type) {
  const event = typeof Event === "function"
    ? new Event(type, { bubbles: true })
    : { type };
  element.dispatchEvent(event);
}
