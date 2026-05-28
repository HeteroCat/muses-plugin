(async () => {
  const [{ isSupportedField, setFieldValue }, { collectFieldContext }] = await Promise.all([
    import(chrome.runtime.getURL("src/shared/fields.js")),
    import(chrome.runtime.getURL("src/shared/context.js"))
  ]);

  let activeField = null;
  let fillButton = null;
  let statusBubble = null;

  document.addEventListener("focusin", (event) => {
    const field = event.target;
    if (!isSupportedField(field)) {
      hideControls();
      return;
    }

    activeField = field;
    showFillButton(field);
  });

  document.addEventListener("scroll", () => {
    if (activeField && fillButton) positionNearField(fillButton, activeField);
    if (activeField && statusBubble) positionNearField(statusBubble, activeField, 36);
  }, true);

  window.addEventListener("resize", () => {
    if (activeField && fillButton) positionNearField(fillButton, activeField);
    if (activeField && statusBubble) positionNearField(statusBubble, activeField, 36);
  });

  function showFillButton(field) {
    if (!fillButton) {
      fillButton = document.createElement("button");
      fillButton.type = "button";
      fillButton.className = "muses-ai-fill";
      fillButton.textContent = "AI Fill";
      fillButton.addEventListener("mousedown", (event) => event.preventDefault());
      fillButton.addEventListener("click", handleFillClick);
      document.documentElement.append(fillButton);
    }

    fillButton.disabled = false;
    fillButton.textContent = "AI Fill";
    positionNearField(fillButton, field);
  }

  async function handleFillClick() {
    if (!activeField || !isSupportedField(activeField)) return;

    const targetField = activeField;
    setLoading(true);
    hideStatus();

    try {
      const context = collectFieldContext(targetField, document);
      const response = await chrome.runtime.sendMessage({
        type: "AI_FILL_FIELD",
        context
      });

      if (document.activeElement !== targetField) {
        showStatus("Field changed before AI returned.");
        return;
      }

      if (!response?.ok || !response.value) {
        showStatus(response?.error || "Not enough context.");
        return;
      }

      setFieldValue(targetField, response.value);
      showStatus("Filled.");
    } catch {
      showStatus("AI request failed.");
    } finally {
      setLoading(false);
    }
  }

  function setLoading(isLoading) {
    if (!fillButton) return;
    fillButton.disabled = isLoading;
    fillButton.textContent = isLoading ? "Filling..." : "AI Fill";
  }

  function showStatus(message) {
    if (!activeField) return;

    if (!statusBubble) {
      statusBubble = document.createElement("div");
      statusBubble.className = "muses-ai-fill-status";
      document.documentElement.append(statusBubble);
    }

    statusBubble.textContent = message;
    positionNearField(statusBubble, activeField, 36);
    window.setTimeout(hideStatus, 2400);
  }

  function hideStatus() {
    statusBubble?.remove();
    statusBubble = null;
  }

  function hideControls() {
    fillButton?.remove();
    fillButton = null;
    hideStatus();
    activeField = null;
  }

  function positionNearField(element, field, yOffset = 0) {
    const rect = field.getBoundingClientRect();
    element.style.top = `${Math.max(0, rect.bottom + window.scrollY + 6 + yOffset)}px`;
    element.style.left = `${Math.max(0, rect.left + window.scrollX)}px`;
  }
})();
