const sourcePrefix = new URL(self.location.href).pathname.includes("/dist/")
  ? "dist/"
  : "";
const offscreenPath = `${sourcePrefix}offscreen.html`;
let offscreenCreation;

async function hasOffscreenDocument() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [chrome.runtime.getURL(offscreenPath)],
  });
  return contexts.length > 0;
}

async function ensureOffscreenDocument() {
  if (await hasOffscreenDocument()) {
    return;
  }

  if (!offscreenCreation) {
    offscreenCreation = chrome.offscreen
      .createDocument({
        url: offscreenPath,
        reasons: ["USER_MEDIA"],
        justification:
          "Process the browser tab audio stream explicitly selected by the user.",
      })
      .finally(() => {
        offscreenCreation = undefined;
      });
  }

  await offscreenCreation;
}

async function sendToOffscreen(message) {
  if (!(await hasOffscreenDocument())) {
    return { ok: true, active: false };
  }

  const response = await chrome.runtime.sendMessage(message);
  if (!response) {
    throw new Error("The audio processor did not respond.");
  }
  return response;
}

async function handlePopupMessage(message) {
  switch (message.type) {
    case "UI_GET_STATUS":
      return sendToOffscreen({ type: "OFFSCREEN_GET_STATUS" });
    case "UI_START_CAPTURE": {
      if (!Number.isInteger(message.tabId)) {
        throw new Error(
          "Select a browser tab before starting audio processing.",
        );
      }

      await chrome.storage.local.set({ audioSettings: message.settings });
      await ensureOffscreenDocument();
      const streamId = await chrome.tabCapture.getMediaStreamId({
        targetTabId: message.tabId,
      });
      return sendToOffscreen({
        type: "OFFSCREEN_START",
        streamId,
        tabId: message.tabId,
        tabTitle: message.tabTitle,
        settings: message.settings,
      });
    }
    case "UI_UPDATE_SETTINGS":
      await chrome.storage.local.set({ audioSettings: message.settings });
      return sendToOffscreen({
        type: "OFFSCREEN_UPDATE_SETTINGS",
        settings: message.settings,
      });
    case "UI_STOP": {
      const response = await sendToOffscreen({ type: "OFFSCREEN_STOP" });
      if (response.ok && (await hasOffscreenDocument())) {
        await chrome.offscreen.closeDocument();
      }
      return response;
    }
    default:
      return { ok: false, error: "Unknown audio control request." };
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "OFFSCREEN_ENDED") {
    chrome.offscreen.closeDocument().catch((error) => {
      console.error(
        "Could not close the ended audio processor document.",
        error,
      );
    });
    return;
  }

  if (typeof message?.type !== "string" || !message.type.startsWith("UI_")) {
    return;
  }

  handlePopupMessage(message)
    .then(sendResponse)
    .catch((error) => {
      sendResponse({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Audio processing request failed.",
      });
    });
  return true;
});
