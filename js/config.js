/* ============================================================================
   AirNova ISP — Portal Configuration File (CUSTOMIZE HERE!)
   Edit brand name, currency, IPTV server URL, NAS routers, and packages below.
   Changes can also be made live via the "Customize" button inside the portal.
   ============================================================================ */
window.AIRNOVA_CONFIG = {
  brandName: "AirNova ISP",
  brandTagline: "RADIUS + IPTV",
  footerText: "Powered by AirNova Technologies",
  appVersion: "2.0",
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

  // Internet + IPTV Bundle Packages (RADIUS Profiles)
  packages: [
    {
      id: "PKG-1",
      code: "DIS-12Mb-True",
      name: "12 Mbps Fiber + IPTV Basic",
      downMbps: 12,
      upMbps: 6,
      validityDays: 30,
      dealerRate: 1350,
      customerRate: 1800,
      iptvPlan: "AirNova TV Basic (120 CH)",
      iptvScreens: 1,
      iptvBundled: true
    },
    {
      id: "PKG-2",
      code: "DIS-15Mb-True",
      name: "15 Mbps Fiber + IPTV HD",
      downMbps: 15,
      upMbps: 8,
      validityDays: 30,
      dealerRate: 1650,
      customerRate: 2200,
      iptvPlan: "AirNova TV Standard HD (280 CH)",
      iptvScreens: 2,
      iptvBundled: true
    },
    {
      id: "PKG-3",
      code: "DIS-25Mb-Pro",
      name: "25 Mbps Pro + Sports IPTV",
      downMbps: 25,
      upMbps: 15,
      validityDays: 30,
      dealerRate: 2300,
      customerRate: 3000,
      iptvPlan: "AirNova Sports & Movies HD",
      iptvScreens: 2,
      iptvBundled: true
    },
    {
      id: "PKG-4",
      code: "DIS-50Mb-Ultra",
      name: "50 Mbps Ultra + 4K IPTV",
      downMbps: 50,
      upMbps: 25,
      validityDays: 30,
      dealerRate: 3400,
      customerRate: 4500,
      iptvPlan: "AirNova Ultimate 4K (4 Screens)",
      iptvScreens: 4,
      iptvBundled: true
    },
    {
      id: "PKG-5",
      code: "NET-20Mb-Only",
      name: "20 Mbps Internet Only",
      downMbps: 20,
      upMbps: 10,
      validityDays: 30,
      dealerRate: 1800,
      customerRate: 2400,
      iptvPlan: "None",
      iptvScreens: 0,
      iptvBundled: false
    }
  ],

  // FreeRADIUS NAS / MikroTik / Huawei BNG Routers
  nasList: [
    { id: "NAS-1", name: "HW-ISB-09", ip: "45.249.11.243", vendor: "Huawei BNG ME60", coaPort: 3799, type: "Radius PPPoE", onlineSessions: 642, status: "Online" },
    { id: "NAS-2", name: "MT-RWP-01", ip: "103.255.4.12", vendor: "MikroTik CCR2216", coaPort: 3799, type: "Radius PPPoE", onlineSessions: 318, status: "Online" },
    { id: "NAS-3", name: "MT-TRN-02", ip: "103.255.4.28", vendor: "MikroTik CCR1036", coaPort: 3799, type: "Radius PPPoE", onlineSessions: 144, status: "Online" }
  ],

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
