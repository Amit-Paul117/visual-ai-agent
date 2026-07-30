/**
 * popup.js
 * Handles popup UI state, communicates with the background service worker,
 * and polls the backend to show a live connection indicator.
 */

const API_BASE_URL = "http://localhost:5000/api";

const els = {
  statusPill: document.getElementById("statusPill"),
  statusDot: document.getElementById("statusDot"),
  statusLabel: document.getElementById("statusLabel"),
  siteTitle: document.getElementById("siteTitle"),
  siteUrl: document.getElementById("siteUrl"),
  categoryLabel: document.getElementById("categoryLabel"),
  statActivities: document.getElementById("statActivities"),
  statScreenshots: document.getElementById("statScreenshots"),
  statDuration: document.getElementById("statDuration"),
  startBtn: document.getElementById("startBtn"),
  stopBtn: document.getElementById("stopBtn"),
  connectionStatus: document.getElementById("connectionStatus")
};

let durationInterval = null;

function formatDuration(startIso) {
  if (!startIso) return "00:00";
  const start = new Date(startIso).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - start) / 1000));
  const mins = String(Math.floor(diffSec / 60)).padStart(2, "0");
  const secs = String(diffSec % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function renderState(state) {
  const isMonitoring = !!state.isMonitoring;

  els.statusDot.classList.toggle("active", isMonitoring);
  els.statusLabel.textContent = isMonitoring ? "Monitoring" : "Idle";

  els.startBtn.style.display = isMonitoring ? "none" : "flex";
  els.stopBtn.style.display = isMonitoring ? "flex" : "none";

  if (state.currentSite) {
    try {
      const url = new URL(state.currentSite);
      els.siteTitle.textContent = url.hostname.replace("www.", "");
      els.siteUrl.textContent = state.currentSite;
    } catch (e) {
      els.siteTitle.textContent = state.currentSite;
      els.siteUrl.textContent = "";
    }
  } else {
    els.siteTitle.textContent = "No active session";
    els.siteUrl.textContent = "Start monitoring to begin tracking";
  }

  els.categoryLabel.textContent = state.currentCategory || "—";
  els.statActivities.textContent = state.activitiesCount || 0;
  els.statScreenshots.textContent = state.screenshotsCount || 0;

  clearInterval(durationInterval);
  if (isMonitoring && state.sessionStart) {
    els.statDuration.textContent = formatDuration(state.sessionStart);
    durationInterval = setInterval(() => {
      els.statDuration.textContent = formatDuration(state.sessionStart);
    }, 1000);
  } else {
    els.statDuration.textContent = "00:00";
  }
}

function getState() {
  chrome.runtime.sendMessage({ type: "GET_STATE" }, (response) => {
    if (response && response.success) {
      renderState(response.state);
    }
  });
}

els.startBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "START_MONITORING" }, () => {
    getState();
  });
});

els.stopBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "STOP_MONITORING" }, () => {
    getState();
  });
});

async function checkBackendConnection() {
  try {
    const res = await fetch(`${API_BASE_URL}/stats`, { method: "GET" });
    if (res.ok) {
      els.connectionStatus.textContent = "Backend online";
      els.connectionStatus.className = "connection-status online";
    } else {
      throw new Error("bad status");
    }
  } catch (e) {
    els.connectionStatus.textContent = "Backend offline";
    els.connectionStatus.className = "connection-status offline";
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "ACTIVITY_UPDATED" || message.type === "SCREENSHOT_CAPTURED") {
    getState();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  getState();
  checkBackendConnection();
});
