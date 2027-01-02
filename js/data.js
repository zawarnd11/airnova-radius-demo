/* ============================================================================
   AirNova ISP — Clean Live Production Dataset (Zero Demo Users / OLTs / ONUs)
   All demo customers, OLTs, ONUs, PON ports, IP pools, and demo logs removed.
   ============================================================================ */
window.AIRNOVA_SEED_DATA = {
  superAdmins: [
    { id: "SA-1", username: "superadmin", password: "Admin@123", name: "AirNova ISP Owner", phone: "", email: "", roleTitle: "Master Super Admin", status: "Active" }
  ],

  dealers: [],

  subDealers: [],

  staff: [],

  customers: [],

  accountingLedger: [],

  iptvSyncLogs: [],

  activityLogs: [],

  invalidLogins: [],

  // NETWORK DATA (IP Pools, POPs & VLANs, Static IPs) — empty for live setup
  ipPools: [],

  popVlans: [],

  staticIps: [],

  // OLT & ONU DATA (GPON / EPON FTTH) — empty for live setup
  olts: [],

  onus: [],

  unconfiguredOnus: [],

  ponPorts: []
};
