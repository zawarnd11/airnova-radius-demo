/* ============================================================================
   AirNova ISP — Portal Configuration File (CUSTOMIZE HERE!)
   Edit brand name, currency, IPTV server URL, NAS routers, and packages below.
   Changes can also be made live via the "Customize" button inside the portal.
   ============================================================================ */
window.AIRNOVA_CONFIG = {
  brandName: "AirNova ISP",
  brandTagline: "RADIUS + IPTV",
  footerText: "Powered by AirNova Technologies",
  appVersion: "2.8.3",
  currency: "Rs.",
  defaultExpiryTime: "12:00",
  dealerName: "AirNova Main Dealer",
  adminName: "AirNova Super Admin",
  initialDealerBalance: 26482,

  // Linked IPTV Server Configuration (Connect your IPTV project API here)
  iptv: {
    serverUrl: "https://iptv.airnova.pk:8443/api/v2",
    apiKeyPlaceholder: "AIRNOVA_IPTV_SECRET_KEY",
    apiStatus: "Connected",
    latencyMs: 22,
    autoCreateOnRecharge: true,
    autoSuspendOnExpiry: true,
    syncPasswordWithRadius: false,
    defaultMaxScreens: 2
  },

  // Internet + IPTV Bundle Packages (RADIUS Profiles — Postpaid)
  packages: [
    {
      id: "PKG-1",
      code: "Starter-10",
      name: "Starter 10",
      billingType: "Postpaid",
      downMbps: 10,
      upMbps: 10,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 1200,
      customerRate: 1500,
      iptvPlan: "AirNova TV Basic (120 CH)",
      iptvScreens: 1,
      iptvBundled: true
    },
    {
      id: "PKG-2",
      code: "Basic-12",
      name: "Basic 12",
      billingType: "Postpaid",
      downMbps: 12,
      upMbps: 12,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 1400,
      customerRate: 1800,
      iptvPlan: "AirNova TV Basic (120 CH)",
      iptvScreens: 1,
      iptvBundled: true
    },
    {
      id: "PKG-3",
      code: "Standard-15",
      name: "Standard 15",
      billingType: "Postpaid",
      downMbps: 15,
      upMbps: 15,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 1700,
      customerRate: 2200,
      iptvPlan: "AirNova TV Standard HD (280 CH)",
      iptvScreens: 2,
      iptvBundled: true
    },
    {
      id: "PKG-4",
      code: "Home-Plus-20",
      name: "Home Plus 20",
      billingType: "Postpaid",
      downMbps: 20,
      upMbps: 20,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 2000,
      customerRate: 2600,
      iptvPlan: "AirNova TV Standard HD (280 CH)",
      iptvScreens: 2,
      iptvBundled: true
    },
    {
      id: "PKG-5",
      code: "Family-Pack-25",
      name: "Family Pack 25",
      billingType: "Postpaid",
      downMbps: 25,
      upMbps: 25,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 2400,
      customerRate: 3000,
      iptvPlan: "AirNova Sports & Movies HD",
      iptvScreens: 2,
      iptvBundled: true
    },
    {
      id: "PKG-6",
      code: "Most-Popular-30",
      name: "Most Popular 30",
      billingType: "Postpaid",
      downMbps: 30,
      upMbps: 30,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 2800,
      customerRate: 3500,
      iptvPlan: "AirNova Sports & Movies HD",
      iptvScreens: 3,
      iptvBundled: true
    },
    {
      id: "PKG-7",
      code: "Pro-Gamer-40",
      name: "Pro Gamer 40",
      billingType: "Postpaid",
      downMbps: 40,
      upMbps: 40,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 3300,
      customerRate: 4200,
      iptvPlan: "AirNova Sports & Movies HD",
      iptvScreens: 3,
      iptvBundled: true
    },
    {
      id: "PKG-8",
      code: "Ultra-Fast-50",
      name: "Ultra Fast 50",
      billingType: "Postpaid",
      downMbps: 50,
      upMbps: 50,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 3900,
      customerRate: 5000,
      iptvPlan: "AirNova Ultimate 4K (4 Screens)",
      iptvScreens: 4,
      iptvBundled: true
    },
    {
      id: "PKG-9",
      code: "Extreme-70",
      name: "Extreme 70",
      billingType: "Postpaid",
      downMbps: 70,
      upMbps: 70,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 5200,
      customerRate: 6500,
      iptvPlan: "AirNova Ultimate 4K (4 Screens)",
      iptvScreens: 4,
      iptvBundled: true
    },
    {
      id: "PKG-10",
      code: "Corporate-Giga-100",
      name: "Corporate Giga 100",
      billingType: "Postpaid",
      downMbps: 100,
      upMbps: 100,
      validityDays: 30,
      unlimited: true,
      ipPool: "MikroTik NAS Pool",
      expiredPool: "MikroTik Expired Pool",
      dealerRate: 7200,
      customerRate: 9000,
      iptvPlan: "AirNova Ultimate 4K (4 Screens)",
      iptvScreens: 4,
      iptvBundled: true
    }
  ],

  // FreeRADIUS NAS / Router Catalog (Airnova MikroTik NAS)
  nasList: [
    {
      id: "NAS-1",
      name: "Airnova",
      ip: "192.168.16.1",
      brand: "MikroTik",
      vendor: "MikroTik RouterOS",
      secret: "123456",
      apiEnabled: true,
      apiUser: "zawarnd786",
      apiPass: "zawarnd@321",
      apiPort: 8728,
      coaPort: 3799,
      type: "Radius PPPoE",
      onlineSessions: 0,
      status: "Online"
    }
  ],

  nasVendorModels: {
    "MikroTik": [
      "MikroTik CCR2216-1G-12XS-2XQ",
      "MikroTik CCR2116-12G-4S+",
      "MikroTik CCR2004-16G-2S+",
      "MikroTik CCR2004-1G-12S+2XS",
      "MikroTik CCR1072-1G-8S+",
      "MikroTik CCR1036-12G-4S",
      "MikroTik CCR1036-8G-2S+",
      "MikroTik CCR1016-12G",
      "MikroTik CCR1009-7G-1C-1S+",
      "MikroTik RB5009UG+S+IN",
      "MikroTik RB4011iGS+RM",
      "MikroTik RB3011UiAS-RM",
      "MikroTik RB1100AHx4",
      "MikroTik RB750Gr3 (hEX)",
      "MikroTik RouterOS x86 / CHR"
    ],
    "Huawei": [
      "Huawei BNG ME60",
      "Huawei BNG ME60-X8",
      "Huawei BNG ME60-X16",
      "Huawei NetEngine NE40E-X8",
      "Huawei NetEngine NE40E-X16",
      "Huawei NetEngine NE40E-M2K",
      "Huawei NetEngine NE8000 M8",
      "Huawei NetEngine NE8000 M14",
      "Huawei NetEngine AR6140",
      "Huawei NetEngine AR6280",
      "Huawei NetEngine AR6300",
      "Huawei S5735 / S6730 L3 Switch"
    ],
    "Cisco": [
      "Cisco ASR 9006 / 9010 BNG",
      "Cisco ASR 9901 / 9904",
      "Cisco ASR 1001-X",
      "Cisco ASR 1002-X",
      "Cisco ASR 1006 / 1009-X",
      "Cisco Catalyst 8300",
      "Cisco Catalyst 8500",
      "Cisco ISR 4331",
      "Cisco ISR 4431",
      "Cisco ISR 4451",
      "Cisco 7206VXR",
      "Cisco IOS-XE Virtual (CSR1000v)"
    ],
    "pfSense / OPNsense": [
      "pfSense CE (x86 / PC Server)",
      "pfSense Plus (x86 / VM)",
      "pfSense Netgate 2100",
      "pfSense Netgate 4200",
      "pfSense Netgate 6100",
      "pfSense Netgate 8200",
      "OPNsense CE (x86 / Server)",
      "OPNsense Business Edition"
    ],
    "Juniper": [
      "Juniper MX204 Universal Router",
      "Juniper MX240 / MX480 BNG",
      "Juniper MX960 BNG",
      "Juniper SRX345",
      "Juniper SRX1500"
    ],
    "Ubiquiti": [
      "Ubiquiti EdgeRouter Infinity (ER-8-XG)",
      "Ubiquiti EdgeRouter Pro (ERPro-8)",
      "Ubiquiti EdgeRouter 6P (ER-6P)",
      "Ubiquiti EdgeRouter 4 (ER-4)",
      "Ubiquiti EdgeRouter X (ER-X)",
      "Ubiquiti UniFi Dream Machine Pro (UDM-Pro)"
    ],
    "ZTE": [
      "ZTE ZXR10 M6000-S BRAS",
      "ZTE ZXR10 M6000-8S / 18S",
      "ZTE ZXR10 T8000"
    ],
    "Nokia": [
      "Nokia 7750 SR-1 / SR-7 BNG",
      "Nokia 7750 SR-12 / SR-14s"
    ],
    "Linux / Software BRAS": [
      "Accel-PPP (Ubuntu / Debian BRAS)",
      "VyOS Router (x86 / Bare Metal)",
      "RP-PPPoE Linux Server",
      "FreeBSD MPD5 PPPoE Server",
      "Ruijie RG-EG / Reyee Gateway",
      "TP-Link Omada ER8411"
    ]
  },

  // --------------------------------------------------------------------------
  // 1. SUPER ADMIN SETTINGS (ISP Owner / Master Ubuntu FreeRADIUS & IPTV)
  // --------------------------------------------------------------------------
  superAdminSettings: {
    // Tab 1: General & White-Label
    portalDomain: "isp.airnova.pk",
    supportHelpline: "051-111-247-668",
    supportEmail: "noc@airnova.pk",
    timezone: "Asia/Karachi (PKT +05:00)",
    allowDealerWhiteLabel: true,
    maintenanceMode: false,

    // Tab 2: FreeRADIUS & Ubuntu Network
    radiusServerIp: "127.0.0.1",
    radiusAuthPort: 1812,
    radiusAcctPort: 1813,
    radiusCoaPort: 3799,
    interimUpdateSec: 300,
    defaultSimultaneousUse: 1,
    autoBindMacOnFirstLogin: true,
    expiredRedirectPool: "expired_walled_garden",
    defaultConnectionType: "Radius PPPoE",
    rejectOnMacMismatch: true,

    // Tab 3: Billing, Tax & Expiry Policy
    defaultExpirySlot: "Afternoon",
    gracePeriodDays: 2,
    autoDisconnectOnExpiry: true,
    taxEnabled: false,
    taxPercent: 19.5,
    taxLabel: "Telecom GST / PRA",
    allowNegativeCustomerBalance: true,
    minDealerDeposit: 5000,
    invoicePrefix: "AN-INV-",

    // Tab 4: IPTV Master Integration
    iptvSyncMode: "Real-Time Webhook",
    iptvApiSecret: "an_live_iptv_99482_secret",
    iptvWebhookRetryCount: 3,

    // Tab 5: WhatsApp / SMS / Email Gateways
    whatsappEnabled: true,
    whatsappGatewayUrl: "https://wa-api.airnova.pk/v1/messages",
    whatsappSender: "+92-300-1112233",
    smsEnabled: true,
    smsProvider: "Branded SMS Pakistan",
    smsSenderId: "AIRNOVA",
    remindBefore3Days: true,
    remindBefore1Day: true,
    remindOnExpiry: true,
    sendWhatsappReceipt: true,
    sendIptvCredentialsOnActivate: true,

    // Tab 6: Global Dealer / Sub-Dealer Policy & Backups
    maxSubDealersPerDealer: 25,
    allowDealersCreateSubDealers: true,
    dealerAllowImmediatePkgChange: true,
    dealerAllowNextBillingPkgChange: true,
    dealerAllowCustomDatePkgChange: true,
    requireCnicKycBeforeActivate: false,
    ubuntuBackupSchedule: "Daily 03:00 AM (MySQL + FreeRADIUS)",
    backupRetentionDays: 30
  },

  // --------------------------------------------------------------------------
  // 2. DEALER SETTINGS (Franchise / Master Dealer Controls)
  // --------------------------------------------------------------------------
  dealerSettings: {
    // Tab 1: Dealer Profile & Receipt
    businessName: "AirNova Islamabad Franchise",
    ownerName: "AirNova Main Dealer",
    helpline: "0300-5551234",
    officeAddress: "Main GT Road, Tarnol, Islamabad",
    city: "Islamabad",
    receiptHeader: "AirNova Fiber & IPTV — Official Receipt",
    receiptFooter: "Thank you for choosing AirNova! Pay before 12:00 PM expiry to avoid disconnect.",

    // Tab 2: Sub-Dealer Controls & Margins
    defaultSubDealerMarginPct: 10,
    subDealerLowBalanceAlert: 2000,
    subDealerMaxCreditLimit: 10000,
    subCanCreateCustomers: true,
    subCanRecharge: true,
    subCanImmediatePkgChange: true,
    subCanNextBillingPkgChange: true,
    subCanCustomDatePkgChange: false,
    subCanClearMac: true,
    subCanDisconnectCoa: true,
    subCanSyncIptv: true,
    subCanBulkOperations: false,

    // Tab 3: Customer, Billing & Recovery Rules
    defaultNewCustomerPkg: "DIS-12Mb-True",
    defaultExpirySlot: "Afternoon",
    allowPartialCashPayment: true,
    autoSendWhatsappReceipt: true,
    recoveryDailyCashLimit: 50000,
    requireCnicOnRegister: false,

    // Tab 4: Dealer IPTV & Security
    autoEnableIptvOnBundles: true,
    iptvSupportWhatsapp: "0300-5551234",
    lowWalletAlertThreshold: 5000,
    twoFactorOtpEnabled: false
  },

  // --------------------------------------------------------------------------
  // 3. SUB-DEALER SETTINGS (Sub-Reseller Shop & Local Preferences)
  // --------------------------------------------------------------------------
  subDealerSettings: {
    activeSubDealerId: "SD-1",
    shopName: "Tarnol Fiber Point",
    contactPerson: "Tarnol Franchise Manager",
    helpline: "0312-4449988",
    area: "Tarnol, Islamabad",
    city: "Islamabad",
    receiptFooter: "For Fiber or IPTV support call 0312-4449988",
    showParentBrandOnReceipt: true,

    // Defaults
    defaultStarterPkg: "DIS-12Mb-True",
    defaultPaymentMethod: "Cash",
    showUdhaarOnReceipt: true,
    autoPrintThermalReceipt: false,

    // Alerts & Security
    whatsappExpiryReminder: true,
    lowBalanceSmsAlert: true,
    twoFactorOtpEnabled: false
  }
};
