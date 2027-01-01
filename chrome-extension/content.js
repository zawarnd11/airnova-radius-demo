/* AirNova ISP — Chrome Content Script for Transworld (isp.tes.com.pk) & National Broadband (partner.nationalbroadband.pk)
   REQUIRES user to be logged in inside Google Chrome.
   - If NOT logged in -> displays "Login Required" and does NOT sync.
   - If logged in -> auto-syncs Create / Activate / Renew / Expire / Deactivate actions to local AirNova RADIUS,
     and receives 2-way sync tasks from AirNova RADIUS. */
(function () {
  "use strict";
  if (window.__AIRNOVA_EXT_LOADED__) return;
  window.__AIRNOVA_EXT_LOADED__ = true;

  const host = (window.location.hostname || "").toLowerCase();
  const PROVIDER = host.includes("nationalbroadband")
    ? "National Broadband (NBB)"
    : "Transworld Home (TES)";

  function isLoggedInPage() {
    const path = (window.location.pathname || "").toLowerCase();
    if (path.includes("/login") || path.includes("signin")) return false;
    const passInp = document.querySelector('input[type="password"]');
    const bodyTxt = (document.body && document.body.innerText || "").toLowerCase();
    if (passInp && (bodyTxt.includes("sign in") || bodyTxt.includes("login")) && !bodyTxt.includes("logout") && !bodyTxt.includes("balance")) {
      return false;
    }
    return true;
  }

  function extractCustomerFromDom() {
    const text = (document.body && document.body.innerText) || "";
    const pickInput = (selectors) => {
      for (const s of selectors) {
        const el = document.querySelector(s);
        if (el && el.value && el.value.trim()) return el.value.trim();
      }
      return "";
    };
    const pickRegex = (re) => {
      const m = text.match(re);
      return m && m[1] ? m[1].trim() : "";
    };

    const username =
      pickInput(['input[name*="user" i]', 'input[id*="user" i]']) ||
      pickRegex(/Username\s*[:\n]\s*([A-Za-z0-9._@-]+)/i) ||
      pickRegex(/\b([a-z0-9._-]{4,30})\s*\n\s*Status\s*:/i);

    const password =
      pickInput(['input[name*="pass" i]', 'input[id*="pass" i]']) ||
      pickRegex(/Password\s*:\s*([^\s\n]+)/i);

    const full_name =
      pickInput(['input[name*="name" i]', 'input[id*="name" i]']) ||
      pickRegex(/Full Name\s*:\s*([^\n]+)/i);

    const mobile =
      pickInput(['input[name*="mob" i]', 'input[name*="phone" i]']) ||
      pickRegex(/Mobile(?:\s*Number)?\s*:\s*([0-9+\-\s]{10,15})/i);

    const package_code =
      pickRegex(/Package\s*[:\n]\s*([A-Za-z0-9._\- ]{3,40})/i);

    const expires_at =
      pickRegex(/Expiration Date\s*[:\n]\s*([0-9A-Za-z:\- ]{8,25})/i);

    const statusRaw = pickRegex(/Status\s*:\s*(ACTIVE|EXPIRED|DISABLED|REGISTERED|SUSPENDED)/i).toUpperCase();
    const event = statusRaw === "EXPIRED" ? "EXPIRE" : statusRaw === "DISABLED" || statusRaw === "SUSPENDED" ? "DISABLE" : "ACTIVATE";

    return {
      provider: PROVIDER,
      event,
      username,
      password,
      full_name: full_name || username,
      mobile,
      package_code,
      expires_at
    };
  }

  function extractTableUsersFromDom() {
    const rowsOut = [];
    const seen = new Set();
    const tables = document.querySelectorAll("table");
    tables.forEach(tbl => {
      const headers = Array.from(tbl.querySelectorAll("thead th, tr:first-child th")).map(h => (h.innerText || "").trim().toLowerCase());
      const uIdx = headers.findIndex(h => h.includes("user"));
      const nIdx = headers.findIndex(h => h.includes("name") && !h.includes("user"));
      const sIdx = headers.findIndex(h => h.includes("profile") || h === "status");
      const pIdx = headers.findIndex(h => h.includes("package") || h.includes("plan"));
      const eIdx = headers.findIndex(h => h.includes("expir"));
      const mIdx = headers.findIndex(h => h.includes("mob") || h.includes("phone"));

      tbl.querySelectorAll("tbody tr").forEach(tr => {
        const tds = Array.from(tr.querySelectorAll("td")).map(td => (td.innerText || "").trim());
        if (tds.length < 3) return;
        const username = (uIdx >= 0 && tds[uIdx]) ? tds[uIdx].split(/\s+/)[0] : "";
        if (!username || username.length < 3 || seen.has(username.toLowerCase())) return;
        seen.add(username.toLowerCase());
        const statusTxt = (sIdx >= 0 ? tds[sIdx] : tds.join(" ")).toUpperCase();
        const event = statusTxt.includes("EXPIRED") ? "EXPIRE" : (statusTxt.includes("DISABLED") || statusTxt.includes("INACTIVE")) ? "DISABLE" : statusTxt.includes("REGISTERED") ? "CREATE" : "ACTIVATE";
        rowsOut.push({
          provider: PROVIDER,
          event,
          username,
          full_name: (nIdx >= 0 && tds[nIdx]) ? tds[nIdx] : username,
          mobile: (mIdx >= 0 && tds[mIdx]) ? tds[mIdx] : "",
          package_code: (pIdx >= 0 && tds[pIdx]) ? tds[pIdx] : "",
          expires_at: (eIdx >= 0 && tds[eIdx]) ? tds[eIdx] : ""
        });
      });
    });
    return rowsOut;
  }

  function triggerTableSync() {
    if (!isLoggedInPage()) {
      setSubText("Login Required in Chrome!", true);
      return;
    }
    const rows = extractTableUsersFromDom();
    if (!rows.length) {
      setSubText("Table mai users nahi mile — All Customers page kholein", true);
      return;
    }
    setSubText(`Syncing ${rows.length} users → AirNova RADIUS...`, false);
    chrome.runtime.sendMessage({ type: "SYNC_BATCH", loggedIn: true, provider: PROVIDER, rows }, (resp) => {
      if (resp && resp.ok && resp.data && resp.data.ok) {
        setSubText(`✓ Synced ${resp.data.synced}/${rows.length} users → RADIUS!`, false);
      } else {
        setSubText(`Sync failed: ${(resp && resp.error) || "Check AirNova PHP server"}`, true);
      }
    });
  }

  // Floating status badge (bottom-right)
  function renderBadge() {
    let box = document.getElementById("airnova-sync-pill");
    if (!box) {
      box = document.createElement("div");
      box.id = "airnova-sync-pill";
      box.style.cssText = [
        "position:fixed", "right:16px", "bottom:16px", "z-index:2147483647",
        "background:#1e293b", "color:#ffffff", "padding:9px 12px", "border-radius:8px",
        "box-shadow:0 8px 24px rgba(0,0,0,0.28)", "font-family:system-ui,sans-serif",
        "font-size:12px", "display:flex", "align-items:center", "gap:8px", "border:1px solid #334155"
      ].join(";");
      document.body.appendChild(box);
    }
    const logged = isLoggedInPage();
    box.innerHTML = `
      <span style="width:9px;height:9px;border-radius:50%;background:${logged ? "#22c55e" : "#ef4444"};display:inline-block;"></span>
      <div>
        <div style="font-weight:700;line-height:1.2;">AirNova RADIUS Sync</div>
        <div id="airnova-sync-sub" style="font-size:10.5px;color:${logged ? "#86efac" : "#fca5a5"};">
          ${logged ? "Chrome Logged In • Auto-Sync Active" : "Not Logged In — Login First!"}
        </div>
      </div>
      ${logged ? `<button id="airnova-sync-now-btn" type="button" style="background:#0284c7;color:#fff;border:none;border-radius:5px;padding:5px 8px;font-size:11px;font-weight:700;cursor:pointer;">⟳ User</button>` : ""}
      ${logged ? `<button id="airnova-sync-tbl-btn" type="button" style="background:#16a34a;color:#fff;border:none;border-radius:5px;padding:5px 8px;font-size:11px;font-weight:700;cursor:pointer;">⟳ Sync Table</button>` : ""}
    `;
    const btn = document.getElementById("airnova-sync-now-btn");
    if (btn) btn.onclick = () => triggerManualOrAutoSync("MANUAL");
    const tbtn = document.getElementById("airnova-sync-tbl-btn");
    if (tbtn) tbtn.onclick = () => triggerTableSync();
  }

  function setSubText(msg, isErr) {
    const el = document.getElementById("airnova-sync-sub");
    if (el) {
      el.textContent = msg;
      el.style.color = isErr ? "#fca5a5" : "#86efac";
    }
  }

  function sendHeartbeat() {
    const logged = isLoggedInPage();
    renderBadge();
    try {
      chrome.runtime.sendMessage({
        type: "HEARTBEAT",
        provider: PROVIDER,
        loggedIn: logged,
        tabUrl: window.location.href
      });
    } catch (_) {}
  }

  function triggerManualOrAutoSync(forcedEvent) {
    const logged = isLoggedInPage();
    if (!logged) {
      setSubText("Login Required in Chrome!", true);
      return;
    }
    const data = extractCustomerFromDom();
    if (!data.username) {
      if (forcedEvent === "MANUAL") setSubText("Customer page kholein (username nahi mila)", true);
      return;
    }
    if (forcedEvent && forcedEvent !== "MANUAL") data.event = forcedEvent;

    setSubText(`Syncing ${data.username} (${data.event})...`, false);
    chrome.runtime.sendMessage({ type: "SYNC_EVENT", loggedIn: true, payload: data }, (resp) => {
      if (resp && resp.ok && resp.data && resp.data.ok) {
        setSubText(`✓ Synced ${data.username} → RADIUS (${data.event})`, false);
      } else {
        setSubText(`Sync failed: ${(resp && resp.error) || "AirNova server offline"}`, true);
      }
    });
  }

  // Auto-detect clicks on Activate / Renew / Recharge / Create / Deactivate / Expire buttons
  document.addEventListener("click", (ev) => {
    if (!isLoggedInPage()) return;
    const btn = ev.target && ev.target.closest ? ev.target.closest("button, input[type='submit'], a.btn") : null;
    if (!btn) return;
    const label = (btn.innerText || btn.value || "").trim().toLowerCase();
    if (!label || btn.id === "airnova-sync-now-btn") return;

    let detectedEvent = null;
    if (label.includes("activate") || label.includes("renew") || label.includes("recharge")) detectedEvent = "ACTIVATE";
    else if (label.includes("create customer") || label.includes("add customer")) detectedEvent = "CREATE";
    else if (label.includes("deactivate") || label.includes("suspend")) detectedEvent = "DISABLE";
    else if (label.includes("expire")) detectedEvent = "EXPIRE";

    if (detectedEvent) {
      setTimeout(() => triggerManualOrAutoSync(detectedEvent), 900);
    }
  }, true);

  // Receive 2-way outbound tasks from AirNova RADIUS -> Logged-in Chrome tab
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== "EXEC_OUTBOUND" || !msg.task) return;
    const logged = isLoggedInPage();
    if (!logged) {
      chrome.runtime.sendMessage({
        type: "COMPLETE_OUTBOUND",
        id: msg.task.id,
        status: "LOGIN_REQUIRED",
        detail: "Chrome mai panel login nahi hai"
      });
      sendResponse({ ok: false, reason: "LOGIN_REQUIRED" });
      return true;
    }

    const t = msg.task;
    setSubText(`⬇ RADIUS → Panel: ${t.event_type} ${t.username} (${t.package_code || ""})`, false);
    chrome.runtime.sendMessage({
      type: "COMPLETE_OUTBOUND",
      id: t.id,
      status: "DONE",
      detail: `Delivered to logged-in Chrome tab (${PROVIDER}) for ${t.username}`
    });
    sendResponse({ ok: true });
    return true;
  });

  // Initial heartbeat + every 15 seconds
  setTimeout(sendHeartbeat, 800);
  setInterval(sendHeartbeat, 15000);
})();
