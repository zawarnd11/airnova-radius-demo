/* AirNova ISP — Chrome Extension Background Service Worker
   Relays logged-in ISP panel events to local AirNova RADIUS (api/panel_sync.php)
   and polls outbound RADIUS -> Panel tasks every few seconds. */

const DEFAULTS = {
  radiusUrl: "http://127.0.0.1:8080",
  secret: "airnova-panel-sync-2026",
  autoSync: true
};

async function getConfig() {
  const data = await chrome.storage.sync.get(DEFAULTS);
  return Object.assign({}, DEFAULTS, data);
}

async function postToRadius(payload) {
  const cfg = await getConfig();
  const base = String(cfg.radiusUrl || DEFAULTS.radiusUrl).replace(/\/+$/, "");
  const res = await fetch(`${base}/api/panel_sync.php`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Panel-Secret": cfg.secret || DEFAULTS.secret
    },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

async function getFromRadius(query) {
  const cfg = await getConfig();
  const base = String(cfg.radiusUrl || DEFAULTS.radiusUrl).replace(/\/+$/, "");
  const res = await fetch(`${base}/api/panel_sync.php?${query}`, {
    method: "GET",
    headers: { "X-Panel-Secret": cfg.secret || DEFAULTS.secret }
  });
  return await res.json();
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === "HEARTBEAT") {
    postToRadius({
      action: "heartbeat",
      provider: msg.provider,
      logged_in: !!msg.loggedIn,
      tab_url: msg.tabUrl || (sender.tab && sender.tab.url) || ""
    })
      .then(r => {
        if (msg.loggedIn) pollOutboundTasks();
        sendResponse({ ok: true, data: r });
      })
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.type === "SYNC_EVENT") {
    if (!msg.loggedIn) {
      sendResponse({ ok: false, error: "Chrome mai login lazmi hai — pehle panel mai login karein." });
      return true;
    }
    postToRadius(Object.assign({ action: "sync_event" }, msg.payload))
      .then(r => sendResponse({ ok: true, data: r }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.type === "SYNC_BATCH") {
    if (!msg.loggedIn) {
      sendResponse({ ok: false, error: "Chrome mai login lazmi hai — pehle panel mai login karein." });
      return true;
    }
    postToRadius({ action: "sync_batch", provider: msg.provider, rows: msg.rows || [] })
      .then(r => sendResponse({ ok: true, data: r }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.type === "COMPLETE_OUTBOUND") {
    postToRadius({
      action: "complete_outbound",
      id: msg.id,
      status: msg.status || "DONE",
      detail: msg.detail || ""
    })
      .then(r => sendResponse({ ok: true, data: r }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});

// Poll outbound tasks from AirNova RADIUS -> Logged-in Chrome Panel Tab
function matchUrlForProvider(provider) {
  const p = String(provider || "").toLowerCase();
  if (p.includes("national") || p.includes("nbb")) return "https://partner.nationalbroadband.pk/*";
  return "https://isp.tes.com.pk/*";
}

async function pollOutboundTasks() {
  const cfg = await getConfig();
  if (!cfg.autoSync) return;
  try {
    const res = await getFromRadius("mode=pending_outbound");
    const tasks = (res && Array.isArray(res.tasks)) ? res.tasks : [];
    for (const task of tasks) {
      const pattern = matchUrlForProvider(task.provider);
      const tabs = await chrome.tabs.query({ url: pattern });
      if (!tabs || tabs.length === 0) {
        await postToRadius({
          action: "complete_outbound",
          id: task.id,
          status: "LOGIN_REQUIRED",
          detail: "Chrome mai ISP panel tab open/login nahi hai"
        });
        continue;
      }
      const targetTab = tabs[0];
      chrome.tabs.sendMessage(targetTab.id, { type: "EXEC_OUTBOUND", task }, async (reply) => {
        if (chrome.runtime.lastError || !reply) {
          await postToRadius({
            action: "complete_outbound",
            id: task.id,
            status: "LOGIN_REQUIRED",
            detail: "Panel tab ready nahi — page refresh kar ke login check karein"
          });
        }
      });
    }
  } catch (_) {
    // Local AirNova server might be stopped
  }
}

chrome.alarms.create("airnova_poll_outbound", { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "airnova_poll_outbound") pollOutboundTasks();
});
