/* AirNova — Account persistence (PHP mode only)
   Super Admin / Dealer / Sub-Dealer create, edit, password change, delete and
   top-up are saved into the real database (resellers table, bcrypt hash) via
   api/resellers.php, so login.php accepts the new username / password.
   In offline index.html mode (no PHP session) this file does nothing. */
(function () {
  "use strict";
  if (!window.AIRNOVA_PHP_SESSION || !window.AN || !window.AN._getState) return;

  const AN = window.AN;
  const FALLBACK_PASS = "Pass se set karein";
  const $ = (id) => document.getElementById(id);
  const val = (id) => ($(id) ? String($(id).value).trim() : "");
  const raw = (id) => ($(id) ? String($(id).value) : "");
  const num = (id) => parseFloat(val(id)) || 0;
  const toast = (m, t) => AN._toast(m, t);

  async function api(action, payload) {
    try {
      const res = await fetch("api/resellers.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(Object.assign({ action }, payload || {}))
      });
      let data = {};
      try { data = await res.json(); } catch (_) { /* ignore */ }
      if (!res.ok || data.ok === false || data.error) {
        toast((data && (data.error || data.message)) || ("Server error " + res.status), "error");
        return null;
      }
      return data;
    } catch (err) {
      toast("Database connection failed: " + err.message, "error");
      return null;
    }
  }

  function status(r) { return Number(r.is_active) ? "Active" : "Disabled"; }

  async function syncAccountsFromDb(silent) {
    try {
      const res = await fetch("api/resellers.php?type=all_accounts", { credentials: "same-origin" });
      if (!res.ok) { if (!silent) toast("Accounts load failed (" + res.status + ")", "error"); return; }
      const d = await res.json();
      const state = AN._getState();
      state.superAdmins = (d.super_admins || []).map(r => ({
        id: String(r.id), username: r.username, password: r.plain_password || FALLBACK_PASS,
        name: r.business_name || "", roleTitle: r.contact_name || "Super Admin",
        phone: r.phone || "", email: r.city || "", status: status(r)
      }));
      state.dealers = (d.dealers || []).map(r => ({
        id: String(r.id), username: r.username, password: r.plain_password || FALLBACK_PASS,
        name: r.business_name || r.username, owner: r.contact_name || "",
        phone: r.phone || "", area: r.area || "",
        balance: +r.wallet_balance || 0, marginPct: +r.margin_percent || 0,
        customers: +r.customer_count || 0, active: +r.active_count || 0,
        status: status(r)
      }));
      state.subDealers = (d.sub_dealers || []).map(r => ({
        id: String(r.id), username: r.username, password: r.plain_password || FALLBACK_PASS,
        name: r.business_name || r.username, parentDealer: r.parent_name || "",
        phone: r.phone || "", area: r.area || "",
        balance: +r.wallet_balance || 0, marginPct: +r.margin_percent || 0,
        customers: +r.customer_count || 0, active: +r.active_count || 0,
        status: status(r)
      }));
      AN._rerender();
    } catch (err) {
      if (!silent) toast("Accounts load failed: " + err.message, "error");
    }
  }

  async function done(msg, route) {
    AN._closeModal();
    await syncAccountsFromDb(true);
    if (route && AN.navigate) AN.navigate(route);
    toast(msg);
  }

  function checkPass(p, c) {
    if (!p || p.length < 4) { toast("Password kam az kam 4 characters ka hona chahiye", "error"); return false; }
    if (c !== null && p !== c) { toast("Passwords match nahi kar rahe", "error"); return false; }
    return true;
  }

  // ----------------------------- Super Admin -----------------------------
  AN.submitAddSuperAdmin = async function (e) {
    e.preventDefault();
    const username = val("saUser"), password = raw("saPass");
    if (!username) return toast("Username required", "error");
    if (!checkPass(password, null)) return;
    const r = await api("create_account", {
      role: "super_admin", username, password,
      business_name: val("saName") || username, contact_name: val("saRoleTitle") || "Super Admin",
      phone: val("saPhone"), city: val("saEmail"), is_active: val("saStatus") !== "Disabled" ? 1 : 0
    });
    if (r) done(`Super Admin ${username} database mai save ho gaya`, "superadmins");
  };
  AN.submitEditSuperAdmin = async function (e, id) {
    e.preventDefault();
    const username = val("editSaUser");
    if (!username) return toast("Username required", "error");
    const r = await api("update_account", {
      id, username, business_name: val("editSaName") || username,
      contact_name: val("editSaRoleTitle") || "Super Admin",
      phone: val("editSaPhone"), city: val("editSaEmail"),
      is_active: val("editSaStatus") === "Active" ? 1 : 0
    });
    if (r) done(`Super Admin ${username} update ho gaya (database)`, "superadmins");
  };
  AN.submitChangeSuperAdminPass = async function (e, id) {
    e.preventDefault();
    const p = raw("saNewPass"), c = raw("saConfPass");
    if (!checkPass(p, c)) return;
    const r = await api("change_password", { id, password: p });
    if (r) done("Password database mai change ho gaya — ab naye password se login karein", "superadmins");
  };
  AN.deleteSuperAdmin = async function (id) {
    if (!confirm("Kya aap is Super Admin ko delete karna chahte hain?")) return;
    const r = await api("delete_account", { id });
    if (r) done("Super Admin delete ho gaya", "superadmins");
  };

  // ------------------------------- Dealer --------------------------------
  AN.submitAddDealer = async function (e) {
    e.preventDefault();
    const username = val("dlUser"), password = raw("dlPass");
    if (!username) return toast("Username required", "error");
    if (!checkPass(password, null)) return;
    const r = await api("create_account", {
      role: "dealer", username, password,
      business_name: val("dlName") || username, contact_name: val("dlOwner"),
      phone: val("dlPhone"), area: val("dlArea"), wallet_balance: num("dlBal"),
      margin_percent: num("dlMargin"), is_active: val("dlStatus") === "Active" ? 1 : 0
    });
    if (r) done(`Dealer ${username} database mai save ho gaya`, "dealers");
  };
  AN.submitEditDealer = async function (e, id) {
    e.preventDefault();
    const username = val("editDlUser");
    if (!username) return toast("Username required", "error");
    const r = await api("update_account", {
      id, username, business_name: val("editDlName") || username,
      contact_name: val("editDlOwner"), phone: val("editDlPhone"), area: val("editDlArea"),
      wallet_balance: num("editDlBal"), margin_percent: num("editDlMargin"),
      is_active: val("editDlStatus") === "Active" ? 1 : 0
    });
    if (r) done(`Dealer ${username} update ho gaya (database)`, "dealers");
  };
  AN.submitChangeDealerPass = async function (e, id) {
    e.preventDefault();
    const p = raw("dlNewPass"), c = raw("dlConfPass");
    if (!checkPass(p, c)) return;
    const r = await api("change_password", { id, password: p });
    if (r) done("Dealer password database mai change ho gaya", "dealers");
  };
  AN.submitTopupDealer = async function (e, id) {
    e.preventDefault();
    const amount = num("dlTopupAmt");
    if (amount <= 0) return toast("Valid amount enter karein", "error");
    const r = await api("topup_dealer", { id, amount, note: val("dlTopupNote") });
    if (r) done(`Rs ${amount} dealer wallet mai add ho gaye`, "dealers");
  };
  AN.deleteDealer = async function (id) {
    if (!confirm("Kya aap is Dealer ko delete karna chahte hain?")) return;
    const r = await api("delete_account", { id });
    if (r) done("Dealer delete ho gaya", "dealers");
  };

  // ----------------------------- Sub-Dealer ------------------------------
  AN.submitAddSubDealer = async function (e) {
    e.preventDefault();
    const username = val("sdUser"), password = raw("sdPass");
    if (!username) return toast("Username required", "error");
    if (!checkPass(password, null)) return;
    const r = await api("create_account", {
      role: "sub_dealer", username, password,
      business_name: val("sdName") || username, parent_dealer_name: val("sdParent"),
      phone: val("sdPhone"), area: val("sdArea"), wallet_balance: num("sdBal"),
      margin_percent: num("sdMargin"), is_active: val("sdStatus") === "Active" ? 1 : 0
    });
    if (r) done(`Sub-Dealer ${username} database mai save ho gaya`, "subdealers");
  };
  AN.submitEditSubDealer = async function (e, id) {
    e.preventDefault();
    const username = val("editSdUser");
    if (!username) return toast("Username required", "error");
    const r = await api("update_account", {
      id, username, business_name: val("editSdName") || username,
      parent_dealer_name: val("editSdParent"), phone: val("editSdPhone"), area: val("editSdArea"),
      wallet_balance: num("editSdBal"), margin_percent: num("editSdMargin"),
      is_active: val("editSdStatus") === "Active" ? 1 : 0
    });
    if (r) done(`Sub-Dealer ${username} update ho gaya (database)`, "subdealers");
  };
  AN.submitChangeSubDealerPass = async function (e, id) {
    e.preventDefault();
    const p = raw("sdNewPass"), c = raw("sdConfPass");
    if (!checkPass(p, c)) return;
    const r = await api("change_password", { id, password: p });
    if (r) done("Sub-Dealer password database mai change ho gaya", "subdealers");
  };
  AN.deleteSubDealer = async function (id) {
    if (!confirm("Kya aap is Sub-Dealer ko delete karna chahte hain?")) return;
    const r = await api("delete_account", { id });
    if (r) done("Sub-Dealer delete ho gaya", "subdealers");
  };

  AN.syncAccountsFromDb = syncAccountsFromDb;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => syncAccountsFromDb(true));
  } else {
    syncAccountsFromDb(true);
  }
})();
