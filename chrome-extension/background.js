/**
 * background.js
 * MV3 service worker: tracks browser activity, captures screenshots,
 * classifies pages, and syncs everything to the backend API.
 */

importScripts("classifier.js");

const API_BASE_URL = "http://localhost:5000/api";
const SCREENSHOT_INTERVAL_MINUTES = 0.5; // 30 seconds
const STATE_KEY = "visualAiAgentState";

let sessionStartTime = null;

// ---------------------------------------------------------------------------
// State helpers
// ---------------------------------------------------------------------------

async function getState() {
  const data = await chrome.storage.local.get(STATE_KEY);
  return (
    data[STATE_KEY] || {
      isMonitoring: false,
      sessionStart: null,
      currentSite: null,
      currentCategory: null,
      activitiesCount: 0,
      screenshotsCount: 0
    }
  );
}

async function setState(partial) {
  const current = await getState();
  const updated = { ...current, ...partial };
  await chrome.storage.local.set({ [STATE_KEY]: updated });
  return updated;
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

async function postToApi(endpoint, payload) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      console.warn(`Visual AI Agent: API responded with ${response.status} for ${endpoint}`);
      return null;
    }
    return await response.json();
  } catch (err) {
    console.warn(`Visual AI Agent: failed to reach backend (${endpoint})`, err.message);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Core monitoring logic
// ---------------------------------------------------------------------------

async function recordActivity(tab, eventType) {
  const state = await getState();
  if (!state.isMonitoring || !tab || !tab.url || !tab.url.startsWith("http")) return;

  const { category, confidence } = classifyPage(tab.url, tab.title);

  const activityPayload = {
    url: tab.url,
    title: tab.title || "Untitled",
    category,
    confidence,
    eventType,
    timestamp: new Date().toISOString()
  };

  await postToApi("/activity", activityPayload);

  await setState({
    currentSite: tab.url,
    currentCategory: category,
    activitiesCount: state.activitiesCount + 1
  });

  chrome.runtime.sendMessage({ type: "ACTIVITY_UPDATED", payload: activityPayload }).catch(() => {});
}

async function captureScreenshot() {
  const state = await getState();
  if (!state.isMonitoring) return;

  try {
    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!activeTab || !activeTab.url || !activeTab.url.startsWith("http")) return;

    const dataUrl = await chrome.tabs.captureVisibleTab({ format: "jpeg", quality: 60 });
    const { category } = classifyPage(activeTab.url, activeTab.title);

    const screenshotPayload = {
      url: activeTab.url,
      title: activeTab.title || "Untitled",
      category,
      imageData: dataUrl,
      timestamp: new Date().toISOString()
    };

    await postToApi("/screenshot", screenshotPayload);

    const updated = await setState({ screenshotsCount: state.screenshotsCount + 1 });
    chrome.runtime.sendMessage({ type: "SCREENSHOT_CAPTURED", payload: { count: updated.screenshotsCount } }).catch(() => {});
  } catch (err) {
    console.warn("Visual AI Agent: screenshot capture failed", err.message);
  }
}

// ---------------------------------------------------------------------------
// Event listeners
// ---------------------------------------------------------------------------

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.active) {
    await recordActivity(tab, "url_change");
  }
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    await recordActivity(tab, "tab_switch");
  } catch (err) {
    // Tab may have closed already
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  try {
    const [tab] = await chrome.tabs.query({ active: true, windowId });
    if (tab) await recordActivity(tab, "window_focus");
  } catch (err) {
    // ignore
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "screenshotAlarm") {
    captureScreenshot();
  }
});

// ---------------------------------------------------------------------------
// Messages from popup
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message.type === "START_MONITORING") {
      sessionStartTime = new Date().toISOString();
      await setState({
        isMonitoring: true,
        sessionStart: sessionStartTime,
        activitiesCount: 0,
        screenshotsCount: 0
      });
      chrome.alarms.create("screenshotAlarm", { periodInMinutes: SCREENSHOT_INTERVAL_MINUTES });

      const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (activeTab) await recordActivity(activeTab, "monitoring_started");
      await captureScreenshot();

      sendResponse({ success: true });
    }

    if (message.type === "STOP_MONITORING") {
      await setState({ isMonitoring: false });
      chrome.alarms.clear("screenshotAlarm");
      sendResponse({ success: true });
    }

    if (message.type === "GET_STATE") {
      const state = await getState();
      sendResponse({ success: true, state });
    }
  })();
  return true; // keep the message channel open for async sendResponse
});

// Restore alarm on service worker wake-up if monitoring was already active
(async () => {
  const state = await getState();
  if (state.isMonitoring) {
    chrome.alarms.create("screenshotAlarm", { periodInMinutes: SCREENSHOT_INTERVAL_MINUTES });
  }
})();
