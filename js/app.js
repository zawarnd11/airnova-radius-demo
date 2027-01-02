/* ============================================================================
   AirNova ISP — RADIUS + IPTV Reseller Portal Application Logic
   Zero external dependencies — works offline directly from index.html
   ============================================================================ */
(function () {
  const STORAGE_KEY = "airnova_radius_demo_v2";

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function buildInitialState() {
    const cfg = deepClone(window.AIRNOVA_CONFIG);
    const seed = deepClone(window.AIRNOVA_SEED_DATA);
    return {
      brand: {
        name: cfg.brandName,
        tagline: cfg.brandTagline,
        footerText: cfg.footerText,
        appVersion: cfg.appVersion,
        currency: cfg.currency,
        primaryColor: "#5b6be1",
        dealerName: cfg.dealerName,
        adminName: cfg.adminName
      },
      role: "dealer", // 'dealer' | 'admin'
      view: "dashboard",
      selectedCustomerId: 1,
      dealerBalance: cfg.initialDealerBalance,
      chartsLoaded: { paymentSales: false, paymentData: false, saleData: false, revenue: false },
      expandedMenus: { hrm: false, dealer: false, network: false, olt: false, monitoring: false, customer: false, bulk: false, accounting: false, settings: false },
      _menuAccordionV2: true,
      expandedRows: {},
      revealedPasswords: {},
      selectedIds: [],
      settingsTab: { superadmin: "general", dealer: "profile", subdealer: "profile" },
      profileAccordions: { iptv: true, ledger: true, conn: false, activity: false, docs: false },
      showPass: false,
      filters: {
        reportType: "All Customers",
        pkg: "All",
        subDealer: "All",
        activationDate: "",
        colSearch: { username: "", name: "", network: "", status: "", pkg: "", address: "", city: "", mobile: "", cnic: "" }
      },
      iptvConfig: cfg.iptv,
      packages: cfg.packages,
      nasList: cfg.nasList,
      superAdminSettings: cfg.superAdminSettings,
      dealerSettings: cfg.dealerSettings,
      subDealerSettings: cfg.subDealerSettings,
      superAdmins: seed.superAdmins || [],
      dealers: seed.dealers || [],
      subDealers: seed.subDealers,
      staff: seed.staff,
      customers: seed.customers,
      accountingLedger: seed.accountingLedger,
      iptvSyncLogs: seed.iptvSyncLogs,
      activityLogs: seed.activityLogs,
      invalidLogins: seed.invalidLogins || [],
      ipPools: seed.ipPools || [],
      popVlans: seed.popVlans || [],
      staticIps: seed.staticIps || [],
      olts: seed.olts || [],
      onus: seed.onus || [],
      unconfiguredOnus: seed.unconfiguredOnus || [],
      ponPorts: seed.ponPorts || []
    };
  }

  const SHARED_STATE_KEYS = [
    "customers", "nasList", "olts", "onus", "unconfiguredOnus", "ponPorts",
    "ipPools", "popVlans", "staticIps", "packages", "ispPanels", "chromePanelBridge",
    "iptvConfig", "iptvSyncLogs", "accountingLedger", "activityLogs", "invalidLogins",
    "staff", "publicNotes", "waAutomation", "waDeliveryLogs",
    "brand", "superAdminSettings", "dealerSettings", "subDealerSettings", "alertSettings"
  ];
  const DEMO_USERNAMES = new Set([
    "hamza_3011", "bilal_4022", "usman_5033", "zainab_6044",
    "sana_7055", "farhan_8066", "hina_9077", "tariq_1088"
  ]);
  const DEMO_NAS_NAMES = new Set(["HW-ISB-09", "MT-RWP-01", "MT-TRN-02"]);
  const DEMO_NAS_IPS   = new Set(["45.249.11.243", "103.255.4.12", "103.255.4.28"]);
  const DEMO_OLT_NAMES = new Set(["OLT-TRN-HW01", "OLT-RWP-ZTE01", "OLT-GLR-VSOL1"]);
  const DEMO_OLT_IPS   = new Set(["10.10.1.10", "10.10.1.12", "10.10.1.15"]);
  const DEMO_ONU_IDS   = new Set(["ONU-1","ONU-2","ONU-3","ONU-4","ONU-5","ONU-6","ONU-7","ONU-8","ONU-9","ONU-10","ONU-11","ONU-12","ONU-13"]);
  const DEMO_UNCFG_IDS = new Set(["UNCFG-1","UNCFG-2"]);
  const DEMO_POOL_NAMES = new Set(["pppoe_pool_isb","pppoe_pool_rwp","public_static_pool","expired_walled_garden"]);
  const DEMO_POP_NAMES  = new Set(["Tarnol Main POP","Saddar Commercial POP","Golra & G-13 POP","Bahria Phase 4 POP"]);

  function purgeDemoData(st) {
    if (!st || st._demoPurgedV1) return false;
    let changed = false;
    if (Array.isArray(st.customers)) {
      const before = st.customers.length;
      st.customers = st.customers.filter(c => !DEMO_USERNAMES.has(String(c.username || "").toLowerCase()));
      if (st.customers.length !== before) changed = true;
    }
    if (Array.isArray(st.nasList)) {
      const before = st.nasList.length;
      st.nasList = st.nasList.filter(n => !DEMO_NAS_NAMES.has(String(n.name || "")) && !DEMO_NAS_IPS.has(String(n.ip || "")));
      if (st.nasList.length !== before) changed = true;
    }
    if (Array.isArray(st.olts)) {
      const before = st.olts.length;
      st.olts = st.olts.filter(o => !DEMO_OLT_NAMES.has(String(o.name || "")) && !DEMO_OLT_IPS.has(String(o.ip || "")));
      if (st.olts.length !== before) changed = true;
    }
    if (Array.isArray(st.onus)) {
      const before = st.onus.length;
      st.onus = st.onus.filter(o => !DEMO_ONU_IDS.has(String(o.id || "")) && !DEMO_OLT_NAMES.has(String(o.olt || "")));
      if (st.onus.length !== before) changed = true;
    }
    if (Array.isArray(st.unconfiguredOnus)) {
      const before = st.unconfiguredOnus.length;
      st.unconfiguredOnus = st.unconfiguredOnus.filter(o => !DEMO_UNCFG_IDS.has(String(o.id || "")) && !DEMO_OLT_NAMES.has(String(o.olt || "")));
      if (st.unconfiguredOnus.length !== before) changed = true;
    }
    if (Array.isArray(st.ponPorts)) {
      const before = st.ponPorts.length;
      st.ponPorts = st.ponPorts.filter(p => !DEMO_OLT_NAMES.has(String(p.olt || "")));
      if (st.ponPorts.length !== before) changed = true;
    }
    if (Array.isArray(st.ipPools)) {
      const before = st.ipPools.length;
      st.ipPools = st.ipPools.filter(p => !DEMO_POOL_NAMES.has(String(p.name || "")));
      if (st.ipPools.length !== before) changed = true;
    }
    if (Array.isArray(st.popVlans)) {
      const before = st.popVlans.length;
      st.popVlans = st.popVlans.filter(p => !DEMO_POP_NAMES.has(String(p.name || "")));
      if (st.popVlans.length !== before) changed = true;
    }
    if (Array.isArray(st.staticIps)) {
      const before = st.staticIps.length;
      st.staticIps = st.staticIps.filter(s => !DEMO_USERNAMES.has(String(s.username || "").toLowerCase()));
      if (st.staticIps.length !== before) changed = true;
    }
    if (Array.isArray(st.invalidLogins)) {
      st.invalidLogins = st.invalidLogins.filter(l => !DEMO_USERNAMES.has(String(l.username || "").toLowerCase()));
    }
    if (Array.isArray(st.iptvSyncLogs)) {
      st.iptvSyncLogs = st.iptvSyncLogs.filter(l => !DEMO_USERNAMES.has(String(l.customer || "").toLowerCase()) && l.customer !== "ALL");
    }
    if (Array.isArray(st.accountingLedger)) {
      st.accountingLedger = st.accountingLedger.filter(l => !["DEP-9042","TRF-8811","REN-7745","REN-7710"].includes(String(l.ref || "")));
    }
    if (Array.isArray(st.activityLogs)) {
      st.activityLogs = st.activityLogs.filter(l => !/hamza_3011|usman_5033|sana_7055|DEP-9042/i.test(String(l.action || "")));
    }
    if (st.selectedCustomerId && Array.isArray(st.customers) && !st.customers.some(c => c.id === st.selectedCustomerId)) {
      st.selectedCustomerId = st.customers[0] ? st.customers[0].id : null;
    }
    st._demoPurgedV1 = true;
    return changed;
  }

  let _serverStateRev = 0;
  let _pushStateTimer = null;
  let _suppressServerPush = false;

  function extractSharedState(st) {
    const out = { _demoPurgedV1: true, _pkgsPostpaidV1: !!st._pkgsPostpaidV1, _pkgsPostpaidV2: !!st._pkgsPostpaidV2, _airnovaNasV1: !!st._airnovaNasV1 };
    SHARED_STATE_KEYS.forEach(k => {
      if (st[k] !== undefined) out[k] = st[k];
    });
    return out;
  }

  async function pushPortalStateToServer() {
    if (!window.AIRNOVA_PHP_SESSION) return;
    try {
      const res = await fetch("api/portal_state.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ state: extractSharedState(state) })
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok && typeof data.rev === "number") {
        _serverStateRev = data.rev;
      }
    } catch (_) {}
  }

  function scheduleServerStatePush() {
    if (!window.AIRNOVA_PHP_SESSION || _suppressServerPush) return;
    if (_pushStateTimer) clearTimeout(_pushStateTimer);
    _pushStateTimer = setTimeout(() => {
      _pushStateTimer = null;
      pushPortalStateToServer();
    }, 250);
  }

  const OLD_DEMO_PKG_CODES = new Set([
    "DIS-12Mb-True", "DIS-15Mb-True", "DIS-25Mb-Pro", "DIS-50Mb-Ultra", "NET-20Mb-Only"
  ]);

  function migratePostpaidPackages(st, force) {
    if (!st) return false;
    if (!force && st._pkgsPostpaidV2) return false;
    const defaults = deepClone((window.AIRNOVA_CONFIG && window.AIRNOVA_CONFIG.packages) || []);
    const existing = Array.isArray(st.packages) ? st.packages : [];
    const customOnly = existing.filter(p => !OLD_DEMO_PKG_CODES.has(String(p.code || "")) && !defaults.some(d => d.code === p.code));
    st.packages = [...defaults, ...customOnly];
    st._pkgsPostpaidV1 = true;
    st._pkgsPostpaidV2 = true;
    return true;
  }

  function migrateAirnovaNas(st) {
    if (!st) return false;
    if (!Array.isArray(st.nasList)) st.nasList = [];
    const exists = st.nasList.some(n => String(n.ip || "").trim() === "192.168.16.1");
    if (!exists && !st._airnovaNasV1) {
      const defNas = deepClone((window.AIRNOVA_CONFIG && window.AIRNOVA_CONFIG.nasList) || []);
      if (defNas.length) {
        st.nasList.unshift(defNas[0]);
      }
      st._airnovaNasV1 = true;
      return true;
    }
    st._airnovaNasV1 = true;
    return false;
  }

  async function syncPortalStateFromServer(initial) {
    if (!window.AIRNOVA_PHP_SESSION) return;
    try {
      const res = await fetch(`api/portal_state.php?t=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.ok) return;
      if (data.rev === 0 || !data.state) {
        // Server has no shared state yet — seed it once with our cleaned live state
        if (initial) {
          await pushPortalStateToServer();
        }
        return;
      }
      if (!initial && data.rev <= _serverStateRev) {
        // Still apply live FreeRADIUS radacct Online/Offline, Framed-IP & MAC updates!
        if (Array.isArray(data.state.customers) && Array.isArray(state.customers)) {
          const liveMap = new Map(data.state.customers.map(c => [String(c.username || "").toLowerCase(), c]));
          let statusChanged = false;
          state.customers.forEach(c => {
            const lc = liveMap.get(String(c.username || "").toLowerCase());
            if (!lc) return;
            if (c.networkStatus !== lc.networkStatus) { c.networkStatus = lc.networkStatus; statusChanged = true; }
            if (lc.framedIp && c.framedIp !== lc.framedIp) { c.framedIp = lc.framedIp; statusChanged = true; }
            if (lc.mac && lc.mac !== "Not Bound" && c.mac !== lc.mac) { c.mac = lc.mac; statusChanged = true; }
          });
          if (statusChanged) {
            const ae = document.activeElement;
            const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName);
            const modalOpen = !!document.querySelector("#modalOverlay.open");
            if (!typing && !modalOpen) renderMain();
          }
        }
        return;
      }
      // Avoid interrupting user while typing in a form/modal on background polls
      if (!initial) {
        const ae = document.activeElement;
        const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName);
        const modalOpen = !!document.querySelector("#modalOverlay.open");
        const inFormView = ["addCustomer", "editCustomer", "bulkCreate", "settings"].includes(state.view);
        if (typing || modalOpen || inFormView) return;
      }
      _serverStateRev = data.rev;
      SHARED_STATE_KEYS.forEach(k => {
        if (data.state[k] !== undefined) state[k] = data.state[k];
      });
      state._demoPurgedV1 = false;
      const purgedServer = purgeDemoData(state);
      let pkgsMigrated = false;
      const hasOldDemoPkgs = Array.isArray(state.packages) && state.packages.some(p => OLD_DEMO_PKG_CODES.has(String(p.code || "")));
      const hasStarter10 = Array.isArray(state.packages) && state.packages.some(p => p.code === "Starter-10");
      if (!data.state._pkgsPostpaidV2 || hasOldDemoPkgs || !hasStarter10) {
        pkgsMigrated = migratePostpaidPackages(state, true);
      }
      let nasMigrated = false;
      if (!data.state._airnovaNasV1 && !state.nasList.some(n => String(n.ip || "").trim() === "192.168.16.1")) {
        state._airnovaNasV1 = false;
        nasMigrated = migrateAirnovaNas(state);
      }
      if (Array.isArray(state.publicNotes)) {
        state.publicNotes = state.publicNotes.filter(n => n.id !== "NOTE-1" && !/Welcome to AirNova ISP Portal/i.test(String(n.title || "")));
      }
      if (typeof enforceRealOnlineStatus === "function") enforceRealOnlineStatus();
      _suppressServerPush = true;
      saveState();
      _suppressServerPush = false;
      if (purgedServer || pkgsMigrated || nasMigrated) {
        await pushPortalStateToServer();
      }
      renderHeader();
      renderSidebar();
      renderMain();
    } catch (_) {}
  }

  let state = loadState();

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const cfg = window.AIRNOVA_CONFIG || {};
        const seed = window.AIRNOVA_SEED_DATA || {};
        if (!parsed.superAdmins || !parsed.superAdmins.length) parsed.superAdmins = deepClone(seed.superAdmins || []);
        if (!parsed.dealers) parsed.dealers = deepClone(seed.dealers || []);
        if (!parsed.subDealers) parsed.subDealers = deepClone(seed.subDealers || []);
        if (!parsed.revealedPasswords) parsed.revealedPasswords = {};
        (parsed.subDealers || []).forEach((sd, idx) => {
          if (!sd.id) sd.id = "SD-" + (idx + 1);
          if (!sd.password) sd.password = "Sub@" + (1234 + idx * 1111);
          if (!sd.parentDealer) sd.parentDealer = (parsed.dealers[0] && parsed.dealers[0].name) || "AirNova Main Dealer";
          if (!sd.phone) sd.phone = "0300-0000000";
          if (!sd.status) sd.status = "Active";
        });
        if (!parsed.invalidLogins) parsed.invalidLogins = deepClone(seed.invalidLogins || []);
        if (!parsed.ipPools) parsed.ipPools = deepClone(seed.ipPools || []);
        if (!parsed.popVlans) parsed.popVlans = deepClone(seed.popVlans || []);
        if (!parsed.staticIps) parsed.staticIps = deepClone(seed.staticIps || []);
        parsed.ipPools.forEach((p, idx) => { if (!p.id) p.id = "POOL-" + (idx + 1); });
        parsed.popVlans.forEach((p, idx) => { if (!p.id) p.id = "POP-" + (idx + 1); });
        parsed.staticIps.forEach((r, idx) => { if (!r.id) r.id = "SIP-" + (idx + 1); });
        if (!parsed.olts) parsed.olts = deepClone(seed.olts || []);
        if (!parsed.onus) parsed.onus = deepClone(seed.onus || []);
        if (!parsed.unconfiguredOnus) parsed.unconfiguredOnus = deepClone(seed.unconfiguredOnus || []);
        if (!parsed.ponPorts) parsed.ponPorts = deepClone(seed.ponPorts || []);
        if (!parsed.superAdminSettings && cfg.superAdminSettings) {
          parsed.superAdminSettings = deepClone(cfg.superAdminSettings);
        }
        if (!parsed.dealerSettings && cfg.dealerSettings) {
          parsed.dealerSettings = deepClone(cfg.dealerSettings);
        }
        if (!parsed.subDealerSettings && cfg.subDealerSettings) {
          parsed.subDealerSettings = deepClone(cfg.subDealerSettings);
        }
        if (!parsed.settingsTab) {
          parsed.settingsTab = { superadmin: "general", dealer: "profile", subdealer: "profile" };
        }
        if (!parsed._menuAccordionV2 || parsed.expandedMenus.dealer === undefined) {
          parsed.expandedMenus = { hrm: false, dealer: false, network: false, olt: false, monitoring: false, customer: false, bulk: false, accounting: false, settings: false };
          parsed._menuAccordionV2 = true;
        }
        purgeDemoData(parsed);
        migratePostpaidPackages(parsed);
        migrateAirnovaNas(parsed);
        // On mobile where header panel switcher is hidden, always show All Panels so mobile & desktop counts match
        if (typeof window !== "undefined" && window.innerWidth <= 768) {
          parsed.activePanel = "ALL";
        }
        return applyPhpSession(parsed);
      }
    } catch (e) {}
    const fresh = buildInitialState();
    fresh._demoPurgedV1 = true;
    fresh._pkgsPostpaidV1 = true;
    fresh._pkgsPostpaidV2 = true;
    fresh._airnovaNasV1 = true;
    fresh.activePanel = "ALL";
    return applyPhpSession(fresh);
  }

  function applyPhpSession(st) {
    if (window.AIRNOVA_PHP_SESSION && window.AIRNOVA_PHP_SESSION.user) {
      const s = window.AIRNOVA_PHP_SESSION;
      st.role = s.uiRole || st.role;
      if (s.user.role === "dealer" || s.user.role === "super_admin") {
        st.dealerBalance = Number(s.user.wallet_balance || st.dealerBalance);
        if (s.user.role === "dealer" && st.dealerSettings) {
          st.dealerSettings.ownerName = s.user.business_name || st.dealerSettings.ownerName;
        }
      } else if (s.user.role === "sub_dealer" && st.subDealerSettings) {
        st.subDealerSettings.shopName = s.user.business_name || st.subDealerSettings.shopName;
      }
    }
    return st;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
    scheduleServerStatePush();
  }

  function applyBrandTheme() {
    document.documentElement.style.setProperty("--an-primary", state.brand.primaryColor || "#5b6be1");
    document.title = `${state.brand.name} — ${state.brand.tagline} Portal`;
  }

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------
  function fmtRs(n) {
    return Number(n || 0).toLocaleString("en-PK");
  }

  function cur(n) {
    return `${state.brand.currency} ${fmtRs(n)}`;
  }

  function nowStr() {
    const d = new Date();
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${String(d.getDate()).padStart(2,"0")}-${months[d.getMonth()]}-${d.getFullYear()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
  }

  function futureExpiry30() {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    const slotMap = { Morning: "09:00", Afternoon: "12:00", Evening: "18:00", Midnight: "00:00" };
    const slot = (state && state.superAdminSettings && state.superAdminSettings.defaultExpirySlot) || "Afternoon";
    return `${String(d.getDate()).padStart(2,"0")} ${months[d.getMonth()]} ${d.getFullYear()} ${slotMap[slot] || "12:00"}`;
  }

  function getActiveSubDealerObj() {
    const sid = (state.subDealerSettings && state.subDealerSettings.activeSubDealerId) || "SD-1";
    return state.subDealers.find(x => x.id === sid) || state.subDealers[0];
  }

  function actorName() {
    if (state.role === "admin") return state.brand.adminName;
    if (state.role === "subdealer") {
      const sd = getActiveSubDealerObj();
      return (state.subDealerSettings && state.subDealerSettings.shopName) || (sd ? sd.name : "Sub-Dealer");
    }
    return (state.dealerSettings && state.dealerSettings.ownerName) || state.brand.dealerName;
  }

  function toast(msg, type) {
    const box = document.getElementById("toastContainer");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast" + (type ? " " + type : "");
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function logActivity(module, action) {
    state.activityLogs.unshift({ time: nowStr(), actor: actorName(), module, action, ip: "182.176.44.10" });
  }

  function logIptvSync(event, customer, detail, status) {
    state.iptvSyncLogs.unshift({ time: nowStr() + ":01", event, customer, detail, status: status || "Success" });
  }

  function getScopedCustomers() {
    if (window.AIRNOVA_AREA_PERMS && window.AIRNOVA_AREA_PERMS.ensureCustomerPanels) {
      window.AIRNOVA_AREA_PERMS.ensureCustomerPanels(state);
    }
    let list = state.customers || [];
    if (state.role === "subdealer") {
      const sd = getActiveSubDealerObj();
      if (sd) list = list.filter(c => c.subDealer === sd.name);
    }
    if (state.activePanel && state.activePanel !== "ALL") {
      const target = String(state.activePanel).toLowerCase();
      list = list.filter(c => String(c.panelName || "Local RADIUS").toLowerCase() === target);
    }
    return list;
  }

  function parseExpiryMs(expStr) {
    if (!expStr || expStr === "-" || expStr === "N/L") return null;
    const d = new Date(String(expStr).replace(/-/g, " "));
    if (!isNaN(d.getTime())) return d.getTime();
    const d2 = new Date(expStr);
    return isNaN(d2.getTime()) ? null : d2.getTime();
  }

  function enforceRealOnlineStatus() {
    const activeNas = (state.nasList || []).filter(n => n.status !== "Offline");
    const hasNas = activeNas.length > 0;
    const nasIps = new Set(activeNas.map(n => String(n.ip || "").trim()).filter(Boolean));
    const nowMs = Date.now();
    const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

    (state.customers || []).forEach(c => {
      // Rule 1: Pending (REGISTERED) users stay strictly in Pending — never auto-expired or online
      if (c.profileStatus === "REGISTERED") {
        c.networkStatus = "Offline";
        if (c.framedIp && c.framedIp !== "-") c.framedIp = "-";
        return;
      }

      // Rule 2: EXPIRED customer shifts to DISABLED exactly 3 days (72h) after expiry
      if (c.profileStatus === "EXPIRED") {
        const expMs = parseExpiryMs(c.expiry);
        if (expMs !== null && (nowMs - expMs) >= THREE_DAYS_MS) {
          c.profileStatus = "DISABLED";
          c.networkStatus = "Offline";
          c.framedIp = "-";
          c.activity = c.activity || [];
          if (!c.activity.some(a => String(a.action || "").includes("3 days after expiry"))) {
            c.activity.unshift({
              date: nowStr(),
              by: "System Auto-Rule",
              action: "Auto-shifted from EXPIRED to DISABLED (3 days after expiry)"
            });
          }
        }
      }

      if (!hasNas) {
        if (c.networkStatus !== "Offline") c.networkStatus = "Offline";
        if (c.framedIp && c.framedIp !== "-") c.framedIp = "-";
      } else if (c.networkStatus === "Online" && c.nas && c.nas !== "Unassigned") {
        // If customer's assigned NAS IP no longer exists in active NAS list, mark Offline
        const ipMatch = String(c.nas).match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/);
        if (ipMatch && !nasIps.has(ipMatch[1])) {
          c.networkStatus = "Offline";
          c.framedIp = "-";
        }
      }
    });
  }

  function getStats() {
    enforceRealOnlineStatus();
    const c = getScopedCustomers();
    return {
      total: c.filter(x => x.profileStatus !== "REGISTERED").length,
      active: c.filter(x => x.profileStatus === "ACTIVE").length,
      online: c.filter(x => x.profileStatus !== "REGISTERED" && x.networkStatus === "Online").length,
      offline: c.filter(x => x.profileStatus !== "REGISTERED" && x.networkStatus === "Offline").length,
      expired: c.filter(x => x.profileStatus === "EXPIRED").length,
      expiringSoon: c.filter(x => x.profileStatus === "ACTIVE" && x.expirySoon).length,
      pending: c.filter(x => x.profileStatus === "REGISTERED").length,
      disabled: c.filter(x => x.profileStatus === "DISABLED").length,
      iptvActive: c.filter(x => x.iptv && x.iptv.status === "ACTIVE").length,
      iptvStreams: c.reduce((s, x) => s + (x.iptv ? x.iptv.activeStreams || 0 : 0), 0)
    };
  }

  function statusBadge(st) {
    if (st === "ACTIVE") return `<span class="badge badge-active">ACTIVE</span>`;
    if (st === "REGISTERED") return `<span class="badge badge-registered">REGISTERED</span>`;
    if (st === "EXPIRED") return `<span class="badge badge-expired">EXPIRED</span>`;
    return `<span class="badge badge-disabled">${st}</span>`;
  }

  function iptvBadge(iptv) {
    if (!iptv || !iptv.enabled) return `<span class="badge badge-disabled">No IPTV</span>`;
    if (iptv.status === "ACTIVE") return `<span class="badge badge-info">TV Active (${iptv.screens}S)</span>`;
    if (iptv.status === "EXPIRED") return `<span class="badge badge-expired">TV Expired</span>`;
    return `<span class="badge badge-warning">TV ${iptv.status}</span>`;
  }

  // ---------------------------------------------------------------------------
  // Header & Sidebar
  // ---------------------------------------------------------------------------
  function renderHeader() {
    applyBrandTheme();
    document.getElementById("brandNameEl").textContent = state.brand.name;
    document.getElementById("brandTaglineEl").textContent = state.brand.tagline;
    const sd = getActiveSubDealerObj();
    const balVal = state.role === "subdealer" && sd ? sd.balance : state.dealerBalance;
    document.getElementById("headerBalance").textContent = cur(balVal);
    document.getElementById("userDisplayName").textContent = actorName();
    const roleLabel = state.role === "admin" ? "Super Admin" : state.role === "subdealer" ? "Sub-Dealer" : "Dealer";
    document.getElementById("userRoleLabel").textContent = roleLabel;
    document.getElementById("userAvatar").textContent = actorName().split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase();
    const bAdmin = document.getElementById("roleAdminBtn");
    const bDealer = document.getElementById("roleDealerBtn");
    const bSub = document.getElementById("roleSubDealerBtn");
    if (bAdmin) bAdmin.className = state.role === "admin" ? "active" : "";
    if (bDealer) bDealer.className = state.role === "dealer" ? "active" : "";
    if (bSub) bSub.className = state.role === "subdealer" ? "active" : "";
    document.getElementById("appVerEl").textContent = (window.AIRNOVA_CONFIG && window.AIRNOVA_CONFIG.appVersion) || state.brand.appVersion;
    const hpn = document.getElementById("headerPanelNav");
    if (hpn && window.AIRNOVA_AREA_PERMS) {
      hpn.innerHTML = window.AIRNOVA_AREA_PERMS.renderHeaderPanelNav(state);
    }
  }

  function renderSidebar() {
    const nav = document.getElementById("sidebarNav");
    const menuIcon = `<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>`;
    const gearIcon = `<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`;
    const chev = (open) => `<span style="font-size:11px;opacity:0.7;">${open ? "▾" : "▸"}</span>`;
    const isSub = state.role === "subdealer";
    const ds = state.dealerSettings || {};

    let html = `
      <button onclick="AN.navigate('dashboard')" class="nav-btn ${state.view === "dashboard" ? "active" : ""}">
        <span class="nav-btn-left">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
          Dashboard
        </span>
      </button>

      ${!isSub ? `
        <button onclick="AN.toggleMenu('hrm')" class="nav-btn ${state.view === "hrm" ? "active" : ""}">
          <span class="nav-btn-left">${menuIcon} HRM</span>
          ${chev(state.expandedMenus.hrm)}
        </button>
        ${state.expandedMenus.hrm ? `
          <div class="sub-nav">
            <button onclick="AN.navigate('hrm')" class="${state.view === "hrm" ? "active" : ""}">Staff & Recovery Team</button>
            <button onclick="AN.openModal('addStaff')">+ Add Staff Member</button>
          </div>` : ""}

        <!-- DEALER & SUB-DEALER -->
        <button onclick="AN.toggleMenu('dealer')" class="nav-btn ${["dealers","subdealers"].includes(state.view) ? "active" : ""}">
          <span class="nav-btn-left">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            Dealer
          </span>
          ${chev(state.expandedMenus.dealer)}
        </button>
        ${state.expandedMenus.dealer ? `
          <div class="sub-nav">
            <button onclick="AN.navigate('dealers')" class="${state.view === "dealers" ? "active" : ""}">${state.role === "admin" ? "All Dealers" : "My Dealer Account"}</button>
            <button onclick="AN.navigate('subdealers')" class="${state.view === "subdealers" ? "active" : ""}">Sub-Dealers</button>
          </div>` : ""}

        <!-- NETWORK -->
        <button onclick="AN.toggleMenu('network')" class="nav-btn ${["nas","netIpPools","netPopVlans","netStaticIps"].includes(state.view) ? "active" : ""}">
          <span class="nav-btn-left">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2"/></svg>
            Network
          </span>
          ${chev(state.expandedMenus.network)}
        </button>
        ${state.expandedMenus.network ? `
          <div class="sub-nav">
            <button onclick="AN.navigate('nas')" class="${state.view === "nas" ? "active" : ""}">NAS Routers</button>
            <button onclick="AN.navigate('netIpPools')" class="${state.view === "netIpPools" ? "active" : ""}">IP Pools & Subnets</button>
            <button onclick="AN.navigate('netPopVlans')" class="${state.view === "netPopVlans" ? "active" : ""}">VLANs & POP Areas</button>
            <button onclick="AN.navigate('netStaticIps')" class="${state.view === "netStaticIps" ? "active" : ""}">Static IP Assignments</button>
          </div>` : ""}

        <!-- OLT & ONU -->
        <button onclick="AN.toggleMenu('olt')" class="nav-btn ${["oltDevices","oltOnus","oltUnconfigured","oltPonPorts"].includes(state.view) ? "active" : ""}">
          <span class="nav-btn-left">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"/></svg>
            OLT & ONU
          </span>
          ${chev(state.expandedMenus.olt)}
        </button>
        ${state.expandedMenus.olt ? `
          <div class="sub-nav">
            <button onclick="AN.navigate('oltDevices')" class="${state.view === "oltDevices" ? "active" : ""}">OLT Devices (GPON / EPON)</button>
            <button onclick="AN.navigate('oltOnus')" class="${state.view === "oltOnus" ? "active" : ""}">ONU / ONT Optical List</button>
            <button onclick="AN.navigate('oltUnconfigured')" class="${state.view === "oltUnconfigured" ? "active" : ""}">Unconfigured ONUs (${(state.unconfiguredOnus || []).length})</button>
            <button onclick="AN.navigate('oltPonPorts')" class="${state.view === "oltPonPorts" ? "active" : ""}">PON Ports & Splitters</button>
          </div>` : ""}

        <!-- MONITORING -->
        <button onclick="AN.toggleMenu('monitoring')" class="nav-btn ${["monTraffic","monHealth","monOptical","monRadius","alertsBackup"].includes(state.view) ? "active" : ""}">
          <span class="nav-btn-left">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
            Monitoring
          </span>
          ${chev(state.expandedMenus.monitoring)}
        </button>
        ${state.expandedMenus.monitoring ? `
          <div class="sub-nav">
            <button onclick="AN.navigate('monTraffic')" class="${state.view === "monTraffic" ? "active" : ""}">Live Traffic & Bandwidth</button>
            <button onclick="AN.navigate('monHealth')" class="${state.view === "monHealth" ? "active" : ""}">NAS & OLT Health</button>
            <button onclick="AN.navigate('monOptical')" class="${state.view === "monOptical" ? "active" : ""}">Optical Signal Alerts (LOS)</button>
            <button onclick="AN.navigate('monRadius')" class="${state.view === "monRadius" ? "active" : ""}">RADIUS & IPTV Monitor</button>
            <button onclick="AN.navigate('alertsBackup')" class="${state.view === "alertsBackup" ? "active" : ""}">WhatsApp/Email Alerts &amp; Backup</button>
          </div>` : ""}
      ` : ""}

      <button onclick="AN.toggleMenu('customer')" class="nav-btn ${["netPanels","createCustomer","customers","profile","invalidLogins","connectionDetails","distributionReport"].includes(state.view) ? "active" : ""}">
        <span class="nav-btn-left">${menuIcon} Customer</span>
        ${chev(state.expandedMenus.customer)}
      </button>
      ${state.expandedMenus.customer ? `
        <div class="sub-nav">
          ${!isSub ? `<button onclick="AN.navigate('netPanels')" class="${state.view === "netPanels" ? "active" : ""}">ISP Panels (${(state.ispPanels || []).length})</button>` : ""}
          ${(!isSub || ds.subCanCreateCustomers) ? `<button onclick="AN.navigate('createCustomer')" class="${state.view === "createCustomer" ? "active" : ""}">Create Customer</button>` : ""}
          <button onclick="AN.quickFilter('All Customers')" class="${state.view === "customers" && state.filters.reportType === "All Customers" ? "active" : ""}">All Customers</button>
          <button onclick="AN.quickFilter('Online')" class="${state.view === "customers" && state.filters.reportType === "Online" ? "active" : ""}">Online Customers (Radius)</button>
          <button onclick="AN.quickFilter('Expired')" class="${state.view === "customers" && state.filters.reportType === "Expired" ? "active" : ""}">Expired Customers</button>
          <button onclick="AN.quickFilter('Registered')" class="${state.view === "customers" && state.filters.reportType === "Registered" ? "active" : ""}">Pending Customers</button>
          <button onclick="AN.quickFilter('Disabled')" class="${state.view === "customers" && state.filters.reportType === "Disabled" ? "active" : ""}">Disabled Customers</button>
          <button onclick="AN.navigate('invalidLogins')" class="${state.view === "invalidLogins" ? "active" : ""}">Invalid Logins</button>
          <button onclick="AN.navigate('connectionDetails')" class="${state.view === "connectionDetails" ? "active" : ""}">Connection Details</button>
          <button onclick="AN.navigate('distributionReport')" class="${state.view === "distributionReport" ? "active" : ""}">Distribution Report</button>
        </div>` : ""}

      ${(!isSub || ds.subCanBulkOperations) ? `
        <button onclick="AN.toggleMenu('bulk')" class="nav-btn ${state.view === "bulk" ? "active" : ""}">
          <span class="nav-btn-left">${menuIcon} Bulk Operations</span>
          ${chev(state.expandedMenus.bulk)}
        </button>
        ${state.expandedMenus.bulk ? `
          <div class="sub-nav">
            <button onclick="AN.navigate('bulk')" class="${state.view === "bulk" ? "active" : ""}">Bulk Renew & IPTV Sync</button>
            <button onclick="AN.openModal('bulkCreate')">Bulk Customer Creation</button>
          </div>` : ""}
      ` : ""}

      <button onclick="AN.toggleMenu('accounting')" class="nav-btn ${state.view === "accounting" ? "active" : ""}">
        <span class="nav-btn-left">${menuIcon} Accounting</span>
        ${chev(state.expandedMenus.accounting)}
      </button>
      ${state.expandedMenus.accounting ? `
        <div class="sub-nav">
          <button onclick="AN.navigate('accounting')" class="${state.view === "accounting" ? "active" : ""}">Wallet Ledger & Sales</button>
          ${!isSub ? `<button onclick="AN.openModal('deposit')">+ Add Wallet Deposit</button>` : ""}
        </div>` : ""}

      <button onclick="AN.navigate('areaManagement')" class="nav-btn ${state.view === "areaManagement" ? "active" : ""}">
        <span class="nav-btn-left">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          Area Management
        </span>
      </button>

      <button onclick="AN.navigate('logs')" class="nav-btn ${state.view === "logs" ? "active" : ""}">
        <span class="nav-btn-left">${menuIcon} Activity Logs</span>
      </button>

      <!-- 3-Tier Settings Menu (Includes Super Admin Accounts, IPTV Link & Alerts/Backup) -->
      <div class="nav-section-label">Settings (3-Tier)</div>
      <button onclick="AN.toggleMenu('settings')" class="nav-btn ${["settingsSuperAdmin","settingsDealer","settingsSubDealer","superadmins","iptv","alertsBackup","whatsappAutomation"].includes(state.view) ? "active" : ""}">
        <span class="nav-btn-left">${gearIcon} System Settings</span>
        ${chev(state.expandedMenus.settings)}
      </button>
      ${state.expandedMenus.settings ? `
        <div class="sub-nav">
          ${state.role === "admin" ? `<button onclick="AN.navigate('settingsSuperAdmin')" class="${state.view === "settingsSuperAdmin" ? "active" : ""}">1. Super Admin Settings</button>` : ""}
          ${(state.role === "admin" || state.role === "dealer") ? `<button onclick="AN.navigate('settingsDealer')" class="${state.view === "settingsDealer" ? "active" : ""}">2. Dealer Settings</button>` : ""}
          <button onclick="AN.navigate('settingsSubDealer')" class="${state.view === "settingsSubDealer" ? "active" : ""}">3. Sub-Dealer Settings</button>
          ${state.role === "admin" ? `<button onclick="AN.navigate('superadmins')" class="${state.view === "superadmins" ? "active" : ""}">4. Super Admin Accounts (${(state.superAdmins || []).length})</button>` : ""}
          <button onclick="AN.navigate('iptv')" class="${state.view === "iptv" ? "active" : ""}">5. IPTV Server Link &amp; Auto-Sync</button>
          ${!isSub ? `<button onclick="AN.navigate('alertsBackup')" class="${state.view === "alertsBackup" ? "active" : ""}">6. Alerts &amp; Daily Email Backup</button>` : ""}
          ${!isSub ? `<button onclick="AN.navigate('whatsappAutomation')" class="${state.view === "whatsappAutomation" ? "active" : ""}">7. WhatsApp Expiry &amp; Delivery Report</button>` : ""}
        </div>` : ""}

      <a href="customer-app/" target="_blank" rel="noopener" class="nav-btn" style="text-decoration:none;margin-top:6px;background:rgba(16,185,129,0.14);color:#a7f3d0;border:1px solid rgba(16,185,129,0.32);">
        <span class="nav-btn-left">📱 Customer WiFi App</span>
        <span style="font-size:11px;opacity:0.85;">↗</span>
      </a>
      <a href="customer-app/AirNova-WiFi-App.apk" download="AirNova-WiFi-App.apk" class="nav-btn" style="text-decoration:none;margin-top:4px;background:rgba(59,130,246,0.14);color:#bfdbfe;border:1px solid rgba(59,130,246,0.32);">
        <span class="nav-btn-left">📲 Download Android APK</span>
        <span style="font-size:11px;opacity:0.85;">↓</span>
      </a>
    `;

    if (state.role === "admin") {
      html += `
        <div class="nav-section-label">ISP Super Admin</div>
        <button onclick="AN.navigate('packages')" class="nav-btn ${state.view === "packages" ? "active" : ""}">
          <span class="nav-btn-left">${menuIcon} Packages & Bundles</span>
        </button>
      `;
    }

    nav.innerHTML = html;
  }

  // ---------------------------------------------------------------------------
  // Views
  // ---------------------------------------------------------------------------
  function viewDashboard() {
    const s = getStats();
    const kpis = [
      { cls: "kpi-total", label: "TOTAL", val: s.total, f: "All Customers" },
      { cls: "kpi-active", label: "ACTIVE", val: s.active, f: "Active" },
      { cls: "kpi-online", label: "ONLINE", val: s.online, f: "Online" },
      { cls: "kpi-offline", label: "OFFLINE", val: s.offline, f: "Offline" },
      { cls: "kpi-expired", label: "EXPIRED", val: s.expired, f: "Expired" },
      { cls: "kpi-soon", label: "EXPIRING SOON", val: s.expiringSoon, f: "Expiring Soon" },
      { cls: "kpi-pending", label: "PENDING", val: s.pending, f: "Registered" },
      { cls: "kpi-disabled", label: "DISABLED", val: s.disabled, f: "Disabled" }
    ];

    const ap = state.activePanel && state.activePanel !== "ALL" ? state.activePanel : null;
    const panelObj = ap ? (state.ispPanels || []).find(p => p.name === ap) : null;

    return `
      ${ap ? `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;margin-bottom:14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="badge badge-active" style="font-size:12px;">● Active Panel</span>
            <strong style="font-size:14px;color:#0f172a;">${ap}</strong>
            <span style="font-size:12px;color:#475569;">(Saray Active, Online, Offline, Expired, Pending users sirf is panel ke show ho rahe hain)</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${panelObj ? `<button type="button" onclick="AN.openModal('syncIspPanel', ${panelObj.id})" class="btn btn-xs btn-success">⟳ Sync RADIUS</button>` : ""}
            ${panelObj ? `<a href="${panelObj.url}" target="_blank" rel="noopener noreferrer" class="btn btn-xs btn-primary">Open Portal ↗</a>` : ""}
            <button type="button" onclick="AN.selectActivePanel('ALL', true)" class="btn btn-xs btn-outline">Show All Panels</button>
          </div>
        </div>
      ` : ""}
      <section class="panel">
        <div class="panel-header">
          <h1>CUSTOMER STATISTICS ${ap ? `— ${ap.toUpperCase()}` : "(ALL PANELS)"}</h1>
          <span style="font-size:11.5px;color:#cbd5e1;">Click any box to filter customers</span>
        </div>
        <div class="panel-body">
          <div class="kpi-grid">
            ${kpis.map(k => `
              <button onclick="AN.quickFilter('${k.f}')" class="kpi-card ${k.cls}">
                <div class="kpi-label">${k.label}</div>
                <div class="kpi-value">${k.val}</div>
              </button>
            `).join("")}
          </div>
          <div class="iptv-strip">
            <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;">
              <strong style="display:inline-flex;align-items:center;gap:6px;">
                <span style="width:8px;height:8px;border-radius:50%;background:#22c55e;"></span>
                IPTV Bridge: ${state.iptvConfig.apiStatus} (${state.iptvConfig.latencyMs}ms)
              </strong>
              <span>Active IPTV Accounts: <strong>${s.iptvActive}</strong></span>
              <span>Active Streams: <strong style="color:#16a34a;">${s.iptvStreams}</strong></span>
              <span>Auto-Sync: <strong style="color:var(--an-primary);">${state.iptvConfig.autoCreateOnRecharge ? "RADIUS ↔ IPTV Enabled" : "Manual"}</strong></span>
            </div>
            <button onclick="AN.navigate('iptv')" class="btn btn-sm btn-outline">Open IPTV Hub →</button>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-header">
          <h2>PAYMENT AND SALES GRAPH</h2>
          <button onclick="AN.loadChart('paymentSales')" class="btn btn-sm btn-primary">${state.chartsLoaded.paymentSales ? "Refresh Charts" : "Load Charts"}</button>
        </div>
        <div class="panel-body">
          ${state.chartsLoaded.paymentSales
            ? `<div class="table-wrap"><canvas id="paymentSalesCanvas" height="220" style="width:100%;min-width:440px;"></canvas></div>`
            : `<p style="color:var(--an-muted);padding:8px 0;">Click <strong>Load Charts</strong> button to load this report</p>`
          }
        </div>
      </section>

      <div class="two-col">
        <section class="panel">
          <div class="panel-header">
            <h2>PAYMENT</h2>
            <button onclick="AN.loadChart('paymentData')" class="btn btn-sm btn-primary">Load Data</button>
          </div>
          <div>
            <div class="stat-row"><span>Today</span><span class="stat-num" style="color:#0284c7;">${state.chartsLoaded.paymentData ? cur(43000) : "0"}</span></div>
            <div class="stat-row"><span>Current Week</span><span class="stat-num" style="color:#0284c7;">${state.chartsLoaded.paymentData ? cur(184500) : "0"}</span></div>
            <div class="stat-row"><span>Current Month</span><span class="stat-num" style="color:#0284c7;">${state.chartsLoaded.paymentData ? cur(742800) : "0"}</span></div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>SALE</h2>
            <button onclick="AN.loadChart('saleData')" class="btn btn-sm btn-primary">Load Data</button>
          </div>
          <div>
            <div class="stat-row"><span>Today</span><span class="stat-num" style="color:#16a34a;">${state.chartsLoaded.saleData ? cur(51200) : "0"}</span></div>
            <div class="stat-row"><span>Current Week</span><span class="stat-num" style="color:#16a34a;">${state.chartsLoaded.saleData ? cur(219400) : "0"}</span></div>
            <div class="stat-row"><span>Current Month</span><span class="stat-num" style="color:#16a34a;">${state.chartsLoaded.saleData ? cur(865600) : "0"}</span></div>
          </div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h2>SALES REVENUE CHART</h2>
          <button onclick="AN.loadChart('revenue')" class="btn btn-sm btn-primary">${state.chartsLoaded.revenue ? "Refresh Charts" : "Load Charts"}</button>
        </div>
        <div class="panel-body">
          ${state.chartsLoaded.revenue
            ? `<div class="table-wrap"><canvas id="revenueCanvas" height="210" style="width:100%;min-width:440px;"></canvas></div>`
            : `<p style="color:var(--an-muted);padding:8px 0;">Click <strong>Load Charts</strong> button to load package & IPTV revenue breakdown</p>`
          }
        </div>
      </section>
    `;
  }

  function drawPaymentSalesChart() {
    const canvas = document.getElementById("paymentSalesCanvas");
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(canvas.getBoundingClientRect().width, 440);
    const h = 220;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const labels = ["25 Dec","26 Dec","27 Dec","28 Dec","29 Dec","30 Dec","31 Dec"];
    const pay = [28, 34, 24, 41, 37, 45, 43];
    const sale = [32, 39, 30, 48, 42, 54, 51];
    const maxV = 60, padL = 48, padR = 20, padT = 28, padB = 32;
    const plotW = w - padL - padR, plotH = h - padT - padB;

    ctx.clearRect(0, 0, w, h);
    ctx.font = "12px sans-serif";
    for (let i = 0; i <= 4; i++) {
      const v = (maxV / 4) * i;
      const y = padT + plotH - (v / maxV) * plotH;
      ctx.strokeStyle = "#e2e8f0"; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillStyle = "#64748b"; ctx.textAlign = "right"; ctx.fillText(v + "k", padL - 8, y + 4);
    }

    const gw = plotW / labels.length;
    const bw = Math.min(22, gw * 0.28);
    labels.forEach((lbl, i) => {
      const cx = padL + gw * i + gw / 2;
      const h1 = (pay[i] / maxV) * plotH;
      const h2 = (sale[i] / maxV) * plotH;
      ctx.fillStyle = "#0ea5e9"; ctx.fillRect(cx - bw - 2, padT + plotH - h1, bw, h1);
      ctx.fillStyle = "#22c55e"; ctx.fillRect(cx + 2, padT + plotH - h2, bw, h2);
      ctx.fillStyle = "#64748b"; ctx.textAlign = "center"; ctx.fillText(lbl, cx, h - 10);
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#0ea5e9"; ctx.fillRect(padL, 6, 12, 10);
    ctx.fillStyle = "#1e293b"; ctx.fillText("Payments", padL + 18, 15);
    ctx.fillStyle = "#22c55e"; ctx.fillRect(padL + 100, 6, 12, 10);
    ctx.fillStyle = "#1e293b"; ctx.fillText("Sales (RADIUS + IPTV)", padL + 118, 15);
  }

  function drawRevenueChart() {
    const canvas = document.getElementById("revenueCanvas");
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(canvas.getBoundingClientRect().width, 440);
    const h = 210;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const items = [
      { name: "DIS-12Mb-True (+IPTV)", rev: 295, color: "#5b6be1" },
      { name: "DIS-15Mb-True (+IPTV)", rev: 242, color: "#0ea5e9" },
      { name: "DIS-25Mb-Pro (+Sports)", rev: 168, color: "#22c55e" },
      { name: "DIS-50Mb-Ultra (+4K)", rev: 112, color: "#f59e0b" },
      { name: "NET-20Mb-Only", rev: 48, color: "#64748b" }
    ];
    const maxV = 320, padL = 175, padR = 70, padT = 14, padB = 14;
    const rowH = (h - padT - padB) / items.length;
    ctx.clearRect(0, 0, w, h);
    ctx.font = "12px sans-serif";
    items.forEach((it, i) => {
      const y = padT + i * rowH;
      const maxW = w - padL - padR;
      const bw = (it.rev / maxV) * maxW;
      ctx.fillStyle = "#1e293b"; ctx.textAlign = "right"; ctx.fillText(it.name, padL - 12, y + rowH / 2 + 4);
      ctx.fillStyle = "#f1f5f9"; ctx.fillRect(padL, y + 7, maxW, rowH - 14);
      ctx.fillStyle = it.color; ctx.fillRect(padL, y + 7, bw, rowH - 14);
      ctx.fillStyle = "#475569"; ctx.textAlign = "left"; ctx.fillText(`${state.brand.currency} ${it.rev}k`, padL + bw + 8, y + rowH / 2 + 4);
    });
  }

  function getFilteredCustomers() {
    const f = state.filters;
    return getScopedCustomers().filter(c => {
      if (f.reportType === "All Customers" && c.profileStatus === "REGISTERED") return false;
      if (f.reportType === "Active" && c.profileStatus !== "ACTIVE") return false;
      if (f.reportType === "Online" && (c.profileStatus === "REGISTERED" || c.networkStatus !== "Online")) return false;
      if (f.reportType === "Offline" && (c.profileStatus === "REGISTERED" || c.networkStatus !== "Offline")) return false;
      if (f.reportType === "Expired" && c.profileStatus !== "EXPIRED") return false;
      if (f.reportType === "Expiring Soon" && !(c.profileStatus === "ACTIVE" && c.expirySoon)) return false;
      if (f.reportType === "Registered" && c.profileStatus !== "REGISTERED") return false;
      if (f.reportType === "Disabled" && c.profileStatus !== "DISABLED") return false;
      if (f.reportType === "IPTV Bundled" && !(c.iptv && c.iptv.enabled)) return false;
      if (f.pkg !== "All" && c.pkg !== f.pkg) return false;
      if (f.subDealer !== "All" && c.subDealer !== f.subDealer) return false;
      const cs = f.colSearch;
      if (cs.username && !c.username.toLowerCase().includes(cs.username.toLowerCase())) return false;
      if (cs.name && !c.name.toLowerCase().includes(cs.name.toLowerCase())) return false;
      if (cs.network && !c.networkStatus.toLowerCase().includes(cs.network.toLowerCase())) return false;
      if (cs.status && !c.profileStatus.toLowerCase().includes(cs.status.toLowerCase())) return false;
      if (cs.pkg && !(c.pkg || "").toLowerCase().includes(cs.pkg.toLowerCase())) return false;
      if (cs.address && !c.address.toLowerCase().includes(cs.address.toLowerCase())) return false;
      if (cs.city && !c.city.toLowerCase().includes(cs.city.toLowerCase())) return false;
      if (cs.mobile && !c.mobile.toLowerCase().includes(cs.mobile.toLowerCase())) return false;
      if (cs.cnic && !c.cnic.toLowerCase().includes(cs.cnic.toLowerCase())) return false;
      return true;
    });
  }

  function viewCustomers() {
    const scopedAll = getScopedCustomers();
    const rows = getFilteredCustomers();
    const f = state.filters;
    const allSel = rows.length > 0 && rows.every(r => state.selectedIds.includes(r.id));
    const AP = window.AIRNOVA_AREA_PERMS;
    const apName = state.activePanel && state.activePanel !== "ALL" ? state.activePanel : null;

    return `
      <section class="panel">
        <div class="panel-header">
          <h1 style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>ALL CUSTOMERS</span>
            ${apName ? `${AP && AP.renderPanelLogo ? AP.renderPanelLogo(apName, state, { showFullName: true }) : `<span class="badge badge-active">${apName}</span>`}` : `<span class="badge badge-info" style="font-size:11px;">All Panels</span>`}
          </h1>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${apName ? `<button onclick="AN.selectActivePanel('ALL', false)" class="btn btn-sm btn-outline">Show All Panels</button>` : ""}
            <button onclick="AN.downloadCSV()" class="btn btn-sm btn-warning">Download CSV</button>
          </div>
        </div>
        <div class="panel-body" style="border-bottom:1px solid var(--an-border);">
          <div class="four-col" style="margin-bottom:12px;">
            <div>
              <label class="form-label">ISP Panel (Separate Data):</label>
              <select class="form-ctrl" onchange="AN.selectActivePanel(this.value, false)" style="font-weight:600;border-color:#0284c7;">
                <option value="ALL" ${(!apName) ? "selected" : ""}>All Panels (Combined)</option>
                ${Array.from(new Set(["Local RADIUS", ...(state.ispPanels || []).map(p => p.name)])).map(pn =>
                  `<option value="${pn.replace(/"/g, "&quot;")}" ${apName === pn ? "selected" : ""}>${pn}</option>`
                ).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Report Type:</label>
              <select class="form-ctrl" onchange="AN.setFilter('reportType', this.value)">
                ${["All Customers","Active","Online","Offline","Expired","Expiring Soon","Registered","Disabled","IPTV Bundled"].map(o =>
                  `<option value="${o}" ${f.reportType === o ? "selected" : ""}>${o}</option>`
                ).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Package:</label>
              <select class="form-ctrl" onchange="AN.setFilter('pkg', this.value)">
                <option value="All">All</option>
                ${state.packages.map(p => `<option value="${p.code}" ${f.pkg === p.code ? "selected" : ""}>${p.code}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Sub-Dealer:</label>
              <select class="form-ctrl" onchange="AN.setFilter('subDealer', this.value)">
                <option value="All">All</option>
                <option value="Direct (Main Dealer)" ${f.subDealer === "Direct (Main Dealer)" ? "selected" : ""}>Direct (Main Dealer)</option>
                ${state.subDealers.map(sd => `<option value="${sd.name}" ${f.subDealer === sd.name ? "selected" : ""}>${sd.name}</option>`).join("")}
              </select>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px;margin-bottom:14px;">
            <span style="font-size:12.5px;color:var(--an-muted);">Activation Date:</span>
            <input type="date" class="form-ctrl" style="width:170px;" value="${f.activationDate}" onchange="AN.setFilter('activationDate', this.value)" />
            <button onclick="AN.reloadReport()" class="btn btn-dark">Load Report</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
              <button onclick="AN.openModal('bulkCreate')" class="btn btn-sm btn-warning">Bulk Customer Creation</button>
              <button onclick="AN.navigate('createCustomer')" class="btn btn-sm btn-primary">+ Add Customer</button>
              <label style="display:inline-flex;align-items:center;gap:5px;font-size:12.5px;cursor:pointer;margin-left:4px;">
                <input type="checkbox" ${allSel ? "checked" : ""} onchange="AN.toggleSelectAll(this.checked)" /> Select All
              </label>
              <button onclick="AN.bulkStatus('ACTIVE')" class="btn btn-sm btn-dark">Activate</button>
              <button onclick="AN.bulkStatus('DISABLED')" class="btn btn-sm btn-dark">Inactivate</button>
              <button onclick="AN.exportFilteredCustomersExcel()" class="btn btn-sm btn-success">Export Excel</button>
              ${state.role === "admin" ? `<button onclick="AN.openCopyMoveModal(null)" class="btn btn-sm btn-primary" title="Copy or Move selected customers (Dealer ↔ Sub-Dealer / Panel ↔ Panel) — Super Admin Only">⇄ Copy / Move</button>` : ""}
              <button onclick="AN.bulkDeleteCustomers()" class="btn btn-sm btn-danger">Delete</button>
            </div>
            <div style="font-size:12px;color:var(--an-muted);">1-${rows.length} of ${scopedAll.length} records${apName ? ` (${apName})` : ""}</div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table" style="min-width:1200px;">
            <thead>
              <tr>
                <th style="width:28px;"></th>
                <th style="width:42px;">Sr.#</th>
                <th style="width:28px;"></th>
                <th style="width:110px;">Panel / Action</th>
                <th>Balance</th>
                <th>Username</th>
                <th>Name</th>
                <th>Network</th>
                <th>Profile Status</th>
                <th>Package</th>
                <th>Expiry</th>
                <th>IPTV Link</th>
                <th>Address</th>
                <th>City</th>
                <th>Mobile No.</th>
                <th>CNIC No.</th>
              </tr>
              <tr>
                <th colspan="5"></th>
                <th><input class="col-search" value="${f.colSearch.username}" oninput="AN.colSearch('username', this.value)" /></th>
                <th><input class="col-search" value="${f.colSearch.name}" oninput="AN.colSearch('name', this.value)" /></th>
                <th><input class="col-search" value="${f.colSearch.network}" oninput="AN.colSearch('network', this.value)" /></th>
                <th><input class="col-search" value="${f.colSearch.status}" oninput="AN.colSearch('status', this.value)" /></th>
                <th><input class="col-search" value="${f.colSearch.pkg}" oninput="AN.colSearch('pkg', this.value)" /></th>
                <th></th>
                <th></th>
                <th><input class="col-search" value="${f.colSearch.address}" oninput="AN.colSearch('address', this.value)" /></th>
                <th><input class="col-search" value="${f.colSearch.city}" oninput="AN.colSearch('city', this.value)" /></th>
                <th><input class="col-search" value="${f.colSearch.mobile}" oninput="AN.colSearch('mobile', this.value)" /></th>
                <th><input class="col-search" value="${f.colSearch.cnic}" oninput="AN.colSearch('cnic', this.value)" /></th>
              </tr>
            </thead>
            <tbody>
              ${rows.length === 0 ? `<tr><td colspan="16" style="text-align:center;padding:28px;color:var(--an-muted);">No matching customers found${apName ? ` in ${apName}` : ""}.</td></tr>` : rows.map((c, idx) => {
                const open = !!state.expandedRows[c.id];
                const expBadge = c.profileStatus === "EXPIRED" ? "badge-expired" : c.expirySoon ? "badge-warning" : "badge-active";
                const panelLogoHtml = AP && AP.renderPanelLogo
                  ? AP.renderPanelLogo(c.panelName || "Local RADIUS", state, { compact: true, clickable: true })
                  : `<span class="badge badge-info">${c.panelName || "Local"}</span>`;
                return `
                  <tr>
                    <td><button onclick="AN.toggleRow(${c.id})" style="border:none;background:transparent;cursor:pointer;font-weight:700;color:var(--an-muted);">${open ? "▾" : "▸"}</button></td>
                    <td>${idx + 1}</td>
                    <td><input type="checkbox" ${state.selectedIds.includes(c.id) ? "checked" : ""} onchange="AN.toggleSelect(${c.id}, this.checked)" /></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:4px;">
                        ${panelLogoHtml}
                        <button onclick="AN.openModal('changePackage', ${c.id})" class="btn btn-xs btn-warning" title="Change Package">
                          <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>
                        </button>
                      </div>
                    </td>
                    <td style="font-weight:600;color:${c.balance < 0 ? "#dc2645" : "inherit"};">${fmtRs(c.balance)}</td>
                    <td><button onclick="AN.navigate('profile', ${c.id})" class="badge badge-user">${c.username}</button></td>
                    <td style="font-weight:500;">${c.name}</td>
                    <td style="color:${c.networkStatus === "Online" ? "#16a34a" : "var(--an-muted)"};font-weight:600;">${c.networkStatus}</td>
                    <td>${statusBadge(c.profileStatus)}</td>
                    <td>
                      <div>${c.pkg || "—"}</div>
                      ${c.scheduledPkg ? `<div style="margin-top:2px;"><span class="badge badge-warning" style="font-size:10px;">Next: ${c.scheduledPkg}</span></div>` : ""}
                    </td>
                    <td>${c.expiry ? `<span class="badge ${expBadge}">${c.expiry}</span>` : "—"}</td>
                    <td>${iptvBadge(c.iptv)}</td>
                    <td style="max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${c.address}">${c.address}</td>
                    <td>${c.city}</td>
                    <td style="white-space:nowrap;">${c.mobile}</td>
                    <td style="white-space:nowrap;">${c.cnic}</td>
                  </tr>
                  ${open ? `
                    <tr style="background:#f8fafc;">
                      <td colspan="16" style="padding:12px 16px;">
                        <div class="four-col" style="margin-bottom:10px;font-size:12px;">
                          <div><span style="color:var(--an-muted);">NAS:</span> <strong>${c.nas}</strong></div>
                          <div><span style="color:var(--an-muted);">MAC / IP:</span> <strong>${c.mac} / ${c.framedIp}</strong></div>
                          <div><span style="color:var(--an-muted);">Sub-Dealer:</span> <strong>${c.subDealer}</strong></div>
                          <div><span style="color:var(--an-muted);">IPTV:</span> <strong>${c.iptv.username} (${c.iptv.plan})</strong></div>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;">
                          <button onclick="AN.navigate('profile', ${c.id})" class="btn btn-xs btn-primary">Open Profile</button>
                          <button onclick="AN.openModal('changePackage', ${c.id})" class="btn btn-xs btn-warning">Change Package</button>
                          <button onclick="AN.clearMac(${c.id})" class="btn btn-xs btn-outline">Clear MAC</button>
                          <button onclick="AN.disconnect(${c.id})" class="btn btn-xs btn-outline">RADIUS CoA Disconnect</button>
                          <button onclick="AN.syncIptv(${c.id})" class="btn btn-xs btn-outline">Force Sync IPTV</button>
                          ${state.role === "admin" ? `<button onclick="AN.deleteCustomer(${c.id})" class="btn btn-xs btn-danger">Delete Customer</button>` : ""}
                        </div>
                      </td>
                    </tr>
                  ` : ""}
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  let _profileMeterTimer = null;

  function stopProfileLiveMeter() {
    if (_profileMeterTimer) {
      clearInterval(_profileMeterTimer);
      _profileMeterTimer = null;
    }
  }

  function parsePkgMbps(c) {
    const pkgObj = (state.packages || []).find(p => p.code === c.pkg);
    if (pkgObj && pkgObj.downMbps) return Number(pkgObj.downMbps);
    const m = String(c.pkg || "").match(/(\d+)\s*M/i);
    return m ? Math.max(4, parseInt(m[1], 10)) : 20;
  }

  function computeCustomerUsage(c) {
    const pkgObj = (state.packages || []).find(p => p.code === c.pkg);
    const totalGb = (pkgObj && pkgObj.volumeGb) ? Number(pkgObj.volumeGb) : 1250;
    const extendedGb = Number(c.extendedGb || 0);
    let consumedGb = 0;
    (c.sessions || []).forEach(s => {
      const d = parseFloat(String(s.downGb || "0").replace(/[^\d.]/g, "")) || 0;
      const u = parseFloat(String(s.upGb || "0").replace(/[^\d.]/g, "")) || 0;
      consumedGb += d + u;
    });
    if (consumedGb <= 0 && c.profileStatus === "ACTIVE") {
      consumedGb = +(12 + ((c.id * 7.37) % 85)).toFixed(2);
    } else {
      consumedGb = +consumedGb.toFixed(2);
    }
    const maxVol = totalGb + extendedGb;
    const remainingGb = Math.max(0, +(maxVol - consumedGb).toFixed(2));
    const pct = maxVol > 0 ? Math.min(100, Math.max(0.8, (consumedGb / maxVol) * 100)) : 0;
    return {
      totalGb: maxVol,
      pkgGb: totalGb,
      extendedGb,
      consumedGb,
      remainingGb,
      buckets: Number(c.bucketPurchases || 0),
      pct
    };
  }

  function buildDataUsagePieSvg(pct) {
    const r = 64, cx = 74, cy = 74;
    const clamped = Math.min(99.5, Math.max(0.5, pct));
    const angle = (clamped / 100) * 360;
    const rad = (angle - 90) * Math.PI / 180;
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    const largeArc = angle > 180 ? 1 : 0;
    const slicePath = `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${largeArc} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
    return `
      <div style="text-align:center;">
        <div style="display:flex;justify-content:center;gap:14px;font-size:11.5px;color:#475569;margin-bottom:8px;">
          <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:22px;height:8px;background:#f59e0b;display:inline-block;border-radius:2px;"></span>Consumed</span>
          <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:22px;height:8px;background:#2d9cdb;display:inline-block;border-radius:2px;"></span>Remaining</span>
        </div>
        <svg viewBox="0 0 148 148" width="148" height="148" aria-label="Data Usage Chart">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="#2d9cdb"></circle>
          <path d="${slicePath}" fill="#f59e0b" stroke="#ffffff" stroke-width="1.5"></path>
        </svg>
      </div>
    `;
  }

  function formatExpiryCountdown(expiryStr) {
    if (!expiryStr || expiryStr === "—") return "—";
    const parsed = Date.parse(String(expiryStr).replace(/-/g, "/"));
    let diffMs = isNaN(parsed) ? (22 * 86400 + 16 * 3600 + 26 * 60 + 39) * 1000 : (parsed - Date.now());
    if (diffMs <= 0) return "Expired";
    const totalSec = Math.floor(diffMs / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d)}:${pad(h)}:${pad(m)}:${pad(s)} Until Expiration`;
  }

  function startProfileLiveMeter() {
    stopProfileLiveMeter();
    const c = state.customers.find(x => x.id === state.selectedCustomerId) || state.customers[0];
    if (!c) return;
    const maxMbps = parsePkgMbps(c);
    const maxUp = Math.max(2, Math.round(maxMbps * 0.6));
    const arcLen = 251.2; // PI * 80 semicircle
    const isOnline = c.networkStatus === "Online" && c.profileStatus === "ACTIVE";
    const downHistory = [];
    const upHistory = [];
    let curDown = isOnline ? maxMbps * 0.58 : 0;
    let curUp = isOnline ? maxUp * 0.35 : 0;
    let peakDown = curDown;

    for (let i = 0; i < 20; i++) {
      downHistory.push(isOnline ? Math.max(0.5, curDown + (Math.random() - 0.5) * maxMbps * 0.25) : 0);
      upHistory.push(isOnline ? Math.max(0.2, curUp + (Math.random() - 0.5) * maxUp * 0.25) : 0);
    }

    function tick() {
      const needle = document.getElementById("smNeedle");
      const arc = document.getElementById("smArc");
      const mainVal = document.getElementById("smMainMbps");
      const downEl = document.getElementById("smDownVal");
      const upEl = document.getElementById("smUpVal");
      const pingEl = document.getElementById("smPingVal");
      const peakEl = document.getElementById("smPeakVal");
      const sparkDown = document.getElementById("smSparkDown");
      const sparkUp = document.getElementById("smSparkUp");
      const expEl = document.getElementById("expCountdown");

      if (expEl) expEl.textContent = formatExpiryCountdown(c.expiry);
      if (!needle || !arc || !mainVal) return;

      const liveNow = c.networkStatus === "Online" && c.profileStatus === "ACTIVE";
      if (liveNow) {
        const targetDown = maxMbps * (0.28 + Math.random() * 0.66);
        const targetUp = maxUp * (0.16 + Math.random() * 0.54);
        curDown = Math.max(0.2, Math.min(maxMbps, curDown * 0.55 + targetDown * 0.45));
        curUp = Math.max(0.1, Math.min(maxUp, curUp * 0.55 + targetUp * 0.45));
        if (curDown > peakDown) peakDown = curDown;
      } else {
        curDown = 0;
        curUp = 0;
      }

      const ratio = Math.min(1, curDown / Math.max(1, maxMbps));
      const deg = -90 + ratio * 180;
      const offset = arcLen * (1 - ratio);
      const color = ratio > 0.8 ? "#f59e0b" : ratio > 0.45 ? "#16a34a" : "#2d9cdb";

      needle.setAttribute("transform", `rotate(${deg.toFixed(1)} 100 102)`);
      arc.setAttribute("stroke-dashoffset", offset.toFixed(1));
      arc.setAttribute("stroke", liveNow ? color : "#cbd5e1");
      mainVal.textContent = curDown.toFixed(2);
      if (downEl) downEl.textContent = `${curDown.toFixed(2)} Mbps`;
      if (upEl) upEl.textContent = `${curUp.toFixed(2)} Mbps`;
      if (pingEl) pingEl.textContent = liveNow ? `${Math.round(3 + Math.random() * 6)} ms` : "—";
      if (peakEl) peakEl.textContent = `${peakDown.toFixed(1)} Mbps`;

      downHistory.push(curDown); if (downHistory.length > 20) downHistory.shift();
      upHistory.push(curUp); if (upHistory.length > 20) upHistory.shift();

      const toPoints = (arr, cap) => arr.map((v, i) => {
        const x = (i / 19) * 260;
        const y = 38 - Math.min(1, v / Math.max(1, cap)) * 34;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");

      if (sparkDown) sparkDown.setAttribute("points", toPoints(downHistory, maxMbps));
      if (sparkUp) sparkUp.setAttribute("points", toPoints(upHistory, maxMbps));
    }

    tick();
    _profileMeterTimer = setInterval(tick, 1000);
  }

  function viewProfile() {
    const c = state.customers.find(x => x.id === state.selectedCustomerId) || state.customers[0];
    if (!c) return "";
    const acc = state.profileAccordions;
    const isOnline = c.networkStatus === "Online" && c.profileStatus === "ACTIVE";
    const maxMbps = parsePkgMbps(c);
    const usage = computeCustomerUsage(c);
    const ipv4 = c.framedIp && c.framedIp !== "-" ? (c.framedIp.includes("/") ? c.framedIp : `${c.framedIp}/32`) : "—";
    const AP = window.AIRNOVA_AREA_PERMS;
    const pLogoFull = AP && AP.renderPanelLogo ? AP.renderPanelLogo(c.panelName || "Local RADIUS", state, { showFullName: true }) : `<span class="badge badge-info">${c.panelName || "Local RADIUS"}</span>`;

    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button onclick="AN.navigate('customers')" class="btn btn-sm btn-outline">← Back to All Customers</button>
          ${pLogoFull}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button onclick="AN.traceCustomerOnOlt('${String(c.username).replace(/'/g, "\\'")}')" class="btn btn-sm btn-outline" title="Trace this customer's OLT, PON port & ONU">🔍 Trace OLT / PON</button>
          ${state.role === "admin" ? `<button onclick="AN.openCopyMoveModal(${c.id})" class="btn btn-sm btn-outline" style="border-color:#2563eb;color:#1d4ed8;" title="Copy or Move user between Dealer/Sub-Dealer or Panel-to-Panel (Super Admin Only)">⇄ Copy / Move</button>` : ""}
          <button onclick="AN.openModal('recharge', ${c.id})" class="btn btn-sm btn-primary">RS. Recharge / Payment</button>
          <button onclick="AN.openModal('changePackage', ${c.id})" class="btn btn-sm btn-warning">Change Package</button>
          <button onclick="AN.syncIptv(${c.id})" class="btn btn-sm btn-outline">Sync IPTV Now</button>
        </div>
      </div>

      <div class="profile-grid">
        <!-- Left Card (Matches Reference Screenshot + Real-Time Speed Meter below Disconnect) -->
        <div class="panel">
          <div class="profile-card-top">
            <div class="profile-avatar-wrap">
              <div class="profile-big-avatar ${isOnline ? "" : "offline"}">${c.name.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase()}</div>
              <span class="profile-status-dot ${isOnline ? "" : "offline"}" title="${isOnline ? "Online" : "Offline"}"></span>
            </div>
            <div style="font-size:18px;font-weight:700;">${c.name}</div>
            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;">${c.username}</div>
            <div style="margin-top:6px;">${pLogoFull}</div>
          </div>
          <div class="panel-body">
            <div class="profile-meta-line"><strong>ISP Panel:</strong> ${c.panelName || "Local RADIUS"}</div>
            <div class="profile-meta-line"><strong>Status:</strong> ${c.profileStatus}</div>
            <div class="profile-meta-line"><strong>Balance (${state.brand.currency}):</strong> <span style="color:${c.balance < 0 ? "#dc2645" : "inherit"};font-weight:600;">${fmtRs(c.balance)}</span></div>
            <div class="profile-meta-line"><strong>CNIC:</strong> ${c.cnic || "—"}</div>
            <div class="profile-meta-line"><strong>Mobile Number:</strong> ${c.mobile || "—"}</div>
            <div class="profile-meta-line"><strong>Email:</strong> ${c.email || "—"}</div>
            <div class="profile-meta-line"><strong>Dealer / Sub-Dealer:</strong> <span class="badge badge-info">${c.subDealer || "Direct (Main Dealer)"}</span></div>
            <div class="profile-meta-line"><strong>Creation Datetime:</strong> ${c.createdAt || "—"}</div>
            <div class="profile-meta-line"><strong>Address:</strong> ${c.address}${c.city ? `, ${c.city}` : ""}</div>
            <div class="profile-meta-line" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span><strong>Password:</strong> <code>${state.showPass ? c.password : "••••••••"}</code></span>
              <button onclick="AN.togglePass()" style="border:none;background:transparent;color:var(--an-primary);cursor:pointer;font-size:12px;text-decoration:underline;">${state.showPass ? "Hide" : "Show"}</button>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px;">
              <button onclick="AN.openModal('changePass', ${c.id})" class="btn btn-warning" style="width:100%;">Change Password</button>
              <button onclick="AN.navigate('editCustomer', ${c.id})" class="btn btn-dark" style="width:100%;">Edit Customer</button>
              <button onclick="AN.toggleActive(${c.id})" class="btn ${c.profileStatus === "DISABLED" ? "btn-success" : "btn-danger"}" style="width:100%;">
                ${c.profileStatus === "DISABLED" ? "Activate" : "Deactivate"}
              </button>
              ${isOnline ? `<button onclick="AN.disconnect(${c.id})" class="btn btn-danger" style="width:100%;">Disconnect</button>` : ""}
              ${state.role === "admin" ? `<button onclick="AN.deleteCustomer(${c.id})" class="btn btn-outline" style="width:100%;border-color:#dc2645;color:#dc2645;font-weight:700;">Delete Customer</button>` : ""}
            </div>

            <!-- Real-Time Speed Meter -->
            ${(() => {
              const hasPkg = !!(c.pkg && String(c.pkg).trim() !== "" && c.profileStatus !== "REGISTERED");
              return `
            <div class="speed-meter-box">
              <div class="speed-meter-hdr">
                <span>REAL-TIME SPEED METER</span>
                <span class="live-pill ${isOnline ? "" : "offline"}">
                  <span class="live-dot"></span>${isOnline ? "LIVE" : "OFFLINE"}
                </span>
              </div>

              <div style="text-align:center;">
                <svg viewBox="0 0 200 122" width="100%" style="max-width:230px;display:block;margin:0 auto;">
                  <path d="M 20 102 A 80 80 0 0 1 180 102" fill="none" stroke="#e2e8f0" stroke-width="14" stroke-linecap="round"></path>
                  <path id="smArc" d="M 20 102 A 80 80 0 0 1 180 102" fill="none" stroke="#2d9cdb" stroke-width="14" stroke-linecap="round"
                        stroke-dasharray="251.2" stroke-dashoffset="251.2" style="transition:stroke-dashoffset 0.55s ease, stroke 0.35s ease;"></path>
                  <g id="smNeedle" transform="rotate(-90 100 102)" style="transition:transform 0.55s ease;">
                    <line x1="100" y1="102" x2="100" y2="34" stroke="#1e293b" stroke-width="3" stroke-linecap="round"></line>
                    <circle cx="100" cy="102" r="6" fill="#1e293b"></circle>
                    <circle cx="100" cy="102" r="2.5" fill="#ffffff"></circle>
                  </g>
                  <text x="18" y="119" font-size="9.5" fill="#64748b" font-weight="600">0</text>
                  <text x="100" y="17" font-size="9.5" fill="#64748b" font-weight="600" text-anchor="middle">${hasPkg ? Math.round(maxMbps / 2) + "M" : "N/L"}</text>
                  <text x="184" y="119" font-size="9.5" fill="#64748b" font-weight="600" text-anchor="end">${hasPkg ? maxMbps + "M" : "N/L"}</text>
                </svg>
                <div style="margin-top:-14px;">
                  <span id="smMainMbps" style="font-size:22px;font-weight:800;color:#0f172a;">0.00</span>
                  <span style="font-size:11.5px;color:var(--an-muted);font-weight:600;"> Mbps</span>
                </div>
              </div>

              <div class="speed-stats-grid">
                <div class="speed-stat-tile">
                  <div class="lbl">↓ Download</div>
                  <div id="smDownVal" class="val" style="color:#0284c7;">0.00 Mbps</div>
                </div>
                <div class="speed-stat-tile">
                  <div class="lbl">↑ Upload</div>
                  <div id="smUpVal" class="val" style="color:#ea580c;">0.00 Mbps</div>
                </div>
              </div>

              <div style="margin-top:8px;background:#ffffff;border:1px solid var(--an-border);border-radius:5px;padding:6px 8px;">
                <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--an-muted);margin-bottom:4px;">
                  <span>Ping: <strong id="smPingVal" style="color:#1e293b;">—</strong></span>
                  <span>Peak: <strong id="smPeakVal" style="color:#16a34a;">0.0 Mbps</strong></span>
                  <span>Cap: <strong style="color:#1e293b;">${hasPkg ? maxMbps + " Mbps" : "N/L"}</strong></span>
                </div>
                <svg viewBox="0 0 260 40" width="100%" height="40" style="display:block;">
                  <line x1="0" y1="20" x2="260" y2="20" stroke="#f1f5f9" stroke-width="1"></line>
                  <polyline id="smSparkDown" fill="none" stroke="#2d9cdb" stroke-width="2" stroke-linejoin="round" points="0,38 260,38"></polyline>
                  <polyline id="smSparkUp" fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="3 2" stroke-linejoin="round" points="0,38 260,38"></polyline>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column -->
        <div>
          <!-- DATA USAGE -->
          <section class="panel">
            <div class="panel-header">
              <h2>DATA USAGE</h2>
            </div>
            <div class="panel-body">
              <div class="data-usage-layout">
                ${buildDataUsagePieSvg(hasPkg ? usage.pct : 0)}
                <div class="data-usage-stats">
                  <div>
                    <div class="du-item-lbl">Total Volume</div>
                    <div class="du-item-val">${hasPkg ? usage.totalGb + "GB" : "N/L"}</div>
                  </div>
                  <div>
                    <div class="du-item-lbl">Consumed Volume</div>
                    <div class="du-item-val">${hasPkg ? usage.consumedGb + "GB" : "N/L"}</div>
                  </div>
                  <div>
                    <div class="du-item-lbl">Package Volume</div>
                    <div class="du-item-val">${hasPkg ? usage.pkgGb + "GB" : "N/L"}</div>
                  </div>
                  <div>
                    <div class="du-item-lbl">Extended Volume</div>
                    <div class="du-item-val">${hasPkg ? usage.extendedGb + "GB" : "N/L"}</div>
                  </div>
                  <div>
                    <div class="du-item-lbl">Remaining Volume</div>
                    <div class="du-item-val">${hasPkg ? usage.remainingGb + "GB" : "N/L"}</div>
                  </div>
                  <div>
                    <div class="du-item-lbl">No. of Bucket Purchase</div>
                    <div class="du-item-val">${hasPkg ? usage.buckets : "0"}</div>
                  </div>
                  <div>
                    <div class="du-item-lbl">Bandwidth</div>
                    <div class="du-item-val">${hasPkg ? maxMbps + " Mbps" : "N/L"}</div>
                  </div>
                  <div>
                    <div class="du-item-lbl">Calculated since</div>
                    <div class="du-item-val">${hasPkg ? (c.lastRenewed || c.createdAt || "—") : "N/L"}</div>
                  </div>
                </div>
              </div>
            </div>
          </section>`;
            })()}

          <!-- SERVICE DETAILS (Matches Reference Screenshot) -->
          <section class="panel">
            <div class="panel-header">
              <h2>SERVICE DETAILS</h2>
              <button onclick="AN.clearMac(${c.id})" class="btn btn-xs btn-ghost-light">Clear MAC</button>
            </div>
            <div class="panel-body two-col" style="font-size:13px;">
              <div style="display:flex;flex-direction:column;gap:14px;">
                <div><div style="color:var(--an-muted);font-size:12px;">Connection Status</div><strong style="color:${isOnline ? "#16a34a" : "#64748b"};">${c.networkStatus}</strong></div>
                <div><div style="color:var(--an-muted);font-size:12px;">IPV4</div><strong>${ipv4}</strong></div>
                <div><div style="color:var(--an-muted);font-size:12px;">Package</div><strong>${c.pkg || "—"}</strong></div>
                <div><div style="color:var(--an-muted);font-size:12px;">NAS</div><strong>${c.nas || "—"}</strong></div>
                <div><div style="color:var(--an-muted);font-size:12px;">Connection Type</div><strong>${c.connType || "Radius PPPoE"}</strong></div>
                <div><div style="color:var(--an-muted);font-size:12px;">Expiration Date</div><strong>${c.expiry || "—"}</strong></div>
              </div>
              <div style="display:flex;flex-direction:column;gap:14px;justify-content:space-between;">
                <div style="display:flex;flex-direction:column;gap:14px;">
                  <div><div style="color:var(--an-muted);font-size:12px;">Profile Status</div><strong>${c.profileStatus}</strong></div>
                  <div><div style="color:var(--an-muted);font-size:12px;">Salesperson/Re-Seller</div><strong>${c.subDealer || "—"}</strong></div>
                  <div><div style="color:var(--an-muted);font-size:12px;">Last Activate/Renewed Date</div><strong>${c.lastRenewed || "—"}</strong></div>
                  <div><div style="color:var(--an-muted);font-size:12px;">Last Activated/Renewed By</div><strong>${c.lastRenewedBy || "—"}</strong></div>
                  <div><div style="color:var(--an-muted);font-size:12px;">MAC Address</div><strong>${c.mac || "—"}</strong></div>
                </div>
                <div style="text-align:right;font-size:12.5px;font-weight:700;color:#334155;padding-top:6px;">
                  <span id="expCountdown">${formatExpiryCountdown(c.expiry)}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- LEDGER -->
          <section class="panel">
            <button onclick="AN.toggleAcc('ledger')" class="accordion-bar"><span>LEDGER (${c.ledger.length})</span><span>${acc.ledger ? "▾" : "▸"}</span></button>
            ${acc.ledger ? `
              <div class="table-wrap">
                ${c.ledger.length === 0 ? `<div class="panel-body" style="color:var(--an-muted);">No ledger entries yet.</div>` : `
                  <table class="data-table">
                    <thead><tr><th>Date</th><th>Description</th><th>Debit</th><th>Credit</th><th>Balance</th></tr></thead>
                    <tbody>
                      ${c.ledger.map(l => `
                        <tr>
                          <td>${l.date}</td><td>${l.desc}</td>
                          <td style="color:#dc2645;">${l.debit ? fmtRs(l.debit) : "-"}</td>
                          <td style="color:#16a34a;">${l.credit ? fmtRs(l.credit) : "-"}</td>
                          <td><strong>${fmtRs(l.bal)}</strong></td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                `}
              </div>
            ` : ""}
          </section>

          <!-- CONNECTION LOGS -->
          <section class="panel">
            <button onclick="AN.toggleAcc('conn')" class="accordion-bar"><span>CONNECTION LOGS (${c.sessions.length})</span><span>${acc.conn ? "▾" : "▸"}</span></button>
            ${acc.conn ? `
              <div class="table-wrap">
                ${c.sessions.length === 0 ? `<div class="panel-body" style="color:var(--an-muted);">No RADIUS PPPoE sessions recorded.</div>` : `
                  <table class="data-table">
                    <thead><tr><th>Start</th><th>Stop</th><th>Duration</th><th>IP</th><th>Download</th><th>Upload</th><th>Cause</th></tr></thead>
                    <tbody>
                      ${c.sessions.map(s => `<tr><td>${s.start}</td><td>${s.stop}</td><td>${s.duration}</td><td>${s.ip}</td><td><strong>${s.downGb}</strong></td><td>${s.upGb}</td><td>${s.cause}</td></tr>`).join("")}
                    </tbody>
                  </table>
                `}
              </div>
            ` : ""}
          </section>

          <!-- IPTV Accordion -->
          <section class="panel">
            <button onclick="AN.toggleAcc('iptv')" class="accordion-bar">
              <span>IPTV SUBSCRIPTION & AUTO-SYNC &nbsp; ${iptvBadge(c.iptv)}</span>
              <span>${acc.iptv ? "▾" : "▸"}</span>
            </button>
            ${acc.iptv ? `
              <div class="panel-body">
                <div class="four-col" style="margin-bottom:12px;">
                  <div style="padding:10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;"><div style="font-size:11px;color:var(--an-muted);">IPTV Username</div><strong>${c.iptv.username}</strong></div>
                  <div style="padding:10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;"><div style="font-size:11px;color:var(--an-muted);">IPTV Package</div><strong>${c.iptv.plan}</strong></div>
                  <div style="padding:10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;"><div style="font-size:11px;color:var(--an-muted);">Streams / Max</div><strong>${c.iptv.activeStreams} / ${c.iptv.screens}</strong></div>
                  <div style="padding:10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;"><div style="font-size:11px;color:var(--an-muted);">Last Synced</div><strong>${c.iptv.syncedAt}</strong></div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  <button onclick="AN.syncIptv(${c.id})" class="btn btn-sm btn-primary">Sync with IPTV Server</button>
                  <button onclick="AN.toggleIptv(${c.id})" class="btn btn-sm btn-outline">${c.iptv.enabled ? "Unlink IPTV" : "Enable IPTV Add-on"}</button>
                  <button onclick="AN.copyM3u(${c.id})" class="btn btn-sm btn-outline">Copy M3U / Xtream URL</button>
                </div>
              </div>
            ` : ""}
          </section>

          <!-- ACTIVITY LOGS -->
          <section class="panel">
            <button onclick="AN.toggleAcc('activity')" class="accordion-bar"><span>ACTIVITY LOGS (${c.activity.length})</span><span>${acc.activity ? "▾" : "▸"}</span></button>
            ${acc.activity ? `
              <div class="panel-body" style="display:flex;flex-direction:column;gap:8px;">
                ${c.activity.map(a => `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:4px;"><span><strong>${a.by}:</strong> ${a.action}</span><span style="color:var(--an-muted);">${a.date}</span></div>`).join("")}
              </div>
            ` : ""}
          </section>

          <!-- USER DOCUMENTS (CNIC) -->
          <section class="panel">
            <button onclick="AN.toggleAcc('docs')" class="accordion-bar"><span>USER DOCUMENTS (CNIC) (${(c.docs || []).filter(d => d.dataUrl || d.fileName).length})</span><span>${acc.docs ? "▾" : "▸"}</span></button>
            ${acc.docs ? `
              <div class="panel-body">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
                  <div>
                    <strong>PTA CNIC Verification:</strong> ${c.cnicVerified ? `<span class="badge badge-active">Verified</span>` : `<span class="badge badge-warning">Pending Upload</span>`}
                    <div style="color:var(--an-muted);margin-top:4px;">CNIC: ${c.cnic}</div>
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button onclick="AN.navigate('editCustomer', ${c.id})" class="btn btn-sm btn-primary">Upload / Manage Photos</button>
                    <button onclick="AN.verifyCnic(${c.id})" class="btn btn-sm btn-outline">${c.cnicVerified ? "Mark Pending" : "Mark Verified"}</button>
                  </div>
                </div>
                ${Array.isArray(c.docs) && c.docs.some(d => d.dataUrl || d.fileName) ? `
                  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;">
                    ${c.docs.map((d, idx) => (!d.dataUrl && !d.fileName) ? "" : `
                      <div style="border:1px solid var(--an-border);border-radius:6px;padding:8px;background:#f8fafc;text-align:center;">
                        ${d.dataUrl
                          ? `<img src="${d.dataUrl}" alt="${d.type || 'Document'}" onclick="AN.openDocPreview('profile', ${idx})"
                                 title="Click to open Zoom & Rotate popup"
                                 style="width:100%;height:105px;object-fit:cover;border-radius:4px;cursor:pointer;border:1px solid #cbd5e1;" />`
                          : `<div style="height:105px;display:flex;align-items:center;justify-content:center;background:#e2e8f0;border-radius:4px;color:#64748b;font-size:12px;">${d.fileName || "Uploaded File"}</div>`}
                        <div style="font-size:12px;font-weight:700;margin-top:6px;">${d.type || "Document"}</div>
                        ${d.fileName ? `<div style="font-size:11px;color:var(--an-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${d.fileName}</div>` : ""}
                        ${d.dataUrl ? `<button type="button" onclick="AN.openDocPreview('profile', ${idx})" class="btn btn-xs btn-primary" style="margin-top:6px;width:100%;">Zoom / Rotate View</button>` : ""}
                      </div>
                    `).join("")}
                  </div>
                ` : `<div style="color:var(--an-muted);font-size:12.5px;padding:10px;background:#f8fafc;border:1px dashed var(--an-border);border-radius:5px;">Abhi koi photo upload nahi hui. <strong>Upload / Manage Photos</strong> par click kar ke CNIC Front/Back upload karein.</div>`}
              </div>
            ` : ""}
          </section>
        </div>
      </div>
    `;
  }

  function renderDocPreviewThumb(doc, idx, mode) {
    const title = (doc.type || "Document") + (doc.fileName ? ` (${doc.fileName})` : "");
    if (doc.dataUrl) {
      return `
        <img src="${doc.dataUrl}" alt="${title}" title="Click to preview full photo"
             onclick="AN.openDocPreview('${mode}', ${idx})"
             style="width:58px;height:40px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,0.08);" />
      `;
    }
    return `<span style="display:inline-flex;align-items:center;justify-content:center;width:58px;height:40px;border-radius:4px;border:1px dashed #cbd5e1;background:#f8fafc;color:#94a3b8;font-size:10px;">No Photo</span>`;
  }

  let _editCustDocs = [];
  let _editCustDocsId = null;

  function renderEditDocsTableHtml() {
    const rows = _editCustDocs.length === 0
      ? `<tr><td colspan="4" style="text-align:center;color:var(--an-muted);padding:20px 12px;background:#fafbfc;">No documents uploaded yet. Click <strong>Add Doc</strong> to upload CNIC / Photo.</td></tr>`
      : _editCustDocs.map((d, i) => `
          <tr>
            <td style="width:70px;">${i + 1}</td>
            <td style="width:90px;">${renderDocPreviewThumb(d, i, "edit")}</td>
            <td>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                <select class="form-ctrl" style="max-width:200px;" onchange="AN.updateEditDocType(${i}, this.value)">
                  ${["CNIC Front", "CNIC Back", "Customer Photo", "Utility Bill", "Agreement Form"].map(t => `<option value="${t}" ${d.type === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
                <input type="file" accept="image/*,.pdf" style="font-size:12px;" onchange="AN.updateEditDocFile(${i}, this)" />
                ${d.fileName ? `<span class="badge badge-active">${d.fileName}</span>` : ""}
              </div>
            </td>
            <td style="width:140px;">
              <div style="display:flex;gap:5px;">
                ${d.dataUrl ? `<button type="button" onclick="AN.openDocPreview('edit', ${i})" class="btn btn-xs btn-primary">Preview</button>` : ""}
                <button type="button" onclick="AN.removeEditDocRow(${i})" class="btn btn-xs btn-danger">Delete</button>
              </div>
            </td>
          </tr>
        `).join("");
    return `
      <div style="border:1px solid var(--an-border);border-radius:4px;overflow:hidden;margin-top:10px;">
        <table class="data-table" style="margin:0;">
          <thead>
            <tr>
              <th style="width:70px;">Sr. #</th>
              <th style="width:90px;">Photo Preview</th>
              <th>File Type</th>
              <th style="width:140px;">Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  function viewEditCustomer() {
    const c = state.customers.find(x => x.id === state.selectedCustomerId) || state.customers[0];
    if (!c) return "";
    if (_editCustDocsId !== c.id) {
      _editCustDocsId = c.id;
      _editCustDocs = Array.isArray(c.docs) && c.docs.length
        ? c.docs.map(d => Object.assign({}, d))
        : [{ type: "CNIC Front", fileName: "", dataUrl: "" }, { type: "CNIC Back", fileName: "", dataUrl: "" }];
    }
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const AP = window.AIRNOVA_AREA_PERMS;
    const cityObjs = AP ? AP.getCities(state) : [];
    const cities = Array.from(new Set([c.city, ...cityObjs.map(x => x.name)].filter(Boolean)));
    const selCity = c.city || cities[0] || "Rawalpindi";
    const areaObjs = AP ? AP.getAreasForCityName(state, selCity) : [];
    const areas = Array.from(new Set([c.area, ...areaObjs.map(x => x.name)].filter(Boolean)));
    const selArea = c.area || areas[0] || "AMMAR PURA";
    const subAreaObjs = AP ? AP.getSubAreasForAreaName(state, selArea) : [];
    const subAreas = Array.from(new Set([c.subArea, ...subAreaObjs.map(x => x.name)].filter(Boolean)));
    const nasOptions = Array.from(new Set([c.nas, ...(state.nasList || []).map(n => `${n.ip} (${n.name})`)].filter(Boolean)));
    const connTypes = Array.from(new Set([c.connType || "Radius PPPoE", "Radius PPPoE", "IPoE / DHCP", "Static IP", "Hotspot"]));
    const macLocked = c.macLock === "Enable" || (c.mac && c.mac !== "Not Bound" && c.mac !== "-" && c.macLock !== "Disable");
    const billingType = c.billingType || "Variable";

    return `
      <div style="margin-bottom:10px;">
        <button type="button" onclick="AN.navigate('profile', ${c.id})" class="btn btn-sm btn-outline">← Back to Customer Profile</button>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h2>EDIT CUSTOMER</h2>
        </div>
        <form id="editCustomerPageForm" onsubmit="AN.submitEditCustomer(event, ${c.id})" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <!-- Row 0: ISP Panel Assignment -->
          <div class="two-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">ISP Panel (Separate Panel Data): <span class="form-req">*</span></label>
              <select id="ecPanelName" class="form-ctrl">
                ${Array.from(new Set(["Local RADIUS", ...(state.ispPanels || []).map(p => p.name), c.panelName || "Local RADIUS"])).map(pn => `<option value="${esc(pn)}" ${(c.panelName || "Local RADIUS") === pn ? "selected" : ""}>${esc(pn)}</option>`).join("")}
              </select>
            </div>
            <div style="display:flex;align-items:flex-end;padding-bottom:6px;">
              ${AP && AP.renderPanelLogo ? AP.renderPanelLogo(c.panelName || "Local RADIUS", state, { showFullName: true }) : ""}
            </div>
          </div>

          <!-- Row 1: Username / Password / Confirm Password -->
          <div class="three-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Username: <span class="form-req">*</span> ${state.role === "admin" ? `<span style="color:#16a34a;font-size:10.5px;">(Super Admin Editable)</span>` : ""}</label>
              <input id="ecUser" class="form-ctrl" value="${esc(c.username)}" ${state.role === "admin" ? "required" : "readonly"} />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Password: <span class="form-req">*</span> ${state.role === "admin" ? `<span style="color:#16a34a;font-size:10.5px;">(Editable)</span>` : ""}</label>
              <input id="ecPass" type="${state.role === "admin" ? "text" : "password"}" class="form-ctrl" value="${esc(c.password || '1234')}" ${state.role === "admin" ? "required minlength=\"4\"" : "readonly"} />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Confirm Password: <span class="form-req">*</span> ${state.role === "admin" ? `<span style="color:#16a34a;font-size:10.5px;">(Editable)</span>` : ""}</label>
              <input id="ecPassConf" type="${state.role === "admin" ? "text" : "password"}" class="form-ctrl" value="${esc(c.password || '1234')}" ${state.role === "admin" ? "required minlength=\"4\"" : "readonly"} />
            </div>
          </div>

          <!-- Row 2: Full Name / CNIC -->
          <div class="two-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Full Name: <span class="form-req">*</span></label>
              <input id="ecName" class="form-ctrl" value="${esc(c.name)}" required />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">CNIC (Pakistan 13 Digits): <span class="form-req">*</span></label>
              <input id="ecCnic" class="form-ctrl" value="${esc(c.cnic)}" maxlength="15" pattern="^\\d{5}-\\d{7}-\\d$" title="Pakistan CNIC format: XXXXX-XXXXXXX-X (13 digits)" placeholder="37405-1234567-1" oninput="AN.formatPkCnic(this)" required />
            </div>
          </div>

          <!-- Row 3: Email / Mobile -->
          <div class="two-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Email:</label>
              <input id="ecEmail" type="email" class="form-ctrl" value="${esc(c.email)}" />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Mobile (Pakistan 11 Digits): <span class="form-req">*</span></label>
              <input id="ecMob" class="form-ctrl" value="${esc(c.mobile)}" maxlength="12" pattern="^03\\d{2}-\\d{7}$" title="Pakistan Mobile format: 03XX-XXXXXXX (11 digits)" placeholder="0300-1234567" oninput="AN.formatPkMobile(this)" required />
            </div>
          </div>

          <!-- Row 4: City / Area / Sub-Area -->
          <div class="three-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">City: <span class="form-req">*</span></label>
              <select id="ecCity" class="form-ctrl" onchange="AN.onCityChange('ec')" required>
                ${cities.map(ct => `<option value="${esc(ct)}" ${selCity === ct ? "selected" : ""}>${esc(ct)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Area: <span class="form-req">*</span></label>
              <select id="ecArea" class="form-ctrl" onchange="AN.onAreaChange('ec')" required>
                ${areas.map(ar => `<option value="${esc(ar)}" ${selArea === ar ? "selected" : ""}>${esc(ar)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Sub-Area: <span class="form-req">*</span></label>
              <select id="ecSubArea" class="form-ctrl" required>
                ${subAreas.map(sa => `<option value="${esc(sa)}" ${(c.subArea || subAreas[0]) === sa ? "selected" : ""}>${esc(sa)}</option>`).join("")}
              </select>
            </div>
          </div>

          <!-- Row 5: Address -->
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Address: <span class="form-req">*</span></label>
            <input id="ecAddr" class="form-ctrl" value="${esc(c.address)}" required />
          </div>

          <!-- Row 6: MAC Lock / MAC Address -->
          <div class="two-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">MAC Lock: <span class="form-req">*</span></label>
              <select id="ecMacLock" class="form-ctrl" onchange="AN.toggleMacLockInput()">
                <option value="Disable" ${!macLocked ? "selected" : ""}>Disable</option>
                <option value="Enable" ${macLocked ? "selected" : ""}>Enable</option>
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">MAC Address:</label>
              <input id="ecMac" class="form-ctrl" value="${esc(c.mac === "Not Bound" || c.mac === "-" ? "" : c.mac)}" placeholder="AA:BB:CC:DD:EE:FF" ${!macLocked ? "disabled" : ""} />
            </div>
          </div>

          <!-- Row 7: Billing Type -->
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:6px;">Billing Type: <span class="form-req">*</span></label>
            <div style="display:flex;align-items:center;gap:18px;font-size:13px;">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="radio" name="ecBillingType" value="Variable" ${billingType === "Variable" ? "checked" : ""} /> Variable
              </label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="radio" name="ecBillingType" value="Fixed" ${billingType === "Fixed" ? "checked" : ""} /> Fixed
              </label>
            </div>
          </div>

          <!-- Row 8: Description / Comment -->
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Description/Comment:</label>
            <input id="ecComment" class="form-ctrl" value="${esc(c.comment || "")}" />
          </div>

          <!-- CONNECTION INFORMATION (Collapsible) -->
          <div class="edit-section-toggle" onclick="AN.toggleEditConnInfo()">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.4px;color:#334155;">CONNECTION INFORMATION</div>
            <div id="ecConnToggleHint" style="font-size:11.5px;color:var(--an-muted);margin-top:2px;">Click to collapse</div>
          </div>

          <div id="ecConnInfoBody" style="display:flex;flex-direction:column;gap:14px;">
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Connection Type: <span class="form-req">*</span></label>
                <select id="ecConnType" class="form-ctrl">
                  ${connTypes.map(t => `<option value="${esc(t)}" ${(c.connType || "Radius PPPoE") === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">NAS: <span class="form-req">*</span></label>
                <select id="ecNas" class="form-ctrl">
                  ${nasOptions.map(n => `<option value="${esc(n)}" ${c.nas === n ? "selected" : ""}>${esc(n)}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Box/POP Number:</label>
                <input id="ecBoxPopNo" class="form-ctrl" value="${esc(c.boxPopNumber || "")}" />
              </div>
            </div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Box/POP Address:</label>
                <input id="ecBoxPopAddr" class="form-ctrl" value="${esc(c.boxPopAddress || "")}" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Electricity Type/Socket:</label>
                <input id="ecElecSocket" class="form-ctrl" value="${esc(c.electricitySocket || "")}" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Cable Type:</label>
                <input id="ecCableType" class="form-ctrl" value="${esc(c.cableType || "")}" />
              </div>
            </div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Uplink Port:</label>
                <input id="ecUplinkPort" class="form-ctrl" value="${esc(c.uplinkPort || "")}" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Fiber Code/ID:</label>
                <input id="ecFiberCode" class="form-ctrl" value="${esc(c.fiberCodeId || "")}" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Fiber Colors:</label>
                <input id="ecFiberColors" class="form-ctrl" value="${esc(c.fiberColors || "")}" />
              </div>
            </div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">MC/Switch/ONU Board:</label>
                <input id="ecOnuBoard" class="form-ctrl" value="${esc(c.onuBoard || "")}" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Switch/ONU Port:</label>
                <input id="ecOnuPort" class="form-ctrl" value="${esc(c.onuPort || "")}" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Backup Connection:</label>
                <input id="ecBackupConn" class="form-ctrl" value="${esc(c.backupConn || "")}" />
              </div>
            </div>
          </div>

          <!-- IPTV PACKAGE & RADIUS AUTO-LINK -->
          <div style="margin-top:8px;padding-top:14px;border-top:1px solid var(--an-border);">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.4px;color:#334155;margin-bottom:8px;">IPTV PACKAGE &amp; RADIUS AUTO-LINK</div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">IPTV Package:</label>
                <select id="ecIptvPkg" class="form-ctrl">
                  <option value="">None (Internet Only)</option>
                  ${(AP ? AP.getIptvPackages(state) : []).map(ip => `<option value="${esc(ip.name)}" ${(c.iptv && c.iptv.plan === ip.name) ? "selected" : ""}>${esc(ip.name)} — ${cur(ip.price || 0)} (${ip.screens} Scr)</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Max IPTV Screens:</label>
                <select id="ecIptvScreens" class="form-ctrl">
                  ${[1,2,3,4].map(n => `<option value="${n}" ${(c.iptv && Number(c.iptv.screens) === n) ? "selected" : ""}>${n} Screen${n > 1 ? "s" : ""}</option>`).join("")}
                </select>
              </div>
              <div style="display:flex;align-items:flex-end;">
                <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;font-size:12px;cursor:pointer;width:100%;">
                  <input type="checkbox" id="ecIptvSync" ${(c.iptv && c.iptv.enabled) ? "checked" : ""} />
                  <span><strong>Sync Same User/Pass to IPTV API</strong></span>
                </label>
              </div>
            </div>
          </div>

          <!-- USER DOCUMENTS (CNIC) with Photo Previews -->
          <div style="margin-top:8px;padding-top:14px;border-top:1px solid var(--an-border);">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.4px;color:#334155;margin-bottom:8px;">USER DOCUMENTS (CNIC) — PHOTO PREVIEW</div>
            <button type="button" onclick="AN.addEditDocRow()" class="btn btn-sm btn-success">Add Doc</button>
            <div id="ecDocsWrap">${renderEditDocsTableHtml()}</div>
          </div>

          <!-- Footer Buttons -->
          <div class="edit-footer-bar">
            <button type="reset" class="btn btn-outline" style="background:#cbd5e1;border-color:#cbd5e1;color:#334155;">Reset</button>
            <button type="submit" class="btn btn-dark">Edit Customer</button>
          </div>
        </form>
      </section>
    `;
  }

  let _createCustDocs = [
    { type: "CNIC Front", fileName: "", dataUrl: "" },
    { type: "CNIC Back", fileName: "", dataUrl: "" }
  ];

  function renderCreateDocsTableHtml() {
    const rows = _createCustDocs.length === 0
      ? `<tr><td colspan="3" style="text-align:center;color:var(--an-muted);padding:26px 12px;background:#fafbfc;">No rows found</td></tr>`
      : _createCustDocs.map((d, i) => `
          <tr>
            <td style="width:70px;">${i + 1}</td>
            <td>
              <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                <select class="form-ctrl" style="max-width:210px;" onchange="AN.updateCreateDocType(${i}, this.value)">
                  ${["CNIC Front", "CNIC Back", "Customer Photo", "Utility Bill", "Agreement Form"].map(t => `<option value="${t}" ${d.type === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
                <input type="file" accept="image/*,.pdf" style="font-size:12px;" onchange="AN.updateCreateDocFile(${i}, this)" />
                ${d.dataUrl ? renderDocPreviewThumb(d, i, "create") : ""}
                ${d.fileName ? `<span class="badge badge-active">${d.fileName}</span>` : ""}
              </div>
            </td>
            <td style="width:120px;text-align:center;">
              <button type="button" onclick="AN.removeCreateDocRow(${i})" class="btn btn-xs btn-danger">Delete</button>
            </td>
          </tr>
        `).join("");
    return `
      <div style="border:1px solid var(--an-border);border-radius:4px;overflow:hidden;margin-top:10px;">
        <table class="data-table" style="margin:0;">
          <thead>
            <tr>
              <th style="width:70px;">Sr. #</th>
              <th>File Type</th>
              <th style="width:120px;text-align:center;">Action</th>
            </tr>
          </thead>
          <tbody id="ccDocsTbody">${rows}</tbody>
        </table>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:#f8fafc;border-top:1px solid var(--an-border);font-size:12px;color:#64748b;">
          <button type="button" class="btn btn-xs btn-outline" disabled style="min-width:140px;opacity:0.65;">Previous</button>
          <div style="display:flex;align-items:center;gap:8px;">
            <span>Page</span>
            <input type="text" value="1" readonly style="width:38px;text-align:center;border:1px solid var(--an-border);border-radius:3px;padding:2px 4px;background:#fff;font-size:12px;" />
            <span>of 1</span>
            <select class="form-ctrl" style="width:auto;padding:3px 8px;font-size:12px;margin-left:10px;">
              <option>10 rows</option><option>25 rows</option><option>50 rows</option>
            </select>
          </div>
          <button type="button" class="btn btn-xs btn-outline" disabled style="min-width:140px;opacity:0.65;">Next</button>
        </div>
      </div>
    `;
  }

  function viewCreateCustomer() {
    if (!_createCustDocs || _createCustDocs.length === 0) {
      _createCustDocs = [
        { type: "CNIC Front", fileName: "", dataUrl: "" },
        { type: "CNIC Back", fileName: "", dataUrl: "" }
      ];
    }
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const AP = window.AIRNOVA_AREA_PERMS;
    const cities = AP ? AP.getCities(state).map(x => x.name) : ["Rawalpindi", "Islamabad", "Karachi"];
    const firstCity = cities[0] || "Rawalpindi";
    const areas = AP ? AP.getAreasForCityName(state, firstCity).map(x => x.name) : ["AMMAR PURA"];
    const firstArea = areas[0] || "";
    const subAreas = AP ? AP.getSubAreasForAreaName(state, firstArea).map(x => x.name) : ["Sector 1", "Sector 2"];
    const nasOptions = Array.from(new Set([...(state.nasList || []).map(n => `${n.ip} (${n.name})`), "45.249.11.243 (HW-ISB-09)"]));
    const connTypes = ["Radius PPPoE", "IPoE / DHCP", "Static IP", "Hotspot"];

    return `
      <section class="panel">
        <div class="panel-header">
          <h2>CREATE CUSTOMER</h2>
        </div>
        <form id="createCustomerPageForm" onsubmit="return AN.submitCreateCustomerPage(event)" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <!-- Row 0: ISP Panel Selection -->
          ${(() => {
            const defPanel = (state.activePanel && state.activePanel !== "ALL") ? state.activePanel : "Local RADIUS";
            const panelOpts = Array.from(new Set(["Local RADIUS", ...(state.ispPanels || []).map(p => p.name), defPanel]));
            return `
              <div class="two-col">
                <div>
                  <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">ISP Panel (Assign User to Panel): <span class="form-req">*</span></label>
                  <select id="ccPanelName" class="form-ctrl">
                    ${panelOpts.map(pn => `<option value="${esc(pn)}" ${defPanel === pn ? "selected" : ""}>${esc(pn)}</option>`).join("")}
                  </select>
                </div>
                <div style="display:flex;align-items:flex-end;padding-bottom:6px;font-size:12px;color:var(--an-muted);">
                  Har panel ka data alag store hota hai — ye user sirf selected panel mai show hoga.
                </div>
              </div>
            `;
          })()}

          <!-- Row 1: Username / Password / Confirm Password -->
          <div class="three-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Username: <span class="form-req">*</span></label>
              <input id="ccUser" class="form-ctrl" placeholder="e.g. ahmad_ali36" required autocomplete="off" />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Password: <span class="form-req">*</span></label>
              <input id="ccPass" type="password" class="form-ctrl" placeholder="Enter password" required autocomplete="new-password" />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Confirm Password: <span class="form-req">*</span></label>
              <input id="ccPassConf" type="password" class="form-ctrl" placeholder="Confirm password" required autocomplete="new-password" />
            </div>
          </div>

          <!-- Row 2: Full Name / CNIC -->
          <div class="two-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Full Name: <span class="form-req">*</span></label>
              <input id="ccName" class="form-ctrl" required />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">CNIC (Pakistan 13 Digits): <span class="form-req">*</span></label>
              <input id="ccCnic" class="form-ctrl" maxlength="15" pattern="^\\d{5}-\\d{7}-\\d$" title="Pakistan CNIC format: XXXXX-XXXXXXX-X (13 digits)" placeholder="37405-1234567-1" oninput="AN.formatPkCnic(this)" required />
            </div>
          </div>

          <!-- Row 3: Email / Mobile -->
          <div class="two-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Email:</label>
              <input id="ccEmail" type="email" class="form-ctrl" />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Mobile (Pakistan 11 Digits): <span class="form-req">*</span></label>
              <input id="ccMob" class="form-ctrl" maxlength="12" pattern="^03\\d{2}-\\d{7}$" title="Pakistan Mobile format: 03XX-XXXXXXX (11 digits)" placeholder="0300-1234567" oninput="AN.formatPkMobile(this)" required />
            </div>
          </div>

          <!-- Row 4: City / Area / Sub-Area (Synced with Area Management) -->
          <div class="three-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">City: <span class="form-req">*</span></label>
              <select id="ccCity" class="form-ctrl" onchange="AN.onCityChange('cc')" required>
                ${cities.map(ct => `<option value="${esc(ct)}">${esc(ct)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Area: <span class="form-req">*</span></label>
              <select id="ccArea" class="form-ctrl" onchange="AN.onAreaChange('cc')" required>
                ${areas.map(ar => `<option value="${esc(ar)}">${esc(ar)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Sub-Area: <span class="form-req">*</span></label>
              <select id="ccSubArea" class="form-ctrl" required>
                <option value="">-- Please Select --</option>
                ${subAreas.map(sa => `<option value="${esc(sa)}">${esc(sa)}</option>`).join("")}
              </select>
            </div>
          </div>

          <!-- Row 5: Address -->
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Address: <span class="form-req">*</span></label>
            <input id="ccAddr" class="form-ctrl" required />
          </div>

          <!-- Row 6: MAC Lock / MAC Address -->
          <div class="two-col">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">MAC Lock: <span class="form-req">*</span></label>
              <select id="ccMacLock" class="form-ctrl" onchange="AN.toggleCreateMacLock()">
                <option value="Disable" selected>Disable</option>
                <option value="Enable">Enable</option>
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">MAC Address:</label>
              <input id="ccMac" class="form-ctrl" placeholder="AA:BB:CC:DD:EE:FF" disabled />
            </div>
          </div>

          <!-- Row 7: Billing Type -->
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:6px;">Billing Type: <span class="form-req">*</span></label>
            <div style="display:flex;align-items:center;gap:18px;font-size:13px;">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="radio" name="ccBillingType" value="Variable" checked /> Variable
              </label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="radio" name="ccBillingType" value="Fixed" /> Fixed
              </label>
            </div>
          </div>

          <!-- Row 8: Description/Comment -->
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Description/Comment:</label>
            <input id="ccComment" class="form-ctrl" />
          </div>

          <!-- CONNECTION INFORMATION (Collapsed by default) -->
          <div class="edit-section-toggle" onclick="AN.toggleCreateConnInfo()">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.4px;color:#334155;">CONNECTION INFORMATION</div>
            <div id="ccConnToggleHint" style="font-size:11.5px;color:var(--an-muted);margin-top:2px;">Click to expand</div>
          </div>

          <div id="ccConnInfoBody" style="display:none;flex-direction:column;gap:14px;">
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Connection Type: <span class="form-req">*</span></label>
                <select id="ccConnType" class="form-ctrl">
                  ${connTypes.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">NAS: <span class="form-req">*</span></label>
                <select id="ccNas" class="form-ctrl">
                  ${nasOptions.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Box/POP Number:</label>
                <input id="ccBoxPopNo" class="form-ctrl" />
              </div>
            </div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Box/POP Address:</label>
                <input id="ccBoxPopAddr" class="form-ctrl" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Electricity Type/Socket:</label>
                <input id="ccElecSocket" class="form-ctrl" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Cable Type:</label>
                <input id="ccCableType" class="form-ctrl" />
              </div>
            </div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Uplink Port:</label>
                <input id="ccUplinkPort" class="form-ctrl" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Fiber Code/ID:</label>
                <input id="ccFiberCode" class="form-ctrl" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Fiber Colors:</label>
                <input id="ccFiberColors" class="form-ctrl" />
              </div>
            </div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">MC/Switch/ONU Board:</label>
                <input id="ccOnuBoard" class="form-ctrl" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Switch/ONU Port:</label>
                <input id="ccOnuPort" class="form-ctrl" />
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Backup Connection:</label>
                <input id="ccBackupConn" class="form-ctrl" />
              </div>
            </div>
          </div>

          <!-- IPTV PACKAGE & RADIUS AUTO-LINK -->
          <div style="margin-top:8px;padding-top:14px;border-top:1px solid var(--an-border);">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.4px;color:#334155;margin-bottom:8px;">IPTV PACKAGE &amp; AUTO-ADD TO IPTV PROJECT (API LINK)</div>
            <div class="three-col">
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">IPTV Package:</label>
                <select id="ccIptvPkg" class="form-ctrl">
                  <option value="">None (Internet Only)</option>
                  ${(AP ? AP.getIptvPackages(state) : []).map((ip, idx) => `<option value="${esc(ip.name)}" ${idx === 0 ? "selected" : ""}>${esc(ip.name)} — ${cur(ip.price || 0)} (${ip.screens} Scr)</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Max IPTV Screens:</label>
                <select id="ccIptvScreens" class="form-ctrl">
                  <option value="1" selected>1 Screen</option>
                  <option value="2">2 Screens</option>
                  <option value="3">3 Screens</option>
                  <option value="4">4 Screens</option>
                </select>
              </div>
              <div style="display:flex;align-items:flex-end;">
                <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #bbf7d0;border-radius:4px;background:#f0fdf4;font-size:12px;cursor:pointer;width:100%;color:#166534;">
                  <input type="checkbox" id="ccIptvAuto" checked />
                  <span><strong>Auto-add Same User &amp; Pass to IPTV API</strong></span>
                </label>
              </div>
            </div>
          </div>

          <!-- USER DOCUMENTS (CNIC) — Pre-loaded CNIC Front & Back rows matching reference -->
          <div style="margin-top:8px;padding-top:14px;border-top:1px solid var(--an-border);">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.4px;color:#334155;margin-bottom:8px;">USER DOCUMENTS (CNIC)</div>
            <button type="button" onclick="AN.addCreateDocRow()" class="btn btn-sm btn-success">Add Doc</button>
            <div id="ccDocsWrap">${renderCreateDocsTableHtml()}</div>
          </div>

          <!-- Footer Buttons -->
          <div class="edit-footer-bar">
            <button type="reset" onclick="AN.resetCreateDocs()" class="btn btn-outline" style="background:#94a3b8;border-color:#94a3b8;color:#ffffff;">Reset</button>
            <button type="submit" class="btn btn-dark">Create Customer</button>
          </div>
        </form>
      </section>
    `;
  }

  function renderPassCell(key, passVal) {
    const shown = !!(state.revealedPasswords && state.revealedPasswords[key]);
    return `
      <div style="display:flex;align-items:center;gap:5px;">
        <code style="font-size:11.5px;">${shown ? (passVal || "—") : "••••••••"}</code>
        <button type="button" onclick="AN.toggleRowPass('${key}')" class="btn btn-xs btn-outline" style="padding:1px 6px;font-size:10.5px;">${shown ? "Hide" : "Show"}</button>
      </div>
    `;
  }

  function viewSuperAdmins() {
    const list = state.superAdmins || [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>SUPER ADMIN ACCOUNTS (${list.length})</h1>
          <button onclick="AN.openModal('addSuperAdmin')" class="btn btn-sm btn-primary">+ Add Super Admin</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Username</th><th>Full Name</th><th>Role / Access</th><th>Phone / Email</th><th>Password</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:var(--an-muted);padding:18px;">No Super Admin accounts found.</td></tr>` : list.map(sa => `
                <tr>
                  <td><strong><code>${sa.username}</code></strong></td>
                  <td><strong>${sa.name}</strong></td>
                  <td><span class="badge badge-registered">${sa.roleTitle || "Super Admin"}</span></td>
                  <td style="font-size:12px;">${sa.phone || "-"}<br/><span style="color:var(--an-muted);">${sa.email || "-"}</span></td>
                  <td>${renderPassCell("sa_" + sa.id, sa.password)}</td>
                  <td><span class="badge ${sa.status === "Active" ? "badge-active" : "badge-disabled"}">${sa.status || "Active"}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <button onclick="AN.openModal('changeSuperAdminPass', '${sa.id}')" class="btn btn-xs btn-outline" title="Change Password">Change Pass</button>
                      <button onclick="AN.openModal('editSuperAdmin', '${sa.id}')" class="btn btn-xs btn-warning" title="Edit Super Admin">Edit</button>
                      <button onclick="AN.deleteSuperAdmin('${sa.id}')" class="btn btn-xs btn-danger" title="Delete Super Admin">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewDealers() {
    const isAdmin = state.role === "admin";
    const allDealers = state.dealers || [];
    const list = isAdmin ? allDealers : allDealers.slice(0, 1);
    const AP = window.AIRNOVA_AREA_PERMS;
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>${isAdmin ? `DEALER MANAGEMENT (${list.length})` : "MY DEALER ACCOUNT"}</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${isAdmin ? `<button onclick="AN.openModal('addDealer')" class="btn btn-sm btn-primary">+ Add Dealer</button>` : ""}
            <button onclick="AN.openModal('addSubDealer')" class="btn btn-sm btn-success">+ Add Sub-Dealer</button>
            <button onclick="AN.navigate('subdealers')" class="btn btn-sm btn-outline">Sub-Dealers (${(state.subDealers || []).length}) →</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Username</th><th>Dealer / Business Name</th><th>Password</th><th>Area / Phone</th><th>Wallet Balance</th><th>Margin</th><th>Role / Packages</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="9" style="text-align:center;color:var(--an-muted);padding:18px;">No Dealers added yet. Click <strong>+ Add Dealer</strong> to create one.</td></tr>` : list.map(d => {
                const sdCount = (state.subDealers || []).filter(sd => sd.parentDealer === d.name).length;
                const permCount = AP ? AP.countEnabledPerms(state, "dealer", d.id) : 0;
                const pkgCount = AP ? AP.countAssignedPkgs(state, "dealer", d.id) : 0;
                const roleName = AP ? (AP.getPerms(state, "dealer", d.id).roleName || "Dealer") : "Dealer";
                const waOn = AP ? AP.getWhatsApp(state, "dealer", d.id).connected : false;
                return `
                  <tr>
                    <td><strong><code>${d.username}</code></strong></td>
                    <td><strong>${d.name}</strong><div style="font-size:11px;color:var(--an-muted);">${d.owner || ""} · ${sdCount} Sub-Dealers</div></td>
                    <td>${renderPassCell("dl_" + d.id, d.password)}</td>
                    <td style="font-size:12px;">${d.area || "-"}<div style="color:var(--an-muted);">${d.phone || ""}</div></td>
                    <td style="font-weight:700;color:#16a34a;">${cur(d.balance || 0)}</td>
                    <td>${d.marginPct || 0}%</td>
                    <td style="font-size:11.5px;">
                      <div><span class="badge badge-info">${roleName} (${permCount})</span></div>
                      <div style="margin-top:3px;color:var(--an-muted);">${pkgCount} Packages · ${waOn ? '<span style="color:#16a34a;font-weight:700;">WA Linked</span>' : 'WA Not Scanned'}</div>
                    </td>
                    <td><span class="badge ${d.status === "Active" ? "badge-active" : "badge-disabled"}">${d.status || "Active"}</span></td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        ${isAdmin ? `<button onclick="AN.openModal('topupDealer', '${d.id}')" class="btn btn-xs btn-primary" title="Credit Dealer Wallet">+ Balance</button>` : ""}
                        ${isAdmin ? `<button onclick="AN.openModal('dealerPerms', '${d.id}')" class="btn btn-xs btn-dark" title="Permission Roles">Permissions</button>` : ""}
                        ${isAdmin ? `<button onclick="AN.openModal('dealerPkgs', '${d.id}')" class="btn btn-xs btn-success" title="Assign Packages & Rates">Packages & Rates</button>` : ""}
                        <button onclick="AN.openModal('dealerWa', '${d.id}')" class="btn btn-xs ${waOn ? "btn-success" : "btn-outline"}" style="${waOn ? "" : "border-color:#25d366;color:#15803d;"}" title="Scan WhatsApp QR">${waOn ? "WA ✓" : "WhatsApp QR"}</button>
                        <button onclick="AN.openModal('changeDealerPass', '${d.id}')" class="btn btn-xs btn-outline" title="Change Password">Pass</button>
                        <button onclick="AN.openModal('editDealer', '${d.id}')" class="btn btn-xs btn-warning" title="Edit Dealer">Edit</button>
                        ${isAdmin ? `<button onclick="AN.deleteDealer('${d.id}')" class="btn btn-xs btn-danger" title="Delete Dealer">Delete</button>` : ""}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewSubDealers() {
    const list = state.subDealers || [];
    const AP = window.AIRNOVA_AREA_PERMS;
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>SUB-DEALER MANAGEMENT (${list.length})</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${state.role === "admin" ? `<button onclick="AN.navigate('dealers')" class="btn btn-sm btn-outline">← All Dealers</button>` : ""}
            <button onclick="AN.openModal('addSubDealer')" class="btn btn-sm btn-primary">+ Add Sub-Dealer</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Username</th><th>Business Name</th><th>Parent Dealer</th><th>Password</th><th>Area</th><th>Wallet Balance</th><th>Role / Packages</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="9" style="text-align:center;color:var(--an-muted);padding:18px;">No Sub-Dealers added yet. Click <strong>+ Add Sub-Dealer</strong> to create one.</td></tr>` : list.map(sd => {
                const permCount = AP ? AP.countEnabledPerms(state, "subdealer", sd.id) : 0;
                const pkgCount = AP ? AP.countAssignedPkgs(state, "subdealer", sd.id) : 0;
                const roleName = AP ? (AP.getPerms(state, "subdealer", sd.id).roleName || "Sub-Dealer") : "Sub-Dealer";
                const waOn = AP ? AP.getWhatsApp(state, "subdealer", sd.id).connected : false;
                return `
                  <tr>
                    <td><strong><code>${sd.username}</code></strong></td>
                    <td><strong>${sd.name}</strong><div style="font-size:11px;color:var(--an-muted);">${sd.phone || ""} · ${sd.customers || 0} Users</div></td>
                    <td><span class="badge badge-info">${sd.parentDealer || "AirNova Main Dealer"}</span></td>
                    <td>${renderPassCell("sd_" + sd.id, sd.password)}</td>
                    <td>${sd.area}</td>
                    <td style="font-weight:700;color:#16a34a;">${cur(sd.balance || 0)}</td>
                    <td style="font-size:11.5px;">
                      <div><span class="badge badge-info">${roleName} (${permCount})</span></div>
                      <div style="margin-top:3px;color:var(--an-muted);">${pkgCount} Packages · ${waOn ? '<span style="color:#16a34a;font-weight:700;">WA Linked</span>' : 'WA Not Scanned'}</div>
                    </td>
                    <td><span class="badge ${(sd.status || "Active") === "Active" ? "badge-active" : "badge-disabled"}">${sd.status || "Active"}</span></td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button onclick="AN.openModal('transferBalance', '${sd.id}')" class="btn btn-xs btn-primary" title="Transfer Wallet Balance">Transfer</button>
                        <button onclick="AN.openModal('subDealerPerms', '${sd.id}')" class="btn btn-xs btn-dark" title="Permission Roles">Permissions</button>
                        <button onclick="AN.openModal('subDealerPkgs', '${sd.id}')" class="btn btn-xs btn-success" title="Assign Packages & Rates">Packages & Rates</button>
                        <button onclick="AN.openModal('subDealerWa', '${sd.id}')" class="btn btn-xs ${waOn ? "btn-success" : "btn-outline"}" style="${waOn ? "" : "border-color:#25d366;color:#15803d;"}" title="Scan WhatsApp QR">${waOn ? "WA ✓" : "WhatsApp QR"}</button>
                        <button onclick="AN.openModal('changeSubDealerPass', '${sd.id}')" class="btn btn-xs btn-outline" title="Change Password">Pass</button>
                        <button onclick="AN.openModal('editSubDealer', '${sd.id}')" class="btn btn-xs btn-warning" title="Edit Sub-Dealer">Edit</button>
                        <button onclick="AN.deleteSubDealer('${sd.id}')" class="btn btn-xs btn-danger" title="Delete Sub-Dealer">Delete</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewHRM() {
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>HRM — STAFF & RECOVERY TEAM</h1>
          <button onclick="AN.openModal('addStaff')" class="btn btn-sm btn-primary">+ Add Staff</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Area</th><th>Today's Collection</th><th>Status</th></tr></thead>
            <tbody>
              ${state.staff.map(st => `
                <tr>
                  <td><strong>${st.name}</strong></td><td>${st.role}</td><td>${st.phone}</td><td>${st.area}</td>
                  <td style="font-weight:700;color:#0284c7;">${cur(st.collectionsToday)}</td>
                  <td><span class="badge badge-active">${st.status}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewBulk() {
    const scoped = getScopedCustomers();
    const due = scoped.filter(c => c.profileStatus === "EXPIRED" || c.expirySoon);
    const cost = due.reduce((s, c) => s + ((state.packages.find(p => p.code === c.pkg) || state.packages[0]).dealerRate), 0);
    return `
      <div class="three-col" style="margin-bottom:16px;">
        <div class="panel" style="margin:0;"><div class="panel-body">
          <div class="kpi-label">Bulk Renew (Due)</div>
          <div class="kpi-value" style="font-size:22px;">${due.length} Accounts</div>
          <p style="font-size:12px;color:var(--an-muted);margin:6px 0 12px;">Wallet Cost: <strong>${cur(cost)}</strong></p>
          <button onclick="AN.runBulkRenew()" class="btn btn-primary" style="width:100%;">Renew All + Sync IPTV</button>
        </div></div>
        <div class="panel" style="margin:0;"><div class="panel-body">
          <div class="kpi-label">Bulk Customer Creation</div>
          <div class="kpi-value" style="font-size:22px;">Excel / CSV</div>
          <p style="font-size:12px;color:var(--an-muted);margin:6px 0 10px;">Import <code>.xlsx</code> / <code>.csv</code> or export sample template.</p>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button onclick="AN.openModal('bulkCreate')" class="btn btn-warning" style="width:100%;">📤 Import Excel / CSV</button>
            <div style="display:flex;gap:6px;">
              <button onclick="AN.exportBulkSample()" class="btn btn-xs btn-outline" style="flex:1;">⬇ Export Sample</button>
              <button onclick="AN.exportAllCustomersExcel()" class="btn btn-xs btn-success" style="flex:1;">⬇ Export All</button>
            </div>
          </div>
        </div></div>
        <div class="panel" style="margin:0;"><div class="panel-body">
          <div class="kpi-label">Bulk IPTV Sync</div>
          <div class="kpi-value" style="font-size:22px;">${scoped.filter(c => c.iptv && c.iptv.enabled).length} Linked</div>
          <p style="font-size:12px;color:var(--an-muted);margin:6px 0 12px;">Push RADIUS expiry & status to IPTV server.</p>
          <button onclick="AN.runBulkIptvSync()" class="btn btn-dark" style="width:100%;">Sync All IPTV Now</button>
        </div></div>
      </div>

      <section class="panel">
        <div class="panel-header"><h2>ACCOUNTS QUEUED FOR BULK RENEWAL</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Username</th><th>Name</th><th>Status</th><th>Package</th><th>Expiry</th><th>IPTV Plan</th></tr></thead>
            <tbody>
              ${due.length === 0 ? `<tr><td colspan="6" style="padding:18px;text-align:center;color:var(--an-muted);">No expired or expiring accounts right now!</td></tr>` : due.map(c => `
                <tr><td><strong>${c.username}</strong></td><td>${c.name}</td><td>${statusBadge(c.profileStatus)}</td><td>${c.pkg}</td><td>${c.expiry}</td><td>${c.iptv.plan}</td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewIptvHub() {
    const cfg = state.iptvConfig;
    const AP = window.AIRNOVA_AREA_PERMS;
    const iptvPkgs = AP ? AP.getIptvPackages(state) : [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>IPTV SERVER LINK &amp; AUTO-SYNC ENGINE (RADIUS ↔ IPTV)</h1>
          <span class="badge badge-active">${cfg.apiStatus} • ${cfg.latencyMs}ms</span>
        </div>
        <div class="panel-body two-col">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="form-label">Your IPTV Project API URL (Create/Sync Users Endpoint)</label>
              <input class="form-ctrl" value="${cfg.serverUrl || ""}" placeholder="http://127.0.0.1:8081/api/users.php" onchange="AN.updateIptvCfg('serverUrl', this.value)" />
            </div>
            <div>
              <label class="form-label">IPTV API Key / Secret Token</label>
              <input class="form-ctrl" value="${cfg.apiSecret || ""}" placeholder="Enter your IPTV project API token" onchange="AN.updateIptvCfg('apiSecret', this.value)" />
            </div>
            <div style="padding:12px;background:#f8fafc;border:1px solid var(--an-border);border-radius:5px;display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
              <strong>RADIUS ↔ IPTV Automation Rules</strong>
              <label style="display:flex;justify-content:space-between;cursor:pointer;"><span>Auto-add SAME Username &amp; Password to IPTV on Create Customer</span><input type="checkbox" ${cfg.autoCreateOnCustomer !== false ? "checked" : ""} onchange="AN.updateIptvCfg('autoCreateOnCustomer', this.checked)" /></label>
              <label style="display:flex;justify-content:space-between;cursor:pointer;"><span>Auto-activate / renew IPTV on RADIUS Recharge</span><input type="checkbox" ${cfg.autoCreateOnRecharge ? "checked" : ""} onchange="AN.updateIptvCfg('autoCreateOnRecharge', this.checked)" /></label>
              <label style="display:flex;justify-content:space-between;cursor:pointer;"><span>Auto-suspend IPTV when RADIUS expires/disables</span><input type="checkbox" ${cfg.autoSuspendOnExpiry ? "checked" : ""} onchange="AN.updateIptvCfg('autoSuspendOnExpiry', this.checked)" /></label>
              <label style="display:flex;justify-content:space-between;cursor:pointer;"><span>Sync IPTV password &amp; username with RADIUS</span><input type="checkbox" ${cfg.syncPasswordWithRadius ? "checked" : ""} onchange="AN.updateIptvCfg('syncPasswordWithRadius', this.checked)" /></label>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button onclick="AN.runBulkIptvSync()" class="btn btn-primary">Force Full Sync</button>
              <button onclick="AN.pingIptv()" class="btn btn-outline">Test IPTV API</button>
            </div>
          </div>

          <div>
            <label class="form-label">IPTV Packages (Shown in Create &amp; Edit Customer)</label>
            <form onsubmit="AN.addIptvPackage(event)" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
              <input id="ipPkgName" class="form-ctrl" style="flex:1;min-width:150px;" placeholder="IPTV Package Name (e.g. Gold 4K)" required />
              <input id="ipPkgScreens" type="number" min="1" max="8" value="2" class="form-ctrl" style="width:76px;" title="Max Screens" />
              <input id="ipPkgPrice" type="number" min="0" value="500" class="form-ctrl" style="width:90px;" placeholder="Rs." title="Price" />
              <button type="submit" class="btn btn-sm btn-success">+ Add IPTV Pkg</button>
            </form>
            <div class="table-wrap" style="border:1px solid var(--an-border);border-radius:4px;">
              <table class="data-table">
                <thead><tr><th>IPTV Package Name</th><th>Bouquet ID</th><th>Screens</th><th>Price</th><th>Action</th></tr></thead>
                <tbody>
                  ${iptvPkgs.map(p => `
                    <tr>
                      <td><strong>${p.name}</strong></td>
                      <td><code>${p.bouquetId || "-"}</code></td>
                      <td><strong>${p.screens || 1}</strong></td>
                      <td>${cur(p.price || 0)}</td>
                      <td><button type="button" onclick="AN.deleteIptvPackage(${p.id})" class="btn btn-xs btn-danger">Delete</button></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-header"><h2>LIVE IPTV SYNC & WEBHOOK LOGS</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Event</th><th>Customer</th><th>Sync Payload</th><th>Status</th></tr></thead>
            <tbody>
              ${state.iptvSyncLogs.map(l => `
                <tr><td>${l.time}</td><td><code>${l.event}</code></td><td><strong>${l.customer}</strong></td><td>${l.detail}</td><td><span class="badge badge-active">${l.status}</span></td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewAccounting() {
    const dues = getScopedCustomers().reduce((s, c) => s + (c.balance < 0 ? Math.abs(c.balance) : 0), 0);
    return `
      <div class="three-col" style="margin-bottom:16px;">
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Dealer Wallet</div><div class="kpi-value" style="color:#16a34a;font-size:24px;">${cur(state.dealerBalance)}</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Customer Receivables</div><div class="kpi-value" style="color:#dc2645;font-size:24px;">${cur(dues)}</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Sub-Dealer Balances</div><div class="kpi-value" style="color:#0284c7;font-size:24px;">${cur(state.subDealers.reduce((s,x)=>s+x.balance,0))}</div></div></div>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h1>DEALER WALLET LEDGER</h1>
          <button onclick="AN.openModal('deposit')" class="btn btn-sm btn-primary">+ Add Deposit</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Ref #</th><th>Category</th><th>Description</th><th>Amount</th><th>Balance After</th></tr></thead>
            <tbody>
              ${state.accountingLedger.map(a => `
                <tr>
                  <td>${a.date}</td><td><code>${a.ref}</code></td><td>${a.category}</td><td>${a.desc}</td>
                  <td style="font-weight:700;color:${a.type === "Credit" ? "#16a34a" : "#dc2645"};">${a.type === "Credit" ? "+" : "-"}${cur(a.amount)}</td>
                  <td><strong>${cur(a.balanceAfter)}</strong></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewLogs() {
    return `
      <section class="panel">
        <div class="panel-header"><h1>ACTIVITY LOGS (${state.activityLogs.length})</h1></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Actor</th><th>Module</th><th>Action</th><th>IP</th></tr></thead>
            <tbody>
              ${state.activityLogs.map(l => `
                <tr><td>${l.time}</td><td><strong>${l.actor}</strong></td><td><span class="badge badge-disabled">${l.module}</span></td><td>${l.action}</td><td><code>${l.ip}</code></td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewNas() {
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>NAS ROUTERS (${state.nasList.length})</h1>
          <button onclick="AN.openModal('addNas')" class="btn btn-sm btn-primary">+ Add NAS Router</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>IP Address</th><th>Vendor / Model</th><th>CoA Port</th><th>Active Sessions</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${state.nasList.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:var(--an-muted);padding:18px;">No NAS routers added yet. Click <strong>+ Add NAS Router</strong> to add one.</td></tr>` : state.nasList.map(n => `
                <tr>
                  <td><strong>${n.name}</strong></td>
                  <td><code>${n.ip}</code></td>
                  <td>${n.vendor}</td>
                  <td>${n.coaPort || 3799}</td>
                  <td><strong>${n.onlineSessions || 0}</strong></td>
                  <td><span class="badge ${n.status === "Online" ? "badge-active" : "badge-expired"}">${n.status || "Online"}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <button onclick="AN.pingNas('${n.ip}', ${n.coaPort || 3799})" class="btn btn-xs btn-outline" title="Test CoA / Disconnect">Test CoA</button>
                      <button onclick="AN.openModal('editNas', '${n.id}')" class="btn btn-xs btn-warning" title="Edit NAS Router">Edit</button>
                      <button onclick="AN.deleteNas('${n.id}')" class="btn btn-xs btn-danger" title="Delete NAS Router">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewPackages() {
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>RADIUS PACKAGES &amp; IPTV BUNDLES (${(state.packages || []).length})</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" onclick="AN.loadDefaultPostpaidPackages()" class="btn btn-xs btn-success">↻ Load 10 Postpaid Packages</button>
            <button onclick="AN.openModal('addPackage')" class="btn btn-sm btn-primary">+ New Package</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Profile Code</th>
                <th>Package Name</th>
                <th>Down / Up</th>
                <th>Usage Limit</th>
                <th>Static IP / Pool</th>
                <th>Dealer / Cust Rate</th>
                <th>Linked IPTV Bundle</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${(state.packages || []).length === 0 ? `<tr><td colspan="8" style="text-align:center;color:var(--an-muted);padding:18px;">No packages added yet. Click <strong>+ New Package</strong>.</td></tr>` : (state.packages || []).map(p => {
                const limitLabel = p.unlimited || !p.volumeGb ? "Unlimited" : `${p.volumeGb} GB${p.fupSpeed ? ` (FUP ${p.fupSpeed})` : ""}`;
                const ipLabel = p.staticIp ? `<span class="badge badge-warning">Static IP</span>` : `<span class="badge badge-info">Dynamic</span>`;
                return `
                  <tr>
                    <td><strong><code>${p.code}</code></strong><div style="font-size:11px;color:var(--an-muted);">${p.validityDays || 30} Days</div></td>
                    <td><strong>${p.name}</strong> <span class="badge badge-info" style="margin-left:4px;font-size:10.5px;">${p.billingType || "Postpaid"}</span></td>
                    <td><strong>↓ ${p.downMbps}M</strong> / ↑ ${p.upMbps}M</td>
                    <td style="font-size:12px;"><strong>${limitLabel}</strong></td>
                    <td style="font-size:12px;">${ipLabel}<div style="font-size:11px;color:var(--an-muted);">NAS Pool: ${p.ipPool || "MikroTik NAS Pool"}</div><div style="font-size:10.5px;color:#b91c1c;">Exp: ${p.expiredPool || "MikroTik Expired Pool"}</div></td>
                    <td style="font-size:12px;">Dealer: ${cur(p.dealerRate)}<div>Cust: <strong>${cur(p.customerRate)}</strong></div></td>
                    <td>${p.iptvBundled ? `<span class="badge badge-info">${p.iptvPlan}</span><div style="font-size:11px;color:var(--an-muted);">${p.iptvScreens || 1} Screen(s)</div>` : "Internet Only"}</td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button onclick="AN.openModal('editPackage', '${p.code.replace(/'/g, "\\'")}')" class="btn btn-xs btn-warning">Edit</button>
                        <button onclick="AN.deletePackage('${p.code.replace(/'/g, "\\'")}')" class="btn btn-xs btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewInvalidLogins() {
    const list = state.invalidLogins || [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>INVALID LOGINS — RADIUS REJECT LOGS (${list.length})</h1>
          <button onclick="AN.refreshInvalidLogins()" class="btn btn-sm btn-primary">Refresh Logs</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Username</th><th>NAS / BRAS</th><th>Calling MAC</th><th>RADIUS Reply</th><th>Rejection Reason</th></tr></thead>
            <tbody>
              ${list.map(r => `
                <tr>
                  <td style="white-space:nowrap;">${r.time}</td>
                  <td><strong>${r.username}</strong></td>
                  <td><code>${r.nas}</code></td>
                  <td><code>${r.mac}</code></td>
                  <td><span class="badge badge-expired">${r.reply}</span></td>
                  <td>${r.reason}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewConnectionDetails() {
    const online = getScopedCustomers().filter(c => c.networkStatus === "Online");
    const AP = window.AIRNOVA_AREA_PERMS;
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>CONNECTION DETAILS — ACTIVE PPPoE SESSIONS (${online.length})</h1>
          <span style="font-size:11.5px;color:#cbd5e1;">Live FreeRADIUS Accounting (radacct)</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Panel</th><th>Username</th><th>Name</th><th>Package</th><th>NAS / BRAS</th><th>Framed IP</th><th>MAC Address</th><th>IPTV Streams</th><th>Action</th></tr></thead>
            <tbody>
              ${online.length === 0 ? `<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--an-muted);">No active online sessions.</td></tr>` : online.map(c => `
                <tr>
                  <td>${AP && AP.renderPanelLogo ? AP.renderPanelLogo(c.panelName || "Local RADIUS", state, { compact: true, clickable: true }) : (c.panelName || "Local")}</td>
                  <td><button onclick="AN.navigate('profile', ${c.id})" class="badge badge-user">${c.username}</button></td>
                  <td>${c.name}</td>
                  <td><strong>${c.pkg || "—"}</strong></td>
                  <td><code>${c.nas}</code></td>
                  <td><code>${c.framedIp}</code></td>
                  <td><code>${c.mac}</code></td>
                  <td>${iptvBadge(c.iptv)}</td>
                  <td>
                    <div style="display:flex;gap:5px;">
                      <button onclick="AN.openModal('changePackage', ${c.id})" class="btn btn-xs btn-warning">Change Pkg</button>
                      <button onclick="AN.disconnect(${c.id})" class="btn btn-xs btn-danger">Disconnect</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function viewDistributionReport() {
    const scoped = getScopedCustomers();
    const byPkg = state.packages.map(p => {
      const list = scoped.filter(c => c.pkg === p.code);
      return {
        code: p.code,
        name: p.name,
        iptv: p.iptvBundled ? p.iptvPlan : "None",
        total: list.length,
        active: list.filter(c => c.profileStatus === "ACTIVE").length,
        online: list.filter(c => c.networkStatus === "Online").length,
        expired: list.filter(c => c.profileStatus === "EXPIRED").length,
        revenue: list.filter(c => c.profileStatus === "ACTIVE").length * p.customerRate
      };
    });
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>DISTRIBUTION REPORT — PACKAGE & IPTV BREAKDOWN</h1>
          <button onclick="AN.downloadCSV()" class="btn btn-sm btn-warning">Download CSV</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Package Code</th><th>Title</th><th>Linked IPTV Bouquet</th><th>Total Users</th><th>Active</th><th>Online</th><th>Expired</th><th>Est. Monthly Value</th></tr></thead>
            <tbody>
              ${byPkg.map(r => `
                <tr>
                  <td><strong>${r.code}</strong></td>
                  <td>${r.name}</td>
                  <td>${r.iptv !== "None" ? `<span class="badge badge-info">${r.iptv}</span>` : "—"}</td>
                  <td><strong>${r.total}</strong></td>
                  <td style="color:#16a34a;font-weight:700;">${r.active}</td>
                  <td style="color:#0284c7;font-weight:700;">${r.online}</td>
                  <td style="color:#dc2645;font-weight:700;">${r.expired}</td>
                  <td><strong>${cur(r.revenue)}</strong></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderMain() {
    const main = document.getElementById("mainContent");
    const map = {
      dashboard: viewDashboard,
      customers: viewCustomers,
      profile: viewProfile,
      editCustomer: viewEditCustomer,
      createCustomer: viewCreateCustomer,
      invalidLogins: viewInvalidLogins,
      connectionDetails: viewConnectionDetails,
      distributionReport: viewDistributionReport,
      superadmins: viewSuperAdmins,
      dealers: viewDealers,
      subdealers: viewSubDealers,
      hrm: viewHRM,
      bulk: viewBulk,
      iptv: viewIptvHub,
      accounting: viewAccounting,
      areaManagement: () => window.AIRNOVA_AREA_PERMS.renderAreaManagement(state),
      logs: viewLogs,
      nas: viewNas,
      packages: viewPackages,
      netIpPools: () => window.AIRNOVA_NET_VIEWS.renderIpPools(state),
      netPopVlans: () => window.AIRNOVA_NET_VIEWS.renderPopVlans(state),
      netStaticIps: () => window.AIRNOVA_NET_VIEWS.renderStaticIps(state),
      netPanels: () => window.AIRNOVA_AREA_PERMS.renderNetPanels(state),
      oltDevices: () => window.AIRNOVA_NET_VIEWS.renderOlts(state),
      oltOnus: () => window.AIRNOVA_NET_VIEWS.renderOnus(state),
      oltUnconfigured: () => window.AIRNOVA_NET_VIEWS.renderUnconfiguredOnus(state),
      oltPonPorts: () => window.AIRNOVA_NET_VIEWS.renderPonPorts(state),
      monTraffic: () => window.AIRNOVA_NET_VIEWS.renderLiveTraffic(state),
      monHealth: () => window.AIRNOVA_NET_VIEWS.renderDeviceHealth(state),
      monOptical: () => window.AIRNOVA_NET_VIEWS.renderOpticalAlerts(state),
      monRadius: () => window.AIRNOVA_NET_VIEWS.renderRadiusMonitor(state),
      alertsBackup: () => window.AIRNOVA_NET_VIEWS.renderAlertsBackup(state),
      whatsappAutomation: () => window.AIRNOVA_NET_VIEWS.renderWhatsAppAutomation(state),
      settingsSuperAdmin: () => window.AIRNOVA_SETTINGS_VIEWS.renderSuperAdmin(state, cur),
      settingsDealer: () => window.AIRNOVA_SETTINGS_VIEWS.renderDealer(state, cur),
      settingsSubDealer: () => window.AIRNOVA_SETTINGS_VIEWS.renderSubDealer(state, cur)
    };
    stopProfileLiveMeter();
    enforceRealOnlineStatus();
    main.innerHTML = (map[state.view] || viewDashboard)() + `<div class="footer-credit">${state.brand.footerText}</div>`;
    if (state.view === "dashboard") {
      if (state.chartsLoaded.paymentSales) drawPaymentSalesChart();
      if (state.chartsLoaded.revenue) drawRevenueChart();
    } else if (state.view === "profile") {
      startProfileLiveMeter();
    } else if (state.view === "monTraffic" && window.AIRNOVA_NET_VIEWS) {
      window.AIRNOVA_NET_VIEWS.drawLiveTrafficChart();
    } else if (state.view === "oltDevices" && window.AIRNOVA_NET_VIEWS && window.AIRNOVA_NET_VIEWS.drawOltDashboardCharts) {
      requestAnimationFrame(() => window.AIRNOVA_NET_VIEWS.drawOltDashboardCharts(state));
    } else if (state.view === "oltOnus" && window.AIRNOVA_NET_VIEWS && window.AIRNOVA_NET_VIEWS.drawOnuDetailCharts) {
      requestAnimationFrame(() => window.AIRNOVA_NET_VIEWS.drawOnuDetailCharts(state));
    }
    saveState();
  }

  // ---------------------------------------------------------------------------
  // Modals
  // ---------------------------------------------------------------------------
  function openModal(type, param) {
    const ov = document.getElementById("modalOverlay");
    const box = document.getElementById("modalBox");
    let html = "";

    if (type === "changePackage") {
      const c = state.customers.find(x => x.id === param) || state.customers[0];
      const defDate = new Date();
      defDate.setDate(defDate.getDate() + 30);
      const isoDefault = defDate.toISOString().slice(0, 10);
      const curPkgObj = state.packages.find(p => p.code === c.pkg) || state.packages[0];

      html = `
        <div style="padding:16px 20px;border-bottom:1px solid var(--an-border);display:flex;align-items:center;justify-content:space-between;">
          <h3 style="font-size:17px;font-weight:600;color:var(--an-text);margin:0;">Change Package</h3>
          <button onclick="AN.closeModal()" style="border:none;background:transparent;font-size:16px;color:var(--an-muted);cursor:pointer;">✕</button>
        </div>
        <form onsubmit="AN.submitChangePackage(event, ${c.id})" class="panel-body" style="padding:20px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:2fr 1fr;gap:12px;">
            <div>
              <label class="form-label">Username: <span style="color:#dc2645;">*</span></label>
              <input class="form-ctrl" value="${c.username}" readonly style="background:#e9ecef;color:#334155;font-weight:500;" />
            </div>
            <div>
              <label class="form-label">Status: <span style="color:#dc2645;">*</span></label>
              <input class="form-ctrl" value="${c.profileStatus}" readonly style="background:#e9ecef;color:#334155;font-weight:600;" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:2fr 1fr;gap:12px;">
            <div>
              <label class="form-label">Select Package: <span style="color:#dc2645;">*</span></label>
              <select id="chgPkgCode" class="form-ctrl" required onchange="AN.onChangePkgSelect()">
                ${state.packages.map(p => {
                  const isCur = p.code === c.pkg;
                  return `<option value="${p.code}" ${isCur ? "selected" : ""}>${p.code}${isCur ? " (Current)" : ""}</option>`;
                }).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Expiry Time: <span style="color:#dc2645;">*</span></label>
              <select id="chgExpiryTime" class="form-ctrl" disabled style="background:#f1f5f9;">
                <option value="Afternoon" selected>Afternoon</option>
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
                <option value="Midnight">Midnight</option>
              </select>
            </div>
          </div>

          <div>
            <label class="form-label">Select Action: <span style="color:#dc2645;">*</span></label>
            <select id="chgAction" class="form-ctrl" required onchange="AN.onChangePkgAction()">
              <option value="">-- Please Select --</option>
              <option value="Immediate Change">Immediate Change</option>
              <option value="Next Billing Date">Next Billing Date</option>
              <option value="Custom Date">Custom Date</option>
            </select>
          </div>

          <div id="chgCustomDateWrap" style="display:none;">
            <label class="form-label">Custom Expiry Date: <span style="color:#dc2645;">*</span></label>
            <input id="chgCustomDate" type="date" class="form-ctrl" value="${isoDefault}" />
          </div>

          <div id="chgIptvInfo" style="padding:10px 12px;border-radius:4px;background:#f8fafc;border:1px solid var(--an-border);font-size:12px;color:var(--an-muted);">
            <div><strong>Rate:</strong> Dealer ${cur(curPkgObj.dealerRate)} | Customer ${cur(curPkgObj.customerRate)}</div>
            <div style="margin-top:3px;"><strong>Linked IPTV:</strong> ${curPkgObj.iptvBundled ? `${curPkgObj.iptvPlan} (${curPkgObj.iptvScreens} Screens — Auto-Sync)` : "Internet Only (No IPTV Bundle)"}</div>
          </div>

          <div style="display:flex;justify-content:flex-end;align-items:center;gap:14px;padding-top:10px;border-top:1px solid var(--an-border);">
            <button type="button" onclick="AN.closeModal()" style="border:none;background:transparent;color:var(--an-primary);font-weight:600;cursor:pointer;padding:6px 10px;">Close</button>
            <button type="submit" class="btn btn-primary" style="padding:8px 18px;">Submit</button>
          </div>
        </form>
      `;
    } else if (type === "customize") {
      html = `
        <div class="panel-header"><h3>CUSTOMIZE BRAND & PORTAL</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitCustomize(event)" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
          <div class="two-col">
            <div><label class="form-label">ISP / Brand Name</label><input id="czName" class="form-ctrl" value="${state.brand.name}" required /></div>
            <div><label class="form-label">Tagline</label><input id="czTag" class="form-ctrl" value="${state.brand.tagline}" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Dealer Display Name</label><input id="czDealer" class="form-ctrl" value="${state.brand.dealerName}" /></div>
            <div><label class="form-label">Currency Symbol</label><input id="czCur" class="form-ctrl" value="${state.brand.currency}" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Accent Color</label><input id="czColor" type="color" class="form-ctrl" style="height:36px;padding:3px;" value="${state.brand.primaryColor}" /></div>
            <div><label class="form-label">Footer Credit</label><input id="czFooter" class="form-ctrl" value="${state.brand.footerText}" /></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:6px;">
            <button type="button" onclick="AN.resetDemo()" class="btn btn-sm btn-danger">Reset Demo Data</button>
            <div style="display:flex;gap:8px;">
              <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Brand</button>
            </div>
          </div>
        </form>
      `;
    } else if (type === "recharge" || type === "quickRecharge") {
      const c = param ? state.customers.find(x => x.id === param) : state.customers[0];
      const curPkg = state.packages.find(p => p.code === c.pkg) || state.packages[0];
      html = `
        <div class="panel-header"><h3>RECHARGE / RECEIVE PAYMENT (RS.)</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitRecharge(event)" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="form-label">Customer</label>
            <select id="rcCustId" class="form-ctrl">
              ${state.customers.map(x => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${x.username} — ${x.name} (Bal: ${fmtRs(x.balance)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label">Package (RADIUS + IPTV)</label>
            <select id="rcPkg" class="form-ctrl">
              ${state.packages.map(p => `<option value="${p.code}" ${p.code === curPkg.code ? "selected" : ""}>${p.code} — Dealer: ${cur(p.dealerRate)} | Customer: ${cur(p.customerRate)} ${p.iptvBundled ? `[+ ${p.iptvPlan}]` : ""}</option>`).join("")}
            </select>
          </div>
          <div class="two-col">
            <div><label class="form-label">Cash Received (${state.brand.currency})</label><input id="rcPaid" type="number" class="form-ctrl" value="${curPkg.customerRate}" min="0" /></div>
            <div><label class="form-label">Method</label><select id="rcMethod" class="form-ctrl"><option>Cash</option><option>JazzCash</option><option>EasyPaisa</option><option>Bank Transfer</option></select></div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input id="rcSyncIptv" type="checkbox" checked /> Auto-activate / renew linked IPTV subscription</label>
          <div style="padding:10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:4px;font-size:12px;">
            Wallet Balance: <strong>${cur(state.dealerBalance)}</strong> • New Expiry: <strong>${futureExpiry30()}</strong>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">Confirm Recharge</button>
          </div>
        </form>
      `;
    } else if (type === "addCustomer") {
      html = `
        <div class="panel-header"><h3>ADD NEW CUSTOMER</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddCustomer(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">PPPoE Username *</label><input id="acUser" class="form-ctrl" required placeholder="e.g. ali_9901" /></div>
            <div><label class="form-label">Password *</label><input id="acPass" class="form-ctrl" required value="pass1234" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Full Name *</label><input id="acName" class="form-ctrl" required /></div>
            <div><label class="form-label">Mobile No. *</label><input id="acMob" class="form-ctrl" required placeholder="0300-0009901" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">CNIC No.</label><input id="acCnic" class="form-ctrl" placeholder="37405-0009901-1" /></div>
            <div><label class="form-label">City</label><input id="acCity" class="form-ctrl" value="Rawalpindi" /></div>
          </div>
          <div><label class="form-label">Address</label><input id="acAddr" class="form-ctrl" placeholder="Street / Sector" /></div>
          <div class="two-col">
            <div><label class="form-label">Sub-Dealer</label><select id="acSd" class="form-ctrl"><option>Direct (Main Dealer)</option>${state.subDealers.map(s=>`<option>${s.name}</option>`).join("")}</select></div>
            <div><label class="form-label">Initial Package</label><select id="acPkg" class="form-ctrl"><option value="">Register Only (Pending)</option>${state.packages.map(p=>`<option value="${p.code}">${p.code}</option>`).join("")}</select></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;">
            <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Customer</button>
          </div>
        </form>
      `;
    } else if (type === "quickTools") {
      const c = state.customers.find(x => x.id === param);
      html = `
        <div class="panel-header"><h3>QUICK TOOLS — ${c.username}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <div class="panel-body two-col">
          <button onclick="AN.closeModal();AN.navigate('profile',${c.id})" class="btn btn-primary">Open Profile</button>
          <button onclick="AN.closeModal();AN.openModal('recharge',${c.id})" class="btn btn-warning">RS. Recharge</button>
          <button onclick="AN.closeModal();AN.clearMac(${c.id})" class="btn btn-outline">Clear MAC</button>
          <button onclick="AN.closeModal();AN.disconnect(${c.id})" class="btn btn-outline">CoA Disconnect</button>
          <button onclick="AN.closeModal();AN.syncIptv(${c.id})" class="btn btn-outline">Force Sync IPTV</button>
          <button onclick="AN.closeModal();AN.openModal('changePass',${c.id})" class="btn btn-dark">Change Password</button>
        </div>
      `;
    } else if (type === "changePass") {
      const c = state.customers.find(x => x.id === param);
      html = `
        <div class="panel-header"><h3>CHANGE PASSWORD — ${c.username}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitChangePass(event,${c.id})" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
          <div><label class="form-label">New Password</label><input id="cpNew" class="form-ctrl" value="${c.password}" required minlength="4" /></div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input id="cpIptv" type="checkbox" checked /> Also sync password to IPTV account</label>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-warning">Save Password</button></div>
        </form>
      `;
    } else if (type === "editCustomer") {
      const c = state.customers.find(x => x.id === param);
      html = `
        <div class="panel-header"><h3>EDIT CUSTOMER — ${c.username}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditCustomer(event,${c.id})" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="form-label">Name</label><input id="ecName" class="form-ctrl" value="${c.name}" required /></div>
          <div class="two-col">
            <div><label class="form-label">Mobile</label><input id="ecMob" class="form-ctrl" value="${c.mobile}" /></div>
            <div><label class="form-label">CNIC</label><input id="ecCnic" class="form-ctrl" value="${c.cnic}" /></div>
          </div>
          <div><label class="form-label">Address</label><input id="ecAddr" class="form-ctrl" value="${c.address}" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form>
      `;
    } else if (type === "bulkCreate") {
      const AP = window.AIRNOVA_AREA_PERMS;
      const defPanel = (state.activePanel && state.activePanel !== "ALL") ? state.activePanel : "Local RADIUS";
      const panelOpts = Array.from(new Set(["Local RADIUS", ...(state.ispPanels || []).map(p => p.name), defPanel]));
      html = `
        <div class="panel-header"><h3>BULK CUSTOMER CREATION (EXCEL / CSV IMPORT)</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitBulkCreate(event)" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
          <div style="padding:10px 12px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <label class="form-label" style="margin:0;color:#1e3a8a;">0. Select Target ISP Panel (Is Panel mai Data Import Hoga) *</label>
              <span id="bcPanelLogoPreview">${AP && AP.renderPanelLogo ? AP.renderPanelLogo(defPanel, state, { showFullName: true }) : defPanel}</span>
            </div>
            <select id="bcPanelName" class="form-ctrl" onchange="AN.onBulkPanelChange(this.value)">
              ${panelOpts.map(pn => `<option value="${pn.replace(/"/g, "&quot;")}" ${defPanel === pn ? "selected" : ""}>${pn}</option>`).join("")}
            </select>
            <div style="font-size:11px;color:#1e40af;margin-top:4px;">Saray import hone walay customers upar selected panel mai add honge (ya Excel ke 9th column <code>panel</code> mai alag panel name bhi de sakte hain).</div>
          </div>

          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:6px;">
            <div>
              <strong style="font-size:12.5px;">1. Download Sample Excel / CSV Template</strong>
              <div style="font-size:11.5px;color:var(--an-muted);">Columns: <code>username,full_name,mobile,city,cnic,address,password,package,panel</code></div>
            </div>
            <button type="button" onclick="AN.exportBulkSample()" class="btn btn-sm btn-success">⬇ Export Sample (Excel/CSV)</button>
          </div>

          <div style="padding:10px;background:#ffffff;border:1px dashed #94a3b8;border-radius:6px;">
            <label class="form-label" style="margin-bottom:6px;display:block;">2. Import Excel (<code>.xlsx</code>, <code>.xls</code>) or <code>.csv</code> File</label>
            <input type="file" id="bcExcelFile" accept=".xlsx,.xls,.csv" class="form-ctrl" onchange="AN.handleBulkExcelFile(this)" />
            <div id="bcFileStatus" style="font-size:11.5px;color:#0284c7;margin-top:6px;">Select an Excel/CSV file or paste rows below.</div>
          </div>

          <div>
            <label class="form-label">3. Preview / Manual CSV Rows</label>
            <textarea id="bcCsv" rows="5" class="form-ctrl" style="font-family:monospace;font-size:12px;">imran_4401,Imran Shah,0300-0004401,Islamabad,61101-1234567-1,G-11 Markaz,Pass@1234,DIS-20Mb-True,${defPanel}\nasad_4402,Asad Mahmood,0311-0004402,Rawalpindi,37405-7654321-3,Satellite Town,Pass@1234,DIS-50Mb-True,${defPanel}</textarea>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-warning">📤 Import Customers</button>
          </div>
        </form>
      `;
    } else if (type === "deposit") {
      html = `
        <div class="panel-header"><h3>ADD DEALER WALLET DEPOSIT</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitDeposit(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="form-label">Amount (${state.brand.currency})</label><input id="depAmt" type="number" class="form-ctrl" value="15000" min="500" required /></div>
          <div><label class="form-label">Reference / Bank</label><input id="depNote" class="form-ctrl" value="HBL Online Deposit" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Credit Wallet</button></div>
        </form>
      `;
    } else if (type === "transferBalance") {
      const sd = state.subDealers.find(x => x.id === param);
      html = `
        <div class="panel-header"><h3>TRANSFER BALANCE → ${sd.name}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitTransfer(event,'${sd.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:12px;color:var(--an-muted);">Available Wallet: <strong>${cur(state.dealerBalance)}</strong></div>
          <div><label class="form-label">Amount</label><input id="trfAmt" type="number" class="form-ctrl" value="5000" min="100" max="${state.dealerBalance}" required /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Transfer</button></div>
        </form>
      `;
    } else if (type === "addSuperAdmin") {
      html = `
        <div class="panel-header"><h3>ADD SUPER ADMIN ACCOUNT</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddSuperAdmin(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Username *</label><input id="saUser" class="form-ctrl" required placeholder="admin_ops" /></div>
            <div><label class="form-label">Password *</label><input id="saPass" type="text" class="form-ctrl" required placeholder="Admin@2026" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Full Name *</label><input id="saName" class="form-ctrl" required placeholder="Operations Manager" /></div>
            <div><label class="form-label">Role / Title</label><input id="saRoleTitle" class="form-ctrl" value="Super Admin" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Phone</label><input id="saPhone" class="form-ctrl" placeholder="0300-1112233" /></div>
            <div><label class="form-label">Email</label><input id="saEmail" type="email" class="form-ctrl" placeholder="ops@airnova.pk" /></div>
          </div>
          <div>
            <label class="form-label">Status</label>
            <select id="saStatus" class="form-ctrl"><option value="Active">Active</option><option value="Disabled">Disabled</option></select>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Create Super Admin</button></div>
        </form>
      `;
    } else if (type === "editSuperAdmin") {
      const sa = (state.superAdmins || []).find(x => x.id === param);
      if (!sa) return;
      const escAttr = v => String(v ?? "").replace(/"/g, "&quot;");
      html = `
        <div class="panel-header"><h3>EDIT SUPER ADMIN — ${escAttr(sa.username)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditSuperAdmin(event, '${sa.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Username *</label><input id="editSaUser" class="form-ctrl" value="${escAttr(sa.username)}" required /></div>
            <div><label class="form-label">Full Name *</label><input id="editSaName" class="form-ctrl" value="${escAttr(sa.name)}" required /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Role / Title</label><input id="editSaRoleTitle" class="form-ctrl" value="${escAttr(sa.roleTitle || "Super Admin")}" /></div>
            <div><label class="form-label">Status</label><select id="editSaStatus" class="form-ctrl"><option value="Active" ${(sa.status || "Active") === "Active" ? "selected" : ""}>Active</option><option value="Disabled" ${sa.status === "Disabled" ? "selected" : ""}>Disabled</option></select></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Phone</label><input id="editSaPhone" class="form-ctrl" value="${escAttr(sa.phone)}" /></div>
            <div><label class="form-label">Email</label><input id="editSaEmail" type="email" class="form-ctrl" value="${escAttr(sa.email)}" /></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `;
    } else if (type === "changeSuperAdminPass") {
      const sa = (state.superAdmins || []).find(x => x.id === param);
      if (!sa) return;
      html = `
        <div class="panel-header"><h3>CHANGE PASSWORD — ${sa.username} (Super Admin)</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitChangeSuperAdminPass(event, '${sa.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="form-label">Current Password</label><input class="form-ctrl" value="${sa.password || ""}" readonly style="background:#f8fafc;" /></div>
          <div><label class="form-label">New Password *</label><input id="saNewPass" type="text" class="form-ctrl" required minlength="4" placeholder="Enter new password" /></div>
          <div><label class="form-label">Confirm New Password *</label><input id="saConfPass" type="text" class="form-ctrl" required minlength="4" placeholder="Re-enter new password" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Update Password</button></div>
        </form>
      `;
    } else if (type === "addDealer") {
      html = `
        <div class="panel-header"><h3>ADD NEW DEALER</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddDealer(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Username *</label><input id="dlUser" class="form-ctrl" required placeholder="lahore_fiber" /></div>
            <div><label class="form-label">Password *</label><input id="dlPass" type="text" class="form-ctrl" required placeholder="Dealer@123" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Dealer / Business Name *</label><input id="dlName" class="form-ctrl" required placeholder="Lahore Fiber Networks" /></div>
            <div><label class="form-label">Owner / Contact Name</label><input id="dlOwner" class="form-ctrl" placeholder="Kashif Ali" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Phone</label><input id="dlPhone" class="form-ctrl" placeholder="0300-5500300" /></div>
            <div><label class="form-label">Area / City *</label><input id="dlArea" class="form-ctrl" required placeholder="Islamabad / Rawalpindi" /></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">Opening Balance (${state.brand.currency})</label><input id="dlBal" type="number" class="form-ctrl" value="10000" min="0" /></div>
            <div><label class="form-label">Margin %</label><input id="dlMargin" type="number" class="form-ctrl" value="15" min="0" max="50" /></div>
            <div><label class="form-label">Status</label><select id="dlStatus" class="form-ctrl"><option value="Active">Active</option><option value="Disabled">Disabled</option></select></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Create Dealer</button></div>
        </form>
      `;
    } else if (type === "editDealer") {
      const d = (state.dealers || []).find(x => x.id === param);
      if (!d) return;
      const escAttr = v => String(v ?? "").replace(/"/g, "&quot;");
      html = `
        <div class="panel-header"><h3>EDIT DEALER — ${escAttr(d.username)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditDealer(event, '${d.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Username *</label><input id="editDlUser" class="form-ctrl" value="${escAttr(d.username)}" required /></div>
            <div><label class="form-label">Dealer / Business Name *</label><input id="editDlName" class="form-ctrl" value="${escAttr(d.name)}" required /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Owner / Contact Name</label><input id="editDlOwner" class="form-ctrl" value="${escAttr(d.owner)}" /></div>
            <div><label class="form-label">Phone</label><input id="editDlPhone" class="form-ctrl" value="${escAttr(d.phone)}" /></div>
          </div>
          <div><label class="form-label">Area / City *</label><input id="editDlArea" class="form-ctrl" value="${escAttr(d.area)}" required /></div>
          <div class="three-col">
            <div><label class="form-label">Wallet Balance (${state.brand.currency})</label><input id="editDlBal" type="number" class="form-ctrl" value="${d.balance || 0}" ${state.role !== "admin" ? "readonly" : ""} /></div>
            <div><label class="form-label">Margin %</label><input id="editDlMargin" type="number" class="form-ctrl" value="${d.marginPct || 15}" min="0" max="50" /></div>
            <div><label class="form-label">Status</label><select id="editDlStatus" class="form-ctrl"><option value="Active" ${(d.status || "Active") === "Active" ? "selected" : ""}>Active</option><option value="Disabled" ${d.status === "Disabled" ? "selected" : ""}>Disabled</option></select></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `;
    } else if (type === "changeDealerPass") {
      const d = (state.dealers || []).find(x => x.id === param);
      if (!d) return;
      html = `
        <div class="panel-header"><h3>CHANGE PASSWORD — ${d.username} (Dealer)</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitChangeDealerPass(event, '${d.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="form-label">Current Password</label><input class="form-ctrl" value="${d.password || ""}" readonly style="background:#f8fafc;" /></div>
          <div><label class="form-label">New Password *</label><input id="dlNewPass" type="text" class="form-ctrl" required minlength="4" placeholder="Enter new password" /></div>
          <div><label class="form-label">Confirm New Password *</label><input id="dlConfPass" type="text" class="form-ctrl" required minlength="4" placeholder="Re-enter new password" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Update Password</button></div>
        </form>
      `;
    } else if (type === "topupDealer") {
      const d = (state.dealers || []).find(x => x.id === param);
      if (!d) return;
      html = `
        <div class="panel-header"><h3>ADD DEALER BALANCE → ${d.name}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitTopupDealer(event, '${d.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:12px;color:var(--an-muted);">Current Balance: <strong>${cur(d.balance || 0)}</strong></div>
          <div><label class="form-label">Credit Amount (${state.brand.currency}) *</label><input id="dlTopupAmt" type="number" class="form-ctrl" value="20000" min="100" required /></div>
          <div><label class="form-label">Reference / Note</label><input id="dlTopupNote" class="form-ctrl" value="Super Admin Wallet Credit" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Credit Dealer</button></div>
        </form>
      `;
    } else if (type === "addSubDealer") {
      const dealerNames = (state.dealers || []).map(d => d.name);
      if (!dealerNames.length) dealerNames.push("AirNova Main Dealer");
      html = `
        <div class="panel-header"><h3>ADD SUB-DEALER</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddSubDealer(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Username *</label><input id="sdUser" class="form-ctrl" required placeholder="f11_fiber" /></div>
            <div><label class="form-label">Password *</label><input id="sdPass" type="text" class="form-ctrl" required placeholder="Sub@1234" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Business / Shop Name *</label><input id="sdName" class="form-ctrl" required placeholder="F-11 Fiber Point" /></div>
            <div>
              <label class="form-label">Parent Dealer</label>
              <select id="sdParent" class="form-ctrl">${dealerNames.map(dn => `<option value="${dn}">${dn}</option>`).join("")}</select>
            </div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Area *</label><input id="sdArea" class="form-ctrl" required placeholder="Sector F-11, Islamabad" /></div>
            <div><label class="form-label">Phone</label><input id="sdPhone" class="form-ctrl" placeholder="0301-5509988" /></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">Opening Balance</label><input id="sdBal" type="number" class="form-ctrl" value="0" min="0" /></div>
            <div><label class="form-label">Margin %</label><input id="sdMargin" type="number" class="form-ctrl" value="10" min="0" max="50" /></div>
            <div><label class="form-label">Status</label><select id="sdStatus" class="form-ctrl"><option value="Active">Active</option><option value="Disabled">Disabled</option></select></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Create Sub-Dealer</button></div>
        </form>
      `;
    } else if (type === "editSubDealer") {
      const sd = (state.subDealers || []).find(x => x.id === param);
      if (!sd) return;
      const escAttr = v => String(v ?? "").replace(/"/g, "&quot;");
      const dealerNames = Array.from(new Set([...(state.dealers || []).map(d => d.name), sd.parentDealer, "AirNova Main Dealer"].filter(Boolean)));
      html = `
        <div class="panel-header"><h3>EDIT SUB-DEALER — ${escAttr(sd.username)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditSubDealer(event, '${sd.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Username *</label><input id="editSdUser" class="form-ctrl" value="${escAttr(sd.username)}" required /></div>
            <div><label class="form-label">Business / Shop Name *</label><input id="editSdName" class="form-ctrl" value="${escAttr(sd.name)}" required /></div>
          </div>
          <div class="two-col">
            <div>
              <label class="form-label">Parent Dealer</label>
              <select id="editSdParent" class="form-ctrl">${dealerNames.map(dn => `<option value="${escAttr(dn)}" ${sd.parentDealer === dn ? "selected" : ""}>${dn}</option>`).join("")}</select>
            </div>
            <div><label class="form-label">Phone</label><input id="editSdPhone" class="form-ctrl" value="${escAttr(sd.phone)}" /></div>
          </div>
          <div><label class="form-label">Area *</label><input id="editSdArea" class="form-ctrl" value="${escAttr(sd.area)}" required /></div>
          <div class="three-col">
            <div><label class="form-label">Wallet Balance</label><input id="editSdBal" type="number" class="form-ctrl" value="${sd.balance || 0}" /></div>
            <div><label class="form-label">Margin %</label><input id="editSdMargin" type="number" class="form-ctrl" value="${sd.marginPct || 10}" min="0" max="50" /></div>
            <div><label class="form-label">Status</label><select id="editSdStatus" class="form-ctrl"><option value="Active" ${(sd.status || "Active") === "Active" ? "selected" : ""}>Active</option><option value="Disabled" ${sd.status === "Disabled" ? "selected" : ""}>Disabled</option></select></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `;
    } else if (type === "changeSubDealerPass") {
      const sd = (state.subDealers || []).find(x => x.id === param);
      if (!sd) return;
      html = `
        <div class="panel-header"><h3>CHANGE PASSWORD — ${sd.username} (Sub-Dealer)</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitChangeSubDealerPass(event, '${sd.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="form-label">Current Password</label><input class="form-ctrl" value="${sd.password || ""}" readonly style="background:#f8fafc;" /></div>
          <div><label class="form-label">New Password *</label><input id="sdNewPass" type="text" class="form-ctrl" required minlength="4" placeholder="Enter new password" /></div>
          <div><label class="form-label">Confirm New Password *</label><input id="sdConfPass" type="text" class="form-ctrl" required minlength="4" placeholder="Re-enter new password" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Update Password</button></div>
        </form>
      `;
    } else if (type === "addStaff") {
      html = `
        <div class="panel-header"><h3>ADD HRM STAFF</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddStaff(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="form-label">Full Name</label><input id="stName" class="form-ctrl" required /></div>
          <div class="two-col">
            <div><label class="form-label">Role</label><select id="stRole" class="form-ctrl"><option>Recovery Officer</option><option>FTTH Technician</option><option>Billing Operator</option></select></div>
            <div><label class="form-label">Phone</label><input id="stPhone" class="form-ctrl" required /></div>
          </div>
          <div><label class="form-label">Area</label><input id="stArea" class="form-ctrl" value="Tarnol Zone" /></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form>
      `;
    } else if (type === "addNas") {
      const catalog = (window.AIRNOVA_CONFIG && window.AIRNOVA_CONFIG.nasVendorModels) || {};
      const brands = Object.keys(catalog);
      const defBrand = brands[0] || "MikroTik";
      const defModels = catalog[defBrand] || [];
      html = `
        <div class="panel-header"><h3>ADD NAS ROUTER</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddNas(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">NAS Name *</label><input id="nasName" class="form-ctrl" required placeholder="MT-ISB-03" /></div>
            <div><label class="form-label">IP Address *</label><input id="nasIp" class="form-ctrl" required placeholder="103.255.4.55" /></div>
          </div>
          <div class="two-col">
            <div>
              <label class="form-label">Router Vendor / Brand *</label>
              <select id="nasBrand" class="form-ctrl" onchange="AN.onNasBrandChange('nas')">
                ${brands.map(b => `<option value="${b}">${b}</option>`).join("")}
                <option value="Other">Other / Custom</option>
              </select>
            </div>
            <div>
              <label class="form-label">Router Model *</label>
              <select id="nasModel" class="form-ctrl" onchange="AN.onNasModelChange('nas')">
                ${defModels.map(m => `<option value="${m}">${m}</option>`).join("")}
                <option value="__custom__">-- Custom Model --</option>
              </select>
            </div>
          </div>
          <div id="nasCustomWrap" style="display:none;">
            <label class="form-label">Custom Vendor / Model Name *</label>
            <input id="nasCustomModel" class="form-ctrl" placeholder="e.g. MikroTik CCR2004 / Custom Router" />
          </div>
          <div class="two-col">
            <div><label class="form-label">Radius Secret *</label><input id="nasSecret" class="form-ctrl" value="123456" required /></div>
            <div style="display:flex;align-items:flex-end;">
              <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;font-size:12.5px;width:100%;cursor:pointer;">
                <input type="checkbox" id="nasApiOn" checked />
                <span><strong>Enable RouterOS API</strong></span>
              </label>
            </div>
          </div>
          <div class="two-col">
            <div><label class="form-label">NAS Username (RouterOS API)</label><input id="nasApiUser" class="form-ctrl" placeholder="zawarnd786" /></div>
            <div><label class="form-label">NAS Password (RouterOS API)</label><input id="nasApiPass" class="form-ctrl" placeholder="••••••••" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">API Port *</label><input id="nasApiPort" type="number" class="form-ctrl" value="8728" required /></div>
            <div><label class="form-label">Incoming Port (CoA) *</label><input id="nasCoaPort" type="number" class="form-ctrl" value="3799" required /></div>
          </div>
          <div class="two-col">
            <div>
              <label class="form-label">Connection / NAS Type</label>
              <select id="nasType" class="form-ctrl">
                <option value="Radius PPPoE">Radius PPPoE</option>
                <option value="Hotspot">Hotspot</option>
                <option value="IPoE / DHCP">IPoE / DHCP</option>
                <option value="BNG / BRAS">BNG / BRAS</option>
              </select>
            </div>
            <div>
              <label class="form-label">Status</label>
              <select id="nasStatus" class="form-ctrl"><option value="Online">Online</option><option value="Offline">Offline</option></select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Add NAS Router</button></div>
        </form>
      `;
    } else if (type === "editNas") {
      const n = state.nasList.find(x => x.id === param);
      if (!n) return;
      const escAttr = v => String(v ?? "").replace(/"/g, "&quot;");
      const catalog = (window.AIRNOVA_CONFIG && window.AIRNOVA_CONFIG.nasVendorModels) || {};
      const brands = Object.keys(catalog);
      const curVendor = String(n.vendor || "");
      let selBrand = n.brand && catalog[n.brand] ? n.brand : "";
      if (!selBrand) {
        selBrand = brands.find(b => (catalog[b] || []).includes(curVendor))
          || brands.find(b => curVendor.toLowerCase().includes(b.split(" ")[0].toLowerCase()))
          || "Other";
      }
      const brandModels = catalog[selBrand] || [];
      const exactModel = brandModels.includes(curVendor) ? curVendor : "__custom__";
      const showCustom = selBrand === "Other" || exactModel === "__custom__";
      html = `
        <div class="panel-header"><h3>EDIT NAS ROUTER — ${escAttr(n.name)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditNas(event, '${n.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">NAS IP *</label><input id="editNasIp" class="form-ctrl" value="${escAttr(n.ip)}" required /></div>
            <div><label class="form-label">NAS Name *</label><input id="editNasName" class="form-ctrl" value="${escAttr(n.name)}" required /></div>
          </div>
          <div class="two-col">
            <div>
              <label class="form-label">Router Vendor / Brand *</label>
              <select id="editNasBrand" class="form-ctrl" onchange="AN.onNasBrandChange('editNas')">
                ${brands.map(b => `<option value="${b}" ${selBrand === b ? "selected" : ""}>${b}</option>`).join("")}
                <option value="Other" ${selBrand === "Other" ? "selected" : ""}>Other / Custom</option>
              </select>
            </div>
            <div>
              <label class="form-label">Router Model *</label>
              <select id="editNasModel" class="form-ctrl" onchange="AN.onNasModelChange('editNas')">
                ${brandModels.map(m => `<option value="${escAttr(m)}" ${exactModel === m ? "selected" : ""}>${m}</option>`).join("")}
                <option value="__custom__" ${exactModel === "__custom__" ? "selected" : ""}>-- Custom Model --</option>
              </select>
            </div>
          </div>
          <div id="editNasCustomWrap" style="display:${showCustom ? "block" : "none"};">
            <label class="form-label">Custom Vendor / Model Name *</label>
            <input id="editNasCustomModel" class="form-ctrl" value="${escAttr(curVendor)}" placeholder="Enter custom router model" />
          </div>
          <div class="two-col">
            <div><label class="form-label">Radius Secret *</label><input id="editNasSecret" class="form-ctrl" value="${escAttr(n.secret || "123456")}" required /></div>
            <div style="display:flex;align-items:flex-end;">
              <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;font-size:12.5px;width:100%;cursor:pointer;">
                <input type="checkbox" id="editNasApiOn" ${n.apiEnabled !== false ? "checked" : ""} />
                <span><strong>Enable RouterOS API</strong></span>
              </label>
            </div>
          </div>
          <div class="two-col">
            <div><label class="form-label">NAS Username *</label><input id="editNasApiUser" class="form-ctrl" value="${escAttr(n.apiUser || "")}" placeholder="zawarnd786" /></div>
            <div><label class="form-label">NAS Password *</label><input id="editNasApiPass" class="form-ctrl" value="${escAttr(n.apiPass || "")}" placeholder="••••••••" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">API Port *</label><input id="editNasApiPort" type="number" class="form-ctrl" value="${n.apiPort || 8728}" required /></div>
            <div><label class="form-label">Incoming Port (CoA) *</label><input id="editNasCoaPort" type="number" class="form-ctrl" value="${n.coaPort || 3799}" required /></div>
          </div>
          <div class="two-col">
            <div>
              <label class="form-label">Connection / NAS Type</label>
              <select id="editNasType" class="form-ctrl">
                ${["Radius PPPoE","Hotspot","IPoE / DHCP","BNG / BRAS"].map(t => `<option value="${t}" ${(n.type || "Radius PPPoE") === t ? "selected" : ""}>${t}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Status</label>
              <select id="editNasStatus" class="form-ctrl">
                <option value="Online" ${(n.status || "Online") === "Online" ? "selected" : ""}>Online</option>
                <option value="Offline" ${n.status === "Offline" ? "selected" : ""}>Offline</option>
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Update NAS Settings</button></div>
        </form>
      `;
    } else if (type === "addPackage" || type === "editPackage") {
      const isEdit = type === "editPackage";
      const existing = isEdit ? (state.packages || []).find(x => x.code === param) : null;
      if (isEdit && !existing) return;
      const p = existing || {
        code: "", name: "", downMbps: 35, upMbps: 20, volumeGb: 1250, unlimited: true,
        fupSpeed: "None", staticIp: false, ipPool: "MikroTik NAS Pool", expiredPool: "MikroTik Expired Pool",
        validityDays: 30, dealerRate: 2800, subDealerRate: 3100, customerRate: 3600,
        iptvBundled: true, iptvPlan: "", iptvScreens: 2
      };
      const AP = window.AIRNOVA_AREA_PERMS;
      const iptvPkgs = AP ? AP.getIptvPackages(state) : [];
      const pools = Array.from(new Set(["MikroTik NAS Pool", p.ipPool, ...(state.ipPools || []).map(x => x.name)].filter(Boolean)));
      const expPools = Array.from(new Set(["MikroTik Expired Pool", "expired_pool", p.expiredPool, ...pools].filter(Boolean)));
      html = `
        <div class="panel-header"><h3>${isEdit ? `EDIT PACKAGE — ${p.code}` : "CREATE PACKAGE + IPTV BUNDLE"}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.${isEdit ? `submitEditPackage(event, '${p.code.replace(/'/g, "\\'")}')` : "submitAddPackage(event)"}" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="three-col">
            <div><label class="form-label">Profile Code *</label><input id="pkCode" class="form-ctrl" value="${p.code}" required placeholder="DIS-35Mb-True" /></div>
            <div><label class="form-label">Package Name *</label><input id="pkName" class="form-ctrl" value="${p.name}" required placeholder="35 Mbps Fiber + IPTV" /></div>
            <div><label class="form-label">Validity (Days) *</label><input id="pkDays" type="number" min="1" class="form-ctrl" value="${p.validityDays || 30}" required /></div>
          </div>

          <div class="three-col">
            <div><label class="form-label">Download Speed (Mbps) *</label><input id="pkDown" type="number" min="1" class="form-ctrl" value="${p.downMbps || 35}" required /></div>
            <div><label class="form-label">Upload Speed (Mbps) *</label><input id="pkUp" type="number" min="1" class="form-ctrl" value="${p.upMbps || 20}" required /></div>
            <div><label class="form-label">FUP Speed After Limit</label><input id="pkFup" class="form-ctrl" value="${p.fupSpeed || "None"}" placeholder="e.g. 2M/2M or None" /></div>
          </div>

          <div class="three-col" style="align-items:end;">
            <div>
              <label class="form-label">Usage / Data Limit (GB)</label>
              <input id="pkVolGb" type="number" min="0" class="form-ctrl" value="${p.unlimited ? 0 : (p.volumeGb || 1250)}" ${p.unlimited ? "disabled" : ""} />
            </div>
            <div>
              <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;font-size:12px;cursor:pointer;">
                <input type="checkbox" id="pkUnlimited" ${p.unlimited ? "checked" : ""} onchange="document.getElementById('pkVolGb').disabled=this.checked" />
                <span><strong>Unlimited Data</strong></span>
              </label>
            </div>
            <div>
              <label class="form-label">IP Type (Static / Dynamic) *</label>
              <select id="pkStaticIp" class="form-ctrl">
                <option value="0" ${!p.staticIp ? "selected" : ""}>Dynamic Pool IP (MikroTik NAS)</option>
                <option value="1" ${p.staticIp ? "selected" : ""}>Static IP Enabled</option>
              </select>
            </div>
          </div>

          <div class="two-col">
            <div>
              <label class="form-label">MikroTik NAS IP Pool (apna MikroTik /ip pool naam likhein)</label>
              <input id="pkPool" list="mtPoolSuggestions" class="form-ctrl" value="${p.ipPool || "MikroTik NAS Pool"}" placeholder="MikroTik NAS Pool (Auto) ya apna pool naam" />
              <datalist id="mtPoolSuggestions">
                ${pools.map(pl => `<option value="${pl}"></option>`).join("")}
              </datalist>
            </div>
            <div>
              <label class="form-label">MikroTik Expired IP Pool (optional)</label>
              <input id="pkExpiredPool" list="mtExpPoolSuggestions" class="form-ctrl" value="${p.expiredPool || "MikroTik Expired Pool"}" placeholder="MikroTik Expired Pool ya apna pool naam" />
              <datalist id="mtExpPoolSuggestions">
                ${expPools.map(pl => `<option value="${pl}"></option>`).join("")}
              </datalist>
            </div>
          </div>

          <div class="three-col" style="gap:8px;">
            <div><label class="form-label">Dealer Rate *</label><input id="pkDR" type="number" min="0" class="form-ctrl" value="${p.dealerRate || 0}" required /></div>
            <div><label class="form-label">Sub-Dealer Rate</label><input id="pkSR" type="number" min="0" class="form-ctrl" value="${p.subDealerRate || Math.round((p.dealerRate || 0) * 1.05)}" /></div>
            <div><label class="form-label">Customer Rate *</label><input id="pkCR" type="number" min="0" class="form-ctrl" value="${p.customerRate || 0}" required /></div>
          </div>

          <div class="two-col">
            <div>
              <label class="form-label">Linked IPTV Package</label>
              <select id="pkIptv" class="form-ctrl">
                <option value="">None (Internet Only)</option>
                ${iptvPkgs.map(ip => `<option value="${ip.name}" ${p.iptvPlan === ip.name ? "selected" : ""}>${ip.name} (${ip.screens} Scr)</option>`).join("")}
                ${p.iptvPlan && !iptvPkgs.some(ip => ip.name === p.iptvPlan) ? `<option value="${p.iptvPlan}" selected>${p.iptvPlan}</option>` : ""}
              </select>
            </div>
            <div>
              <label class="form-label">IPTV Max Screens</label>
              <select id="pkIptvScreens" class="form-ctrl">
                ${[0,1,2,3,4].map(n => `<option value="${n}" ${(p.iptvScreens || 0) === n ? "selected" : ""}>${n === 0 ? "0 (None)" : n + " Screen(s)"}</option>`).join("")}
              </select>
            </div>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
            <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Package Changes" : "Create Package"}</button>
          </div>
        </form>
      `;
    } else if (type === "addIspPanel" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderIspPanelModal(state, null);
    } else if (type === "editIspPanel" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderIspPanelModal(state, param);
    } else if (type === "syncIspPanel" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderPanelSyncModal(state, param);
    } else if (type === "addIpPool") {
      html = `
        <div class="panel-header"><h3>ADD IP POOL</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddIpPool(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Pool Name *</label><input id="ipPoolName" class="form-ctrl" required placeholder="pppoe_pool_g13" /></div>
            <div><label class="form-label">Subnet CIDR *</label><input id="ipPoolCidr" class="form-ctrl" required placeholder="100.64.40.0/24" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">IP Range</label><input id="ipPoolRange" class="form-ctrl" placeholder="100.64.40.2 - 100.64.40.254" /></div>
            <div><label class="form-label">Total Usable IPs</label><input id="ipPoolTotal" type="number" class="form-ctrl" value="254" required /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">NAS Router</label><select id="ipPoolNas" class="form-ctrl"><option value="ALL NAS">ALL NAS</option>${state.nasList.map(n=>`<option value="${n.name}">${n.name}</option>`).join("")}</select></div>
            <div><label class="form-label">Pool Type</label><select id="ipPoolType" class="form-ctrl"><option>Dynamic CGNAT</option><option>Static Public</option><option>Expired Redirect</option></select></div>
          </div>
          <div>
            <label class="form-label">Status</label>
            <select id="ipPoolStatus" class="form-ctrl"><option value="Active">Active</option><option value="Disabled">Disabled</option></select>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Add Pool</button></div>
        </form>
      `;
    } else if (type === "editIpPool") {
      const p = (state.ipPools || []).find(x => x.id === param);
      if (!p) return;
      const escAttr = v => String(v ?? "").replace(/"/g, "&quot;");
      const nasOpts = Array.from(new Set(["ALL NAS", ...state.nasList.map(n => n.name), p.nas].filter(Boolean)));
      html = `
        <div class="panel-header"><h3>EDIT IP POOL — ${escAttr(p.name)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditIpPool(event, '${p.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">Pool Name *</label><input id="editIpPoolName" class="form-ctrl" value="${escAttr(p.name)}" required /></div>
            <div><label class="form-label">Subnet CIDR *</label><input id="editIpPoolCidr" class="form-ctrl" value="${escAttr(p.cidr)}" required /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">IP Range *</label><input id="editIpPoolRange" class="form-ctrl" value="${escAttr(p.range)}" required /></div>
            <div><label class="form-label">Total Usable IPs *</label><input id="editIpPoolTotal" type="number" class="form-ctrl" value="${p.total || 254}" required /></div>
          </div>
          <div class="two-col">
            <div>
              <label class="form-label">NAS Router</label>
              <select id="editIpPoolNas" class="form-ctrl">${nasOpts.map(name => `<option value="${escAttr(name)}" ${p.nas === name ? "selected" : ""}>${name}</option>`).join("")}</select>
            </div>
            <div>
              <label class="form-label">Pool Type</label>
              <select id="editIpPoolType" class="form-ctrl">
                ${["Dynamic CGNAT","Static Public","Expired Redirect"].map(t => `<option value="${t}" ${p.type === t ? "selected" : ""}>${t}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Used IPs</label><input id="editIpPoolUsed" type="number" class="form-ctrl" value="${p.used || 0}" required /></div>
            <div>
              <label class="form-label">Status</label>
              <select id="editIpPoolStatus" class="form-ctrl">
                <option value="Active" ${(p.status || "Active") === "Active" ? "selected" : ""}>Active</option>
                <option value="Disabled" ${p.status === "Disabled" ? "selected" : ""}>Disabled</option>
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `;
    } else if (type === "addPopVlan") {
      html = `
        <div class="panel-header"><h3>ADD POP AREA / VLAN</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddPopVlan(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">POP Area Name *</label><input id="popName" class="form-ctrl" required placeholder="F-11 Fiber POP" /></div>
            <div><label class="form-label">City *</label><input id="popCity" class="form-ctrl" required value="Islamabad" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">VLAN ID *</label><input id="popVlan" type="number" class="form-ctrl" required value="150" /></div>
            <div><label class="form-label">Connected NAS</label><select id="popNas" class="form-ctrl">${state.nasList.map(n=>`<option value="${n.name}">${n.name}</option>`).join("")}</select></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Uplink Interface</label><input id="popUplink" class="form-ctrl" value="sfp-sfpplus1 (10G)" required /></div>
            <div>
              <label class="form-label">Status</label>
              <select id="popStatus" class="form-ctrl"><option value="Online">Online</option><option value="Maintenance">Maintenance</option><option value="Offline">Offline</option></select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Add POP</button></div>
        </form>
      `;
    } else if (type === "editPopVlan") {
      const p = (state.popVlans || []).find(x => x.id === param);
      if (!p) return;
      const escAttr = v => String(v ?? "").replace(/"/g, "&quot;");
      const nasOpts = Array.from(new Set([...state.nasList.map(n => n.name), p.nas].filter(Boolean)));
      html = `
        <div class="panel-header"><h3>EDIT POP / VLAN — ${escAttr(p.name)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditPopVlan(event, '${p.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">POP Area Name *</label><input id="editPopName" class="form-ctrl" value="${escAttr(p.name)}" required /></div>
            <div><label class="form-label">City *</label><input id="editPopCity" class="form-ctrl" value="${escAttr(p.city)}" required /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">VLAN ID *</label><input id="editPopVlan" type="number" class="form-ctrl" value="${p.vlanId}" required /></div>
            <div>
              <label class="form-label">Connected NAS</label>
              <select id="editPopNas" class="form-ctrl">${nasOpts.map(name => `<option value="${escAttr(name)}" ${p.nas === name ? "selected" : ""}>${name}</option>`).join("")}</select>
            </div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Uplink Interface *</label><input id="editPopUplink" class="form-ctrl" value="${escAttr(p.uplink || "sfp-sfpplus1 (10G)")}" required /></div>
            <div>
              <label class="form-label">Status</label>
              <select id="editPopStatus" class="form-ctrl">
                ${["Online","Maintenance","Offline"].map(st => `<option value="${st}" ${(p.status || "Online") === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `;
    } else if (type === "assignStaticIp") {
      const poolOpts = (state.ipPools || []).map(p => p.name);
      if (!poolOpts.includes("public_static_pool")) poolOpts.unshift("public_static_pool");
      html = `
        <div class="panel-header"><h3>ASSIGN STATIC IP (FRAMED-IP-ADDRESS)</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAssignStaticIp(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="form-label">Customer *</label><select id="stIpCust" class="form-ctrl">${state.customers.map(c=>`<option value="${c.username}">${c.username} — ${c.name}</option>`).join("")}</select></div>
          <div><label class="form-label">Static Public IP *</label><input id="stIpVal" class="form-ctrl" required placeholder="182.176.88.35" /></div>
          <div class="two-col">
            <div><label class="form-label">IP Pool</label><select id="stIpPool" class="form-ctrl">${poolOpts.map(name => `<option value="${name}" ${name === "public_static_pool" ? "selected" : ""}>${name}</option>`).join("")}</select></div>
            <div><label class="form-label">NAS Router</label><select id="stIpNas" class="form-ctrl">${state.nasList.map(n=>`<option value="${n.name}">${n.name}</option>`).join("") || `<option value="Unassigned">Unassigned</option>`}</select></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Assign IP</button></div>
        </form>
      `;
    } else if (type === "editStaticIp") {
      const r = (state.staticIps || []).find(x => x.id === param);
      if (!r) return;
      const escAttr = v => String(v ?? "").replace(/"/g, "&quot;");
      const poolOpts = Array.from(new Set(["public_static_pool", ...(state.ipPools || []).map(p => p.name), r.pool].filter(Boolean)));
      const nasOpts = Array.from(new Set([...state.nasList.map(n => n.name), r.nas].filter(Boolean)));
      const hasCust = state.customers.some(c => c.username === r.username);
      html = `
        <div class="panel-header"><h3>EDIT STATIC IP — ${escAttr(r.username)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitEditStaticIp(event, '${r.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label class="form-label">Customer *</label>
            <select id="editStIpCust" class="form-ctrl">
              ${!hasCust ? `<option value="${escAttr(r.username)}" selected>${r.username} — ${r.customerName}</option>` : ""}
              ${state.customers.map(c => `<option value="${escAttr(c.username)}" ${c.username === r.username ? "selected" : ""}>${c.username} — ${c.name}</option>`).join("")}
            </select>
          </div>
          <div><label class="form-label">Static Public IP *</label><input id="editStIpVal" class="form-ctrl" value="${escAttr(r.ip)}" required /></div>
          <div class="two-col">
            <div>
              <label class="form-label">IP Pool</label>
              <select id="editStIpPool" class="form-ctrl">${poolOpts.map(name => `<option value="${escAttr(name)}" ${r.pool === name ? "selected" : ""}>${name}</option>`).join("")}</select>
            </div>
            <div>
              <label class="form-label">NAS Router</label>
              <select id="editStIpNas" class="form-ctrl">${nasOpts.map(name => `<option value="${escAttr(name)}" ${r.nas === name ? "selected" : ""}>${name}</option>`).join("")}</select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `;
    } else if (type === "addOlt") {
      const nv = window.AIRNOVA_NET_VIEWS;
      html = `
        <div class="panel-header"><h3>ADD OLT DEVICE (HUAWEI / ZTE / VSOL / C-DATA / BDCOM)</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="AN.submitAddOlt(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div><label class="form-label">OLT Name *</label><input id="oltName" class="form-ctrl" required placeholder="OLT-ISB-CD01" /></div>
            <div><label class="form-label">Management IP *</label><input id="oltIp" class="form-ctrl" required placeholder="10.10.1.20" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Vendor / Model (All Models) *</label><select id="oltVendor" class="form-ctrl">${nv ? nv.renderOltModelOptions("Huawei MA5608T") : "<option>Huawei MA5608T</option>"}</select></div>
            <div><label class="form-label">Technology</label><select id="oltTech" class="form-ctrl"><option>GPON</option><option>EPON</option><option>XGS-PON</option><option>Combo PON</option></select></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">PON Ports</label><select id="oltPorts" class="form-ctrl"><option value="4">4 PON</option><option value="8" selected>8 PON</option><option value="16">16 PON</option><option value="32">32 PON</option></select></div>
            <div><label class="form-label">SNMP Community</label><input id="oltSnmp" class="form-ctrl" value="public" /></div>
            <div><label class="form-label">Status</label><select id="oltStatus" class="form-ctrl"><option>Online</option><option>Maintenance</option><option>Offline</option></select></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save OLT</button></div>
        </form>
      `;
    } else if (type === "editOlt") {
      const nv = window.AIRNOVA_NET_VIEWS;
      const o = (state.olts || []).find(x => x.id === param);
      if (o) {
        const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
        html = `
          <div class="panel-header"><h3>EDIT OLT DEVICE — ${esc(o.name)}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
          <form onsubmit="AN.submitEditOlt(event, '${o.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
            <div class="two-col">
              <div><label class="form-label">OLT Name *</label><input id="editOltName" class="form-ctrl" value="${esc(o.name)}" required /></div>
              <div><label class="form-label">Management IP *</label><input id="editOltIp" class="form-ctrl" value="${esc(o.ip)}" required /></div>
            </div>
            <div class="two-col">
              <div><label class="form-label">Vendor / Model *</label><select id="editOltVendor" class="form-ctrl">${nv ? nv.renderOltModelOptions(o.vendor) : `<option>${esc(o.vendor)}</option>`}</select></div>
              <div><label class="form-label">Technology</label><select id="editOltTech" class="form-ctrl">${["GPON","EPON","XGS-PON","Combo PON"].map(t => `<option ${(o.tech || "GPON") === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            </div>
            <div class="three-col">
              <div><label class="form-label">PON Ports</label><input id="editOltPorts" type="number" class="form-ctrl" value="${o.ponPorts || 8}" min="1" max="64" /></div>
              <div><label class="form-label">SNMP Community</label><input id="editOltSnmp" class="form-ctrl" value="${esc(o.snmp || "public")}" /></div>
              <div><label class="form-label">Status</label><select id="editOltStatus" class="form-ctrl">${["Online","Maintenance","Offline"].map(s => `<option ${(o.status || "Online") === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
          </form>
        `;
      }
    } else if (type === "manageOnu") {
      if (window.AIRNOVA_NET_VIEWS) {
        html = window.AIRNOVA_NET_VIEWS.renderManageOnuModal(state, param, state.onuModalTab);
      }
    } else if (type === "linkOnuCustomer") {
      const u = (state.onus || []).find(x => x.id === param);
      if (u) {
        const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
        const custs = state.customers || [];
        html = `
          <div class="panel-header"><h3>🔗 LINK CUSTOMER TO ONU (${esc(u.serial)})</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
          <form onsubmit="AN.submitLinkOnuCustomer(event, '${u.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;font-size:12px;color:#334155;">
              OLT: <strong>${esc(u.olt)}</strong> • PON: <code>${esc(u.ponPort)}:${u.onuIndex}</code> • Model: <strong>${esc(u.model || "ONT")}</strong>
            </div>
            <div>
              <label class="form-label">Select Customer (PPPoE Username) *</label>
              <select id="linkOnuCustSel" class="form-ctrl" required>
                <option value="">-- Choose RADIUS Customer --</option>
                ${custs.map(c => `<option value="${esc(c.username)}">${esc(c.name)} (${esc(c.username)}) — ${esc(c.panelName || "Local RADIUS")}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">OLT Description / NAP Box Note (Optional)</label>
              <input id="linkOnuDesc" class="form-ctrl" value="${esc(u.description || "")}" placeholder="Auto-filled with PPPoE username if blank" />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
              <button type="submit" class="btn btn-primary">Link Customer</button>
            </div>
          </form>
        `;
      }
    } else if (type === "copyMoveCustomers") {
      if (state.role !== "admin") {
        toast("Sirf Super Admin ko User Copy / Move ki permission hai!", "error");
        return;
      }
      const ids = Array.isArray(param) ? param : (param ? [param] : []);
      const targets = (state.customers || []).filter(c => ids.includes(c.id));
      if (!targets.length) {
        toast("Pehle kam az kam 1 customer select karein", "warning");
        return;
      }
      const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
      const panelOpts = Array.from(new Set(["Local RADIUS", ...(state.ispPanels || []).map(p => p.name)]));
      const dealerOpts = Array.from(new Set(["Direct (Main Dealer)", ...(state.dealers || []).map(d => d.name)]));
      const subDealerOpts = (state.subDealers || []).map(sd => ({ name: sd.name, parent: sd.parentDealer || "" }));
      const summary = targets.length === 1
        ? `<strong>${esc(targets[0].username)}</strong> (${esc(targets[0].name)}) — Owner: <code>${esc(targets[0].subDealer || "Direct (Main Dealer)")}</code> • Panel: <code>${esc(targets[0].panelName || "Local RADIUS")}</code>`
        : `<strong>${targets.length} Selected Customers</strong> (${targets.slice(0, 4).map(x => esc(x.username)).join(", ")}${targets.length > 4 ? ` +${targets.length - 4} more` : ""})`;

      html = `
        <div class="panel-header">
          <h3>⇄ COPY / MOVE USER(S) — SUPER ADMIN ONLY</h3>
          <button onclick="AN.closeModal()" class="icon-btn">✕</button>
        </div>
        <form onsubmit="AN.submitCopyMoveCustomers(event, '${ids.join(",")}')" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 12px;font-size:12px;color:#1e3a8a;">
            ${summary}
          </div>

          <div>
            <label class="form-label">Action Mode *</label>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:4px;">
              <label style="display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:600;background:#f8fafc;">
                <input type="radio" name="cmAction" value="move" checked /> ⇄ Move (Transfer Owner / Panel)
              </label>
              <label style="display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:600;background:#f8fafc;">
                <input type="radio" name="cmAction" value="copy" /> 📋 Copy (Duplicate to Target)
              </label>
            </div>
          </div>

          <div class="two-col">
            <div>
              <label class="form-label">Target Dealer / Sub-Dealer (Dealer ↔ Sub-Dealer)</label>
              <select id="cmTargetOwner" class="form-ctrl">
                <option value="">-- Keep Same Dealer / Sub-Dealer --</option>
                <optgroup label="Dealers (Main / Reseller)">
                  ${dealerOpts.map(dn => `<option value="${esc(dn)}">${esc(dn)}</option>`).join("")}
                </optgroup>
                <optgroup label="Sub-Dealers">
                  ${subDealerOpts.map(sd => `<option value="${esc(sd.name)}">${esc(sd.name)}${sd.parent ? ` (Under: ${esc(sd.parent)})` : ""}</option>`).join("")}
                </optgroup>
              </select>
            </div>
            <div>
              <label class="form-label">Target ISP Panel (Panel ↔ Panel)</label>
              <select id="cmTargetPanel" class="form-ctrl">
                <option value="">-- Keep Same Panel --</option>
                ${panelOpts.map(pn => `<option value="${esc(pn)}">${esc(pn)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div>
            <label class="form-label">Same-Panel Copy Username Suffix (Optional — sirf same panel copy ke liye)</label>
            <input id="cmSuffix" class="form-ctrl" placeholder="e.g. _copy (Alag panel par copy karte waqt same username chalega)" />
          </div>

          <div style="font-size:11.5px;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:8px 10px;">
            🔒 <strong>Super Admin Permission Only:</strong> Alag panel (Transworld ↔ National ↔ Local) par same username copy/move ho sakta hai; lekin same panel mai duplicate username block rahega.
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">Apply Copy / Move</button>
          </div>
        </form>
      `;
    } else if (type === "addPonPort" || type === "editPonPort") {
      const existing = type === "editPonPort" ? (state.ponPorts || []).find(x => x.id === param) : null;
      const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      const oltNames = Array.from(new Set([...(state.olts || []).map(o => o.name), existing ? existing.olt : ""].filter(Boolean)));
      html = `
        <div class="panel-header"><h3>${existing ? "EDIT PON PORT / NAP-FAT BOX" : "ADD PON PORT & SPLITTER (NAP / FAT BOX)"}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
        <form onsubmit="${existing ? `AN.submitEditPonPort(event, '${existing.id}')` : "AN.submitAddPonPort(event)"}" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="two-col">
            <div>
              <label class="form-label">OLT Device *</label>
              <select id="ponOlt" class="form-ctrl" required>
                ${oltNames.map(n => `<option value="${esc(n)}" ${existing && existing.olt === n ? "selected" : ""}>${esc(n)}</option>`).join("")}
              </select>
            </div>
            <div><label class="form-label">PON Port *</label><input id="ponPort" class="form-ctrl" value="${esc(existing ? existing.port : "0/1/1")}" required placeholder="0/1/1" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Coverage Area / Street *</label><input id="ponArea" class="form-ctrl" value="${esc(existing ? existing.area : "")}" required placeholder="Ammar Pura Street 4" /></div>
            <div><label class="form-label">NAP / FAT Box Code</label><input id="ponBoxCode" class="form-ctrl" value="${esc(existing ? (existing.boxCode || "") : "")}" placeholder="FAT-RWP-01" /></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">NAP / FAT Splitters</label><input id="ponNapBoxes" type="number" class="form-ctrl" value="${existing ? (existing.napBoxes || 1) : 2}" min="1" /></div>
            <div>
              <label class="form-label">Splitter Ratio</label>
              <select id="ponRatio" class="form-ctrl">
                ${["1:4","1:8","1:16","1:32","1:64"].map(r => `<option ${(existing ? existing.splitterRatio : "1:16") === r ? "selected" : ""}>${r}</option>`).join("")}
              </select>
            </div>
            <div><label class="form-label">Avg Rx Power (dBm)</label><input id="ponAvgRx" type="number" step="0.1" class="form-ctrl" value="${existing && existing.avgRx != null ? existing.avgRx : -18.5}" /></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">Used ONUs</label><input id="ponUsed" type="number" class="form-ctrl" value="${existing ? (existing.usedOnus || 0) : 0}" min="0" /></div>
            <div><label class="form-label">Max ONU Capacity</label><input id="ponMax" type="number" class="form-ctrl" value="${existing ? (existing.maxOnus || 64) : 64}" min="4" /></div>
            <div>
              <label class="form-label">Status</label>
              <select id="ponStatus" class="form-ctrl">
                ${["Healthy","High Load","Maintenance","LOS / Fault"].map(s => `<option ${(existing ? existing.status : "Healthy") === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-primary">${existing ? "Save Changes" : "Save PON / NAP Box"}</button></div>
        </form>
      `;
    } else if (type === "authorizeOnu") {
      const u = (state.unconfiguredOnus || []).find(x => x.id === param);
      if (u) {
        html = `
          <div class="panel-header"><h3>AUTHORIZE & PROVISION ONU — ${u.serial}</h3><button onclick="AN.closeModal()" class="icon-btn">✕</button></div>
          <form onsubmit="AN.submitAuthorizeOnu(event, '${u.id}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
            <div style="padding:10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:4px;font-size:12px;">
              OLT: <strong>${u.olt}</strong> • PON: <strong>${u.ponPort}</strong> • Model: <strong>${u.model}</strong> • Rx: <strong>${u.rxDbm} dBm</strong>
            </div>
            <div><label class="form-label">Link to RADIUS Customer *</label><select id="authOnuCust" class="form-ctrl">${state.customers.map(c=>`<option value="${c.username}">${c.username} — ${c.name}</option>`).join("")}</select></div>
            <div><label class="form-label">Service VLAN ID *</label><input id="authOnuVlan" type="number" class="form-ctrl" value="110" required /></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button><button type="submit" class="btn btn-success">Authorize ONU</button></div>
          </form>
        `;
      }
    } else if (type === "dealerPerms" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderPermissionsModal(state, "dealer", param);
    } else if (type === "subDealerPerms" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderPermissionsModal(state, "subdealer", param);
    } else if (type === "dealerPkgs" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderPackageRatesModal(state, "dealer", param, cur);
    } else if (type === "subDealerPkgs" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderPackageRatesModal(state, "subdealer", param, cur);
    } else if (type === "dealerWa" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderWhatsAppScanModal(state, "dealer", param);
    } else if (type === "subDealerWa" && window.AIRNOVA_AREA_PERMS) {
      html = window.AIRNOVA_AREA_PERMS.renderWhatsAppScanModal(state, "subdealer", param);
    } else if (type === "docPreview" && param) {
      window._docPreviewState = { zoom: 1, rotate: 0 };
      html = `
        <div class="panel-header">
          <h2>DOCUMENT PHOTO PREVIEW — ${param.type || "Document"}</h2>
          <button type="button" onclick="AN.closeModal()" class="btn btn-xs btn-ghost-light">✕</button>
        </div>
        <div class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:6px;">
            <div style="font-size:12px;color:var(--an-muted);">${param.fileName || param.type || "Uploaded Photo"}</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
              <button type="button" onclick="AN.zoomDocPreview(-0.25)" class="btn btn-xs btn-outline" title="Zoom Out">− Zoom Out</button>
              <span id="docZoomLbl" class="badge badge-info">100%</span>
              <button type="button" onclick="AN.zoomDocPreview(0.25)" class="btn btn-xs btn-outline" title="Zoom In">+ Zoom In</button>
              <button type="button" onclick="AN.rotateDocPreview(-90)" class="btn btn-xs btn-dark" title="Rotate Left">⟲ Rotate Left</button>
              <button type="button" onclick="AN.rotateDocPreview(90)" class="btn btn-xs btn-dark" title="Rotate Right">⟳ Rotate Right</button>
              <button type="button" onclick="AN.resetDocPreview()" class="btn btn-xs btn-warning" title="Reset Zoom & Rotation">Reset</button>
            </div>
          </div>
          <div style="background:#0f172a;border-radius:6px;padding:16px;min-height:300px;max-height:66vh;overflow:auto;display:flex;align-items:center;justify-content:center;">
            <img id="docPreviewImg" src="${param.dataUrl}" alt="Document Preview"
                 style="max-width:100%;max-height:60vh;border-radius:4px;transition:transform 0.2s ease;transform:scale(1) rotate(0deg);transform-origin:center center;" />
          </div>
          <div style="text-align:right;">
            <button type="button" onclick="AN.closeModal()" class="btn btn-dark">Close</button>
          </div>
        </div>
      `;
    }

    box.innerHTML = html;
    ov.classList.add("open");
  }

  function closeModal() {
    document.getElementById("modalOverlay").classList.remove("open");
  }

  // ---------------------------------------------------------------------------
  // Public Controller API (window.AN)
  // ---------------------------------------------------------------------------
  window.AN = {
    toggleSidebar(force) {
      const sb = document.getElementById("sidebar");
      const bd = document.getElementById("sidebarBackdrop");
      const next = typeof force === "boolean" ? force : !sb.classList.contains("open");
      sb.classList.toggle("open", next);
      bd.classList.toggle("open", next);
    },
    setRole(r) {
      state.role = r;
      if (r === "dealer") {
        if (["nas","packages","superadmins"].includes(state.view)) state.view = "dashboard";
        if (state.view === "settingsSuperAdmin") state.view = "settingsDealer";
      } else if (r === "subdealer") {
        if (["nas","packages","superadmins","dealers","subdealers","hrm"].includes(state.view)) state.view = "dashboard";
        if (state.view === "settingsSuperAdmin" || state.view === "settingsDealer") state.view = "settingsSubDealer";
      } else if (r === "admin") {
        if (state.view === "settingsDealer" || state.view === "settingsSubDealer") state.view = "settingsSuperAdmin";
      }
      renderHeader(); renderSidebar(); renderMain();
      const lbl = r === "admin" ? "Super Admin" : r === "subdealer" ? "Sub-Dealer" : "Dealer";
      toast(`Switched to ${lbl} Portal View`);
    },
    toggleMenu(k) {
      const willOpen = !state.expandedMenus[k];
      Object.keys(state.expandedMenus).forEach(key => { state.expandedMenus[key] = false; });
      state.expandedMenus[k] = willOpen;
      saveState();
      renderSidebar();
    },
    navigate(v, custId) {
      state.view = v;
      if (v === "oltDevices" && window.AIRNOVA_NET_VIEWS && window.AIRNOVA_NET_VIEWS.ensureOltUi) {
        const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
        ui.mode = "list";
        ui.openCardMenuId = null;
      }
      if (v === "oltOnus" && window.AIRNOVA_NET_VIEWS && window.AIRNOVA_NET_VIEWS.ensureOnuUi) {
        window.AIRNOVA_NET_VIEWS.ensureOnuUi(state).mode = "list";
      }
      if (custId !== undefined && custId !== null) state.selectedCustomerId = custId;
      this.toggleSidebar(false);
      renderSidebar(); renderMain();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    quickFilter(rt) { state.filters.reportType = rt; this.navigate("customers"); },
    setFilter(k, val) { state.filters[k] = val; renderMain(); },
    reloadReport() { renderMain(); toast(`Loaded ${getFilteredCustomers().length} records`); },
    colSearch(field, val) {
      state.filters.colSearch[field] = val;
      const pos = document.activeElement ? document.activeElement.selectionStart : null;
      renderMain();
      const keys = ["username","name","network","status","pkg","address","city","mobile","cnic"];
      const inputs = document.querySelectorAll(".col-search");
      const el = inputs[keys.indexOf(field)];
      if (el) { el.focus(); if (pos !== null) el.setSelectionRange(pos, pos); }
    },
    loadChart(k) { state.chartsLoaded[k] = true; renderMain(); toast("Report data loaded"); },
    toggleRow(id) { state.expandedRows[id] = !state.expandedRows[id]; renderMain(); },
    toggleSelect(id, checked) {
      if (checked && !state.selectedIds.includes(id)) state.selectedIds.push(id);
      if (!checked) state.selectedIds = state.selectedIds.filter(x => x !== id);
    },
    toggleSelectAll(checked) {
      state.selectedIds = checked ? getFilteredCustomers().map(c => c.id) : [];
      renderMain();
    },
    bulkStatus(target) {
      const scopedSet = new Set(getScopedCustomers().map(c => c.id));
      const validIds = (state.selectedIds || []).filter(id => scopedSet.has(id));
      if (validIds.length === 0) { toast("Select customers first", "warning"); return; }
      let n = 0;
      state.customers.forEach(c => {
        if (validIds.includes(c.id)) {
          c.profileStatus = target;
          if (target === "DISABLED") {
            c.networkStatus = "Offline";
            if (c.iptv && c.iptv.enabled && state.iptvConfig.autoSuspendOnExpiry) { c.iptv.status = "DISABLED"; c.iptv.activeStreams = 0; c.iptv.syncedAt = nowStr(); logIptvSync("BULK_DISABLE", c.username, "IPTV suspended via RADIUS"); }
          } else {
            if (!c.pkg) c.pkg = state.packages[0].code;
            if (!c.expiry) c.expiry = futureExpiry30();
            if (c.iptv && c.iptv.enabled) { c.iptv.status = "ACTIVE"; c.iptv.expiry = c.expiry; c.iptv.syncedAt = nowStr(); logIptvSync("BULK_ACTIVATE", c.username, "IPTV activated via RADIUS"); }
          }
          n++;
        }
      });
      state.selectedIds = [];
      logActivity("Bulk Operations", `Updated ${n} account(s) in ${state.activePanel || "ALL"} to ${target}`);
      renderHeader(); renderMain();
      toast(`Updated ${n} account(s) to ${target} & synced IPTV`);
    },
    exportFilteredCustomersExcel() {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const scoped = getScopedCustomers();
      const scopedSet = new Set(scoped.map(c => c.id));
      const validIds = (state.selectedIds || []).filter(id => scopedSet.has(id));
      const list = validIds.length > 0
        ? scoped.filter(c => validIds.includes(c.id))
        : getFilteredCustomers();
      if (!list.length) { toast("Export karne ke liye koi customer nahi mila", "warning"); return; }
      const rows = [
        ["username", "full_name", "panel", "network", "status", "package", "expiry", "mobile", "cnic", "city", "address", "balance"]
      ];
      list.forEach(c => {
        rows.push([c.username, c.name, c.panelName || "Local RADIUS", c.networkStatus, c.profileStatus, c.pkg || "", c.expiry || "", c.mobile || "", c.cnic || "", c.city || "", c.address || "", c.balance || 0]);
      });
      const tag = (state.activePanel && state.activePanel !== "ALL") ? state.activePanel.replace(/[^a-z0-9]+/gi, "_").toLowerCase() : "all";
      AP.downloadCsvFile(`airnova_customers_${tag}.csv`, rows);
      toast(`Exported ${list.length} customers to Excel/CSV`);
    },
    bulkDeleteCustomers() {
      const scoped = getScopedCustomers();
      const scopedSet = new Set(scoped.map(c => c.id));
      const validIds = (state.selectedIds || []).filter(id => scopedSet.has(id));
      if (validIds.length === 0) {
        toast("Pehle delete karne ke liye is panel ke customers select karein", "warning"); return;
      }
      const ap = state.activePanel && state.activePanel !== "ALL" ? state.activePanel : null;
      const toDel = scoped.filter(c => validIds.includes(c.id));
      const msg = ap
        ? `Kya aap SIRF "${ap}" panel ke selected ${toDel.length} customer(s) ko delete karna chahte hain? (Baqi panels ka data safe rahega)`
        : `WARNING: Aap "All Panels (Combined)" par hain! Is se selected ${toDel.length} customer(s) delete honge. Agar sirf ek panel se delete karna hai to pehle us panel ko select karein. Phir bhi delete karein?`;
      if (!confirm(msg)) return;
      const delIdSet = new Set(toDel.map(c => c.id));
      toDel.forEach(c => {
        if (c.iptv && c.iptv.enabled && this.pushIptvApi) this.pushIptvApi("DELETE", c);
      });
      state.customers = (state.customers || []).filter(c => !delIdSet.has(c.id));
      state.selectedIds = [];
      logActivity("Bulk Operations", `Deleted ${toDel.length} customer(s) from ${ap || "All Panels"}`);
      renderHeader(); renderMain();
      toast(`${toDel.length} customer(s) ${ap ? `"${ap}" panel se` : ""} delete ho gaye`, "warning");
    },
    downloadCSV() {
      const rows = getFilteredCustomers();
      const hdr = ["Username","Name","Balance","Network","Status","Package","Expiry","IPTV","Address","City","Mobile","CNIC"];
      const csv = [hdr.join(","), ...rows.map(c => [c.username,`"${c.name}"`,c.balance,c.networkStatus,c.profileStatus,c.pkg||"",`"${c.expiry||""}"`,c.iptv.status,`"${c.address}"`,c.city,c.mobile,c.cnic].join(","))].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = "airnova_customers.csv";
      a.click();
      toast(`Exported ${rows.length} rows to CSV`);
    },
    toggleAcc(k) { state.profileAccordions[k] = !state.profileAccordions[k]; renderMain(); },
    togglePass() { state.showPass = !state.showPass; renderMain(); },
    clearMac(id) {
      const c = state.customers.find(x => x.id === id);
      c.mac = "Not Bound";
      c.activity.unshift({ date: nowStr(), by: actorName(), action: "Cleared MAC Binding" });
      logActivity("Customer", `Cleared MAC for ${c.username}`);
      renderMain(); toast(`MAC cleared for ${c.username}`);
    },
    disconnect(id) {
      const c = state.customers.find(x => x.id === id);
      c.networkStatus = "Offline"; c.framedIp = "-";
      c.activity.unshift({ date: nowStr(), by: actorName(), action: "Sent RADIUS CoA Disconnect" });
      logActivity("RADIUS CoA", `Disconnected ${c.username}`);
      renderMain(); toast(`CoA Disconnect sent for ${c.username}`);
    },
    syncIptv(id) {
      const c = state.customers.find(x => x.id === id);
      const p = state.packages.find(x => x.code === c.pkg);
      if (!c.iptv.enabled) { c.iptv.enabled = true; c.iptv.username = "tv_" + c.username; c.iptv.plan = p && p.iptvBundled ? p.iptvPlan : "AirNova TV Basic"; c.iptv.screens = p && p.iptvBundled ? p.iptvScreens : 1; }
      c.iptv.status = c.profileStatus === "ACTIVE" ? "ACTIVE" : c.profileStatus;
      c.iptv.expiry = c.expiry || futureExpiry30();
      c.iptv.syncedAt = nowStr();
      logIptvSync("MANUAL_SYNC", c.username, `Synced ${c.iptv.username} -> ${c.iptv.status}`);
      logActivity("IPTV Sync", `Synced IPTV for ${c.username}`);
      renderMain(); toast(`IPTV synced for ${c.username}`);
    },
    toggleIptv(id) {
      const c = state.customers.find(x => x.id === id);
      c.iptv.enabled = !c.iptv.enabled;
      c.iptv.status = c.iptv.enabled ? (c.profileStatus === "ACTIVE" ? "ACTIVE" : "PENDING") : "UNLINKED";
      if (c.iptv.enabled && c.iptv.username === "Not Provisioned") { c.iptv.username = "tv_" + c.username; c.iptv.plan = "AirNova TV Standard HD"; c.iptv.screens = 2; }
      c.iptv.syncedAt = nowStr();
      renderMain(); toast(c.iptv.enabled ? "IPTV enabled" : "IPTV unlinked", c.iptv.enabled ? "" : "warning");
    },
    copyM3u(id) {
      const c = state.customers.find(x => x.id === id);
      if (!c.iptv.enabled) { toast("IPTV not enabled", "warning"); return; }
      const url = `${state.iptvConfig.serverUrl.replace(/\/api.*/,"")}/get.php?username=${c.iptv.username}&type=m3u_plus`;
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
      toast(`Copied IPTV M3U URL for ${c.iptv.username}`);
    },
    toggleActive(id) {
      const c = state.customers.find(x => x.id === id);
      if (c.profileStatus === "DISABLED") {
        c.profileStatus = "ACTIVE"; if (!c.pkg) c.pkg = state.packages[0].code; if (!c.expiry) c.expiry = futureExpiry30();
        if (c.iptv.enabled) { c.iptv.status = "ACTIVE"; c.iptv.syncedAt = nowStr(); }
        toast(`${c.username} activated`);
      } else {
        c.profileStatus = "DISABLED"; c.networkStatus = "Offline"; c.framedIp = "-";
        if (c.iptv.enabled && state.iptvConfig.autoSuspendOnExpiry) { c.iptv.status = "DISABLED"; c.iptv.activeStreams = 0; c.iptv.syncedAt = nowStr(); }
        toast(`${c.username} deactivated & IPTV suspended`, "warning");
      }
      logActivity("Customer", `Set ${c.username} to ${c.profileStatus}`);
      renderMain();
    },
    verifyCnic(id) {
      const c = state.customers.find(x => x.id === id);
      c.cnicVerified = true;
      logActivity("KYC", `Verified CNIC for ${c.username}`);
      renderMain(); toast("CNIC marked verified");
    },
    updateIptvCfg(k, v) { state.iptvConfig[k] = v; saveState(); toast("IPTV setting saved"); },
    async pingIptv() {
      const cfg = state.iptvConfig || {};
      if (window.AIRNOVA_PHP_SESSION && cfg.serverUrl) {
        try {
          const res = await fetch("api/iptv_sync.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ action: "test_connection", server_url: cfg.serverUrl, api_key: cfg.apiSecret || "" })
          });
          const d = await res.json();
          if (d.ok) {
            cfg.apiStatus = "Connected";
            cfg.latencyMs = d.latency_ms || 15;
            logIptvSync("PING", "SERVER", `IPTV API Connected (HTTP ${d.http_code}, ${cfg.latencyMs}ms)`);
            renderMain(); toast(`IPTV API Connected (${cfg.latencyMs}ms)`); return;
          } else {
            cfg.apiStatus = "Reachable / Check URL";
            logIptvSync("PING", "SERVER", `API Test: ${d.error || "No response"} (${cfg.serverUrl})`);
            renderMain(); toast(`IPTV API check: ${d.error || "Server unreachable — URL verify karein"}`, "warning"); return;
          }
        } catch (err) {
          logIptvSync("PING", "SERVER", `Ping error: ${err.message}`);
          renderMain(); toast("IPTV API ping failed: " + err.message, "error"); return;
        }
      }
      logIptvSync("PING", "SERVER", "IPTV API ready (21ms)");
      renderMain(); toast("IPTV API Ready (21ms)");
    },
    async pushIptvApi(eventType, cust) {
      if (!cust) return;
      const cfg = state.iptvConfig || {};
      const AP = window.AIRNOVA_AREA_PERMS;
      const pkgObj = (AP ? AP.getIptvPackages(state) : []).find(p => p.name === (cust.iptv && cust.iptv.plan));
      const payload = {
        action: "push_user",
        server_url: cfg.serverUrl || "",
        api_key: cfg.apiSecret || "",
        event: eventType,
        username: cust.username,
        password: cust.password || "",
        full_name: cust.name || cust.username,
        mobile: cust.mobile || "",
        iptv_package: (cust.iptv && cust.iptv.plan) || "",
        bouquet_id: pkgObj ? pkgObj.bouquetId : "",
        max_screens: (cust.iptv && cust.iptv.screens) || 1,
        status: (cust.iptv && cust.iptv.status) || "ACTIVE",
        expires_at: cust.expiry || ""
      };
      if (window.AIRNOVA_PHP_SESSION) {
        try {
          const res = await fetch("api/iptv_sync.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify(payload)
          });
          const d = await res.json();
          const detail = d.delivered
            ? `${eventType}: ${cust.username} (same pass) → IPTV API OK (${d.mode})`
            : `${eventType}: ${cust.username} queued (IPTV API: ${d.error || "offline"})`;
          logIptvSync(eventType, cust.username, detail);
          return d;
        } catch (err) {
          logIptvSync(eventType, cust.username, `${eventType} queued (${err.message})`);
          return null;
        }
      } else {
        logIptvSync(eventType, cust.username, `${eventType}: ${cust.username} (same pass) synced to IPTV (${payload.iptv_package || "No Pkg"})`);
        return { ok: true, delivered: true };
      }
    },
    addIptvPackage(e) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      AP.ensureData(state);
      const name = document.getElementById("ipPkgName").value.trim();
      const screens = Math.max(1, parseInt(document.getElementById("ipPkgScreens").value, 10) || 1);
      const price = Math.max(0, parseFloat(document.getElementById("ipPkgPrice").value) || 0);
      if (!name) return;
      const id = Math.max(0, ...state.iptvPackages.map(p => p.id)) + 1;
      const bouquetId = "BQ-" + name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) + id;
      state.iptvPackages.push({ id, name, bouquetId, screens, price });
      logActivity("IPTV", `Added IPTV package ${name}`);
      renderMain(); toast(`IPTV Package "${name}" add ho gaya — ab Create/Edit Customer mai show hoga`);
    },
    deleteIptvPackage(id) {
      if (!confirm("Kya aap is IPTV package ko delete karna chahte hain?")) return;
      state.iptvPackages = (state.iptvPackages || []).filter(p => p.id !== id);
      renderMain(); toast("IPTV package delete ho gaya");
    },
    deleteCustomer(id) {
      const c = (state.customers || []).find(x => x.id === id);
      if (!c) return;
      if (!confirm(`Kya aap customer "${c.username}" (${c.name}) ko permanently delete karna chahte hain?`)) return;
      if (c.iptv && c.iptv.enabled) this.pushIptvApi("DELETE", c);
      state.customers = state.customers.filter(x => x.id !== id);
      logActivity("Customer", `Deleted customer ${c.username}`);
      closeModal();
      this.navigate("customers");
      toast(`Customer ${c.username} delete ho gaya`);
    },
    pingNas(ip, port) { toast(`CoA Ping to ${ip}:${port} OK (4ms)`); },
    runBulkRenew() {
      const due = getScopedCustomers().filter(c => c.profileStatus === "EXPIRED" || c.expirySoon);
      if (!due.length) { toast("No accounts due", "warning"); return; }
      const cost = due.reduce((s, c) => s + ((state.packages.find(p => p.code === c.pkg) || state.packages[0]).dealerRate), 0);
      if (state.dealerBalance < cost) { toast(`Insufficient balance (need ${cur(cost)})`, "error"); return; }
      state.dealerBalance -= cost;
      const exp = futureExpiry30();
      due.forEach(c => {
        const p = state.packages.find(x => x.code === c.pkg) || state.packages[0];
        c.profileStatus = "ACTIVE"; c.expiry = exp; c.expirySoon = false; c.lastRenewed = nowStr(); c.lastRenewedBy = actorName();
        c.balance -= p.customerRate;
        c.ledger.unshift({ date: nowStr(), desc: `Bulk Renew (${p.code})`, debit: p.customerRate, credit: 0, bal: c.balance });
        if (p.iptvBundled && state.iptvConfig.autoCreateOnRecharge) {
          c.iptv = { enabled: true, username: c.username, password: c.password, plan: p.iptvPlan, status: "ACTIVE", screens: p.iptvScreens, activeStreams: 0, syncedAt: nowStr(), expiry: exp };
          logIptvSync("BULK_RENEW", c.username, `Renewed ${p.iptvPlan} till ${exp}`);
        }
      });
      state.accountingLedger.unshift({ date: nowStr(), type: "Debit", category: "Bulk Renew", ref: "BLK-" + Math.floor(1000+Math.random()*9000), desc: `Bulk renewed ${due.length} accounts`, amount: cost, balanceAfter: state.dealerBalance });
      logActivity("Bulk Operations", `Bulk renewed ${due.length} customers`);
      renderHeader(); renderMain(); toast(`Renewed ${due.length} accounts & synced IPTV`);
    },
    runBulkIptvSync() {
      let n = 0;
      getScopedCustomers().forEach(c => { if (c.iptv && c.iptv.enabled) { c.iptv.status = c.profileStatus === "ACTIVE" ? "ACTIVE" : c.profileStatus; c.iptv.expiry = c.expiry || "-"; c.iptv.syncedAt = nowStr(); n++; } });
      logIptvSync("FULL_RESYNC", state.activePanel || "ALL", `Synced ${n} linked accounts`);
      renderMain(); toast(`Synced ${n} IPTV accounts`);
    },
    openModal, closeModal,
    submitCustomize(e) {
      e.preventDefault();
      state.brand.name = document.getElementById("czName").value.trim() || "AirNova ISP";
      state.brand.tagline = document.getElementById("czTag").value.trim();
      state.brand.dealerName = document.getElementById("czDealer").value.trim();
      state.brand.currency = document.getElementById("czCur").value.trim() || "Rs.";
      state.brand.primaryColor = document.getElementById("czColor").value;
      state.brand.footerText = document.getElementById("czFooter").value.trim();
      closeModal(); renderHeader(); renderMain(); toast("Brand customization saved!");
    },
    resetDemo() {
      localStorage.removeItem(STORAGE_KEY);
      state = buildInitialState();
      closeModal(); renderHeader(); renderSidebar(); renderMain(); toast("Demo reset to default");
    },
    submitRecharge(e) {
      e.preventDefault();
      const id = Number(document.getElementById("rcCustId").value);
      const pCode = document.getElementById("rcPkg").value;
      const paid = Number(document.getElementById("rcPaid").value || 0);
      const method = document.getElementById("rcMethod").value;
      const sync = document.getElementById("rcSyncIptv").checked;
      const c = state.customers.find(x => x.id === id);
      const p = state.packages.find(x => x.code === pCode);
      if (state.dealerBalance < p.dealerRate) { toast("Insufficient dealer wallet balance", "error"); return; }
      state.dealerBalance -= p.dealerRate;
      const exp = futureExpiry30();
      c.pkg = p.code; c.profileStatus = "ACTIVE"; c.expiry = exp; c.expirySoon = false; c.lastRenewed = nowStr(); c.lastRenewedBy = actorName();
      this.queuePanelOutbound("Transworld Home (TES)", "ACTIVATE", c);
      c.balance -= p.customerRate;
      c.ledger.unshift({ date: nowStr(), desc: `Recharge (${p.code})`, debit: p.customerRate, credit: 0, bal: c.balance });
      if (paid > 0) { c.balance += paid; c.ledger.unshift({ date: nowStr(), desc: `${method} Payment`, debit: 0, credit: paid, bal: c.balance }); }
      if (sync && p.iptvBundled) {
        c.iptv = { enabled: true, username: "tv_" + c.username, plan: p.iptvPlan, status: "ACTIVE", screens: p.iptvScreens, activeStreams: 1, syncedAt: nowStr(), expiry: exp };
        logIptvSync("AUTO_RENEW", c.username, `Renewed ${p.iptvPlan} till ${exp}`);
      }
      c.activity.unshift({ date: nowStr(), by: actorName(), action: `Recharged ${p.code} (Paid ${cur(paid)})` });
      state.accountingLedger.unshift({ date: nowStr(), type: "Debit", category: "Renewal", ref: "REN-" + Math.floor(1000+Math.random()*9000), desc: `Renewed ${c.username}`, amount: p.dealerRate, balanceAfter: state.dealerBalance });
      logActivity("Recharge", `Recharged ${c.username} (${p.code})`);
      closeModal(); renderHeader(); renderMain(); toast(`Recharged ${c.username} till ${exp}`);
    },
    submitAddCustomer(e) {
      e.preventDefault();
      const u = document.getElementById("acUser").value.trim();
      const pCode = document.getElementById("acPkg").value;
      const p = state.packages.find(x => x.code === pCode);
      const act = !!p; const exp = act ? futureExpiry30() : "";
      state.customers.unshift({
        id: Math.max(...state.customers.map(x => x.id)) + 1,
        username: u, name: document.getElementById("acName").value.trim(), balance: act ? -p.customerRate : 0,
        networkStatus: "Offline", profileStatus: act ? "ACTIVE" : "REGISTERED", pkg: act ? p.code : "", expiry: exp, expirySoon: false,
        address: document.getElementById("acAddr").value.trim() || "Main Sector", city: document.getElementById("acCity").value.trim() || "Rawalpindi",
        mobile: document.getElementById("acMob").value.trim(), cnic: document.getElementById("acCnic").value.trim() || "37405-0000000-0",
        email: `${u}@airnova.pk`, createdAt: nowStr(), password: document.getElementById("acPass").value,
        nas: state.nasList[0] ? (state.nasList[0].ip + " (" + state.nasList[0].name + ")") : "Unassigned", connType: "Radius PPPoE", subDealer: document.getElementById("acSd").value,
        lastRenewed: act ? nowStr() : "-", lastRenewedBy: act ? actorName() : "-", mac: "Not Bound", framedIp: "-", cnicVerified: false,
        iptv: act && p.iptvBundled ? { enabled: true, username: "tv_" + u, plan: p.iptvPlan, status: "ACTIVE", screens: p.iptvScreens, activeStreams: 0, syncedAt: nowStr(), expiry: exp } : { enabled: false, username: "Not Provisioned", plan: "None", status: "PENDING", screens: 0, activeStreams: 0, syncedAt: "-", expiry: "-" },
        ledger: act ? [{ date: nowStr(), desc: `Activation (${p.code})`, debit: p.customerRate, credit: 0, bal: -p.customerRate }] : [],
        sessions: [], activity: [{ date: nowStr(), by: actorName(), action: "Account created" }]
      });
      if (act && state.dealerBalance >= p.dealerRate) state.dealerBalance -= p.dealerRate;
      logActivity("Customer", `Created ${u}`);
      closeModal(); renderHeader(); this.navigate("customers"); toast(`Created ${u}`);
    },
    submitChangePass(e, id) {
      e.preventDefault();
      const c = state.customers.find(x => x.id === id);
      c.password = document.getElementById("cpNew").value;
      if (document.getElementById("cpIptv").checked && c.iptv.enabled) logIptvSync("PASS_SYNC", c.username, "Password synced to IPTV");
      logActivity("Customer", `Changed password for ${c.username}`);
      closeModal(); renderMain(); toast("Password updated");
    },
    formatPkCnic(el) { if (window.AIRNOVA_AREA_PERMS) window.AIRNOVA_AREA_PERMS.formatPkCnic(el); },
    formatPkMobile(el) { if (window.AIRNOVA_AREA_PERMS) window.AIRNOVA_AREA_PERMS.formatPkMobile(el); },
    onCityChange(prefix) {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const cityEl = document.getElementById(prefix + "City");
      const areaEl = document.getElementById(prefix + "Area");
      const subEl = document.getElementById(prefix + "SubArea");
      if (!cityEl || !areaEl || !subEl) return;
      const areas = AP.getAreasForCityName(state, cityEl.value);
      areaEl.innerHTML = areas.map(a => `<option value="${a.name}">${a.name}</option>`).join("");
      const firstArea = areas[0] ? areas[0].name : "";
      const subs = firstArea ? AP.getSubAreasForAreaName(state, firstArea) : [];
      subEl.innerHTML = (prefix === "cc" ? `<option value="">-- Please Select --</option>` : "") +
        subs.map(s => `<option value="${s.name}">${s.name}</option>`).join("");
    },
    onAreaChange(prefix) {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const areaEl = document.getElementById(prefix + "Area");
      const subEl = document.getElementById(prefix + "SubArea");
      if (!areaEl || !subEl) return;
      const subs = AP.getSubAreasForAreaName(state, areaEl.value);
      subEl.innerHTML = (prefix === "cc" ? `<option value="">-- Please Select --</option>` : "") +
        subs.map(s => `<option value="${s.name}">${s.name}</option>`).join("");
    },
    openDocPreview(mode, idx) {
      const list = mode === "edit" ? _editCustDocs : mode === "create" ? _createCustDocs : ((state.customers.find(x => x.id === state.selectedCustomerId) || {}).docs || []);
      const doc = list[idx];
      if (!doc || !doc.dataUrl) { toast("Is document ka photo abhi upload nahi hua", "warning"); return; }
      openModal("docPreview", doc);
    },
    zoomDocPreview(delta) {
      const st = window._docPreviewState || { zoom: 1, rotate: 0 };
      st.zoom = Math.max(0.5, Math.min(4, +(st.zoom + delta).toFixed(2)));
      window._docPreviewState = st;
      const img = document.getElementById("docPreviewImg");
      const lbl = document.getElementById("docZoomLbl");
      if (img) img.style.transform = `scale(${st.zoom}) rotate(${st.rotate}deg)`;
      if (lbl) lbl.textContent = Math.round(st.zoom * 100) + "%";
    },
    rotateDocPreview(deg) {
      const st = window._docPreviewState || { zoom: 1, rotate: 0 };
      st.rotate = (st.rotate + deg) % 360;
      window._docPreviewState = st;
      const img = document.getElementById("docPreviewImg");
      if (img) img.style.transform = `scale(${st.zoom}) rotate(${st.rotate}deg)`;
    },
    resetDocPreview() {
      window._docPreviewState = { zoom: 1, rotate: 0 };
      const img = document.getElementById("docPreviewImg");
      const lbl = document.getElementById("docZoomLbl");
      if (img) img.style.transform = "scale(1) rotate(0deg)";
      if (lbl) lbl.textContent = "100%";
    },
    refreshWhatsAppQr(type, id) {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const wa = AP.getWhatsApp(state, type, id);
      wa.sessionToken = "WA-" + type.toUpperCase() + "-" + id + "-" + Math.floor(100000 + Math.random() * 900000);
      saveState();
      openModal(type === "dealer" ? "dealerWa" : "subDealerWa", id);
      toast("New WhatsApp QR generated");
    },
    connectWhatsApp(type, id) {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const wa = AP.getWhatsApp(state, type, id);
      wa.connected = true;
      wa.connectedAt = nowStr();
      const ph = document.getElementById("waPhone");
      if (ph && ph.value.trim()) wa.phone = ph.value.trim();
      saveState();
      logActivity("WhatsApp", `WhatsApp QR connected for ${type} #${id}`);
      openModal(type === "dealer" ? "dealerWa" : "subDealerWa", id);
      renderMain();
      toast("WhatsApp successfully connected!");
    },
    disconnectWhatsApp(type, id) {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const wa = AP.getWhatsApp(state, type, id);
      wa.connected = false;
      wa.connectedAt = "";
      saveState();
      logActivity("WhatsApp", `WhatsApp disconnected for ${type} #${id}`);
      openModal(type === "dealer" ? "dealerWa" : "subDealerWa", id);
      renderMain();
      toast("WhatsApp disconnected");
    },
    saveWhatsAppConfig(e, type, id) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const wa = AP.getWhatsApp(state, type, id);
      const gv = (elId) => { const el = document.getElementById(elId); return el ? el.value.trim() : ""; };
      wa.phone = gv("waPhone");
      wa.gatewayUrl = gv("waGatewayUrl");
      wa.notifyWelcome = !!(document.getElementById("waNotifWelcome") && document.getElementById("waNotifWelcome").checked);
      wa.notifyRecharge = !!(document.getElementById("waNotifRecharge") && document.getElementById("waNotifRecharge").checked);
      wa.notifyExpiry = !!(document.getElementById("waNotifExpiry") && document.getElementById("waNotifExpiry").checked);
      saveState();
      closeModal(); renderMain(); toast("WhatsApp settings save ho gayi");
    },
    toggleCreateMacLock() {
      const sel = document.getElementById("ccMacLock");
      const inp = document.getElementById("ccMac");
      if (!sel || !inp) return;
      const enabled = sel.value === "Enable";
      inp.disabled = !enabled;
      if (enabled) inp.focus();
    },
    toggleCreateConnInfo() {
      const body = document.getElementById("ccConnInfoBody");
      const hint = document.getElementById("ccConnToggleHint");
      if (!body || !hint) return;
      const hidden = body.style.display === "none";
      body.style.display = hidden ? "flex" : "none";
      hint.textContent = hidden ? "Click to collapse" : "Click to expand";
    },
    addCreateDocRow() {
      _createCustDocs.push({ type: "CNIC Front", fileName: "", dataUrl: "" });
      const w = document.getElementById("ccDocsWrap");
      if (w) w.innerHTML = renderCreateDocsTableHtml();
    },
    removeCreateDocRow(idx) {
      _createCustDocs.splice(idx, 1);
      const w = document.getElementById("ccDocsWrap");
      if (w) w.innerHTML = renderCreateDocsTableHtml();
    },
    updateCreateDocType(idx, val) {
      if (_createCustDocs[idx]) _createCustDocs[idx].type = val;
    },
    updateCreateDocFile(idx, inputEl) {
      const f = inputEl && inputEl.files && inputEl.files[0];
      if (!_createCustDocs[idx] || !f) return;
      _createCustDocs[idx].fileName = f.name;
      if (f.type && f.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => {
          _createCustDocs[idx].dataUrl = reader.result;
          const w = document.getElementById("ccDocsWrap");
          if (w) w.innerHTML = renderCreateDocsTableHtml();
        };
        reader.readAsDataURL(f);
      } else {
        const w = document.getElementById("ccDocsWrap");
        if (w) w.innerHTML = renderCreateDocsTableHtml();
      }
    },
    resetCreateDocs() {
      _createCustDocs = [
        { type: "CNIC Front", fileName: "", dataUrl: "" },
        { type: "CNIC Back", fileName: "", dataUrl: "" }
      ];
      setTimeout(() => {
        const w = document.getElementById("ccDocsWrap");
        if (w) w.innerHTML = renderCreateDocsTableHtml();
        const mac = document.getElementById("ccMac");
        if (mac) mac.disabled = true;
      }, 0);
    },
    addEditDocRow() {
      _editCustDocs.push({ type: "CNIC Front", fileName: "", dataUrl: "" });
      const w = document.getElementById("ecDocsWrap");
      if (w) w.innerHTML = renderEditDocsTableHtml();
    },
    removeEditDocRow(idx) {
      _editCustDocs.splice(idx, 1);
      const w = document.getElementById("ecDocsWrap");
      if (w) w.innerHTML = renderEditDocsTableHtml();
    },
    updateEditDocType(idx, val) {
      if (_editCustDocs[idx]) _editCustDocs[idx].type = val;
    },
    updateEditDocFile(idx, inputEl) {
      const f = inputEl && inputEl.files && inputEl.files[0];
      if (!_editCustDocs[idx] || !f) return;
      _editCustDocs[idx].fileName = f.name;
      if (f.type && f.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => {
          _editCustDocs[idx].dataUrl = reader.result;
          const w = document.getElementById("ecDocsWrap");
          if (w) w.innerHTML = renderEditDocsTableHtml();
        };
        reader.readAsDataURL(f);
      } else {
        const w = document.getElementById("ecDocsWrap");
        if (w) w.innerHTML = renderEditDocsTableHtml();
      }
    },
    submitCreateCustomerPage(e) {
      if (e && e.preventDefault) e.preventDefault();
      try {
        const AP = window.AIRNOVA_AREA_PERMS;
        const gv = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
        const normPanel = (p) => String(p || "Local RADIUS").trim().toLowerCase();
        const u = gv("ccUser");
        const pass = document.getElementById("ccPass") ? document.getElementById("ccPass").value : "";
        const conf = document.getElementById("ccPassConf") ? document.getElementById("ccPassConf").value : "";
        const cnic = gv("ccCnic");
        const mob = gv("ccMob");
        if (!u) { toast("Username required", "error"); return false; }
        if (pass.length < 4) { toast("Password kam az kam 4 characters ka hona chahiye", "error"); return false; }
        if (pass !== conf) { toast("Password aur Confirm Password match nahi kar rahe", "error"); return false; }
        if (AP && !AP.isValidPkCnic(cnic)) { toast("CNIC Pakistan format mai 13 digits ka hona chahiye (XXXXX-XXXXXXX-X)", "error"); return false; }
        if (AP && !AP.isValidPkMobile(mob)) { toast("Mobile Pakistan format mai 11 digits ka hona chahiye (03XX-XXXXXXX)", "error"); return false; }
        const selPanel = gv("ccPanelName") || ((state.activePanel && state.activePanel !== "ALL") ? state.activePanel : "Local RADIUS");
        const dupSamePanel = (state.customers || []).some(x =>
          String(x.username || "").trim().toLowerCase() === u.toLowerCase() &&
          normPanel(x.panelName) === normPanel(selPanel)
        );
        if (dupSamePanel) {
          toast(`User "${u}" pehle se "${selPanel}" panel mai maujood hai! Same panel mai dobara nahi ban sakta.`, "error");
          return false;
        }
        const macLock = gv("ccMacLock") || "Disable";
        const macVal = gv("ccMac");
        const billRadio = document.querySelector('input[name="ccBillingType"]:checked');
        const iptvPkg = gv("ccIptvPkg");
        const iptvScreens = Math.max(1, parseInt(gv("ccIptvScreens"), 10) || 1);
        const iptvAuto = !!(document.getElementById("ccIptvAuto") && document.getElementById("ccIptvAuto").checked);
        const iptvEnabled = iptvAuto || !!iptvPkg;
        const newId = Math.max(0, ...(state.customers || []).map(x => x.id)) + 1;
        const uploadedDocs = _createCustDocs.filter(d => d.fileName || d.dataUrl);
        const newCust = {
          id: newId,
          panelName: selPanel,
          username: u,
          name: gv("ccName"),
          balance: 0,
          networkStatus: "Offline",
          profileStatus: "REGISTERED",
          pkg: "",
          expiry: "",
          expirySoon: false,
          address: gv("ccAddr"),
          city: gv("ccCity") || "Rawalpindi",
          area: gv("ccArea") || "AMMAR PURA",
          subArea: gv("ccSubArea") || "",
          mobile: mob,
          cnic,
          email: gv("ccEmail") || `${u}@airnova.pk`,
          createdAt: nowStr(),
          password: pass,
          macLock,
          mac: (macLock === "Enable" && macVal) ? macVal : "Not Bound",
          billingType: billRadio ? billRadio.value : "Variable",
          comment: gv("ccComment"),
          connType: gv("ccConnType") || "Radius PPPoE",
          nas: gv("ccNas") || (state.nasList[0] ? `${state.nasList[0].ip} (${state.nasList[0].name})` : "Unassigned"),
          boxPopNumber: gv("ccBoxPopNo"),
          boxPopAddress: gv("ccBoxPopAddr"),
          electricitySocket: gv("ccElecSocket"),
          cableType: gv("ccCableType"),
          uplinkPort: gv("ccUplinkPort"),
          fiberCodeId: gv("ccFiberCode"),
          fiberColors: gv("ccFiberColors"),
          onuBoard: gv("ccOnuBoard"),
          onuPort: gv("ccOnuPort"),
          backupConn: gv("ccBackupConn"),
          subDealer: actorName(),
          lastRenewed: "-",
          lastRenewedBy: "-",
          framedIp: "-",
          cnicVerified: uploadedDocs.length > 0,
          docs: uploadedDocs.map(d => Object.assign({}, d)),
          iptv: iptvEnabled
            ? { enabled: true, username: u, password: pass, plan: iptvPkg || "IPTV Basic", status: "ACTIVE", screens: iptvScreens, activeStreams: 0, syncedAt: nowStr(), expiry: "-" }
            : { enabled: false, username: u, password: pass, plan: "None", status: "PENDING", screens: 0, activeStreams: 0, syncedAt: "-", expiry: "-" },
          ledger: [],
          sessions: [],
          activity: [{ date: nowStr(), by: actorName(), action: iptvEnabled ? `Account created in ${selPanel} & auto-linked to IPTV` : `Account created in ${selPanel}` }]
        };
        state.customers.unshift(newCust);
        if (iptvEnabled && state.iptvConfig && state.iptvConfig.autoCreateOnCustomer !== false) {
          this.pushIptvApi("CREATE", newCust);
        }
        if (this.dispatchWhatsAppMessage && window.AIRNOVA_NET_VIEWS) {
          const waCfg = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
          if (waCfg.enabled && waCfg.sendWelcome && newCust.mobile) {
            this.dispatchWhatsAppMessage("welcome", newCust);
          }
        }
        _createCustDocs = [
          { type: "CNIC Front", fileName: "", dataUrl: "" },
          { type: "CNIC Back", fileName: "", dataUrl: "" }
        ];
        logActivity("Customer", `Created customer ${u} [${selPanel}]` + (iptvEnabled ? " + IPTV API linked" : ""));
        saveState();
        renderHeader();
        this.navigate("profile", newId);
        toast(iptvEnabled ? `Customer ${u} (${selPanel}) create ho gaya aur IPTV API par same user/pass send ho gaya` : `Customer ${u} (${selPanel}) create ho gaya`);
      } catch (err) {
        console.error("submitCreateCustomerPage error:", err);
        toast("Customer create error: " + (err && err.message ? err.message : "Unknown error"), "error");
      }
      return false;
    },
    toggleMacLockInput() {
      const sel = document.getElementById("ecMacLock");
      const inp = document.getElementById("ecMac");
      if (!sel || !inp) return;
      const enabled = sel.value === "Enable";
      inp.disabled = !enabled;
      if (enabled) inp.focus();
    },
    toggleEditConnInfo() {
      const body = document.getElementById("ecConnInfoBody");
      const hint = document.getElementById("ecConnToggleHint");
      if (!body || !hint) return;
      const hidden = body.style.display === "none";
      body.style.display = hidden ? "flex" : "none";
      hint.textContent = hidden ? "Click to collapse" : "Click to expand";
    },
    submitEditCustomer(e, id) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      const c = state.customers.find(x => x.id === id);
      if (!c) return;
      const gv = (elId) => { const el = document.getElementById(elId); return el ? el.value.trim() : null; };
      const normPanel = (p) => String(p || "Local RADIUS").trim().toLowerCase();
      const targetPanel = (gv("ecPanelName") !== null && gv("ecPanelName") !== "") ? gv("ecPanelName") : (c.panelName || "Local RADIUS");
      const newUser = gv("ecUser");
      const targetUser = (state.role === "admin" && newUser) ? newUser : c.username;
      if ((state.customers || []).some(x =>
        x.id !== c.id &&
        String(x.username || "").trim().toLowerCase() === String(targetUser || "").trim().toLowerCase() &&
        normPanel(x.panelName) === normPanel(targetPanel)
      )) {
        toast(`User "${targetUser}" pehle se "${targetPanel}" panel mai maujood hai!`, "error"); return;
      }
      if (state.role === "admin" && newUser && newUser !== c.username) {
        c.username = newUser;
      }
      if (state.role === "admin") {
        const pEl = document.getElementById("ecPass");
        const cEl = document.getElementById("ecPassConf");
        if (pEl && cEl && pEl.value !== "") {
          if (pEl.value.length < 4) { toast("Password kam az kam 4 characters ka hona chahiye", "error"); return; }
          if (pEl.value !== cEl.value) { toast("Password aur Confirm Password match nahi kar rahe", "error"); return; }
          c.password = pEl.value;
        }
      }
      const cnic = gv("ecCnic");
      const mob = gv("ecMob");
      if (AP && cnic !== null && !AP.isValidPkCnic(cnic)) { toast("CNIC Pakistan format mai 13 digits ka hona chahiye (XXXXX-XXXXXXX-X)", "error"); return; }
      if (AP && mob !== null && !AP.isValidPkMobile(mob)) { toast("Mobile Pakistan format mai 11 digits ka hona chahiye (03XX-XXXXXXX)", "error"); return; }
      c.panelName = targetPanel;
      if (gv("ecName") !== null) c.name = gv("ecName");
      if (cnic !== null) c.cnic = cnic;
      if (gv("ecEmail") !== null) c.email = gv("ecEmail");
      if (mob !== null) c.mobile = mob;
      if (gv("ecCity") !== null) c.city = gv("ecCity");
      if (gv("ecArea") !== null) c.area = gv("ecArea");
      if (gv("ecSubArea") !== null) c.subArea = gv("ecSubArea");
      if (gv("ecAddr") !== null) c.address = gv("ecAddr");
      const macLock = gv("ecMacLock");
      if (macLock !== null) {
        c.macLock = macLock;
        const macVal = gv("ecMac");
        c.mac = (macLock === "Enable" && macVal) ? macVal : "Not Bound";
      }
      const billRadio = document.querySelector('input[name="ecBillingType"]:checked');
      if (billRadio) c.billingType = billRadio.value;
      if (gv("ecComment") !== null) c.comment = gv("ecComment");
      if (gv("ecConnType") !== null) c.connType = gv("ecConnType");
      if (gv("ecNas") !== null) c.nas = gv("ecNas");
      if (gv("ecBoxPopNo") !== null) c.boxPopNumber = gv("ecBoxPopNo");
      if (gv("ecBoxPopAddr") !== null) c.boxPopAddress = gv("ecBoxPopAddr");
      if (gv("ecElecSocket") !== null) c.electricitySocket = gv("ecElecSocket");
      if (gv("ecCableType") !== null) c.cableType = gv("ecCableType");
      if (gv("ecUplinkPort") !== null) c.uplinkPort = gv("ecUplinkPort");
      if (gv("ecFiberCode") !== null) c.fiberCodeId = gv("ecFiberCode");
      if (gv("ecFiberColors") !== null) c.fiberColors = gv("ecFiberColors");
      if (gv("ecOnuBoard") !== null) c.onuBoard = gv("ecOnuBoard");
      if (gv("ecOnuPort") !== null) c.onuPort = gv("ecOnuPort");
      if (gv("ecBackupConn") !== null) c.backupConn = gv("ecBackupConn");
      const iptvPkg = gv("ecIptvPkg");
      const iptvScreens = parseInt(gv("ecIptvScreens") || "1", 10) || 1;
      const iptvSyncEl = document.getElementById("ecIptvSync");
      if (iptvPkg !== null) {
        c.iptv = c.iptv || {};
        c.iptv.username = c.username;
        c.iptv.password = c.password;
        if (iptvPkg) {
          c.iptv.enabled = true;
          c.iptv.plan = iptvPkg;
          c.iptv.screens = iptvScreens;
          c.iptv.status = "ACTIVE";
          c.iptv.syncedAt = nowStr();
        } else if (iptvSyncEl && !iptvSyncEl.checked) {
          c.iptv.enabled = false;
          c.iptv.plan = "None";
          c.iptv.status = "UNLINKED";
        }
        if (iptvSyncEl && iptvSyncEl.checked) {
          this.pushIptvApi("UPDATE", c);
        }
      }
      c.docs = _editCustDocs.map(d => Object.assign({}, d));
      if (c.docs.some(d => d.fileName || d.dataUrl)) c.cnicVerified = true;
      _editCustDocsId = null;
      c.activity = c.activity || [];
      c.activity.unshift({ date: nowStr(), by: actorName(), action: "Updated customer profile, IPTV & documents" });
      logActivity("Customer", `Updated customer ${c.username}`);
      closeModal();
      this.navigate("profile", c.id);
      toast(`Customer ${c.username} updated`);
    },
    // ------------------ Area Management CRUD ------------------
    setAreaTab(t) {
      state.areaTab = t;
      renderMain();
    },
    addCity(e) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      AP.ensureData(state);
      const name = document.getElementById("amCityName").value.trim();
      const code = (document.getElementById("amCityCode").value.trim() || name.slice(0, 3)).toUpperCase();
      if (!name) return;
      if (state.areaManagement.cities.some(c => c.name.toLowerCase() === name.toLowerCase())) {
        toast("Yeh City pehle se maujood hai", "error"); return;
      }
      const id = Math.max(0, ...state.areaManagement.cities.map(c => c.id)) + 1;
      state.areaManagement.cities.push({ id, name, code });
      logActivity("Area Management", `Added city ${name}`);
      renderMain(); toast(`City ${name} add ho gayi`);
    },
    editCity(id) {
      const c = (state.areaManagement.cities || []).find(x => x.id === id);
      if (!c) return;
      const nm = prompt("City ka naya naam likhein:", c.name);
      if (nm === null || !nm.trim()) return;
      c.name = nm.trim();
      renderMain(); toast("City update ho gayi");
    },
    deleteCity(id) {
      if (!confirm("Kya aap is City aur is ke Areas/Sub-Areas ko delete karna chahte hain?")) return;
      const areaIds = (state.areaManagement.areas || []).filter(a => a.cityId === id).map(a => a.id);
      state.areaManagement.cities = state.areaManagement.cities.filter(c => c.id !== id);
      state.areaManagement.areas = state.areaManagement.areas.filter(a => a.cityId !== id);
      state.areaManagement.subAreas = state.areaManagement.subAreas.filter(s => !areaIds.includes(s.areaId));
      renderMain(); toast("City delete ho gayi");
    },
    addArea(e) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      AP.ensureData(state);
      const cityId = Number(document.getElementById("amAreaCityId").value);
      const name = document.getElementById("amAreaName").value.trim();
      if (!cityId || !name) return;
      const id = Math.max(0, ...state.areaManagement.areas.map(a => a.id)) + 1;
      state.areaManagement.areas.push({ id, cityId, name });
      logActivity("Area Management", `Added area ${name}`);
      renderMain(); toast(`Area ${name} add ho gaya`);
    },
    editArea(id) {
      const a = (state.areaManagement.areas || []).find(x => x.id === id);
      if (!a) return;
      const nm = prompt("Area ka naya naam likhein:", a.name);
      if (nm === null || !nm.trim()) return;
      a.name = nm.trim();
      renderMain(); toast("Area update ho gaya");
    },
    deleteArea(id) {
      if (!confirm("Kya aap is Area aur is ke Sub-Areas ko delete karna chahte hain?")) return;
      state.areaManagement.areas = state.areaManagement.areas.filter(a => a.id !== id);
      state.areaManagement.subAreas = state.areaManagement.subAreas.filter(s => s.areaId !== id);
      renderMain(); toast("Area delete ho gaya");
    },
    addSubArea(e) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      AP.ensureData(state);
      const areaId = Number(document.getElementById("amSubAreaAreaId").value);
      const name = document.getElementById("amSubAreaName").value.trim();
      if (!areaId || !name) return;
      const id = Math.max(0, ...state.areaManagement.subAreas.map(s => s.id)) + 1;
      state.areaManagement.subAreas.push({ id, areaId, name });
      logActivity("Area Management", `Added sub-area ${name}`);
      renderMain(); toast(`Sub-Area ${name} add ho gaya`);
    },
    editSubArea(id) {
      const s = (state.areaManagement.subAreas || []).find(x => x.id === id);
      if (!s) return;
      const nm = prompt("Sub-Area ka naya naam likhein:", s.name);
      if (nm === null || !nm.trim()) return;
      s.name = nm.trim();
      renderMain(); toast("Sub-Area update ho gaya");
    },
    deleteSubArea(id) {
      if (!confirm("Kya aap is Sub-Area ko delete karna chahte hain?")) return;
      state.areaManagement.subAreas = state.areaManagement.subAreas.filter(s => s.id !== id);
      renderMain(); toast("Sub-Area delete ho gaya");
    },
    // ------------------ Dealer & Sub-Dealer Permissions & Package Rates ------------------
    applyPermPreset(mode) {
      document.querySelectorAll(".perm-chk").forEach(chk => {
        const k = chk.getAttribute("data-key");
        if (mode === "full") chk.checked = true;
        else if (mode === "nodelete") chk.checked = (k !== "canDeleteCustomer");
        else if (mode === "readonly") chk.checked = false;
      });
      const rn = document.getElementById("permRoleName");
      if (rn) {
        rn.value = mode === "full" ? "Full Access" : mode === "nodelete" ? "No Delete Role" : "View Only";
      }
    },
    saveAccountPermissions(e, type, id) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      AP.ensureData(state);
      const perms = AP.getPerms(state, type, id);
      const rn = document.getElementById("permRoleName");
      if (rn && rn.value.trim()) perms.roleName = rn.value.trim();
      document.querySelectorAll(".perm-chk").forEach(chk => {
        perms[chk.getAttribute("data-key")] = !!chk.checked;
      });
      state.accountPermissions[type + "_" + id] = perms;
      logActivity("Permissions", `Updated permission role (${perms.roleName}) for ${type} #${id}`);
      closeModal(); renderMain(); toast("Permission role save ho gaya");
    },
    updatePkgMarginPreview(inp) {
      const cust = parseFloat(inp.getAttribute("data-cust")) || 0;
      const rate = parseFloat(inp.value) || 0;
      const diff = cust - rate;
      const row = inp.closest("tr");
      const cell = row ? row.querySelector(".pkg-margin-cell") : null;
      if (cell) {
        cell.textContent = cur(diff);
        cell.style.color = diff >= 0 ? "#16a34a" : "#dc2645";
      }
    },
    saveAccountPackages(e, type, id) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      AP.ensureData(state);
      const map = {};
      document.querySelectorAll(".pkg-assign-chk").forEach(chk => {
        const code = chk.getAttribute("data-code");
        const rateInp = document.querySelector(`.pkg-rate-inp[data-code="${CSS.escape(code)}"]`);
        map[code] = { assigned: !!chk.checked, rate: rateInp ? (parseFloat(rateInp.value) || 0) : 0 };
      });
      state.accountPackages[type + "_" + id] = map;
      logActivity("Packages", `Assigned packages & custom rates for ${type} #${id}`);
      closeModal(); renderMain(); toast("Packages aur custom rates save ho gaye");
    },
    onBulkPanelChange(panelName) {
      const AP = window.AIRNOVA_AREA_PERMS;
      const el = document.getElementById("bcPanelLogoPreview");
      if (el) el.innerHTML = AP && AP.renderPanelLogo ? AP.renderPanelLogo(panelName, state, { showFullName: true }) : panelName;
    },
    exportBulkSample() {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const selEl = document.getElementById("bcPanelName");
      const pName = (selEl && selEl.value) || ((state.activePanel && state.activePanel !== "ALL") ? state.activePanel : "Local RADIUS");
      const rows = [
        ["username", "full_name", "mobile", "city", "cnic", "address", "password", "package", "panel"],
        ["bilal_5501", "Bilal Ahmed", "0300-1112233", "Rawalpindi", "37405-1234567-1", "Ammar Pura Street 4", "Pass@1234", "DIS-20Mb-True", pName],
        ["kamran_5502", "Kamran Khan", "0312-4445566", "Islamabad", "61101-7654321-3", "F-10 Markaz Flat 8", "Pass@1234", "DIS-50Mb-True", pName]
      ];
      AP.downloadCsvFile(`airnova_bulk_sample_${pName.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}.csv`, rows);
      toast(`Sample Excel/CSV template (${pName}) download ho gaya`);
    },
    exportAllCustomersExcel() {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const scoped = getScopedCustomers();
      const rows = [
        ["username", "full_name", "panel", "mobile", "city", "cnic", "address", "password", "package", "status", "expiry", "balance"]
      ];
      scoped.forEach(c => {
        rows.push([c.username, c.name, c.panelName || "Local RADIUS", c.mobile, c.city, c.cnic, c.address, c.password, c.pkg || "", c.profileStatus, c.expiry || "", c.balance || 0]);
      });
      const tag = (state.activePanel && state.activePanel !== "ALL") ? state.activePanel.replace(/[^a-z0-9]+/gi, "_").toLowerCase() : "all";
      AP.downloadCsvFile(`airnova_customers_${tag}_export.csv`, rows);
      toast(`Exported ${scoped.length} customers to Excel/CSV`);
    },
    handleBulkExcelFile(inputEl) {
      const AP = window.AIRNOVA_AREA_PERMS;
      const file = inputEl && inputEl.files && inputEl.files[0];
      const statusEl = document.getElementById("bcFileStatus");
      if (!AP || !file) return;
      AP.parseExcelOrCsvFile(file, (rows) => {
        if (!rows.length) {
          if (statusEl) statusEl.textContent = "File mai koi rows nahi mili.";
          return;
        }
        const firstCell = String(rows[0][0] || "").toLowerCase();
        const dataRows = (firstCell === "username" || firstCell === "user") ? rows.slice(1) : rows;
        const lines = dataRows.map(r => r.map(c => String(c == null ? "" : c).replace(/,/g, " ").trim()).join(",")).filter(Boolean);
        const ta = document.getElementById("bcCsv");
        if (ta) ta.value = lines.join("\n");
        if (statusEl) statusEl.innerHTML = `<strong style="color:#16a34a;">✓ Loaded ${lines.length} customers from "${file.name}" — ab "Import Customers" par click karein.</strong>`;
      }, (err) => {
        if (statusEl) statusEl.innerHTML = `<strong style="color:#dc2645;">${err}</strong>`;
        toast(err, "error");
      });
    },
    submitBulkCreate(e) {
      e.preventDefault();
      const lines = document.getElementById("bcCsv").value.trim().split("\n").filter(Boolean);
      const selEl = document.getElementById("bcPanelName");
      const targetPanel = (selEl && selEl.value) || ((state.activePanel && state.activePanel !== "ALL") ? state.activePanel : "Local RADIUS");
      let n = 0, skipped = 0;
      lines.forEach(line => {
        const cols = line.split(",").map(s => (s || "").trim());
        const [u, nm, mb, ct, cnic, addr, pass, pkgCode, panelCol] = cols;
        if (!u || !nm || u.toLowerCase() === "username") return;
        const rowPanel = panelCol || targetPanel;
        if ((state.customers || []).some(x => x.username.toLowerCase() === u.toLowerCase() && String(x.panelName || "Local RADIUS").toLowerCase() === rowPanel.toLowerCase())) { skipped++; return; }
        const p = pkgCode ? (state.packages || []).find(x => x.code.toLowerCase() === pkgCode.toLowerCase()) : null;
        const act = !!p;
        const exp = act ? futureExpiry30() : "";
        const newCust = {
          id: Math.max(0, ...(state.customers || []).map(x => x.id)) + 1,
          panelName: rowPanel,
          username: u, name: nm, balance: 0,
          networkStatus: "Offline", profileStatus: act ? "ACTIVE" : "REGISTERED",
          pkg: act ? p.code : (pkgCode || ""), expiry: exp, expirySoon: false,
          address: addr || "Bulk Imported", city: ct || "Rawalpindi",
          mobile: mb || "0300-0000000", cnic: cnic || "37405-0000000-0",
          email: `${u}@airnova.pk`, createdAt: nowStr(), password: pass || "user1234",
          nas: state.nasList[0] ? `${state.nasList[0].ip} (${state.nasList[0].name})` : "45.249.11.243 (HW-ISB-09)",
          connType: "Radius PPPoE", subDealer: actorName(),
          lastRenewed: act ? nowStr() : "-", lastRenewedBy: act ? actorName() : "-",
          mac: "Not Bound", framedIp: "-", cnicVerified: false, docs: [],
          iptv: { enabled: false, username: u, password: pass || "user1234", plan: "None", status: "PENDING", screens: 0, activeStreams: 0, syncedAt: "-", expiry: "-" },
          ledger: [], sessions: [], activity: [{ date: nowStr(), by: actorName(), action: "Imported via Bulk Excel/CSV" }]
        };
        state.customers.unshift(newCust);
        n++;
      });
      logActivity("Bulk Operations", `Bulk imported ${n} customers via Excel/CSV` + (skipped ? ` (${skipped} duplicates skipped)` : ""));
      closeModal(); this.navigate("customers");
      toast(`Imported ${n} customers` + (skipped ? ` (${skipped} duplicate skip)` : ""));
    },
    submitDeposit(e) {
      e.preventDefault();
      const amt = Number(document.getElementById("depAmt").value);
      state.dealerBalance += amt;
      state.accountingLedger.unshift({ date: nowStr(), type: "Credit", category: "Deposit", ref: "DEP-" + Math.floor(1000+Math.random()*9000), desc: document.getElementById("depNote").value, amount: amt, balanceAfter: state.dealerBalance });
      logActivity("Accounting", `Deposited ${cur(amt)}`);
      closeModal(); renderHeader(); renderMain(); toast(`Credited ${cur(amt)}`);
    },
    submitTransfer(e, sdId) {
      e.preventDefault();
      const amt = Number(document.getElementById("trfAmt").value);
      const sd = state.subDealers.find(x => x.id === sdId);
      if (amt > state.dealerBalance) { toast("Insufficient balance", "error"); return; }
      state.dealerBalance -= amt; sd.balance += amt;
      state.accountingLedger.unshift({ date: nowStr(), type: "Debit", category: "Sub-Dealer Transfer", ref: "TRF-" + Math.floor(1000+Math.random()*9000), desc: `To ${sd.name}`, amount: amt, balanceAfter: state.dealerBalance });
      closeModal(); renderHeader(); renderMain(); toast(`Transferred ${cur(amt)} to ${sd.name}`);
    },
    toggleRowPass(key) {
      if (!state.revealedPasswords) state.revealedPasswords = {};
      state.revealedPasswords[key] = !state.revealedPasswords[key];
      renderMain();
    },
    submitAddSuperAdmin(e) {
      e.preventDefault();
      const username = document.getElementById("saUser").value.trim();
      const password = document.getElementById("saPass").value;
      if ((state.superAdmins || []).some(x => x.username.toLowerCase() === username.toLowerCase())) {
        toast("Username already exists!", "error"); return;
      }
      const nextNum = Math.max(0, ...(state.superAdmins || []).map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
      state.superAdmins.push({
        id: "SA-" + nextNum,
        username,
        password,
        name: document.getElementById("saName").value.trim(),
        roleTitle: document.getElementById("saRoleTitle").value.trim() || "Super Admin",
        phone: document.getElementById("saPhone").value.trim(),
        email: document.getElementById("saEmail").value.trim(),
        status: document.getElementById("saStatus").value || "Active"
      });
      logActivity("Super Admin", `Created Super Admin account ${username}`);
      closeModal(); this.navigate("superadmins"); toast(`Super Admin ${username} created`);
    },
    submitEditSuperAdmin(e, saId) {
      e.preventDefault();
      const sa = (state.superAdmins || []).find(x => x.id === saId);
      if (!sa) return;
      const username = document.getElementById("editSaUser").value.trim();
      if ((state.superAdmins || []).some(x => x.id !== saId && x.username.toLowerCase() === username.toLowerCase())) {
        toast("Username already exists!", "error"); return;
      }
      sa.username = username;
      sa.name = document.getElementById("editSaName").value.trim();
      sa.roleTitle = document.getElementById("editSaRoleTitle").value.trim() || "Super Admin";
      sa.phone = document.getElementById("editSaPhone").value.trim();
      sa.email = document.getElementById("editSaEmail").value.trim();
      sa.status = document.getElementById("editSaStatus").value || "Active";
      logActivity("Super Admin", `Updated Super Admin account ${sa.username}`);
      closeModal(); renderMain(); toast(`Super Admin ${sa.username} updated`);
    },
    submitChangeSuperAdminPass(e, saId) {
      e.preventDefault();
      const sa = (state.superAdmins || []).find(x => x.id === saId);
      if (!sa) return;
      const np = document.getElementById("saNewPass").value;
      const cp = document.getElementById("saConfPass").value;
      if (np !== cp) { toast("New password and confirm password do not match!", "error"); return; }
      sa.password = np;
      logActivity("Super Admin", `Changed password for Super Admin ${sa.username}`);
      closeModal(); renderMain(); toast(`Password updated for ${sa.username}`);
    },
    deleteSuperAdmin(saId) {
      const list = state.superAdmins || [];
      const sa = list.find(x => x.id === saId);
      if (!sa) return;
      if (list.length <= 1) { toast("Cannot delete the last Super Admin account!", "error"); return; }
      if (!confirm(`Delete Super Admin account "${sa.username}" (${sa.name})?`)) return;
      state.superAdmins = list.filter(x => x.id !== saId);
      logActivity("Super Admin", `Deleted Super Admin account ${sa.username}`);
      renderMain(); toast(`Super Admin ${sa.username} deleted`, "warning");
    },
    submitAddDealer(e) {
      e.preventDefault();
      const username = document.getElementById("dlUser").value.trim();
      const password = document.getElementById("dlPass").value;
      if ((state.dealers || []).some(x => x.username.toLowerCase() === username.toLowerCase())) {
        toast("Dealer username already exists!", "error"); return;
      }
      const nextNum = Math.max(0, ...(state.dealers || []).map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
      const name = document.getElementById("dlName").value.trim();
      state.dealers.push({
        id: "DL-" + nextNum,
        username,
        password,
        name,
        owner: document.getElementById("dlOwner").value.trim(),
        phone: document.getElementById("dlPhone").value.trim(),
        area: document.getElementById("dlArea").value.trim(),
        balance: Number(document.getElementById("dlBal").value || 0),
        marginPct: Number(document.getElementById("dlMargin").value || 15),
        status: document.getElementById("dlStatus").value || "Active"
      });
      logActivity("Dealer", `Created Dealer ${name} (${username})`);
      closeModal(); this.navigate("dealers"); toast(`Dealer ${name} created`);
    },
    submitEditDealer(e, dlId) {
      e.preventDefault();
      const d = (state.dealers || []).find(x => x.id === dlId);
      if (!d) return;
      const username = document.getElementById("editDlUser").value.trim();
      if ((state.dealers || []).some(x => x.id !== dlId && x.username.toLowerCase() === username.toLowerCase())) {
        toast("Dealer username already exists!", "error"); return;
      }
      const oldName = d.name;
      d.username = username;
      d.name = document.getElementById("editDlName").value.trim();
      d.owner = document.getElementById("editDlOwner").value.trim();
      d.phone = document.getElementById("editDlPhone").value.trim();
      d.area = document.getElementById("editDlArea").value.trim();
      if (state.role === "admin") d.balance = Number(document.getElementById("editDlBal").value || 0);
      d.marginPct = Number(document.getElementById("editDlMargin").value || 15);
      d.status = document.getElementById("editDlStatus").value || "Active";
      if (oldName !== d.name) {
        (state.subDealers || []).forEach(sd => { if (sd.parentDealer === oldName) sd.parentDealer = d.name; });
      }
      logActivity("Dealer", `Updated Dealer ${d.name} (${d.username})`);
      closeModal(); renderMain(); toast(`Dealer ${d.name} updated`);
    },
    submitChangeDealerPass(e, dlId) {
      e.preventDefault();
      const d = (state.dealers || []).find(x => x.id === dlId);
      if (!d) return;
      const np = document.getElementById("dlNewPass").value;
      const cp = document.getElementById("dlConfPass").value;
      if (np !== cp) { toast("New password and confirm password do not match!", "error"); return; }
      d.password = np;
      logActivity("Dealer", `Changed password for Dealer ${d.username}`);
      closeModal(); renderMain(); toast(`Password updated for Dealer ${d.username}`);
    },
    submitTopupDealer(e, dlId) {
      e.preventDefault();
      const d = (state.dealers || []).find(x => x.id === dlId);
      if (!d) return;
      const amt = Number(document.getElementById("dlTopupAmt").value || 0);
      if (amt <= 0) return;
      d.balance = (d.balance || 0) + amt;
      if (dlId === "DL-1") state.dealerBalance = d.balance;
      logActivity("Dealer", `Credited ${cur(amt)} to Dealer ${d.name}`);
      closeModal(); renderHeader(); renderMain(); toast(`Credited ${cur(amt)} to ${d.name}`);
    },
    deleteDealer(dlId) {
      const d = (state.dealers || []).find(x => x.id === dlId);
      if (!d) return;
      if (!confirm(`Delete Dealer "${d.name}" (${d.username})?`)) return;
      state.dealers = state.dealers.filter(x => x.id !== dlId);
      logActivity("Dealer", `Deleted Dealer ${d.name} (${d.username})`);
      renderMain(); toast(`Dealer ${d.name} deleted`, "warning");
    },
    submitAddSubDealer(e) {
      e.preventDefault();
      const username = document.getElementById("sdUser").value.trim();
      const password = document.getElementById("sdPass") ? document.getElementById("sdPass").value : "Sub@1234";
      if ((state.subDealers || []).some(x => x.username.toLowerCase() === username.toLowerCase())) {
        toast("Sub-Dealer username already exists!", "error"); return;
      }
      const nextNum = Math.max(0, ...(state.subDealers || []).map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
      const name = document.getElementById("sdName").value.trim();
      const parentDealer = document.getElementById("sdParent") ? document.getElementById("sdParent").value : ((state.dealers && state.dealers[0] && state.dealers[0].name) || "AirNova Main Dealer");
      state.subDealers.push({
        id: "SD-" + nextNum,
        username,
        password,
        name,
        parentDealer,
        phone: document.getElementById("sdPhone") ? document.getElementById("sdPhone").value.trim() : "",
        area: document.getElementById("sdArea").value.trim(),
        balance: Number(document.getElementById("sdBal") ? document.getElementById("sdBal").value : 0),
        customers: 0,
        active: 0,
        marginPct: Number(document.getElementById("sdMargin") ? document.getElementById("sdMargin").value : 10),
        status: document.getElementById("sdStatus") ? document.getElementById("sdStatus").value : "Active"
      });
      logActivity("Sub-Dealer", `Created Sub-Dealer ${name} (${username}) under ${parentDealer}`);
      closeModal(); this.navigate("subdealers"); toast(`Sub-Dealer ${name} added`);
    },
    submitEditSubDealer(e, sdId) {
      e.preventDefault();
      const sd = (state.subDealers || []).find(x => x.id === sdId);
      if (!sd) return;
      const username = document.getElementById("editSdUser").value.trim();
      if ((state.subDealers || []).some(x => x.id !== sdId && x.username.toLowerCase() === username.toLowerCase())) {
        toast("Sub-Dealer username already exists!", "error"); return;
      }
      sd.username = username;
      sd.name = document.getElementById("editSdName").value.trim();
      sd.parentDealer = document.getElementById("editSdParent").value;
      sd.phone = document.getElementById("editSdPhone").value.trim();
      sd.area = document.getElementById("editSdArea").value.trim();
      sd.balance = Number(document.getElementById("editSdBal").value || 0);
      sd.marginPct = Number(document.getElementById("editSdMargin").value || 10);
      sd.status = document.getElementById("editSdStatus").value || "Active";
      logActivity("Sub-Dealer", `Updated Sub-Dealer ${sd.name} (${sd.username})`);
      closeModal(); renderMain(); toast(`Sub-Dealer ${sd.name} updated`);
    },
    submitChangeSubDealerPass(e, sdId) {
      e.preventDefault();
      const sd = (state.subDealers || []).find(x => x.id === sdId);
      if (!sd) return;
      const np = document.getElementById("sdNewPass").value;
      const cp = document.getElementById("sdConfPass").value;
      if (np !== cp) { toast("New password and confirm password do not match!", "error"); return; }
      sd.password = np;
      logActivity("Sub-Dealer", `Changed password for Sub-Dealer ${sd.username}`);
      closeModal(); renderMain(); toast(`Password updated for Sub-Dealer ${sd.username}`);
    },
    deleteSubDealer(sdId) {
      const sd = (state.subDealers || []).find(x => x.id === sdId);
      if (!sd) return;
      if (!confirm(`Delete Sub-Dealer "${sd.name}" (${sd.username})?`)) return;
      state.subDealers = state.subDealers.filter(x => x.id !== sdId);
      logActivity("Sub-Dealer", `Deleted Sub-Dealer ${sd.name} (${sd.username})`);
      renderMain(); toast(`Sub-Dealer ${sd.name} deleted`, "warning");
    },
    submitAddStaff(e) {
      e.preventDefault();
      state.staff.push({ id: "ST-" + (state.staff.length + 1), name: document.getElementById("stName").value, role: document.getElementById("stRole").value, phone: document.getElementById("stPhone").value, area: document.getElementById("stArea").value, collectionsToday: 0, status: "Active" });
      closeModal(); this.navigate("hrm"); toast("Staff added");
    },
    onNasBrandChange(prefix) {
      const brandEl = document.getElementById(prefix + "Brand");
      const modelEl = document.getElementById(prefix + "Model");
      const customWrap = document.getElementById(prefix + "CustomWrap");
      if (!brandEl || !modelEl) return;
      const catalog = (window.AIRNOVA_CONFIG && window.AIRNOVA_CONFIG.nasVendorModels) || {};
      const brand = brandEl.value;
      const models = catalog[brand] || [];
      modelEl.innerHTML = models.map(m => `<option value="${String(m).replace(/"/g, "&quot;")}">${m}</option>`).join("")
        + `<option value="__custom__" ${models.length === 0 ? "selected" : ""}>-- Custom Model --</option>`;
      if (customWrap) customWrap.style.display = (brand === "Other" || modelEl.value === "__custom__") ? "block" : "none";
    },
    onNasModelChange(prefix) {
      const modelEl = document.getElementById(prefix + "Model");
      const customWrap = document.getElementById(prefix + "CustomWrap");
      if (modelEl && customWrap) {
        customWrap.style.display = modelEl.value === "__custom__" ? "block" : "none";
      }
    },
    submitAddNas(e) {
      e.preventDefault();
      const nextNum = Math.max(0, ...state.nasList.map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
      const name = document.getElementById("nasName").value.trim();
      const ip = document.getElementById("nasIp").value.trim();
      const brand = document.getElementById("nasBrand").value;
      const modelVal = document.getElementById("nasModel").value;
      const customVal = (document.getElementById("nasCustomModel") ? document.getElementById("nasCustomModel").value.trim() : "");
      const vendor = (brand === "Other" || modelVal === "__custom__") ? (customVal || "Custom NAS Router") : modelVal;
      const coaPort = Number(document.getElementById("nasCoaPort").value) || 3799;
      const secret = document.getElementById("nasSecret").value.trim() || "123456";
      const apiEnabled = !!(document.getElementById("nasApiOn") && document.getElementById("nasApiOn").checked);
      const apiUser = (document.getElementById("nasApiUser") ? document.getElementById("nasApiUser").value.trim() : "");
      const apiPass = (document.getElementById("nasApiPass") ? document.getElementById("nasApiPass").value.trim() : "");
      const apiPort = Number(document.getElementById("nasApiPort") ? document.getElementById("nasApiPort").value : 8728) || 8728;
      const type = document.getElementById("nasType").value || "Radius PPPoE";
      const status = document.getElementById("nasStatus").value || "Online";
      state.nasList.push({ id: "NAS-" + nextNum, name, ip, brand, vendor, coaPort, secret, apiEnabled, apiUser, apiPass, apiPort, type, onlineSessions: 0, status });
      logActivity("NAS Routers", `Added NAS router ${name} (${vendor} — ${ip})`);
      saveState();
      if (window.AIRNOVA_PHP_SESSION) {
        fetch("api/nas_packages.php", {
          method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
          body: JSON.stringify({ entity: "nas", action: "create", nasname: ip, shortname: name, secret, ports: coaPort, type: "other", description: `${vendor} (API:${apiPort})` })
        }).catch(() => {});
      }
      closeModal(); renderMain(); toast(`NAS router ${name} (${vendor}) added`);
    },
    submitEditNas(e, nasId) {
      e.preventDefault();
      const n = state.nasList.find(x => x.id === nasId);
      if (!n) return;
      const brand = document.getElementById("editNasBrand").value;
      const modelVal = document.getElementById("editNasModel").value;
      const customVal = (document.getElementById("editNasCustomModel") ? document.getElementById("editNasCustomModel").value.trim() : "");
      n.name = document.getElementById("editNasName").value.trim();
      n.ip = document.getElementById("editNasIp").value.trim();
      n.brand = brand;
      n.vendor = (brand === "Other" || modelVal === "__custom__") ? (customVal || "Custom NAS Router") : modelVal;
      n.coaPort = Number(document.getElementById("editNasCoaPort").value) || 3799;
      n.secret = document.getElementById("editNasSecret").value.trim() || "123456";
      n.apiEnabled = !!(document.getElementById("editNasApiOn") && document.getElementById("editNasApiOn").checked);
      n.apiUser = (document.getElementById("editNasApiUser") ? document.getElementById("editNasApiUser").value.trim() : "");
      n.apiPass = (document.getElementById("editNasApiPass") ? document.getElementById("editNasApiPass").value.trim() : "");
      n.apiPort = Number(document.getElementById("editNasApiPort") ? document.getElementById("editNasApiPort").value : 8728) || 8728;
      n.type = document.getElementById("editNasType").value || "Radius PPPoE";
      n.status = document.getElementById("editNasStatus").value || "Online";
      logActivity("NAS Routers", `Updated NAS router ${n.name} (${n.vendor} — ${n.ip})`);
      saveState();
      if (window.AIRNOVA_PHP_SESSION) {
        fetch("api/nas_packages.php", {
          method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
          body: JSON.stringify({ entity: "nas", action: "create", nasname: n.ip, shortname: n.name, secret: n.secret, ports: n.coaPort, type: "other", description: `${n.vendor} (API:${n.apiPort})` })
        }).catch(() => {});
      }
      closeModal(); renderMain(); toast(`NAS router ${n.name} updated`);
    },
    deleteNas(nasId) {
      const n = state.nasList.find(x => x.id === nasId);
      if (!n) return;
      if (!confirm(`Delete NAS router "${n.name}" (${n.ip})?`)) return;
      state.nasList = state.nasList.filter(x => x.id !== nasId);
      logActivity("NAS Routers", `Deleted NAS router ${n.name} (${n.ip})`);
      saveState();
      renderMain(); toast(`NAS router ${n.name} deleted`, "warning");
    },
    submitAddPackage(e) {
      e.preventDefault();
      const gv = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
      const code = gv("pkCode");
      if (!code) return;
      if ((state.packages || []).some(x => x.code.toLowerCase() === code.toLowerCase())) {
        toast("Yeh package profile code pehle se maujood hai", "error"); return;
      }
      const down = Math.max(1, Number(gv("pkDown")) || 20);
      const up = Math.max(1, Number(gv("pkUp")) || Math.round(down / 2));
      const unlimited = !!(document.getElementById("pkUnlimited") && document.getElementById("pkUnlimited").checked);
      const volGb = unlimited ? 0 : (Number(gv("pkVolGb")) || 1250);
      const tv = gv("pkIptv");
      const tvScr = tv ? Math.max(1, Number(gv("pkIptvScreens")) || 1) : 0;
      state.packages.push({
        id: "PKG-" + Date.now(),
        code,
        name: gv("pkName") || `${down} Mbps Fiber`,
        downMbps: down,
        upMbps: up,
        validityDays: Math.max(1, Number(gv("pkDays")) || 30),
        volumeGb: volGb,
        unlimited,
        fupSpeed: gv("pkFup") || "",
        staticIp: gv("pkStaticIp") === "1",
        ipPool: gv("pkPool") || "pppoe_pool_default",
        expiredPool: gv("pkExpiredPool") || "expired_walled_garden",
        dealerRate: Number(gv("pkDR")) || 0,
        subDealerRate: Number(gv("pkSR")) || Math.round((Number(gv("pkDR")) || 0) * 1.05),
        customerRate: Number(gv("pkCR")) || 0,
        iptvPlan: tv || "None",
        iptvScreens: tvScr,
        iptvBundled: !!tv
      });
      logActivity("Packages", `Created package ${code} (${down}M/${up}M)`);
      closeModal(); renderMain(); toast(`Package ${code} create ho gaya`);
    },
    submitEditPackage(e, oldCode) {
      e.preventDefault();
      const p = (state.packages || []).find(x => x.code === oldCode);
      if (!p) return;
      const gv = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
      const code = gv("pkCode") || oldCode;
      if (code.toLowerCase() !== oldCode.toLowerCase() && (state.packages || []).some(x => x.code.toLowerCase() === code.toLowerCase())) {
        toast("Yeh package profile code pehle se maujood hai", "error"); return;
      }
      const down = Math.max(1, Number(gv("pkDown")) || 20);
      const up = Math.max(1, Number(gv("pkUp")) || Math.round(down / 2));
      const unlimited = !!(document.getElementById("pkUnlimited") && document.getElementById("pkUnlimited").checked);
      const tv = gv("pkIptv");
      p.code = code;
      p.name = gv("pkName") || `${down} Mbps Fiber`;
      p.downMbps = down;
      p.upMbps = up;
      p.validityDays = Math.max(1, Number(gv("pkDays")) || 30);
      p.unlimited = unlimited;
      p.volumeGb = unlimited ? 0 : (Number(gv("pkVolGb")) || 1250);
      p.fupSpeed = gv("pkFup") || "";
      p.staticIp = gv("pkStaticIp") === "1";
      p.ipPool = gv("pkPool") || "pppoe_pool_default";
      p.expiredPool = gv("pkExpiredPool") || "expired_walled_garden";
      p.dealerRate = Number(gv("pkDR")) || 0;
      p.subDealerRate = Number(gv("pkSR")) || Math.round(p.dealerRate * 1.05);
      p.customerRate = Number(gv("pkCR")) || 0;
      p.iptvPlan = tv || "None";
      p.iptvScreens = tv ? Math.max(1, Number(gv("pkIptvScreens")) || 1) : 0;
      p.iptvBundled = !!tv;
      logActivity("Packages", `Updated package ${p.code}`);
      closeModal(); renderMain(); toast(`Package ${p.code} update ho gaya`);
    },
    deletePackage(code) {
      const p = (state.packages || []).find(x => x.code === code);
      if (!p) return;
      if (!confirm(`Kya aap package "${p.code}" (${p.name}) ko delete karna chahte hain?`)) return;
      state.packages = state.packages.filter(x => x.code !== code);
      logActivity("Packages", `Deleted package ${code}`);
      renderMain(); toast(`Package ${code} delete ho gaya`, "warning");
    },
    // ------------------ Network -> Panel (Pakistan ISP Plugins) & Header Nav ------------------
    toggleHeaderPanels(evOrForce) {
      if (evOrForce && evOrForce.stopPropagation) evOrForce.stopPropagation();
      const menu = document.getElementById("headerPanelMenu");
      if (!menu) return;
      if (typeof evOrForce === "boolean") menu.classList.toggle("open", evOrForce);
      else menu.classList.toggle("open");
    },
    onIspPluginPresetChange(sel) {
      const opt = sel && sel.options[sel.selectedIndex];
      if (!opt) return;
      const url = opt.getAttribute("data-url") || "";
      const lbl = opt.getAttribute("data-label") || "";
      const urlInp = document.getElementById("ispPanelUrl");
      const nameInp = document.getElementById("ispPanelName");
      if (urlInp && url) urlInp.value = url;
      if (nameInp && lbl && !nameInp.value.trim()) nameInp.value = lbl.split("(")[0].trim();
    },
    submitAddIspPanel(e) {
      e.preventDefault();
      const AP = window.AIRNOVA_AREA_PERMS;
      if (AP) AP.ensureData(state);
      const gv = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
      const id = Math.max(0, ...(state.ispPanels || []).map(x => x.id)) + 1;
      state.ispPanels.push({
        id,
        name: gv("ispPanelName"),
        plugin: gv("ispPluginPreset") || "custom_isp",
        url: gv("ispPanelUrl"),
        username: gv("ispPanelUser"),
        status: gv("ispPanelStatus") || "Active",
        pinnedHeader: !!(document.getElementById("ispPanelPin") && document.getElementById("ispPanelPin").checked),
        notes: gv("ispPanelNotes")
      });
      logActivity("Network Panel", `Added ISP Provider Panel ${gv("ispPanelName")}`);
      closeModal(); renderHeader(); renderMain(); toast(`Panel "${gv("ispPanelName")}" add ho gaya`);
    },
    submitEditIspPanel(e, id) {
      e.preventDefault();
      const p = (state.ispPanels || []).find(x => x.id === Number(id));
      if (!p) return;
      const gv = (elId) => { const el = document.getElementById(elId); return el ? el.value.trim() : ""; };
      p.name = gv("ispPanelName");
      p.plugin = gv("ispPluginPreset") || p.plugin;
      p.url = gv("ispPanelUrl");
      p.username = gv("ispPanelUser");
      p.status = gv("ispPanelStatus") || "Active";
      p.pinnedHeader = !!(document.getElementById("ispPanelPin") && document.getElementById("ispPanelPin").checked);
      p.notes = gv("ispPanelNotes");
      logActivity("Network Panel", `Updated ISP Provider Panel ${p.name}`);
      closeModal(); renderHeader(); renderMain(); toast(`Panel "${p.name}" update ho gaya`);
    },
    deleteIspPanel(id) {
      const p = (state.ispPanels || []).find(x => x.id === Number(id));
      if (!p) return;
      if (!confirm(`Kya aap panel "${p.name}" ko delete karna chahte hain?`)) return;
      state.ispPanels = state.ispPanels.filter(x => x.id !== Number(id));
      logActivity("Network Panel", `Deleted ISP Provider Panel ${p.name}`);
      renderHeader(); renderMain(); toast(`Panel "${p.name}" delete ho gaya`);
    },
    togglePinIspPanel(id) {
      const p = (state.ispPanels || []).find(x => x.id === Number(id));
      if (!p) return;
      p.pinnedHeader = !p.pinnedHeader;
      renderHeader(); renderMain();
      toast(p.pinnedHeader ? `"${p.name}" header menu mai pin ho gaya` : `"${p.name}" header menu se unpin ho gaya`);
    },
    copyPanelWebhook() {
      const el = document.getElementById("panelWebhookUrl");
      if (!el) return;
      if (navigator.clipboard) navigator.clipboard.writeText(el.value).catch(() => {});
      else { el.select(); document.execCommand("copy"); }
      toast("Webhook URL copy ho gaya");
    },
    updatePanelSyncRule(key, val) {
      if (!state.panelSyncConfig) {
        state.panelSyncConfig = { autoCreate: true, autoActivate: true, autoExpire: true, autoPassSync: true, secret: "airnova-panel-sync-2026" };
      }
      state.panelSyncConfig[key] = !!val;
      saveState();
      toast("Panel RADIUS sync rule updated");
    },
    async refreshChromePanelStatus(silent) {
      if (!window.AIRNOVA_PHP_SESSION) {
        if (!silent) toast("Chrome status check karne ke liye PHP server (http://127.0.0.1:8080/index.php) par kholein", "warning");
        return;
      }
      try {
        const res = await fetch("api/panel_sync.php?mode=status", { credentials: "same-origin" });
        if (!res.ok) return;
        const d = await res.json();
        if (d && d.ok) {
          let changed = false;
          const sigOf = (arr) => JSON.stringify((arr || []).map(x => ({ p: x.provider, l: !!x.logged_in, u: x.tab_url || "" })));
          const prevExtSig = sigOf(state.chromePanelStatus);
          state.chromePanelStatus = d.extension_status || [];
          if (sigOf(state.chromePanelStatus) !== prevExtSig) changed = true;

          if (Array.isArray(d.logs) && d.logs.length) {
            const mappedLogs = d.logs.map(l => ({
              time: l.created_at,
              provider: l.provider,
              event: l.event_type,
              username: l.username,
              radiusAction: l.radius_action || l.detail,
              status: l.status || "SYNCED"
            }));
            if (mappedLogs.length !== (state.panelSyncLogs || []).length || (mappedLogs[0] && state.panelSyncLogs[0] && mappedLogs[0].time !== state.panelSyncLogs[0].time)) {
              state.panelSyncLogs = mappedLogs;
              changed = true;
            }
          }

          if (Array.isArray(d.synced_users) && d.synced_users.length) {
            d.synced_users.forEach(su => {
              const u = String(su.username || "").trim();
              if (!u) return;
              const pName = su.provider || "Transworld Home (TES)";
              let c = (state.customers || []).find(x => x.username.toLowerCase() === u.toLowerCase() && String(x.panelName || "Local RADIUS").toLowerCase() === pName.toLowerCase());
              const st = su.profile_status || "ACTIVE";
              if (!c) {
                const newId = Math.max(0, ...(state.customers || []).map(x => x.id)) + 1;
                state.customers.unshift({
                  id: newId, username: u, name: su.full_name || u, balance: 0,
                  panelName: pName,
                  networkStatus: "Offline",
                  profileStatus: st, pkg: su.package_code || "", expiry: su.expires_at || "",
                  expirySoon: false, address: pName, city: "Rawalpindi",
                  mobile: su.mobile || "0300-0000000", cnic: "37405-0000000-0",
                  email: `${u}@airnova.pk`, createdAt: su.updated_at || nowStr(), password: su.password || "user1234",
                  nas: state.nasList[0] ? `${state.nasList[0].ip} (${state.nasList[0].name})` : "Unassigned",
                  connType: "Radius PPPoE", subDealer: pName,
                  lastRenewed: su.updated_at || nowStr(), lastRenewedBy: pName,
                  mac: "Not Bound", framedIp: "-", cnicVerified: false, docs: [],
                  iptv: { enabled: false, username: u, password: su.password || "user1234", plan: "None", status: "PENDING", screens: 0, activeStreams: 0, syncedAt: "-", expiry: "-" },
                  ledger: [], sessions: [],
                  activity: [{ date: su.updated_at || nowStr(), by: pName, action: `Auto-synced from Chrome (${st})` }]
                });
                changed = true;
              } else {
                if (c.profileStatus !== st || (su.package_code && c.pkg !== su.package_code) || (su.expires_at && c.expiry !== su.expires_at)) {
                  c.profileStatus = st;
                  if (st === "EXPIRED" || st === "DISABLED") c.networkStatus = "Offline";
                  if (su.package_code) c.pkg = su.package_code;
                  if (su.expires_at) c.expiry = su.expires_at;
                  if (su.password) c.password = su.password;
                  if (su.full_name) c.name = su.full_name;
                  if (su.mobile) c.mobile = su.mobile;
                  changed = true;
                }
              }
            });
          }

          if (changed || !silent) {
            saveState();
            const safeSilentViews = ["dashboard", "customers", "netPanels"];
            const modalOpen = !!(document.getElementById("modalOverlay") && document.getElementById("modalOverlay").classList.contains("open"));
            const activeTag = document.activeElement ? document.activeElement.tagName : "";
            const userTyping = activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT";
            if (!silent || (!modalOpen && !userTyping && safeSilentViews.includes(state.view))) {
              renderHeader();
              renderMain();
            }
          }
          if (!silent) {
            const loggedCnt = state.chromePanelStatus.filter(x => x.logged_in).length;
            const syncedCnt = (d.synced_users || []).length;
            toast(loggedCnt > 0 ? `Chrome Connected (${loggedCnt} panel) • ${syncedCnt} users synced` : `Chrome mai koi panel login nahi mila (${syncedCnt} synced users in DB)`, loggedCnt > 0 ? "" : "warning");
          }
        }
      } catch (err) {
        if (!silent) toast("Status check failed: " + err.message, "error");
      }
    },
    async queuePanelOutbound(provider, event, cust) {
      if (!window.AIRNOVA_PHP_SESSION || !cust) return;
      try {
        await fetch("api/panel_sync.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            action: "queue_outbound",
            provider: provider || "Transworld Home (TES)",
            event: event || "ACTIVATE",
            username: cust.username,
            password: cust.password || "",
            package_code: cust.pkg || "",
            expires_at: cust.expiry || ""
          })
        });
      } catch (_) {}
    },
    selectActivePanel(panelName, goHome) {
      state.activePanel = panelName || "ALL";
      state.selectedIds = [];
      state.expandedRows = {};
      if (goHome) state.view = "dashboard";
      renderHeader();
      renderSidebar();
      renderMain();
      toast(state.activePanel === "ALL" ? "All Panels view active" : `Switched Panel to: ${state.activePanel}`);
    },
    _applyPanelSyncLocal(providerName, item) {
      const u = String(item.username || "").trim();
      if (!u) return;
      const ev = String(item.event || "ACTIVATE").toUpperCase();
      const nextStatus = ev === "EXPIRE" ? "EXPIRED" : ev === "DISABLE" ? "DISABLED" : (ev === "CREATE" && !item.package_code ? "REGISTERED" : "ACTIVE");
      let c = (state.customers || []).find(x => x.username.toLowerCase() === u.toLowerCase() && String(x.panelName || "Local RADIUS").toLowerCase() === String(providerName || "Local RADIUS").toLowerCase());
      if (!c) {
        const newId = Math.max(0, ...(state.customers || []).map(x => x.id)) + 1;
        c = {
          id: newId, username: u, name: item.full_name || u, balance: 0,
          panelName: providerName,
          networkStatus: "Offline",
          profileStatus: nextStatus, pkg: item.package_code || "", expiry: item.expires_at || futureExpiry30(),
          expirySoon: false, address: providerName, city: "Rawalpindi",
          mobile: item.mobile || "0300-0000000", cnic: "37405-0000000-0",
          email: `${u}@airnova.pk`, createdAt: nowStr(), password: item.password || "user1234",
          nas: state.nasList[0] ? `${state.nasList[0].ip} (${state.nasList[0].name})` : "Unassigned",
          connType: "Radius PPPoE", subDealer: providerName,
          lastRenewed: nowStr(), lastRenewedBy: providerName, mac: "Not Bound", framedIp: item.framed_ip || "-",
          cnicVerified: false, docs: [],
          iptv: { enabled: false, username: u, password: item.password || "user1234", plan: "None", status: "PENDING", screens: 0, activeStreams: 0, syncedAt: "-", expiry: "-" },
          ledger: [], sessions: [],
          activity: [{ date: nowStr(), by: providerName, action: `Panel Sync (${ev}) -> Local RADIUS` }]
        };
        state.customers.unshift(c);
      } else {
        c.panelName = providerName;
        c.profileStatus = nextStatus;
        if (nextStatus === "EXPIRED" || nextStatus === "DISABLED") c.networkStatus = "Offline";
        if (item.password) c.password = item.password;
        if (item.package_code) c.pkg = item.package_code;
        if (item.expires_at) c.expiry = item.expires_at;
        if (item.full_name) c.name = item.full_name;
        c.lastRenewed = nowStr();
        c.lastRenewedBy = providerName;
        c.activity = c.activity || [];
        c.activity.unshift({ date: nowStr(), by: providerName, action: `Panel Sync (${ev}) -> Local RADIUS (${nextStatus})` });
      }
      state.panelSyncLogs = state.panelSyncLogs || [];
      const radAct = nextStatus === "EXPIRED" || nextStatus === "DISABLED"
        ? "radcheck:Auth-Type:=Reject"
        : `radcheck:Allow | radusergroup:${c.pkg || "default"}`;
      state.panelSyncLogs.unshift({
        time: nowStr(), provider: providerName, event: ev, username: u,
        radiusAction: item.radius_action || radAct, status: "SYNCED"
      });
    },
    async submitPanelSyncEvent(e, panelId) {
      e.preventDefault();
      const p = (state.ispPanels || []).find(x => x.id === Number(panelId));
      const providerName = p ? p.name : "ISP Panel";
      const gv = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
      const payload = {
        action: "sync_event",
        provider: providerName,
        event: gv("psEvent") || "ACTIVATE",
        username: gv("psUser"),
        password: gv("psPass"),
        full_name: gv("psName") || gv("psUser"),
        package_code: gv("psPkg"),
        expires_at: gv("psExpiry")
      };
      if (!payload.username) return;
      if (window.AIRNOVA_PHP_SESSION) {
        try {
          const res = await fetch("api/panel_sync.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify(payload)
          });
          const d = await res.json();
          if (d && d.radius_action) payload.radius_action = d.radius_action;
        } catch (_) { /* continue local sync */ }
      }
      this._applyPanelSyncLocal(providerName, payload);
      logActivity("Panel Sync", `${providerName}: ${payload.event} ${payload.username} synced to Local RADIUS`);
      closeModal(); renderMain();
      toast(`${payload.username} (${payload.event}) Local RADIUS ke sath sync ho gaya!`);
    },
    exportPanelSyncSample() {
      const AP = window.AIRNOVA_AREA_PERMS;
      if (!AP) return;
      const rows = [
        ["username", "full_name", "mobile", "password", "package", "status", "expiry"],
        ["ahmadali36302", "Ahmad Ali", "0308-6643088", "1234", "DIS-12Mb-True", "ACTIVE", "2027-02-01 12:00:00"],
        ["zain_8821", "Zain Abbas", "0312-9988776", "Pass@99", "DIS-20Mb-True", "EXPIRED", "2026-12-25 12:00:00"],
        ["usman_new01", "Usman Tariq", "0301-5544332", "Pass@123", "DIS-50Mb-True", "CREATE", "2027-02-01 12:00:00"]
      ];
      AP.downloadCsvFile("airnova_panel_radius_sync_sample.csv", rows);
      toast("Panel Sync Sample Excel/CSV download ho gaya");
    },
    handlePanelSyncFile(inputEl, panelId) {
      const AP = window.AIRNOVA_AREA_PERMS;
      const file = inputEl && inputEl.files && inputEl.files[0];
      const statusEl = document.getElementById("psBatchStatus");
      if (!AP || !file) return;
      const p = (state.ispPanels || []).find(x => x.id === Number(panelId));
      const providerName = p ? p.name : "ISP Panel";
      AP.parseExcelOrCsvFile(file, async (rows) => {
        if (!rows.length) return;
        const first = String(rows[0][0] || "").toLowerCase();
        const dataRows = (first === "username" || first === "user") ? rows.slice(1) : rows;
        const items = dataRows.map(r => {
          const st = String(r[5] || "ACTIVE").toUpperCase();
          const ev = st.includes("EXP") ? "EXPIRE" : st.includes("DIS") ? "DISABLE" : st.includes("CREA") ? "CREATE" : "ACTIVATE";
          return {
            provider: providerName,
            username: String(r[0] || "").trim(),
            full_name: String(r[1] || r[0] || "").trim(),
            mobile: String(r[2] || "").trim(),
            password: String(r[3] || "").trim(),
            package_code: String(r[4] || "").trim(),
            event: ev,
            expires_at: String(r[6] || "").trim()
          };
        }).filter(x => x.username);

        if (!items.length) {
          if (statusEl) statusEl.innerHTML = `<strong style="color:#dc2645;">Koi valid user row nahi mili.</strong>`;
          return;
        }
        if (window.AIRNOVA_PHP_SESSION) {
          try {
            await fetch("api/panel_sync.php", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ action: "sync_batch", provider: providerName, rows: items })
            });
          } catch (_) {}
        }
        items.forEach(it => this._applyPanelSyncLocal(providerName, it));
        logActivity("Panel Sync", `Batch synced ${items.length} users from ${providerName} to Local RADIUS`);
        if (statusEl) statusEl.innerHTML = `<strong style="color:#16a34a;">✓ Synced ${items.length} users from "${file.name}" into Local RADIUS!</strong>`;
        renderMain();
        toast(`${items.length} users ${providerName} se Local RADIUS mai sync ho gaye!`);
      }, (err) => {
        if (statusEl) statusEl.innerHTML = `<strong style="color:#dc2645;">${err}</strong>`;
        toast(err, "error");
      });
    },
    onChangePkgSelect() {
      const code = document.getElementById("chgPkgCode").value;
      const p = state.packages.find(x => x.code === code);
      const info = document.getElementById("chgIptvInfo");
      if (p && info) {
        info.innerHTML = `
          <div><strong>Rate:</strong> Dealer ${cur(p.dealerRate)} | Customer ${cur(p.customerRate)}</div>
          <div style="margin-top:3px;"><strong>Linked IPTV:</strong> ${p.iptvBundled ? `${p.iptvPlan} (${p.iptvScreens} Screens — Auto-Sync)` : "Internet Only (No IPTV Bundle)"}</div>
        `;
      }
    },
    onChangePkgAction() {
      const act = document.getElementById("chgAction").value;
      const expSel = document.getElementById("chgExpiryTime");
      const customWrap = document.getElementById("chgCustomDateWrap");
      if (act === "Custom Date") {
        customWrap.style.display = "block";
        expSel.disabled = false;
        expSel.style.background = "#ffffff";
      } else if (act === "Immediate Change") {
        customWrap.style.display = "none";
        expSel.disabled = false;
        expSel.style.background = "#ffffff";
      } else {
        customWrap.style.display = "none";
        expSel.disabled = true;
        expSel.style.background = "#f1f5f9";
      }
    },
    submitChangePackage(e, id) {
      e.preventDefault();
      const c = state.customers.find(x => x.id === id);
      const newPkgCode = document.getElementById("chgPkgCode").value;
      const action = document.getElementById("chgAction").value;
      const expTimeSlot = document.getElementById("chgExpiryTime").value || "Afternoon";
      const p = state.packages.find(x => x.code === newPkgCode);
      if (!c || !p) return;
      if (!action) { toast("Please select an Action", "warning"); return; }

      const timeMap = { Morning: "09:00", Afternoon: "12:00", Evening: "18:00", Midnight: "00:00" };
      const hhmm = timeMap[expTimeSlot] || "12:00";
      const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];

      if (action === "Next Billing Date") {
        c.scheduledPkg = p.code;
        c.activity.unshift({ date: nowStr(), by: actorName(), action: `Scheduled package change to ${p.code} on Next Billing Date (${c.expiry || "next cycle"})` });
        logActivity("Change Package", `Scheduled ${c.username} -> ${p.code} on Next Billing Date`);
        closeModal(); renderMain();
        toast(`Scheduled ${c.username} to switch to ${p.code} on next billing date`);
        return;
      }

      // Immediate Change or Custom Date
      let targetDate = new Date();
      if (action === "Custom Date") {
        const raw = document.getElementById("chgCustomDate").value;
        if (!raw) { toast("Please choose a Custom Expiry Date", "warning"); return; }
        const parts = raw.split("-").map(Number);
        targetDate = new Date(parts[0], parts[1] - 1, parts[2]);
      } else {
        targetDate.setDate(targetDate.getDate() + (p.validityDays || 30));
      }

      const formattedExp = `${String(targetDate.getDate()).padStart(2,"0")} ${months[targetDate.getMonth()]} ${targetDate.getFullYear()} ${hhmm}`;

      if (state.dealerBalance < p.dealerRate) {
        toast(`Insufficient dealer balance (need ${cur(p.dealerRate)})`, "error");
        return;
      }

      const oldPkg = c.pkg || "None";
      state.dealerBalance -= p.dealerRate;
      c.pkg = p.code;
      c.scheduledPkg = "";
      c.profileStatus = "ACTIVE";
      c.expiry = formattedExp;
      c.expirySoon = false;
      c.lastRenewed = nowStr();
      c.lastRenewedBy = actorName();
      c.balance -= p.customerRate;

      c.ledger.unshift({ date: nowStr(), desc: `Package Changed: ${oldPkg} -> ${p.code} (${action})`, debit: p.customerRate, credit: 0, bal: c.balance });
      c.activity.unshift({ date: nowStr(), by: actorName(), action: `Changed package ${oldPkg} -> ${p.code} (${action}, Expiry: ${formattedExp} ${expTimeSlot})` });

      if (p.iptvBundled && state.iptvConfig.autoCreateOnRecharge) {
        c.iptv = {
          enabled: true,
          username: c.iptv.username && c.iptv.username !== "Not Provisioned" ? c.iptv.username : "tv_" + c.username,
          plan: p.iptvPlan,
          status: "ACTIVE",
          screens: p.iptvScreens,
          activeStreams: c.iptv.activeStreams || 0,
          syncedAt: nowStr(),
          expiry: formattedExp
        };
        logIptvSync("PKG_CHANGE", c.username, `Updated IPTV to ${p.iptvPlan} (${p.iptvScreens}S) till ${formattedExp}`);
      } else if (!p.iptvBundled && c.iptv.enabled) {
        c.iptv.status = "UNLINKED";
        c.iptv.enabled = false;
        c.iptv.plan = "None";
        c.iptv.screens = 0;
        c.iptv.activeStreams = 0;
        c.iptv.syncedAt = nowStr();
        logIptvSync("PKG_UNLINK_IPTV", c.username, `Switched to Internet-only (${p.code}) -> IPTV unlinked`);
      }

      state.accountingLedger.unshift({
        date: nowStr(), type: "Debit", category: "Change Package",
        ref: "PKG-" + Math.floor(1000 + Math.random() * 9000),
        desc: `${c.username}: ${oldPkg} -> ${p.code} (${action})`,
        amount: p.dealerRate, balanceAfter: state.dealerBalance
      });
      logActivity("Change Package", `Changed ${c.username} to ${p.code} (${action}) + RADIUS CoA + IPTV Sync`);

      closeModal(); renderHeader(); renderMain();
      toast(`Package changed to ${p.code} (${action}) — Expiry: ${formattedExp}`);
    },
    refreshInvalidLogins() {
      logActivity("RADIUS", "Refreshed Invalid Logins (radpostauth)");
      renderMain();
      toast("RADIUS Invalid Logins refreshed");
    },
    setSettingsTab(tier, tabId) {
      if (!state.settingsTab) state.settingsTab = { superadmin: "general", dealer: "profile", subdealer: "profile" };
      state.settingsTab[tier] = tabId;
      renderMain();
    },
    saveSuperAdminSettings(e, tab) {
      e.preventDefault();
      const s = state.superAdminSettings;
      if (tab === "general") {
        state.brand.name = document.getElementById("sa_brandName").value.trim() || "AirNova ISP";
        state.brand.tagline = document.getElementById("sa_tagline").value.trim();
        state.brand.currency = document.getElementById("sa_currency").value.trim() || "Rs.";
        state.brand.primaryColor = document.getElementById("sa_color").value;
        state.brand.footerText = document.getElementById("sa_footer").value.trim();
        s.portalDomain = document.getElementById("sa_domain").value.trim();
        s.timezone = document.getElementById("sa_tz").value.trim();
        s.supportHelpline = document.getElementById("sa_helpline").value.trim();
        s.supportEmail = document.getElementById("sa_email").value.trim();
        s.allowDealerWhiteLabel = document.getElementById("sa_allowWL").checked;
        s.maintenanceMode = document.getElementById("sa_maint").checked;
      } else if (tab === "radius") {
        s.radiusServerIp = document.getElementById("sa_radIp").value.trim();
        s.radiusAuthPort = Number(document.getElementById("sa_authPort").value);
        s.radiusAcctPort = Number(document.getElementById("sa_acctPort").value);
        s.radiusCoaPort = Number(document.getElementById("sa_coaPort").value);
        s.interimUpdateSec = Number(document.getElementById("sa_interim").value);
        s.defaultSimultaneousUse = Number(document.getElementById("sa_simUse").value);
        s.defaultConnectionType = document.getElementById("sa_connType").value;
        s.expiredRedirectPool = document.getElementById("sa_expPool").value.trim();
        s.autoBindMacOnFirstLogin = document.getElementById("sa_autoMac").checked;
        s.rejectOnMacMismatch = document.getElementById("sa_rejMac").checked;
      } else if (tab === "billing") {
        s.defaultExpirySlot = document.getElementById("sa_expSlot").value;
        s.gracePeriodDays = Number(document.getElementById("sa_grace").value);
        s.invoicePrefix = document.getElementById("sa_invPref").value.trim();
        s.taxLabel = document.getElementById("sa_taxLbl").value.trim();
        s.taxPercent = Number(document.getElementById("sa_taxPct").value);
        s.minDealerDeposit = Number(document.getElementById("sa_minDep").value);
        s.autoDisconnectOnExpiry = document.getElementById("sa_autoDisc").checked;
        s.taxEnabled = document.getElementById("sa_taxEn").checked;
        s.allowNegativeCustomerBalance = document.getElementById("sa_negBal").checked;
      } else if (tab === "iptv") {
        state.iptvConfig.serverUrl = document.getElementById("sa_iptvUrl").value.trim();
        s.iptvSyncMode = document.getElementById("sa_iptvMode").value;
        s.iptvApiSecret = document.getElementById("sa_iptvSec").value;
        s.iptvWebhookRetryCount = Number(document.getElementById("sa_iptvRetry").value);
        state.iptvConfig.defaultMaxScreens = Number(document.getElementById("sa_iptvScr").value);
        state.iptvConfig.autoCreateOnRecharge = document.getElementById("sa_iptvCreate").checked;
        state.iptvConfig.autoSuspendOnExpiry = document.getElementById("sa_iptvSusp").checked;
        state.iptvConfig.syncPasswordWithRadius = document.getElementById("sa_iptvPass").checked;
      } else if (tab === "notify") {
        s.whatsappGatewayUrl = document.getElementById("sa_waUrl").value.trim();
        s.whatsappSender = document.getElementById("sa_waNum").value.trim();
        s.smsProvider = document.getElementById("sa_smsProv").value.trim();
        s.smsSenderId = document.getElementById("sa_smsId").value.trim();
        s.whatsappEnabled = document.getElementById("sa_waEn").checked;
        s.smsEnabled = document.getElementById("sa_smsEn").checked;
        s.remindBefore3Days = document.getElementById("sa_rem3").checked;
        s.remindBefore1Day = document.getElementById("sa_rem1").checked;
        s.remindOnExpiry = document.getElementById("sa_rem0").checked;
        s.sendWhatsappReceipt = document.getElementById("sa_waRec").checked;
      } else if (tab === "policy") {
        s.maxSubDealersPerDealer = Number(document.getElementById("sa_maxSd").value);
        s.ubuntuBackupSchedule = document.getElementById("sa_bkp").value.trim();
        s.backupRetentionDays = Number(document.getElementById("sa_bkpDays").value);
        s.allowDealersCreateSubDealers = document.getElementById("sa_dSub").checked;
        s.dealerAllowImmediatePkgChange = document.getElementById("sa_dImm").checked;
        s.dealerAllowNextBillingPkgChange = document.getElementById("sa_dNext").checked;
        s.dealerAllowCustomDatePkgChange = document.getElementById("sa_dCust").checked;
        s.requireCnicKycBeforeActivate = document.getElementById("sa_kyc").checked;
      }
      logActivity("Super Admin Settings", `Saved Super Admin settings (${tab})`);
      renderHeader(); renderSidebar(); renderMain();
      toast(`Super Admin (${tab}) settings saved!`);
    },
    saveDealerSettings(e, tab) {
      e.preventDefault();
      const d = state.dealerSettings;
      if (tab === "profile") {
        d.businessName = document.getElementById("dl_biz").value.trim();
        d.ownerName = document.getElementById("dl_owner").value.trim();
        state.brand.dealerName = d.ownerName;
        d.helpline = document.getElementById("dl_phone").value.trim();
        d.city = document.getElementById("dl_city").value.trim();
        d.officeAddress = document.getElementById("dl_addr").value.trim();
        d.receiptHeader = document.getElementById("dl_rHdr").value.trim();
        d.receiptFooter = document.getElementById("dl_rFtr").value.trim();
      } else if (tab === "subdealers") {
        d.defaultSubDealerMarginPct = Number(document.getElementById("dl_margin").value);
        d.subDealerLowBalanceAlert = Number(document.getElementById("dl_sdLow").value);
        d.subDealerMaxCreditLimit = Number(document.getElementById("dl_sdCred").value);
        d.subCanCreateCustomers = document.getElementById("dl_pCreate").checked;
        d.subCanRecharge = document.getElementById("dl_pRech").checked;
        d.subCanImmediatePkgChange = document.getElementById("dl_pImm").checked;
        d.subCanNextBillingPkgChange = document.getElementById("dl_pNext").checked;
        d.subCanCustomDatePkgChange = document.getElementById("dl_pCust").checked;
        d.subCanClearMac = document.getElementById("dl_pMac").checked;
        d.subCanDisconnectCoa = document.getElementById("dl_pDisc").checked;
        d.subCanSyncIptv = document.getElementById("dl_pIptv").checked;
        d.subCanBulkOperations = document.getElementById("dl_pBulk").checked;
      } else if (tab === "billing") {
        d.defaultNewCustomerPkg = document.getElementById("dl_defPkg").value;
        d.defaultExpirySlot = document.getElementById("dl_expSlot").value;
        d.recoveryDailyCashLimit = Number(document.getElementById("dl_recLim").value);
        d.allowPartialCashPayment = document.getElementById("dl_partial").checked;
        d.autoSendWhatsappReceipt = document.getElementById("dl_waRec").checked;
        d.requireCnicOnRegister = document.getElementById("dl_cnicReq").checked;
      } else if (tab === "security") {
        const np = document.getElementById("dl_newPass").value;
        const cp = document.getElementById("dl_confPass").value;
        if (np && np !== cp) { toast("Passwords do not match", "error"); return; }
        d.iptvSupportWhatsapp = document.getElementById("dl_tvWa").value.trim();
        d.lowWalletAlertThreshold = Number(document.getElementById("dl_lowBal").value);
        d.autoEnableIptvOnBundles = document.getElementById("dl_autoTv").checked;
        d.twoFactorOtpEnabled = document.getElementById("dl_2fa").checked;
      }
      logActivity("Dealer Settings", `Saved Dealer settings (${tab})`);
      renderHeader(); renderSidebar(); renderMain();
      toast(`Dealer (${tab}) settings saved!`);
    },
    switchActiveSubDealer(sdId) {
      state.subDealerSettings.activeSubDealerId = sdId;
      const sd = state.subDealers.find(x => x.id === sdId);
      if (sd) {
        state.subDealerSettings.shopName = sd.name;
        state.subDealerSettings.area = sd.area;
      }
      renderHeader(); renderSidebar(); renderMain();
      toast(`Active Sub-Dealer switched to ${sd ? sd.name : sdId}`);
    },
    saveSubDealerSettings(e, tab) {
      e.preventDefault();
      const s = state.subDealerSettings;
      if (tab === "profile") {
        s.activeSubDealerId = document.getElementById("sd_activeId").value;
        s.shopName = document.getElementById("sd_shop").value.trim();
        s.contactPerson = document.getElementById("sd_contact").value.trim();
        s.helpline = document.getElementById("sd_phone").value.trim();
        s.area = document.getElementById("sd_area").value.trim();
        s.city = document.getElementById("sd_city").value.trim();
        s.receiptFooter = document.getElementById("sd_rFtr").value.trim();
        s.showParentBrandOnReceipt = document.getElementById("sd_pBrand").checked;
        const sdObj = state.subDealers.find(x => x.id === s.activeSubDealerId);
        if (sdObj) { sdObj.name = s.shopName; sdObj.area = s.area; }
      } else if (tab === "defaults") {
        s.defaultStarterPkg = document.getElementById("sd_defPkg").value;
        s.defaultPaymentMethod = document.getElementById("sd_payMeth").value;
        s.showUdhaarOnReceipt = document.getElementById("sd_udhaar").checked;
        s.autoPrintThermalReceipt = document.getElementById("sd_print").checked;
      } else if (tab === "security") {
        const np = document.getElementById("sd_newPass").value;
        const cp = document.getElementById("sd_confPass").value;
        if (np && np !== cp) { toast("Passwords do not match", "error"); return; }
        s.whatsappExpiryReminder = document.getElementById("sd_waRem").checked;
        s.lowBalanceSmsAlert = document.getElementById("sd_lowSms").checked;
        s.twoFactorOtpEnabled = document.getElementById("sd_2fa").checked;
      }
      logActivity("Sub-Dealer Settings", `Saved Sub-Dealer settings (${tab})`);
      renderHeader(); renderSidebar(); renderMain();
      toast(`Sub-Dealer (${tab}) settings saved!`);
    },
    exportSettingsJson() {
      const payload = {
        brand: state.brand,
        iptvConfig: state.iptvConfig,
        superAdminSettings: state.superAdminSettings,
        dealerSettings: state.dealerSettings,
        subDealerSettings: state.subDealerSettings,
        packages: state.packages,
        nasList: state.nasList
      };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      a.download = "airnova_full_settings.json";
      a.click();
      toast("Exported airnova_full_settings.json");
    },
    submitAddIpPool(e) {
      e.preventDefault();
      const nextNum = Math.max(0, ...(state.ipPools || []).map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
      const name = document.getElementById("ipPoolName").value.trim();
      const cidr = document.getElementById("ipPoolCidr").value.trim();
      const rangeInput = document.getElementById("ipPoolRange") ? document.getElementById("ipPoolRange").value.trim() : "";
      const total = Number(document.getElementById("ipPoolTotal") ? document.getElementById("ipPoolTotal").value : 254) || 254;
      const status = document.getElementById("ipPoolStatus") ? document.getElementById("ipPoolStatus").value : "Active";
      state.ipPools.push({
        id: "POOL-" + nextNum,
        name,
        cidr,
        range: rangeInput || (cidr + " (Auto)"),
        nas: document.getElementById("ipPoolNas").value,
        type: document.getElementById("ipPoolType").value,
        used: 0, total, status
      });
      logActivity("Network", "Added IP Pool " + name);
      closeModal(); renderMain(); toast(`IP Pool ${name} added`);
    },
    submitEditIpPool(e, poolId) {
      e.preventDefault();
      const p = (state.ipPools || []).find(x => x.id === poolId);
      if (!p) return;
      p.name = document.getElementById("editIpPoolName").value.trim();
      p.cidr = document.getElementById("editIpPoolCidr").value.trim();
      p.range = document.getElementById("editIpPoolRange").value.trim();
      p.total = Math.max(1, Number(document.getElementById("editIpPoolTotal").value) || 254);
      p.used = Math.max(0, Number(document.getElementById("editIpPoolUsed").value) || 0);
      p.nas = document.getElementById("editIpPoolNas").value;
      p.type = document.getElementById("editIpPoolType").value;
      p.status = document.getElementById("editIpPoolStatus").value || "Active";
      logActivity("Network", `Updated IP Pool ${p.name} (${p.cidr})`);
      closeModal(); renderMain(); toast(`IP Pool ${p.name} updated`);
    },
    deleteIpPool(poolId) {
      const p = (state.ipPools || []).find(x => x.id === poolId);
      if (!p) return;
      if (!confirm(`Delete IP Pool "${p.name}" (${p.cidr})?`)) return;
      state.ipPools = state.ipPools.filter(x => x.id !== poolId);
      logActivity("Network", `Deleted IP Pool ${p.name} (${p.cidr})`);
      renderMain(); toast(`IP Pool ${p.name} deleted`, "warning");
    },
    submitAddPopVlan(e) {
      e.preventDefault();
      const nextNum = Math.max(0, ...(state.popVlans || []).map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
      const name = document.getElementById("popName").value.trim();
      state.popVlans.push({
        id: "POP-" + nextNum,
        name,
        city: document.getElementById("popCity").value.trim(),
        vlanId: Number(document.getElementById("popVlan").value),
        nas: document.getElementById("popNas").value,
        uplink: (document.getElementById("popUplink") ? document.getElementById("popUplink").value.trim() : "") || "sfp-sfpplus1 (10G)",
        activeUsers: 0,
        status: document.getElementById("popStatus") ? document.getElementById("popStatus").value : "Online"
      });
      logActivity("Network", "Added POP / VLAN " + name);
      closeModal(); renderMain(); toast(`POP / VLAN ${name} added`);
    },
    submitEditPopVlan(e, popId) {
      e.preventDefault();
      const p = (state.popVlans || []).find(x => x.id === popId);
      if (!p) return;
      p.name = document.getElementById("editPopName").value.trim();
      p.city = document.getElementById("editPopCity").value.trim();
      p.vlanId = Number(document.getElementById("editPopVlan").value);
      p.nas = document.getElementById("editPopNas").value;
      p.uplink = document.getElementById("editPopUplink").value.trim() || "sfp-sfpplus1 (10G)";
      p.status = document.getElementById("editPopStatus").value || "Online";
      logActivity("Network", `Updated POP / VLAN ${p.name} (VLAN ${p.vlanId})`);
      closeModal(); renderMain(); toast(`POP / VLAN ${p.name} updated`);
    },
    deletePopVlan(popId) {
      const p = (state.popVlans || []).find(x => x.id === popId);
      if (!p) return;
      if (!confirm(`Delete POP / VLAN "${p.name}" (VLAN ${p.vlanId})?`)) return;
      state.popVlans = state.popVlans.filter(x => x.id !== popId);
      logActivity("Network", `Deleted POP / VLAN ${p.name} (VLAN ${p.vlanId})`);
      renderMain(); toast(`POP / VLAN ${p.name} deleted`, "warning");
    },
    submitAssignStaticIp(e) {
      e.preventDefault();
      const nextNum = Math.max(0, ...(state.staticIps || []).map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
      const u = document.getElementById("stIpCust").value;
      const ip = document.getElementById("stIpVal").value.trim();
      const pool = (document.getElementById("stIpPool") ? document.getElementById("stIpPool").value : "") || "public_static_pool";
      const nas = (document.getElementById("stIpNas") ? document.getElementById("stIpNas").value : "") || (state.nasList[0] ? state.nasList[0].name : "Unassigned");
      const c = state.customers.find(x => x.username === u);
      state.staticIps.unshift({ id: "SIP-" + nextNum, username: u, customerName: c ? c.name : u, ip, pool, nas, assignedAt: nowStr().slice(0, 11) });
      logActivity("Network", `Assigned Static IP ${ip} to ${u}`);
      closeModal(); renderMain(); toast(`Static IP ${ip} assigned to ${u}`);
    },
    submitEditStaticIp(e, sipId) {
      e.preventDefault();
      const r = (state.staticIps || []).find(x => x.id === sipId);
      if (!r) return;
      const u = document.getElementById("editStIpCust").value;
      const c = state.customers.find(x => x.username === u);
      r.username = u;
      r.customerName = c ? c.name : (r.customerName || u);
      r.ip = document.getElementById("editStIpVal").value.trim();
      r.pool = document.getElementById("editStIpPool").value;
      r.nas = document.getElementById("editStIpNas").value;
      logActivity("Network", `Updated Static IP ${r.ip} for ${r.username}`);
      closeModal(); renderMain(); toast(`Static IP ${r.ip} updated`);
    },
    deleteStaticIp(sipId) {
      const r = (state.staticIps || []).find(x => x.id === sipId);
      if (!r) return;
      if (!confirm(`Delete Static IP "${r.ip}" assigned to ${r.username}?`)) return;
      state.staticIps = state.staticIps.filter(x => x.id !== sipId);
      logActivity("Network", `Deleted Static IP ${r.ip} (${r.username})`);
      renderMain(); toast(`Static IP ${r.ip} removed`, "warning");
    },
    submitAddOlt(e) {
      e.preventDefault();
      const name = document.getElementById("oltName").value.trim();
      const ip = document.getElementById("oltIp").value.trim();
      const vendor = document.getElementById("oltVendor").value;
      const tech = document.getElementById("oltTech") ? document.getElementById("oltTech").value : "GPON";
      const ponPorts = Number(document.getElementById("oltPorts").value || 8);
      const snmp = document.getElementById("oltSnmp") ? document.getElementById("oltSnmp").value.trim() : "public";
      const status = document.getElementById("oltStatus") ? document.getElementById("oltStatus").value : "Online";
      state.olts.push({
        id: "OLT-" + Date.now(),
        name, ip, vendor, tech, ponPorts, snmp,
        onlineOnus: 0, totalOnus: 0, cpuPct: 12, tempC: 36, uptime: "0d 01h", status
      });
      logActivity("OLT & ONU", `Added OLT device ${name} (${vendor})`);
      closeModal(); renderMain(); toast(`OLT ${name} added`);
    },
    submitEditOlt(e, oltId) {
      e.preventDefault();
      const o = (state.olts || []).find(x => x.id === oltId);
      if (!o) return;
      o.name = document.getElementById("editOltName").value.trim();
      o.ip = document.getElementById("editOltIp").value.trim();
      o.vendor = document.getElementById("editOltVendor").value;
      o.tech = document.getElementById("editOltTech").value;
      o.ponPorts = Number(document.getElementById("editOltPorts").value || 8);
      o.snmp = document.getElementById("editOltSnmp").value.trim();
      o.status = document.getElementById("editOltStatus").value;
      logActivity("OLT & ONU", `Updated OLT ${o.name} (${o.vendor})`);
      closeModal(); renderMain(); toast(`OLT ${o.name} updated`);
    },
    deleteOlt(oltId) {
      const o = (state.olts || []).find(x => x.id === oltId);
      if (!o) return;
      if (!confirm(`Delete OLT device "${o.name}" (${o.ip})?`)) return;
      state.olts = state.olts.filter(x => x.id !== oltId);
      logActivity("OLT & ONU", `Deleted OLT device ${o.name}`);
      renderMain(); toast(`OLT ${o.name} deleted`, "warning");
    },
    // --- ONU Remote Management (WiFi, VLAN, WAN, Connected Devices) ---
    openOnuManage(onuId, tab) {
      state.onuModalTab = tab || "wifi";
      openModal("manageOnu", onuId);
    },
    switchOnuTab(onuId, tab) {
      state.onuModalTab = tab || "wifi";
      openModal("manageOnu", onuId);
    },
    submitOnuWifi(e, onuId) {
      e.preventDefault();
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (window.AIRNOVA_NET_VIEWS) window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      u.wifi.enabled = !!(document.getElementById("onuWifiEn") && document.getElementById("onuWifiEn").checked);
      u.wifi.ssid24 = document.getElementById("onuSsid24").value.trim();
      u.wifi.ssid5 = document.getElementById("onuSsid5").value.trim();
      u.wifi.password = document.getElementById("onuWifiPass").value;
      u.wifi.security = document.getElementById("onuWifiSec").value;
      u.wifi.channel = document.getElementById("onuWifiCh").value;
      u.wifi.txPower = document.getElementById("onuWifiPwr").value;
      logActivity("OLT & ONU", `Updated WiFi on ONU ${u.serial} (SSID: ${u.wifi.ssid24})`);
      saveState(); renderMain(); openModal("manageOnu", onuId);
      toast(`WiFi updated on ONU ${u.serial}`);
    },
    submitOnuPrimaryVlan(e, onuId) {
      e.preventDefault();
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (window.AIRNOVA_NET_VIEWS) window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      const vId = Number(document.getElementById("onuPrimVlan").value);
      u.vlan = vId;
      if (u.vlans.length) u.vlans[0].vlanId = vId;
      logActivity("OLT & ONU", `Changed Primary VLAN of ONU ${u.serial} to ${vId}`);
      saveState(); renderMain(); openModal("manageOnu", onuId);
      toast(`Primary VLAN changed to ${vId}`);
    },
    submitAddOnuVlan(e, onuId) {
      e.preventDefault();
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (window.AIRNOVA_NET_VIEWS) window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      const vId = Number(document.getElementById("newOnuVlanId").value);
      const svc = document.getElementById("newOnuVlanSvc").value;
      const mode = document.getElementById("newOnuVlanMode").value;
      const ports = document.getElementById("newOnuVlanPorts").value.trim() || "LAN1-4";
      u.vlans.push({ id: Date.now(), vlanId: vId, service: svc, mode, priority: svc === "IPTV" ? 4 : svc === "VOIP" ? 5 : 0, ports });
      logActivity("OLT & ONU", `Added VLAN ${vId} (${svc}) on ONU ${u.serial}`);
      saveState(); renderMain(); openModal("manageOnu", onuId);
      toast(`VLAN ${vId} (${svc}) added to ${u.serial}`);
    },
    deleteOnuVlan(onuId, vid) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u || !Array.isArray(u.vlans)) return;
      u.vlans = u.vlans.filter(v => v.id !== vid);
      saveState(); renderMain(); openModal("manageOnu", onuId);
      toast("VLAN removed from ONU", "warning");
    },
    submitAddOnuWan(e, onuId) {
      e.preventDefault();
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (window.AIRNOVA_NET_VIEWS) window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      const mode = document.getElementById("wanMode").value;
      const service = document.getElementById("wanService").value;
      const vlanId = Number(document.getElementById("wanVlan").value);
      const pppUser = document.getElementById("wanUser").value.trim();
      const pppPass = document.getElementById("wanPass").value;
      const ports = document.getElementById("wanPorts").value.trim() || "LAN1-4, WiFi";
      const nat = !!(document.getElementById("wanNat") && document.getElementById("wanNat").checked);
      const name = `${u.wans.length + 1}_${service}_${mode === "Bridge" ? "B" : "R"}_VID_${vlanId}`;
      u.wans.push({ id: Date.now(), name, mode, service, vlanId, pppUser, pppPass: pppPass ? "••••••••" : "", nat, ports, status: u.status === "Online" ? "Connected" : "Pending" });
      logActivity("OLT & ONU", `Added WAN ${name} (${mode}) on ONU ${u.serial}`);
      saveState(); renderMain(); openModal("manageOnu", onuId);
      toast(`WAN ${name} pushed to ONU ${u.serial}`);
    },
    deleteOnuWan(onuId, wanId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u || !Array.isArray(u.wans)) return;
      u.wans = u.wans.filter(w => w.id !== wanId);
      saveState(); renderMain(); openModal("manageOnu", onuId);
      toast("WAN profile deleted from ONU", "warning");
    },
    refreshOnuDevices(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (window.AIRNOVA_NET_VIEWS) window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      const sampleNames = ["Redmi-Note-13", "HP-ProBook-G8", "Oppo-Reno-11", "Android-TV-Box", "MacBook-Air"];
      if (u.connectedDevices.length < 6) {
        const idx = u.connectedDevices.length;
        u.connectedDevices.push({
          id: Date.now(),
          name: sampleNames[idx % sampleNames.length],
          iface: idx % 2 === 0 ? "WiFi 2.4GHz" : "WiFi 5GHz",
          ip: `192.168.1.${60 + Math.floor(Math.random() * 120)}`,
          mac: `D8:3A:DD:${Math.floor(10+Math.random()*89)}:${Math.floor(10+Math.random()*89)}:${Math.floor(10+Math.random()*89)}`,
          signal: `-${48 + Math.floor(Math.random() * 20)} dBm`,
          blocked: false
        });
      }
      saveState(); renderMain(); openModal("manageOnu", onuId);
      toast(`Refreshed ${u.connectedDevices.length} connected devices on ${u.serial}`);
    },
    toggleBlockOnuDevice(onuId, devId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u || !Array.isArray(u.connectedDevices)) return;
      const d = u.connectedDevices.find(x => x.id === devId);
      if (!d) return;
      d.blocked = !d.blocked;
      logActivity("OLT & ONU", `${d.blocked ? "Blocked" : "Unblocked"} client ${d.name} (${d.mac}) on ONU ${u.serial}`);
      saveState(); openModal("manageOnu", onuId);
      toast(`${d.name} ${d.blocked ? "blocked & kicked" : "unblocked"}`);
    },
    deleteOnu(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (!confirm(`Delete ONU "${u.serial}" (${u.customerUser})?`)) return;
      state.onus = state.onus.filter(x => x.id !== onuId);
      logActivity("OLT & ONU", `Deleted ONU ${u.serial}`);
      renderMain(); toast(`ONU ${u.serial} deleted`, "warning");
    },
    // --- PON Ports & Splitters (NAP / FAT Boxes) CRUD ---
    submitAddPonPort(e) {
      e.preventDefault();
      if (!Array.isArray(state.ponPorts)) state.ponPorts = [];
      const rec = {
        id: "PON-" + Date.now(),
        olt: document.getElementById("ponOlt").value,
        port: document.getElementById("ponPort").value.trim(),
        area: document.getElementById("ponArea").value.trim(),
        boxCode: document.getElementById("ponBoxCode").value.trim(),
        napBoxes: Number(document.getElementById("ponNapBoxes").value || 1),
        splitterRatio: document.getElementById("ponRatio").value,
        avgRx: Number(document.getElementById("ponAvgRx").value || -18.5),
        usedOnus: Number(document.getElementById("ponUsed").value || 0),
        maxOnus: Number(document.getElementById("ponMax").value || 64),
        status: document.getElementById("ponStatus").value
      };
      state.ponPorts.push(rec);
      logActivity("OLT & ONU", `Added PON/NAP Box ${rec.olt} ${rec.port} (${rec.area})`);
      closeModal(); renderMain(); toast("PON Port / NAP Box added");
    },
    submitEditPonPort(e, pid) {
      e.preventDefault();
      const p = (state.ponPorts || []).find(x => x.id === pid);
      if (!p) return;
      p.olt = document.getElementById("ponOlt").value;
      p.port = document.getElementById("ponPort").value.trim();
      p.area = document.getElementById("ponArea").value.trim();
      p.boxCode = document.getElementById("ponBoxCode").value.trim();
      p.napBoxes = Number(document.getElementById("ponNapBoxes").value || 1);
      p.splitterRatio = document.getElementById("ponRatio").value;
      p.avgRx = Number(document.getElementById("ponAvgRx").value || -18.5);
      p.usedOnus = Number(document.getElementById("ponUsed").value || 0);
      p.maxOnus = Number(document.getElementById("ponMax").value || 64);
      p.status = document.getElementById("ponStatus").value;
      logActivity("OLT & ONU", `Updated PON/NAP Box ${p.olt} ${p.port}`);
      closeModal(); renderMain(); toast("PON Port / NAP Box updated");
    },
    deletePonPort(pid) {
      const p = (state.ponPorts || []).find(x => x.id === pid);
      if (!p) return;
      if (!confirm(`Delete PON Port "${p.port}" (${p.area})?`)) return;
      state.ponPorts = state.ponPorts.filter(x => x.id !== pid);
      logActivity("OLT & ONU", `Deleted PON/NAP Box ${p.port} (${p.area})`);
      renderMain(); toast("PON Port / NAP Box deleted", "warning");
    },
    // --- WhatsApp & Email Fault Warnings + Daily Email Backup ---
    async saveAlertsConfig(e) {
      e.preventDefault();
      const ab = window.AIRNOVA_NET_VIEWS.ensureAlertsBackup(state);
      ab.alertEnabled = document.getElementById("abAlertEn").checked;
      ab.waEnabled = document.getElementById("abWaEn").checked;
      ab.emailEnabled = document.getElementById("abEmailEn").checked;
      ab.waNumbers = document.getElementById("abWaNumbers").value.trim();
      ab.alertEmails = document.getElementById("abAlertEmails").value.trim();
      ab.waGatewayUrl = document.getElementById("abWaUrl").value.trim();
      ab.waApiKey = document.getElementById("abWaKey").value.trim();
      ab.fromEmail = document.getElementById("abFromEmail").value.trim();
      ab.maxLatencyMs = Number(document.getElementById("abMaxLat").value || 80);
      ab.maxPacketLossPct = Number(document.getElementById("abMaxLoss").value || 3);
      ab.maxCpuPct = Number(document.getElementById("abMaxCpu").value || 85);
      ab.maxOltTempC = Number(document.getElementById("abMaxTemp").value || 60);
      ab.alertOnSlowInternet = document.getElementById("abOnSlow").checked;
      ab.alertOnMikrotikDown = document.getElementById("abOnMk").checked;
      ab.alertOnOltFault = document.getElementById("abOnOlt").checked;
      ab.alertOnOpticalLos = document.getElementById("abOnLos").checked;
      saveState();
      if (window.AIRNOVA_PHP_SESSION && window.AIRNOVA_PHP_SESSION.mode === "php") {
        try {
          await fetch("api/alerts_backup.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "save_config", config: ab })
          });
        } catch (err) {}
      }
      logActivity("Monitoring", "Saved WhatsApp & Email fault warning settings");
      renderMain(); toast("WhatsApp & Email alert settings saved");
    },
    async dispatchFaultAlert(title, detail, channel) {
      const ab = window.AIRNOVA_NET_VIEWS.ensureAlertsBackup(state);
      let status = "Logged (Offline Mode)";
      let chStr = channel === "whatsapp" ? "WhatsApp" : channel === "email" ? "Email" : "WhatsApp + Email";
      if (window.AIRNOVA_PHP_SESSION && window.AIRNOVA_PHP_SESSION.mode === "php") {
        try {
          const res = await fetch("api/alerts_backup.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "send_alert", title, detail, channel, config: ab })
          });
          const data = await res.json();
          if (data && data.ok) {
            status = data.status || "Dispatched";
            chStr = data.channel || chStr;
          }
        } catch (err) {
          status = "Logged Locally";
        }
      }
      ab.alertLogs.unshift({ time: nowStr(), title, detail, channel: chStr, status, ok: true });
      saveState(); renderMain();
      toast(`Warning (${chStr}): ${title}`, "warning");
    },
    testFaultAlert(channel) {
      this.dispatchFaultAlert(
        "Test Network / OLT Warning",
        "AirNova ISP Monitoring Test — Slow Internet / MikroTik / OLT alert channel verified.",
        channel
      );
    },
    async runLiveHealthMonitor() {
      const ab = window.AIRNOVA_NET_VIEWS.ensureAlertsBackup(state);
      const issues = [];
      (state.nasList || []).forEach(n => {
        if (n.status && n.status !== "Online") issues.push(`MikroTik/NAS ${n.name} (${n.ip}) is ${n.status}`);
        if ((n.cpuPct || 0) >= ab.maxCpuPct) issues.push(`MikroTik/NAS ${n.name} High CPU (${n.cpuPct}%)`);
      });
      (state.olts || []).forEach(o => {
        if (o.status && o.status !== "Online") issues.push(`OLT ${o.name} (${o.ip}) is ${o.status}`);
        if ((o.tempC || 0) >= ab.maxOltTempC) issues.push(`OLT ${o.name} High Temperature (${o.tempC}°C)`);
      });
      (state.onus || []).forEach(u => {
        if (u.status === "LOS" || (u.rxDbm != null && u.rxDbm < -27)) issues.push(`Fiber Optical LOS on ONU ${u.serial} (${u.customerUser}, Rx ${u.rxDbm} dBm)`);
      });
      if (!issues.length) {
        await this.dispatchFaultAlert(
          "Health Check Passed — All Links Healthy",
          `Checked ${(state.nasList || []).length} MikroTik/NAS, ${(state.olts || []).length} OLTs, ${(state.onus || []).length} ONUs (Ping OK < ${ab.maxLatencyMs}ms).`,
          "both"
        );
      } else {
        await this.dispatchFaultAlert(
          `Network / OLT Fault Detected (${issues.length} Issue${issues.length > 1 ? "s" : ""})`,
          issues.slice(0, 4).join(" | "),
          "both"
        );
      }
    },
    async saveBackupConfig(e) {
      e.preventDefault();
      const ab = window.AIRNOVA_NET_VIEWS.ensureAlertsBackup(state);
      ab.backupEnabled = document.getElementById("bkEnabled").checked;
      ab.backupTime = document.getElementById("bkTime").value || "03:00";
      ab.backupEmail = document.getElementById("bkEmail").value.trim();
      ab.backupIncludeDb = document.getElementById("bkIncDb").checked;
      ab.backupIncludeRadius = document.getElementById("bkIncRad").checked;
      ab.backupIncludeOlt = document.getElementById("bkIncOlt").checked;
      ab.backupIncludeSettings = document.getElementById("bkIncSet").checked;
      saveState();
      if (window.AIRNOVA_PHP_SESSION && window.AIRNOVA_PHP_SESSION.mode === "php") {
        try {
          await fetch("api/alerts_backup.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "save_config", config: ab })
          });
        } catch (err) {}
      }
      logActivity("System", `Saved Daily Email Backup schedule (${ab.backupTime} -> ${ab.backupEmail})`);
      renderMain(); toast(`Daily backup schedule saved (${ab.backupTime} → ${ab.backupEmail})`);
    },
    async runDailyBackupNow(sendEmail) {
      const ab = window.AIRNOVA_NET_VIEWS.ensureAlertsBackup(state);
      const snapshot = {
        exported_at: nowStr(),
        customers: state.customers,
        packages: state.packages,
        ispPanels: state.ispPanels,
        nasList: state.nasList,
        olts: state.olts,
        onus: state.onus,
        ponPorts: state.ponPorts,
        dealers: state.dealers,
        subDealers: state.subDealers
      };
      let filename = `airnova_backup_${new Date().toISOString().slice(0,19).replace(/[-:T]/g,"")}.json`;
      let size = Math.round(JSON.stringify(snapshot).length / 1024) + " KB";
      let status = "Queued for Email";
      if (window.AIRNOVA_PHP_SESSION && window.AIRNOVA_PHP_SESSION.mode === "php") {
        try {
          const res = await fetch("api/alerts_backup.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "run_backup", config: ab, snapshot })
          });
          const data = await res.json();
          if (data && data.ok) {
            filename = data.filename || filename;
            size = data.size || size;
            status = data.status || status;
          }
        } catch (err) {}
      }
      ab.lastBackupAt = nowStr();
      ab.lastBackupFile = filename;
      ab.backupLogs.unshift({ time: nowStr(), file: filename, size, email: ab.backupEmail, status, ok: true });
      logActivity("System", `Daily backup ${filename} (${status}) -> ${ab.backupEmail}`);
      saveState(); renderMain();
      toast(`Backup ${filename} created (${status})`);
    },
    downloadFullBackupNow() {
      const snapshot = {
        exported_at: nowStr(),
        customers: state.customers,
        packages: state.packages,
        ispPanels: state.ispPanels,
        nasList: state.nasList,
        olts: state.olts,
        onus: state.onus,
        ponPorts: state.ponPorts,
        dealers: state.dealers,
        subDealers: state.subDealers,
        areaManagement: state.areaManagement
      };
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `airnova_full_backup_${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast("Full backup (.json) downloaded");
    },
    submitAuthorizeOnu(e, uncfgId) {
      e.preventDefault();
      const u = state.unconfiguredOnus.find(x => x.id === uncfgId);
      if (!u) return;
      const custUser = document.getElementById("authOnuCust").value;
      const vlan = Number(document.getElementById("authOnuVlan").value);
      const cust = state.customers.find(c => c.username === custUser);
      state.onus.unshift({
        id: "ONU-" + (state.onus.length + 1),
        serial: u.serial, customerUser: custUser, customerName: cust ? cust.name : custUser,
        olt: u.olt, ponPort: u.ponPort, onuIndex: Math.floor(10 + Math.random() * 40),
        vlan, rxDbm: u.rxDbm, txDbm: 2.1, distanceM: 1250, status: "Online", model: u.model
      });
      state.unconfiguredOnus = state.unconfiguredOnus.filter(x => x.id !== uncfgId);
      logActivity("OLT & ONU", `Authorized ONU ${u.serial} -> ${custUser} (VLAN ${vlan})`);
      closeModal(); renderSidebar(); this.navigate("oltOnus");
      toast(`ONU ${u.serial} authorized & linked to ${custUser}!`);
    },
    syncOlt(oltId) {
      this.readOltNow(oltId);
    },
    readOltNow(oltId) {
      const o = (state.olts || []).find(x => x.id === oltId) || (state.olts || [])[0];
      if (!o) return;
      o.cpuPct = Math.max(8, Math.min(68, (o.cpuPct || 15) + Math.floor(Math.random() * 5 - 2)));
      o.tempC = Math.max(32, Math.min(52, (o.tempC || 37) + Math.floor(Math.random() * 3 - 1)));
      o.lastReadAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      (state.onus || []).forEach(u => {
        if (u.olt === o.name && u.status === "Online") {
          u.rxDbm = Number((Number(u.rxDbm) + (Math.random() - 0.5) * 0.3).toFixed(2));
        }
      });
      logActivity("OLT & ONU", `Live read SNMP/Telnet telemetry from ${o.name}`);
      renderMain();
      toast(`Live telemetry updated for ${o.name} (${o.lastReadAt})`);
    },
    selectOlt(oltId) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.selectedOltId = oltId;
      ui.mode = "detail";
      ui.openCardMenuId = null;
      ui.onuPon = "all";
      ui.onuStatus = "all";
      ui.tracedOnuId = null;
      renderMain();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    openOltDetail(oltId) {
      this.selectOlt(oltId);
    },
    backToOltList() {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.mode = "list";
      ui.openCardMenuId = null;
      renderMain();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    setOltListSearch(val) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.listSearch = val;
      const pos = document.activeElement ? document.activeElement.selectionStart : null;
      renderMain();
      const el = document.getElementById("oltListSearchInput");
      if (el) { el.focus(); if (pos !== null) el.setSelectionRange(pos, pos); }
    },
    toggleOltCardMenu(oltId) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.openCardMenuId = (ui.openCardMenuId === oltId) ? null : oltId;
      renderMain();
    },
    closeOltCardMenu() {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      if (ui.openCardMenuId) {
        ui.openCardMenuId = null;
        renderMain();
      }
    },
    toggleOltListTable() {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.showAllTable = !ui.showAllTable;
      renderMain();
    },
    setOltTimeframe(key, tf) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui[key] = tf;
      renderMain();
    },
    setOltTrafficUplink(port) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.trafficUplink = port;
      renderMain();
    },
    setOltBottomTab(tab) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.bottomTab = tab;
      renderMain();
    },
    setOltOnuFilter(key, val) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui[key] = val;
      if (key === "onuStatus" || key === "onuPon") ui.bottomTab = "onus";
      const pos = (key === "onuSearch" && document.activeElement) ? document.activeElement.selectionStart : null;
      renderMain();
      if (key === "onuSearch") {
        const el = document.getElementById("oltOnuSearchInput");
        if (el) { el.focus(); if (pos !== null) el.setSelectionRange(pos, pos); }
      }
    },
    tracePonPort(ponLabel) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      ui.onuPon = (ui.onuPon === ponLabel) ? "all" : ponLabel;
      ui.bottomTab = "onus";
      ui.tracedOnuId = null;
      renderMain();
      const sec = document.getElementById("oltOnuTraceSection");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      toast(ui.onuPon === "all" ? "Showing all PON ports" : `Tracing users on ${ponLabel}`);
    },
    traceUserByPon(e) {
      if (e) e.preventDefault();
      const inp = document.getElementById("globalPonTraceInput");
      const q = (inp ? inp.value : "").trim();
      if (!q) { toast("Enter PPPoE username, customer name, serial, or PON port to trace", "warning"); return; }
      this.traceCustomerOnOlt(q);
    },
    traceCustomerOnOlt(query) {
      const q = String(query || "").trim().toLowerCase();
      if (!q) return;
      const onus = state.onus || [];
      const match = onus.find(u => {
        const oObj = (state.olts || []).find(o => o.name === u.olt);
        const pLabel = window.AIRNOVA_NET_VIEWS.formatPonLabel(u.ponPort, oObj ? oObj.tech : "GPON");
        const hay = `${u.customerUser || ""} ${u.customerName || ""} ${u.serial || ""} ${u.description || ""} ${u.ponPort || ""} ${pLabel} ${pLabel}:${u.onuIndex}`.toLowerCase();
        return hay.includes(q);
      });
      const ui = window.AIRNOVA_NET_VIEWS.ensureOltUi(state);
      if (!match) {
        if (state.view !== "oltDevices") this.navigate("oltDevices");
        ui.onuSearch = query;
        ui.onuPon = "all";
        ui.onuStatus = "all";
        ui.bottomTab = "onus";
        renderMain();
        toast(`No ONU found matching "${query}" across OLTs`, "warning");
        return;
      }
      const targetOlt = (state.olts || []).find(o => o.name === match.olt) || (state.olts || [])[0];
      if (targetOlt) ui.selectedOltId = targetOlt.id;
      ui.mode = "detail";
      ui.openCardMenuId = null;
      const pLabel = window.AIRNOVA_NET_VIEWS.formatPonLabel(match.ponPort, targetOlt ? targetOlt.tech : "GPON");
      ui.onuPon = pLabel;
      ui.onuStatus = "all";
      ui.onuSource = "all";
      ui.onuSignal = "all";
      ui.onuSearch = "";
      ui.bottomTab = "onus";
      ui.tracedOnuId = match.id;
      if (state.view !== "oltDevices") {
        state.view = "oltDevices";
        renderSidebar();
      }
      renderMain();
      setTimeout(() => {
        const sec = document.getElementById("oltOnuTraceSection");
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
      toast(`Traced ${match.customerName || match.customerUser || match.serial} → ${match.olt} / ${pLabel} : ${match.onuIndex}`);
    },
    unlinkOnuCustomer(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (!confirm(`Unlink customer "${u.customerName || u.customerUser}" from ONU ${u.serial}?`)) return;
      const prev = u.customerUser;
      u.customerUser = "";
      u.customerName = "";
      logActivity("OLT & ONU", `Unlinked customer ${prev} from ONU ${u.serial}`);
      renderMain();
      toast(`Unlinked ${prev} from ${u.serial}`, "warning");
    },
    submitLinkOnuCustomer(e, onuId) {
      e.preventDefault();
      const u = (state.onus || []).find(x => x.id === onuId);
      const custUser = document.getElementById("linkOnuCustSel").value;
      const desc = (document.getElementById("linkOnuDesc").value || "").trim();
      if (!u || !custUser) return;
      const cust = (state.customers || []).find(c => c.username === custUser);
      u.customerUser = custUser;
      u.customerName = cust ? cust.name : custUser;
      u.description = desc || custUser;
      logActivity("OLT & ONU", `Linked ONU ${u.serial} (${u.olt} ${u.ponPort}:${u.onuIndex}) -> ${custUser}`);
      closeModal();
      renderMain();
      toast(`ONU ${u.serial} linked to ${u.customerName} (${custUser})`);
    },
    openOnuDetail(onuId) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui.selectedOnuId = onuId;
      ui.mode = "detail";
      ui.selectedWanIdx = 0;
      ui.clientFilter = "all";
      ui.clientSearch = "";
      if (state.view !== "oltOnus") {
        state.view = "oltOnus";
        renderSidebar();
      }
      renderMain();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    backToOnuList() {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui.mode = "list";
      renderMain();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    setOnuMgrFilter(key, val) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui[key] = val;
      const pos = (key === "search" && document.activeElement) ? document.activeElement.selectionStart : null;
      renderMain();
      if (key === "search") {
        const el = document.getElementById("onuMgrSearchInput");
        if (el) { el.focus(); if (pos !== null) el.setSelectionRange(pos, pos); }
      }
    },
    resetOnuMgrFilters() {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui.search = ""; ui.status = "all"; ui.olt = "all"; ui.pon = "all"; ui.signal = "all";
      renderMain();
      toast("All ONU filters reset");
    },
    diagnoseOnus() {
      const onus = state.onus || [];
      const los = onus.filter(u => u.status === "LOS").length;
      const off = onus.filter(u => u.status === "Power-Off").length;
      const weak = onus.filter(u => u.status === "Online" && Number(u.rxDbm) <= -24).length;
      toast(`ONU Diagnostic: ${onus.length} total • ${los} LOS • ${off} Dying Gasp • ${weak} Weak Rx`, (los || weak) ? "warning" : "");
    },
    diagnoseSingleOnu(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      const msg = u.status === "Online"
        ? `OK: ${u.serial} Online • Rx ${Number(u.rxDbm).toFixed(2)} dBm • Tx ${Number(u.txDbm || 2.1).toFixed(2)} dBm • VLAN ${u.vlan}`
        : `FAULT: ${u.serial} is ${u.status} (${u.status === "LOS" ? "Check fiber drop / splitter" : "Check customer power / adapter"})`;
      toast(msg, u.status === "Online" ? "" : "warning");
    },
    reloadOnuManager() {
      (state.onus || []).forEach(u => {
        if (u.status === "Online") u.rxDbm = Number((Number(u.rxDbm) + (Math.random() - 0.5) * 0.25).toFixed(2));
      });
      renderMain();
      toast("ONU Manager refreshed from OLT & TR-069");
    },
    openOnuRouterPage(onuId, ip) {
      toast(`TR-069 Remote WebUI proxy ready for ONU ${ip} (Port 80/8080)`, "");
    },
    deleteOnuFromDetail(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      if (!confirm(`Delete ONU "${u.serial}" from OLT ${u.olt}?`)) return;
      state.onus = (state.onus || []).filter(x => x.id !== onuId);
      logActivity("OLT & ONU", `Deleted ONU ${u.serial}`);
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui.mode = "list";
      renderSidebar(); renderMain();
      toast(`ONU ${u.serial} deleted`, "warning");
    },
    setOnuDetailTf(key, tf) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui[key] = tf;
      renderMain();
    },
    togglePwdField(inputId) {
      const el = document.getElementById(inputId);
      if (el) el.type = el.type === "password" ? "text" : "password";
    },
    saveOnuWifiBand(e, onuId, band) {
      e.preventDefault();
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      if (band === "24") {
        u.wifi.ssid24 = (document.getElementById("onuW24Ssid").value || "").trim() || u.wifi.ssid24;
        const p = document.getElementById("onuW24Pass").value;
        if (p && p.length < 8) { toast("WiFi password kam az kam 8 characters ka hona chahiye", "error"); return; }
        if (p) u.wifi.password = p;
        u.wifi.channel24 = document.getElementById("onuW24Chan").value;
        u.wifi.width24 = document.getElementById("onuW24Width").value;
        u.wifi.country = "PK";
        logActivity("OLT & ONU", `Updated 2.4GHz WiFi on ${u.serial}: SSID=${u.wifi.ssid24}, PK Ch=${u.wifi.channel24} (${u.wifi.width24})`);
        renderMain();
        toast(`2.4 GHz WiFi saved (SSID: ${u.wifi.ssid24} • PK Ch ${u.wifi.channel24} / ${u.wifi.width24})`);
      } else {
        u.wifi.ssid5 = (document.getElementById("onuW5Ssid").value || "").trim() || u.wifi.ssid5;
        const p = document.getElementById("onuW5Pass").value;
        if (p && p.length < 8) { toast("WiFi password kam az kam 8 characters ka hona chahiye", "error"); return; }
        if (p) u.wifi.password5 = p;
        u.wifi.channel5 = document.getElementById("onuW5Chan").value;
        u.wifi.width5 = document.getElementById("onuW5Width").value;
        u.wifi.country = "PK";
        logActivity("OLT & ONU", `Updated 5GHz WiFi on ${u.serial}: SSID=${u.wifi.ssid5}, PK Ch=${u.wifi.channel5} (${u.wifi.width5})`);
        renderMain();
        toast(`5 GHz WiFi saved (SSID: ${u.wifi.ssid5} • PK Ch ${u.wifi.channel5} / ${u.wifi.width5})`);
      }
    },
    selectOnuWanProfile(idx) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui.selectedWanIdx = parseInt(idx, 10) || 0;
      renderMain();
    },
    readOnuWanFromDevice(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      logActivity("OLT & ONU", `TR-069 Read WAN profiles from ${u.serial}`);
      renderMain();
      toast(`Live TR-069 WAN profiles loaded from ${u.serial}`);
    },
    addNewOnuWanProfile(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      const nextId = Math.max(0, ...u.wans.map(w => w.id || 0)) + 1;
      const vid = Number(u.vlan || 110) + nextId * 10;
      u.wans.push({
        id: nextId,
        name: `[INTERNET] WAN_${nextId}_VID_${vid}`,
        mode: "PPPoE",
        service: "INTERNET",
        vlanId: vid,
        pppUser: u.customerUser || "",
        pppPass: "user1234",
        nat: true,
        enabled: true,
        boundPorts: ["LAN 1", "LAN 2", "SSID 1", "SSID 5"],
        status: "Connected"
      });
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui.selectedWanIdx = u.wans.length - 1;
      logActivity("OLT & ONU", `Added WAN profile #${nextId} (VLAN ${vid}) on ${u.serial}`);
      renderMain();
      toast(`New WAN profile added (VLAN ${vid})`);
    },
    deleteOnuWanProfile(onuId, wanId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u || !u.wans) return;
      if (u.wans.length <= 1) { toast("Kam az kam 1 WAN profile hona zaroori hai", "warning"); return; }
      if (!confirm("Delete this WAN connection profile from ONU?")) return;
      u.wans = u.wans.filter(w => w.id !== wanId);
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui.selectedWanIdx = 0;
      renderMain();
      toast("WAN profile deleted", "warning");
    },
    saveOnuWanDetail(e, onuId, wanId) {
      e.preventDefault();
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      const w = u.wans.find(x => x.id === wanId) || u.wans[0];
      if (!w) return;
      w.enabled = !!(document.getElementById("onuWanEnabled") && document.getElementById("onuWanEnabled").checked);
      w.mode = document.getElementById("onuWanMode").value;
      w.service = document.getElementById("onuWanService").value;
      const vid = parseInt(document.getElementById("onuWanVlan").value, 10);
      if (!isNaN(vid)) {
        w.vlanId = vid;
        u.vlan = vid;
      }
      w.pppUser = (document.getElementById("onuWanUser").value || "").trim();
      const p = document.getElementById("onuWanPass").value;
      if (p) w.pppPass = p;
      w.boundPorts = Array.from(document.querySelectorAll('input[name="onuWanPorts"]:checked')).map(cb => cb.value);
      w.name = `[${w.service}] ${w.mode}_VID_${w.vlanId}`;
      w.status = w.enabled ? "Connected" : "Disconnected";
      logActivity("OLT & ONU", `Saved WAN profile ${w.name} on ${u.serial} (Ports: ${w.boundPorts.join(", ")})`);
      renderMain();
      toast(`WAN settings saved (${w.mode} • VLAN ${w.vlanId} • ${w.boundPorts.length} ports bound)`);
    },
    setOnuClientUi(key, val) {
      const ui = window.AIRNOVA_NET_VIEWS.ensureOnuUi(state);
      ui[key] = val;
      const pos = (key === "clientSearch" && document.activeElement) ? document.activeElement.selectionStart : null;
      renderMain();
      if (key === "clientSearch") {
        const el = document.getElementById("onuClientSearchInput");
        if (el) { el.focus(); if (pos !== null) el.setSelectionRange(pos, pos); }
      }
    },
    refreshOnuClientsPage(onuId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u) return;
      window.AIRNOVA_NET_VIEWS.ensureOnuConfig(u);
      const nextId = Math.max(0, ...u.connectedDevices.map(d => d.id || 0)) + 1;
      const pool = [
        { name: "Infinix-Hot40", brand: "Infinix", iface: "WiFi 5GHz", speed: "433 Mbps", signal: "-55 dBm" },
        { name: "Tecno-Spark20", brand: "Tecno", iface: "WiFi 2.4GHz", speed: "72 Mbps", signal: "-61 dBm" },
        { name: "HP-Laptop-WiFi", brand: "HP", iface: "WiFi 5GHz", speed: "866 Mbps", signal: "-48 dBm" },
        { name: "Smart-TV-LAN2", brand: "TCL", iface: "LAN 2", speed: "1000 Mbps", signal: "Wired" }
      ];
      const pick = pool[nextId % pool.length];
      u.connectedDevices.unshift({
        id: nextId,
        name: pick.name,
        brand: pick.brand,
        iface: pick.iface,
        ip: `192.168.1.${10 + (nextId * 3) % 200}`,
        mac: `a4:50:46:${(10 + nextId % 80).toString(16)}:22:${(20 + nextId % 70).toString(16)}`,
        speed: pick.speed,
        signal: pick.signal,
        online: true,
        blocked: false
      });
      renderMain();
      toast(`Client hosts refreshed (${u.connectedDevices.length} registered)`);
    },
    toggleBlockOnuClientPage(onuId, devId) {
      const u = (state.onus || []).find(x => x.id === onuId);
      if (!u || !u.connectedDevices) return;
      const d = u.connectedDevices.find(x => x.id === devId);
      if (!d) return;
      d.blocked = !d.blocked;
      renderMain();
      toast(`${d.name} (${d.mac}) ${d.blocked ? "blocked" : "unblocked"}`, d.blocked ? "warning" : "");
    },
    async loadLiveUbuntuWaQr(type, id) {
      const sid = `${type}_${id}`;
      try {
        const res = await fetch(`api/whatsapp.php?action=connect&session=${encodeURIComponent(sid)}`, {
          method: "POST",
          credentials: "same-origin"
        });
        const d = await res.json();
        const box = document.getElementById("waQrBox");
        if (d && d.status === "connected") {
          if (window.AIRNOVA_AREA_PERMS) {
            const wa = window.AIRNOVA_AREA_PERMS.getWhatsApp(state, type, id);
            wa.connected = true;
            wa.phone = d.phone || wa.phone;
            wa.connectedAt = nowStr();
          }
          toast(`WhatsApp Connected (${d.phone || sid})!`);
          this.openModal(type === "dealer" ? "dealerWa" : "subDealerWa", id);
        } else if (d && d.qrDataUrl && box) {
          box.innerHTML = `<img src="${d.qrDataUrl}" alt="Live WhatsApp QR" style="width:210px;height:210px;border-radius:6px;background:#fff;padding:6px;border:1px solid #e2e8f0;" />`;
          toast("Live Ubuntu WhatsApp QR loaded — apne phone ke WhatsApp > Linked Devices se scan karein!");
        } else {
          toast(d && d.error ? d.error : "Ubuntu WhatsApp Gateway offline (Windows PC demo mode)", "warning");
        }
      } catch (err) {
        toast("Ubuntu WhatsApp Gateway connect failed: " + err.message, "warning");
      }
    },
    checkOnuSignal(onuId) {
      const u = state.onus.find(x => x.id === onuId);
      if (!u) return;
      if (u.status === "Online") {
        u.rxDbm = Number((u.rxDbm + (Math.random() - 0.5) * 0.4).toFixed(1));
      }
      renderMain();
      toast(`Live Rx Signal for ${u.serial}: ${u.rxDbm} dBm`);
    },
    rebootOnu(onuId) {
      const u = state.onus.find(x => x.id === onuId);
      logActivity("OLT & ONU", `Sent remote reboot command to ONU ${u ? u.serial : onuId}`);
      toast(`Remote reboot command sent to ${u ? u.serial : onuId}`, "warning");
    },
    scanNewOnus() {
      const sn = "HWTC" + Math.random().toString(16).slice(2, 10).toUpperCase();
      state.unconfiguredOnus.unshift({ id: "UNCFG-" + Date.now(), serial: sn, olt: state.olts[0].name, ponPort: "0/1/3", rxDbm: -18.7, model: "EG8145V5", discoveredAt: nowStr() });
      renderSidebar(); renderMain();
      toast(`Discovered new unconfigured ONU: ${sn}`);
    },
    refreshTraffic() {
      if (window.AIRNOVA_NET_VIEWS) window.AIRNOVA_NET_VIEWS.drawLiveTrafficChart();
      toast("Live traffic sample updated");
    },
    pingAllDevices() {
      logActivity("Monitoring", `Pinged ${state.nasList.length} NAS + ${state.olts.length} OLT devices (100% Reachable)`);
      toast(`All ${state.nasList.length} NAS & ${state.olts.length} OLTs reachable (avg 3.4ms)`);
    },
    // Super Admin ONLY: Copy / Move Users (Dealer <-> Sub-Dealer & Panel <-> Panel)
    openCopyMoveModal(singleId) {
      if (state.role !== "admin") {
        toast("Sirf Super Admin ko User Copy / Move ki permission hai!", "error");
        return;
      }
      let ids = [];
      if (singleId !== null && singleId !== undefined) {
        ids = [Number(singleId)];
      } else {
        const scopedSet = new Set(getScopedCustomers().map(c => c.id));
        ids = Array.from(state.selectedIds || []).filter(id => scopedSet.has(id));
      }
      if (!ids.length) {
        toast("Pehle checkboxes se kam az kam 1 customer select karein", "warning");
        return;
      }
      openModal("copyMoveCustomers", ids);
    },
    submitCopyMoveCustomers(e, idsCsv) {
      e.preventDefault();
      if (state.role !== "admin") {
        toast("Sirf Super Admin ko User Copy / Move ki permission hai!", "error");
        closeModal();
        return;
      }
      const ids = String(idsCsv || "").split(",").map(x => Number(x)).filter(Boolean);
      const modeRadio = document.querySelector('input[name="cmAction"]:checked');
      const actionMode = modeRadio ? modeRadio.value : "move";
      const targetOwner = (document.getElementById("cmTargetOwner").value || "").trim();
      const targetPanel = (document.getElementById("cmTargetPanel").value || "").trim();
      const suffix = (document.getElementById("cmSuffix").value || "").trim();

      if (!targetOwner && !targetPanel) {
        toast("Target Dealer/Sub-Dealer ya Target ISP Panel select karein", "warning");
        return;
      }

      const normPanel = (p) => String(p || "Local RADIUS").trim().toLowerCase();
      const existsInPanel = (uname, panel, ignoreId) => (state.customers || []).some(x =>
        x.id !== ignoreId &&
        String(x.username || "").trim().toLowerCase() === String(uname || "").trim().toLowerCase() &&
        normPanel(x.panelName) === normPanel(panel)
      );

      const targets = (state.customers || []).filter(c => ids.includes(c.id));
      let done = 0;
      let skipped = 0;
      let lastAffectedId = null;

      targets.forEach(c => {
        const origPanel = c.panelName || "Local RADIUS";
        const origOwner = c.subDealer || "Direct (Main Dealer)";
        const destPanel = targetPanel || origPanel;
        const destOwner = targetOwner || origOwner;
        const samePanel = normPanel(destPanel) === normPanel(origPanel);

        if (actionMode === "move") {
          if (samePanel && destOwner === origOwner) { skipped++; return; }
          if (!samePanel && existsInPanel(c.username, destPanel, c.id)) {
            skipped++;
            return;
          }
          c.panelName = destPanel;
          c.subDealer = destOwner;
          c.activity = c.activity || [];
          c.activity.unshift({
            date: nowStr(),
            by: actorName(),
            action: `Moved user: [${origOwner} / ${origPanel}] → [${destOwner} / ${destPanel}]`
          });
          lastAffectedId = c.id;
          done++;
        } else {
          // Copy mode
          let newUsername = c.username;
          if (samePanel) {
            if (suffix) {
              newUsername = `${c.username}${suffix}`;
            } else {
              // Auto-generate unique username for same-panel Dealer<->Sub-Dealer copy
              let n = 2;
              while (existsInPanel(`${c.username}_${n}`, destPanel, -1)) n++;
              newUsername = `${c.username}_${n}`;
            }
          }
          if (existsInPanel(newUsername, destPanel, -1)) {
            skipped++;
            return;
          }

          const newId = Math.max(0, ...(state.customers || []).map(x => x.id)) + 1;
          const clone = JSON.parse(JSON.stringify(c));
          clone.id = newId;
          clone.username = newUsername;
          clone.panelName = destPanel;
          clone.subDealer = destOwner;
          clone.networkStatus = "Offline";
          clone.framedIp = "-";
          clone.createdAt = nowStr();
          clone.sessions = [];
          clone.activity = [{
            date: nowStr(),
            by: actorName(),
            action: `Copied from ${c.username} [${origOwner} / ${origPanel}] → [${destOwner} / ${destPanel}]`
          }];
          state.customers.unshift(clone);
          lastAffectedId = newId;
          done++;
        }
      });

      state.selectedIds.clear();
      if (done > 0) {
        logActivity("Super Admin Copy/Move", `${actionMode.toUpperCase()} ${done} customer(s) -> Owner: ${targetOwner || "Same"}, Panel: ${targetPanel || "Same"}`);
        saveState();
      }
      closeModal();
      if (done === 1 && lastAffectedId && state.view === "profile") {
        state.selectedCustomerId = lastAffectedId;
      }
      renderHeader();
      renderSidebar();
      renderMain();
      if (done === 0 && skipped > 0) {
        toast(`Koi user ${actionMode} nahi hua (${skipped} skipped — target panel mai yeh username pehle se maujood hai ya same target hai)`, "warning");
      } else {
        toast(`${done} user(s) successfully ${actionMode === "copy" ? "copied" : "moved"}!` + (skipped ? ` (${skipped} skipped due to same-panel duplicate)` : ""));
      }
    },
    // WhatsApp Automation: Expiry Reminders (7d/3d/1d/Expired), Welcome, Broadcast, Delivery Report & Public Notes
    async dispatchWhatsAppMessage(type, cust, overrideMsg) {
      const nv = window.AIRNOVA_NET_VIEWS;
      if (!nv || !cust || !cust.mobile) return { ok: false, status: "FAILED", detail: "No mobile number" };
      const wa = nv.ensureWaAutomation(state);
      const tplKey = type === "7d" ? "d7" : (type === "3d" ? "d3" : (type === "1d" ? "d1" : type));
      const rawTpl = overrideMsg || (wa.templates && wa.templates[tplKey]) || "";
      const text = nv.formatWaMessage(rawTpl, cust, state);

      const entry = {
        id: "WA-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        time: nowStr(),
        type: String(type || "msg").toLowerCase(),
        customer: cust.name || cust.username || "Customer",
        username: cust.username || "",
        phone: cust.mobile,
        message: text,
        status: "QUEUED",
        detail: "Pending dispatch"
      };
      state.waDeliveryLogs.unshift(entry);
      if (state.waDeliveryLogs.length > 300) state.waDeliveryLogs.length = 300;

      if (window.AIRNOVA_PHP_SESSION) {
        try {
          const res = await fetch("api/whatsapp.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({
              action: "send",
              sessionId: wa.sessionId || "superadmin",
              phone: cust.mobile,
              message: text
            })
          });
          const d = await res.json();
          if (d && d.ok && d.sent) {
            entry.status = "DELIVERED";
            entry.detail = `Sent via Ubuntu WA Gateway (${d.to || cust.mobile})`;
          } else if (d && d.mode === "demo") {
            entry.status = "QUEUED";
            entry.detail = "Logged locally (Ubuntu WA Gateway offline)";
          } else {
            entry.status = "FAILED";
            entry.detail = (d && d.error) ? d.error : "Gateway rejected";
          }
        } catch (err) {
          entry.status = "FAILED";
          entry.detail = err.message || "Network error";
        }
      } else {
        entry.status = "QUEUED";
        entry.detail = "Offline demo mode (logged in Delivery Report)";
      }
      saveState();
      if (state.view === "whatsappAutomation") renderMain();
      return entry;
    },
    saveWaAutomation(e) {
      e.preventDefault();
      const wa = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      const gv = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
      const gc = (id) => !!(document.getElementById(id) && document.getElementById(id).checked);
      wa.gatewayUrl = gv("waAutoUrl") || "http://127.0.0.1:3099/send";
      wa.sessionId = gv("waAutoSession") || "superadmin";
      wa.supportPhone = gv("waAutoSupport") || "0300-1110001";
      wa.sendTime = gv("waAutoTime") || "10:00";
      wa.enabled = gc("waAutoEn");
      wa.sendWelcome = gc("waAutoWelcome");
      wa.send7d = gc("waAuto7d");
      wa.send3d = gc("waAuto3d");
      wa.send1d = gc("waAuto1d");
      wa.sendExpired = gc("waAutoExp");
      wa.templates = {
        welcome: document.getElementById("waTplWelcome").value,
        d7: document.getElementById("waTpl7d").value,
        d3: document.getElementById("waTpl3d").value,
        d1: document.getElementById("waTpl1d").value,
        expired: document.getElementById("waTplExp").value
      };
      logActivity("WhatsApp Automation", "Updated WhatsApp expiry schedule & custom message templates");
      saveState();
      renderMain();
      toast("WhatsApp API settings & custom templates saved!");
    },
    resetWaTemplates() {
      const nv = window.AIRNOVA_NET_VIEWS;
      const wa = nv.ensureWaAutomation(state);
      wa.templates = Object.assign({}, nv.DEFAULT_WA_TEMPLATES);
      saveState();
      renderMain();
      toast("Default WhatsApp templates restored");
    },
    async testWaAutomation() {
      const wa = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      const phone = wa.supportPhone || "0300-1110001";
      const sample = { name: "ٹیسٹ کسٹمر", username: "test_user", password: "demo1234", pkg: "DIS-25Mb-Pro", expiry: "08 JAN 2027 12:00", panelName: "Local RADIUS", mobile: phone };
      const res = await this.dispatchWhatsAppMessage("welcome", sample);
      toast(`Test WhatsApp (${phone}): ${res.status} — ${res.detail}`, res.status === "FAILED" ? "warning" : "");
    },
    fillWaTestTemplate(key) {
      const nv = window.AIRNOVA_NET_VIEWS;
      const wa = nv.ensureWaAutomation(state);
      const box = document.getElementById("waTestMsg");
      if (!box) return;
      const brand = (state.brand && state.brand.name) ? state.brand.name : "AirNova ISP";
      if (key === "custom") {
        box.value = `السلام علیکم! یہ ${brand} کی طرف سے واٹس ایپ API کا ٹیسٹ میسج ہے۔ اگر آپ کو یہ میسج موصول ہو گیا ہے تو آپ کا واٹس ایپ سسٹم بالکل درست کام کر رہا ہے۔ شکریہ!`;
        return;
      }
      const sample = {
        name: "ٹیسٹ کسٹمر",
        username: "test_user",
        password: "demo1234",
        pkg: "25 Mbps Fiber",
        expiry: "09 JAN 2027 12:00",
        panelName: "Local RADIUS"
      };
      const raw = (wa.templates && wa.templates[key]) || nv.DEFAULT_WA_TEMPLATES[key] || "";
      box.value = nv.formatWaMessage(raw, sample, state);
    },
    async sendCustomWaTest(e) {
      e.preventDefault();
      const phoneEl = document.getElementById("waTestPhone");
      const msgEl = document.getElementById("waTestMsg");
      const tplEl = document.getElementById("waTestTpl");
      const resEl = document.getElementById("waTestResult");
      const btn = document.getElementById("waTestSendBtn");
      const phone = phoneEl ? phoneEl.value.trim() : "";
      const msg = msgEl ? msgEl.value.trim() : "";
      const tplKey = (tplEl && tplEl.value) || "test";
      if (!phone || !msg) {
        toast("برائے مہربانی موبائل نمبر اور میسج دونوں درج کریں", "warning");
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = "⏳ بھیجا جا رہا ہے..."; }
      if (resEl) { resEl.style.color = "#1d4ed8"; resEl.textContent = "⏳ واٹس ایپ میسج بھیجا جا رہا ہے..."; }
      const sample = { name: "Test Message", username: "test", mobile: phone };
      const res = await this.dispatchWhatsAppMessage(tplKey === "custom" ? "test" : tplKey, sample, msg);
      // Re-fetch elements since dispatchWhatsAppMessage may re-render the page
      const resElAfter = document.getElementById("waTestResult");
      const phoneAfter = document.getElementById("waTestPhone");
      const msgAfter = document.getElementById("waTestMsg");
      if (phoneAfter) phoneAfter.value = phone;
      if (msgAfter) msgAfter.value = msg;
      if (resElAfter) {
        if (res.status === "DELIVERED") {
          resElAfter.style.color = "#15803d";
          resElAfter.textContent = `✅ کامیابی! ٹیسٹ میسج (${phone}) پر بھیج دیا گیا ہے۔`;
        } else if (res.status === "QUEUED") {
          resElAfter.style.color = "#b45309";
          resElAfter.textContent = `⚠ گیٹ وے آف لائن ہے: ${res.detail}`;
        } else {
          resElAfter.style.color = "#b91c1c";
          resElAfter.textContent = `❌ میسج نہیں جا سکا (${phone}): ${res.detail}`;
        }
      }
      toast(`Test WhatsApp (${phone}): ${res.status} — ${res.detail}`, res.status === "FAILED" ? "warning" : "");
    },
    async runWaExpiryRemindersNow() {
      const wa = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      if (!wa.enabled) { toast("Auto WhatsApp disabled hai — pehle enable karein", "warning"); return; }
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const DAY_MS = 24 * 60 * 60 * 1000;
      let count = 0;
      const list = (state.customers || []).filter(c => c.profileStatus !== "REGISTERED" && c.mobile);
      for (const c of list) {
        const expMs = parseExpiryMs(c.expiry);
        if (expMs === null) continue;
        const expDay = new Date(expMs);
        const expStart = new Date(expDay.getFullYear(), expDay.getMonth(), expDay.getDate()).getTime();
        const diffDays = Math.round((expStart - todayStart) / DAY_MS);
        let matchType = null;
        if (diffDays === 7 && wa.send7d) matchType = "7d";
        else if (diffDays === 3 && wa.send3d) matchType = "3d";
        else if (diffDays === 1 && wa.send1d) matchType = "1d";
        else if (diffDays === 0 && wa.sendExpired) matchType = "expired";
        if (matchType) {
          await this.dispatchWhatsAppMessage(matchType, c);
          count++;
        }
      }
      renderMain();
      toast(count > 0 ? `${count} WhatsApp expiry reminder(s) processed & logged in Delivery Report!` : "Aaj 7d / 3d / 1d / Expiry Day ke criteria me koi customer match nahi hua", count > 0 ? "" : "warning");
    },
    addPublicNote(e) {
      e.preventDefault();
      window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      const title = (document.getElementById("pnTitle").value || "").trim();
      const body = (document.getElementById("pnBody").value || "").trim();
      const audience = document.getElementById("pnAudience").value;
      const pinned = !!(document.getElementById("pnPinned") && document.getElementById("pnPinned").checked);
      if (!title || !body) return;
      state.publicNotes.unshift({
        id: "NOTE-" + Date.now(),
        title,
        body,
        audience,
        pinned,
        createdAt: nowStr(),
        by: actorName()
      });
      logActivity("Public Notes", `Published public note: ${title}`);
      saveState();
      renderMain();
      toast("Public Note publish ho gaya!");
    },
    togglePinPublicNote(id) {
      const n = (state.publicNotes || []).find(x => x.id === id);
      if (!n) return;
      n.pinned = !n.pinned;
      saveState();
      renderMain();
    },
    deletePublicNote(id) {
      if (!confirm("Delete this public note?")) return;
      state.publicNotes = (state.publicNotes || []).filter(x => x.id !== id);
      saveState();
      renderMain();
      toast("Public note deleted", "warning");
    },
    async sendWaBroadcast(e) {
      e.preventDefault();
      const target = document.getElementById("waBcTarget").value;
      const scope = document.getElementById("waBcScope").value;
      const msg = (document.getElementById("waBcMsg").value || "").trim();
      if (!msg) return;
      let list = (state.customers || []).filter(c => !!c.mobile);
      if (target === "active") list = list.filter(c => c.profileStatus === "ACTIVE");
      else if (target === "all") list = list.filter(c => c.profileStatus !== "REGISTERED");
      else if (target === "expired") list = list.filter(c => c.profileStatus === "EXPIRED");
      else if (target === "soon") list = list.filter(c => c.profileStatus === "ACTIVE" && c.expirySoon);
      else if (target === "pending") list = list.filter(c => c.profileStatus === "REGISTERED");

      if (scope.startsWith("panel:")) {
        const pn = scope.slice(6).toLowerCase();
        list = list.filter(c => String(c.panelName || "Local RADIUS").toLowerCase() === pn);
      } else if (scope.startsWith("city:")) {
        const ct = scope.slice(5).toLowerCase();
        list = list.filter(c => String(c.city || "").toLowerCase() === ct);
      }
      if (!list.length) { toast("Selected filter me koi customer nahi mila", "warning"); return; }
      for (const c of list) {
        await this.dispatchWhatsAppMessage("broadcast", c, msg);
      }
      logActivity("WhatsApp Broadcast", `Sent public notice broadcast to ${list.length} customer(s)`);
      renderMain();
      toast(`WhatsApp broadcast ${list.length} customer(s) ko dispatch ho gaya — Delivery Report check karein!`);
    },
    setWaLogFilter(val) {
      window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      state.waUi.logFilter = val;
      renderMain();
    },
    exportWaDeliveryCsv() {
      const logs = state.waDeliveryLogs || [];
      if (!logs.length) { toast("Export ke liye koi delivery record nahi hai", "warning"); return; }
      const hdr = ["Time", "Type", "Customer", "Username", "Mobile", "Status", "Detail", "Message"];
      const csv = [hdr.join(","), ...logs.map(l => [
        `"${l.time}"`, l.type, `"${(l.customer || "").replace(/"/g, '""')}"`, l.username || "", l.phone || "", l.status, `"${(l.detail || "").replace(/"/g, '""')}"`, `"${(l.message || "").replace(/"/g, '""').replace(/\n/g, ' ')}"`
      ].join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `whatsapp_delivery_report_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      toast(`Exported ${logs.length} WhatsApp delivery records to CSV`);
    },
    clearWaDeliveryLogs() {
      if (!confirm("Clear all WhatsApp delivery report logs?")) return;
      state.waDeliveryLogs = [];
      saveState();
      renderMain();
      toast("WhatsApp delivery logs cleared", "warning");
    },
    _waQrPollTimer: null,
    changeWaAutoSession(sid) {
      const wa = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      wa.sessionId = sid || "superadmin";
      wa.connected = false;
      wa.connectedPhone = "";
      wa.qrDataUrl = null;
      if (this._waQrPollTimer) { clearInterval(this._waQrPollTimer); this._waQrPollTimer = null; }
      saveState();
      renderMain();
      this.checkWaAutoStatus(true);
    },
    async connectWaAutoQr() {
      const wa = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      const sid = wa.sessionId || "superadmin";
      const box = document.getElementById("waAutoQrBox");
      if (box) box.innerHTML = `<div style="padding:20px;color:#2563eb;font-weight:600;">⏳ Live QR Code generate ho raha hai...</div>`;
      try {
        const res = await fetch(`api/whatsapp.php?action=connect&session=${encodeURIComponent(sid)}`, {
          method: "POST",
          credentials: "same-origin"
        });
        const d = await res.json();
        if (d && d.status === "connected") {
          wa.connected = true;
          wa.connectedPhone = d.phone || "";
          wa.qrDataUrl = null;
          if (this._waQrPollTimer) { clearInterval(this._waQrPollTimer); this._waQrPollTimer = null; }
          saveState();
          renderMain();
          toast(`WhatsApp Connected (${d.phone || sid})!`);
          return;
        }
        if (d && d.qrDataUrl) {
          wa.connected = false;
          wa.qrDataUrl = d.qrDataUrl;
          renderMain();
          toast("Live WhatsApp QR ready — phone ke WhatsApp > Linked Devices se scan karein!");
          if (this._waQrPollTimer) clearInterval(this._waQrPollTimer);
          let tries = 0;
          this._waQrPollTimer = setInterval(() => {
            tries++;
            if (tries > 30 || state.view !== "whatsappAutomation") {
              clearInterval(this._waQrPollTimer);
              this._waQrPollTimer = null;
              return;
            }
            this.checkWaAutoStatus(true);
          }, 3000);
        } else {
          if (box) box.innerHTML = `<div style="padding:18px;color:#b91c1c;font-size:12px;">${(d && d.error) ? d.error : "Ubuntu WhatsApp Gateway offline (127.0.0.1:3099)"}</div>`;
          toast((d && d.error) ? d.error : "Ubuntu WhatsApp Gateway offline", "warning");
        }
      } catch (err) {
        if (box) box.innerHTML = `<div style="padding:18px;color:#b91c1c;font-size:12px;">Connection error: ${err.message}</div>`;
        toast("WhatsApp QR error: " + err.message, "warning");
      }
    },
    async checkWaAutoStatus(silent) {
      const wa = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      const sid = wa.sessionId || "superadmin";
      try {
        const res = await fetch(`api/whatsapp.php?action=status&session=${encodeURIComponent(sid)}`, { credentials: "same-origin" });
        const d = await res.json();
        if (d && d.status === "connected") {
          const wasOff = !wa.connected;
          wa.connected = true;
          wa.connectedPhone = d.phone || wa.connectedPhone || "";
          wa.qrDataUrl = null;
          if (this._waQrPollTimer) { clearInterval(this._waQrPollTimer); this._waQrPollTimer = null; }
          saveState();
          if (state.view === "whatsappAutomation") renderMain();
          if (wasOff || !silent) toast(`WhatsApp Connected (${wa.connectedPhone || sid})!`);
        } else if (d && d.qrDataUrl) {
          wa.connected = false;
          wa.qrDataUrl = d.qrDataUrl;
          if (state.view === "whatsappAutomation") renderMain();
        } else {
          wa.connected = false;
          if (!silent) toast(d && d.mode === "demo" ? "Ubuntu WhatsApp Gateway offline (Windows PC demo mode)" : "WhatsApp connected nahi — QR scan karein", "warning");
          if (state.view === "whatsappAutomation") renderMain();
        }
      } catch (err) {
        if (!silent) toast("Status check failed: " + err.message, "warning");
      }
    },
    async disconnectWaAutoQr() {
      const wa = window.AIRNOVA_NET_VIEWS.ensureWaAutomation(state);
      const sid = wa.sessionId || "superadmin";
      if (!confirm(`Disconnect WhatsApp session "${sid}"?`)) return;
      try {
        await fetch(`api/whatsapp.php?action=disconnect&session=${encodeURIComponent(sid)}`, { method: "POST", credentials: "same-origin" });
      } catch (_) {}
      wa.connected = false;
      wa.connectedPhone = "";
      wa.qrDataUrl = null;
      if (this._waQrPollTimer) { clearInterval(this._waQrPollTimer); this._waQrPollTimer = null; }
      saveState();
      renderMain();
      toast("WhatsApp disconnected", "warning");
    },
    // Notification Bell & Live Update Center (Super Admin + Dealer + Sub-Dealer)
    _latestVersionInfo: null,
    _hasPendingUpdate: false,
    _dismissedBuild: null,
    _setUpdateBadge(count) {
      const b = document.getElementById("anUpdateBadge");
      if (!b) return;
      const n = Number(count) || 0;
      b.textContent = String(n);
      if (n > 0) b.classList.add("has-update");
      else b.classList.remove("has-update");
    },
    async loadDefaultPostpaidPackages() {
      migratePostpaidPackages(state, true);
      saveState();
      await pushPortalStateToServer();
      renderMain();
      toast("All 10 Postpaid Packages (Starter 10 to Corporate Giga 100) loaded & saved!");
    },
    async checkForPortalUpdates(manual) {
      const CURRENT_BUILD = "2027-01-02.59";
      try {
        const res = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) {
          if (manual) toast("Update info load nahi ho saki", "warning");
          return;
        }
        const info = await res.json();
        if (!info || !info.build) return;
        this._latestVersionInfo = info;
        // If browser is already running this build, mark it seen so it never nags again
        if (info.build === CURRENT_BUILD) {
          localStorage.setItem("airnova_seen_build", CURRENT_BUILD);
          sessionStorage.removeItem("airnova_updated_build");
          this._hasPendingUpdate = false;
          this._setUpdateBadge(0);
        } else {
          const seenBuild = localStorage.getItem("airnova_seen_build") || "";
          const justUpdated = sessionStorage.getItem("airnova_updated_build") || "";
          const isNew = info.build !== seenBuild && info.build !== justUpdated && this._dismissedBuild !== info.build;
          this._hasPendingUpdate = isNew;
          this._setUpdateBadge(isNew ? 1 : 0);
        }
        // Refresh bell menu if currently open
        const menu = document.getElementById("anBellMenu");
        if (menu && menu.classList.contains("open")) {
          this.renderNotifBellMenu();
        }
        if (manual) {
          if (this._hasPendingUpdate) {
            toast(`New update v${info.version} ready! Bell menu se Update Now karein.`, "info");
          } else {
            toast(`Portal up to date hai (v${info.version})`, "success");
          }
        }
      } catch (_) {
        if (manual) toast("Offline mode: version.json check unavailable", "warning");
      }
    },
    toggleNotifBell(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      const menu = document.getElementById("anBellMenu");
      if (!menu) return;
      const opening = !menu.classList.contains("open");
      if (opening) {
        this.renderNotifBellMenu();
        menu.classList.add("open");
        if (!this._latestVersionInfo) {
          this.checkForPortalUpdates(false);
        }
      } else {
        menu.classList.remove("open");
      }
    },
    closeNotifBell() {
      const menu = document.getElementById("anBellMenu");
      if (menu) menu.classList.remove("open");
    },
    renderNotifBellMenu() {
      const menu = document.getElementById("anBellMenu");
      if (!menu) return;
      const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
      const info = this._latestVersionInfo;
      const items = info && Array.isArray(info.changes) ? info.changes : [];
      const hasUpd = !!this._hasPendingUpdate;
      const notes = (state.publicNotes || []).filter(n => n.active !== false).slice(0, 4);
      menu.innerHTML = `
        <div class="an-bell-head">
          <div>
            <div style="font-size:13.5px;font-weight:800;">🔔 Notifications & Updates</div>
            <div style="font-size:11px;opacity:0.88;">${info ? `Current Version v${esc(info.version || "2.6.6")} • ${esc(info.released_at || "")}` : "AirNova ISP Portal"}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" onclick="AN.checkForPortalUpdates(true)" class="btn btn-xs" style="background:rgba(255,255,255,0.18);color:#fff;border:1px solid rgba(255,255,255,0.28);">↻ Check</button>
            <button type="button" onclick="AN.closeNotifBell()" style="border:none;background:rgba(255,255,255,0.18);color:#fff;width:24px;height:24px;border-radius:6px;cursor:pointer;font-weight:700;">✕</button>
          </div>
        </div>
        <div class="an-bell-body">
          <div class="an-bell-section ${hasUpd ? "is-new" : ""}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <strong style="font-size:12.5px;color:${hasUpd ? "#1d4ed8" : "#0f172a"};">${hasUpd ? "✨ New Portal Update Ready!" : "✅ Portal Up to Date"}</strong>
              ${info ? `<span class="badge ${hasUpd ? "badge-active" : "badge-offline"}" style="font-size:10px;">v${esc(info.version)}</span>` : ""}
            </div>
            ${items.length ? `
              <ul class="an-update-list" style="margin:4px 0 8px;">
                ${items.map(ch => `<li>${esc(ch)}</li>`).join("")}
              </ul>
            ` : `<div style="font-size:12px;color:#64748b;">Koi nayi update pending nahi hai.</div>`}
            ${hasUpd ? `
              <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:8px;">
                <button type="button" onclick="AN.dismissPortalUpdate()" class="btn btn-xs btn-outline">Mark Read</button>
                <button type="button" onclick="AN.applyPortalUpdate()" class="btn btn-xs btn-primary">↻ Update Now</button>
              </div>
            ` : ""}
          </div>
          ${notes.length ? `
            <div class="an-bell-section">
              <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;">📢 Public Notices (${notes.length})</div>
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${notes.map(n => `
                  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:7px 9px;">
                    <div style="font-size:12px;font-weight:700;color:#0f172a;">${esc(n.title || "Notice")}</div>
                    <div style="font-size:11.5px;color:#475569;margin-top:2px;">${esc(n.body || "")}</div>
                  </div>
                `).join("")}
              </div>
            </div>
          ` : ""}
        </div>
      `;
    },
    dismissPortalUpdate() {
      if (this._latestVersionInfo && this._latestVersionInfo.build) {
        this._dismissedBuild = this._latestVersionInfo.build;
        localStorage.setItem("airnova_seen_build", this._latestVersionInfo.build);
      }
      this._hasPendingUpdate = false;
      this._setUpdateBadge(0);
      this.renderNotifBellMenu();
    },
    async applyPortalUpdate() {
      const build = (this._latestVersionInfo && this._latestVersionInfo.build) ? this._latestVersionInfo.build : "";
      if (build) {
        localStorage.setItem("airnova_seen_build", build);
        sessionStorage.setItem("airnova_updated_build", build);
      }
      this._hasPendingUpdate = false;
      this._setUpdateBadge(0);
      this.closeNotifBell();
      const loader = document.getElementById("anPageLoader");
      if (loader) loader.classList.remove("hidden");
      try {
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
      } catch (_) {}
      const base = window.location.pathname || "index.php";
      window.location.replace(`${base}?v=${encodeURIComponent(build || "latest")}&u=${Date.now()}`);
    },
    // Internal hooks used by js/accounts_db.js (PHP mode DB persistence)
    _getState() { return state; },
    _rerender() { renderHeader(); renderSidebar(); renderMain(); },
    _toast(msg, type) { toast(msg, type); },
    _closeModal() { closeModal(); }
  };

  // Slow-internet top progress bar on fetch calls
  (function installFetchLoader() {
    if (!window.fetch || window._anFetchWrapped) return;
    window._anFetchWrapped = true;
    const origFetch = window.fetch.bind(window);
    let inflight = 0;
    let showTimer = null;
    const setBar = (active, pct) => {
      const bar = document.getElementById("anTopLoader");
      if (!bar) return;
      if (active) {
        bar.classList.add("active");
        bar.style.width = pct + "%";
      } else {
        bar.style.width = "100%";
        setTimeout(() => { bar.classList.remove("active"); bar.style.width = "0%"; }, 220);
      }
    };
    window.fetch = function(...args) {
      inflight++;
      if (inflight === 1) {
        showTimer = setTimeout(() => { if (inflight > 0) setBar(true, 68); }, 180);
      }
      return origFetch(...args).finally(() => {
        inflight = Math.max(0, inflight - 1);
        if (inflight === 0) {
          if (showTimer) { clearTimeout(showTimer); showTimer = null; }
          setBar(false, 100);
        }
      });
    };
  })();

  document.addEventListener("DOMContentLoaded", () => {
    const ov = document.getElementById("modalOverlay");
    if (ov) ov.addEventListener("click", (e) => { if (e.target === ov) closeModal(); });
    document.addEventListener("click", (e) => {
      const m = document.getElementById("headerPanelMenu");
      if (m) m.classList.remove("open");
      const bw = document.getElementById("anBellWrap");
      const bm = document.getElementById("anBellMenu");
      if (bm && bm.classList.contains("open") && (!bw || !bw.contains(e.target))) {
        bm.classList.remove("open");
      }
    });
    renderHeader();
    renderSidebar();
    renderMain();
    const loader = document.getElementById("anPageLoader");
    if (loader) setTimeout(() => loader.classList.add("hidden"), 120);
    if (window.AIRNOVA_PHP_SESSION) {
      syncPortalStateFromServer(true);
      setInterval(() => syncPortalStateFromServer(false), 10000);
    }
    if (window.AIRNOVA_PHP_SESSION && window.AN && window.AN.refreshChromePanelStatus) {
      window.AN.refreshChromePanelStatus(true);
      setInterval(() => window.AN.refreshChromePanelStatus(true), 10000);
    }
    if (window.AN && window.AN.checkForPortalUpdates) {
      setTimeout(() => window.AN.checkForPortalUpdates(false), 1800);
      setInterval(() => window.AN.checkForPortalUpdates(false), 30000);
    }
  });
})();
