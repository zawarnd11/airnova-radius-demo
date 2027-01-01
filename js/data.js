/* ============================================================================
   AirNova ISP — Demo Dataset (Customers, Sub-Dealers, HRM, Accounting, Logs)
   All sample entries below are synthetic demo records for testing & customization.
   ============================================================================ */
window.AIRNOVA_SEED_DATA = {
  superAdmins: [
    { id: "SA-1", username: "superadmin", password: "Admin@123", name: "AirNova ISP Owner", phone: "0300-1110001", email: "admin@airnova.pk", roleTitle: "Master Super Admin", status: "Active" },
    { id: "SA-2", username: "noc_admin", password: "Noc@2026", name: "NOC Operations Admin", phone: "0300-1110002", email: "noc@airnova.pk", roleTitle: "Technical Super Admin", status: "Active" }
  ],

  dealers: [
    { id: "DL-1", username: "airnova_main", password: "Dealer@123", name: "AirNova Main Dealer", owner: "Zawar Khan", phone: "0300-5500100", area: "Islamabad & Rawalpindi", balance: 26482, marginPct: 18, status: "Active" },
    { id: "DL-2", username: "pindi_fiber", password: "Pindi@456", name: "Pindi Fiber Hub", owner: "Imran Qureshi", phone: "0312-5500200", area: "Rawalpindi Central", balance: 18500, marginPct: 15, status: "Active" }
  ],

  subDealers: [
    { id: "SD-1", username: "tarnol_net", password: "Sub@1234", name: "Tarnol Fiber Point", parentDealer: "AirNova Main Dealer", phone: "0301-5501101", area: "Tarnol, Islamabad", balance: 14200, customers: 412, active: 368, marginPct: 12, status: "Active" },
    { id: "SD-2", username: "saddar_link", password: "Sub@2345", name: "Saddar Link Broadband", parentDealer: "AirNova Main Dealer", phone: "0313-5502202", area: "Saddar, Rawalpindi", balance: 8750, customers: 289, active: 245, marginPct: 10, status: "Active" },
    { id: "SD-3", username: "golra_isp", password: "Sub@3456", name: "Golra Cable & Fiber", parentDealer: "Pindi Fiber Hub", phone: "0333-5503303", area: "Golra Mor, Rawalpindi", balance: 3100, customers: 164, active: 121, marginPct: 11, status: "Active" }
  ],

  staff: [
    { id: "ST-1", name: "Kamran Malik", role: "Recovery Officer", phone: "0300-5501122", area: "Tarnol Zone A", collectionsToday: 18400, status: "Active" },
    { id: "ST-2", name: "Faisal Qureshi", role: "FTTH Technician", phone: "0312-5502233", area: "Rawalpindi West", collectionsToday: 0, status: "Active" },
    { id: "ST-3", name: "Noman Afridi", role: "Billing Operator", phone: "0333-5503344", area: "Main Office", collectionsToday: 24600, status: "Active" }
  ],

  customers: [
    {
      id: 1, username: "hamza_3011", name: "Hamza Raza", balance: -1539, networkStatus: "Offline", profileStatus: "ACTIVE",
      pkg: "DIS-12Mb-True", expiry: "24 JAN 2027 12:00", expirySoon: false,
      address: "Sector G-13/2, Street 14, Islamabad", city: "Islamabad", mobile: "0300-0001101", cnic: "37405-0001101-1",
      email: "hamza.demo@airnova.pk", createdAt: "12-Aug-2026 14:22:10", password: "demo1234",
      nas: "45.249.11.243 (HW-ISB-09)", connType: "Radius PPPoE", subDealer: "Tarnol Fiber Point",
      lastRenewed: "24-Dec-2026 11:45:00", lastRenewedBy: "AirNova Main Dealer", mac: "A4:2B:8C:11:4F:09", framedIp: "100.64.12.41",
      cnicVerified: true,
      iptv: { enabled: true, username: "tv_hamza_3011", plan: "AirNova TV Basic (120 CH)", status: "ACTIVE", screens: 1, activeStreams: 1, syncedAt: "24-Dec-2026 11:45:02", expiry: "24 JAN 2027 12:00" },
      ledger: [
        { date: "24-Dec-2026 11:45", desc: "Monthly Recharge (DIS-12Mb-True + IPTV)", debit: 1800, credit: 0, bal: -1539 },
        { date: "05-Dec-2026 18:10", desc: "Cash Payment Received (Kamran Malik)", debit: 0, credit: 2000, bal: 261 },
        { date: "24-Nov-2026 12:05", desc: "Monthly Recharge (DIS-12Mb-True + IPTV)", debit: 1800, credit: 0, bal: -1739 }
      ],
      sessions: [
        { start: "31-Dec-2026 08:12", stop: "Active Now", duration: "11h 34m", ip: "100.64.12.41", mac: "A4:2B:8C:11:4F:09", downGb: "18.4 GB", upGb: "2.1 GB", cause: "-" },
        { start: "29-Dec-2026 19:00", stop: "31-Dec-2026 08:10", duration: "37h 10m", ip: "100.64.12.19", mac: "A4:2B:8C:11:4F:09", downGb: "42.9 GB", upGb: "5.3 GB", cause: "User-Request" }
      ],
      activity: [
        { date: "24-Dec-2026 11:45", by: "AirNova Main Dealer", action: "Renewed package DIS-12Mb-True + Auto-synced IPTV" },
        { date: "05-Dec-2026 18:10", by: "Kamran Malik", action: "Recorded payment Rs. 2,000" }
      ]
    },
    {
      id: 2, username: "bilal_4022", name: "Bilal Ahmed", balance: -1183, networkStatus: "Offline", profileStatus: "ACTIVE",
      pkg: "DIS-15Mb-True", expiry: "02 JAN 2027 12:00", expirySoon: true,
      address: "Commercial Market, Block B, Rawalpindi", city: "Rawalpindi", mobile: "0311-0002202", cnic: "37405-0002202-3",
      email: "bilal.demo@airnova.pk", createdAt: "04-Sep-2026 10:15:00", password: "demo5678",
      nas: "103.255.4.12 (MT-RWP-01)", connType: "Radius PPPoE", subDealer: "Saddar Link Broadband",
      lastRenewed: "02-Dec-2026 10:10:00", lastRenewedBy: "Saddar Link", mac: "D8:47:32:90:AA:12", framedIp: "100.64.18.92",
      cnicVerified: true,
      iptv: { enabled: true, username: "tv_bilal_4022", plan: "AirNova TV Standard HD (280 CH)", status: "ACTIVE", screens: 2, activeStreams: 2, syncedAt: "02-Dec-2026 10:10:04", expiry: "02 JAN 2027 12:00" },
      ledger: [
        { date: "02-Dec-2026 10:10", desc: "Monthly Recharge (DIS-15Mb-True + IPTV)", debit: 2200, credit: 0, bal: -1183 },
        { date: "18-Nov-2026 15:20", desc: "JazzCash Payment", debit: 0, credit: 1500, bal: 1017 }
      ],
      sessions: [
        { start: "31-Dec-2026 02:40", stop: "Active Now", duration: "17h 06m", ip: "100.64.18.92", mac: "D8:47:32:90:AA:12", downGb: "31.2 GB", upGb: "3.8 GB", cause: "-" }
      ],
      activity: [
        { date: "02-Dec-2026 10:10", by: "Saddar Link", action: "Renewed package DIS-15Mb-True + Auto-synced IPTV" }
      ]
    },
    {
      id: 3, username: "usman_5033", name: "Usman Farooq", balance: 0, networkStatus: "Offline", profileStatus: "REGISTERED",
      pkg: "", expiry: "", expirySoon: false,
      address: "Main GT Road, Tarnol, Islamabad", city: "Islamabad", mobile: "0321-0003303", cnic: "37405-0003303-5",
      email: "usman.demo@airnova.pk", createdAt: "30-Dec-2026 17:49:06", password: "user2026",
      nas: "45.249.11.243 (HW-ISB-09)", connType: "Radius PPPoE", subDealer: "Tarnol Fiber Point",
      lastRenewed: "-", lastRenewedBy: "-", mac: "Not Bound", framedIp: "-",
      cnicVerified: false,
      iptv: { enabled: false, username: "Not Provisioned", plan: "None", status: "PENDING", screens: 0, activeStreams: 0, syncedAt: "-", expiry: "-" },
      ledger: [], sessions: [],
      activity: [{ date: "30-Dec-2026 17:49", by: "AirNova Main Dealer", action: "Customer registered (awaiting first activation)" }]
    },
    {
      id: 4, username: "zainab_6044", name: "Zainab Tariq", balance: 0, networkStatus: "Offline", profileStatus: "ACTIVE",
      pkg: "DIS-25Mb-Pro", expiry: "18 JAN 2027 12:00", expirySoon: false,
      address: "Bahria Town Phase 4, Rawalpindi", city: "Rawalpindi", mobile: "0333-0004404", cnic: "37405-0004404-2",
      email: "zainab.demo@airnova.pk", createdAt: "10-Jul-2026 09:30:00", password: "zainab99",
      nas: "103.255.4.12 (MT-RWP-01)", connType: "Radius PPPoE", subDealer: "Direct (Main Dealer)",
      lastRenewed: "18-Dec-2026 12:00:00", lastRenewedBy: "AirNova Main Dealer", mac: "BC:F6:85:22:19:4E", framedIp: "100.64.22.14",
      cnicVerified: true,
      iptv: { enabled: true, username: "tv_zainab_6044", plan: "AirNova Sports & Movies HD", status: "ACTIVE", screens: 2, activeStreams: 1, syncedAt: "18-Dec-2026 12:00:02", expiry: "18 JAN 2027 12:00" },
      ledger: [
        { date: "18-Dec-2026 12:02", desc: "EasyPaisa Payment Received", debit: 0, credit: 3000, bal: 0 },
        { date: "18-Dec-2026 12:00", desc: "Monthly Recharge (DIS-25Mb-Pro + Sports IPTV)", debit: 3000, credit: 0, bal: -3000 }
      ],
      sessions: [
        { start: "30-Dec-2026 21:15", stop: "Active Now", duration: "22h 31m", ip: "100.64.22.14", mac: "BC:F6:85:22:19:4E", downGb: "64.5 GB", upGb: "8.9 GB", cause: "-" }
      ],
      activity: [{ date: "18-Dec-2026 12:00", by: "AirNova Main Dealer", action: "Renewed DIS-25Mb-Pro + Sports IPTV synced" }]
    },
    {
      id: 5, username: "sana_7055", name: "Sanaullah Khan", balance: -2200, networkStatus: "Offline", profileStatus: "EXPIRED",
      pkg: "DIS-15Mb-True", expiry: "28 DEC 2026 12:00", expirySoon: false,
      address: "Golra Mor, House 45, Rawalpindi", city: "Rawalpindi", mobile: "0345-0005505", cnic: "37405-0005505-7",
      email: "sana.demo@airnova.pk", createdAt: "01-Jun-2026 11:00:00", password: "sana1234",
      nas: "103.255.4.28 (MT-TRN-02)", connType: "Radius PPPoE", subDealer: "Golra Cable & Fiber",
      lastRenewed: "28-Nov-2026 12:00:00", lastRenewedBy: "Golra Cable", mac: "00:1A:2B:3C:4D:5E", framedIp: "-",
      cnicVerified: true,
      iptv: { enabled: true, username: "tv_sana_7055", plan: "AirNova TV Standard HD (280 CH)", status: "EXPIRED", screens: 2, activeStreams: 0, syncedAt: "28-Dec-2026 12:00:05", expiry: "28 DEC 2026 12:00" },
      ledger: [{ date: "28-Nov-2026 12:00", desc: "Monthly Recharge (DIS-15Mb-True + IPTV)", debit: 2200, credit: 0, bal: -2200 }],
      sessions: [{ start: "27-Dec-2026 10:00", stop: "28-Dec-2026 12:00", duration: "26h 00m", ip: "100.64.30.77", mac: "00:1A:2B:3C:4D:5E", downGb: "22.0 GB", upGb: "1.9 GB", cause: "Session-Timeout" }],
      activity: [{ date: "28-Dec-2026 12:00", by: "System Auto-Cron", action: "Expired in RADIUS -> Auto-suspended IPTV account" }]
    },
    {
      id: 6, username: "farhan_8066", name: "Farhan Siddiqui", balance: 0, networkStatus: "Offline", profileStatus: "ACTIVE",
      pkg: "DIS-50Mb-Ultra", expiry: "01 JAN 2027 12:00", expirySoon: true,
      address: "F-11/3, Margalla View, Islamabad", city: "Islamabad", mobile: "0301-0006606", cnic: "61101-0006606-9",
      email: "farhan.demo@airnova.pk", createdAt: "15-May-2026 16:40:00", password: "ultra50",
      nas: "45.249.11.243 (HW-ISB-09)", connType: "Radius PPPoE", subDealer: "Direct (Main Dealer)",
      lastRenewed: "01-Dec-2026 11:55:00", lastRenewedBy: "AirNova Main Dealer", mac: "E4:8D:8C:77:21:0A", framedIp: "100.64.10.105",
      cnicVerified: true,
      iptv: { enabled: true, username: "tv_farhan_8066", plan: "AirNova Ultimate 4K (4 Screens)", status: "ACTIVE", screens: 4, activeStreams: 3, syncedAt: "01-Dec-2026 11:55:02", expiry: "01 JAN 2027 12:00" },
      ledger: [
        { date: "01-Dec-2026 11:56", desc: "Bank Transfer Received", debit: 0, credit: 4500, bal: 0 },
        { date: "01-Dec-2026 11:55", desc: "Monthly Recharge (DIS-50Mb-Ultra + 4K IPTV)", debit: 4500, credit: 0, bal: -4500 }
      ],
      sessions: [{ start: "31-Dec-2026 06:00", stop: "Active Now", duration: "13h 46m", ip: "100.64.10.105", mac: "E4:8D:8C:77:21:0A", downGb: "95.1 GB", upGb: "14.2 GB", cause: "-" }],
      activity: [{ date: "01-Dec-2026 11:55", by: "AirNova Main Dealer", action: "Renewed DIS-50Mb-Ultra + 4K IPTV (4 Screens)" }]
    },
    {
      id: 7, username: "hina_9077", name: "Hina Yasmeen", balance: 0, networkStatus: "Offline", profileStatus: "ACTIVE",
      pkg: "NET-20Mb-Only", expiry: "15 JAN 2027 12:00", expirySoon: false,
      address: "Chaklala Scheme 3, Rawalpindi", city: "Rawalpindi", mobile: "0334-0007707", cnic: "37405-0007707-4",
      email: "hina.demo@airnova.pk", createdAt: "20-Oct-2026 13:12:00", password: "hina2026",
      nas: "103.255.4.12 (MT-RWP-01)", connType: "Radius PPPoE", subDealer: "Saddar Link Broadband",
      lastRenewed: "15-Dec-2026 10:00:00", lastRenewedBy: "Saddar Link", mac: "C8:3A:35:04:99:B1", framedIp: "-",
      cnicVerified: true,
      iptv: { enabled: false, username: "Not Provisioned", plan: "None", status: "NOT LINKED", screens: 0, activeStreams: 0, syncedAt: "-", expiry: "-" },
      ledger: [
        { date: "15-Dec-2026 10:05", desc: "Cash Received", debit: 0, credit: 2400, bal: 0 },
        { date: "15-Dec-2026 10:00", desc: "Monthly Recharge (NET-20Mb-Only)", debit: 2400, credit: 0, bal: -2400 }
      ],
      sessions: [{ start: "30-Dec-2026 14:20", stop: "31-Dec-2026 09:05", duration: "18h 45m", ip: "100.64.18.203", mac: "C8:3A:35:04:99:B1", downGb: "12.4 GB", upGb: "1.1 GB", cause: "Lost-Carrier" }],
      activity: [{ date: "15-Dec-2026 10:00", by: "Saddar Link", action: "Renewed NET-20Mb-Only" }]
    },
    {
      id: 8, username: "tariq_1088", name: "Tariq Mehmood", balance: -2930, networkStatus: "Offline", profileStatus: "DISABLED",
      pkg: "DIS-12Mb-True", expiry: "10 DEC 2026 12:00", expirySoon: false,
      address: "Satellite Town, Block D, Rawalpindi", city: "Rawalpindi", mobile: "0315-0008808", cnic: "37405-0008808-1",
      email: "tariq.demo@airnova.pk", createdAt: "02-Mar-2026 09:00:00", password: "tariq321",
      nas: "103.255.4.28 (MT-TRN-02)", connType: "Radius PPPoE", subDealer: "Golra Cable & Fiber",
      lastRenewed: "10-Nov-2026 12:00:00", lastRenewedBy: "AirNova Main Dealer", mac: "F0:9F:C2:61:10:88", framedIp: "-",
      cnicVerified: true,
      iptv: { enabled: true, username: "tv_tariq_1088", plan: "AirNova TV Basic (120 CH)", status: "DISABLED", screens: 1, activeStreams: 0, syncedAt: "12-Dec-2026 16:30:01", expiry: "10 DEC 2026 12:00" },
      ledger: [{ date: "10-Nov-2026 12:00", desc: "Monthly Recharge (DIS-12Mb-True + IPTV)", debit: 1800, credit: 0, bal: -2930 }],
      sessions: [],
      activity: [{ date: "12-Dec-2026 16:30", by: "AirNova Main Dealer", action: "Account deactivated -> IPTV Disabled" }]
    }
  ],

  accountingLedger: [
    { date: "31-Dec-2026 11:20", type: "Credit", category: "Wallet Deposit", ref: "DEP-9042", desc: "Bank Deposit (HBL Main ISP Account)", amount: 25000, balanceAfter: 26482 },
    { date: "30-Dec-2026 17:15", type: "Debit", category: "Sub-Dealer Transfer", ref: "TRF-8811", desc: "Balance transferred to Tarnol Fiber Point", amount: 8000, balanceAfter: 1482 },
    { date: "29-Dec-2026 14:40", type: "Debit", category: "Package Renewal", ref: "REN-7745", desc: "Bulk Renew (4 Customers + IPTV Sync)", amount: 6600, balanceAfter: 9482 },
    { date: "28-Dec-2026 10:05", type: "Debit", category: "Package Renewal", ref: "REN-7710", desc: "Renewed hamza_3011 (DIS-12Mb-True + IPTV)", amount: 1350, balanceAfter: 16082 }
  ],

  iptvSyncLogs: [
    { time: "31-Dec-2026 19:40:12", event: "HEALTH_CHECK", customer: "ALL", detail: "IPTV API v2 heartbeat OK (22ms) — 5 linked accounts verified", status: "Success" },
    { time: "28-Dec-2026 12:00:05", event: "AUTO_EXPIRE", customer: "sana_7055", detail: "RADIUS expired -> IPTV account tv_sana_7055 suspended", status: "Success" },
    { time: "24-Dec-2026 11:45:02", event: "AUTO_RENEW", customer: "hamza_3011", detail: "RADIUS renewed -> AirNova TV Basic extended to 24 JAN 2027 12:00", status: "Success" },
    { time: "18-Dec-2026 12:00:02", event: "AUTO_RENEW", customer: "zainab_6044", detail: "RADIUS renewed -> AirNova Sports HD (2 screens) active", status: "Success" }
  ],

  activityLogs: [
    { time: "31-Dec-2026 19:15", actor: "AirNova Main Dealer", module: "Dashboard", action: "Logged in to AirNova RADIUS + IPTV Portal", ip: "182.176.44.10" },
    { time: "31-Dec-2026 11:20", actor: "Super Admin", module: "Accounting", action: "Approved Wallet Deposit Rs. 25,000 (Ref: DEP-9042)", ip: "182.176.10.2" },
    { time: "30-Dec-2026 17:49", actor: "AirNova Main Dealer", module: "Customer", action: "Registered new customer usman_5033 (Pending activation)", ip: "182.176.44.10" },
    { time: "28-Dec-2026 12:00", actor: "RADIUS Cron", module: "IPTV Sync", action: "Auto-expired sana_7055 & suspended linked IPTV stream", ip: "127.0.0.1" }
  ],

  invalidLogins: [
    { time: "31-Dec-2026 19:48:11", username: "sana_7055", nas: "103.255.4.28 (MT-TRN-02)", mac: "00:1A:2B:3C:4D:5E", reply: "Access-Reject", reason: "Account Expired (28 DEC 2026 12:00)" },
    { time: "31-Dec-2026 19:42:05", username: "hamza_3011", nas: "45.249.11.243 (HW-ISB-09)", mac: "9C:5C:8E:44:10:FA", reply: "Access-Reject", reason: "MAC Mismatch (Bound: A4:2B:8C:11:4F:09)" },
    { time: "31-Dec-2026 19:35:29", username: "tariq_1088", nas: "103.255.4.28 (MT-TRN-02)", mac: "F0:9F:C2:61:10:88", reply: "Access-Reject", reason: "Account Disabled by Dealer" },
    { time: "31-Dec-2026 19:21:44", username: "bilal_4022", nas: "103.255.4.12 (MT-RWP-01)", mac: "D8:47:32:90:AA:12", reply: "Access-Reject", reason: "Invalid PPPoE Password" },
    { time: "31-Dec-2026 18:59:02", username: "usman_5033", nas: "45.249.11.243 (HW-ISB-09)", mac: "B0:BE:76:19:33:C0", reply: "Access-Reject", reason: "Profile Registered (No Active Package)" }
  ],

  // NETWORK DATA (IP Pools, POPs & VLANs, Static IPs)
  ipPools: [
    { id: "POOL-1", name: "pppoe_pool_isb", cidr: "100.64.10.0/23", range: "100.64.10.2 - 100.64.11.254", nas: "HW-ISB-09", type: "Dynamic CGNAT", used: 382, total: 508, status: "Active" },
    { id: "POOL-2", name: "pppoe_pool_rwp", cidr: "100.64.18.0/23", range: "100.64.18.2 - 100.64.19.254", nas: "MT-RWP-01", type: "Dynamic CGNAT", used: 318, total: 508, status: "Active" },
    { id: "POOL-3", name: "public_static_pool", cidr: "182.176.88.0/26", range: "182.176.88.2 - 182.176.88.62", nas: "HW-ISB-09", type: "Static Public", used: 19, total: 60, status: "Active" },
    { id: "POOL-4", name: "expired_walled_garden", cidr: "10.99.0.0/22", range: "10.99.0.2 - 10.99.3.254", nas: "ALL NAS", type: "Expired Redirect", used: 139, total: 1020, status: "Active" }
  ],

  popVlans: [
    { id: "POP-1", name: "Tarnol Main POP", city: "Islamabad", vlanId: 110, nas: "HW-ISB-09", uplink: "sfp-sfpplus1 (10G)", activeUsers: 412, status: "Online" },
    { id: "POP-2", name: "Saddar Commercial POP", city: "Rawalpindi", vlanId: 120, nas: "MT-RWP-01", uplink: "sfp-sfpplus2 (10G)", activeUsers: 289, status: "Online" },
    { id: "POP-3", name: "Golra & G-13 POP", city: "Islamabad", vlanId: 130, nas: "MT-TRN-02", uplink: "sfp-sfpplus1 (10G)", activeUsers: 198, status: "Online" },
    { id: "POP-4", name: "Bahria Phase 4 POP", city: "Rawalpindi", vlanId: 140, nas: "MT-RWP-01", uplink: "sfp-sfpplus3 (10G)", activeUsers: 205, status: "Online" }
  ],

  staticIps: [
    { id: "SIP-1", username: "farhan_8066", customerName: "Farhan Siddiqui", ip: "182.176.88.14", pool: "public_static_pool", nas: "HW-ISB-09", assignedAt: "15-May-2026" },
    { id: "SIP-2", username: "zainab_6044", customerName: "Zainab Tariq", ip: "182.176.88.22", pool: "public_static_pool", nas: "MT-RWP-01", assignedAt: "10-Jul-2026" }
  ],

  // OLT & ONU DATA (GPON / EPON FTTH)
  olts: [
    { id: "OLT-1", name: "OLT-TRN-HW01", ip: "10.10.1.10", vendor: "Huawei MA5608T", tech: "GPON", ponPorts: 8, onlineOnus: 68, totalOnus: 106, cpuPct: 13, memPct: 46, tempC: 36, uptime: "11d 2h 7m", status: "Online", firmware: "V800R018C10", hardware: "V1.6.2R", serial: "HW2506240078", mac: "b4:64:15:ba:3c:88" },
    { id: "OLT-2", name: "OLT-RWP-ZTE01", ip: "10.10.1.12", vendor: "ZTE C320", tech: "GPON", ponPorts: 16, onlineOnus: 142, totalOnus: 168, cpuPct: 24, memPct: 52, tempC: 41, uptime: "41d 8h 19m", status: "Online", firmware: "V2.1.0P3", hardware: "GTGH-C+", serial: "ZT2409184421", mac: "a0:39:f7:1c:92:10" },
    { id: "OLT-3", name: "OLT-GLR-VSOL1", ip: "10.10.1.15", vendor: "VSOL V1600G1B", tech: "GPON", ponPorts: 8, onlineOnus: 54, totalOnus: 72, cpuPct: 19, memPct: 41, tempC: 38, uptime: "29d 19h 42m", status: "Online", firmware: "V3.1.8", hardware: "V1.6.2R", serial: "V2506240078", mac: "c8:50:e9:44:1b:02" }
  ],

  onus: [
    { id: "ONU-1", serial: "HWTC48575443", customerUser: "hamza_3011", customerName: "Hamza Raza", olt: "OLT-TRN-HW01", ponPort: "0/1/1", onuIndex: 1, vlan: 110, rxDbm: -18.4, txDbm: 2.1, distanceM: 1420, status: "Online", model: "HG8245H5", description: "hamza_3011", since: "2 d ago" },
    { id: "ONU-2", serial: "ZTEGC1A2B3C4", customerUser: "bilal_4022", customerName: "Bilal Ahmed", olt: "OLT-RWP-ZTE01", ponPort: "0/2/3", onuIndex: 27, vlan: 120, rxDbm: -24.9, txDbm: 1.8, distanceM: 2850, status: "Online", model: "F670L", description: "bilal_4022", since: "5 d ago" },
    { id: "ONU-3", serial: "HWTC90112233", customerUser: "zainab_6044", customerName: "Zainab Tariq", olt: "OLT-RWP-ZTE01", ponPort: "0/1/4", onuIndex: 8, vlan: 140, rxDbm: -17.2, txDbm: 2.3, distanceM: 980, status: "Online", model: "EG8145V5", description: "zainab_6044", since: "3 d ago" },
    { id: "ONU-4", serial: "VSOL00991122", customerUser: "sana_7055", customerName: "Sanaullah Khan", olt: "OLT-GLR-VSOL1", ponPort: "0/1/2", onuIndex: 31, vlan: 130, rxDbm: -31.8, txDbm: 0.0, distanceM: 3110, status: "LOS", model: "V2802D", description: "sana_7055", since: "4 h ago" },
    { id: "ONU-5", serial: "HWTC77889900", customerUser: "farhan_8066", customerName: "Farhan Siddiqui", olt: "OLT-TRN-HW01", ponPort: "0/1/3", onuIndex: 4, vlan: 110, rxDbm: -16.5, txDbm: 2.4, distanceM: 760, status: "Online", model: "EG8247H5", description: "farhan_8066", since: "6 d ago" },
    { id: "ONU-6", serial: "ZTEG55443322", customerUser: "hina_9077", customerName: "Hina Yasmeen", olt: "OLT-RWP-ZTE01", ponPort: "0/2/1", onuIndex: 19, vlan: 120, rxDbm: -27.4, txDbm: 1.5, distanceM: 2410, status: "Power-Off", model: "F660", description: "hina_9077", since: "1 d ago" },
    { id: "ONU-7", serial: "HWTCB799AAAC", customerUser: "usman_5033", customerName: "Usman Farooq", olt: "OLT-TRN-HW01", ponPort: "0/1/1", onuIndex: 2, vlan: 110, rxDbm: -29.2, txDbm: 0.0, distanceM: 1680, status: "Power-Off", model: "HG8245H5", description: "usman_5033", since: "1 d ago" },
    { id: "ONU-8", serial: "FHTT9A911388", customerUser: "", customerName: "", olt: "OLT-TRN-HW01", ponPort: "0/1/1", onuIndex: 3, vlan: 110, rxDbm: -21.3, txDbm: 2.0, distanceM: 1190, status: "Online", model: "AN5506-02", description: "", since: "12 h ago" },
    { id: "ONU-9", serial: "HWTCD50E355D", customerUser: "bilal_4022", customerName: "Bilal Ahmed", olt: "OLT-TRN-HW01", ponPort: "0/1/2", onuIndex: 4, vlan: 110, rxDbm: -25.6, txDbm: 1.7, distanceM: 2210, status: "Online", model: "EG8145V5", description: "NAP-04 Tarnol", since: "1 d ago" },
    { id: "ONU-10", serial: "HWTCF3809DA5", customerUser: "", customerName: "", olt: "OLT-TRN-HW01", ponPort: "0/1/2", onuIndex: 5, vlan: 110, rxDbm: -16.35, txDbm: 2.2, distanceM: 890, status: "Online", model: "HG8245Q2", description: "", since: "8 h ago" },
    { id: "ONU-11", serial: "CMDCB122C94F", customerUser: "sana_7055", customerName: "Sanaullah Khan", olt: "OLT-TRN-HW01", ponPort: "0/1/3", onuIndex: 6, vlan: 110, rxDbm: -32.4, txDbm: 0.0, distanceM: 2940, status: "LOS", model: "FD512GW", description: "sana_7055", since: "6 h ago" },
    { id: "ONU-12", serial: "GPON00613BF0", customerUser: "", customerName: "", olt: "OLT-GLR-VSOL1", ponPort: "0/1/1", onuIndex: 1, vlan: 130, rxDbm: -19.8, txDbm: 2.1, distanceM: 1340, status: "Online", model: "V2804RGW", description: "", since: "3 h ago" },
    { id: "ONU-13", serial: "VSOL77AA4412", customerUser: "hamza_3011", customerName: "Hamza Raza", olt: "OLT-GLR-VSOL1", ponPort: "0/1/1", onuIndex: 2, vlan: 130, rxDbm: -28.0, txDbm: 0.0, distanceM: 1950, status: "Power-Off", model: "V2802D", description: "hamza_3011", since: "1 d ago" }
  ],

  unconfiguredOnus: [
    { id: "UNCFG-1", serial: "HWTC55AA11BB", olt: "OLT-TRN-HW01", ponPort: "0/1/2", rxDbm: -19.1, model: "EG8145V5", discoveredAt: "31-Dec-2026 20:51" },
    { id: "UNCFG-2", serial: "VSOL88CC22DD", olt: "OLT-GLR-VSOL1", ponPort: "0/1/5", rxDbm: -20.6, model: "V2804RGW", discoveredAt: "31-Dec-2026 20:58" }
  ],

  ponPorts: [
    { olt: "OLT-TRN-HW01", port: "0/1/1", area: "Sector G-13 / Tarnol East", napBoxes: 8, usedOnus: 54, maxOnus: 64, avgRx: -19.2, status: "Up" },
    { olt: "OLT-TRN-HW01", port: "0/1/2", area: "Tarnol Main Bazaar", napBoxes: 6, usedOnus: 41, maxOnus: 64, avgRx: -20.1, status: "Up" },
    { olt: "OLT-RWP-ZTE01", port: "0/2/3", area: "Commercial Market / Saddar", napBoxes: 8, usedOnus: 61, maxOnus: 64, avgRx: -22.8, status: "High Load" },
    { olt: "OLT-GLR-VSOL1", port: "0/1/2", area: "Golra Mor / Mehrabadi", napBoxes: 5, usedOnus: 33, maxOnus: 64, avgRx: -21.4, status: "Up" }
  ]
};
