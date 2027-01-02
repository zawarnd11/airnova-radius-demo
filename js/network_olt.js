/* ============================================================================
   AirNova ISP — Network, OLT & ONU, and Monitoring Views
   ============================================================================ */
window.AIRNOVA_NET_VIEWS = {
  // Helper for optical power color & badge
  rxBadge(dbm) {
    const val = Number(dbm);
    if (val <= -28) return `<span class="badge badge-expired">${val.toFixed(1)} dBm (LOS)</span>`;
    if (val <= -24) return `<span class="badge badge-warning">${val.toFixed(1)} dBm (Weak)</span>`;
    return `<span class="badge badge-active">${val.toFixed(1)} dBm</span>`;
  },

  onuStatusBadge(st) {
    if (st === "Online") return `<span class="badge badge-active">Online</span>`;
    if (st === "LOS") return `<span class="badge badge-expired">LOS (Fiber Cut)</span>`;
    if (st === "Power-Off") return `<span class="badge badge-warning">Power-Off</span>`;
    return `<span class="badge badge-disabled">${st}</span>`;
  },

  // --------------------------------------------------------------------------
  // NETWORK VIEWS
  // --------------------------------------------------------------------------
  renderIpPools(state) {
    const pools = state.ipPools || [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>NETWORK — IP POOLS & SUBNETS (${pools.length})</h1>
          <button onclick="AN.openModal('addIpPool')" class="btn btn-sm btn-primary">+ Add IP Pool</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Pool Name</th><th>Subnet (CIDR)</th><th>IP Range</th><th>NAS Router</th><th>Pool Type</th><th>Utilization</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${pools.length === 0 ? `<tr><td colspan="8" style="text-align:center;color:var(--an-muted);padding:18px;">No IP Pools added yet. Click <strong>+ Add IP Pool</strong> to create one.</td></tr>` : pools.map(p => {
                const pct = Math.min(100, Math.round((p.used / Math.max(1, p.total)) * 100));
                const barClr = pct > 85 ? "#dc2645" : pct > 65 ? "#f59e0b" : "#22c55e";
                return `
                  <tr>
                    <td><strong><code>${p.name}</code></strong></td>
                    <td><code>${p.cidr}</code></td>
                    <td style="font-size:12px;">${p.range}</td>
                    <td>${p.nas}</td>
                    <td><span class="badge ${p.type.includes("Expired") ? "badge-expired" : p.type.includes("Static") ? "badge-info" : "badge-registered"}">${p.type}</span></td>
                    <td style="min-width:150px;">
                      <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;"><span>${p.used} / ${p.total}</span><strong>${pct}%</strong></div>
                      <div style="height:6px;background:#e2e8f0;border-radius:4px;overflow:hidden;"><div style="width:${pct}%;height:100%;background:${barClr};"></div></div>
                    </td>
                    <td><span class="badge ${p.status === "Active" ? "badge-active" : "badge-disabled"}">${p.status || "Active"}</span></td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button onclick="AN.openModal('editIpPool', '${p.id}')" class="btn btn-xs btn-warning" title="Edit IP Pool">Edit</button>
                        <button onclick="AN.deleteIpPool('${p.id}')" class="btn btn-xs btn-danger" title="Delete IP Pool">Delete</button>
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
  },

  renderPopVlans(state) {
    const pops = state.popVlans || [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>NETWORK — VLANS & POP AREAS (${pops.length})</h1>
          <button onclick="AN.openModal('addPopVlan')" class="btn btn-sm btn-primary">+ Add POP / VLAN</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>POP / Area Name</th><th>City</th><th>VLAN ID</th><th>Connected NAS</th><th>Uplink Interface</th><th>Active Users</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${pops.length === 0 ? `<tr><td colspan="8" style="text-align:center;color:var(--an-muted);padding:18px;">No POP / VLAN entries yet. Click <strong>+ Add POP / VLAN</strong> to add one.</td></tr>` : pops.map(p => `
                <tr>
                  <td><strong>${p.name}</strong></td>
                  <td>${p.city}</td>
                  <td><span class="badge badge-info">VLAN ${p.vlanId}</span></td>
                  <td><code>${p.nas}</code></td>
                  <td><code>${p.uplink}</code></td>
                  <td><strong>${p.activeUsers}</strong></td>
                  <td><span class="badge ${p.status === "Online" ? "badge-active" : p.status === "Maintenance" ? "badge-warning" : "badge-expired"}">${p.status || "Online"}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <button onclick="AN.openModal('editPopVlan', '${p.id}')" class="btn btn-xs btn-warning" title="Edit POP / VLAN">Edit</button>
                      <button onclick="AN.deletePopVlan('${p.id}')" class="btn btn-xs btn-danger" title="Delete POP / VLAN">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  },

  renderStaticIps(state) {
    const list = state.staticIps || [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>NETWORK — STATIC IP ASSIGNMENTS (FRAMED-IP-ADDRESS) (${list.length})</h1>
          <button onclick="AN.openModal('assignStaticIp')" class="btn btn-sm btn-primary">+ Assign Static IP</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Customer Username</th><th>Name</th><th>Static Public IP</th><th>IP Pool</th><th>NAS</th><th>Assigned Date</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:var(--an-muted);padding:18px;">No Static IPs assigned yet. Click <strong>+ Assign Static IP</strong> to assign one.</td></tr>` : list.map((r, idx) => {
                const rid = r.id || ("SIP-" + (idx + 1));
                return `
                  <tr>
                    <td><strong><code>${r.username}</code></strong></td>
                    <td>${r.customerName}</td>
                    <td><span class="badge badge-info">${r.ip}</span></td>
                    <td><code>${r.pool}</code></td>
                    <td><code>${r.nas}</code></td>
                    <td>${r.assignedAt}</td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button onclick="AN.openModal('editStaticIp', '${rid}')" class="btn btn-xs btn-warning" title="Edit Static IP">Edit</button>
                        <button onclick="AN.deleteStaticIp('${rid}')" class="btn btn-xs btn-danger" title="Delete Static IP">Delete</button>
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
  },

  OLT_MODEL_GROUPS: [
    { group: "Huawei (GPON / XGS-PON)", models: ["Huawei MA5608T", "Huawei MA5680T", "Huawei MA5683T", "Huawei MA5800-X2", "Huawei MA5800-X7", "Huawei MA5800-X15", "Huawei MA5800-X17", "Huawei EA5801-GP08", "Huawei EA5800-X7"] },
    { group: "ZTE (ZXA10 GPON / EPON)", models: ["ZTE ZXA10 C300", "ZTE ZXA10 C320", "ZTE ZXA10 C600", "ZTE ZXA10 C620", "ZTE ZXA10 C650", "ZTE ZXA10 C680"] },
    { group: "VSOL (GPON / EPON)", models: ["VSOL V1600G0 (4-PON GPON)", "VSOL V1600G1 (8-PON GPON)", "VSOL V1600G2 (16-PON GPON)", "VSOL V1600GS", "VSOL V1600D4 (4-PON EPON)", "VSOL V1600D8 (8-PON EPON)", "VSOL V1600D16 (16-PON EPON)", "VSOL V3600G1"] },
    { group: "C-Data (GPON / EPON / XGS-PON)", models: ["C-Data FD1604S (4-PON GPON)", "C-Data FD1608S (8-PON GPON)", "C-Data FD1616S (16-PON GPON)", "C-Data FD1204S (4-PON EPON)", "C-Data FD1208S (8-PON EPON)", "C-Data FD1216S (16-PON EPON)", "C-Data FD1104S", "C-Data FD1708S (XGS-PON)"] },
    { group: "BDCOM (GPON / EPON)", models: ["BDCOM GP3600-08B", "BDCOM GP3600-16B", "BDCOM P3310D (EPON)", "BDCOM P3608B (EPON)"] },
    { group: "FiberHome / Syrotech / TP-Link", models: ["FiberHome AN5516-01", "FiberHome AN5516-04", "FiberHome AN5516-06", "FiberHome AN6000-7", "Syrotech SY-GPON-4OLT", "Syrotech SY-GPON-8OLT", "TP-Link DS-P7001-08", "Custom OLT Device"] }
  ],

  renderOltModelOptions(selected) {
    const sel = String(selected || "").trim();
    let found = false;
    let html = this.OLT_MODEL_GROUPS.map(g => {
      const opts = g.models.map(m => {
        const isSel = m.toLowerCase() === sel.toLowerCase();
        if (isSel) found = true;
        return `<option value="${m.replace(/"/g, "&quot;")}" ${isSel ? "selected" : ""}>${m}</option>`;
      }).join("");
      return `<optgroup label="${g.group}">${opts}</optgroup>`;
    }).join("");
    if (sel && !found) {
      html = `<option value="${sel.replace(/"/g, "&quot;")}" selected>${sel}</option>` + html;
    }
    return html;
  },

  PK_WIFI_24_CHANNELS: [
    { val: "Auto", label: "Auto (Best Channel)" },
    { val: "1", label: "Ch 1 — 2412 MHz (Non-overlapping, Recommended)" },
    { val: "2", label: "Ch 2 — 2417 MHz" },
    { val: "3", label: "Ch 3 — 2422 MHz" },
    { val: "4", label: "Ch 4 — 2427 MHz" },
    { val: "5", label: "Ch 5 — 2432 MHz" },
    { val: "6", label: "Ch 6 — 2437 MHz (Non-overlapping, Recommended)" },
    { val: "7", label: "Ch 7 — 2442 MHz" },
    { val: "8", label: "Ch 8 — 2447 MHz" },
    { val: "9", label: "Ch 9 — 2452 MHz" },
    { val: "10", label: "Ch 10 — 2457 MHz" },
    { val: "11", label: "Ch 11 — 2462 MHz (Non-overlapping, Recommended)" },
    { val: "12", label: "Ch 12 — 2467 MHz (Pakistan / PTA ETSI)" },
    { val: "13", label: "Ch 13 — 2472 MHz (Pakistan / PTA ETSI)" }
  ],

  PK_WIFI_5G_CHANNELS: [
    { val: "Auto", label: "Auto (Best 5GHz Channel)" },
    { val: "36", label: "Ch 36 — 5180 MHz (UNII-1 Indoor, Non-DFS)" },
    { val: "40", label: "Ch 40 — 5200 MHz (UNII-1 Indoor, Non-DFS)" },
    { val: "44", label: "Ch 44 — 5220 MHz (UNII-1 Indoor, Non-DFS)" },
    { val: "48", label: "Ch 48 — 5240 MHz (UNII-1 Indoor, Non-DFS)" },
    { val: "52", label: "Ch 52 — 5260 MHz (UNII-2A DFS)" },
    { val: "56", label: "Ch 56 — 5280 MHz (UNII-2A DFS)" },
    { val: "60", label: "Ch 60 — 5300 MHz (UNII-2A DFS)" },
    { val: "64", label: "Ch 64 — 5320 MHz (UNII-2A DFS)" },
    { val: "100", label: "Ch 100 — 5500 MHz (UNII-2C DFS)" },
    { val: "104", label: "Ch 104 — 5520 MHz (UNII-2C DFS)" },
    { val: "108", label: "Ch 108 — 5540 MHz (UNII-2C DFS)" },
    { val: "112", label: "Ch 112 — 5560 MHz (UNII-2C DFS)" },
    { val: "116", label: "Ch 116 — 5580 MHz (UNII-2C DFS)" },
    { val: "132", label: "Ch 132 — 5660 MHz (UNII-2C DFS)" },
    { val: "136", label: "Ch 136 — 5680 MHz (UNII-2C DFS)" },
    { val: "140", label: "Ch 140 — 5700 MHz (UNII-2C DFS)" },
    { val: "144", label: "Ch 144 — 5720 MHz (UNII-2C DFS)" },
    { val: "149", label: "Ch 149 — 5745 MHz (UNII-3 PK Best, Non-DFS)" },
    { val: "153", label: "Ch 153 — 5765 MHz (UNII-3 PK Best, Non-DFS)" },
    { val: "157", label: "Ch 157 — 5785 MHz (UNII-3 PK Best, Non-DFS)" },
    { val: "161", label: "Ch 161 — 5805 MHz (UNII-3 PK Best, Non-DFS)" },
    { val: "165", label: "Ch 165 — 5825 MHz (UNII-3 PK 20MHz, Non-DFS)" }
  ],

  ensureOnuConfig(u) {
    if (!u) return u;
    if (!u.wifi) {
      u.wifi = {
        enabled: true,
        ssid24: `${(u.customerName || u.customerUser || "AirNova").slice(0, 14)} 2.4`,
        ssid5: `${(u.customerName || u.customerUser || "AirNova").slice(0, 14)}-5G`,
        password: u.wifiPass || "AirNova@1234",
        password5: u.wifiPass || "AirNova@1234",
        security: "WPA2-PSK",
        channel: "Auto",
        channel24: "Auto",
        width24: "20 MHz",
        channel5: "149",
        width5: "80 MHz",
        country: "PK",
        txPower: "100%"
      };
    } else {
      if (!u.wifi.channel24) u.wifi.channel24 = u.wifi.channel || "Auto";
      if (!u.wifi.width24) u.wifi.width24 = "20 MHz";
      if (!u.wifi.channel5) u.wifi.channel5 = "149";
      if (!u.wifi.width5) u.wifi.width5 = "80 MHz";
      if (!u.wifi.country) u.wifi.country = "PK";
      if (!u.wifi.password5) u.wifi.password5 = u.wifi.password || "AirNova@1234";
    }
    if (!Array.isArray(u.vlans) || !u.vlans.length) {
      u.vlans = [
        { id: 1, vlanId: Number(u.vlan || 110), service: "INTERNET", mode: "Tagged", priority: 0, ports: "LAN1-4 + WiFi" }
      ];
    }
    if (!Array.isArray(u.wans) || !u.wans.length) {
      u.wans = [
        {
          id: 1,
          name: `[INTERNET] TR069,INTERNET`,
          mode: "PPPoE",
          service: "TR069,INTERNET",
          vlanId: Number(u.vlan || 110),
          pppUser: u.customerUser || "",
          pppPass: "user1234",
          nat: true,
          enabled: u.status === "Online",
          boundPorts: ["LAN 1", "LAN 2", "LAN 3", "LAN 4", "SSID 1", "SSID 5"],
          ports: "LAN1-4, WiFi",
          status: u.status === "Online" ? "Connected" : "Disconnected"
        }
      ];
    } else {
      u.wans.forEach(w => {
        if (typeof w.enabled !== "boolean") w.enabled = (w.status === "Connected");
        if (!Array.isArray(w.boundPorts)) w.boundPorts = ["LAN 1", "LAN 2", "LAN 3", "LAN 4", "SSID 1", "SSID 5"];
      });
    }
    if (!Array.isArray(u.connectedDevices)) {
      const base = (u.onuIndex || 10) % 200;
      u.connectedDevices = [
        { id: 1, name: "V2043-21", brand: "Vivo", iface: "WiFi 5GHz", ip: `192.168.1.${2 + (base % 20)}`, mac: `d2:80:11:7a:${(10 + base % 80).toString(16)}:ce`, speed: "433 Mbps", signal: "-52 dBm", online: u.status === "Online", blocked: false },
        { id: 2, name: "OPPO-Reno5", brand: "Oppo", iface: "WiFi 2.4GHz", ip: `192.168.1.${4 + (base % 20)}`, mac: `9e:09:58:99:${(15 + base % 70).toString(16)}:44`, speed: "72 Mbps", signal: "-63 dBm", online: false, blocked: false },
        { id: 3, name: "Redmi-14C", brand: "Xiaomi", iface: "LAN 1", ip: `192.168.1.${3 + (base % 20)}`, mac: `ea:43:8c:37:${(20 + base % 60).toString(16)}:cc`, speed: "1000 Mbps", signal: "Wired", online: false, blocked: false }
      ];
    } else {
      u.connectedDevices.forEach(d => {
        if (typeof d.online !== "boolean") d.online = !d.blocked && u.status === "Online";
        if (!d.brand) d.brand = d.name.split("-")[0] || "Client";
        if (!d.speed) d.speed = String(d.iface || "").includes("LAN") ? "1000 Mbps" : "144 Mbps";
      });
    }
    return u;
  },

  renderManageOnuModal(state, onuId, tab) {
    const u = (state.onus || []).find(x => x.id === onuId);
    if (!u) return "";
    this.ensureOnuConfig(u);
    const activeTab = tab || state.onuModalTab || "wifi";
    const tabBtn = (id, label) => `<button type="button" onclick="AN.switchOnuTab('${u.id}','${id}')" class="btn btn-xs ${activeTab === id ? "btn-primary" : "btn-outline"}">${label}</button>`;
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

    let body = "";
    if (activeTab === "wifi") {
      const w = u.wifi;
      body = `
        <form onsubmit="AN.submitOnuWifi(event, '${u.id}')" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;font-size:12px;">
            <span><strong>TR-069 / OMCI WiFi Config</strong> — Remote SSID &amp; Password Push</span>
            <label style="display:inline-flex;align-items:center;gap:6px;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="onuWifiEn" ${w.enabled ? "checked" : ""} /> WiFi Enabled
            </label>
          </div>
          <div class="two-col">
            <div><label class="form-label">2.4 GHz WiFi Name (SSID) *</label><input id="onuSsid24" class="form-ctrl" value="${esc(w.ssid24)}" required /></div>
            <div><label class="form-label">5 GHz WiFi Name (SSID)</label><input id="onuSsid5" class="form-ctrl" value="${esc(w.ssid5)}" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">WiFi Password (min 8 chars) *</label><input id="onuWifiPass" class="form-ctrl" value="${esc(w.password)}" minlength="8" required /></div>
            <div>
              <label class="form-label">Security Mode</label>
              <select id="onuWifiSec" class="form-ctrl">
                ${["WPA2-PSK", "WPA2/WPA3-PSK", "WPA/WPA2-PSK", "Open"].map(s => `<option ${w.security === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="two-col">
            <div>
              <label class="form-label">WiFi Channel</label>
              <select id="onuWifiCh" class="form-ctrl">
                ${["Auto", "1", "6", "11", "36 (5G)", "149 (5G)"].map(c => `<option ${w.channel === c ? "selected" : ""}>${c}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">TX Transmit Power</label>
              <select id="onuWifiPwr" class="form-ctrl">
                ${["100%", "80%", "60%", "40%"].map(p => `<option ${w.txPower === p ? "selected" : ""}>${p}</option>`).join("")}
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
            <button type="button" onclick="AN.closeModal()" class="btn btn-outline">Close</button>
            <button type="submit" class="btn btn-primary">Apply WiFi Changes to ONU</button>
          </div>
        </form>
      `;
    } else if (activeTab === "vlan") {
      body = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <form onsubmit="AN.submitOnuPrimaryVlan(event, '${u.id}')" style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;padding:10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:6px;">
            <div style="flex:1;min-width:140px;">
              <label class="form-label">Primary Service VLAN ID *</label>
              <input id="onuPrimVlan" type="number" min="1" max="4094" class="form-ctrl" value="${u.vlan}" required />
            </div>
            <button type="submit" class="btn btn-sm btn-warning">Change Primary VLAN</button>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>VLAN ID</th><th>Service</th><th>Mode</th><th>802.1p</th><th>Bound Ports</th><th>Action</th></tr></thead>
              <tbody>
                ${u.vlans.map(v => `
                  <tr>
                    <td><span class="badge badge-info">VLAN ${v.vlanId}</span></td>
                    <td><strong>${esc(v.service)}</strong></td>
                    <td>${esc(v.mode)}</td>
                    <td>${v.priority}</td>
                    <td><code>${esc(v.ports)}</code></td>
                    <td><button type="button" onclick="AN.deleteOnuVlan('${u.id}', ${v.id})" class="btn btn-xs btn-danger">Delete</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <form onsubmit="AN.submitAddOnuVlan(event, '${u.id}')" style="padding:10px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:12px;color:#1e3a8a;">+ Add New VLAN to ONU</strong>
            <div class="four-col" style="gap:8px;">
              <div><label class="form-label">VLAN ID *</label><input id="newOnuVlanId" type="number" min="1" max="4094" class="form-ctrl" placeholder="e.g. 220" required /></div>
              <div>
                <label class="form-label">Service</label>
                <select id="newOnuVlanSvc" class="form-ctrl"><option>INTERNET</option><option>IPTV</option><option>VOIP</option><option>TR069 / MGMT</option><option>HOTSPOT</option></select>
              </div>
              <div>
                <label class="form-label">Tag Mode</label>
                <select id="newOnuVlanMode" class="form-ctrl"><option>Tagged</option><option>Untagged</option><option>Transparent</option></select>
              </div>
              <div><label class="form-label">Port Bind</label><input id="newOnuVlanPorts" class="form-ctrl" value="LAN2 / IPTV" /></div>
            </div>
            <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-xs btn-primary">+ Add New VLAN</button></div>
          </form>
        </div>
      `;
    } else if (activeTab === "wan") {
      body = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>WAN Profile</th><th>Mode</th><th>Service</th><th>VLAN</th><th>PPPoE User</th><th>NAT</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${u.wans.map(w => `
                  <tr>
                    <td><strong>${esc(w.name)}</strong></td>
                    <td><span class="badge badge-info">${esc(w.mode)}</span></td>
                    <td>${esc(w.service)}</td>
                    <td><code>${w.vlanId}</code></td>
                    <td><code>${esc(w.pppUser || "—")}</code></td>
                    <td>${w.nat ? "ON" : "OFF"}</td>
                    <td><span class="badge ${w.status === "Connected" ? "badge-active" : "badge-disabled"}">${esc(w.status)}</span></td>
                    <td><button type="button" onclick="AN.deleteOnuWan('${u.id}', ${w.id})" class="btn btn-xs btn-danger">Delete</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <form onsubmit="AN.submitAddOnuWan(event, '${u.id}')" style="padding:10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:12px;color:#14532d;">+ Add New WAN Connection (PPPoE / IPoE / Bridge)</strong>
            <div class="three-col" style="gap:8px;">
              <div>
                <label class="form-label">WAN Mode *</label>
                <select id="wanMode" class="form-ctrl"><option>PPPoE</option><option>IPoE (DHCP)</option><option>Bridge</option><option>Static IP</option></select>
              </div>
              <div>
                <label class="form-label">Service Type *</label>
                <select id="wanService" class="form-ctrl"><option>INTERNET</option><option>IPTV</option><option>VOIP</option><option>TR069</option><option>INTERNET_IPTV</option></select>
              </div>
              <div><label class="form-label">VLAN ID *</label><input id="wanVlan" type="number" min="1" max="4094" class="form-ctrl" value="${u.vlan || 110}" required /></div>
            </div>
            <div class="three-col" style="gap:8px;">
              <div><label class="form-label">PPPoE Username</label><input id="wanUser" class="form-ctrl" value="${esc(u.customerUser || "")}" placeholder="pppoe_user" /></div>
              <div><label class="form-label">PPPoE Password</label><input id="wanPass" class="form-ctrl" placeholder="pppoe_pass" /></div>
              <div><label class="form-label">Bind Ports</label><input id="wanPorts" class="form-ctrl" value="LAN1-4, WiFi" /></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;"><input type="checkbox" id="wanNat" checked /> Enable NAT &amp; Firewall</label>
              <button type="submit" class="btn btn-xs btn-success">+ Create &amp; Push WAN</button>
            </div>
          </form>
        </div>
      `;
    } else {
      body = `
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:12.5px;">Connected WiFi &amp; LAN Client Devices (${u.connectedDevices.length})</strong>
            <button type="button" onclick="AN.refreshOnuDevices('${u.id}')" class="btn btn-xs btn-primary">↻ Refresh Connected Devices</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Device Name</th><th>Interface</th><th>IP Address</th><th>MAC Address</th><th>Signal</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${u.connectedDevices.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:18px;color:var(--an-muted);">Koi connected device nahi mila (ONU offline ya no clients).</td></tr>` : u.connectedDevices.map(d => `
                  <tr>
                    <td><strong>${esc(d.name)}</strong></td>
                    <td><span class="badge badge-info">${esc(d.iface)}</span></td>
                    <td><code>${esc(d.ip)}</code></td>
                    <td><code>${esc(d.mac)}</code></td>
                    <td>${esc(d.signal)}</td>
                    <td><span class="badge ${d.blocked ? "badge-expired" : "badge-active"}">${d.blocked ? "Blocked" : "Connected"}</span></td>
                    <td>
                      <button type="button" onclick="AN.toggleBlockOnuDevice('${u.id}', ${d.id})" class="btn btn-xs ${d.blocked ? "btn-success" : "btn-danger"}">
                        ${d.blocked ? "Unblock" : "Block / Kick"}
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `
      <div class="panel-header">
        <h3>ONU / ONT MANAGEMENT — ${esc(u.serial)} (${esc(u.customerUser)})</h3>
        <button onclick="AN.closeModal()" class="icon-btn">✕</button>
      </div>
      <div class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;background:#f8fafc;border:1px solid var(--an-border);border-radius:6px;font-size:12px;">
          <span>OLT: <strong>${esc(u.olt)}</strong> • PON: <code>${esc(u.ponPort)}:${u.onuIndex}</code> • Model: <strong>${esc(u.model)}</strong> • Rx: ${this.rxBadge(u.rxDbm)}</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${tabBtn("wifi", "📶 WiFi Change")}
            ${tabBtn("vlan", `🏷 VLANs (${u.vlans.length})`)}
            ${tabBtn("wan", `🌐 WAN (${u.wans.length})`)}
            ${tabBtn("devices", `📱 Connected Devices (${u.connectedDevices.length})`)}
          </div>
        </div>
        ${body}
      </div>
    `;
  },

  // --------------------------------------------------------------------------
  // OLT & ONU VIEWS (GPON / EPON FTTH) — FULL-PAGE OLT DASHBOARD & PON TRACE
  // --------------------------------------------------------------------------
  ensureOltUi(state) {
    if (!state.oltUi || typeof state.oltUi !== "object") {
      state.oltUi = {
        mode: "list",
        listSearch: "",
        openCardMenuId: null,
        selectedOltId: (state.olts && state.olts[0]) ? state.olts[0].id : null,
        showAllTable: false,
        netTf: "24h",
        trafficTf: "24h",
        trafficUplink: "all",
        bottomTab: "onus",
        onuStatus: "all",
        onuSource: "all",
        onuPon: "all",
        onuSignal: "all",
        onuSearch: "",
        tracedOnuId: null
      };
    }
    if (!state.oltUi.mode) state.oltUi.mode = "list";
    const olts = state.olts || [];
    if (!olts.some(o => o.id === state.oltUi.selectedOltId)) {
      state.oltUi.selectedOltId = olts[0] ? olts[0].id : null;
    }
    return state.oltUi;
  },

  ponPortIndex(rawPort) {
    const s = String(rawPort || "1");
    const m = s.match(/(\d+)\s*$/);
    return m ? Math.max(1, parseInt(m[1], 10)) : 1;
  },

  formatPonLabel(rawPort, tech) {
    const prefix = (String(tech || "GPON").toUpperCase().includes("EPON")) ? "EPON" : "GPON";
    const idx = this.ponPortIndex(rawPort);
    return `${prefix}0/${idx}`;
  },

  svgRing(pct, color, size, centerText) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const r = (size - 8) / 2;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - p / 100);
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex-shrink:0;">
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="5"></circle>
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="5"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
          stroke-linecap="round" transform="rotate(-90 ${size/2} ${size/2})"></circle>
        ${centerText ? `<text x="50%" y="54%" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0f172a">${centerText}</text>` : ""}
      </svg>
    `;
  },

  buildOltTelemetry(state, o) {
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const tech = o.tech || "GPON";
    const prefix = tech.toUpperCase().includes("EPON") ? "EPON" : "GPON";
    const totalPorts = Math.max(4, Math.min(16, Number(o.ponPorts) || 8));
    const seed = Array.from(String(o.id || o.name || "1")).reduce((a, ch) => a + ch.charCodeAt(0), 0);

    // Ensure hardware metadata defaults
    if (!o.memPct) o.memPct = 36 + (seed % 25);
    if (!o.firmware) o.firmware = o.vendor && o.vendor.toLowerCase().includes("huawei") ? "V800R018C10" : (o.vendor && o.vendor.toLowerCase().includes("zte") ? "V2.1.0P3" : "V3.1.8");
    if (!o.hardware) o.hardware = "V1.6.2R";
    if (!o.serial) o.serial = "OLT" + String(2506240000 + (seed * 73) % 99999);
    if (!o.mac) o.mac = `b4:64:15:ba:${(seed % 89 + 10).toString(16).padStart(2, "0")}:${((seed * 7) % 89 + 10).toString(16).padStart(2, "0")}`;
    if (!o.lastReadAt) o.lastReadAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    // Collect real ONUs belonging to this OLT
    const oltOnus = (state.onus || []).filter(u => u.olt === o.name);
    oltOnus.forEach(u => this.ensureOnuConfig(u));

    // Per-PON aggregation
    const sfpPorts = [];
    for (let i = 1; i <= totalPorts; i++) {
      const label = `${prefix}0/${i}`;
      const portOnus = oltOnus.filter(u => this.ponPortIndex(u.ponPort) === i);
      const onlineCount = portOnus.filter(u => u.status === "Online").length;
      const losCount = portOnus.filter(u => u.status === "LOS").length;
      const powerOffCount = portOnus.filter(u => u.status === "Power-Off" || (u.status !== "Online" && u.status !== "LOS")).length;
      const offlineCount = losCount + powerOffCount;
      const weakCount = portOnus.filter(u => u.status === "Online" && Number(u.rxDbm) <= -24).length;
      const hasSfp = portOnus.length > 0 || i <= Math.min(5, totalPorts);
      const voltage = hasSfp ? (3.28 + ((seed + i * 3) % 9) * 0.01).toFixed(2) : "0.00";
      const bias = hasSfp ? (24.5 + ((seed + i * 11) % 30) * 0.9).toFixed(1) : "0.0";
      const txPower = hasSfp ? (9.15 + ((seed + i * 7) % 18) * 0.09).toFixed(2) : "0.00";
      const tempC = hasSfp ? (34 + ((seed + i * 5) % 10)) : null;
      const rxVals = portOnus.filter(u => u.status === "Online").map(u => Number(u.rxDbm));
      const avgRx = rxVals.length ? (rxVals.reduce((a, b) => a + b, 0) / rxVals.length) : null;
      const dlMbps = hasSfp ? Number((8 + (onlineCount * 6.4) + ((seed + i * 13) % 24)).toFixed(1)) : 0;
      const ulMbps = hasSfp ? Number((dlMbps * 0.14).toFixed(1)) : 0;

      // LED status for hardware chassis
      let led = "gray";
      if (hasSfp) {
        if (portOnus.length > 0 && onlineCount === 0) led = "red";
        else if (offlineCount > 0 || weakCount > 0) led = "amber";
        else led = "green";
      }

      sfpPorts.push({
        index: i,
        label,
        hasSfp,
        tempC,
        voltage,
        bias,
        txPower,
        total: portOnus.length,
        online: onlineCount,
        offline: offlineCount,
        los: losCount,
        powerOff: powerOffCount,
        weak: weakCount,
        avgRx,
        dlMbps,
        ulMbps,
        led,
        lastOutage: portOnus.find(u => u.status !== "Online")?.since || "1 d ago"
      });
    }

    const totalListed = oltOnus.length;
    const onlineListed = oltOnus.filter(u => u.status === "Online").length;
    const offlineListed = totalListed - onlineListed;
    const weakListed = oltOnus.filter(u => u.status === "Online" && Number(u.rxDbm) <= -24).length;

    const uplinks = [
      { port: "GE0/1", short: "GE1", label: "GE0/1", up: false, dl: 0, ul: 0 },
      { port: "GE0/2", short: "GE2", label: "GE0/2", up: false, dl: 0, ul: 0 },
      { port: "GE0/3", short: "GE3 NB", label: "GE0/3 NBB", up: true, dl: 102 + (seed % 34), ul: 8 + (seed % 7) },
      { port: "GE0/4", short: "GE4", label: "GE0/4", up: false, dl: 0, ul: 0 },
      { port: "GE0/5", short: "GE5 Mi", label: "GE0/5 Miko", up: true, dl: Number((3.7 + (seed % 5) * 0.6).toFixed(1)), ul: 0.21 },
      { port: "GE0/6", short: "GE6", label: "GE0/6", up: false, dl: 0, ul: 0 },
      { port: "GE0/7", short: "GE7", label: "GE0/7", up: false, dl: 0, ul: 0 },
      { port: "GE0/8", short: "GE8", label: "GE0/8", up: false, dl: 0, ul: 0 }
    ];

    return { esc, tech, prefix, totalPorts, oltOnus, sfpPorts, totalListed, onlineListed, offlineListed, weakListed, uplinks, seed };
  },

  renderOlts(state) {
    const olts = state.olts || [];
    const ui = this.ensureOltUi(state);
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // ========================================================================
    // PAGE 1: OLTs CARDS LANDING PAGE (Click any OLT card to open full details)
    // ========================================================================
    if (ui.mode !== "detail") {
      const q = (ui.listSearch || "").trim().toLowerCase();
      const filtered = olts.filter(item => {
        if (!q) return true;
        return `${item.name} ${item.ip} ${item.vendor} ${item.tech || ""}`.toLowerCase().includes(q);
      });

      return `
        <div class="olt-page" onclick="AN.closeOltCardMenu()">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <h1 style="font-size:22px;font-weight:800;color:#0f172a;margin:0 0 4px;">OLTs</h1>
              <div style="font-size:13px;color:#475569;">
                Huawei, ZTE, V-SOL, C-Data, BDCOM &amp; FiberHome OLTs behind your connected MikroTik. ONU status and signal are read every 5 minutes.
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button onclick="AN.navigate('oltUnconfigured')" class="btn btn-sm btn-warning">Auto-Find ONUs (${(state.unconfiguredOnus || []).length})</button>
              <button onclick="AN.openModal('addOlt')" class="btn btn-sm btn-primary">+ Add OLT</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div style="position:relative;flex:1;max-width:420px;min-width:240px;">
              <input id="oltListSearchInput" type="text" value="${esc(ui.listSearch || "")}"
                oninput="AN.setOltListSearch(this.value)"
                placeholder="🔍  Search OLT by name or IP..."
                style="width:100%;height:38px;border:1px solid #cbd5e1;border-radius:10px;padding:0 14px;font-size:13px;background:#ffffff;color:#0f172a;">
            </div>

            <form onsubmit="AN.traceUserByPon(event)" style="display:flex;gap:6px;align-items:center;flex:1;max-width:390px;min-width:240px;">
              <input id="globalPonTraceInput" type="text" placeholder="🔍 Trace customer by PPPoE, serial, or PON..."
                style="flex:1;height:38px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:12.5px;background:#ffffff;">
              <button type="submit" class="btn btn-sm btn-primary" style="height:38px;padding:0 14px;">Trace PON</button>
            </form>
          </div>

          ${filtered.length === 0 ? `
            <div class="olt-card" style="text-align:center;padding:38px;color:#64748b;">
              ${olts.length === 0
                ? `No OLT devices added yet. Click <strong>+ Add OLT</strong> to add Huawei, ZTE, VSOL, C-Data, BDCOM, or FiberHome OLT.`
                : `No OLT matched "<strong>${esc(ui.listSearch)}</strong>".`}
            </div>
          ` : `
            <div class="olt-list-grid">
              ${filtered.map(item => {
                const t = this.buildOltTelemetry(state, item);
                const total = Math.max(t.totalListed, item.totalOnus || 0);
                const online = Math.max(t.onlineListed, item.onlineOnus || 0);
                const offline = Math.max(0, total - online);
                const weak = t.weakListed;
                const pct = total > 0 ? Math.round((online / total) * 100) : 100;
                const onlineW = total > 0 ? (online / total) * 100 : 100;
                const weakW = total > 0 ? (weak / total) * 100 : 0;
                const offlineW = Math.max(0, 100 - onlineW - weakW);
                const upLinks = t.uplinks.filter(u => u.up);
                const totalDl = upLinks.reduce((s, u) => s + Number(u.dl || 0), 0).toFixed(1);
                const totalUl = upLinks.reduce((s, u) => s + Number(u.ul || 0), 0).toFixed(1);
                const isConn = item.status !== "Offline";
                const menuOpen = ui.openCardMenuId === item.id;

                return `
                  <div class="olt-summary-card" onclick="AN.openOltDetail('${item.id}')">
                    <div class="olt-summary-head">
                      <div style="display:flex;align-items:center;gap:12px;">
                        <div class="olt-summary-icon">🖧</div>
                        <div>
                          <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.2;">${esc(item.name)}</div>
                          <div style="display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px;color:#64748b;flex-wrap:wrap;">
                            <span style="display:inline-flex;align-items:center;gap:5px;font-weight:700;color:${isConn ? "#059669" : "#dc2626"};">
                              <span class="olt-dot ${isConn ? "online" : "offline"}"></span>
                              ${isConn ? "Connected" : "Offline"}
                            </span>
                            <span>·</span>
                            <span>${esc(item.vendor)} (${esc(item.tech || "GPON")})</span>
                          </div>
                        </div>
                      </div>
                      <button class="olt-summary-menu-btn" onclick="event.stopPropagation();AN.toggleOltCardMenu('${item.id}')" title="OLT Actions">⋯</button>
                    </div>

                    ${menuOpen ? `
                      <div class="olt-summary-dropdown" onclick="event.stopPropagation()">
                        <button onclick="AN.openOltDetail('${item.id}')">📊 Open Details</button>
                        <button onclick="AN.readOltNow('${item.id}');AN.toggleOltCardMenu(null)">↻ Read now</button>
                        <button onclick="AN.toggleOltCardMenu(null);AN.openModal('editOlt','${item.id}')">✏️ Edit OLT</button>
                        <button class="danger" onclick="AN.toggleOltCardMenu(null);AN.deleteOlt('${item.id}')">🗑️ Delete OLT</button>
                      </div>
                    ` : ""}

                    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">
                      <div>
                        <span style="font-size:21px;font-weight:800;color:#0f172a;">${total}</span>
                        <span style="font-size:13px;color:#64748b;margin-left:4px;">ONUs</span>
                      </div>
                      <div>
                        <span style="font-size:16px;font-weight:800;color:${pct >= 80 ? "#059669" : "#dc2626"};">${pct}%</span>
                        <span style="font-size:12.5px;color:#64748b;margin-left:2px;">online</span>
                      </div>
                    </div>

                    <div class="olt-summary-bar">
                      <div style="width:${onlineW.toFixed(1)}%;background:#10b981;"></div>
                      ${weakW > 0 ? `<div style="width:${weakW.toFixed(1)}%;background:#f59e0b;"></div>` : ""}
                      ${offlineW > 0 ? `<div style="width:${offlineW.toFixed(1)}%;background:#ef4444;"></div>` : ""}
                    </div>

                    <div style="display:flex;align-items:center;gap:16px;font-size:12.5px;color:#475569;flex-wrap:wrap;margin-bottom:14px;">
                      <span style="display:inline-flex;align-items:center;gap:6px;"><span class="olt-dot online"></span> Online <strong style="color:#0f172a;">${online}</strong></span>
                      <span style="display:inline-flex;align-items:center;gap:6px;"><span class="olt-dot offline"></span> Offline <strong style="color:#0f172a;">${offline}</strong></span>
                      <span style="display:inline-flex;align-items:center;gap:6px;"><span class="olt-dot warn"></span> Weak <strong style="color:#0f172a;">${weak}</strong></span>
                    </div>

                    <div style="border-top:1px solid #f1f5f9;padding-top:11px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:#64748b;flex-wrap:wrap;">
                      <span style="display:inline-flex;align-items:center;gap:6px;">
                        <span>📡</span>
                        <span>${esc(item.vendor)}</span>
                        <span style="opacity:0.6;">·</span>
                        <code style="font-size:11.5px;color:#475569;">${esc(item.ip)}</code>
                      </span>
                      <span style="display:inline-flex;align-items:center;gap:10px;font-weight:700;color:#0f172a;">
                        <span style="font-weight:500;color:#64748b;">${upLinks.length} up</span>
                        <span><span style="color:#2563eb;">↓</span> ${totalDl} Mbps</span>
                        <span><span style="color:#059669;">↑</span> ${totalUl} Mbps</span>
                      </span>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          `}
        </div>
      `;
    }

    // ========================================================================
    // PAGE 2: FULL-PAGE OLT DETAIL DASHBOARD (Picture 1 + 2 + 3)
    // ========================================================================
    if (olts.length === 0) {
      ui.mode = "list";
      return this.renderOlts(state);
    }

    const o = olts.find(x => x.id === ui.selectedOltId) || olts[0];
    const t = this.buildOltTelemetry(state, o);
    const onlinePct = t.totalListed > 0 ? Math.round((t.onlineListed / t.totalListed) * 100) : (o.totalOnus ? Math.round(((o.onlineOnus || 0) / o.totalOnus) * 100) : 100);
    const primaryUp = t.uplinks.find(u => u.up) || t.uplinks[0];
    const secondUp = t.uplinks.filter(u => u.up)[1];
    const upCount = t.uplinks.filter(u => u.up).length;
    const outagePorts = t.sfpPorts.filter(p => p.offline > 0).sort((a, b) => b.offline - a.offline);
    const healthyPorts = t.sfpPorts.filter(p => p.hasSfp && p.offline === 0);
    const ponListForOutage = [...outagePorts, ...healthyPorts];

    // Filter ONUs for bottom table (User-by-PON Trace)
    const searchQ = (ui.onuSearch || "").trim().toLowerCase();
    const filteredOnus = t.oltOnus.filter(u => {
      const pLabel = this.formatPonLabel(u.ponPort, t.tech);
      const isOnline = u.status === "Online";
      const isWeak = isOnline && Number(u.rxDbm) <= -24 && Number(u.rxDbm) > -28;
      const isCrit = Number(u.rxDbm) <= -28 || u.status === "LOS";
      const linked = !!(u.customerUser && u.customerUser.trim());

      if (ui.onuStatus === "online" && !isOnline) return false;
      if (ui.onuStatus === "offline" && isOnline) return false;
      if (ui.onuStatus === "los" && u.status !== "LOS") return false;
      if (ui.onuStatus === "weak" && !isWeak) return false;

      if (ui.onuSource === "linked" && !linked) return false;
      if (ui.onuSource === "unlinked" && linked) return false;

      if (ui.onuPon !== "all" && pLabel !== ui.onuPon) return false;

      if (ui.onuSignal === "good" && (!isOnline || Number(u.rxDbm) <= -24)) return false;
      if (ui.onuSignal === "weak" && !isWeak) return false;
      if (ui.onuSignal === "critical" && !isCrit) return false;

      if (searchQ) {
        const vlanIds = [u.vlan, ...((u.vlans || []).map(v => v.id))].filter(Boolean).join(" ");
        const hay = `${pLabel} ${pLabel}:${u.onuIndex} ${u.ponPort} ${u.serial} vlan ${vlanIds} ${u.customerUser || ""} ${u.customerName || ""} ${u.description || ""} ${u.model || ""}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });

    const oltClock = new Date().toISOString().replace("T", " ").slice(0, 19).replace(/-/g, "/");
    const shortBrand = (o.vendor || "GPON OLT").split(" ")[0].toUpperCase() + " " + t.tech;

    return `
      <div class="olt-page">
        <!-- TOP OLT BACK BAR, SWITCHER, ACTIONS & GLOBAL USER-BY-PON TRACE -->
        <div class="olt-topbar">
          <div class="olt-topbar-row">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <button onclick="AN.backToOltList()" class="btn btn-sm btn-outline">← Back to OLTs</button>
              <div>
                <div style="font-size:15px;font-weight:800;color:#0f172a;letter-spacing:0.2px;">
                  ${esc(o.name)} <span style="font-weight:500;color:#64748b;font-size:12.5px;">· ${esc(o.vendor)} (${esc(o.ip)})</span>
                </div>
                <div style="font-size:11.5px;color:#64748b;margin-top:1px;">
                  Full-page OLT health, SFP optics, hardware faceplate, traffic history &amp; User-by-PON live trace
                </div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <button onclick="AN.readOltNow('${o.id}')" class="btn btn-xs btn-outline">↻ Read now</button>
              <button onclick="AN.openModal('editOlt', '${o.id}')" class="btn btn-xs btn-warning">Edit OLT</button>
              <button onclick="AN.deleteOlt('${o.id}')" class="btn btn-xs btn-danger">Delete OLT</button>
              <button onclick="AN.navigate('oltUnconfigured')" class="btn btn-xs btn-warning">Auto-Find (${(state.unconfiguredOnus || []).length})</button>
              <button onclick="AN.openModal('addOlt')" class="btn btn-xs btn-primary">+ Add OLT</button>
            </div>
          </div>

          <div class="olt-topbar-row" style="border-top:1px solid #f1f5f9;padding-top:10px;">
            <div class="olt-switcher">
              ${olts.map(item => {
                const isAct = item.id === o.id;
                const dotCls = item.status === "Offline" ? "offline" : (item.status === "Maintenance" ? "warn" : "online");
                return `
                  <button onclick="AN.selectOlt('${item.id}')" class="olt-pill ${isAct ? "active" : ""}">
                    <span class="olt-dot ${dotCls}"></span>
                    <span>${esc(item.name)}</span>
                    <span style="opacity:0.75;font-weight:500;">${esc(item.vendor)}</span>
                  </button>
                `;
              }).join("")}
            </div>

            <form onsubmit="AN.traceUserByPon(event)" style="display:flex;gap:6px;align-items:center;flex:1;max-width:390px;min-width:240px;">
              <input id="globalPonTraceInput" type="text" placeholder="🔍 Trace user by PPPoE, name, serial, or PON..."
                style="flex:1;height:32px;border:1px solid #cbd5e1;border-radius:8px;padding:0 10px;font-size:12px;">
              <button type="submit" class="btn btn-xs btn-primary" style="height:32px;padding:0 12px;">Trace PON</button>
            </form>
          </div>
        </div>

        <!-- ==================== PICTURE 1: OLT HEALTH ==================== -->
        <div class="olt-section-title">🖥️ OLT health</div>

        <div class="olt-kpi-4">
          <div class="olt-kpi-card">
            <div>
              <div class="olt-kpi-label">⚙ CPU</div>
              <div class="olt-kpi-val green">${o.cpuPct || 13}%</div>
            </div>
            ${this.svgRing(o.cpuPct || 13, (o.cpuPct || 13) > 80 ? "#dc2626" : "#059669", 48, "")}
          </div>

          <div class="olt-kpi-card">
            <div>
              <div class="olt-kpi-label">💾 MEMORY</div>
              <div class="olt-kpi-val green">${o.memPct || 46}%</div>
            </div>
            ${this.svgRing(o.memPct || 46, (o.memPct || 46) > 85 ? "#dc2626" : "#059669", 48, "")}
          </div>

          <div class="olt-kpi-card">
            <div>
              <div class="olt-kpi-label">BOARD TEMPERATURE</div>
              <div class="olt-kpi-val ${(o.tempC || 36) > 55 ? "red" : "green"}">${o.tempC || 36} °C</div>
              <div class="olt-kpi-sub">${(o.tempC || 36) > 55 ? "High Temp" : "Normal"}</div>
            </div>
            <div class="olt-icon-badge mint">🌡️</div>
          </div>

          <div class="olt-kpi-card">
            <div>
              <div class="olt-kpi-label">UPTIME</div>
              <div class="olt-kpi-val" style="font-size:19px;">${esc(o.uptime || "11d 2h 7m")}</div>
              <div class="olt-kpi-sub">OLT clock: ${oltClock}</div>
            </div>
            <div class="olt-icon-badge purple">🕒</div>
          </div>
        </div>

        <div class="olt-device-grid">
          <!-- Device Info Card -->
          <div class="olt-card">
            <div class="olt-card-head">
              <div class="olt-card-title">ⓘ Device</div>
            </div>
            <div class="olt-kv-list">
              <div class="olt-kv-row"><span class="olt-kv-k">Name</span><span class="olt-kv-v">${esc(o.name)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Model</span><span class="olt-kv-v">${esc(o.vendor)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Mgmt IP</span><span class="olt-kv-v">${esc(o.ip)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Firmware</span><span class="olt-kv-v">${esc(o.firmware)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Hardware</span><span class="olt-kv-v">${esc(o.hardware)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Serial</span><span class="olt-kv-v">${esc(o.serial)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">MAC</span><span class="olt-kv-v">${esc(o.mac)}</span></div>
            </div>
          </div>

          <!-- PON Port Optics (SFP) Table -->
          <div class="olt-card">
            <div class="olt-card-head">
              <div class="olt-card-title">⚡ PON port optics (SFP)</div>
              <div class="olt-card-sub">Normal: temp &lt; 55 °C · 3.13–3.47 V</div>
            </div>
            <div class="table-wrap">
              <table class="olt-sfp-table">
                <thead>
                  <tr>
                    <th>Port</th>
                    <th>Temperature</th>
                    <th>Voltage</th>
                    <th>Bias</th>
                    <th>TX power</th>
                  </tr>
                </thead>
                <tbody>
                  ${t.sfpPorts.map(p => `
                    <tr>
                      <td>
                        <button onclick="AN.tracePonPort('${p.label}')" class="olt-port-badge ${ui.onuPon === p.label ? "selected" : ""}" title="Click to trace users on ${p.label}">
                          ${p.label}
                        </button>
                      </td>
                      <td style="color:#64748b;">${p.tempC != null ? p.tempC + " °C" : "—"}</td>
                      <td style="${!p.hasSfp ? "color:#dc2626;" : ""}">${p.voltage} V</td>
                      <td>${p.bias} mA</td>
                      <td style="font-weight:700;">${p.txPower} dBm</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="text-align:right;font-size:11px;color:#64748b;margin-top:8px;">Read ${esc(o.lastReadAt)}</div>
          </div>
        </div>

        <!-- ==================== PICTURE 2: ONUS & UPLINK ==================== -->
        <div class="olt-section-title">🖥️ ONUs &amp; uplink</div>

        <div class="olt-kpi-5">
          <div class="olt-kpi-card">
            <div>
              <div class="olt-kpi-label">ONUS ONLINE</div>
              <div class="olt-kpi-val">${t.onlineListed} <span style="font-size:14px;font-weight:500;color:#64748b;">/ ${t.totalListed}</span></div>
              <div class="olt-kpi-sub">Total on OLT: ${o.onlineOnus || t.onlineListed}/${o.totalOnus || t.totalListed}</div>
            </div>
            ${this.svgRing(onlinePct, onlinePct >= 80 ? "#10b981" : "#ef4444", 50, onlinePct + "%")}
          </div>

          <div class="olt-kpi-card" style="cursor:pointer;" onclick="AN.setOltOnuFilter('onuStatus','offline')">
            <div>
              <div class="olt-kpi-label">OFFLINE</div>
              <div class="olt-kpi-val red">${t.offlineListed}</div>
              <div class="olt-kpi-sub">Click to trace offline</div>
            </div>
            <div class="olt-icon-badge red">🖥️</div>
          </div>

          <div class="olt-kpi-card" style="cursor:pointer;" onclick="AN.setOltOnuFilter('onuStatus','weak')">
            <div>
              <div class="olt-kpi-label">WEAK SIGNAL</div>
              <div class="olt-kpi-val amber">${t.weakListed}</div>
              <div class="olt-kpi-sub">Rx ≤ -24 dBm</div>
            </div>
            <div class="olt-icon-badge amber">📉</div>
          </div>

          <div class="olt-kpi-card">
            <div>
              <div class="olt-kpi-label">PRIMARY LINE</div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;line-height:1.2;">
                <span style="color:#2563eb;">↓</span> ${primaryUp.dl} Mbps <span style="color:#059669;">↑</span> ${primaryUp.ul} Mbps
              </div>
              <div class="olt-kpi-sub">
                ${esc(primaryUp.label)} · ${upCount}/${t.uplinks.length} up
                ${secondUp ? `<br>Also up: ${esc(secondUp.label)} · ↓${secondUp.dl}M ↑${Math.round(secondUp.ul * 1000)}K` : ""}
              </div>
            </div>
            <div class="olt-icon-badge blue">🔗</div>
          </div>

          <div class="olt-kpi-card">
            <div>
              <div class="olt-kpi-label">OLT STATUS</div>
              <div class="olt-kpi-val ${o.status === "Offline" ? "red" : "green"}" style="font-size:18px;">
                ${o.status === "Offline" ? "Disconnected" : "Connected"}
              </div>
              <div class="olt-kpi-sub">SNMP / Telnet live · Read ${esc(o.lastReadAt)}</div>
            </div>
            <div class="olt-icon-badge mint">💓</div>
          </div>
        </div>

        <!-- Network status + PON outage -->
        <div class="olt-two-col">
          <div class="olt-card">
            <div class="olt-card-head">
              <div class="olt-card-title">📈 Network status</div>
              <div class="olt-tf-group">
                ${["6h", "24h", "7d"].map(tf => `
                  <button onclick="AN.setOltTimeframe('netTf','${tf}')" class="olt-tf-btn ${ui.netTf === tf ? "active" : ""}">${tf}</button>
                `).join("")}
              </div>
            </div>
            <div class="olt-chart-wrap">
              <canvas id="oltNetStatusChart" style="width:100%;height:200px;display:block;"></canvas>
            </div>
            <div class="olt-chart-legend">
              <span><span style="color:#dc2626;font-weight:800;">—</span> Fiber cut (LOS)</span>
              <span><span style="color:#10b981;font-weight:800;">—</span> Online</span>
              <span><span style="color:#f97316;font-weight:800;">---</span> Power off</span>
              <span><span style="color:#eab308;font-weight:800;">···</span> Weak signal</span>
            </div>
          </div>

          <div class="olt-card">
            <div class="olt-card-head">
              <div class="olt-card-title">⚡ PON outage</div>
              <span style="background:#ffedd5;color:#c2410c;font-size:10.5px;font-weight:700;padding:3px 9px;border-radius:999px;">
                ${outagePorts.length} PON WITH OFFLINE ONUS
              </span>
            </div>
            <div class="olt-outage-list">
              ${ponListForOutage.map(p => {
                const hasDown = p.offline > 0;
                const reason = hasDown
                  ? (p.los > 0 && p.powerOff > 0
                      ? `Power off (dying gasp) · ${p.los} LOS, ${p.powerOff} power`
                      : (p.los > 0 ? `Fiber cut (LOS) · ${p.los} ONU` : `Power off (dying gasp)`))
                  : `All ${p.online} ONUs online`;
                return `
                  <div class="olt-outage-item ${hasDown ? "" : "ok"}" onclick="AN.tracePonPort('${p.label}')" title="Click to trace users on ${p.label}">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <div class="olt-icon-badge ${hasDown ? "amber" : "mint"}" style="width:30px;height:30px;font-size:14px;">
                        ${hasDown ? "⚡" : "✓"}
                      </div>
                      <div>
                        <div style="font-size:13px;font-weight:700;color:#0f172a;">${p.label}</div>
                        <div style="font-size:11.5px;color:#64748b;">${reason}</div>
                      </div>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-size:12.5px;font-weight:700;color:${hasDown ? "#dc2626" : "#059669"};">
                        ${hasDown ? `${p.offline}/${p.total} down` : `${p.online}/${p.total} up`}
                      </div>
                      <div style="font-size:11px;color:#64748b;">${hasDown ? `last ${esc(p.lastOutage)}` : "healthy"}</div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <!-- New ONUs per day + OLT hardware chassis -->
        <div class="olt-two-col">
          <div class="olt-card">
            <div class="olt-card-head">
              <div class="olt-card-title">📅 New ONUs per day <span class="olt-card-sub" style="margin-left:4px;">last 30 days</span></div>
            </div>
            <div class="olt-chart-wrap">
              <canvas id="oltNewOnusChart" style="width:100%;height:175px;display:block;"></canvas>
            </div>
            <div style="font-size:11px;color:#64748b;margin-top:8px;">
              Authorized ONUs discovered &amp; provisioned on ${esc(o.name)} over the last 30 days.
            </div>
          </div>

          <div class="olt-card">
            <div class="olt-card-head">
              <div class="olt-card-title">🖧 OLT hardware</div>
              <div class="olt-card-sub">${esc(o.vendor)} (${esc(t.tech)})</div>
            </div>

            <div class="olt-chassis">
              <div class="olt-chassis-brand">
                <div style="font-size:14px;font-weight:800;letter-spacing:0.4px;color:#f8fafc;">${esc(shortBrand)}</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${esc(o.name)}</div>
                <div style="display:flex;align-items:center;gap:6px;margin-top:10px;font-size:10px;color:#cbd5e1;">
                  <span class="olt-led ${o.status === "Offline" ? "red" : "green"}"></span> SYS
                </div>
              </div>

              <div class="olt-chassis-ports">
                <!-- PON Ports Bank -->
                <div class="olt-port-bank">
                  ${t.sfpPorts.map(p => `
                    <div class="olt-socket-wrap ${ui.onuPon === p.label ? "selected" : ""}" onclick="AN.tracePonPort('${p.label}')" title="${p.label}: ${p.online}/${p.total} online — Click to trace users">
                      <span class="olt-led ${p.led}"></span>
                      <div class="olt-socket"></div>
                      <span class="olt-socket-label">PON${p.index}</span>
                    </div>
                  `).join("")}
                </div>

                <!-- Uplink GE Ports Bank -->
                <div class="olt-port-bank" style="border-left:1px solid #334155;padding-left:12px;">
                  ${t.uplinks.map(u => `
                    <div class="olt-socket-wrap" onclick="AN.setOltTrafficUplink('${u.port}')" title="${esc(u.label)} (${u.up ? "UP " + u.dl + " Mbps" : "Down"})">
                      <span class="olt-led ${u.up ? "green" : "gray"}"></span>
                      <div class="olt-socket"></div>
                      <span class="olt-socket-label">${esc(u.short)}</span>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>

            <div class="olt-chassis-legend">
              <span><span class="olt-dot online"></span> All online / up</span>
              <span><span class="olt-dot warn"></span> Some ONUs down</span>
              <span><span class="olt-dot offline"></span> Outage</span>
              <span><span class="olt-dot unused"></span> Unused / down</span>
              <span style="margin-left:auto;font-size:11px;color:#2563eb;font-weight:600;">💡 Click any PON port to trace users</span>
            </div>
          </div>
        </div>

        <!-- ==================== PICTURE 3: TRAFFIC HISTORY ==================== -->
        <div class="olt-card">
          <div class="olt-card-head">
            <div>
              <div class="olt-card-title">Traffic history</div>
              <div class="olt-card-sub" style="margin-top:2px;">${t.uplinks.map(u => esc(u.label)).join(", ")}</div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <select onchange="AN.setOltTrafficUplink(this.value)" style="height:30px;border:1px solid #d1d5db;border-radius:8px;padding:0 10px;font-size:12px;background:#fff;">
                <option value="all" ${ui.trafficUplink === "all" ? "selected" : ""}>All uplinks</option>
                ${t.uplinks.map(u => `<option value="${u.port}" ${ui.trafficUplink === u.port ? "selected" : ""}>${esc(u.label)}</option>`).join("")}
              </select>
              <div class="olt-tf-group">
                ${["6h", "24h", "7d"].map(tf => `
                  <button onclick="AN.setOltTimeframe('trafficTf','${tf}')" class="olt-tf-btn ${ui.trafficTf === tf ? "active" : ""}">${tf}</button>
                `).join("")}
              </div>
            </div>
          </div>
          <div class="olt-chart-wrap">
            <canvas id="oltTrafficChart" style="width:100%;height:230px;display:block;cursor:crosshair;"></canvas>
            <div id="oltTrafficTooltip" class="olt-chart-tooltip"></div>
          </div>
          <div id="oltTrafficLegend" class="olt-chart-legend"></div>
        </div>

        <!-- ==================== PICTURE 3: ONUS & PORTS/TRAFFIC TABS (USER BY PON TRACE) ==================== -->
        <div class="olt-card" id="oltOnuTraceSection">
          <div class="olt-tabs">
            <button onclick="AN.setOltBottomTab('onus')" class="olt-tab-btn ${ui.bottomTab !== "ports" ? "active" : ""}">
              🖥️ ONUs (${t.oltOnus.length})
            </button>
            <button onclick="AN.setOltBottomTab('ports')" class="olt-tab-btn ${ui.bottomTab === "ports" ? "active" : ""}">
              🔌 Ports &amp; traffic
            </button>
            ${ui.onuPon !== "all" ? `
              <div style="margin-left:auto;display:flex;align-items:center;gap:6px;padding-bottom:4px;">
                <span class="badge badge-info">Tracing PON: ${esc(ui.onuPon)}</span>
                <button onclick="AN.setOltOnuFilter('onuPon','all')" class="btn btn-xs btn-outline">Show All PONs</button>
              </div>
            ` : ""}
          </div>

          ${ui.bottomTab !== "ports" ? `
            <div class="olt-filter-bar">
              <div class="olt-filter-field">
                <label>Status</label>
                <select onchange="AN.setOltOnuFilter('onuStatus', this.value)">
                  <option value="all" ${ui.onuStatus === "all" ? "selected" : ""}>All (${t.oltOnus.length})</option>
                  <option value="online" ${ui.onuStatus === "online" ? "selected" : ""}>Online (${t.onlineListed})</option>
                  <option value="offline" ${ui.onuStatus === "offline" ? "selected" : ""}>Offline (${t.offlineListed})</option>
                  <option value="los" ${ui.onuStatus === "los" ? "selected" : ""}>LOS (Fiber cut)</option>
                  <option value="weak" ${ui.onuStatus === "weak" ? "selected" : ""}>Weak signal (${t.weakListed})</option>
                </select>
              </div>

              <div class="olt-filter-field">
                <label>Source</label>
                <select onchange="AN.setOltOnuFilter('onuSource', this.value)">
                  <option value="all" ${ui.onuSource === "all" ? "selected" : ""}>All sources</option>
                  <option value="linked" ${ui.onuSource === "linked" ? "selected" : ""}>Linked to Customer</option>
                  <option value="unlinked" ${ui.onuSource === "unlinked" ? "selected" : ""}>Unlinked ONU</option>
                </select>
              </div>

              <div class="olt-filter-field">
                <label>PON port</label>
                <select onchange="AN.setOltOnuFilter('onuPon', this.value)">
                  <option value="all" ${ui.onuPon === "all" ? "selected" : ""}>All ports</option>
                  ${t.sfpPorts.map(p => `<option value="${p.label}" ${ui.onuPon === p.label ? "selected" : ""}>${p.label} (${p.total})</option>`).join("")}
                </select>
              </div>

              <div class="olt-filter-field">
                <label>Signal (Rx)</label>
                <select onchange="AN.setOltOnuFilter('onuSignal', this.value)">
                  <option value="all" ${ui.onuSignal === "all" ? "selected" : ""}>Any signal</option>
                  <option value="good" ${ui.onuSignal === "good" ? "selected" : ""}>Good (&gt; -24 dBm)</option>
                  <option value="weak" ${ui.onuSignal === "weak" ? "selected" : ""}>Weak (-24 to -28 dBm)</option>
                  <option value="critical" ${ui.onuSignal === "critical" ? "selected" : ""}>Critical (≤ -28 dBm / LOS)</option>
                </select>
              </div>

              <div class="olt-filter-field">
                <label>Search</label>
                <input id="oltOnuSearchInput" type="text" value="${esc(ui.onuSearch || "")}"
                  oninput="AN.setOltOnuFilter('onuSearch', this.value)"
                  placeholder="🔍 Customer, serial, PPPoE, description, PON...">
              </div>

              <div>
                <button onclick="AN.readOltNow('${o.id}')" class="btn btn-sm btn-outline" style="height:34px;white-space:nowrap;">↻ Read now</button>
              </div>
            </div>

            <div style="font-size:11.5px;color:#64748b;margin-bottom:10px;">
              Click a row to open the ONU (WiFi, VLAN, WAN, Connected Devices). ONUs whose OLT description (or LOID) is a customer's PPPoE username are linked automatically.
            </div>

            <div class="table-wrap">
              <table class="olt-onu-table">
                <thead>
                  <tr>
                    <th>PON / ID</th>
                    <th>Serial / MAC</th>
                    <th>VLAN</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Signal (Rx)</th>
                    <th>Customer</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredOnus.length === 0 ? `
                    <tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">No ONUs match the current PON / search filter on ${esc(o.name)}.</td></tr>
                  ` : filteredOnus.map(u => {
                    const pLabel = this.formatPonLabel(u.ponPort, t.tech);
                    const cust = (state.customers || []).find(c => c.username === u.customerUser);
                    const isOnline = u.status === "Online";
                    const isLos = u.status === "LOS";
                    const rxNum = Number(u.rxDbm);
                    const rxColor = rxNum <= -28 ? "#dc2626" : (rxNum <= -24 ? "#d97706" : "#059669");
                    const isTraced = ui.tracedOnuId === u.id;
                    const extraVlans = (u.vlans || []).filter(v => String(v.id) !== String(u.vlan));
                    return `
                      <tr class="${isTraced ? "traced-row" : ""}" onclick="AN.openOnuManage('${u.id}','wifi')">
                        <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;color:#0f172a;">
                          ${pLabel} : ${u.onuIndex}
                        </td>
                        <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#334155;">
                          ${esc(u.serial)}
                        </td>
                        <td onclick="event.stopPropagation();AN.openOnuManage('${u.id}','vlan')" title="Click to change or add VLANs">
                          <span class="olt-port-badge" style="background:#eef2ff;color:#4338ca;">VLAN ${esc(u.vlan || "—")}</span>
                          ${extraVlans.length ? `<div style="font-size:10px;color:#64748b;margin-top:2px;">+${extraVlans.length} more (${extraVlans.map(v => esc(v.id)).join(", ")})</div>` : ""}
                        </td>
                        <td style="color:#64748b;">${u.description ? esc(u.description) : "—"}</td>
                        <td>
                          ${isOnline ? `
                            <span class="olt-status-pill online">ONLINE</span>
                          ` : `
                            <span class="olt-status-pill ${isLos ? "los" : "offline"}">OFFLINE</span>
                            <div style="font-size:10.5px;color:#dc2626;margin-top:2px;">
                              ${isLos ? "Fiber cut (LOS)" : "Dying gasp (power off)"}
                            </div>
                            <div style="font-size:10px;color:#94a3b8;">since ${esc(u.since || "1 d ago")}</div>
                          `}
                        </td>
                        <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;color:${isOnline ? rxColor : "#94a3b8"};">
                          ${isOnline ? `${rxNum.toFixed(2)} dBm` : "—"}
                        </td>
                        <td onclick="event.stopPropagation()">
                          ${u.customerUser ? `
                            <div style="display:inline-flex;align-items:center;gap:8px;">
                              ${cust
                                ? `<a href="javascript:void(0)" onclick="AN.navigate('profile', ${cust.id})" style="font-weight:700;color:#0f172a;text-decoration:none;" title="Open ${esc(cust.username)} profile">${esc(cust.name || u.customerName)}</a>`
                                : `<strong style="color:#0f172a;">${esc(u.customerName || u.customerUser)}</strong>`
                              }
                              <span style="font-size:11px;color:#64748b;">(${esc(u.customerUser)})</span>
                              <button onclick="AN.unlinkOnuCustomer('${u.id}')" title="Unlink customer from this ONU"
                                style="border:none;background:transparent;cursor:pointer;color:#64748b;font-size:13px;padding:2px;">⛓️‍💥</button>
                            </div>
                          ` : `
                            <button onclick="AN.openModal('linkOnuCustomer', '${u.id}')" class="olt-link-btn">🔗 Link customer</button>
                          `}
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          ` : `
            <!-- Tab 2: Ports & traffic -->
            <div class="table-wrap">
              <table class="olt-onu-table">
                <thead>
                  <tr>
                    <th>Port</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>ONUs (Online / Offline)</th>
                    <th>Avg Rx / TX Power</th>
                    <th>Live Traffic (↓ / ↑)</th>
                    <th>Trace Users</th>
                  </tr>
                </thead>
                <tbody>
                  ${t.sfpPorts.map(p => `
                    <tr onclick="AN.tracePonPort('${p.label}')">
                      <td><span class="olt-port-badge">${p.label}</span></td>
                      <td>${esc(t.tech)} SFP</td>
                      <td><span class="olt-status-pill ${p.hasSfp ? (p.offline > 0 ? "offline" : "online") : "los"}">${p.hasSfp ? (p.offline > 0 ? "DEGRADED" : "UP") : "UNUSED"}</span></td>
                      <td><strong style="color:#059669;">${p.online}</strong> / <strong style="color:#dc2626;">${p.offline}</strong> <span style="color:#64748b;">(total ${p.total})</span></td>
                      <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${p.avgRx != null ? p.avgRx.toFixed(1) + " dBm" : "—"} / ${p.txPower} dBm</td>
                      <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;"><span style="color:#2563eb;">↓ ${p.dlMbps} Mbps</span> · <span style="color:#ea580c;">↑ ${p.ulMbps} Mbps</span></td>
                      <td onclick="event.stopPropagation()">
                        <button onclick="AN.tracePonPort('${p.label}')" class="olt-link-btn">🔍 Trace PON</button>
                      </td>
                    </tr>
                  `).join("")}
                  ${t.uplinks.filter(u => u.up).map(u => `
                    <tr>
                      <td><span class="olt-port-badge" style="background:#f1f5f9;color:#0f172a;">${esc(u.label)}</span></td>
                      <td>Uplink SFP+</td>
                      <td><span class="olt-status-pill online">UP</span></td>
                      <td style="color:#64748b;">Trunk Uplink</td>
                      <td style="color:#64748b;">10G / 1G</td>
                      <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;"><span style="color:#2563eb;">↓ ${u.dl} Mbps</span> · <span style="color:#ea580c;">↑ ${u.ul} Mbps</span></td>
                      <td><button onclick="AN.setOltTrafficUplink('${u.port}')" class="btn btn-xs btn-outline">Filter Chart</button></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  },

  drawOltDashboardCharts(state) {
    const olts = state.olts || [];
    if (!olts.length) return;
    const ui = this.ensureOltUi(state);
    if (ui.mode !== "detail") return;
    const o = olts.find(x => x.id === ui.selectedOltId) || olts[0];
    const t = this.buildOltTelemetry(state, o);

    const setupHiDPI = (canvas, cssH) => {
      if (!canvas) return null;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.parentElement ? canvas.parentElement.clientWidth : 500;
      const h = cssH;
      canvas.width = Math.max(280, w) * dpr;
      canvas.height = h * dpr;
      canvas.style.width = Math.max(280, w) + "px";
      canvas.style.height = h + "px";
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      return { ctx, w: Math.max(280, w), h };
    };

    // 1. Network Status Chart (Online, Power-off, Weak, LOS)
    const c1 = setupHiDPI(document.getElementById("oltNetStatusChart"), 200);
    if (c1) {
      const { ctx, w, h } = c1;
      const pad = { l: 34, r: 12, t: 12, b: 24 };
      const cw = w - pad.l - pad.r;
      const ch = h - pad.t - pad.b;
      const pts = ui.netTf === "6h" ? 24 : (ui.netTf === "7d" ? 36 : 48);
      const baseOnline = Math.max(4, o.onlineOnus || t.onlineListed || 68);
      const baseOff = Math.max(1, (o.totalOnus || 106) - baseOnline);
      const maxY = Math.ceil((baseOnline + baseOff + 10) / 20) * 20;

      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#e2e8f0";
      ctx.fillStyle = "#64748b";
      ctx.font = "10.5px sans-serif";
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (ch / 4) * i;
        const val = Math.round(maxY - (maxY / 4) * i);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillText(String(val), 4, y + 3);
      }

      const onlineArr = [], offArr = [], weakArr = [], losArr = [];
      for (let i = 0; i < pts; i++) {
        const dip = (i > pts * 0.72 && i < pts * 0.88) ? Math.round(baseOnline * 0.42) : ((i === Math.floor(pts * 0.65)) ? Math.round(baseOnline * 0.22) : 0);
        const jitter = ((i * 7 + t.seed) % 3) - 1;
        onlineArr.push(Math.max(0, baseOnline - dip + jitter));
        offArr.push(Math.max(0, baseOff + dip - jitter));
        weakArr.push(Math.max(1, t.weakListed + ((i + t.seed) % 2)));
        losArr.push(t.oltOnus.filter(u => u.status === "LOS").length || 1);
      }

      const drawSeries = (arr, color, dash) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.setLineDash(dash || []);
        ctx.beginPath();
        arr.forEach((v, idx) => {
          const x = pad.l + (idx / (pts - 1)) * cw;
          const y = pad.t + ch - (v / maxY) * ch;
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();
      };

      drawSeries(losArr, "#dc2626", []);
      drawSeries(weakArr, "#eab308", [2, 3]);
      drawSeries(offArr, "#f97316", [5, 3]);
      drawSeries(onlineArr, "#10b981", []);

      const xLabels = ui.netTf === "7d" ? ["6d ago", "5d", "4d", "3d", "2d", "1d", "Now"]
        : (ui.netTf === "6h" ? ["17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00"]
          : ["23:45", "02:05", "06:43", "11:21", "15:58", "19:30", "23:02"]);
      ctx.fillStyle = "#64748b";
      xLabels.forEach((lb, idx) => {
        const x = pad.l + (idx / (xLabels.length - 1)) * cw;
        ctx.fillText(lb, Math.min(w - 36, Math.max(pad.l, x - 14)), h - 6);
      });
    }

    // 2. New ONUs per day (last 30 days)
    const c2 = setupHiDPI(document.getElementById("oltNewOnusChart"), 175);
    if (c2) {
      const { ctx, w, h } = c2;
      const pad = { l: 30, r: 12, t: 10, b: 24 };
      const cw = w - pad.l - pad.r;
      const ch = h - pad.t - pad.b;
      const days = 30;
      const vals = Array.from({ length: days }, (_, i) => {
        if (i === 9) return Math.max(12, Math.min(110, o.totalOnus || 96));
        if (i === 17 || i === 19 || i === 24 || i === 25) return 2 + ((i + t.seed) % 4);
        return (i % 7 === 0) ? 1 : 0;
      });
      const maxY = Math.max(12, Math.ceil(Math.max(...vals) / 30) * 30);

      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#e2e8f0";
      ctx.fillStyle = "#64748b";
      ctx.font = "10px sans-serif";
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (ch / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillText(String(Math.round(maxY - (maxY / 4) * i)), 4, y + 3);
      }

      const barW = Math.max(4, (cw / days) - 4);
      vals.forEach((v, i) => {
        if (!v) return;
        const x = pad.l + (i / days) * cw + 2;
        const bh = Math.max(3, (v / maxY) * ch);
        const y = pad.t + ch - bh;
        ctx.fillStyle = "#2563eb";
        ctx.fillRect(x, y, barW, bh);
      });

      const dLabels = ["03 Dec", "07 Dec", "11 Dec", "15 Dec", "19 Dec", "23 Dec", "27 Dec", "01 Jan"];
      ctx.fillStyle = "#64748b";
      dLabels.forEach((lb, idx) => {
        const x = pad.l + (idx / (dLabels.length - 1)) * cw;
        ctx.fillText(lb, Math.min(w - 36, Math.max(pad.l, x - 14)), h - 6);
      });
    }

    // 3. Traffic History Chart (Interactive hover tooltip)
    const canvas3 = document.getElementById("oltTrafficChart");
    const c3 = setupHiDPI(canvas3, 230);
    if (c3) {
      const { ctx, w, h } = c3;
      const pad = { l: 42, r: 16, t: 14, b: 26 };
      const cw = w - pad.l - pad.r;
      const ch = h - pad.t - pad.b;
      const pts = 72;
      const scaleFactor = ui.trafficUplink === "all" ? 1 : (ui.trafficUplink === "GE0/3" ? 0.92 : (ui.trafficUplink === "GE0/5" ? 0.15 : 0.05));
      const dlData = [], ulData = [], labels = [];
      for (let i = 0; i < pts; i++) {
        const wave = Math.sin((i / pts) * Math.PI * 2.4 - 1.2) * 0.45 + 0.55;
        const peak = (i > pts * 0.85) ? 1.35 : (i > pts * 0.55 ? 1.05 : 0.72);
        const noise = ((Math.sin(i * 1.9 + t.seed) + 1) * 18);
        const dl = Math.max(1.2, Number(((18 + wave * 95 * peak + noise) * scaleFactor).toFixed(2)));
        const ul = Math.max(0.4, Number((dl * (0.11 + ((i * 5) % 9) * 0.01)).toFixed(2)));
        dlData.push(dl);
        ulData.push(ul);
        const hr = Math.floor((i / pts) * 24);
        const mn = Math.floor(((i / pts) * 24 - hr) * 60);
        labels.push(`01 Jan ${String(hr).padStart(2, "0")}:${String(mn).padStart(2, "0")}`);
      }

      const maxVal = Math.max(20, Math.ceil(Math.max(...dlData) / 45) * 45);
      const drawTraffic = (hoverIdx) => {
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = "#e2e8f0";
        ctx.fillStyle = "#64748b";
        ctx.font = "10.5px sans-serif";
        for (let i = 0; i <= 4; i++) {
          const y = pad.t + (ch / 4) * i;
          const val = Math.round(maxVal - (maxVal / 4) * i);
          ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
          ctx.fillText(val + "M", 4, y + 3);
        }

        // Download shaded area + line
        ctx.beginPath();
        dlData.forEach((v, i) => {
          const x = pad.l + (i / (pts - 1)) * cw;
          const y = pad.t + ch - (v / maxVal) * ch;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.lineTo(pad.l + cw, pad.t + ch);
        ctx.lineTo(pad.l, pad.t + ch);
        ctx.closePath();
        ctx.fillStyle = "rgba(37, 99, 235, 0.12)";
        ctx.fill();

        ctx.beginPath();
        dlData.forEach((v, i) => {
          const x = pad.l + (i / (pts - 1)) * cw;
          const y = pad.t + ch - (v / maxVal) * ch;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = "#2563eb";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Upload line
        ctx.beginPath();
        ulData.forEach((v, i) => {
          const x = pad.l + (i / (pts - 1)) * cw;
          const y = pad.t + ch - (v / maxVal) * ch;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // X-axis ticks
        ctx.fillStyle = "#64748b";
        for (let i = 0; i < 10; i++) {
          const idx = Math.floor((i / 9) * (pts - 1));
          const x = pad.l + (idx / (pts - 1)) * cw;
          ctx.fillText(labels[idx].slice(-5), Math.min(w - 34, Math.max(pad.l, x - 14)), h - 7);
        }

        if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < pts) {
          const x = pad.l + (hoverIdx / (pts - 1)) * cw;
          const yDl = pad.t + ch - (dlData[hoverIdx] / maxVal) * ch;
          const yUl = pad.t + ch - (ulData[hoverIdx] / maxVal) * ch;
          ctx.save();
          ctx.strokeStyle = "#94a3b8";
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ch); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = "#2563eb"; ctx.beginPath(); ctx.arc(x, yDl, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(x, yUl, 4, 0, Math.PI * 2); ctx.fill();
        }
      };

      drawTraffic(null);

      // Summary legend
      const dlNow = dlData[dlData.length - 1];
      const dlAvg = (dlData.reduce((a, b) => a + b, 0) / dlData.length).toFixed(2);
      const dlMax = Math.max(...dlData).toFixed(2);
      const ulNow = ulData[ulData.length - 1];
      const ulAvg = (ulData.reduce((a, b) => a + b, 0) / ulData.length).toFixed(2);
      const ulMax = Math.max(...ulData).toFixed(2);
      const legEl = document.getElementById("oltTrafficLegend");
      if (legEl) {
        legEl.innerHTML = `
          <span><span style="color:#2563eb;">■</span> <strong>Download</strong> · now ${dlNow.toFixed(2)} · avg ${dlAvg} · max ${dlMax} Mbps</span>
          <span><span style="color:#f97316;">■</span> <strong>Upload</strong> · now ${ulNow.toFixed(2)} · avg ${ulAvg} · max ${ulMax} Mbps</span>
        `;
      }

      // Hover tooltip handler
      const tip = document.getElementById("oltTrafficTooltip");
      if (canvas3 && tip) {
        canvas3.onmousemove = (ev) => {
          const rect = canvas3.getBoundingClientRect();
          const mx = ev.clientX - rect.left;
          const idx = Math.max(0, Math.min(pts - 1, Math.round(((mx - pad.l) / cw) * (pts - 1))));
          drawTraffic(idx);
          tip.style.display = "block";
          tip.innerHTML = `
            <div style="font-weight:700;color:#0f172a;margin-bottom:4px;">${labels[idx]}</div>
            <div style="color:#2563eb;font-weight:600;">Download : ${dlData[idx].toFixed(2)} Mbps</div>
            <div style="color:#f97316;font-weight:600;">Upload : ${ulData[idx].toFixed(2)} Mbps</div>
          `;
          const left = mx + 14 + 170 > w ? mx - 180 : mx + 14;
          tip.style.left = Math.max(8, left) + "px";
          tip.style.top = "18px";
        };
        canvas3.onmouseleave = () => {
          drawTraffic(null);
          tip.style.display = "none";
        };
      }
    }
  },

  ensureOnuUi(state) {
    if (!state.onuUi || typeof state.onuUi !== "object") {
      state.onuUi = {
        mode: "list",
        selectedOnuId: null,
        search: "",
        status: "all",
        olt: "all",
        pon: "all",
        signal: "all",
        signalTf: "24 hours",
        usageTf: "14d",
        selectedWanIdx: 0,
        clientFilter: "all",
        clientView: "table",
        clientSearch: ""
      };
    }
    if (!state.onuUi.mode) state.onuUi.mode = "list";
    return state.onuUi;
  },

  onuManufacturer(u) {
    const sn = String(u.serial || "").toUpperCase();
    const m = String(u.model || "").toUpperCase();
    if (sn.startsWith("HWTC") || m.startsWith("HG") || m.startsWith("EG") || m.startsWith("HS")) return "Huawei Technologies Co., Ltd";
    if (sn.startsWith("ZTEG") || sn.startsWith("ZICG") || m.startsWith("F6")) return "ZTE Corporation";
    if (sn.startsWith("VSOL") || m.startsWith("V28")) return "V-SOL Optical";
    if (sn.startsWith("FHTT") || m.startsWith("AN55")) return "FiberHome";
    if (sn.startsWith("CMDC") || m.startsWith("FD5")) return "C-Data Technology";
    return "GPON / EPON ONT";
  },

  renderOnus(state) {
    const onus = state.onus || [];
    onus.forEach(u => this.ensureOnuConfig(u));
    const ui = this.ensureOnuUi(state);
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // ========================================================================
    // PAGE 1 (Picture 1): ONU MANAGER — USER / ONU LIST
    // ========================================================================
    if (ui.mode !== "detail") {
      const onlineCount = onus.filter(u => u.status === "Online").length;
      const offlineCount = onus.length - onlineCount;
      const oltNames = Array.from(new Set(onus.map(u => u.olt).filter(Boolean)));
      const ponLabels = Array.from(new Set(onus.map(u => {
        const oObj = (state.olts || []).find(o => o.name === u.olt);
        return this.formatPonLabel(u.ponPort, oObj ? oObj.tech : "GPON");
      }))).sort();

      const q = (ui.search || "").trim().toLowerCase();
      const filtered = onus.filter(u => {
        const oObj = (state.olts || []).find(o => o.name === u.olt);
        const pLabel = this.formatPonLabel(u.ponPort, oObj ? oObj.tech : "GPON");
        const isOnline = u.status === "Online";
        const rx = Number(u.rxDbm);
        if (ui.status === "online" && !isOnline) return false;
        if (ui.status === "offline" && isOnline) return false;
        if (ui.status === "los" && u.status !== "LOS") return false;
        if (ui.olt !== "all" && u.olt !== ui.olt) return false;
        if (ui.pon !== "all" && pLabel !== ui.pon) return false;
        if (ui.signal === "good" && (!isOnline || rx <= -24)) return false;
        if (ui.signal === "weak" && (!isOnline || rx > -24 || rx <= -28)) return false;
        if (ui.signal === "critical" && (rx > -28 && u.status !== "LOS")) return false;
        if (q) {
          const hay = `${u.customerName || ""} ${u.customerUser || ""} ${u.serial} ${u.model || ""} ${u.olt} ${pLabel}:${u.onuIndex} ${u.description || ""} vlan ${u.vlan || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      return `
        <div class="onu-page">
          <!-- Header -->
          <div class="onu-head-row">
            <div>
              <h1 style="font-size:21px;font-weight:800;color:#0f172a;margin:0 0 3px;">ONU Manager</h1>
              <div style="font-size:12.5px;color:#64748b;">
                Customer ONUs from your OLTs and TR-069 — status, signal, WiFi (Pakistan 2.4G/5G), reboot and connected devices
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button onclick="AN.diagnoseOnus()" class="btn btn-xs btn-warning" style="background:#ffedd5;color:#c2410c;border-color:#fed7aa;height:30px;padding:0 12px;">🩺 Diagnose</button>
              <span class="onu-pill online" style="height:30px;padding:0 12px;font-size:11.5px;">${onlineCount} ONLINE</span>
              <span class="onu-pill offline" style="height:30px;padding:0 12px;font-size:11.5px;">${offlineCount} OFFLINE</span>
              <button onclick="AN.reloadOnuManager()" class="btn btn-xs btn-outline" style="height:30px;padding:0 12px;">↻ Reload</button>
              <button onclick="AN.navigate('oltUnconfigured')" class="btn btn-xs btn-primary" style="height:30px;padding:0 12px;">+ Authorize (${(state.unconfiguredOnus || []).length})</button>
            </div>
          </div>

          <!-- Filter Bar -->
          <div class="olt-card" style="padding:14px 16px;">
            <div class="onu-filter-row">
              <div class="olt-filter-field">
                <label>Search</label>
                <input id="onuMgrSearchInput" type="text" value="${esc(ui.search || "")}"
                  oninput="AN.setOnuMgrFilter('search', this.value)"
                  placeholder="🔍 Customer, serial, PPPoE, description, VLAN...">
              </div>
              <div class="olt-filter-field">
                <label>Status</label>
                <select onchange="AN.setOnuMgrFilter('status', this.value)">
                  <option value="all" ${ui.status === "all" ? "selected" : ""}>Any</option>
                  <option value="online" ${ui.status === "online" ? "selected" : ""}>Online</option>
                  <option value="offline" ${ui.status === "offline" ? "selected" : ""}>Offline</option>
                  <option value="los" ${ui.status === "los" ? "selected" : ""}>LOS (Fiber Cut)</option>
                </select>
              </div>
              <div class="olt-filter-field">
                <label>OLT</label>
                <select onchange="AN.setOnuMgrFilter('olt', this.value)">
                  <option value="all" ${ui.olt === "all" ? "selected" : ""}>Any</option>
                  ${oltNames.map(n => `<option value="${esc(n)}" ${ui.olt === n ? "selected" : ""}>${esc(n)}</option>`).join("")}
                </select>
              </div>
              <div class="olt-filter-field">
                <label>PON port</label>
                <select onchange="AN.setOnuMgrFilter('pon', this.value)">
                  <option value="all" ${ui.pon === "all" ? "selected" : ""}>Any</option>
                  ${ponLabels.map(p => `<option value="${esc(p)}" ${ui.pon === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
                </select>
              </div>
              <div class="olt-filter-field">
                <label>Signal (Rx)</label>
                <select onchange="AN.setOnuMgrFilter('signal', this.value)">
                  <option value="all" ${ui.signal === "all" ? "selected" : ""}>Any</option>
                  <option value="good" ${ui.signal === "good" ? "selected" : ""}>Good (&gt; -24 dBm)</option>
                  <option value="weak" ${ui.signal === "weak" ? "selected" : ""}>Weak (-24..-28)</option>
                  <option value="critical" ${ui.signal === "critical" ? "selected" : ""}>Critical / LOS</option>
                </select>
              </div>
              <div>
                <button onclick="AN.resetOnuMgrFilters()" class="btn btn-sm btn-outline" style="height:34px;white-space:nowrap;">⚙ All filters</button>
              </div>
            </div>
          </div>

          <!-- ONU Manager Table -->
          <div class="olt-card" style="padding:0;overflow:hidden;">
            <div class="table-wrap">
              <table class="olt-onu-table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Customer / ONU</th>
                    <th>Source</th>
                    <th>Serial</th>
                    <th>Model</th>
                    <th>PPPoE</th>
                    <th>Signal</th>
                    <th>Last seen</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.length === 0 ? `
                    <tr><td colspan="9" style="text-align:center;padding:28px;color:#64748b;">No ONUs match the selected filter.</td></tr>
                  ` : filtered.map(u => {
                    const oObj = (state.olts || []).find(o => o.name === u.olt);
                    const pLabel = this.formatPonLabel(u.ponPort, oObj ? oObj.tech : "GPON");
                    const isOnline = u.status === "Online";
                    const isLos = u.status === "LOS";
                    const linked = !!(u.customerUser && u.customerUser.trim());
                    const mfg = this.onuManufacturer(u);
                    const rx = Number(u.rxDbm);
                    const rxColor = rx <= -28 ? "#dc2626" : (rx <= -24 ? "#d97706" : "#059669");
                    return `
                      <tr onclick="AN.openOnuDetail('${u.id}')">
                        <td>
                          <span class="onu-pill ${isOnline ? "online" : (isLos ? "los" : "offline")}">${isOnline ? "ONLINE" : "OFFLINE"}</span>
                        </td>
                        <td>
                          <div style="font-weight:700;color:#0f172a;font-size:13px;">${linked ? esc(u.customerName || u.customerUser) : "Unlinked ONU"}</div>
                          <div style="font-size:11px;color:#64748b;margin-top:2px;">${esc(u.olt)} · ${pLabel}:${u.onuIndex} · ${esc(mfg)}</div>
                        </td>
                        <td>
                          <span class="onu-pill ${linked ? "tr069" : "olt"}">${linked ? "OLT + TR-069" : "OLT"}</span>
                        </td>
                        <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#0f172a;">${esc(u.serial)}</td>
                        <td style="font-weight:600;color:#334155;">${esc(u.model || "ONT")}</td>
                        <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#0f172a;">${linked ? esc(u.customerUser) : "—"}</td>
                        <td style="font-size:12px;">
                          ${isOnline
                            ? `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;color:${rxColor};">${rx.toFixed(2)} dBm</span>`
                            : `<span style="color:#64748b;">${isLos ? "Fiber cut (LOS)" : "Dying gasp (power off)"}</span>`}
                        </td>
                        <td style="color:#64748b;font-size:12px;">${esc(u.since || (isOnline ? "2 min ago" : "4 h ago"))}</td>
                        <td style="text-align:right;white-space:nowrap;" onclick="event.stopPropagation()">
                          <button onclick="AN.openOnuDetail('${u.id}')" class="onu-icon-btn blue" title="Open ONU Details">👁️</button>
                          ${linked ? `
                            <button onclick="AN.rebootOnu('${u.id}')" class="onu-icon-btn amber" title="Reboot ONU">↻</button>
                            <button onclick="AN.checkOnuSignal('${u.id}')" class="onu-icon-btn" title="Resync / Refresh Signal">🔄</button>
                          ` : ""}
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    // ========================================================================
    // PAGE 2 (Pictures 2, 3, 4): FULL-PAGE ONU / ONT DETAIL VIEW
    // ========================================================================
    const u = onus.find(x => x.id === ui.selectedOnuId) || onus[0];
    if (!u) {
      ui.mode = "list";
      return this.renderOnus(state);
    }
    this.ensureOnuConfig(u);
    const oObj = (state.olts || []).find(o => o.name === u.olt);
    const pLabel = this.formatPonLabel(u.ponPort, oObj ? oObj.tech : "GPON");
    const cust = (state.customers || []).find(c => c.username === u.customerUser);
    const isOnline = u.status === "Online";
    const isLos = u.status === "LOS";
    const linked = !!(u.customerUser && u.customerUser.trim());
    const mfg = this.onuManufacturer(u);
    const seed = Array.from(String(u.serial || u.id)).reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const liveClock = new Date().toLocaleTimeString([], { hour12: false });
    const tempC = (34.5 + (seed % 45) * 0.1).toFixed(1);
    const voltV = (3.25 + (seed % 10) * 0.01).toFixed(2);
    const biasMa = (7.2 + (seed % 35) * 0.15).toFixed(2);
    const dlNow = isOnline ? (seed % 2 === 0 ? `${(4 + (seed % 18) * 0.6).toFixed(1)} Mbps` : `${12 + (seed % 90)} kbps`) : "0 kbps";
    const ulNow = isOnline ? (seed % 2 === 0 ? `${(0.8 + (seed % 9) * 0.3).toFixed(1)} Mbps` : `${24 + (seed % 70)} kbps`) : "0 kbps";
    const wanIp = cust && cust.framedIp && cust.framedIp !== "-" ? cust.framedIp : `100.114.${120 + (seed % 120)}.${10 + (u.onuIndex || 1)}`;
    const macBehind = `${((seed) % 89 + 10).toString(16).toUpperCase()}:27:B6:43:11:${((seed * 3) % 89 + 10).toString(16).toUpperCase()}`;

    const wanIdx = Math.max(0, Math.min((u.wans.length || 1) - 1, ui.selectedWanIdx || 0));
    const activeWan = u.wans[wanIdx] || u.wans[0];

    // Client devices filter
    const allDevs = u.connectedDevices || [];
    const devOnlineCnt = allDevs.filter(d => d.online && !d.blocked).length;
    const devOfflineCnt = allDevs.length - devOnlineCnt;
    const devWifiCnt = allDevs.filter(d => String(d.iface || "").toLowerCase().includes("wifi")).length;
    const devLanCnt = allDevs.filter(d => String(d.iface || "").toLowerCase().includes("lan")).length;
    const cq = (ui.clientSearch || "").trim().toLowerCase();
    const filteredDevs = allDevs.filter(d => {
      const isOn = d.online && !d.blocked;
      if (ui.clientFilter === "online" && !isOn) return false;
      if (ui.clientFilter === "offline" && isOn) return false;
      if (ui.clientFilter === "wifi" && !String(d.iface || "").toLowerCase().includes("wifi")) return false;
      if (ui.clientFilter === "lan" && !String(d.iface || "").toLowerCase().includes("lan")) return false;
      if (cq && !`${d.name} ${d.brand || ""} ${d.ip} ${d.mac} ${d.iface}`.toLowerCase().includes(cq)) return false;
      return true;
    });

    const downGb = (3.4 + (seed % 90) * 0.12).toFixed(2);
    const upGb = (1.8 + (seed % 50) * 0.09).toFixed(2);

    const statusStrip = Array.from({ length: 24 }, (_, i) => {
      if (!isOnline && i > 18) return "down";
      if (i === 16) return "warn";
      if (i === 20) return "down";
      return "ok";
    });

    const allPorts = [
      { key: "LAN 1", label: "🔌 LAN 1" },
      { key: "LAN 2", label: "🔌 LAN 2" },
      { key: "LAN 3", label: "🔌 LAN 3" },
      { key: "LAN 4", label: "🔌 LAN 4" },
      { key: "SSID 1", label: `📶 SSID 1 · ${u.wifi.ssid24}` },
      { key: "SSID 5", label: `📶 SSID 5 · ${u.wifi.ssid5}` }
    ];

    return `
      <div class="onu-page">
        <!-- ==================== PICTURE 2: HEADER BAR ==================== -->
        <div class="onu-head-row">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <button onclick="AN.backToOnuList()" class="btn btn-sm btn-outline">← Back</button>
            <div style="font-size:22px;">📡</div>
            <div>
              <div style="font-size:18px;font-weight:800;color:#0f172a;line-height:1.2;">
                ${linked ? esc(u.customerName || u.customerUser) : esc(u.serial)}
              </div>
              <div style="display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap;">
                <span class="onu-pill ${isOnline ? "online" : (isLos ? "los" : "offline")}">${isOnline ? "ONLINE" : "OFFLINE"}</span>
                <span class="onu-pill ${linked ? "tr069" : "olt"}">${linked ? "OLT + TR-069" : "OLT"}</span>
                <span class="onu-pill model">${esc(u.model || "ONT")}</span>
                ${cust ? `<button onclick="AN.navigate('profile', ${cust.id})" class="btn btn-xs btn-outline" style="padding:1px 8px;font-size:10.5px;">Open Customer Profile →</button>` : ""}
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <button onclick="AN.diagnoseSingleOnu('${u.id}')" class="btn btn-xs btn-warning" style="background:#ffedd5;color:#c2410c;border-color:#fed7aa;height:32px;padding:0 12px;">🩺 Diagnose</button>
            <button onclick="AN.openOnuRouterPage('${u.id}','${esc(wanIp)}')" class="btn btn-xs btn-primary" style="background:#0284c7;border-color:#0284c7;height:32px;padding:0 12px;">↗ Open router</button>
            <button onclick="AN.rebootOnu('${u.id}')" class="btn btn-xs btn-warning" style="background:#ffedd5;color:#c2410c;border-color:#fed7aa;height:32px;padding:0 12px;">↻ Reboot</button>
            <button onclick="AN.checkOnuSignal('${u.id}')" class="btn btn-xs btn-outline" style="height:32px;padding:0 12px;">🔄 Resync</button>
            <button onclick="AN.deleteOnuFromDetail('${u.id}')" class="btn btn-xs btn-danger" style="background:#fee2e2;color:#b91c1c;border-color:#fecaca;height:32px;padding:0 12px;">🗑️ Delete</button>
          </div>
        </div>

        <!-- ==================== LIVE FROM OLT ==================== -->
        <div class="olt-card">
          <div class="olt-card-head">
            <div class="olt-card-title">
              Live from OLT
              <span class="onu-pill ${isOnline ? "online" : "offline"}">${isOnline ? "ONLINE" : "OFFLINE"}</span>
            </div>
            <div style="font-size:11.5px;color:#059669;font-weight:700;">● LIVE · ${liveClock} · every 5 s</div>
          </div>

          <div class="onu-live-grid">
            <div>
              <div class="onu-live-k">Rx (light at ONU)</div>
              <div class="onu-live-v" style="color:${Number(u.rxDbm) <= -28 ? "#dc2626" : (Number(u.rxDbm) <= -24 ? "#d97706" : "#059669")};">
                ${isOnline ? Number(u.rxDbm).toFixed(2) + " dBm" : "—"}
              </div>
            </div>
            <div>
              <div class="onu-live-k">Tx</div>
              <div class="onu-live-v">${isOnline ? Number(u.txDbm || 2.1).toFixed(2) + " dBm" : "—"}</div>
            </div>
            <div>
              <div class="onu-live-k">Download now</div>
              <div class="onu-live-v">${dlNow}</div>
            </div>
            <div>
              <div class="onu-live-k">Upload now</div>
              <div class="onu-live-v">${ulNow}</div>
            </div>
            <div>
              <div class="onu-live-k">Distance</div>
              <div class="onu-live-v">${u.distanceM || 1420} m</div>
            </div>
            <div>
              <div class="onu-live-k">Temperature</div>
              <div class="onu-live-v">${tempC} °C</div>
            </div>
            <div>
              <div class="onu-live-k">Voltage</div>
              <div class="onu-live-v">${voltV} V</div>
            </div>
            <div>
              <div class="onu-live-k">Bias current</div>
              <div class="onu-live-v">${biasMa} mA</div>
            </div>
          </div>

          <canvas id="onuLiveRxSpark" style="width:100%;height:32px;display:block;"></canvas>
          <div style="text-align:right;font-size:10.5px;color:#64748b;margin-top:2px;">Rx, last 2 min</div>
        </div>

        <!-- ==================== TRAFFIC / SIGNAL ==================== -->
        <div class="olt-card">
          <div class="olt-card-head">
            <div class="olt-card-title">Traffic / Signal</div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:11.5px;color:#2563eb;background:#eff6ff;padding:4px 10px;border-radius:7px;font-weight:600;">See by day and time</span>
              <div class="olt-tf-group">
                ${["24 hours", "7 days", "30 days", "90 days", "1 year"].map(tf => `
                  <button onclick="AN.setOnuDetailTf('signalTf','${tf}')" class="olt-tf-btn ${ui.signalTf === tf ? "active" : ""}">${tf}</button>
                `).join("")}
              </div>
            </div>
          </div>

          <div class="olt-two-col">
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;">
              <div style="text-align:center;font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:8px;">Traffic history</div>
              <canvas id="onuTrafficHistChart" style="width:100%;height:155px;display:block;"></canvas>
              <div class="olt-chart-legend" style="margin-top:8px;font-size:11px;">
                <span><span style="color:#2563eb;">■</span> Download · now ${dlNow}</span>
                <span><span style="color:#f97316;">■</span> Upload · now ${ulNow}</span>
              </div>
            </div>

            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;">
              <div style="text-align:center;font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:8px;">Signal &amp; status history</div>
              <canvas id="onuSignalHistChart" style="width:100%;height:138px;display:block;"></canvas>
              <div class="onu-status-strip">
                ${statusStrip.map(st => `<div class="onu-status-seg ${st}" title="${st === "ok" ? "Online" : (st === "warn" ? "Weak signal" : "Offline")}"></div>`).join("")}
              </div>
              <div class="olt-chart-legend" style="margin-top:8px;font-size:11px;">
                <span><span style="color:#2563eb;">■</span> ONU Rx · now ${Number(u.rxDbm).toFixed(2)} dBm · worst ${(Number(u.rxDbm) - 0.38).toFixed(2)} dBm</span>
                <span><span style="color:#f97316;">■</span> ONU Tx · now ${Number(u.txDbm || 2.1).toFixed(2)} dBm</span>
              </div>
            </div>
          </div>
        </div>

        <!-- ==================== DEVICE & FIBER / OLT INFO ==================== -->
        <div class="olt-two-col">
          <div class="olt-card">
            <div class="olt-card-head"><div class="olt-card-title">Device</div></div>
            <div class="olt-kv-list">
              <div class="olt-kv-row"><span class="olt-kv-k">Serial</span><span class="olt-kv-v">${esc(u.serial)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Manufacturer</span><span class="olt-kv-v">${esc(mfg)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Model</span><span class="olt-kv-v">${esc(u.model || "ONT")}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Software</span><span class="olt-kv-v">V9.0.0P1T6</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Hardware</span><span class="olt-kv-v">V9.0</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Type</span><span class="olt-kv-v">HGU</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">PPPoE user</span><span class="olt-kv-v">${esc(u.customerUser || "—")}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">WAN IP</span><span class="olt-kv-v">${isOnline ? esc(wanIp) : "—"}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Uptime</span><span class="olt-kv-v">${isOnline ? "2h 36m" : "0m"}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Last check-in</span><span class="olt-kv-v">just now</span></div>
            </div>
          </div>

          <div class="olt-card">
            <div class="olt-card-head"><div class="olt-card-title">Fiber / OLT</div></div>
            <div class="olt-kv-list">
              <div class="olt-kv-row"><span class="olt-kv-k">OLT</span><span class="olt-kv-v">${esc(u.olt)}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">PON port</span><span class="olt-kv-v">${pLabel}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">ONU number</span><span class="olt-kv-v">${u.onuIndex}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Description</span><span class="olt-kv-v">${esc(u.description || "—")}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Last OLT read</span><span class="olt-kv-v">2 min ago</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">VLAN</span><span class="olt-kv-v">${esc(u.vlan || "—")}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Distance</span><span class="olt-kv-v">${((u.distanceM || 1420) / 1000).toFixed(2)} km</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">RX signal</span><span class="olt-kv-v">${isOnline ? Number(u.rxDbm).toFixed(2) + " dBm" : "—"}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">TX signal</span><span class="olt-kv-v">${isOnline ? Number(u.txDbm || 2.1).toFixed(2) + " dBm" : "—"}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">MACs behind ONU</span><span class="olt-kv-v">${macBehind}</span></div>
              <div class="olt-kv-row"><span class="olt-kv-k">Last down</span><span class="olt-kv-v" style="color:#ea580c;">${isLos ? "Fiber cut (LOS)" : "Dying gasp (power off)"}</span></div>
            </div>
          </div>
        </div>

        <!-- ==================== PICTURE 3: INTERNET USAGE ==================== -->
        <div class="olt-card">
          <div class="olt-card-head">
            <div class="olt-card-title">📈 Internet usage</div>
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
              <span style="font-size:12px;font-weight:700;color:#0f172a;">Down ${downGb} GB <span style="font-weight:500;color:#64748b;margin-left:6px;">Up ${upGb} GB</span></span>
              <div class="olt-tf-group">
                ${["7d", "14d", "30d"].map(tf => `
                  <button onclick="AN.setOnuDetailTf('usageTf','${tf}')" class="olt-tf-btn ${ui.usageTf === tf ? "active" : ""}">${tf}</button>
                `).join("")}
              </div>
            </div>
          </div>
          <canvas id="onuUsageBarChart" style="width:100%;height:230px;display:block;"></canvas>
          <div style="display:flex;align-items:center;gap:14px;font-size:11.5px;color:#334155;margin-top:8px;">
            <span><span style="color:#1d4ed8;">■</span> Download</span>
            <span><span style="color:#14b8a6;">■</span> Upload</span>
          </div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;">From the ONU's own counters, read every 5 minutes.</div>
        </div>

        <!-- ==================== PICTURE 3: WIFI (2.4 GHz & 5 GHz — PAKISTAN PTA CHANNELS) ==================== -->
        <div class="olt-card">
          <div class="olt-card-head">
            <div class="olt-card-title">WiFi</div>
            <span class="onu-pill online">🇵🇰 Pakistan (PTA Regulatory Domain — 2.4 GHz Ch 1–13 &amp; 5 GHz UNII-1/2/3)</span>
          </div>

          <div class="onu-wifi-grid">
            <!-- 2.4 GHz Card -->
            <form onsubmit="AN.saveOnuWifiBand(event, '${u.id}', '24')" class="onu-wifi-card">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-weight:700;font-size:13.5px;color:#0f172a;">📶 WiFi</span>
                <span class="onu-pill model">2.4 GHZ</span>
              </div>
              <div class="olt-filter-field">
                <label>Network name (SSID)</label>
                <input id="onuW24Ssid" type="text" value="${esc(u.wifi.ssid24)}" required>
              </div>
              <div class="olt-filter-field">
                <label>Password</label>
                <div style="display:flex;gap:6px;">
                  <input id="onuW24Pass" type="password" placeholder="Leave empty to keep the current password" style="flex:1;">
                  <button type="button" onclick="AN.togglePwdField('onuW24Pass')" class="btn btn-xs btn-outline" title="Show/Hide Password">👁️</button>
                </div>
              </div>
              <div class="two-col" style="gap:10px;">
                <div class="olt-filter-field">
                  <label>Pakistan 2.4 GHz Channel (PTA)</label>
                  <select id="onuW24Chan">
                    ${this.PK_WIFI_24_CHANNELS.map(ch => `<option value="${ch.val}" ${String(u.wifi.channel24 || "Auto") === ch.val ? "selected" : ""}>${ch.label}</option>`).join("")}
                  </select>
                </div>
                <div class="olt-filter-field">
                  <label>Channel Width</label>
                  <select id="onuW24Width">
                    ${["20 MHz", "20/40 MHz Auto", "40 MHz"].map(w => `<option value="${w}" ${(u.wifi.width24 || "20 MHz") === w ? "selected" : ""}>${w}</option>`).join("")}
                  </select>
                </div>
              </div>
              <button type="submit" class="onu-wifi-save">Save WiFi</button>
            </form>

            <!-- 5 GHz Card -->
            <form onsubmit="AN.saveOnuWifiBand(event, '${u.id}', '5')" class="onu-wifi-card">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-weight:700;font-size:13.5px;color:#0f172a;">📶 WiFi</span>
                <span class="onu-pill model">5 GHZ</span>
              </div>
              <div class="olt-filter-field">
                <label>Network name (SSID)</label>
                <input id="onuW5Ssid" type="text" value="${esc(u.wifi.ssid5)}" required>
              </div>
              <div class="olt-filter-field">
                <label>Password</label>
                <div style="display:flex;gap:6px;">
                  <input id="onuW5Pass" type="password" placeholder="Leave empty to keep the current password" style="flex:1;">
                  <button type="button" onclick="AN.togglePwdField('onuW5Pass')" class="btn btn-xs btn-outline" title="Show/Hide Password">👁️</button>
                </div>
              </div>
              <div class="two-col" style="gap:10px;">
                <div class="olt-filter-field">
                  <label>Pakistan 5 GHz Channel (PTA)</label>
                  <select id="onuW5Chan">
                    ${this.PK_WIFI_5G_CHANNELS.map(ch => `<option value="${ch.val}" ${String(u.wifi.channel5 || "149") === ch.val ? "selected" : ""}>${ch.label}</option>`).join("")}
                  </select>
                </div>
                <div class="olt-filter-field">
                  <label>Channel Width</label>
                  <select id="onuW5Width">
                    ${["20 MHz", "40 MHz", "80 MHz", "160 MHz"].map(w => `<option value="${w}" ${(u.wifi.width5 || "80 MHz") === w ? "selected" : ""}>${w}</option>`).join("")}
                  </select>
                </div>
              </div>
              <button type="submit" class="onu-wifi-save">Save WiFi</button>
            </form>
          </div>
        </div>

        <!-- ==================== PICTURE 4: WAN & INTERNET CONNECTION PROFILES ==================== -->
        <div class="olt-card">
          <div class="olt-card-head">
            <div class="olt-card-title">🌐 WAN &amp; Internet Connection Profiles</div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button onclick="AN.readOnuWanFromDevice('${u.id}')" class="btn btn-xs btn-outline" style="height:30px;">↻ Read from ONU</button>
              <button onclick="AN.openOnuRouterPage('${u.id}','${esc(wanIp)}')" class="btn btn-xs btn-outline" style="height:30px;color:#0284c7;border-color:#bae6fd;background:#f0f9ff;">↗ Router page</button>
              <button onclick="AN.addNewOnuWanProfile('${u.id}')" class="btn btn-xs btn-success" style="height:30px;">+ Add New WAN Profile</button>
              <span class="onu-pill online" style="height:30px;padding:0 12px;">${u.wans.length} WAN PROFILE${u.wans.length > 1 ? "S" : ""} DETECTED</span>
            </div>
          </div>

          <div style="background:#e0f2fe;border:1px solid #bae6fd;color:#0369a1;border-radius:9px;padding:10px 14px;font-size:12px;margin-bottom:14px;">
            ⓘ Some details (connection mode, service type, port binding) can be refreshed live from this ONU. Press <strong>Read from ONU</strong> to reload them.
          </div>

          <div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:14px;background:#f8fafc;">
            <div style="font-size:11.5px;font-weight:700;color:#334155;margin-bottom:6px;">Select active WAN connection profile</div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <select onchange="AN.selectOnuWanProfile(this.value)" style="flex:1;min-width:240px;height:36px;border:1px solid #cbd5e1;border-radius:8px;padding:0 10px;font-size:12.5px;background:#fff;">
                ${u.wans.map((w, idx) => `<option value="${idx}" ${idx === wanIdx ? "selected" : ""}>${esc(w.name)} · ${w.enabled ? "Enabled" : "Disabled"} (VLAN ${w.vlanId})</option>`).join("")}
              </select>
              <span class="onu-pill ${activeWan.enabled ? "online" : "offline"}">${activeWan.enabled ? "ENABLED" : "DISABLED"}</span>
              <button type="button" onclick="AN.deleteOnuWanProfile('${u.id}', ${activeWan.id})" class="btn btn-xs btn-danger" style="height:34px;background:#fee2e2;color:#b91c1c;border-color:#fecaca;">🗑️ Delete Profile</button>
            </div>
          </div>

          <form onsubmit="AN.saveOnuWanDetail(event, '${u.id}', ${activeWan.id})" style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <div style="font-size:12.5px;font-weight:700;color:#0f172a;">
                Profile ${esc(activeWan.service || "TR069,INTERNET")} · <span style="color:#64748b;">${esc(activeWan.mode || "PPPoE")}</span>
              </div>
              <label style="display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;">
                <input id="onuWanEnabled" type="checkbox" ${activeWan.enabled ? "checked" : ""}> Profile enabled
              </label>
            </div>

            <div class="onu-wan-grid">
              <div class="olt-filter-field">
                <label>Connection Mode</label>
                <select id="onuWanMode">
                  ${["PPPoE", "IPoE / DHCP", "Bridge", "Static IP"].map(m => `<option value="${m}" ${(activeWan.mode || "PPPoE") === m ? "selected" : ""}>${m}</option>`).join("")}
                </select>
              </div>
              <div class="olt-filter-field">
                <label>Service Type</label>
                <select id="onuWanService">
                  ${["TR069,INTERNET", "INTERNET", "IPTV", "VOIP", "TR069"].map(s => `<option value="${s}" ${(activeWan.service || "TR069,INTERNET") === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </div>
              <div class="olt-filter-field">
                <label>Service VLAN ID</label>
                <input id="onuWanVlan" type="number" min="0" max="4094" value="${esc(activeWan.vlanId || u.vlan || 110)}" placeholder="Must match OLT VLAN">
              </div>
              <div class="olt-filter-field">
                <label>PPPoE Username</label>
                <input id="onuWanUser" type="text" value="${esc(activeWan.pppUser || u.customerUser || "")}">
              </div>
              <div class="olt-filter-field">
                <label>PPPoE Password</label>
                <div style="display:flex;gap:5px;">
                  <input id="onuWanPass" type="password" placeholder="Leave blank to keep" style="flex:1;">
                  <button type="button" onclick="AN.togglePwdField('onuWanPass')" class="btn btn-xs btn-outline">👁️</button>
                </div>
              </div>
            </div>

            <div class="onu-port-bind-box">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                <div style="font-size:12.5px;font-weight:700;color:#0f172a;">🔌 Physical LAN &amp; Wi-Fi Port Binding</div>
                <div style="font-size:11px;color:#64748b;">Which ports get internet through this WAN</div>
              </div>
              <div class="onu-port-chips">
                ${allPorts.map(p => {
                  const chk = (activeWan.boundPorts || []).includes(p.key);
                  return `
                    <label class="onu-port-chip ${chk ? "checked" : ""}">
                      <input type="checkbox" name="onuWanPorts" value="${p.key}" ${chk ? "checked" : ""}>
                      <span>${esc(p.label)}</span>
                    </label>
                  `;
                }).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:4px;">
              <div style="font-size:12px;color:#475569;">
                Active WAN IP: <strong style="color:#059669;font-family:monospace;">${isOnline ? esc(wanIp) : "—"}</strong>
                <span style="margin-left:14px;">Gateway: <strong>${isOnline ? "100.114.0.1" : "—"}</strong></span>
              </div>
              <button type="submit" class="btn btn-sm btn-primary">💾 Save WAN (${esc(activeWan.service || "INTERNET")}) Settings</button>
            </div>
          </form>
        </div>

        <!-- ==================== PICTURE 4: CONNECTED DEVICES & CLIENT HOSTS ==================== -->
        <div class="olt-card">
          <div class="olt-card-head">
            <div class="olt-card-title">
              📱 Connected Devices &amp; Client Hosts
              <span class="onu-pill model">${devOnlineCnt} Online (${allDevs.length} Total Registered)</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="olt-tf-group">
                <button onclick="AN.setOnuClientUi('clientView','table')" class="olt-tf-btn ${ui.clientView !== "cards" ? "active" : ""}">Table</button>
                <button onclick="AN.setOnuClientUi('clientView','cards')" class="olt-tf-btn ${ui.clientView === "cards" ? "active" : ""}">Cards</button>
              </div>
              <input id="onuClientSearchInput" type="text" value="${esc(ui.clientSearch || "")}"
                oninput="AN.setOnuClientUi('clientSearch', this.value)"
                placeholder="🔍 Search device, IP or MAC..."
                style="height:30px;border:1px solid #cbd5e1;border-radius:8px;padding:0 10px;font-size:12px;width:190px;">
              <button onclick="AN.refreshOnuClientsPage('${u.id}')" class="btn btn-xs btn-outline" style="height:30px;">↻ Refresh Clients</button>
            </div>
          </div>

          <div class="onu-client-pills">
            <button onclick="AN.setOnuClientUi('clientFilter','all')" class="onu-client-pill ${ui.clientFilter === "all" ? "active" : ""}">All Devices (${allDevs.length})</button>
            <button onclick="AN.setOnuClientUi('clientFilter','online')" class="onu-client-pill c-on ${ui.clientFilter === "online" ? "active" : ""}">Online (${devOnlineCnt})</button>
            <button onclick="AN.setOnuClientUi('clientFilter','offline')" class="onu-client-pill c-off ${ui.clientFilter === "offline" ? "active" : ""}">Offline (${devOfflineCnt})</button>
            <button onclick="AN.setOnuClientUi('clientFilter','wifi')" class="onu-client-pill c-wifi ${ui.clientFilter === "wifi" ? "active" : ""}">Wi-Fi (${devWifiCnt})</button>
            <button onclick="AN.setOnuClientUi('clientFilter','lan')" class="onu-client-pill c-lan ${ui.clientFilter === "lan" ? "active" : ""}">LAN (${devLanCnt})</button>
          </div>

          ${ui.clientView === "cards" ? `
            <div class="three-col" style="gap:10px;">
              ${filteredDevs.map(d => {
                const isOn = d.online && !d.blocked;
                return `
                  <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;background:#f8fafc;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <strong style="font-size:13px;color:#0f172a;">📱 ${esc(d.name)}</strong>
                      <span class="onu-pill ${isOn ? "online" : "offline"}">${d.blocked ? "BLOCKED" : (isOn ? "ONLINE" : "OFFLINE")}</span>
                    </div>
                    <div style="font-size:11.5px;color:#64748b;">${esc(d.brand)} · ${esc(d.iface)}</div>
                    <div style="font-family:monospace;font-size:11.5px;margin-top:6px;color:#2563eb;">${esc(d.ip)}</div>
                    <div style="font-family:monospace;font-size:11px;color:#475569;">${esc(d.mac)}</div>
                    <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;">
                      <span style="font-size:11px;color:#64748b;">${esc(d.speed)} · ${esc(d.signal)}</span>
                      <button onclick="AN.toggleBlockOnuClientPage('${u.id}', ${d.id})" class="btn btn-xs ${d.blocked ? "btn-success" : "btn-danger"}">${d.blocked ? "Unblock" : "Block"}</button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          ` : `
            <div class="table-wrap">
              <table class="olt-onu-table">
                <thead>
                  <tr>
                    <th>Host / Device Brand</th>
                    <th>IP &amp; Allocation</th>
                    <th>MAC Address</th>
                    <th>Interface / Band</th>
                    <th>Speed / Rate</th>
                    <th>Signal</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredDevs.length === 0 ? `
                    <tr><td colspan="8" style="text-align:center;padding:20px;color:#64748b;">No client devices found.</td></tr>
                  ` : filteredDevs.map(d => {
                    const isOn = d.online && !d.blocked;
                    return `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:10px;">
                            <div style="width:28px;height:28px;border-radius:7px;background:#eff6ff;color:#2563eb;display:flex;align-items:center;justify-content:center;font-size:13px;">📱</div>
                            <div>
                              <div style="font-weight:700;color:#0f172a;">${esc(d.name)}</div>
                              <div style="font-size:11px;color:#64748b;">${esc(d.brand || "Client")}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style="font-family:monospace;color:#2563eb;font-weight:600;">${esc(d.ip)}</div>
                          <div style="font-size:10.5px;color:#94a3b8;">DHCP</div>
                        </td>
                        <td style="font-family:monospace;color:#334155;">${esc(d.mac)}</td>
                        <td style="color:#475569;">${esc(d.iface || "—")}</td>
                        <td style="color:#475569;">${isOn ? esc(d.speed || "—") : "—"}</td>
                        <td style="color:#475569;">${isOn ? esc(d.signal || "—") : "—"}</td>
                        <td>
                          <span class="onu-pill ${d.blocked ? "los" : (isOn ? "online" : "offline")}">
                            ● ${d.blocked ? "BLOCKED" : (isOn ? "ONLINE" : "OFFLINE")}
                          </span>
                        </td>
                        <td style="text-align:right;">
                          <button onclick="AN.toggleBlockOnuClientPage('${u.id}', ${d.id})" class="btn btn-xs ${d.blocked ? "btn-success" : "btn-outline"}">
                            ${d.blocked ? "Unblock" : "Block"}
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  },

  drawOnuDetailCharts(state) {
    const ui = this.ensureOnuUi(state);
    if (ui.mode !== "detail") return;
    const u = (state.onus || []).find(x => x.id === ui.selectedOnuId) || (state.onus || [])[0];
    if (!u) return;
    const seed = Array.from(String(u.serial || u.id)).reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const setupHiDPI = (canvas, cssH) => {
      if (!canvas) return null;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.parentElement ? canvas.parentElement.clientWidth : 420;
      canvas.width = Math.max(240, w) * dpr;
      canvas.height = cssH * dpr;
      canvas.style.width = Math.max(240, w) + "px";
      canvas.style.height = cssH + "px";
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      return { ctx, w: Math.max(240, w), h: cssH };
    };

    // 1. Live Rx Sparkline
    const sp = setupHiDPI(document.getElementById("onuLiveRxSpark"), 32);
    if (sp) {
      const { ctx, w, h } = sp;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const x = (i / 39) * w;
        const y = h * 0.5 + Math.sin(i * 0.4 + seed) * 2.5;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 2. Traffic History
    const tc = setupHiDPI(document.getElementById("onuTrafficHistChart"), 155);
    if (tc) {
      const { ctx, w, h } = tc;
      const pad = { l: 34, r: 10, t: 10, b: 22 };
      const cw = w - pad.l - pad.r, ch = h - pad.t - pad.b;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#e2e8f0"; ctx.fillStyle = "#64748b"; ctx.font = "10px sans-serif";
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (ch / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillText((20 - i * 5) + "M", 3, y + 3);
      }
      const pts = 32;
      const dl = Array.from({ length: pts }, (_, i) => u.status === "Online" ? Math.max(0.4, 3 + Math.sin(i * 0.35 + seed) * 4 + (i > 22 ? 6 : 1)) : 0);
      const ul = dl.map(v => v * 0.25);
      const drawL = (arr, col, fill) => {
        ctx.beginPath();
        arr.forEach((v, i) => {
          const x = pad.l + (i / (pts - 1)) * cw;
          const y = pad.t + ch - Math.min(1, v / 20) * ch;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        if (fill) {
          ctx.save(); ctx.lineTo(pad.l + cw, pad.t + ch); ctx.lineTo(pad.l, pad.t + ch); ctx.closePath();
          ctx.fillStyle = fill; ctx.fill(); ctx.restore();
        }
        ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
      };
      drawL(dl, "#2563eb", "rgba(37,99,235,0.12)");
      drawL(ul, "#f97316", null);
      ["01:00", "05:00", "09:00", "13:00", "17:00", "21:00"].forEach((lb, i) => {
        ctx.fillText(lb, pad.l + (i / 5) * (cw - 28), h - 6);
      });
    }

    // 3. Signal & Status History (ONU Rx blue + ONU Tx orange)
    const sc = setupHiDPI(document.getElementById("onuSignalHistChart"), 138);
    if (sc) {
      const { ctx, w, h } = sc;
      const pad = { l: 30, r: 24, t: 8, b: 20 };
      const cw = w - pad.l - pad.r, ch = h - pad.t - pad.b;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#e2e8f0"; ctx.fillStyle = "#64748b"; ctx.font = "9.5px sans-serif";
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (ch / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillText(String(-14 - i), 4, y + 3);
        ctx.fillStyle = "#ea580c"; ctx.fillText(String(4 - i), w - 16, y + 3); ctx.fillStyle = "#64748b";
      }
      const pts = 24;
      const baseRx = Number(u.rxDbm || -18);
      const baseTx = Number(u.txDbm || 2.1);
      ctx.beginPath();
      for (let i = 0; i < pts; i++) {
        const x = pad.l + (i / (pts - 1)) * cw;
        const val = baseRx + Math.sin(i * 0.4 + seed) * 0.25;
        const norm = Math.max(0.05, Math.min(0.95, (val - (-22)) / 8));
        const y = pad.t + ch * (1 - norm);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 1.6; ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < pts; i++) {
        const x = pad.l + (i / (pts - 1)) * cw;
        const val = baseTx + Math.cos(i * 0.35 + seed) * 0.1;
        const norm = Math.max(0.1, Math.min(0.9, (val - 1) / 3));
        const y = pad.t + ch * (1 - norm);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#f97316"; ctx.lineWidth = 1.5; ctx.stroke();

      ["01:00", "05:00", "09:00", "13:00", "17:00", "21:00", "23:00"].forEach((lb, i) => {
        ctx.fillText(lb, pad.l + (i / 6) * (cw - 24), h - 5);
      });
    }

    // 4. Internet Usage Stacked Bar Chart (Download blue + Upload teal)
    const uc = setupHiDPI(document.getElementById("onuUsageBarChart"), 230);
    if (uc) {
      const { ctx, w, h } = uc;
      const pad = { l: 18, r: 18, t: 14, b: 28 };
      const cw = w - pad.l - pad.r, ch = h - pad.t - pad.b;
      const nDays = ui.usageTf === "7d" ? 7 : (ui.usageTf === "30d" ? 30 : 14);
      const peakIdx = Math.floor(nDays * 0.45);
      const bars = Array.from({ length: nDays }, (_, i) => {
        if (i === peakIdx) return { d: 52, u: 44 };
        const base = 3 + ((i * 7 + seed) % 7);
        return { d: base, u: Math.max(2, Math.round(base * 0.65)) };
      });
      const maxT = Math.max(...bars.map(b => b.d + b.u), 20);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#e2e8f0";
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (ch / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      }
      const slotW = cw / nDays;
      const barW = Math.min(44, Math.max(8, slotW * 0.56));
      ctx.fillStyle = "#64748b"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
      bars.forEach((b, i) => {
        const cx = pad.l + slotW * i + slotW / 2;
        const dh = (b.d / maxT) * ch;
        const uh = (b.u / maxT) * ch;
        ctx.fillStyle = "#1d63dc";
        ctx.fillRect(cx - barW / 2, pad.t + ch - dh, barW, dh);
        ctx.fillStyle = "#14c8b0";
        ctx.fillRect(cx - barW / 2, pad.t + ch - dh - uh, barW, uh);
        const dayNum = ((18 + i) % 31) + 1;
        ctx.fillStyle = "#475569";
        ctx.fillText(String(dayNum).padStart(2, "0"), cx, h - 8);
      });
      ctx.textAlign = "left";
    }
  },

  renderUnconfiguredOnus(state) {
    const list = state.unconfiguredOnus || [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>UNCONFIGURED ONUs — AUTO-FIND DISCOVERY (${list.length})</h1>
          <button onclick="AN.scanNewOnus()" class="btn btn-sm btn-primary">Scan PON Ports</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>ONU Serial (SN)</th><th>OLT Device</th><th>PON Port</th><th>Model</th><th>Rx Signal</th><th>Discovered At</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--an-muted);">No unconfigured ONUs waiting. Click "Scan PON Ports" to discover newly connected fiber ONUs.</td></tr>` : list.map(u => `
                <tr>
                  <td><strong><code>${u.serial}</code></strong></td>
                  <td><code>${u.olt}</code></td>
                  <td><code>${u.ponPort}</code></td>
                  <td>${u.model}</td>
                  <td>${this.rxBadge(u.rxDbm)}</td>
                  <td>${u.discoveredAt}</td>
                  <td><button onclick="AN.openModal('authorizeOnu', '${u.id}')" class="btn btn-xs btn-success">Authorize & Link Customer</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  },

  renderPonPorts(state) {
    const ports = state.ponPorts || [];
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>PON PORTS &amp; SPLITTERS (NAP / FAT BOXES) (${ports.length})</h1>
          <button onclick="AN.openModal('addPonPort')" class="btn btn-sm btn-primary">+ Add PON / NAP Box</button>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:1050px;">
            <thead><tr><th>OLT</th><th>PON Port</th><th>Coverage Area / Location</th><th>NAP / FAT Box</th><th>Splitter Ratio</th><th>ONU Capacity</th><th>Avg Rx Power</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${ports.length === 0 ? `<tr><td colspan="9" style="text-align:center;padding:22px;color:var(--an-muted);">No PON ports or NAP/FAT boxes added yet. Click <strong>+ Add PON / NAP Box</strong>.</td></tr>` : ports.map((p, idx) => {
                const pid = p.id || ("PON-" + (idx + 1));
                if (!p.id) p.id = pid;
                const maxO = Number(p.maxOnus || 64);
                const usedO = Number(p.usedOnus || 0);
                const pct = maxO > 0 ? Math.min(100, Math.round((usedO / maxO) * 100)) : 0;
                return `
                  <tr>
                    <td><strong><code>${p.olt}</code></strong></td>
                    <td><code>${p.port}</code></td>
                    <td>${p.area}${p.boxCode ? `<div style="font-size:11px;color:var(--an-muted);">Code: <code>${p.boxCode}</code></div>` : ""}</td>
                    <td>${p.napBoxes || 1} Splitters</td>
                    <td><span class="badge badge-info">${p.splitterRatio || "1:16"}</span></td>
                    <td>
                      <div><strong>${usedO}</strong> / ${maxO} (${pct}%)</div>
                      <div style="height:5px;background:#e2e8f0;border-radius:3px;overflow:hidden;margin-top:3px;width:90px;">
                        <div style="height:100%;width:${pct}%;background:${pct >= 85 ? "#dc2645" : pct >= 65 ? "#f59e0b" : "#16a34a"};"></div>
                      </div>
                    </td>
                    <td>${this.rxBadge(p.avgRx != null ? p.avgRx : -18.5)}</td>
                    <td><span class="badge ${p.status === "High Load" || p.status === "Maintenance" ? "badge-warning" : p.status === "LOS / Fault" ? "badge-expired" : "badge-active"}">${p.status || "Healthy"}</span></td>
                    <td>
                      <div style="display:flex;gap:4px;">
                        <button onclick="AN.openModal('editPonPort', '${pid}')" class="btn btn-xs btn-warning">Edit</button>
                        <button onclick="AN.deletePonPort('${pid}')" class="btn btn-xs btn-danger">Delete</button>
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
  },

  // --------------------------------------------------------------------------
  // MONITORING VIEWS
  // --------------------------------------------------------------------------
  renderLiveTraffic(state) {
    const online = state.customers.filter(c => c.networkStatus === "Online");
    return `
      <div class="four-col" style="margin-bottom:16px;">
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Total Uplink Download</div><div class="kpi-value" style="font-size:24px;color:#0284c7;">3.84 Gbps</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Total Uplink Upload</div><div class="kpi-value" style="font-size:24px;color:#16a34a;">940 Mbps</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Active PPPoE Sessions</div><div class="kpi-value" style="font-size:24px;color:#5b6be1;">${state.nasList.reduce((s,n)=>s+n.onlineSessions,0)}</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">IPTV Streaming Traffic</div><div class="kpi-value" style="font-size:24px;color:#d97706;">620 Mbps</div></div></div>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h1>MONITORING — REAL-TIME BANDWIDTH GRAPH (MIKROTIK / BNG)</h1>
          <button onclick="AN.refreshTraffic()" class="btn btn-sm btn-primary">Refresh Live Sample</button>
        </div>
        <div class="panel-body">
          <div class="table-wrap"><canvas id="liveTrafficCanvas" height="230" style="width:100%;min-width:460px;"></canvas></div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-header"><h2>TOP LIVE SUBSCRIBER SESSIONS (${online.length})</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Username</th><th>Package</th><th>NAS</th><th>Framed IP</th><th>IPTV Streams</th><th>Status</th></tr></thead>
            <tbody>
              ${online.map(c => `
                <tr>
                  <td><button onclick="AN.navigate('profile', ${c.id})" class="badge badge-user">${c.username}</button></td>
                  <td><strong>${c.pkg}</strong></td>
                  <td><code>${c.nas}</code></td>
                  <td><code>${c.framedIp}</code></td>
                  <td>${c.iptv.enabled ? `<span class="badge badge-info">${c.iptv.activeStreams}/${c.iptv.screens} Live</span>` : "—"}</td>
                  <td><span class="badge badge-active">Streaming</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  },

  drawLiveTrafficChart() {
    const canvas = document.getElementById("liveTrafficCanvas");
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(canvas.getBoundingClientRect().width, 460);
    const h = 230;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const times = ["20:00","20:10","20:20","20:30","20:40","20:50","21:00","21:10","21:20","Now"];
    const jitter = () => (Math.random() - 0.5) * 0.28;
    const rx = [2.9, 3.1, 3.4, 3.6, 3.5, 3.8, 3.9, 3.7, 3.85, 3.84].map(v => Math.max(0.5, v + jitter()));
    const tx = [0.7, 0.78, 0.85, 0.92, 0.88, 0.95, 1.02, 0.91, 0.96, 0.94].map(v => Math.max(0.2, v + jitter() * 0.4));
    const maxV = 5.0, padL = 54, padR = 20, padT = 28, padB = 32;
    const plotW = w - padL - padR, plotH = h - padT - padB;

    ctx.clearRect(0, 0, w, h);
    ctx.font = "12px sans-serif";
    for (let i = 0; i <= 5; i++) {
      const y = padT + plotH - (i / 5) * plotH;
      ctx.strokeStyle = "#e2e8f0"; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillStyle = "#64748b"; ctx.textAlign = "right"; ctx.fillText(i + " Gbps", padL - 8, y + 4);
    }

    function drawSeries(arr, stroke, fill) {
      ctx.beginPath();
      arr.forEach((val, idx) => {
        const x = padL + (idx / (arr.length - 1)) * plotW;
        const y = padT + plotH - (val / maxV) * plotH;
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = stroke; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.lineTo(padL + plotW, padT + plotH); ctx.lineTo(padL, padT + plotH); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
    }

    drawSeries(rx, "#0ea5e9", "rgba(14,165,233,0.14)");
    drawSeries(tx, "#22c55e", "rgba(34,197,94,0.14)");

    times.forEach((t, idx) => {
      const x = padL + (idx / (times.length - 1)) * plotW;
      ctx.fillStyle = "#64748b"; ctx.textAlign = "center"; ctx.fillText(t, x, h - 10);
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#0ea5e9"; ctx.fillRect(padL, 6, 12, 10); ctx.fillStyle = "#1e293b"; ctx.fillText("Download (Gbps)", padL + 18, 15);
    ctx.fillStyle = "#22c55e"; ctx.fillRect(padL + 140, 6, 12, 10); ctx.fillStyle = "#1e293b"; ctx.fillText("Upload (Gbps)", padL + 158, 15);
  },

  renderDeviceHealth(state) {
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>MONITORING — NAS & OLT HEALTH STATUS</h1>
          <button onclick="AN.pingAllDevices()" class="btn btn-sm btn-primary">Ping All Devices</button>
        </div>
        <div class="panel-body two-col">
          ${state.nasList.map(n => `
            <div style="border:1px solid var(--an-border);border-radius:5px;padding:14px;background:#f8fafc;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong>${n.name} (${n.vendor})</strong>
                <span class="badge badge-active">UP • 3ms</span>
              </div>
              <div style="font-size:12px;color:var(--an-muted);display:flex;justify-content:space-between;">
                <span>IP: <code>${n.ip}</code></span><span>Sessions: <strong>${n.onlineSessions}</strong></span><span>CoA: <strong>${n.coaPort}</strong></span>
              </div>
            </div>
          `).join("")}
          ${(state.olts || []).map(o => `
            <div style="border:1px solid var(--an-border);border-radius:5px;padding:14px;background:#f8fafc;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong>${o.name} (${o.vendor})</strong>
                <span class="badge badge-active">UP • ${o.tempC}°C</span>
              </div>
              <div style="font-size:12px;color:var(--an-muted);display:flex;justify-content:space-between;">
                <span>IP: <code>${o.ip}</code></span><span>CPU: <strong>${o.cpuPct}%</strong></span><span>ONUs: <strong>${o.onlineOnus}/${o.totalOnus}</strong></span>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  },

  renderOpticalAlerts(state) {
    const alerts = (state.onus || []).filter(u => u.status !== "Online" || u.rxDbm <= -24);
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>MONITORING — OPTICAL SIGNAL ALERTS (LOS / WEAK RX) (${alerts.length})</h1>
          <span class="badge badge-expired">Action Required</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>ONU Serial</th><th>Customer</th><th>OLT / PON</th><th>Rx Optical Power</th><th>Alert Status</th><th>Quick Action</th></tr></thead>
            <tbody>
              ${alerts.length === 0 ? `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--an-muted);">All fiber ONUs have healthy optical signals!</td></tr>` : alerts.map(u => `
                <tr>
                  <td><code><strong>${u.serial}</strong></code></td>
                  <td><strong>${u.customerUser}</strong> (${u.customerName})</td>
                  <td><code>${u.olt} • ${u.ponPort}</code></td>
                  <td>${this.rxBadge(u.rxDbm)}</td>
                  <td>${this.onuStatusBadge(u.status)}</td>
                  <td>
                    <div style="display:flex;gap:5px;">
                      <button onclick="AN.checkOnuSignal('${u.id}')" class="btn btn-xs btn-outline">Re-Test Rx</button>
                      <button onclick="AN.rebootOnu('${u.id}')" class="btn btn-xs btn-warning">Reboot ONU</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  },

  renderRadiusMonitor(state) {
    const s = state.superAdminSettings || {};
    const rejects = (state.invalidLogins || []).length;
    return `
      <div class="four-col" style="margin-bottom:16px;">
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">FreeRADIUS Auth (1812)</div><div class="kpi-value" style="font-size:22px;color:#16a34a;">RUNNING</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">FreeRADIUS Acct (1813)</div><div class="kpi-value" style="font-size:22px;color:#16a34a;">RUNNING</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">IPTV Sync Latency</div><div class="kpi-value" style="font-size:22px;color:#0284c7;">${state.iptvConfig.latencyMs} ms</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Recent Auth Rejects</div><div class="kpi-value" style="font-size:22px;color:#dc2645;">${rejects}</div></div></div>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h1>MONITORING — FREERADIUS & IPTV SERVICE HEALTH</h1>
          <button onclick="AN.navigate('invalidLogins')" class="btn btn-sm btn-warning">View Invalid Logins (${rejects})</button>
        </div>
        <div class="panel-body two-col" style="font-size:13px;">
          <div class="setting-group">
            <div class="setting-group-title">Ubuntu FreeRADIUS 3.x Daemon</div>
            <div>Server IP: <strong><code>${s.radiusServerIp || "127.0.0.1"}</code></strong></div>
            <div>Auth / Acct / CoA: <strong><code>${s.radiusAuthPort || 1812} / ${s.radiusAcctPort || 1813} / ${s.radiusCoaPort || 3799}</code></strong></div>
            <div>Expired Redirect Pool: <strong><code>${s.expiredRedirectPool || "expired_walled_garden"}</code></strong></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">IPTV Bridge Service</div>
            <div>Endpoint: <strong><code>${state.iptvConfig.serverUrl}</code></strong></div>
            <div>Sync Mode: <strong>${s.iptvSyncMode || "Real-Time Webhook"}</strong></div>
            <div>Last Health Check: <span class="badge badge-active">OK (${state.iptvConfig.latencyMs}ms)</span></div>
          </div>
        </div>
      </section>
    `;
  },

  ensureAlertsBackup(state) {
    if (!state.alertsBackup) {
      state.alertsBackup = {
        alertEnabled: true,
        waEnabled: true,
        emailEnabled: true,
        waNumbers: "923001234567",
        waGatewayUrl: "https://wa.airnova.pk/api/send",
        waApiKey: "",
        alertEmails: "admin@airnova.pk",
        fromEmail: "alerts@airnova.pk",
        maxLatencyMs: 80,
        maxPacketLossPct: 3,
        minBandwidthMbps: 100,
        maxCpuPct: 85,
        maxOltTempC: 60,
        alertOnMikrotikDown: true,
        alertOnOltFault: true,
        alertOnSlowInternet: true,
        alertOnOpticalLos: true,
        backupEnabled: true,
        backupTime: "03:00",
        backupEmail: "admin@airnova.pk",
        backupIncludeDb: true,
        backupIncludeRadius: true,
        backupIncludeOlt: true,
        backupIncludeSettings: true,
        lastBackupAt: "-",
        lastBackupFile: "",
        alertLogs: [],
        backupLogs: []
      };
    }
    return state.alertsBackup;
  },

  renderAlertsBackup(state) {
    const ab = this.ensureAlertsBackup(state);
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const aLogs = ab.alertLogs || [];
    const bLogs = ab.backupLogs || [];
    const cronHour = String(ab.backupTime || "03:00").split(":")[0] || "03";
    const cronMin = String(ab.backupTime || "03:00").split(":")[1] || "00";
    const cronLine = `${parseInt(cronMin, 10) || 0} ${parseInt(cronHour, 10) || 3} * * * php /var/www/airnova/api/alerts_backup.php --daily-backup`;

    return `
      <!-- 1. WHATSAPP & EMAIL FAULT ALERTS (SLOW INTERNET / MIKROTIK / OLT) -->
      <section class="panel">
        <div class="panel-header">
          <h1>ALERTS — SLOW INTERNET, MIKROTIK &amp; OLT FAULT WARNINGS (WHATSAPP + EMAIL)</h1>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" onclick="AN.runLiveHealthMonitor()" class="btn btn-sm btn-warning">⚡ Run Health Check Now</button>
            <button type="button" onclick="AN.testFaultAlert('whatsapp')" class="btn btn-sm btn-success">💬 Test WhatsApp</button>
            <button type="button" onclick="AN.testFaultAlert('email')" class="btn btn-sm btn-primary">✉ Test Email</button>
          </div>
        </div>
        <form onsubmit="AN.saveAlertsConfig(event)" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
          <div style="padding:10px 12px;background:#fefce8;border:1px solid #fde047;border-radius:6px;font-size:12px;color:#713f12;">
            <strong>Auto-Warning Engine:</strong> Jab bhi <strong>Internet slow</strong> ho (High Latency / Packet Loss / Low Uplink), ya <strong>MikroTik / NAS</strong> offline/overload ho, ya <strong>OLT / ONU Optical LOS / High Temp</strong> kharabi aaye — system foran <strong>WhatsApp</strong> aur <strong>Email</strong> par warning bhejega.
          </div>

          <div class="three-col">
            <label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;cursor:pointer;">
              <input type="checkbox" id="abAlertEn" ${ab.alertEnabled ? "checked" : ""} /> Enable Auto Health Warnings
            </label>
            <label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;cursor:pointer;">
              <input type="checkbox" id="abWaEn" ${ab.waEnabled ? "checked" : ""} /> Send Warnings on WhatsApp
            </label>
            <label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;cursor:pointer;">
              <input type="checkbox" id="abEmailEn" ${ab.emailEnabled ? "checked" : ""} /> Send Warnings on Email
            </label>
          </div>

          <div class="two-col">
            <div>
              <label class="form-label">Admin WhatsApp Number(s) (comma-separated, 923XX...)</label>
              <input id="abWaNumbers" class="form-ctrl" value="${esc(ab.waNumbers)}" placeholder="923001234567, 923117654321" />
            </div>
            <div>
              <label class="form-label">Admin Warning Email(s) (comma-separated)</label>
              <input id="abAlertEmails" class="form-ctrl" value="${esc(ab.alertEmails)}" placeholder="admin@airnova.pk, noc@airnova.pk" />
            </div>
          </div>

          <div class="three-col">
            <div>
              <label class="form-label">WhatsApp Gateway / Webhook URL</label>
              <input id="abWaUrl" class="form-ctrl" value="${esc(ab.waGatewayUrl)}" placeholder="https://wa.airnova.pk/api/send" />
            </div>
            <div>
              <label class="form-label">WhatsApp API Key / Token (Optional)</label>
              <input id="abWaKey" class="form-ctrl" value="${esc(ab.waApiKey)}" placeholder="Bearer / API Token" />
            </div>
            <div>
              <label class="form-label">Sender / From Email</label>
              <input id="abFromEmail" class="form-ctrl" value="${esc(ab.fromEmail)}" placeholder="alerts@airnova.pk" />
            </div>
          </div>

          <div class="four-col">
            <div>
              <label class="form-label">Slow Internet Ping Threshold (ms)</label>
              <input id="abMaxLat" type="number" class="form-ctrl" value="${ab.maxLatencyMs}" min="10" />
            </div>
            <div>
              <label class="form-label">Max Packet Loss (%)</label>
              <input id="abMaxLoss" type="number" class="form-ctrl" value="${ab.maxPacketLossPct}" min="1" />
            </div>
            <div>
              <label class="form-label">MikroTik / OLT High CPU (%)</label>
              <input id="abMaxCpu" type="number" class="form-ctrl" value="${ab.maxCpuPct}" min="30" max="100" />
            </div>
            <div>
              <label class="form-label">OLT High Temp Warning (°C)</label>
              <input id="abMaxTemp" type="number" class="form-ctrl" value="${ab.maxOltTempC}" min="35" max="90" />
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12px;">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="abOnSlow" ${ab.alertOnSlowInternet ? "checked" : ""} /> Slow Internet / High Ping</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="abOnMk" ${ab.alertOnMikrotikDown ? "checked" : ""} /> MikroTik / NAS Down or Overload</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="abOnOlt" ${ab.alertOnOltFault ? "checked" : ""} /> OLT Offline / High Temp</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="abOnLos" ${ab.alertOnOpticalLos ? "checked" : ""} /> Fiber Optical LOS (&lt; -27 dBm)</label>
          </div>

          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Save Alert Settings</button>
          </div>
        </form>
      </section>

      <!-- 2. DAILY AUTOMATIC EMAIL BACKUP -->
      <section class="panel">
        <div class="panel-header">
          <h1>DAILY AUTOMATIC BACKUP TO EMAIL</h1>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" onclick="AN.runDailyBackupNow(true)" class="btn btn-sm btn-success">📧 Send Backup to Email Now</button>
            <button type="button" onclick="AN.downloadFullBackupNow()" class="btn btn-sm btn-outline">⬇ Download Backup (.json)</button>
          </div>
        </div>
        <form onsubmit="AN.saveBackupConfig(event)" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
          <div class="three-col">
            <label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;cursor:pointer;">
              <input type="checkbox" id="bkEnabled" ${ab.backupEnabled ? "checked" : ""} /> Enable Daily Auto Email Backup
            </label>
            <div>
              <label class="form-label">Daily Send Time (PKT)</label>
              <input id="bkTime" type="time" class="form-ctrl" value="${esc(ab.backupTime || "03:00")}" />
            </div>
            <div>
              <label class="form-label">Backup Recipient Email(s) *</label>
              <input id="bkEmail" class="form-ctrl" value="${esc(ab.backupEmail)}" required placeholder="admin@airnova.pk" />
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12px;">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="bkIncDb" ${ab.backupIncludeDb ? "checked" : ""} /> SQLite / MySQL Database</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="bkIncRad" ${ab.backupIncludeRadius ? "checked" : ""} /> Customers, Packages &amp; FreeRADIUS</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="bkIncOlt" ${ab.backupIncludeOlt ? "checked" : ""} /> NAS, OLT, ONU &amp; PON Splitters</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="bkIncSet" ${ab.backupIncludeSettings ? "checked" : ""} /> ISP Panels, Dealers &amp; Settings</label>
          </div>

          <div style="padding:9px 11px;background:#f8fafc;border:1px solid var(--an-border);border-radius:6px;font-size:11.5px;">
            <strong>Ubuntu Daily Cron Schedule:</strong>
            <code style="display:block;margin-top:4px;padding:6px 8px;background:#0f172a;color:#e2e8f0;border-radius:4px;overflow-x:auto;">${esc(cronLine)}</code>
            <div style="margin-top:4px;color:var(--an-muted);">Last Backup: <strong>${esc(ab.lastBackupAt || "-")}</strong> ${ab.lastBackupFile ? `• File: <code>${esc(ab.lastBackupFile)}</code>` : ""}</div>
          </div>

          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Save Daily Backup Schedule</button>
          </div>
        </form>
      </section>

      <!-- 3. RECENT WARNING & BACKUP LOGS -->
      <div class="two-col">
        <section class="panel" style="margin:0;">
          <div class="panel-header"><h2>RECENT FAULT WARNINGS (${aLogs.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Time</th><th>Fault / Trigger</th><th>Channel</th><th>Status</th></tr></thead>
              <tbody>
                ${aLogs.length === 0 ? `<tr><td colspan="4" style="text-align:center;padding:16px;color:var(--an-muted);">No warnings triggered yet. Click <strong>Run Health Check Now</strong> or <strong>Test WhatsApp/Email</strong>.</td></tr>` : aLogs.slice(0, 15).map(l => `
                  <tr>
                    <td style="white-space:nowrap;font-size:11.5px;">${esc(l.time)}</td>
                    <td><strong>${esc(l.title)}</strong><div style="font-size:11px;color:var(--an-muted);">${esc(l.detail)}</div></td>
                    <td><span class="badge badge-info">${esc(l.channel)}</span></td>
                    <td><span class="badge ${l.ok ? "badge-active" : "badge-warning"}">${esc(l.status)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel" style="margin:0;">
          <div class="panel-header"><h2>DAILY EMAIL BACKUP LOGS (${bLogs.length})</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Time</th><th>Backup File</th><th>Email To</th><th>Status</th></tr></thead>
              <tbody>
                ${bLogs.length === 0 ? `<tr><td colspan="4" style="text-align:center;padding:16px;color:var(--an-muted);">No daily backups sent yet. Click <strong>Send Backup to Email Now</strong>.</td></tr>` : bLogs.slice(0, 15).map(l => `
                  <tr>
                    <td style="white-space:nowrap;font-size:11.5px;">${esc(l.time)}</td>
                    <td><code>${esc(l.file)}</code><div style="font-size:10.5px;color:var(--an-muted);">${esc(l.size || "")}</div></td>
                    <td style="font-size:11.5px;">${esc(l.email)}</td>
                    <td><span class="badge ${l.ok ? "badge-active" : "badge-warning"}">${esc(l.status)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  },

  // --------------------------------------------------------------------------
  // WHATSAPP EXPIRY REMINDERS (7d / 3d / 1d / Expired), WELCOME MSG,
  // CUSTOM TEMPLATES, DELIVERY REPORT & PUBLIC NOTES
  // --------------------------------------------------------------------------
  DEFAULT_WA_TEMPLATES: {
    welcome: "السلام علیکم {name}! {brand} فائبر انٹرنیٹ میں خوش آمدید۔\nیوزرنیم: {username}\nپاسورڈ: {password}\nپینل: {panel}\nہیلپ لائن: {support_phone}",
    d7: "السلام علیکم {name}، آپ کا انٹرنیٹ پیکج ({package}) 7 دن بعد ({expiry}) کو ایکسپائر ہو جائے گا۔ برائے مہربانی وقت پر رینیو کروا لیں۔ شکریہ! — {brand}",
    d3: "یاد دہانی: محترم {name} ({username})، آپ کا انٹرنیٹ پیکج ({package}) صرف 3 دن بعد ({expiry}) کو ایکسپائر ہونے والا ہے۔ برائے مہربانی ریچارج کروائیں۔ — {brand}",
    d1: "ضروری اطلاع: محترم {name} ({username})، آپ کا انٹرنیٹ پیکج کل ({expiry}) کو ایکسپائر ہو جائے گا! سروس بند ہونے سے بچنے کے لیے فوری رینیو کروائیں۔ — {brand}",
    expired: "السلام علیکم {name} ({username})، آپ کا انٹرنیٹ پیکج آج ({expiry}) کو ایکسپائر ہو گیا ہے۔ انٹرنیٹ دوبارہ بحال کروانے کے لیے اپنے ڈیلر سے رابطہ کریں۔ ہیلپ لائن: {support_phone} — {brand}"
  },

  ensureWaAutomation(state) {
    if (!state.waAutomation || typeof state.waAutomation !== "object") {
      state.waAutomation = {
        enabled: true,
        gatewayUrl: "http://127.0.0.1:3099/send",
        sessionId: "superadmin",
        apiKey: "",
        supportPhone: "0300-1110001",
        sendTime: "10:00",
        sendWelcome: true,
        send7d: true,
        send3d: true,
        send1d: true,
        sendExpired: true,
        _urduMigratedV1: true,
        templates: Object.assign({}, this.DEFAULT_WA_TEMPLATES)
      };
    }
    if (!state.waAutomation.templates) state.waAutomation.templates = Object.assign({}, this.DEFAULT_WA_TEMPLATES);
    if (!state.waAutomation._urduMigratedV1) {
      const t = state.waAutomation.templates;
      if (!t.welcome || /Assalam-o-Alaikum \{name\}! \{brand\} Fiber me khush amdeed/i.test(t.welcome)) t.welcome = this.DEFAULT_WA_TEMPLATES.welcome;
      if (!t.d7 || /7 din baad/i.test(t.d7)) t.d7 = this.DEFAULT_WA_TEMPLATES.d7;
      if (!t.d3 || /sirf 3 din me/i.test(t.d3)) t.d3 = this.DEFAULT_WA_TEMPLATES.d3;
      if (!t.d1 || /internet kal/i.test(t.d1)) t.d1 = this.DEFAULT_WA_TEMPLATES.d1;
      if (!t.expired || /aaj \(\{expiry\}\) ko EXPIRE/i.test(t.expired)) t.expired = this.DEFAULT_WA_TEMPLATES.expired;
      state.waAutomation._urduMigratedV1 = true;
    }
    Object.keys(this.DEFAULT_WA_TEMPLATES).forEach(k => {
      if (!state.waAutomation.templates[k]) state.waAutomation.templates[k] = this.DEFAULT_WA_TEMPLATES[k];
    });
    if (!Array.isArray(state.waDeliveryLogs)) state.waDeliveryLogs = [];
    if (!Array.isArray(state.publicNotes)) {
      state.publicNotes = [];
    }
    if (!state.waUi) state.waUi = { logFilter: "all" };
    return state.waAutomation;
  },

  formatWaMessage(tpl, cust, state) {
    const wa = this.ensureWaAutomation(state);
    const brand = (state.brand && state.brand.name) ? state.brand.name : "AirNova ISP";
    const ltr = (v) => {
      const s = String(v == null ? "" : v).trim();
      return s ? `\u202A\u200E${s}\u200E\u202C` : "";
    };
    const cleanPhone = (v) => {
      const d = String(v == null ? "" : v).replace(/[^\d+]+/g, "");
      return d ? `\u202A\u200E${d}\u200E\u202C` : "";
    };
    const map = {
      "{name}": (cust && cust.name) || "کسٹمر",
      "{username}": ltr((cust && cust.username) || ""),
      "{password}": ltr((cust && cust.password) || ""),
      "{package}": ltr((cust && cust.pkg) || "فائبر انٹرنیٹ"),
      "{expiry}": ltr((cust && cust.expiry) || "N/A"),
      "{panel}": (cust && cust.panelName) || "Local RADIUS",
      "{brand}": brand,
      "{support_phone}": cleanPhone(wa.supportPhone || "03009058945")
    };
    let out = String(tpl || "");
    Object.keys(map).forEach(k => { out = out.split(k).join(map[k]); });
    return out;
  },

  renderWhatsAppAutomation(state) {
    const wa = this.ensureWaAutomation(state);
    const logs = state.waDeliveryLogs || [];
    const notes = state.publicNotes || [];
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const filter = (state.waUi && state.waUi.logFilter) || "all";
    const filteredLogs = logs.filter(l => filter === "all" || String(l.type || "").toLowerCase() === filter);
    const deliveredCnt = logs.filter(l => l.status === "DELIVERED").length;
    const failedCnt = logs.filter(l => l.status === "FAILED").length;
    const queuedCnt = logs.length - deliveredCnt - failedCnt;
    const panels = Array.from(new Set(["Local RADIUS", ...(state.ispPanels || []).map(p => p.name)]));
    const cities = Array.from(new Set((state.customers || []).map(c => c.city).filter(Boolean)));
    const brandName = (state.brand && state.brand.name) ? state.brand.name : "AirNova ISP";
    const defaultTestMsg = `السلام علیکم! یہ ${brandName} کی طرف سے واٹس ایپ API کا ٹیسٹ میسج ہے۔ اگر آپ کو یہ میسج موصول ہو گیا ہے تو آپ کا واٹس ایپ سسٹم بالکل درست کام کر رہا ہے۔ شکریہ!`;

    return `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <!-- 1. WHATSAPP QR CODE CONNECTION & EXPIRY REMINDER SCHEDULE -->
        <section class="panel" style="margin:0;">
          <div class="panel-header">
            <h1>💬 WHATSAPP API (QR CODE SCAN), EXPIRY REMINDERS (7D / 3D / 1D / EXPIRED) &amp; WELCOME</h1>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" onclick="AN.runWaExpiryRemindersNow()" class="btn btn-xs btn-warning">▶ Run Expiry Reminders Now</button>
              <button type="button" onclick="const el=document.getElementById('waTestPluginCard'); if(el){el.scrollIntoView({behavior:'smooth'});}" class="btn btn-xs btn-success">🧪 Test WhatsApp Message</button>
            </div>
          </div>
          <form onsubmit="AN.saveWaAutomation(event)" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
            <div class="two-col" style="align-items:stretch;gap:16px;">
              <!-- Left: Direct QR Code Scan Box -->
              <div style="border:1.5px solid ${wa.connected ? "#22c55e" : "#cbd5e1"};background:${wa.connected ? "#f0fdf4" : "#f8fafc"};border-radius:12px;padding:16px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;">
                <div>
                  ${wa.connected
                    ? `<span class="badge badge-active" style="font-size:12.5px;padding:4px 12px;">● WhatsApp Connected ${wa.connectedPhone ? "(" + esc(wa.connectedPhone) + ")" : ""}</span>`
                    : `<span class="badge badge-warning" style="font-size:12.5px;padding:4px 12px;">● WhatsApp Not Connected — Scan QR Code</span>`}
                </div>
                <div id="waAutoQrBox" style="min-height:210px;display:flex;align-items:center;justify-content:center;">
                  ${wa.connected
                    ? `<div style="padding:18px;color:#15803d;font-weight:700;font-size:13.5px;">✅ WhatsApp API Live &amp; Ready!<div style="font-size:11.5px;font-weight:500;color:#166534;margin-top:6px;">Session: <code>${esc(wa.sessionId || "superadmin")}</code><br>اب ویلکم، 7/3/1 دن، ایکسپائری اور ٹیسٹ میسجز خودکار جائیں گے۔</div></div>`
                    : (wa.qrDataUrl
                        ? `<img src="${wa.qrDataUrl}" alt="Scan WhatsApp QR" style="width:210px;height:210px;border-radius:8px;background:#fff;padding:8px;border:1px solid #cbd5e1;box-shadow:0 2px 8px rgba(0,0,0,0.06);" />`
                        : `<div style="padding:20px;color:#64748b;font-size:12.5px;max-width:260px;">نیچے <strong>📡 Generate Live QR Code</strong> پر کلک کریں، پھر اپنے فون کے <strong>WhatsApp → Linked Devices</strong> سے اسکین کریں۔</div>`)}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                  ${wa.connected
                    ? `<button type="button" onclick="AN.disconnectWaAutoQr()" class="btn btn-xs btn-danger">Disconnect WhatsApp</button>`
                    : `<button type="button" onclick="AN.connectWaAutoQr()" class="btn btn-sm btn-success">📡 Generate / Scan Live QR Code</button>`}
                  <button type="button" onclick="AN.checkWaAutoStatus(false)" class="btn btn-xs btn-outline">↻ Check Status</button>
                </div>
                <div style="font-size:11px;color:#64748b;">
                  1) WhatsApp کھولیں → 2) <strong>Linked Devices</strong> → 3) <strong>Link a Device</strong> → 4) QR اسکین کریں
                </div>
              </div>

              <!-- Right: Clean Settings (No manual URL needed!) -->
              <div style="display:flex;flex-direction:column;gap:12px;justify-content:space-between;">
                <input id="waAutoUrl" type="hidden" value="${esc(wa.gatewayUrl || "http://127.0.0.1:3099/send")}" />
                <div class="two-col" style="gap:10px;">
                  <div>
                    <label class="form-label">WhatsApp Session Account</label>
                    <select id="waAutoSession" class="form-ctrl" onchange="AN.changeWaAutoSession(this.value)">
                      <option value="superadmin" ${(wa.sessionId || "superadmin") === "superadmin" ? "selected" : ""}>Super Admin (Main WhatsApp)</option>
                      ${(state.dealers || []).map(d => `<option value="dealer_${esc(d.id)}" ${wa.sessionId === "dealer_" + d.id ? "selected" : ""}>Dealer: ${esc(d.name)}</option>`).join("")}
                      ${(state.subDealers || []).map(sd => `<option value="subdealer_${esc(sd.id)}" ${wa.sessionId === "subdealer_" + sd.id ? "selected" : ""}>Sub-Dealer: ${esc(sd.name)}</option>`).join("")}
                    </select>
                  </div>
                  <div>
                    <label class="form-label">Daily Reminder Time (PKT)</label>
                    <input id="waAutoTime" type="time" class="form-ctrl" value="${esc(wa.sendTime || "10:00")}" />
                  </div>
                </div>
                <div>
                  <label class="form-label">Support / Helpline WhatsApp Number ({support_phone})</label>
                  <input id="waAutoSupport" class="form-ctrl" value="${esc(wa.supportPhone || "")}" placeholder="0300-1110001" maxlength="12" oninput="AN.formatPkMobile(this)" />
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:12px;padding:12px;background:#f8fafc;border:1px solid var(--an-border);border-radius:8px;font-size:12.5px;">
                  <label style="display:inline-flex;align-items:center;gap:6px;font-weight:700;cursor:pointer;"><input type="checkbox" id="waAutoEn" ${wa.enabled ? "checked" : ""} /> Enable Auto WhatsApp</label>
                  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="waAutoWelcome" ${wa.sendWelcome ? "checked" : ""} /> ✅ نیا یوزر ویلکم</label>
                  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="waAuto7d" ${wa.send7d ? "checked" : ""} /> 📅 7 دن پہلے</label>
                  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="waAuto3d" ${wa.send3d ? "checked" : ""} /> 📅 3 دن پہلے</label>
                  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="waAuto1d" ${wa.send1d ? "checked" : ""} /> ⏰ 1 دن پہلے</label>
                  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="waAutoExp" ${wa.sendExpired ? "checked" : ""} /> 🔴 ایکسپائری ڈے</label>
                </div>
              </div>
            </div>

            <!-- 2. CUSTOMIZABLE URDU MESSAGE TEMPLATES -->
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:9px 12px;font-size:12px;color:#1e3a8a;">
              <strong>Variables استعمال کریں:</strong>
              <code>{name}</code> <code>{username}</code> <code>{password}</code> <code>{package}</code> <code>{expiry}</code> <code>{panel}</code> <code>{brand}</code> <code>{support_phone}</code>
            </div>

            <div class="two-col" style="gap:12px;">
              <div>
                <label class="form-label">1. نیا یوزر ویلکم میسج (New User Welcome — اردو)</label>
                <textarea id="waTplWelcome" dir="rtl" class="form-ctrl" rows="3" style="height:auto;font-family:inherit;line-height:1.6;">${esc(wa.templates.welcome)}</textarea>
              </div>
              <div>
                <label class="form-label">2. ایکسپائری سے 7 دن پہلے کا میسج (7 Days Before — اردو)</label>
                <textarea id="waTpl7d" dir="rtl" class="form-ctrl" rows="3" style="height:auto;font-family:inherit;line-height:1.6;">${esc(wa.templates.d7)}</textarea>
              </div>
              <div>
                <label class="form-label">3. ایکسپائری سے 3 دن پہلے کا میسج (3 Days Before — اردو)</label>
                <textarea id="waTpl3d" dir="rtl" class="form-ctrl" rows="3" style="height:auto;font-family:inherit;line-height:1.6;">${esc(wa.templates.d3)}</textarea>
              </div>
              <div>
                <label class="form-label">4. ایکسپائری سے 1 دن پہلے کا میسج (1 Day Before — اردو)</label>
                <textarea id="waTpl1d" dir="rtl" class="form-ctrl" rows="3" style="height:auto;font-family:inherit;line-height:1.6;">${esc(wa.templates.d1)}</textarea>
              </div>
            </div>
            <div>
              <label class="form-label">5. ایکسپائری والے دن کا میسج (On Expiry Day — اردو)</label>
              <textarea id="waTplExp" dir="rtl" class="form-ctrl" rows="2" style="height:auto;font-family:inherit;line-height:1.6;">${esc(wa.templates.expired)}</textarea>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" onclick="AN.resetWaTemplates()" class="btn btn-xs btn-outline">🇵🇰 Reset Urdu Default Templates (اردو)</button>
              <button type="submit" class="btn btn-sm btn-primary">💾 Save WhatsApp Settings &amp; Templates</button>
            </div>
          </form>
        </section>

        <!-- 2. WHATSAPP TEST MESSAGE PLUGIN (LIVE TESTER) -->
        <section id="waTestPluginCard" class="panel" style="margin:0;border:1.5px solid #16a34a;">
          <div class="panel-header" style="background:#f0fdf4;">
            <h2 style="color:#166534;">🧪 WHATSAPP TEST MESSAGE PLUGIN (لائیو ٹیسٹ میسج چیک کریں)</h2>
            <span class="badge ${wa.connected ? "badge-active" : "badge-warning"}">${wa.connected ? "Gateway Ready" : "Scan QR Above First"}</span>
          </div>
          <form onsubmit="AN.sendCustomWaTest(event)" class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
            <div class="two-col" style="gap:12px;">
              <div>
                <label class="form-label">اپنا واٹس ایپ نمبر لکھیں (Test Mobile Number) *</label>
                <input id="waTestPhone" class="form-ctrl" value="${esc(wa.supportPhone || "")}" placeholder="0300-1234567 یا 923001234567" required />
                <div style="font-size:11px;color:#64748b;margin-top:3px;">جس نمبر پر آپ ٹیسٹ میسج وصول کرنا چاہتے ہیں وہ نمبر یہاں لکھیں۔</div>
              </div>
              <div>
                <label class="form-label">ٹیسٹ میسج کی قسم منتخب کریں (Select Template)</label>
                <select id="waTestTpl" class="form-ctrl" onchange="AN.fillWaTestTemplate(this.value)">
                  <option value="custom">🧪 ٹیسٹ میسج (Custom Urdu Test)</option>
                  <option value="welcome">✅ نیا یوزر ویلکم میسج (Welcome)</option>
                  <option value="d7">📅 7 دن پہلے کا ریمائنڈر (7 Days)</option>
                  <option value="d3">📅 3 دن پہلے کا ریمائنڈر (3 Days)</option>
                  <option value="d1">⏰ 1 دن پہلے کا ریمائنڈر (1 Day)</option>
                  <option value="expired">🔴 ایکسپائری ڈے میسج (Expired)</option>
                </select>
              </div>
            </div>
            <div>
              <label class="form-label">ٹیسٹ میسج کا متن (Urdu Message Preview — آپ ایڈٹ بھی کر سکتے ہیں)</label>
              <textarea id="waTestMsg" dir="rtl" class="form-ctrl" rows="3" style="height:auto;font-family:inherit;line-height:1.6;" required>${esc(defaultTestMsg)}</textarea>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <div id="waTestResult" style="font-size:12.5px;font-weight:600;color:#475569;"></div>
              <button type="submit" id="waTestSendBtn" class="btn btn-sm btn-success">📤 Send Test WhatsApp (ٹیسٹ میسج بھیجیں)</button>
            </div>
          </form>
        </section>

        <!-- 3. PUBLIC NOTES & BULK WHATSAPP BROADCAST -->
        <div class="two-col" style="align-items:start;">
          <section class="panel" style="margin:0;">
            <div class="panel-header"><h2>📢 PUBLIC NOTES &amp; NOTICE BOARD (${notes.length})</h2></div>
            <div class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
              <form onsubmit="AN.addPublicNote(event)" style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--an-border);">
                <div class="two-col" style="gap:8px;">
                  <div><label class="form-label">Notice Title *</label><input id="pnTitle" class="form-ctrl" placeholder="e.g. Fiber Maintenance Alert" required /></div>
                  <div>
                    <label class="form-label">Visible To</label>
                    <select id="pnAudience" class="form-ctrl">
                      <option value="All (Admin, Dealers & Sub-Dealers)">All (Admin, Dealers &amp; Sub-Dealers)</option>
                      <option value="Dealers & Sub-Dealers">Dealers &amp; Sub-Dealers</option>
                      <option value="Public / Customers">Public / Customers</option>
                    </select>
                  </div>
                </div>
                <div><label class="form-label">Public Note / Announcement *</label><textarea id="pnBody" class="form-ctrl" rows="2" style="height:auto;" placeholder="Raat 2 baje se 4 baje tak main fiber maintenance hogi..." required></textarea></div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;"><input type="checkbox" id="pnPinned" checked /> Pin on Dashboard</label>
                  <button type="submit" class="btn btn-xs btn-primary">+ Publish Public Note</button>
                </div>
              </form>

              <div style="display:flex;flex-direction:column;gap:8px;max-height:260px;overflow-y:auto;">
                ${notes.length === 0 ? `<div style="text-align:center;color:var(--an-muted);padding:14px;">No public notes published yet.</div>` : notes.map(n => `
                  <div style="border:1px solid ${n.pinned ? "#93c5fd" : "var(--an-border)"};background:${n.pinned ? "#eff6ff" : "#fff"};border-radius:8px;padding:10px 12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <strong style="font-size:12.5px;color:#0f172a;">${n.pinned ? "📌 " : ""}${esc(n.title)}</strong>
                      <div style="display:flex;gap:4px;">
                        <button type="button" onclick="AN.togglePinPublicNote('${n.id}')" class="btn btn-xs btn-outline">${n.pinned ? "Unpin" : "Pin"}</button>
                        <button type="button" onclick="AN.deletePublicNote('${n.id}')" class="btn btn-xs btn-danger">Del</button>
                      </div>
                    </div>
                    <div style="font-size:12px;color:#334155;margin-top:4px;">${esc(n.body)}</div>
                    <div style="font-size:10.5px;color:var(--an-muted);margin-top:5px;">${esc(n.audience)} • ${esc(n.createdAt)} • by ${esc(n.by)}</div>
                  </div>
                `).join("")}
              </div>
            </div>
          </section>

          <section class="panel" style="margin:0;">
            <div class="panel-header"><h2>📨 BULK WHATSAPP PUBLIC NOTICE BROADCAST</h2></div>
            <form onsubmit="AN.sendWaBroadcast(event)" class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
              <div class="two-col" style="gap:8px;">
                <div>
                  <label class="form-label">Target Customers</label>
                  <select id="waBcTarget" class="form-ctrl">
                    <option value="active">All Active Customers</option>
                    <option value="all">All Non-Pending Customers</option>
                    <option value="expired">Expired Customers Only</option>
                    <option value="soon">Expiring Soon Customers</option>
                    <option value="pending">Pending (Registered) Only</option>
                  </select>
                </div>
                <div>
                  <label class="form-label">Filter by Panel / City</label>
                  <select id="waBcScope" class="form-ctrl">
                    <option value="ALL">All Panels &amp; Cities</option>
                    <optgroup label="ISP Panels">
                      ${panels.map(p => `<option value="panel:${esc(p)}">Panel: ${esc(p)}</option>`).join("")}
                    </optgroup>
                    ${cities.length ? `<optgroup label="Cities">${cities.map(ct => `<option value="city:${esc(ct)}">City: ${esc(ct)}</option>`).join("")}</optgroup>` : ""}
                  </select>
                </div>
              </div>
              <div>
                <label class="form-label">Broadcast Message * (Variables: {name}, {username}, {expiry}, {brand})</label>
                <textarea id="waBcMsg" class="form-ctrl" rows="4" style="height:auto;" placeholder="Assalam-o-Alaikum {name}, aaj raat 2:00 AM se 3:00 AM tak area fiber upgrade hoga. — {brand}" required></textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-sm btn-success">📤 Send WhatsApp Broadcast Now</button>
              </div>
            </form>
          </section>
        </div>

        <!-- 4. WHATSAPP DELIVERY REPORT -->
        <section class="panel" style="margin:0;">
          <div class="panel-header">
            <h2>📊 WHATSAPP DELIVERY REPORT (${logs.length})</h2>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="badge badge-active">Delivered: ${deliveredCnt}</span>
              <span class="badge badge-info">Queued/Demo: ${queuedCnt}</span>
              <span class="badge badge-expired">Failed: ${failedCnt}</span>
              <select onchange="AN.setWaLogFilter(this.value)" class="form-ctrl" style="width:140px;height:28px;font-size:11.5px;">
                <option value="all" ${filter === "all" ? "selected" : ""}>All Types</option>
                <option value="welcome" ${filter === "welcome" ? "selected" : ""}>Welcome (New User)</option>
                <option value="7d" ${filter === "7d" ? "selected" : ""}>7-Day Reminder</option>
                <option value="3d" ${filter === "3d" ? "selected" : ""}>3-Day Reminder</option>
                <option value="1d" ${filter === "1d" ? "selected" : ""}>1-Day Reminder</option>
                <option value="expired" ${filter === "expired" ? "selected" : ""}>Expiry Day</option>
                <option value="broadcast" ${filter === "broadcast" ? "selected" : ""}>Public Broadcast</option>
              </select>
              <button type="button" onclick="AN.exportWaDeliveryCsv()" class="btn btn-xs btn-outline">Export CSV</button>
              <button type="button" onclick="AN.clearWaDeliveryLogs()" class="btn btn-xs btn-danger">Clear</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Customer / Username</th>
                  <th>Mobile</th>
                  <th>Message</th>
                  <th>Delivery Status</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                ${filteredLogs.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center;padding:20px;color:var(--an-muted);">Abhi koi WhatsApp delivery record nahi hai. Naya user banayein ya <strong>Run Expiry Reminders Now</strong> click karein.</td></tr>
                ` : filteredLogs.slice(0, 60).map(l => `
                  <tr>
                    <td style="white-space:nowrap;font-size:11.5px;">${esc(l.time)}</td>
                    <td><span class="badge badge-info">${esc(String(l.type || "MSG").toUpperCase())}</span></td>
                    <td><strong>${esc(l.customer || "—")}</strong> <span style="font-size:11px;color:var(--an-muted);">${l.username ? `(${esc(l.username)})` : ""}</span></td>
                    <td><code>${esc(l.phone)}</code></td>
                    <td style="max-width:320px;font-size:11.5px;white-space:pre-wrap;">${esc(String(l.message || "").slice(0, 140))}${String(l.message || "").length > 140 ? "…" : ""}</td>
                    <td><span class="badge ${l.status === "DELIVERED" ? "badge-active" : (l.status === "FAILED" ? "badge-expired" : "badge-warning")}">${esc(l.status)}</span></td>
                    <td style="font-size:11px;color:var(--an-muted);">${esc(l.detail || "")}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  }
};
