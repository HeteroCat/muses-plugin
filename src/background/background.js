import { parseAiValue } from "../shared/ai-response.js";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "AI_FILL_FIELD") return false;

  fillField(message.context)
    .then(sendResponse)
    .catch(() => sendResponse({ ok: false, error: "AI request failed." }));

  return true;
});

async function fillField(context) {
  const settings = await chrome.storage.local.get(["endpoint", "model", "apiKey"]);

  if (!settings.endpoint || !settings.model || !settings.apiKey) {
    return { ok: false, error: "AI API is not configured." };
  }

  const response = await fetch(settings.endpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${settings.apiKey}`,
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify({
      model: settings.model,
      temperature: 0.1,
      messages: [
        {
          role: "system",
          content: [
            "You fill exactly one focused form field using only the provided current-page context.",
            "Return strict JSON only in this shape: {\"value\":\"text\"}.",
            "If the context is insufficient, return {\"value\":\"\"}.",
            "Do not invent private personal data, credentials, payment data, or secrets."
          ].join(" ")
        },
        {
          role: "user",
          content: JSON.stringify(context)
        }
      ]
    })
  });

  if (!response.ok) {
    return { ok: false, error: "AI request failed." };
  }

  const data = await response.json();
  const raw = data?.choices?.[0]?.message?.content || "";
  const value = parseAiValue(raw);

  if (!value) {
    return { ok: false, error: "Not enough context." };
  }

  return { ok: true, value };
}
