/**
 * app.js
 * Powers the Visual AI Agent analytics dashboard: fetches data from the
 * backend REST API and renders overview cards, timeline, category
 * analytics, search, screenshot gallery, and CSV/JSON export.
 */

const API_BASE = "/api";
const REFRESH_INTERVAL_MS = 10000;

const CATEGORY_COLORS = {
  Coding: "#3b82f6",
  Learning: "#22c55e",
  Shopping: "#f59e0b",
  Entertainment: "#ef4444",
  Communication: "#06b6d4",
  Professional: "#8b5cf6",
  Other: "#94a3b8"
};

let allActivitiesCache = [];

// ---------------------------------------------------------------------------
// Fetch helpers
// ---------------------------------------------------------------------------

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

function formatMinutes(mins) {
  if (!mins || mins <= 0) return "0m";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

// ---------------------------------------------------------------------------
// Connection status
// ---------------------------------------------------------------------------

async function checkConnection() {
  const badge = document.getElementById("liveStatus");
  try {
    await fetchJson(`${API_BASE}/health`);
    badge.classList.add("online");
    badge.classList.remove("offline");
    badge.innerHTML = `<span class="live-dot"></span> Backend Online`;
    return true;
  } catch (e) {
    badge.classList.add("offline");
    badge.classList.remove("online");
    badge.innerHTML = `<span class="live-dot"></span> Backend Offline`;
    return false;
  }
}

// ---------------------------------------------------------------------------
// Overview + stats
// ---------------------------------------------------------------------------

async function loadStats() {
  try {
    const { data } = await fetchJson(`${API_BASE}/stats`);

    document.getElementById("ovMonitoringStatus").textContent = data.lastUpdated
      ? timeAgo(data.lastUpdated) === "just now"
        ? "Active"
        : "Idle"
      : "Idle";
    document.getElementById("ovActivitiesToday").textContent = data.activitiesToday;
    document.getElementById("ovScreenshots").textContent = data.screenshotsToday;
    document.getElementById("ovDuration").textContent = formatMinutes(data.sessionDurationMinutes);

    document.getElementById("mostVisitedSite").textContent = data.mostVisited
      ? (data.mostVisited.title || data.mostVisited.url)
      : "No data yet";
    document.getElementById("mostVisitedCount").textContent = data.mostVisited ? data.mostVisited.visits : 0;

    document.getElementById("curWebsite").textContent = data.currentUrl || "—";
    document.getElementById("curCategory").textContent = data.currentCategory || "—";
    document.getElementById("curStatus").textContent = data.lastUpdated && timeAgo(data.lastUpdated) === "just now" ? "Active" : "Idle";
    document.getElementById("curLastUpdated").textContent = timeAgo(data.lastUpdated);

    document.getElementById("sessActivities").textContent = data.activitiesToday;
    document.getElementById("sessScreenshots").textContent = data.screenshotsToday;
    document.getElementById("sessDuration").textContent = formatMinutes(data.sessionDurationMinutes);
    document.getElementById("sessAvgFreq").textContent = `${data.avgFrequencyPerHour}/hr`;

    renderCategoryGrid(data.categories);
  } catch (e) {
    console.warn("Failed to load stats", e.message);
  }
}

function renderCategoryGrid(categories) {
  const grid = document.getElementById("categoryGrid");
  grid.innerHTML = "";

  Object.entries(categories).forEach(([name, count]) => {
    const col = document.createElement("div");
    col.className = "col-6 col-md-3 col-lg-3";
    col.innerHTML = `
      <div class="category-tile">
        <div class="category-tile__count" style="color:${CATEGORY_COLORS[name] || "#94a3b8"}">${count}</div>
        <div class="category-tile__name">${name}</div>
      </div>
    `;
    grid.appendChild(col);
  });
}

// ---------------------------------------------------------------------------
// Activity timeline
// ---------------------------------------------------------------------------

async function loadTimeline() {
  try {
    const { data } = await fetchJson(`${API_BASE}/activities?limit=10`);
    const list = document.getElementById("timelineList");
    const empty = document.getElementById("timelineEmpty");

    if (!data.length) {
      list.innerHTML = "";
      empty.classList.remove("d-none");
      return;
    }
    empty.classList.add("d-none");

    list.innerHTML = data
      .map(
        (item) => `
      <div class="timeline-item">
        <span class="timeline-item__dot" style="background:${CATEGORY_COLORS[item.category] || "#94a3b8"}"></span>
        <div class="timeline-item__body">
          <div class="timeline-item__title">${escapeHtml(item.title)}</div>
          <div class="timeline-item__meta">${escapeHtml(item.category)} &middot; ${escapeHtml(new URL(item.url).hostname)}</div>
        </div>
        <span class="timeline-item__time">${timeAgo(item.timestamp)}</span>
      </div>
    `
      )
      .join("");
  } catch (e) {
    console.warn("Failed to load timeline", e.message);
  }
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

let searchDebounce = null;

async function loadSearchResults() {
  const search = document.getElementById("searchInput").value.trim();
  const category = document.getElementById("categoryFilter").value;

  try {
    const params = new URLSearchParams({ limit: "50" });
    if (search) params.set("search", search);
    if (category && category !== "all") params.set("category", category);

    const { data } = await fetchJson(`${API_BASE}/activities?${params.toString()}`);
    allActivitiesCache = data;

    const tbody = document.getElementById("searchResultsBody");
    const empty = document.getElementById("searchEmpty");

    if (!data.length) {
      tbody.innerHTML = "";
      empty.classList.remove("d-none");
      return;
    }
    empty.classList.add("d-none");

    tbody.innerHTML = data
      .map(
        (item) => `
      <tr>
        <td class="text-truncate" style="max-width: 220px;">${escapeHtml(item.title)}</td>
        <td class="text-truncate text-muted small" style="max-width: 260px;">${escapeHtml(item.url)}</td>
        <td><span class="category-pill">${escapeHtml(item.category)}</span></td>
        <td>${Math.round((item.confidence || 0) * 100)}%</td>
        <td class="text-muted small">${new Date(item.timestamp).toLocaleString()}</td>
      </tr>
    `
      )
      .join("");
  } catch (e) {
    console.warn("Failed to load search results", e.message);
  }
}

document.getElementById("searchInput").addEventListener("input", () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(loadSearchResults, 300);
});

document.getElementById("categoryFilter").addEventListener("change", loadSearchResults);

// ---------------------------------------------------------------------------
// Screenshot gallery
// ---------------------------------------------------------------------------

async function loadScreenshots() {
  try {
    const { data } = await fetchJson(`${API_BASE}/screenshots?limit=12`);
    const grid = document.getElementById("screenshotGrid");
    const empty = document.getElementById("screenshotEmpty");

    if (!data.length) {
      grid.innerHTML = "";
      empty.classList.remove("d-none");
      return;
    }
    empty.classList.add("d-none");

    grid.innerHTML = data
      .map(
        (shot) => `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="screenshot-card">
          <img src="${shot.imageData}" alt="${escapeHtml(shot.title)}" loading="lazy" />
          <div class="screenshot-card__body">
            <div class="screenshot-card__title">${escapeHtml(shot.title)}</div>
            <div class="screenshot-card__meta">
              <span>${escapeHtml(shot.category)}</span>
              <span>${timeAgo(shot.timestamp)}</span>
            </div>
          </div>
        </div>
      </div>
    `
      )
      .join("");
  } catch (e) {
    console.warn("Failed to load screenshots", e.message);
  }
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  if (!allActivitiesCache.length) return;
  downloadBlob(JSON.stringify(allActivitiesCache, null, 2), "activities.json", "application/json");
});

document.getElementById("exportCsvBtn").addEventListener("click", () => {
  if (!allActivitiesCache.length) return;
  const headers = ["title", "url", "category", "confidence", "timestamp"];
  const rows = allActivitiesCache.map((item) =>
    headers.map((h) => `"${String(item[h] ?? "").replace(/"/g, '""')}"`).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  downloadBlob(csv, "activities.csv", "text/csv");
});

// ---------------------------------------------------------------------------
// Init + polling
// ---------------------------------------------------------------------------

async function refreshAll() {
  await checkConnection();
  await Promise.all([loadStats(), loadTimeline(), loadSearchResults(), loadScreenshots()]);
}

document.getElementById("refreshBtn").addEventListener("click", refreshAll);

document.addEventListener("DOMContentLoaded", () => {
  refreshAll();
  setInterval(refreshAll, REFRESH_INTERVAL_MS);
});
