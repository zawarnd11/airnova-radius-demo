/* AirNova ISP — Area Management (City/Area/Sub-Area), Dealer/Sub-Dealer Permissions & Package Rate Assignment, Pakistan CNIC/Mobile Masking */
(function () {
  "use strict";

  const DEFAULT_AREAS = {
    cities: [
      { id: 1, name: "Rawalpindi", code: "RWP" },
      { id: 2, name: "Islamabad", code: "ISB" },
      { id: 3, name: "Karachi", code: "KHI" },
      { id: 4, name: "Lahore", code: "LHR" },
      { id: 5, name: "Peshawar", code: "PEW" }
    ],
    areas: [
      { id: 1, cityId: 1, name: "AMMAR PURA" },
      { id: 2, cityId: 1, name: "Satellite Town" },
      { id: 3, cityId: 1, name: "Bahria Town" },
      { id: 4, cityId: 1, name: "Saddar" },
      { id: 5, cityId: 2, name: "Tarnol" },
      { id: 6, cityId: 2, name: "F-10" },
      { id: 7, cityId: 2, name: "G-11" },
      { id: 8, cityId: 3, name: "Garden" },
      { id: 9, cityId: 3, name: "Clifton" },
      { id: 10, cityId: 4, name: "Gulberg" },
      { id: 11, cityId: 5, name: "Hayatabad" }
    ],
    subAreas: [
      { id: 1, areaId: 1, name: "Sector 1" },
      { id: 2, areaId: 1, name: "Sector 2" },
      { id: 3, areaId: 1, name: "Main Bazar" },
      { id: 4, areaId: 2, name: "Block A" },
      { id: 5, areaId: 2, name: "Block B" },
      { id: 6, areaId: 3, name: "Phase 1" },
      { id: 7, areaId: 3, name: "Phase 4" },
      { id: 8, areaId: 4, name: "Bank Road" },
      { id: 9, areaId: 5, name: "Main GT Road" },
      { id: 10, areaId: 6, name: "F-10 Markaz" },
      { id: 11, areaId: 7, name: "G-11/3" },
      { id: 12, areaId: 8, name: "Garden Sub-Area" },
      { id: 13, areaId: 8, name: "Garden East" },
      { id: 14, areaId: 9, name: "Block 5" },
      { id: 15, areaId: 10, name: "Liberty" },
      { id: 16, areaId: 11, name: "Phase 2" }
    ]
  };

  const PERMISSION_DEFS = [
    { key: "canCreateCustomer", label: "Create New Customer", group: "Customers" },
    { key: "canEditCustomer", label: "Edit Customer Profile", group: "Customers" },
    { key: "canDeleteCustomer", label: "Delete Customer (User Delete)", group: "Customers" },
    { key: "canChangeCustomerPass", label: "Change Customer Password", group: "Customers" },
    { key: "canActivateDeactivate", label: "Activate / Deactivate Customer", group: "Customers" },
    { key: "canDisconnectCoa", label: "RADIUS CoA Disconnect", group: "Network" },
    { key: "canRecharge", label: "Recharge / Renew Package", group: "Billing" },
    { key: "canChangePackage", label: "Change Customer Package", group: "Billing" },
    { key: "canViewPassword", label: "Show Customer Passwords", group: "Security" },
    { key: "canCreateSubDealer", label: "Create / Manage Sub-Dealers", group: "Resellers" },
    { key: "canTransferBalance", label: "Transfer Wallet Balance", group: "Billing" },
    { key: "canManageAreas", label: "Manage Cities / Areas / Sub-Areas", group: "Areas" }
  ];

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  const DEFAULT_IPTV_PACKAGES = [
    { id: 1, name: "IPTV Basic (150+ PK/IN Channels)", bouquetId: "BQ-BASIC", screens: 1, price: 300 },
    { id: 2, name: "IPTV Sports + Live HD (500+ Channels)", bouquetId: "BQ-SPORTS", screens: 2, price: 500 },
    { id: 3, name: "IPTV Family Full Pack (800+ Channels + VOD)", bouquetId: "BQ-FAMILY", screens: 3, price: 750 },
    { id: 4, name: "IPTV Premium 4K + VOD (1200+ Channels)", bouquetId: "BQ-4K-VIP", screens: 4, price: 1000 },
    { id: 5, name: "IPTV Movies & Series VOD Only", bouquetId: "BQ-VOD", screens: 2, price: 400 }
  ];

  const ISP_PLUGIN_PRESETS = [
    { key: "transworld_tes", label: "Transworld Home (TES / Softech UK)", url: "https://isp.tes.com.pk/", category: "FTTH / RADIUS Reseller" },
    { key: "nbb_partner", label: "National Broadband (NBB Partner)", url: "https://partner.nationalbroadband.pk/site/login", category: "Broadband Partner" },
    { key: "nayatel_crm", label: "Nayatel Partner / CRM", url: "https://crm.nayatel.com/", category: "FTTH / Fiber ISP" },
    { key: "stormfiber_partner", label: "StormFiber Partner Portal", url: "https://partner.stormfiber.com/", category: "FTTH / Fiber ISP" },
    { key: "ptcl_flash", label: "PTCL Flash Fiber / Dealer", url: "https://ptcl.com.pk/", category: "Telco / FTTH" },
    { key: "optix_isp", label: "Optix / FiberLink Portal", url: "https://portal.optix.pk/", category: "Fiber ISP" },
    { key: "custom_isp", label: "Custom ISP / RADIUS Panel", url: "", category: "Custom Plugin" }
  ];

  const DEFAULT_ISP_PANELS = [
    { id: 1, name: "Transworld Home (TES)", plugin: "transworld_tes", url: "https://isp.tes.com.pk/", username: "", status: "Active", pinnedHeader: true, notes: "Softech Technologies UK — Transworld Reseller Portal" },
    { id: 2, name: "National Broadband (NBB)", plugin: "nbb_partner", url: "https://partner.nationalbroadband.pk/site/login", username: "", status: "Active", pinnedHeader: true, notes: "National Broadband Partner Login Panel" },
    { id: 3, name: "Nayatel Partner", plugin: "nayatel_crm", url: "https://crm.nayatel.com/", username: "", status: "Active", pinnedHeader: true, notes: "Nayatel CRM / Reseller Plugin" },
    { id: 4, name: "StormFiber Partner", plugin: "stormfiber_partner", url: "https://partner.stormfiber.com/", username: "", status: "Active", pinnedHeader: false, notes: "StormFiber FTTH Partner Portal" },
    { id: 5, name: "PTCL Flash Fiber", plugin: "ptcl_flash", url: "https://ptcl.com.pk/", username: "", status: "Active", pinnedHeader: false, notes: "PTCL Dealer / Flash Fiber Portal" }
  ];

  function ensureData(state) {
    if (!state.areaManagement || !Array.isArray(state.areaManagement.cities)) {
      state.areaManagement = JSON.parse(JSON.stringify(DEFAULT_AREAS));
    }
    if (!state.accountPermissions) state.accountPermissions = {};
    if (!state.accountPackages) state.accountPackages = {};
    if (!state.accountWhatsApp) state.accountWhatsApp = {};
    if (!Array.isArray(state.iptvPackages) || !state.iptvPackages.length) {
      state.iptvPackages = JSON.parse(JSON.stringify(DEFAULT_IPTV_PACKAGES));
    }
    if (!Array.isArray(state.ispPanels) || !state.ispPanels.length) {
      state.ispPanels = JSON.parse(JSON.stringify(DEFAULT_ISP_PANELS));
    }
    if (!state.areaTab) state.areaTab = "cities";
    return state;
  }

  function getIspPanels(state) {
    ensureData(state);
    return state.ispPanels;
  }

  function getIptvPackages(state) {
    ensureData(state);
    return state.iptvPackages;
  }

  function getWhatsApp(state, type, id) {
    ensureData(state);
    const key = type + "_" + id;
    if (!state.accountWhatsApp[key]) {
      state.accountWhatsApp[key] = {
        connected: false,
        phone: "",
        gatewayUrl: "http://127.0.0.1:3001/api/whatsapp",
        sessionToken: "WA-" + type.toUpperCase() + "-" + id + "-" + Math.floor(100000 + Math.random() * 900000),
        connectedAt: "",
        notifyExpiry: true,
        notifyRecharge: true,
        notifyWelcome: true
      };
    }
    return state.accountWhatsApp[key];
  }

  function getDefaultPerms(type) {
    const isDealer = type === "dealer";
    return {
      roleName: isDealer ? "Standard Dealer" : "Standard Sub-Dealer",
      canCreateCustomer: true,
      canEditCustomer: true,
      canDeleteCustomer: isDealer,
      canChangeCustomerPass: true,
      canActivateDeactivate: true,
      canDisconnectCoa: true,
      canRecharge: true,
      canChangePackage: true,
      canViewPassword: isDealer,
      canCreateSubDealer: isDealer,
      canTransferBalance: isDealer,
      canManageAreas: isDealer
    };
  }

  function getPerms(state, type, id) {
    ensureData(state);
    const key = type + "_" + id;
    if (!state.accountPermissions[key]) {
      state.accountPermissions[key] = getDefaultPerms(type);
    }
    return state.accountPermissions[key];
  }

  function countEnabledPerms(state, type, id) {
    const p = getPerms(state, type, id);
    return PERMISSION_DEFS.filter(d => !!p[d.key]).length;
  }

  function getPkgAssignments(state, type, id) {
    ensureData(state);
    const key = type + "_" + id;
    if (!state.accountPackages[key]) {
      const map = {};
      (state.packages || []).forEach(pkg => {
        const base = type === "dealer" ? (pkg.dealerRate || Math.round((pkg.customerRate || 2000) * 0.85)) : (pkg.subDealerRate || Math.round((pkg.customerRate || 2000) * 0.90));
        map[pkg.code] = { assigned: true, rate: base };
      });
      state.accountPackages[key] = map;
    }
    return state.accountPackages[key];
  }

  function countAssignedPkgs(state, type, id) {
    const map = getPkgAssignments(state, type, id);
    return (state.packages || []).filter(pkg => map[pkg.code] && map[pkg.code].assigned).length;
  }

  // -------------------- Pakistan CNIC & Mobile Formatters --------------------
  function formatPkCnic(inputEl) {
    if (!inputEl) return;
    let d = inputEl.value.replace(/\D/g, "").slice(0, 13);
    let out = d;
    if (d.length > 5 && d.length <= 12) out = d.slice(0, 5) + "-" + d.slice(5);
    else if (d.length > 12) out = d.slice(0, 5) + "-" + d.slice(5, 12) + "-" + d.slice(12);
    inputEl.value = out;
  }

  function formatPkMobile(inputEl) {
    if (!inputEl) return;
    let d = inputEl.value.replace(/\D/g, "").slice(0, 11);
    let out = d;
    if (d.length > 4) out = d.slice(0, 4) + "-" + d.slice(4);
    inputEl.value = out;
  }

  function isValidPkCnic(val) {
    return /^\d{5}-\d{7}-\d$/.test(String(val || "").trim());
  }

  function isValidPkMobile(val) {
    return /^03\d{2}-\d{7}$/.test(String(val || "").trim());
  }

  // -------------------- Area Helpers for Cascading Dropdowns -----------------
  function getCities(state) {
    ensureData(state);
    return state.areaManagement.cities;
  }

  function getAreasForCityName(state, cityName) {
    ensureData(state);
    const city = state.areaManagement.cities.find(c => c.name.toLowerCase() === String(cityName || "").toLowerCase());
    if (!city) return state.areaManagement.areas;
    return state.areaManagement.areas.filter(a => a.cityId === city.id);
  }

  function getSubAreasForAreaName(state, areaName) {
    ensureData(state);
    const area = state.areaManagement.areas.find(a => a.name.toLowerCase() === String(areaName || "").toLowerCase());
    if (!area) return state.areaManagement.subAreas;
    return state.areaManagement.subAreas.filter(s => s.areaId === area.id);
  }

  // -------------------- Area Management Full Page View -----------------------
  function renderAreaManagement(state) {
    ensureData(state);
    const am = state.areaManagement;
    const tab = state.areaTab || "cities";
    const cityName = (cid) => { const c = am.cities.find(x => x.id === cid); return c ? c.name : "—"; };
    const areaName = (aid) => { const a = am.areas.find(x => x.id === aid); return a ? a.name : "—"; };
    const areaCityName = (aid) => { const a = am.areas.find(x => x.id === aid); return a ? cityName(a.cityId) : "—"; };

    return `
      <section class="panel">
        <div class="panel-header">
          <h1>AREA MANAGEMENT (CITIES / AREAS / SUB-AREAS)</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button onclick="AN.setAreaTab('cities')" class="btn btn-sm ${tab === "cities" ? "btn-primary" : "btn-ghost-light"}">Cities (${am.cities.length})</button>
            <button onclick="AN.setAreaTab('areas')" class="btn btn-sm ${tab === "areas" ? "btn-primary" : "btn-ghost-light"}">Areas (${am.areas.length})</button>
            <button onclick="AN.setAreaTab('subareas')" class="btn btn-sm ${tab === "subareas" ? "btn-primary" : "btn-ghost-light"}">Sub-Areas (${am.subAreas.length})</button>
          </div>
        </div>

        <div class="panel-body">
          ${tab === "cities" ? `
            <form onsubmit="AN.addCity(event)" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;align-items:flex-end;">
              <div style="flex:1;min-width:180px;">
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:3px;">City Name *</label>
                <input id="amCityName" class="form-ctrl" placeholder="e.g. Multan" required />
              </div>
              <div style="width:130px;">
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:3px;">City Code</label>
                <input id="amCityCode" class="form-ctrl" placeholder="e.g. MUX" maxlength="6" />
              </div>
              <button type="submit" class="btn btn-primary">+ Add City</button>
            </form>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>#</th><th>City Name</th><th>Code</th><th>Areas</th><th>Sub-Areas</th><th>Action</th></tr></thead>
                <tbody>
                  ${am.cities.map((c, idx) => {
                    const aList = am.areas.filter(a => a.cityId === c.id);
                    const aIds = aList.map(a => a.id);
                    const saCount = am.subAreas.filter(s => aIds.includes(s.areaId)).length;
                    return `
                      <tr>
                        <td>${idx + 1}</td>
                        <td><strong>${esc(c.name)}</strong></td>
                        <td><code>${esc(c.code || "-")}</code></td>
                        <td><span class="badge badge-info">${aList.length} Areas</span></td>
                        <td>${saCount} Sub-Areas</td>
                        <td>
                          <div style="display:flex;gap:5px;">
                            <button onclick="AN.editCity(${c.id})" class="btn btn-xs btn-warning">Edit</button>
                            <button onclick="AN.deleteCity(${c.id})" class="btn btn-xs btn-danger">Delete</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          ` : ""}

          ${tab === "areas" ? `
            <form onsubmit="AN.addArea(event)" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;align-items:flex-end;">
              <div style="min-width:180px;">
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:3px;">City *</label>
                <select id="amAreaCityId" class="form-ctrl" required>
                  ${am.cities.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}
                </select>
              </div>
              <div style="flex:1;min-width:200px;">
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:3px;">Area Name *</label>
                <input id="amAreaName" class="form-ctrl" placeholder="e.g. Chaklala Scheme 3" required />
              </div>
              <button type="submit" class="btn btn-primary">+ Add Area</button>
            </form>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>#</th><th>City</th><th>Area Name</th><th>Sub-Areas</th><th>Action</th></tr></thead>
                <tbody>
                  ${am.areas.map((a, idx) => {
                    const saCount = am.subAreas.filter(s => s.areaId === a.id).length;
                    return `
                      <tr>
                        <td>${idx + 1}</td>
                        <td><span class="badge badge-info">${esc(cityName(a.cityId))}</span></td>
                        <td><strong>${esc(a.name)}</strong></td>
                        <td>${saCount} Sub-Areas</td>
                        <td>
                          <div style="display:flex;gap:5px;">
                            <button onclick="AN.editArea(${a.id})" class="btn btn-xs btn-warning">Edit</button>
                            <button onclick="AN.deleteArea(${a.id})" class="btn btn-xs btn-danger">Delete</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          ` : ""}

          ${tab === "subareas" ? `
            <form onsubmit="AN.addSubArea(event)" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;align-items:flex-end;">
              <div style="min-width:220px;">
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:3px;">City / Area *</label>
                <select id="amSubAreaAreaId" class="form-ctrl" required>
                  ${am.areas.map(a => `<option value="${a.id}">${esc(cityName(a.cityId))} — ${esc(a.name)}</option>`).join("")}
                </select>
              </div>
              <div style="flex:1;min-width:200px;">
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:3px;">Sub-Area Name *</label>
                <input id="amSubAreaName" class="form-ctrl" placeholder="e.g. Street 5 / Main Bazar" required />
              </div>
              <button type="submit" class="btn btn-primary">+ Add Sub-Area</button>
            </form>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>#</th><th>City</th><th>Area</th><th>Sub-Area Name</th><th>Action</th></tr></thead>
                <tbody>
                  ${am.subAreas.map((s, idx) => `
                    <tr>
                      <td>${idx + 1}</td>
                      <td><span class="badge badge-info">${esc(areaCityName(s.areaId))}</span></td>
                      <td>${esc(areaName(s.areaId))}</td>
                      <td><strong>${esc(s.name)}</strong></td>
                      <td>
                        <div style="display:flex;gap:5px;">
                          <button onclick="AN.editSubArea(${s.id})" class="btn btn-xs btn-warning">Edit</button>
                          <button onclick="AN.deleteSubArea(${s.id})" class="btn btn-xs btn-danger">Delete</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          ` : ""}
        </div>
      </section>
    `;
  }

  // -------------------- Permissions Role Modal -------------------------------
  function renderPermissionsModal(state, type, id) {
    const list = type === "dealer" ? (state.dealers || []) : (state.subDealers || []);
    const acc = list.find(x => String(x.id) === String(id));
    if (!acc) return "";
    const perms = getPerms(state, type, id);
    const labelType = type === "dealer" ? "Dealer" : "Sub-Dealer";

    return `
      <div class="panel-header">
        <h2>PERMISSION ROLE — ${esc(acc.name)} (${labelType})</h2>
        <button type="button" onclick="AN.closeModal()" class="btn btn-xs btn-ghost-light">✕</button>
      </div>
      <form onsubmit="AN.saveAccountPermissions(event, '${type}', '${esc(id)}')" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;background:#f8fafc;border:1px solid var(--an-border);border-radius:5px;padding:10px;">
          <div>
            <div style="font-size:11.5px;color:var(--an-muted);">Account Username: <code>${esc(acc.username)}</code></div>
            <div style="margin-top:4px;display:flex;align-items:center;gap:8px;">
              <label style="font-size:12px;font-weight:600;">Role Name:</label>
              <input id="permRoleName" class="form-ctrl" style="width:200px;padding:4px 8px;" value="${esc(perms.roleName || (labelType + ' Role'))}" />
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" onclick="AN.applyPermPreset('full')" class="btn btn-xs btn-success">Full Access</button>
            <button type="button" onclick="AN.applyPermPreset('nodelete')" class="btn btn-xs btn-warning">No Delete</button>
            <button type="button" onclick="AN.applyPermPreset('readonly')" class="btn btn-xs btn-outline">View Only</button>
          </div>
        </div>

        <div class="two-col" style="gap:8px;">
          ${PERMISSION_DEFS.map(d => {
            if (type === "subdealer" && d.key === "canCreateSubDealer") return "";
            return `
              <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--an-border);border-radius:5px;cursor:pointer;font-size:12.5px;background:#fff;">
                <input type="checkbox" class="perm-chk" data-key="${d.key}" ${perms[d.key] ? "checked" : ""} />
                <span>
                  <strong>${esc(d.label)}</strong>
                  <span style="display:block;font-size:10.5px;color:var(--an-muted);">${d.group}</span>
                </span>
              </label>
            `;
          }).join("")}
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Permissions</button>
        </div>
      </form>
    `;
  }

  // -------------------- Package Assign & Custom Rate Modal -------------------
  function renderPackageRatesModal(state, type, id, curFn) {
    const list = type === "dealer" ? (state.dealers || []) : (state.subDealers || []);
    const acc = list.find(x => String(x.id) === String(id));
    if (!acc) return "";
    const assignedMap = getPkgAssignments(state, type, id);
    const labelType = type === "dealer" ? "Dealer" : "Sub-Dealer";

    return `
      <div class="panel-header">
        <h2>PACKAGE ASSIGN & RATES — ${esc(acc.name)} (${labelType})</h2>
        <button type="button" onclick="AN.closeModal()" class="btn btn-xs btn-ghost-light">✕</button>
      </div>
      <form onsubmit="AN.saveAccountPackages(event, '${type}', '${esc(id)}')" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
          <div style="font-size:12px;color:var(--an-muted);">
            Select packages allowed for <strong>${esc(acc.name)}</strong> (<code>${esc(acc.username)}</code>) and set custom ${labelType} rate:
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" onclick="document.querySelectorAll('.pkg-assign-chk').forEach(c=>c.checked=true)" class="btn btn-xs btn-outline">Assign All</button>
            <button type="button" onclick="document.querySelectorAll('.pkg-assign-chk').forEach(c=>c.checked=false)" class="btn btn-xs btn-outline">Unassign All</button>
          </div>
        </div>

        <div class="table-wrap" style="max-height:360px;overflow:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:70px;">Assign</th>
                <th>Package</th>
                <th>Speed</th>
                <th>Customer Rate</th>
                <th>${labelType} Assigned Rate (${state.brand.currency})</th>
                <th>Profit Margin</th>
              </tr>
            </thead>
            <tbody>
              ${(state.packages || []).map(pkg => {
                const entry = assignedMap[pkg.code] || { assigned: true, rate: pkg.dealerRate || pkg.customerRate };
                const rate = Number(entry.rate || 0);
                const profit = (pkg.customerRate || 0) - rate;
                return `
                  <tr>
                    <td><input type="checkbox" class="pkg-assign-chk" data-code="${esc(pkg.code)}" ${entry.assigned ? "checked" : ""} /></td>
                    <td><strong>${esc(pkg.code)}</strong></td>
                    <td>${pkg.downMbps || 0}M / ${pkg.upMbps || 0}M</td>
                    <td>${curFn(pkg.customerRate || 0)}</td>
                    <td>
                      <input type="number" min="0" step="10" class="form-ctrl pkg-rate-inp" data-code="${esc(pkg.code)}" data-cust="${pkg.customerRate || 0}"
                             value="${rate}" style="width:120px;padding:4px 8px;"
                             oninput="AN.updatePkgMarginPreview(this)" />
                    </td>
                    <td class="pkg-margin-cell" style="font-weight:700;color:${profit >= 0 ? '#16a34a' : '#dc2645'};">${curFn(profit)}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Packages & Rates</button>
        </div>
      </form>
    `;
  }

  // -------------------- WhatsApp QR Scan Modal -------------------------------
  function buildQrSvg(seedStr) {
    let hash = 2166136261;
    const str = String(seedStr || "AIRNOVA-WA");
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const size = 21;
    const cell = 8;
    const pad = 12;
    const total = size * cell + pad * 2;
    const isFinder = (r, c) =>
      (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

    let rects = `<rect width="${total}" height="${total}" fill="#ffffff" rx="6"/>`;
    // Draw 3 finder patterns
    [[0, 0], [0, size - 7], [size - 7, 0]].forEach(([fr, fc]) => {
      const x = pad + fc * cell, y = pad + fr * cell;
      rects += `<rect x="${x}" y="${y}" width="${7 * cell}" height="${7 * cell}" fill="#0f172a" rx="2"/>`;
      rects += `<rect x="${x + cell}" y="${y + cell}" width="${5 * cell}" height="${5 * cell}" fill="#ffffff"/>`;
      rects += `<rect x="${x + 2 * cell}" y="${y + 2 * cell}" width="${3 * cell}" height="${3 * cell}" fill="#0f172a" rx="1"/>`;
    });

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFinder(r, c)) continue;
        hash = Math.imul(hash ^ (r * 31 + c * 17 + 7), 16777619);
        if ((hash >>> 0) % 2 === 0) {
          rects += `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell}" height="${cell}" fill="#0f172a"/>`;
        }
      }
    }
    // Center WhatsApp badge
    const mid = total / 2;
    rects += `<circle cx="${mid}" cy="${mid}" r="16" fill="#25d366" stroke="#ffffff" stroke-width="3"/>`;
    rects += `<text x="${mid}" y="${mid + 5}" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800" font-family="sans-serif">WA</text>`;
    return `<svg viewBox="0 0 ${total} ${total}" width="190" height="190" style="border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,0.08);">${rects}</svg>`;
  }

  function renderWhatsAppScanModal(state, type, id) {
    const list = type === "dealer" ? (state.dealers || []) : (state.subDealers || []);
    const acc = list.find(x => String(x.id) === String(id));
    if (!acc) return "";
    const wa = getWhatsApp(state, type, id);
    const labelType = type === "dealer" ? "Dealer" : "Sub-Dealer";

    return `
      <div class="panel-header">
        <h2>WHATSAPP QR SCAN — ${esc(acc.name)} (${labelType})</h2>
        <button type="button" onclick="AN.closeModal()" class="btn btn-xs btn-ghost-light">✕</button>
      </div>
      <form onsubmit="AN.saveWhatsAppConfig(event, '${type}', '${esc(id)}')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
        <div class="two-col" style="align-items:center;">
          <div style="text-align:center;padding:14px;background:#f8fafc;border:1px solid var(--an-border);border-radius:8px;">
            <div style="margin-bottom:8px;">
              ${wa.connected
                ? `<span class="badge badge-active" style="font-size:12px;">● WhatsApp Connected</span>`
                : `<span class="badge badge-warning" style="font-size:12px;">● Scan QR via WhatsApp Linked Devices</span>`}
            </div>
            <div id="waQrBox" style="display:inline-block;">${buildQrSvg(wa.sessionToken)}</div>
            <div style="font-size:11px;color:var(--an-muted);margin-top:6px;">
              Session: <code>${esc(wa.sessionToken)}</code>
              ${wa.connectedAt ? `<div>Connected: ${esc(wa.connectedAt)}</div>` : ""}
            </div>
            <div style="display:flex;justify-content:center;gap:6px;margin-top:10px;flex-wrap:wrap;">
              <button type="button" onclick="AN.loadLiveUbuntuWaQr('${type}', '${esc(id)}')" class="btn btn-xs btn-primary">📡 Live Ubuntu QR</button>
              <button type="button" onclick="AN.refreshWhatsAppQr('${type}', '${esc(id)}')" class="btn btn-xs btn-outline">↻ Refresh QR</button>
              ${wa.connected
                ? `<button type="button" onclick="AN.disconnectWhatsApp('${type}', '${esc(id)}')" class="btn btn-xs btn-danger">Disconnect WA</button>`
                : `<button type="button" onclick="AN.connectWhatsApp('${type}', '${esc(id)}')" class="btn btn-xs btn-success">✓ Mark Connected</button>`}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">WhatsApp Number (Pakistan)</label>
              <input id="waPhone" class="form-ctrl" value="${esc(wa.phone || acc.phone || "")}" placeholder="0300-1234567" maxlength="12" oninput="AN.formatPkMobile(this)" />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">WhatsApp Gateway API URL (Ubuntu Baileys :3099)</label>
              <input id="waGatewayUrl" class="form-ctrl" value="${esc(wa.gatewayUrl || "http://127.0.0.1:3099/send")}" />
            </div>
            <div style="padding:10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:6px;font-size:12px;display:flex;flex-direction:column;gap:6px;">
              <strong>Auto WhatsApp Notifications</strong>
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="waNotifWelcome" ${wa.notifyWelcome ? "checked" : ""} /> New Customer Username & Password Welcome</label>
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="waNotifRecharge" ${wa.notifyRecharge ? "checked" : ""} /> Package Recharge / Payment Receipt</label>
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="waNotifExpiry" ${wa.notifyExpiry ? "checked" : ""} /> 3-Day Expiry Reminder Alert</label>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Close</button>
          <button type="submit" class="btn btn-primary">Save WhatsApp Settings</button>
        </div>
      </form>
    `;
  }

  // -------------------- Excel / CSV Import & Export Utilities ----------------
  function parseCsvLine(line) {
    const out = [];
    let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === "," && !inQ) {
        out.push(cur.trim()); cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseExcelOrCsvFile(file, onDone, onError) {
    if (!file) return;
    const name = String(file.name || "").toLowerCase();
    const isExcel = name.endsWith(".xlsx") || name.endsWith(".xls");
    if (isExcel && window.XLSX) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const wb = window.XLSX.read(new Uint8Array(ev.target.result), { type: "array" });
          const firstSheet = wb.Sheets[wb.SheetNames[0]];
          const rows = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });
          onDone(rows.filter(r => Array.isArray(r) && r.some(c => String(c || "").trim() !== "")));
        } catch (err) {
          if (onError) onError("Excel read error: " + err.message);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (isExcel && !window.XLSX) {
      if (onError) onError("Excel library load nahi hui (offline mode). File ko Excel se 'CSV (Comma delimited)' mai Save As kar ke import karein.");
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = String(ev.target.result || "").replace(/^\uFEFF/, "");
        const lines = text.split(/\r?\n/).filter(l => l.trim() !== "");
        onDone(lines.map(parseCsvLine));
      };
      reader.readAsText(file);
    }
  }

  function downloadCsvFile(filename, rows) {
    const csv = rows.map(r => r.map(cell => {
      const s = String(cell == null ? "" : cell);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  function ensureCustomerPanels(state) {
    ensureData(state);
    if (!state.activePanel) state.activePanel = "ALL";
    const defaultBuckets = ["Transworld Home (TES)", "National Broadband (NBB)", "Local RADIUS", "Nayatel Partner"];
    (state.customers || []).forEach((c, idx) => {
      if (!c.panelName) {
        c.panelName = defaultBuckets[idx % defaultBuckets.length];
      }
    });
  }

  function getPanelStats(state, panelName) {
    ensureCustomerPanels(state);
    const list = (!panelName || panelName === "ALL")
      ? (state.customers || [])
      : (state.customers || []).filter(c => String(c.panelName || "Local RADIUS").toLowerCase() === String(panelName).toLowerCase());
    return {
      total: list.filter(x => x.profileStatus !== "REGISTERED").length,
      active: list.filter(x => x.profileStatus === "ACTIVE").length,
      online: list.filter(x => x.profileStatus !== "REGISTERED" && x.networkStatus === "Online").length,
      offline: list.filter(x => x.profileStatus !== "REGISTERED" && x.networkStatus === "Offline").length,
      expired: list.filter(x => x.profileStatus === "EXPIRED").length,
      pending: list.filter(x => x.profileStatus === "REGISTERED").length,
      disabled: list.filter(x => x.profileStatus === "DISABLED").length
    };
  }

  function renderPanelStatsBadges(st) {
    return `
      <div style="display:flex;flex-wrap:wrap;gap:4px;font-size:11px;">
        <span class="badge badge-info" title="Total Users">Total: ${st.total}</span>
        <span class="badge badge-active" title="Active">Act: ${st.active}</span>
        <span style="padding:2px 6px;border-radius:4px;background:#dcfce7;color:#15803d;font-weight:700;" title="Online">On: ${st.online}</span>
        <span style="padding:2px 6px;border-radius:4px;background:#f1f5f9;color:#475569;font-weight:700;" title="Offline">Off: ${st.offline}</span>
        <span class="badge badge-expired" title="Expired">Exp: ${st.expired}</span>
        <span class="badge badge-registered" title="Pending / Registered">Pend: ${st.pending}</span>
        ${st.disabled ? `<span class="badge badge-disabled" title="Disabled">Dis: ${st.disabled}</span>` : ""}
      </div>
    `;
  }

  const PANEL_VISUAL_PRESETS = {
    local_radius: { code: "LOC", bg: "#4f46e5", border: "#3730a3", icon: "M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" },
    transworld_tes: { code: "TES", bg: "#0284c7", border: "#0369a1", icon: "M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" },
    nbb_partner: { code: "NBB", bg: "#059669", border: "#047857", icon: "M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" },
    nayatel_crm: { code: "NYT", bg: "#dc2626", border: "#b91c1c", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
    stormfiber_partner: { code: "SF", bg: "#7c3aed", border: "#6d28d9", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
    ptcl_flash: { code: "PTCL", bg: "#15803d", border: "#166534", icon: "M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0" },
    optix_isp: { code: "OPT", bg: "#ea580c", border: "#c2410c", icon: "M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707" }
  };

  function getPanelVisual(panelName, state) {
    const raw = String(panelName || "Local RADIUS").trim();
    const low = raw.toLowerCase();
    if (!raw || low === "local radius" || low === "local") return Object.assign({ name: "Local RADIUS" }, PANEL_VISUAL_PRESETS.local_radius);
    const pObj = (state && Array.isArray(state.ispPanels))
      ? state.ispPanels.find(p => String(p.name || "").toLowerCase() === low)
      : null;
    if (pObj && pObj.plugin && PANEL_VISUAL_PRESETS[pObj.plugin]) {
      return Object.assign({ name: raw }, PANEL_VISUAL_PRESETS[pObj.plugin]);
    }
    if (low.includes("transworld") || low.includes("tes")) return Object.assign({ name: raw }, PANEL_VISUAL_PRESETS.transworld_tes);
    if (low.includes("national") || low.includes("nbb")) return Object.assign({ name: raw }, PANEL_VISUAL_PRESETS.nbb_partner);
    if (low.includes("nayatel")) return Object.assign({ name: raw }, PANEL_VISUAL_PRESETS.nayatel_crm);
    if (low.includes("storm")) return Object.assign({ name: raw }, PANEL_VISUAL_PRESETS.stormfiber_partner);
    if (low.includes("ptcl")) return Object.assign({ name: raw }, PANEL_VISUAL_PRESETS.ptcl_flash);
    if (low.includes("optix")) return Object.assign({ name: raw }, PANEL_VISUAL_PRESETS.optix_isp);
    const initials = raw.split(/\s+/).map(w => w[0]).join("").toUpperCase().slice(0, 3) || "ISP";
    const palette = ["#0f766e", "#b45309", "#1d4ed8", "#9333ea", "#be123c"];
    let hash = 0;
    for (let i = 0; i < raw.length; i++) hash = ((hash << 5) - hash) + raw.charCodeAt(i);
    const bg = palette[Math.abs(hash) % palette.length];
    return { name: raw, code: initials, bg, border: bg, icon: "M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3" };
  }

  function renderPanelLogo(panelName, state, opts) {
    const o = opts || {};
    const v = getPanelVisual(panelName, state);
    const safeName = esc(v.name).replace(/'/g, "\\'");
    const svg = `<svg width="${o.iconSize || 11}" height="${o.iconSize || 11}" fill="none" stroke="#ffffff" stroke-width="2.2" viewBox="0 0 24 24" style="flex-shrink:0;"><path stroke-linecap="round" stroke-linejoin="round" d="${v.icon}"/></svg>`;
    const style = `display:inline-flex;align-items:center;gap:4px;padding:${o.compact ? "2px 6px" : "3px 8px"};border-radius:4px;background:${v.bg};border:1px solid ${v.border};color:#ffffff;font-size:${o.compact ? "10px" : "11px"};font-weight:700;letter-spacing:0.3px;line-height:1.2;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,0.12);`;
    if (o.clickable) {
      return `<button type="button" onclick="AN.selectActivePanel('${safeName}', false)" title="Panel: ${esc(v.name)} (Click to filter this panel)" style="${style}cursor:pointer;">${svg}<span>${esc(v.code)}</span></button>`;
    }
    return `<span title="Panel: ${esc(v.name)}" style="${style}">${svg}<span>${esc(o.showFullName ? v.name : v.code)}</span></span>`;
  }

  // -------------------- Customer -> ISP Panels (Pakistan ISP Plugins + RADIUS Sync) -
  function renderNetPanels(state) {
    ensureCustomerPanels(state);
    const list = state.ispPanels || [];
    const logs = state.panelSyncLogs || [];
    const localStats = getPanelStats(state, "Local RADIUS");
    const cfg = state.panelSyncConfig || {
      autoCreate: true,
      autoActivate: true,
      autoExpire: true,
      autoPassSync: true,
      secret: "airnova-panel-sync-2026"
    };
    const webhookUrl = (window.location && window.location.origin && window.location.origin !== "null")
      ? `${window.location.origin}/api/panel_sync.php`
      : "http://127.0.0.1:8080/api/panel_sync.php";
    const presetLabel = (key) => {
      const p = ISP_PLUGIN_PRESETS.find(x => x.key === key);
      return p ? p.label : "Custom ISP Plugin";
    };

    return `
      <section class="panel">
        <div class="panel-header">
          <h1>CUSTOMER — ISP PROVIDER PANELS &amp; PER-PANEL USER STATS (${list.length})</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button onclick="AN.selectActivePanel('ALL', true)" class="btn btn-sm btn-outline">Show All on Home</button>
            <button onclick="AN.openModal('addIspPanel')" class="btn btn-sm btn-primary">+ Add Panel</button>
          </div>
        </div>
        <div class="panel-body">
          <!-- Chrome Browser Auto-Sync (Without API Key — Login Required in Google Chrome) -->
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:12px;margin-bottom:14px;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
              <div>
                <strong style="font-size:13px;color:#14532d;">Google Chrome 2-Way Auto-Sync (Without API Key — Chrome Login Lazmi)</strong>
                <div style="font-size:11.5px;color:#166534;">
                  Chrome mai <code>isp.tes.com.pk</code> ya <code>partner.nationalbroadband.pk</code> par login rahein — jese hi package activate / expire / new user banayein (ya AirNova RADIUS mai activate karein), dono aapas mai auto-sync ho jayenge. <strong>Agar Chrome mai login nahi hoga to sync kaam nahi karega.</strong>
                </div>
              </div>
              <button type="button" onclick="AN.refreshChromePanelStatus()" class="btn btn-xs btn-success">↻ Check Chrome Login Status</button>
            </div>
            <div id="chromeExtStatusBox" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;font-size:12px;">
              ${(state.chromePanelStatus && state.chromePanelStatus.length)
                ? state.chromePanelStatus.map(st => `
                    <span class="badge ${st.logged_in ? "badge-active" : "badge-danger"}">
                      ${st.logged_in ? "● Chrome Logged In:" : "● Chrome Not Logged In:"} ${esc(st.provider)}
                    </span>
                  `).join("")
                : `<span class="badge badge-warning">● Chrome Extension Waiting — Load unpacked folder: <code>chrome-extension</code></span>`}
            </div>
            <div style="font-size:11.5px;color:#334155;background:#ffffff;border:1px solid #dcfce7;border-radius:5px;padding:8px 10px;">
              <strong>Chrome Extension Install (1-Time, 10 Seconds):</strong>
              1) Chrome mai <code>chrome://extensions</code> kholein →
              2) Top-right <strong>Developer mode</strong> ON karein →
              3) <strong>Load unpacked</strong> par click kar ke apna folder <code>E:\\Training Softwar\\airnova\\Reduis\\chrome-extension</code> select karein →
              4) <code>isp.tes.com.pk</code> ya <code>partner.nationalbroadband.pk</code> par login karein!
            </div>
          </div>

          <!-- Upstream Panel -> Local RADIUS Auto-Sync Bridge Config -->
          <div style="background:#f8fafc;border:1px solid var(--an-border);border-radius:6px;padding:12px;margin-bottom:14px;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
              <div>
                <strong style="font-size:13px;color:#0f172a;">Upstream ISP Panel ↔ Local FreeRADIUS Auto-Sync Bridge</strong>
                <div style="font-size:11.5px;color:var(--an-muted);">Har panel ke users (Active / Online / Offline / Expired / Pending) alag-alag track hote hain aur upar Header bar se 1-click mai switch ho sakte hain.</div>
              </div>
              <span class="badge badge-active">● RADIUS Bridge Active</span>
            </div>
            <div class="two-col" style="gap:10px;margin-bottom:10px;">
              <div>
                <label style="font-size:11px;font-weight:700;color:#475569;display:block;margin-bottom:3px;">Inbound Sync Webhook API URL</label>
                <div style="display:flex;gap:6px;">
                  <input id="panelWebhookUrl" class="form-ctrl" value="${esc(webhookUrl)}" readonly style="font-family:monospace;font-size:11.5px;" />
                  <button type="button" onclick="AN.copyPanelWebhook()" class="btn btn-xs btn-outline">Copy</button>
                </div>
              </div>
              <div>
                <label style="font-size:11px;font-weight:700;color:#475569;display:block;margin-bottom:3px;">Webhook Secret Header (<code>X-Panel-Secret</code>)</label>
                <input class="form-ctrl" value="${esc(cfg.secret)}" readonly style="font-family:monospace;font-size:11.5px;" />
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12px;">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${cfg.autoCreate ? "checked" : ""} onchange="AN.updatePanelSyncRule('autoCreate', this.checked)" /> Auto-Create New User in RADIUS</label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${cfg.autoActivate ? "checked" : ""} onchange="AN.updatePanelSyncRule('autoActivate', this.checked)" /> Auto-Activate / Renew in RADIUS</label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${cfg.autoExpire ? "checked" : ""} onchange="AN.updatePanelSyncRule('autoExpire', this.checked)" /> Auto-Expire (Auth-Type := Reject)</label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${cfg.autoPassSync ? "checked" : ""} onchange="AN.updatePanelSyncRule('autoPassSync', this.checked)" /> Sync Password &amp; Package Profile</label>
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Panel Name</th>
                  <th>ISP Provider / URL</th>
                  <th>Users Data (Active / Online / Offline / Expired / Pending)</th>
                  <th>Header Bar</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <tr style="background:#f8fafc;">
                  <td>
                    <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                      ${renderPanelLogo("Local RADIUS", state, { compact: true })}
                      <strong>Local RADIUS (Own Server)</strong>
                    </div>
                    <div style="font-size:11px;color:var(--an-muted);margin-top:2px;">Direct Local FreeRADIUS Users</div>
                  </td>
                  <td><span class="badge badge-active">Local FreeRADIUS</span></td>
                  <td>${renderPanelStatsBadges(localStats)}</td>
                  <td><span class="badge badge-active">★ Always in Header</span></td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <button type="button" onclick="AN.selectActivePanel('Local RADIUS', true)" class="btn btn-xs btn-dark">Dashboard</button>
                      <button type="button" onclick="AN.selectActivePanel('Local RADIUS', false);AN.navigate('customers')" class="btn btn-xs btn-primary">Users (${localStats.total})</button>
                    </div>
                  </td>
                </tr>
                ${list.length === 0 ? `<tr><td colspan="5" style="text-align:center;color:var(--an-muted);padding:20px;">No ISP Panels added yet. Click <strong>+ Add Panel</strong>.</td></tr>` : list.map((p) => {
                  const st = getPanelStats(state, p.name);
                  const isSel = state.activePanel === p.name;
                  return `
                  <tr style="${isSel ? "background:#eff6ff;" : ""}">
                    <td>
                      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                        ${renderPanelLogo(p.name, state, { compact: true })}
                        <strong>${esc(p.name)}</strong> ${isSel ? `<span class="badge badge-active">Active View</span>` : ""}
                      </div>
                      <div style="font-size:11px;color:var(--an-muted);margin-top:2px;">${esc(presetLabel(p.plugin))}</div>
                    </td>
                    <td>
                      <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" style="color:#0284c7;font-weight:600;text-decoration:underline;font-size:12px;">${esc(p.url)}</a>
                      <div style="margin-top:3px;"><span class="badge ${(p.status || "Active") === "Active" ? "badge-active" : "badge-disabled"}">${esc(p.status || "Active")}</span></div>
                    </td>
                    <td>${renderPanelStatsBadges(st)}</td>
                    <td>
                      <button type="button" onclick="AN.togglePinIspPanel(${p.id})" class="btn btn-xs ${p.pinnedHeader ? "btn-success" : "btn-outline"}">
                        ${p.pinnedHeader ? "★ In Header" : "☆ Pin Header"}
                      </button>
                    </td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button type="button" onclick="AN.selectActivePanel('${esc(p.name).replace(/'/g, "\\'")}', true)" class="btn btn-xs btn-dark" title="Open this Panel's Dashboard">Dashboard</button>
                        <button type="button" onclick="AN.selectActivePanel('${esc(p.name).replace(/'/g, "\\'")}', false);AN.navigate('customers')" class="btn btn-xs btn-primary" title="View only this Panel's Customers">Users (${st.total})</button>
                        <button type="button" onclick="AN.openModal('syncIspPanel', ${p.id})" class="btn btn-xs btn-success" title="Sync Users (Create/Activate/Expire or Excel) to Local RADIUS">⟳ Sync</button>
                        <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-xs btn-outline">Open ↗</a>
                        <button type="button" onclick="AN.openModal('editIspPanel', ${p.id})" class="btn btn-xs btn-warning">Edit</button>
                        <button type="button" onclick="AN.deleteIspPanel(${p.id})" class="btn btn-xs btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- Live Panel -> RADIUS Sync Logs -->
      <section class="panel">
        <div class="panel-header">
          <h2>LIVE UPSTREAM PANEL → LOCAL RADIUS SYNC LOGS (${logs.length})</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Timestamp</th><th>ISP Panel</th><th>Event</th><th>Username</th><th>RADIUS Action (radcheck / radusergroup)</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${logs.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:var(--an-muted);padding:18px;">Abhi koi sync event nahi chala. Kisi bhi panel par <strong>⟳ Sync</strong> click kar ke user Create / Activate / Expire ya Excel Sync chalayein.</td></tr>` : logs.slice(0, 40).map(l => `
                <tr>
                  <td>${esc(l.time)}</td>
                  <td><strong>${esc(l.provider)}</strong></td>
                  <td><span class="badge ${l.event === "EXPIRE" || l.event === "DISABLE" ? "badge-danger" : "badge-active"}">${esc(l.event)}</span></td>
                  <td><code>${esc(l.username)}</code></td>
                  <td style="font-size:12px;">${esc(l.radiusAction || l.detail)}</td>
                  <td><span class="badge badge-active">${esc(l.status || "SYNCED")}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderPanelSyncModal(state, id) {
    ensureData(state);
    const p = (state.ispPanels || []).find(x => x.id === Number(id)) || (state.ispPanels || [])[0];
    if (!p) return "";
    const pkgs = state.packages || [];
    const defExp = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) + " 12:00:00";

    return `
      <div class="panel-header">
        <h2>SYNC PANEL → LOCAL RADIUS — ${esc(p.name)}</h2>
        <button type="button" onclick="AN.closeModal()" class="btn btn-xs btn-ghost-light">✕</button>
      </div>
      <div class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
        <!-- 1. Single User Event Sync -->
        <form onsubmit="AN.submitPanelSyncEvent(event, ${p.id})" style="border:1px solid var(--an-border);border-radius:6px;padding:12px;background:#f8fafc;display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:12.5px;font-weight:700;color:#0f172a;">1. Single User Sync (Create / Activate / Renew / Expire → Local RADIUS)</div>
          <div class="three-col">
            <div>
              <label class="form-label">Panel Event *</label>
              <select id="psEvent" class="form-ctrl">
                <option value="CREATE">CREATE (Naya User Add)</option>
                <option value="ACTIVATE" selected>ACTIVATE / RENEW (Active in RADIUS)</option>
                <option value="EXPIRE">EXPIRE (Reject in RADIUS)</option>
                <option value="DISABLE">DISABLE (Suspend in RADIUS)</option>
              </select>
            </div>
            <div>
              <label class="form-label">Username *</label>
              <input id="psUser" class="form-ctrl" placeholder="e.g. ahmadali36302" required />
            </div>
            <div>
              <label class="form-label">PPPoE Password</label>
              <input id="psPass" class="form-ctrl" placeholder="e.g. 1234" />
            </div>
          </div>
          <div class="three-col">
            <div>
              <label class="form-label">Full Name</label>
              <input id="psName" class="form-ctrl" placeholder="Customer Full Name" />
            </div>
            <div>
              <label class="form-label">RADIUS Package</label>
              <select id="psPkg" class="form-ctrl">
                ${pkgs.map(pk => `<option value="${esc(pk.code)}">${esc(pk.code)} (${pk.downMbps}M)</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Expiry Datetime</label>
              <input id="psExpiry" class="form-ctrl" value="${esc(defExp)}" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-sm btn-success">⟳ Sync Event to Local RADIUS Now</button>
          </div>
        </form>

        <!-- 2. Bulk Panel Export (Excel / CSV) -> Local RADIUS Sync -->
        <div style="border:1px solid var(--an-border);border-radius:6px;padding:12px;background:#ffffff;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <div style="font-size:12.5px;font-weight:700;color:#0f172a;">2. Bulk Panel Export Sync (Excel / CSV → Local RADIUS)</div>
              <div style="font-size:11.5px;color:var(--an-muted);">Apne <strong>${esc(p.name)}</strong> portal se exported Excel (<code>.xlsx</code>) ya <code>.csv</code> file select karein — naye users create, active users activate, aur expired users RADIUS mai expire ho jayenge.</div>
            </div>
            <button type="button" onclick="AN.exportPanelSyncSample()" class="btn btn-xs btn-outline">⬇ Download Sample Excel/CSV</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:4px;">
            <input type="file" id="psBatchFile" accept=".xlsx,.xls,.csv" class="form-ctrl" style="flex:1;min-width:220px;" onchange="AN.handlePanelSyncFile(this, ${p.id})" />
          </div>
          <div id="psBatchStatus" style="font-size:12px;color:#0284c7;"></div>
        </div>

        <div style="text-align:right;">
          <button type="button" onclick="AN.closeModal()" class="btn btn-dark">Close</button>
        </div>
      </div>
    `;
  }

  function renderIspPanelModal(state, id) {
    ensureData(state);
    const existing = id ? (state.ispPanels || []).find(x => x.id === Number(id)) : null;
    const isEdit = !!existing;
    const p = existing || { name: "", plugin: "transworld_tes", url: "https://isp.tes.com.pk/", username: "", status: "Active", pinnedHeader: true, notes: "" };
    return `
      <div class="panel-header">
        <h2>${isEdit ? "EDIT ISP PROVIDER PANEL" : "ADD ISP PROVIDER PANEL (PAKISTAN PLUGINS)"}</h2>
        <button type="button" onclick="AN.closeModal()" class="btn btn-xs btn-ghost-light">✕</button>
      </div>
      <form onsubmit="AN.${isEdit ? `submitEditIspPanel(event, ${p.id})` : "submitAddIspPanel(event)"}" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <label class="form-label">Pakistan ISP Provider Plugin *</label>
          <select id="ispPluginPreset" class="form-ctrl" onchange="AN.onIspPluginPresetChange(this)">
            ${ISP_PLUGIN_PRESETS.map(pr => `<option value="${esc(pr.key)}" data-url="${esc(pr.url)}" data-label="${esc(pr.label)}" ${p.plugin === pr.key ? "selected" : ""}>${esc(pr.label)} — ${esc(pr.category)}</option>`).join("")}
          </select>
        </div>
        <div class="two-col">
          <div>
            <label class="form-label">Panel Display Name *</label>
            <input id="ispPanelName" class="form-ctrl" value="${esc(p.name)}" placeholder="e.g. Transworld Home (TES)" required />
          </div>
          <div>
            <label class="form-label">Status</label>
            <select id="ispPanelStatus" class="form-ctrl">
              <option value="Active" ${(p.status || "Active") === "Active" ? "selected" : ""}>Active</option>
              <option value="Disabled" ${p.status === "Disabled" ? "selected" : ""}>Disabled</option>
            </select>
          </div>
        </div>
        <div>
          <label class="form-label">Portal / Login URL *</label>
          <input id="ispPanelUrl" type="url" class="form-ctrl" value="${esc(p.url)}" placeholder="https://isp.tes.com.pk/" required />
        </div>
        <div class="two-col">
          <div>
            <label class="form-label">Dealer Login ID (Optional)</label>
            <input id="ispPanelUser" class="form-ctrl" value="${esc(p.username || "")}" placeholder="Optional reference username" />
          </div>
          <div style="display:flex;align-items:flex-end;">
            <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;font-size:12px;cursor:pointer;width:100%;">
              <input type="checkbox" id="ispPanelPin" ${p.pinnedHeader ? "checked" : ""} />
              <span><strong>Show in Homepage Header Bar</strong></span>
            </label>
          </div>
        </div>
        <div>
          <label class="form-label">Notes / Plugin Details</label>
          <input id="ispPanelNotes" class="form-ctrl" value="${esc(p.notes || "")}" placeholder="e.g. Main upstream fiber reseller portal" />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "+ Add Panel"}</button>
        </div>
      </form>
    `;
  }

  function renderHeaderPanelNav(state) {
    ensureCustomerPanels(state);
    const active = state.activePanel || "ALL";
    const activePanels = (state.ispPanels || []).filter(p => (p.status || "Active") === "Active");
    const allStats = getPanelStats(state, "ALL");
    const localStats = getPanelStats(state, "Local RADIUS");
    const curStats = getPanelStats(state, active);
    const activeLabel = active === "ALL" ? "All Panels" : active;

    return `
      <button type="button" class="hp-tab active" style="padding:5px 11px;border:1px solid rgba(255,255,255,0.22);" onclick="AN.toggleHeaderPanels(event)" title="Switch Active ISP Panel Group">
        <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
        <span>Panel: ${esc(activeLabel)}</span>
        <span class="hp-cnt">${curStats.total}</span>
        <span style="font-size:10px;opacity:0.85;">▾</span>
      </button>
      <div id="headerPanelMenu" class="header-panel-menu">
        <div style="padding:5px 10px;font-size:10.5px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.4px;border-bottom:1px solid #e2e8f0;margin-bottom:4px;">
          ISP Panels Group (Click to Switch Home)
        </div>
        <button type="button" class="header-panel-item" onclick="AN.toggleHeaderPanels(false);AN.selectActivePanel('ALL', true)">
          <span><strong>All Panels (Combined)</strong><span style="display:block;font-size:10.5px;color:#64748b;">Total: ${allStats.total} · Act: ${allStats.active} · Off: ${allStats.offline} · Exp: ${allStats.expired}</span></span>
          ${active === "ALL" ? `<span class="badge badge-active">Active</span>` : ""}
        </button>
        <button type="button" class="header-panel-item" onclick="AN.toggleHeaderPanels(false);AN.selectActivePanel('Local RADIUS', true)">
          <span style="display:flex;align-items:center;gap:7px;">
            ${renderPanelLogo("Local RADIUS", state, { compact: true })}
            <span><strong>Local RADIUS</strong><span style="display:block;font-size:10.5px;color:#64748b;">Total: ${localStats.total} · Act: ${localStats.active} · Off: ${localStats.offline} · Exp: ${localStats.expired}</span></span>
          </span>
          ${active === "Local RADIUS" ? `<span class="badge badge-active">Active</span>` : ""}
        </button>
        <div style="border-top:1px solid #f1f5f9;margin:4px 0;"></div>
        ${activePanels.map(p => {
          const st = getPanelStats(state, p.name);
          const isAct = active === p.name;
          return `
            <div style="display:flex;align-items:center;gap:4px;">
              <button type="button" class="header-panel-item" style="flex:1;" onclick="AN.toggleHeaderPanels(false);AN.selectActivePanel('${esc(p.name).replace(/'/g, "\\'")}', true)">
                <span style="display:flex;align-items:center;gap:7px;">
                  ${renderPanelLogo(p.name, state, { compact: true })}
                  <span>
                    <strong style="display:block;color:#0f172a;">${esc(p.name)}</strong>
                    <span style="font-size:10.5px;color:#64748b;">Total: ${st.total} · Act: ${st.active} · Off: ${st.offline} · Exp: ${st.expired}</span>
                  </span>
                </span>
                ${isAct ? `<span class="badge badge-active">Active</span>` : ""}
              </button>
              <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" title="Open External Portal" style="padding:4px 7px;font-size:11px;color:#0284c7;text-decoration:none;font-weight:700;">↗</a>
            </div>
          `;
        }).join("")}
        <div style="border-top:1px solid #e2e8f0;margin-top:4px;padding-top:4px;display:flex;gap:4px;">
          <button type="button" class="header-panel-item" style="font-weight:700;color:#0284c7;" onclick="AN.toggleHeaderPanels(false);AN.navigate('netPanels')">
            <span>⚙ Manage Panels</span>
          </button>
          <button type="button" class="header-panel-item" style="font-weight:700;color:#16a34a;" onclick="AN.toggleHeaderPanels(false);AN.openModal('addIspPanel')">
            <span>+ Add Panel</span>
          </button>
        </div>
      </div>
    `;
  }

  window.AIRNOVA_AREA_PERMS = {
    PERMISSION_DEFS,
    ISP_PLUGIN_PRESETS,
    ensureData,
    ensureCustomerPanels,
    getPanelStats,
    getPanelVisual,
    renderPanelLogo,
    parseExcelOrCsvFile,
    downloadCsvFile,
    getIspPanels,
    getIptvPackages,
    getWhatsApp,
    getPerms,
    countEnabledPerms,
    getPkgAssignments,
    countAssignedPkgs,
    formatPkCnic,
    formatPkMobile,
    isValidPkCnic,
    isValidPkMobile,
    getCities,
    getAreasForCityName,
    getSubAreasForAreaName,
    renderAreaManagement,
    renderPermissionsModal,
    renderPackageRatesModal,
    renderWhatsAppScanModal,
    renderNetPanels,
    renderPanelSyncModal,
    renderIspPanelModal,
    renderHeaderPanelNav
  };
})();
