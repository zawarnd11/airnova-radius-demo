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

  ensureOnuConfig(u) {
    if (!u) return u;
    if (!u.wifi) {
      u.wifi = {
        enabled: true,
        ssid24: `AirNova_${(u.customerUser || "Fiber").slice(0, 12)}_2.4G`,
        ssid5: `AirNova_${(u.customerUser || "Fiber").slice(0, 12)}_5G`,
        password: u.wifiPass || "AirNova@1234",
        security: "WPA2-PSK",
        channel: "Auto",
        txPower: "100%"
      };
    }
    if (!Array.isArray(u.vlans) || !u.vlans.length) {
      u.vlans = [
        { id: 1, vlanId: Number(u.vlan || 110), service: "INTERNET", mode: "Tagged", priority: 0, ports: "LAN1-4 + WiFi" }
      ];
    }
    if (!Array.isArray(u.wans) || !u.wans.length) {
      u.wans = [
        { id: 1, name: "1_INTERNET_R_VID_" + (u.vlan || 110), mode: "PPPoE", service: "INTERNET", vlanId: Number(u.vlan || 110), pppUser: u.customerUser || "", pppPass: "••••••••", nat: true, ports: "LAN1-4, WiFi", status: u.status === "Online" ? "Connected" : "Disconnected" }
      ];
    }
    if (!Array.isArray(u.connectedDevices)) {
      const base = (u.onuIndex || 10) % 200;
      u.connectedDevices = u.status === "Online" ? [
        { id: 1, name: "Samsung-Galaxy-A54", iface: "WiFi 5GHz", ip: `192.168.1.${10 + (base % 20)}`, mac: `A4:50:46:1B:${(10 + base % 80).toString(16).toUpperCase()}:2C`, signal: "-52 dBm", blocked: false },
        { id: 2, name: "Smart-TV-IPTV", iface: "LAN1 (1Gbps)", ip: `192.168.1.${30 + (base % 20)}`, mac: `78:8A:20:44:${(15 + base % 70).toString(16).toUpperCase()}:9F`, signal: "Wired", blocked: false },
        { id: 3, name: "iPhone-14", iface: "WiFi 2.4GHz", ip: `192.168.1.${50 + (base % 20)}`, mac: `F0:18:98:7C:${(20 + base % 60).toString(16).toUpperCase()}:11`, signal: "-61 dBm", blocked: false }
      ] : [];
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
  // OLT & ONU VIEWS (GPON / EPON FTTH)
  // --------------------------------------------------------------------------
  renderOlts(state) {
    const olts = state.olts || [];
    const totalOnus = olts.reduce((s, o) => s + (o.totalOnus || 0), 0);
    const onlineOnus = olts.reduce((s, o) => s + (o.onlineOnus || 0), 0);
    return `
      <div class="three-col" style="margin-bottom:16px;">
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Total OLTs</div><div class="kpi-value" style="font-size:24px;color:#5b6be1;">${olts.length}</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Online ONUs</div><div class="kpi-value" style="font-size:24px;color:#16a34a;">${onlineOnus} / ${totalOnus}</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Unconfigured Auto-Find</div><div class="kpi-value" style="font-size:24px;color:#d97706;">${(state.unconfiguredOnus || []).length}</div></div></div>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h1>OLT DEVICES (HUAWEI / ZTE / VSOL / C-DATA / BDCOM / FIBERHOME)</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button onclick="AN.navigate('oltUnconfigured')" class="btn btn-sm btn-warning">Auto-Find ONUs (${(state.unconfiguredOnus || []).length})</button>
            <button onclick="AN.openModal('addOlt')" class="btn btn-sm btn-primary">+ Add OLT</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>OLT Name</th><th>Mgmt IP</th><th>Vendor / Model</th><th>Tech</th><th>PON Ports</th><th>ONUs (Online/Total)</th><th>CPU / Temp</th><th>Uptime</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${olts.length === 0 ? `<tr><td colspan="10" style="text-align:center;padding:22px;color:var(--an-muted);">No OLT devices added yet. Click <strong>+ Add OLT</strong>.</td></tr>` : olts.map(o => `
                <tr>
                  <td><strong>${o.name}</strong></td>
                  <td><code>${o.ip}</code></td>
                  <td>${o.vendor}</td>
                  <td><span class="badge badge-info">${o.tech || "GPON"}</span></td>
                  <td><strong>${o.ponPorts}</strong></td>
                  <td><strong style="color:#16a34a;">${o.onlineOnus || 0}</strong> / ${o.totalOnus || 0}</td>
                  <td>${o.cpuPct || 0}% • ${o.tempC || 35}°C</td>
                  <td>${o.uptime || "0d"}</td>
                  <td><span class="badge ${o.status === "Offline" ? "badge-expired" : o.status === "Maintenance" ? "badge-warning" : "badge-active"}">${o.status || "Online"}</span></td>
                  <td>
                    <div style="display:flex;gap:4px;flex-wrap:wrap;">
                      <button onclick="AN.syncOlt('${o.id}')" class="btn btn-xs btn-outline">Sync</button>
                      <button onclick="AN.openModal('editOlt', '${o.id}')" class="btn btn-xs btn-warning">Edit</button>
                      <button onclick="AN.deleteOlt('${o.id}')" class="btn btn-xs btn-danger">Delete</button>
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

  renderOnus(state) {
    const onus = state.onus || [];
    onus.forEach(u => this.ensureOnuConfig(u));
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>ONU / ONT OPTICAL LIST (${onus.length})</h1>
          <button onclick="AN.navigate('oltUnconfigured')" class="btn btn-sm btn-warning">+ Authorize Unconfigured (${(state.unconfiguredOnus || []).length})</button>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:1180px;">
            <thead><tr><th>ONU Serial (SN)</th><th>Customer</th><th>OLT / PON</th><th>Model</th><th>VLAN / WAN</th><th>WiFi / Devices</th><th>Rx Optical Power</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${onus.map(u => {
                const cust = state.customers.find(c => c.username === u.customerUser);
                return `
                  <tr>
                    <td><strong><code>${u.serial}</code></strong></td>
                    <td>${cust ? `<button onclick="AN.navigate('profile', ${cust.id})" class="badge badge-user">${u.customerUser}</button>` : `<code>${u.customerUser}</code>`} <span style="color:var(--an-muted);margin-left:4px;">${u.customerName}</span></td>
                    <td><code>${u.olt}</code><div style="font-size:11px;color:var(--an-muted);">${u.ponPort}:${u.onuIndex} (${(u.distanceM / 1000).toFixed(2)} km)</div></td>
                    <td>${u.model}</td>
                    <td>
                      <span class="badge badge-info">VLAN ${u.vlan}</span>
                      <div style="font-size:10.5px;color:var(--an-muted);margin-top:2px;">${u.vlans.length} VLAN • ${u.wans.length} WAN</div>
                    </td>
                    <td>
                      <div style="font-size:11.5px;font-weight:600;">${u.wifi.enabled ? "📶 " + u.wifi.ssid24 : "WiFi OFF"}</div>
                      <div style="font-size:10.5px;color:#0284c7;">📱 ${u.connectedDevices.length} Connected</div>
                    </td>
                    <td>${this.rxBadge(u.rxDbm)}</td>
                    <td>${this.onuStatusBadge(u.status)}</td>
                    <td>
                      <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        <button onclick="AN.openOnuManage('${u.id}','wifi')" class="btn btn-xs btn-primary" title="WiFi Change, VLANs, WAN & Connected Devices">⚙ Manage</button>
                        <button onclick="AN.checkOnuSignal('${u.id}')" class="btn btn-xs btn-outline" title="Refresh Optical Rx">Rx</button>
                        <button onclick="AN.rebootOnu('${u.id}')" class="btn btn-xs btn-warning" title="Reboot ONU">Reboot</button>
                        <button onclick="AN.deleteOnu('${u.id}')" class="btn btn-xs btn-danger" title="Delete ONU">Del</button>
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
  }
};
