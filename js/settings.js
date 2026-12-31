/* ============================================================================
   AirNova ISP — 3-Tier Settings Views (Super Admin, Dealer, Sub-Dealer)
   Every toggle & field saves live into portal state + localStorage.
   ============================================================================ */
window.AIRNOVA_SETTINGS_VIEWS = {
  // --------------------------------------------------------------------------
  // 1. SUPER ADMIN SETTINGS (6 Tabs)
  // --------------------------------------------------------------------------
  renderSuperAdmin(state, cur) {
    const s = state.superAdminSettings;
    const b = state.brand;
    const tv = state.iptvConfig;
    const tab = (state.settingsTab && state.settingsTab.superadmin) || "general";

    const tabs = [
      { id: "general", label: "General & White-Label" },
      { id: "radius", label: "FreeRADIUS & Ubuntu" },
      { id: "billing", label: "Billing, Tax & Expiry" },
      { id: "iptv", label: "IPTV Master Link" },
      { id: "notify", label: "WhatsApp & SMS" },
      { id: "policy", label: "Dealer Policy & Backups" }
    ];

    let body = "";
    if (tab === "general") {
      body = `
        <form onsubmit="AN.saveSuperAdminSettings(event, 'general')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="two-col">
            <div><label class="form-label">ISP Brand Name *</label><input id="sa_brandName" class="form-ctrl" value="${b.name}" required /></div>
            <div><label class="form-label">Portal Tagline</label><input id="sa_tagline" class="form-ctrl" value="${b.tagline}" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Portal Domain (Ubuntu Nginx)</label><input id="sa_domain" class="form-ctrl" value="${s.portalDomain}" /></div>
            <div><label class="form-label">Timezone</label><input id="sa_tz" class="form-ctrl" value="${s.timezone}" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">NOC / Support Helpline</label><input id="sa_helpline" class="form-ctrl" value="${s.supportHelpline}" /></div>
            <div><label class="form-label">Support Email</label><input id="sa_email" class="form-ctrl" value="${s.supportEmail}" /></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">Currency Symbol</label><input id="sa_currency" class="form-ctrl" value="${b.currency}" /></div>
            <div><label class="form-label">Primary Theme Color</label><input id="sa_color" type="color" class="form-ctrl" style="height:36px;padding:3px;" value="${b.primaryColor}" /></div>
            <div><label class="form-label">Footer Credit</label><input id="sa_footer" class="form-ctrl" value="${b.footerText}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">White-Label & Portal Access</div>
            <label class="setting-toggle"><span>Allow Master Dealers to upload custom White-Label Logo</span><input id="sa_allowWL" type="checkbox" ${s.allowDealerWhiteLabel ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Maintenance Mode (Block Dealer/Sub-Dealer logins temporarily)</span><input id="sa_maint" type="checkbox" ${s.maintenanceMode ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save General Settings</button></div>
        </form>
      `;
    } else if (tab === "radius") {
      body = `
        <form onsubmit="AN.saveSuperAdminSettings(event, 'radius')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="four-col">
            <div><label class="form-label">FreeRADIUS Server IP</label><input id="sa_radIp" class="form-ctrl" value="${s.radiusServerIp}" /></div>
            <div><label class="form-label">Auth Port (UDP)</label><input id="sa_authPort" type="number" class="form-ctrl" value="${s.radiusAuthPort}" /></div>
            <div><label class="form-label">Acct Port (UDP)</label><input id="sa_acctPort" type="number" class="form-ctrl" value="${s.radiusAcctPort}" /></div>
            <div><label class="form-label">CoA / PoD Port (UDP)</label><input id="sa_coaPort" type="number" class="form-ctrl" value="${s.radiusCoaPort}" /></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">Interim Acct Interval (Sec)</label><input id="sa_interim" type="number" class="form-ctrl" value="${s.interimUpdateSec}" /></div>
            <div><label class="form-label">Default Simultaneous-Use</label><input id="sa_simUse" type="number" min="1" class="form-ctrl" value="${s.defaultSimultaneousUse}" /></div>
            <div>
              <label class="form-label">Default Connection Type</label>
              <select id="sa_connType" class="form-ctrl">
                ${["Radius PPPoE","Hotspot","IPoE"].map(v => `<option ${s.defaultConnectionType === v ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
          </div>
          <div><label class="form-label">Expired / Walled-Garden MikroTik IP Pool Name</label><input id="sa_expPool" class="form-ctrl" value="${s.expiredRedirectPool}" /></div>
          <div class="setting-group">
            <div class="setting-group-title">Authentication & MAC Security (FreeRADIUS 3.x)</div>
            <label class="setting-toggle"><span>Auto-bind customer MAC address (Calling-Station-Id) on first PPPoE login</span><input id="sa_autoMac" type="checkbox" ${s.autoBindMacOnFirstLogin ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Reject login & log to Invalid Logins on MAC Mismatch</span><input id="sa_rejMac" type="checkbox" ${s.rejectOnMacMismatch ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <button type="button" onclick="AN.navigate('nas')" class="btn btn-outline">Manage NAS / MikroTik Routers (${state.nasList.length}) →</button>
            <button type="submit" class="btn btn-primary">Save FreeRADIUS Settings</button>
          </div>
        </form>
      `;
    } else if (tab === "billing") {
      body = `
        <form onsubmit="AN.saveSuperAdminSettings(event, 'billing')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="three-col">
            <div>
              <label class="form-label">Default Expiry Time Slot</label>
              <select id="sa_expSlot" class="form-ctrl">
                ${["Afternoon","Morning","Evening","Midnight"].map(v => `<option ${s.defaultExpirySlot === v ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
            <div><label class="form-label">Grace Period (Days)</label><input id="sa_grace" type="number" min="0" max="15" class="form-ctrl" value="${s.gracePeriodDays}" /></div>
            <div><label class="form-label">Invoice Prefix</label><input id="sa_invPref" class="form-ctrl" value="${s.invoicePrefix}" /></div>
          </div>
          <div class="three-col">
            <div><label class="form-label">Tax Label (FBR / PRA / SRB)</label><input id="sa_taxLbl" class="form-ctrl" value="${s.taxLabel}" /></div>
            <div><label class="form-label">Tax Percentage (%)</label><input id="sa_taxPct" type="number" step="0.1" class="form-ctrl" value="${s.taxPercent}" /></div>
            <div><label class="form-label">Min Dealer Wallet Deposit (${b.currency})</label><input id="sa_minDep" type="number" class="form-ctrl" value="${s.minDealerDeposit}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">Expiry & Ledger Automation</div>
            <label class="setting-toggle"><span>Auto-Disconnect expired PPPoE users via CoA Cron & suspend IPTV</span><input id="sa_autoDisc" type="checkbox" ${s.autoDisconnectOnExpiry ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Apply Telecom GST / Provincial Tax on Customer Invoices</span><input id="sa_taxEn" type="checkbox" ${s.taxEnabled ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow negative customer balance (Udhaar / Partial recovery tracking)</span><input id="sa_negBal" type="checkbox" ${s.allowNegativeCustomerBalance ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Billing & Tax Policy</button></div>
        </form>
      `;
    } else if (tab === "iptv") {
      body = `
        <form onsubmit="AN.saveSuperAdminSettings(event, 'iptv')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="two-col">
            <div><label class="form-label">IPTV Server API Endpoint URL</label><input id="sa_iptvUrl" class="form-ctrl" value="${tv.serverUrl}" /></div>
            <div>
              <label class="form-label">Sync Architecture Mode</label>
              <select id="sa_iptvMode" class="form-ctrl">
                ${["Real-Time Webhook","Shared MySQL DB","5-Min Ubuntu Cron"].map(v => `<option ${s.iptvSyncMode === v ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="three-col">
            <div><label class="form-label">IPTV API Secret Key</label><input id="sa_iptvSec" type="password" class="form-ctrl" value="${s.iptvApiSecret}" /></div>
            <div><label class="form-label">Webhook Max Retries</label><input id="sa_iptvRetry" type="number" min="1" max="10" class="form-ctrl" value="${s.iptvWebhookRetryCount}" /></div>
            <div><label class="form-label">Default Max IPTV Screens</label><input id="sa_iptvScr" type="number" min="1" max="6" class="form-ctrl" value="${tv.defaultMaxScreens}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">RADIUS ↔ IPTV Master Sync Rules</div>
            <label class="setting-toggle"><span>Auto-create & renew IPTV line on RADIUS Recharge / Change Package</span><input id="sa_iptvCreate" type="checkbox" ${tv.autoCreateOnRecharge ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Auto-suspend IPTV line immediately when RADIUS expires or disables</span><input id="sa_iptvSusp" type="checkbox" ${tv.autoSuspendOnExpiry ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Sync PPPoE password changes automatically to IPTV login</span><input id="sa_iptvPass" type="checkbox" ${tv.syncPasswordWithRadius ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <button type="button" onclick="AN.pingIptv()" class="btn btn-outline">Test IPTV API Connection</button>
            <button type="submit" class="btn btn-primary">Save IPTV Master Settings</button>
          </div>
        </form>
      `;
    } else if (tab === "notify") {
      body = `
        <form onsubmit="AN.saveSuperAdminSettings(event, 'notify')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="two-col">
            <div><label class="form-label">WhatsApp Gateway API URL</label><input id="sa_waUrl" class="form-ctrl" value="${s.whatsappGatewayUrl}" /></div>
            <div><label class="form-label">WhatsApp Business Number</label><input id="sa_waNum" class="form-ctrl" value="${s.whatsappSender}" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">SMS Gateway Provider</label><input id="sa_smsProv" class="form-ctrl" value="${s.smsProvider}" /></div>
            <div><label class="form-label">SMS Masking / Sender ID</label><input id="sa_smsId" class="form-ctrl" value="${s.smsSenderId}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">Automated Customer Notifications</div>
            <label class="setting-toggle"><span>Enable WhatsApp Gateway Alerts</span><input id="sa_waEn" type="checkbox" ${s.whatsappEnabled ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Enable Branded SMS Alerts</span><input id="sa_smsEn" type="checkbox" ${s.smsEnabled ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Send Expiry Reminder 3 Days Before Expiry</span><input id="sa_rem3" type="checkbox" ${s.remindBefore3Days ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Send Expiry Reminder 1 Day Before Expiry</span><input id="sa_rem1" type="checkbox" ${s.remindBefore1Day ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Send Alert on Account Expiry / Disconnect</span><input id="sa_rem0" type="checkbox" ${s.remindOnExpiry ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Send WhatsApp Recharge Receipt & IPTV Login Details on Activation</span><input id="sa_waRec" type="checkbox" ${s.sendWhatsappReceipt ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Notification Settings</button></div>
        </form>
      `;
    } else if (tab === "policy") {
      body = `
        <form onsubmit="AN.saveSuperAdminSettings(event, 'policy')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="three-col">
            <div><label class="form-label">Max Sub-Dealers per Dealer</label><input id="sa_maxSd" type="number" class="form-ctrl" value="${s.maxSubDealersPerDealer}" /></div>
            <div><label class="form-label">Ubuntu Auto-Backup Schedule</label><input id="sa_bkp" class="form-ctrl" value="${s.ubuntuBackupSchedule}" /></div>
            <div><label class="form-label">Backup Retention (Days)</label><input id="sa_bkpDays" type="number" class="form-ctrl" value="${s.backupRetentionDays}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">Global Dealer Permissions & PTA Compliance</div>
            <label class="setting-toggle"><span>Allow Dealers to create & manage Sub-Dealers</span><input id="sa_dSub" type="checkbox" ${s.allowDealersCreateSubDealers ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Dealers: Change Package → Immediate Change</span><input id="sa_dImm" type="checkbox" ${s.dealerAllowImmediatePkgChange ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Dealers: Change Package → Next Billing Date</span><input id="sa_dNext" type="checkbox" ${s.dealerAllowNextBillingPkgChange ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Dealers: Change Package → Custom Date</span><input id="sa_dCust" type="checkbox" ${s.dealerAllowCustomDatePkgChange ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Require PTA CNIC Document Upload before activating new customer</span><input id="sa_kyc" type="checkbox" ${s.requireCnicKycBeforeActivate ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;gap:8px;">
              <button type="button" onclick="AN.exportSettingsJson()" class="btn btn-outline">Export All Settings JSON</button>
              <button type="button" onclick="AN.resetDemo()" class="btn btn-danger">Reset Factory Defaults</button>
            </div>
            <button type="submit" class="btn btn-primary">Save Global Policy</button>
          </div>
        </form>
      `;
    }

    return `
      <section class="panel">
        <div class="panel-header">
          <h1>1. SUPER ADMIN SETTINGS — ISP MASTER CONTROL</h1>
          <span class="badge badge-active">Ubuntu FreeRADIUS + IPTV Ready</span>
        </div>
        <div class="settings-tabs">
          ${tabs.map(t => `<button onclick="AN.setSettingsTab('superadmin', '${t.id}')" class="settings-tab ${tab === t.id ? "active" : ""}">${t.label}</button>`).join("")}
        </div>
        ${body}
      </section>
    `;
  },

  // --------------------------------------------------------------------------
  // 2. DEALER SETTINGS (4 Tabs)
  // --------------------------------------------------------------------------
  renderDealer(state, cur) {
    const d = state.dealerSettings;
    const b = state.brand;
    const tab = (state.settingsTab && state.settingsTab.dealer) || "profile";

    const tabs = [
      { id: "profile", label: "Dealer Profile & Receipt" },
      { id: "subdealers", label: "Sub-Dealer Permissions & Margins" },
      { id: "billing", label: "Customer & Recovery Rules" },
      { id: "security", label: "IPTV & Security" }
    ];

    let body = "";
    if (tab === "profile") {
      body = `
        <form onsubmit="AN.saveDealerSettings(event, 'profile')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="two-col">
            <div><label class="form-label">Dealer / Franchise Business Name *</label><input id="dl_biz" class="form-ctrl" value="${d.businessName}" required /></div>
            <div><label class="form-label">Dealer Owner Name *</label><input id="dl_owner" class="form-ctrl" value="${d.ownerName}" required /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Support Helpline / WhatsApp</label><input id="dl_phone" class="form-ctrl" value="${d.helpline}" /></div>
            <div><label class="form-label">City</label><input id="dl_city" class="form-ctrl" value="${d.city}" /></div>
          </div>
          <div><label class="form-label">Office Address</label><input id="dl_addr" class="form-ctrl" value="${d.officeAddress}" /></div>
          <div class="two-col">
            <div><label class="form-label">Thermal / PDF Receipt Header</label><input id="dl_rHdr" class="form-ctrl" value="${d.receiptHeader}" /></div>
            <div><label class="form-label">Receipt Footer Message</label><input id="dl_rFtr" class="form-ctrl" value="${d.receiptFooter}" /></div>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Dealer Profile</button></div>
        </form>
      `;
    } else if (tab === "subdealers") {
      body = `
        <form onsubmit="AN.saveDealerSettings(event, 'subdealers')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="three-col">
            <div><label class="form-label">Default Sub-Dealer Margin (%)</label><input id="dl_margin" type="number" min="0" max="50" class="form-ctrl" value="${d.defaultSubDealerMarginPct}" /></div>
            <div><label class="form-label">Sub-Dealer Low Balance Alert (${b.currency})</label><input id="dl_sdLow" type="number" class="form-ctrl" value="${d.subDealerLowBalanceAlert}" /></div>
            <div><label class="form-label">Max Credit Limit (${b.currency})</label><input id="dl_sdCred" type="number" class="form-ctrl" value="${d.subDealerMaxCreditLimit}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">Sub-Dealer Role Permissions (Live-Enforced in Sub-Dealer Portal!)</div>
            <label class="setting-toggle"><span>Allow Sub-Dealers to Create New Customers</span><input id="dl_pCreate" type="checkbox" ${d.subCanCreateCustomers ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers to Recharge / Renew Customers (RS.)</span><input id="dl_pRech" type="checkbox" ${d.subCanRecharge ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers: Change Package → Immediate Change</span><input id="dl_pImm" type="checkbox" ${d.subCanImmediatePkgChange ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers: Change Package → Next Billing Date</span><input id="dl_pNext" type="checkbox" ${d.subCanNextBillingPkgChange ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers: Change Package → Custom Date</span><input id="dl_pCust" type="checkbox" ${d.subCanCustomDatePkgChange ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers to Clear Customer MAC Binding</span><input id="dl_pMac" type="checkbox" ${d.subCanClearMac ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers to Send RADIUS CoA Disconnect</span><input id="dl_pDisc" type="checkbox" ${d.subCanDisconnectCoa ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers to Force Sync / Manage Customer IPTV</span><input id="dl_pIptv" type="checkbox" ${d.subCanSyncIptv ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Allow Sub-Dealers to access Bulk Operations</span><input id="dl_pBulk" type="checkbox" ${d.subCanBulkOperations ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Sub-Dealer Controls</button></div>
        </form>
      `;
    } else if (tab === "billing") {
      body = `
        <form onsubmit="AN.saveDealerSettings(event, 'billing')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="three-col">
            <div>
              <label class="form-label">Default Package for New Customers</label>
              <select id="dl_defPkg" class="form-ctrl">
                ${state.packages.map(p => `<option value="${p.code}" ${d.defaultNewCustomerPkg === p.code ? "selected" : ""}>${p.code}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Default Expiry Time Slot</label>
              <select id="dl_expSlot" class="form-ctrl">
                ${["Afternoon","Morning","Evening","Midnight"].map(v => `<option ${d.defaultExpirySlot === v ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
            <div><label class="form-label">Recovery Officer Daily Cash Limit (${b.currency})</label><input id="dl_recLim" type="number" class="form-ctrl" value="${d.recoveryDailyCashLimit}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">Customer Billing & Collection Preferences</div>
            <label class="setting-toggle"><span>Allow Partial Cash Payments (Track Customer Udhaar Balance)</span><input id="dl_partial" type="checkbox" ${d.allowPartialCashPayment ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Auto-send WhatsApp Payment Receipt on every RS. Recharge</span><input id="dl_waRec" type="checkbox" ${d.autoSendWhatsappReceipt ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Require CNIC Number & Scan during new customer registration</span><input id="dl_cnicReq" type="checkbox" ${d.requireCnicOnRegister ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Billing Rules</button></div>
        </form>
      `;
    } else if (tab === "security") {
      body = `
        <form onsubmit="AN.saveDealerSettings(event, 'security')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="two-col">
            <div><label class="form-label">Dealer IPTV Support WhatsApp</label><input id="dl_tvWa" class="form-ctrl" value="${d.iptvSupportWhatsapp}" /></div>
            <div><label class="form-label">Low Wallet Balance Warning (${b.currency})</label><input id="dl_lowBal" type="number" class="form-ctrl" value="${d.lowWalletAlertThreshold}" /></div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">IPTV & Account Security</div>
            <label class="setting-toggle"><span>Auto-enable IPTV bundle when recharging eligible packages</span><input id="dl_autoTv" type="checkbox" ${d.autoEnableIptvOnBundles ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Require WhatsApp / SMS 2FA OTP on Dealer Login</span><input id="dl_2fa" type="checkbox" ${d.twoFactorOtpEnabled ? "checked" : ""} /></label>
          </div>
          <div class="two-col">
            <div><label class="form-label">New Dealer Portal Password (Optional)</label><input id="dl_newPass" type="password" placeholder="Leave blank to keep current" class="form-ctrl" /></div>
            <div><label class="form-label">Confirm Password</label><input id="dl_confPass" type="password" placeholder="Confirm new password" class="form-ctrl" /></div>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save IPTV & Security</button></div>
        </form>
      `;
    }

    return `
      <section class="panel">
        <div class="panel-header">
          <h1>2. DEALER SETTINGS — FRANCHISE & SUB-DEALER CONTROLS</h1>
          <span class="badge badge-info">Wallet: ${cur(state.dealerBalance)}</span>
        </div>
        <div class="settings-tabs">
          ${tabs.map(t => `<button onclick="AN.setSettingsTab('dealer', '${t.id}')" class="settings-tab ${tab === t.id ? "active" : ""}">${t.label}</button>`).join("")}
        </div>
        ${body}
      </section>
    `;
  },

  // --------------------------------------------------------------------------
  // 3. SUB-DEALER SETTINGS (4 Tabs — Live Linked to Parent Dealer Permissions!)
  // --------------------------------------------------------------------------
  renderSubDealer(state, cur) {
    const sdCfg = state.subDealerSettings;
    const ds = state.dealerSettings;
    const activeSd = state.subDealers.find(x => x.id === sdCfg.activeSubDealerId) || state.subDealers[0];
    const tab = (state.settingsTab && state.settingsTab.subdealer) || "profile";

    const tabs = [
      { id: "profile", label: "Shop Profile & Receipt" },
      { id: "defaults", label: "Customer & Package Defaults" },
      { id: "permissions", label: "Assigned Permissions & Limits" },
      { id: "security", label: "Alerts & Security" }
    ];

    let body = "";
    if (tab === "profile") {
      body = `
        <form onsubmit="AN.saveSubDealerSettings(event, 'profile')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="two-col">
            <div>
              <label class="form-label">Active Sub-Dealer Account (Preview Selector)</label>
              <select id="sd_activeId" class="form-ctrl" onchange="AN.switchActiveSubDealer(this.value)">
                ${state.subDealers.map(x => `<option value="${x.id}" ${x.id === activeSd.id ? "selected" : ""}>${x.name} (${x.username}) — ${cur(x.balance)}</option>`).join("")}
              </select>
            </div>
            <div><label class="form-label">Sub-Dealer Shop / Franchise Name *</label><input id="sd_shop" class="form-ctrl" value="${sdCfg.shopName}" required /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Manager / Contact Person</label><input id="sd_contact" class="form-ctrl" value="${sdCfg.contactPerson}" /></div>
            <div><label class="form-label">Shop Helpline / WhatsApp</label><input id="sd_phone" class="form-ctrl" value="${sdCfg.helpline}" /></div>
          </div>
          <div class="two-col">
            <div><label class="form-label">Service Area / Sector</label><input id="sd_area" class="form-ctrl" value="${sdCfg.area}" /></div>
            <div><label class="form-label">City</label><input id="sd_city" class="form-ctrl" value="${sdCfg.city}" /></div>
          </div>
          <div><label class="form-label">Customer Receipt Footer Note</label><input id="sd_rFtr" class="form-ctrl" value="${sdCfg.receiptFooter}" /></div>
          <div class="setting-group">
            <label class="setting-toggle"><span>Display Parent ISP Brand (${state.brand.name}) on Customer Receipts</span><input id="sd_pBrand" type="checkbox" ${sdCfg.showParentBrandOnReceipt ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Shop Profile</button></div>
        </form>
      `;
    } else if (tab === "defaults") {
      body = `
        <form onsubmit="AN.saveSubDealerSettings(event, 'defaults')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="two-col">
            <div>
              <label class="form-label">Default Starter Package</label>
              <select id="sd_defPkg" class="form-ctrl">
                ${state.packages.map(p => `<option value="${p.code}" ${sdCfg.defaultStarterPkg === p.code ? "selected" : ""}>${p.code} — ${cur(p.customerRate)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Default Cash Collection Method</label>
              <select id="sd_payMeth" class="form-ctrl">
                ${["Cash","JazzCash","EasyPaisa","Bank Transfer"].map(v => `<option ${sdCfg.defaultPaymentMethod === v ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="setting-group">
            <div class="setting-group-title">Counter & Receipt Printing Options</div>
            <label class="setting-toggle"><span>Show customer previous Udhaar / due balance on printed receipts</span><input id="sd_udhaar" type="checkbox" ${sdCfg.showUdhaarOnReceipt ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Auto-open 80mm thermal printer dialog after recharge</span><input id="sd_print" type="checkbox" ${sdCfg.autoPrintThermalReceipt ? "checked" : ""} /></label>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Sub-Dealer Defaults</button></div>
        </form>
      `;
    } else if (tab === "permissions") {
      const perms = [
        { label: "Create New Customers", ok: ds.subCanCreateCustomers },
        { label: "Recharge / Receive Payment (RS.)", ok: ds.subCanRecharge },
        { label: "Change Package → Immediate Change", ok: ds.subCanImmediatePkgChange },
        { label: "Change Package → Next Billing Date", ok: ds.subCanNextBillingPkgChange },
        { label: "Change Package → Custom Date", ok: ds.subCanCustomDatePkgChange },
        { label: "Clear Customer MAC Binding", ok: ds.subCanClearMac },
        { label: "Send RADIUS CoA Disconnect", ok: ds.subCanDisconnectCoa },
        { label: "Force Sync / Manage IPTV", ok: ds.subCanSyncIptv },
        { label: "Access Bulk Operations", ok: ds.subCanBulkOperations }
      ];
      body = `
        <div class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="three-col">
            <div style="padding:12px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;">
              <div class="kpi-label">Wallet Balance</div>
              <div style="font-size:20px;font-weight:700;color:#16a34a;margin-top:4px;">${cur(activeSd.balance)}</div>
            </div>
            <div style="padding:12px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;">
              <div class="kpi-label">Commission Margin</div>
              <div style="font-size:20px;font-weight:700;color:#0284c7;margin-top:4px;">${activeSd.marginPct}%</div>
            </div>
            <div style="padding:12px;border:1px solid var(--an-border);border-radius:4px;background:#f8fafc;">
              <div class="kpi-label">Parent Credit Limit</div>
              <div style="font-size:20px;font-weight:700;color:#5b6be1;margin-top:4px;">${cur(ds.subDealerMaxCreditLimit)}</div>
            </div>
          </div>
          <div style="font-size:12px;color:var(--an-muted);">
            These permissions are controlled live from <strong>2. Dealer Settings → Sub-Dealer Permissions & Margins</strong>.
          </div>
          <div class="two-col">
            ${perms.map(p => `
              <div class="perm-chip">
                <span>${p.label}</span>
                <span class="badge ${p.ok ? "badge-active" : "badge-expired"}">${p.ok ? "ALLOWED" : "RESTRICTED"}</span>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    } else if (tab === "security") {
      body = `
        <form onsubmit="AN.saveSubDealerSettings(event, 'security')" class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="setting-group">
            <div class="setting-group-title">Alerts & Login Security</div>
            <label class="setting-toggle"><span>Send WhatsApp expiry reminders to my sub-dealer customers</span><input id="sd_waRem" type="checkbox" ${sdCfg.whatsappExpiryReminder ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Alert me by SMS when wallet drops below ${cur(ds.subDealerLowBalanceAlert)}</span><input id="sd_lowSms" type="checkbox" ${sdCfg.lowBalanceSmsAlert ? "checked" : ""} /></label>
            <label class="setting-toggle"><span>Enable 2FA OTP verification on Sub-Dealer login</span><input id="sd_2fa" type="checkbox" ${sdCfg.twoFactorOtpEnabled ? "checked" : ""} /></label>
          </div>
          <div class="two-col">
            <div><label class="form-label">Change Sub-Dealer Password</label><input id="sd_newPass" type="password" placeholder="Leave blank to keep current" class="form-ctrl" /></div>
            <div><label class="form-label">Confirm Password</label><input id="sd_confPass" type="password" placeholder="Confirm new password" class="form-ctrl" /></div>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Security Settings</button></div>
        </form>
      `;
    }

    return `
      <section class="panel">
        <div class="panel-header">
          <h1>3. SUB-DEALER SETTINGS — ${activeSd.name}</h1>
          <span class="badge badge-active">Margin: ${activeSd.marginPct}% • Bal: ${cur(activeSd.balance)}</span>
        </div>
        <div class="settings-tabs">
          ${tabs.map(t => `<button onclick="AN.setSettingsTab('subdealer', '${t.id}')" class="settings-tab ${tab === t.id ? "active" : ""}">${t.label}</button>`).join("")}
        </div>
        ${body}
      </section>
    `;
  }
};
