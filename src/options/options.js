const form = document.getElementById("settings-form");
const endpointInput = document.getElementById("endpoint");
const modelInput = document.getElementById("model");
const apiKeyInput = document.getElementById("apiKey");
const clearButton = document.getElementById("clear");
const statusText = document.getElementById("status");

loadSettings();

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  await chrome.storage.local.set({
    endpoint: endpointInput.value.trim(),
    model: modelInput.value.trim(),
    apiKey: apiKeyInput.value.trim()
  });

  showStatus("Settings saved.");
});

clearButton.addEventListener("click", async () => {
  await chrome.storage.local.remove(["endpoint", "model", "apiKey"]);
  endpointInput.value = "";
  modelInput.value = "";
  apiKeyInput.value = "";
  showStatus("Settings cleared.");
});

async function loadSettings() {
  const settings = await chrome.storage.local.get(["endpoint", "model", "apiKey"]);
  endpointInput.value = settings.endpoint || "";
  modelInput.value = settings.model || "";
  apiKeyInput.value = settings.apiKey || "";
}

function showStatus(message) {
  statusText.textContent = message;
  window.setTimeout(() => {
    if (statusText.textContent === message) statusText.textContent = "";
  }, 2400);
}
