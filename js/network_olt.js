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
