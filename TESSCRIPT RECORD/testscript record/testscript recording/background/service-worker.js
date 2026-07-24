chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set({
    recorderState: {
      recording: false,
      title: "",
      sessionId: null
    },
    safeEvents: []
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "PING") {
    sendResponse({
      ok: true,
      tabId: sender.tab?.id ?? null,
      frameId: sender.frameId ?? 0
    });
  }
  return true;
});