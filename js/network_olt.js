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

  // --------------------------------------------------------------------------
  // OLT & ONU VIEWS (GPON / EPON FTTH)
  // --------------------------------------------------------------------------
  renderOlts(state) {
    const olts = state.olts || [];
    const totalOnus = olts.reduce((s, o) => s + o.totalOnus, 0);
    const onlineOnus = olts.reduce((s, o) => s + o.onlineOnus, 0);
    return `
      <div class="three-col" style="margin-bottom:16px;">
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Total OLTs</div><div class="kpi-value" style="font-size:24px;color:#5b6be1;">${olts.length}</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Online ONUs</div><div class="kpi-value" style="font-size:24px;color:#16a34a;">${onlineOnus} / ${totalOnus}</div></div></div>
        <div class="panel" style="margin:0;"><div class="panel-body"><div class="kpi-label">Unconfigured Auto-Find</div><div class="kpi-value" style="font-size:24px;color:#d97706;">${(state.unconfiguredOnus || []).length}</div></div></div>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h1>OLT DEVICES (HUAWEI / ZTE / VSOL / C-DATA)</h1>
          <div style="display:flex;gap:8px;">
            <button onclick="AN.navigate('oltUnconfigured')" class="btn btn-sm btn-warning">Auto-Find ONUs (${(state.unconfiguredOnus || []).length})</button>
            <button onclick="AN.openModal('addOlt')" class="btn btn-sm btn-primary">+ Add OLT</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>OLT Name</th><th>Mgmt IP</th><th>Vendor / Model</th><th>Tech</th><th>PON Ports</th><th>ONUs (Online/Total)</th><th>CPU / Temp</th><th>Uptime</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${olts.map(o => `
                <tr>
                  <td><strong>${o.name}</strong></td>
                  <td><code>${o.ip}</code></td>
                  <td>${o.vendor}</td>
                  <td><span class="badge badge-info">${o.tech}</span></td>
                  <td><strong>${o.ponPorts}</strong></td>
                  <td><strong style="color:#16a34a;">${o.onlineOnus}</strong> / ${o.totalOnus}</td>
                  <td>${o.cpuPct}% • ${o.tempC}°C</td>
                  <td>${o.uptime}</td>
                  <td><span class="badge badge-active">${o.status}</span></td>
                  <td><button onclick="AN.syncOlt('${o.id}')" class="btn btn-xs btn-outline">Sync SNMP/Telnet</button></td>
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
    return `
      <section class="panel">
        <div class="panel-header">
          <h1>ONU / ONT OPTICAL LIST (${onus.length})</h1>
          <button onclick="AN.navigate('oltUnconfigured')" class="btn btn-sm btn-warning">+ Authorize Unconfigured (${(state.unconfiguredOnus || []).length})</button>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:1050px;">
            <thead><tr><th>ONU Serial (SN)</th><th>Customer</th><th>OLT</th><th>PON / Index</th><th>Model</th><th>VLAN</th><th>Rx Optical Power</th><th>Distance</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${onus.map(u => {
                const cust = state.customers.find(c => c.username === u.customerUser);
                return `
                  <tr>
                    <td><strong><code>${u.serial}</code></strong></td>
                    <td>${cust ? `<button onclick="AN.navigate('profile', ${cust.id})" class="badge badge-user">${u.customerUser}</button>` : `<code>${u.customerUser}</code>`} <span style="color:var(--an-muted);margin-left:4px;">${u.customerName}</span></td>
                    <td><code>${u.olt}</code></td>
                    <td><code>${u.ponPort}:${u.onuIndex}</code></td>
                    <td>${u.model}</td>
                    <td><span class="badge badge-info">${u.vlan}</span></td>
                    <td>${this.rxBadge(u.rxDbm)}</td>
                    <td>${(u.distanceM / 1000).toFixed(2)} km</td>
                    <td>${this.onuStatusBadge(u.status)}</td>
                    <td>
                      <div style="display:flex;gap:4px;">
                        <button onclick="AN.checkOnuSignal('${u.id}')" class="btn btn-xs btn-outline">Refresh Rx</button>
                        <button onclick="AN.rebootOnu('${u.id}')" class="btn btn-xs btn-warning">Reboot</button>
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
        <div class="panel-header"><h1>PON PORTS & SPLITTERS (NAP / FAT BOXES)</h1></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>OLT</th><th>PON Port</th><th>Coverage Area</th><th>NAP / FAT Boxes</th><th>ONU Capacity</th><th>Avg Rx Power</th><th>Status</th></tr></thead>
            <tbody>
              ${ports.map(p => {
                const pct = Math.round((p.usedOnus / p.maxOnus) * 100);
                return `
                  <tr>
                    <td><strong><code>${p.olt}</code></strong></td>
                    <td><code>${p.port}</code></td>
                    <td>${p.area}</td>
                    <td>${p.napBoxes} Splitters</td>
                    <td><strong>${p.usedOnus}</strong> / ${p.maxOnus} (${pct}%)</td>
                    <td>${this.rxBadge(p.avgRx)}</td>
                    <td><span class="badge ${p.status === "High Load" ? "badge-warning" : "badge-active"}">${p.status}</span></td>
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
  }
};
