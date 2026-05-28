export function parseAiValue(raw) {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed.value === "string" ? parsed.value.trim() : "";
  } catch {
    return "";
  }
}
