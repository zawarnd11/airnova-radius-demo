<?php
/**
 * AirNova Fiber — Special Customer Self-Care Mobile App (PWA)
 * Ultra-friendly 3-screen mobile interface:
 *  1. RADIUS Username & Password Login
 *  2. Live Data Usage & Package Dashboard
 *  3. 1-Click Dual-Band (2.4 GHz + 5 GHz) WiFi Name & Password Changer
 */
declare(strict_types=1);
?><!DOCTYPE html>
<html lang="ur" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta name="theme-color" content="#0d9488" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <title>AirNova Fiber — Customer WiFi App</title>
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/svg+xml" href="icon.svg" />
  <link rel="apple-touch-icon" href="icon.svg" />
  <style>
    :root {
      --teal: #0d9488;
      --teal-dark: #0f766e;
      --emerald: #10b981;
      --bg: #f4f7f6;
      --card: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --border: #e2e8f0;
      --danger: #ef4444;
      --radius: 18px;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Nastaliq Urdu", Arial, sans-serif;
      background: linear-gradient(180deg, #e6f4f1 0%, var(--bg) 280px);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      justify-content: center;
    }
    .app-frame {
      width: 100%;
      max-width: 440px;
      min-height: 100vh;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      position: relative;
      box-shadow: 0 0 40px rgba(15, 23, 42, 0.08);
    }
    /* Language switch pill */
    .lang-bar {
      position: absolute;
      top: 14px;
      right: 14px;
      z-index: 20;
      display: inline-flex;
      background: rgba(15, 23, 42, 0.18);
      backdrop-filter: blur(6px);
      border-radius: 999px;
      padding: 3px;
      gap: 2px;
    }
    .lang-bar.light {
      background: #e2e8f0;
    }
    .lang-bar button {
      border: none;
      background: transparent;
      color: #fff;
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
    }
    .lang-bar.light button { color: #475569; }
    .lang-bar button.active {
      background: #ffffff;
      color: var(--teal-dark);
      box-shadow: 0 1px 3px rgba(0,0,0,0.12);
    }

    /* Screen 1: Login */
    .login-hero {
      background: linear-gradient(145deg, #0f766e 0%, #0d9488 55%, #10b981 100%);
      color: #fff;
      padding: 58px 24px 44px;
      text-align: center;
      border-bottom-left-radius: 30px;
      border-bottom-right-radius: 30px;
    }
    .hero-icon {
      width: 68px;
      height: 68px;
      margin: 0 auto 12px;
      border-radius: 20px;
      background: rgba(255,255,255,0.18);
      display: flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(8px);
    }
    .hero-title { font-size: 24px; font-weight: 800; letter-spacing: -0.2px; }
    .hero-sub { font-size: 13px; opacity: 0.9; margin-top: 4px; }

    .login-card {
      margin: -24px 18px 20px;
      background: var(--card);
      border-radius: 22px;
      padding: 24px 20px;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .field-lbl {
      display: block;
      font-size: 12.5px;
      font-weight: 700;
      color: #334155;
      margin-bottom: 6px;
    }
    .input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .input-ctrl {
      width: 100%;
      height: 48px;
      padding: 0 14px;
      border: 1.5px solid var(--border);
      border-radius: 13px;
      font-size: 15px;
      color: var(--text);
      background: #f8fafc;
      outline: none;
      transition: border-color 0.15s, background 0.15s;
    }
    .input-ctrl:focus {
      border-color: var(--teal);
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.12);
    }
    .eye-btn {
      position: absolute;
      right: 10px;
      border: none;
      background: transparent;
      color: #64748b;
      cursor: pointer;
      padding: 6px;
      display: inline-flex;
    }
    .btn-primary-app {
      width: 100%;
      height: 50px;
      border: none;
      border-radius: 14px;
      background: linear-gradient(135deg, #0d9488 0%, #10b981 100%);
      color: #ffffff;
      font-size: 15.5px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 8px 18px rgba(13, 148, 136, 0.28);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: transform 0.1s, opacity 0.15s;
    }
    .btn-primary-app:active { transform: scale(0.985); }
    .btn-primary-app:disabled { opacity: 0.65; cursor: not-allowed; }
    .btn-wa-support {
      width: 100%;
      height: 46px;
      border-radius: 13px;
      border: 1.5px solid #bbf7d0;
      background: #f0fdf4;
      color: #15803d;
      font-size: 14px;
      font-weight: 700;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }

    /* Screen 2: Home Dashboard */
    .home-top {
      padding: 18px 18px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .user-greet { display: flex; align-items: center; gap: 10px; }
    .avatar-circle {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0d9488, #10b981);
      color: #fff;
      font-weight: 800;
      font-size: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 11px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 800;
    }
    .status-pill.online { background: #dcfce7; color: #15803d; }
    .status-pill.offline { background: #f1f5f9; color: #475569; }
    .status-pill.expired { background: #fee2e2; color: #b91c1c; }

    .screen-body {
      padding: 8px 18px 90px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      flex: 1;
    }
    .card {
      background: var(--card);
      border-radius: var(--radius);
      padding: 16px;
      border: 1px solid rgba(226, 232, 240, 0.85);
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
    }
    .pkg-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .pkg-ico {
      width: 44px;
      height: 44px;
      border-radius: 13px;
      background: #e6f4f1;
      color: var(--teal-dark);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    /* Usage Ring */
    .usage-card {
      text-align: center;
      padding: 20px 16px 16px;
    }
    .ring-box {
      position: relative;
      width: 172px;
      height: 172px;
      margin: 0 auto 14px;
    }
    .ring-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .ring-val { font-size: 26px; font-weight: 900; color: var(--text); line-height: 1.1; }
    .ring-lbl { font-size: 12px; font-weight: 700; color: var(--teal-dark); margin-top: 2px; }
    .ring-sub { font-size: 11px; color: var(--muted); margin-top: 2px; }

    .two-tiles {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .mini-tile {
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 11px 12px;
      display: flex;
      align-items: center;
      gap: 10px;
      text-align: left;
    }
    .mini-tile .t-lbl { font-size: 11px; color: var(--muted); font-weight: 600; }
    .mini-tile .t-val { font-size: 14.5px; font-weight: 800; color: var(--text); margin-top: 1px; }

    /* Big WiFi CTA Button */
    .wifi-cta {
      width: 100%;
      border: none;
      border-radius: 18px;
      background: linear-gradient(135deg, #0f766e 0%, #0d9488 55%, #10b981 100%);
      color: #ffffff;
      padding: 18px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      cursor: pointer;
      box-shadow: 0 10px 24px rgba(13, 148, 136, 0.28);
      text-align: left;
    }
    .wifi-cta:active { transform: scale(0.985); }
    .wifi-cta-ico {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: rgba(255,255,255,0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    /* Screen 3: Dual-Band WiFi Editor */
    .sub-header {
      padding: 16px 18px;
      background: #ffffff;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 12px;
      position: sticky;
      top: 0;
      z-index: 10;
    }
    .back-btn {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: #f8fafc;
      color: var(--text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .switch-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .toggle-switch {
      position: relative;
      width: 52px;
      height: 30px;
      flex-shrink: 0;
    }
    .toggle-switch input { opacity: 0; width: 0; height: 0; }
    .toggle-slider {
      position: absolute;
      inset: 0;
      background: #cbd5e1;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.2s;
    }
    .toggle-slider:before {
      content: "";
      position: absolute;
      width: 24px;
      height: 24px;
      left: 3px;
      top: 3px;
      background: #fff;
      border-radius: 50%;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
      transition: transform 0.2s;
    }
    .toggle-switch input:checked + .toggle-slider { background: #10b981; }
    .toggle-switch input:checked + .toggle-slider:before { transform: translateX(22px); }

    .band-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .band-24 { background: #e0f2fe; color: #0369a1; }
    .band-5  { background: #dcfce7; color: #15803d; }

    .strength-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin-top: 7px;
      font-size: 11.5px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .str-weak { background: #fee2e2; color: #b91c1c; }
    .str-good { background: #fef3c7; color: #b45309; }
    .str-strong { background: #dcfce7; color: #15803d; }

    .info-banner {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      border-radius: 14px;
      padding: 12px 14px;
      font-size: 12.5px;
      color: #065f46;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      line-height: 1.5;
    }
    .err-banner {
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 12px;
      padding: 10px 12px;
      font-size: 13px;
      font-weight: 700;
      color: #b91c1c;
    }

    /* Bottom Nav */
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border-top: 1px solid var(--border);
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      padding: 8px 6px 10px;
      z-index: 30;
    }
    .bnav-btn {
      border: none;
      background: transparent;
      color: #64748b;
      font-size: 11.5px;
      font-weight: 700;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      cursor: pointer;
    }
    .bnav-btn.active { color: var(--teal-dark); }

    .toast-app {
      position: fixed;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      background: #0f172a;
      color: #fff;
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
      z-index: 999;
      box-shadow: 0 10px 25px rgba(0,0,0,0.22);
      max-width: calc(100vw - 32px);
      text-align: center;
    }
    .rtl-text { direction: rtl; text-align: right; }
  </style>
</head>
<body>
  <div id="app" class="app-frame"></div>
  <div id="appToast" class="toast-app" style="display:none;"></div>

  <script>
  (function () {
    "use strict";
    const API = "../api/customer_app.php";
    let lang = localStorage.getItem("airnova_capp_lang_v2") || "en";
    let screen = "loading"; // loading | login | home | wifi | success
    let cfg = { brandName: "AirNova Fiber", supportPhone: "0300-9058945" };
    let data = null;
    let lastSaveResult = null;
    let deferredInstallPrompt = null;

    const T = {
      ur: {
        subTitle: "کسٹمر وائی فائی اور ڈیٹا ایپ",
        welcome: "خوش آمدید!",
        loginHint: "اپنا انٹرنیٹ یوزرنیم اور پاسورڈ درج کریں",
        username: "یوزرنیم (Username)",
        password: "پاسورڈ (Password)",
        loginBtn: "لاگ ان کریں (Login)",
        waSupport: "واٹس ایپ ہیلپ لائن",
        installApp: "📲 موبائل میں ایپ انسٹال کریں",
        salam: "السلام علیکم،",
        online: "آن لائن",
        offline: "آف لائن",
        expired: "ایکسپائر",
        daysLeft: "دن باقی ہیں",
        expiresOn: "ایکسپائری:",
        usedMonth: "اس ماہ کا استعمال",
        download: "ڈاؤن لوڈ",
        upload: "اپ لوڈ",
        changeWifiTitle: "وائی فائی نام اور پاسورڈ بدلیں",
        changeWifiSub: "2.4 GHz اور 5 GHz — صرف ایک کلک میں",
        devices: "کنیکٹڈ ڈیوائسز",
        signal: "فائبر سگنل",
        sigGood: "بہترین",
        wifiHeader: "وائی فائی سیٹنگز (Dual-Band)",
        dualBandTitle: "ڈول بینڈ (2.4 GHz & 5 GHz)",
        dualBandSub: "دونوں کا نام اور پاسورڈ ایک ساتھ ایک کلک پر بدلیں",
        add5gSuffix: "5 GHz کے نام کے آخر میں _5G لگائیں",
        wifiName: "وائی فائی کا نیا نام (WiFi Name / SSID)",
        wifiPass: "وائی فائی کا نیا پاسورڈ (کم از کم 8 حروف)",
        band24Title: "2.4 GHz وائی فائی (دور تک سگنل)",
        band5Title: "5 GHz وائی فائی (تیز اسپیڈ)",
        routerNote: "سیو دباتے ہی آپ کے راؤٹر / ONT کا ڈول بینڈ وائی فائی 10 سیکنڈ میں خود بخود تبدیل ہو جائے گا اور آپ کو واٹس ایپ پر بھی میسج آ جائے گا۔",
        saveBtn: "سیو کریں اور راؤٹر اپڈیٹ کریں",
        saving: "راؤٹر اپڈیٹ ہو رہا ہے...",
        successTitle: "وائی فائی کامیابی سے تبدیل ہو گیا!",
        successSub: "اب اپنے موبائل کو نئے وائی فائی پاسورڈ سے کنیکٹ کریں۔",
        backHome: "ہوم پر واپس جائیں",
        navHome: "ہوم",
        navWifi: "وائی فائی",
        navLogout: "لاگ آؤٹ",
        strWeak: "کمزور — کم از کم 8 حروف لکھیں",
        strGood: "اچھا پاسورڈ",
        strStrong: "مضبوط پاسورڈ ✓"
      },
      en: {
        subTitle: "Customer WiFi & Usage App",
        welcome: "Welcome back!",
        loginHint: "Sign in with your RADIUS internet username & password",
        username: "Username",
        password: "Password",
        loginBtn: "Login",
        waSupport: "WhatsApp Support",
        installApp: "📲 Install App on Phone",
        salam: "Salam,",
        online: "Online",
        offline: "Offline",
        expired: "Expired",
        daysLeft: "Days Left",
        expiresOn: "Expires:",
        usedMonth: "Used This Month",
        download: "Download",
        upload: "Upload",
        changeWifiTitle: "Change WiFi Password",
        changeWifiSub: "Dual-Band 2.4 GHz & 5 GHz — 1-Tap Update",
        devices: "Connected",
        signal: "Fiber Signal",
        sigGood: "Excellent",
        wifiHeader: "Dual-Band WiFi Settings",
        dualBandTitle: "Dual-Band Sync (2.4G + 5G)",
        dualBandSub: "Update both 2.4 GHz & 5 GHz together in 1 click",
        add5gSuffix: "Add _5G at the end of 5 GHz WiFi name",
        wifiName: "WiFi Name (SSID)",
        wifiPass: "New WiFi Password (min 8 chars)",
        band24Title: "2.4 GHz WiFi (Long Range)",
        band5Title: "5 GHz WiFi (High Speed)",
        routerNote: "Your Dual-Band ONT / Router will automatically update in ~10 seconds and a confirmation will be sent on WhatsApp.",
        saveBtn: "Save & Update Router",
        saving: "Updating Router...",
        successTitle: "WiFi Updated Successfully!",
        successSub: "Please reconnect your phone using your new WiFi password.",
        backHome: "Back to Home",
        navHome: "Home",
        navWifi: "WiFi",
        navLogout: "Logout",
        strWeak: "Too short — minimum 8 characters",
        strGood: "Good Password",
        strStrong: "Strong Password ✓"
      }
    };

    const t = (k) => (T[lang] && T[lang][k]) || T.en[k] || k;
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

    function showToast(msg) {
      const el = document.getElementById("appToast");
      if (!el) return;
      el.textContent = msg;
      el.style.display = "block";
      clearTimeout(window._cappToastTimer);
      window._cappToastTimer = setTimeout(() => { el.style.display = "none"; }, 3200);
    }

    function waLink() {
      let digits = String(cfg.supportPhone || "03009058945").replace(/\D+/g, "");
      if (digits.startsWith("0") && digits.length === 11) digits = "92" + digits.slice(1);
      return `https://wa.me/${digits}?text=${encodeURIComponent("Assalam-o-Alaikum, I need help with my internet / WiFi.")}`;
    }

    function setLang(l) {
      lang = l;
      localStorage.setItem("airnova_capp_lang_v2", l);
      render();
    }

    function renderLangBar(isLight) {
      return `
        <div class="lang-bar ${isLight ? "light" : ""}">
          <button type="button" class="${lang === "ur" ? "active" : ""}" onclick="CAPP.setLang('ur')">اردو</button>
          <button type="button" class="${lang === "en" ? "active" : ""}" onclick="CAPP.setLang('en')">EN</button>
        </div>
      `;
    }

    function passStrengthHtml(val) {
      const s = String(val || "");
      if (s.length < 8) return `<span class="strength-pill str-weak">⚠ ${t("strWeak")}</span>`;
      const strong = s.length >= 10 && /[0-9]/.test(s) && /[a-zA-Z]/.test(s);
      return strong
        ? `<span class="strength-pill str-strong">● ${t("strStrong")}</span>`
        : `<span class="strength-pill str-good">● ${t("strGood")}</span>`;
    }

    function renderLogin(errMsg) {
      const isUr = lang === "ur";
      return `
        ${renderLangBar(false)}
        <div class="login-hero">
          <div class="hero-icon">
            <svg width="36" height="36" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z"/></svg>
          </div>
          <div class="hero-title">${esc(cfg.brandName)}</div>
          <div class="hero-sub">${t("subTitle")}</div>
        </div>
        <form class="login-card" onsubmit="CAPP.login(event)">
          <div style="text-align:center;">
            <div style="font-size:19px;font-weight:800;">${t("welcome")}</div>
            <div style="font-size:12.5px;color:var(--muted);margin-top:3px;">${t("loginHint")}</div>
          </div>
          ${errMsg ? `<div class="err-banner ${isUr ? "rtl-text" : ""}">❌ ${esc(errMsg)}</div>` : ""}
          <div>
            <label class="field-lbl ${isUr ? "rtl-text" : ""}">${t("username")}</label>
            <input id="cUser" class="input-ctrl" autocomplete="username" placeholder="e.g. ali_fiber" required />
          </div>
          <div>
            <label class="field-lbl ${isUr ? "rtl-text" : ""}">${t("password")}</label>
            <div class="input-wrap">
              <input id="cPass" type="password" class="input-ctrl" style="padding-right:44px;" autocomplete="current-password" placeholder="••••••••" required />
              <button type="button" class="eye-btn" onclick="CAPP.toggleVis('cPass')">
                <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
              </button>
            </div>
          </div>
          <button type="submit" id="cLoginBtn" class="btn-primary-app">${t("loginBtn")}</button>
          <a href="AirNova-WiFi-App.apk" download="AirNova-WiFi-App.apk" class="btn-wa-support" style="background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8;">
            📲 ${lang === "ur" ? "اینڈرائیڈ ایپ ڈاؤن لوڈ کریں (APK)" : "Download Android APK"}
          </a>
          <a href="${waLink()}" target="_blank" rel="noopener" class="btn-wa-support">
            💬 ${t("waSupport")} (<bdi dir="ltr" style="direction:ltr;unicode-bidi:isolate;display:inline-block;">${esc(String(cfg.supportPhone || "03009058945").replace(/-/g, ""))}</bdi>)
          </a>
        </form>
      `;
    }

    function renderBottomNav() {
      return `
        <nav class="bottom-nav">
          <button type="button" class="bnav-btn ${screen === "home" ? "active" : ""}" onclick="CAPP.go('home')">
            <svg width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            <span>${t("navHome")}</span>
          </button>
          <button type="button" class="bnav-btn ${screen === "wifi" ? "active" : ""}" onclick="CAPP.go('wifi')">
            <svg width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z"/></svg>
            <span>${t("navWifi")}</span>
          </button>
          <button type="button" class="bnav-btn" onclick="CAPP.logout()">
            <svg width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
            <span>${t("navLogout")}</span>
          </button>
        </nav>
      `;
    }

    function renderHome() {
      const c = data.customer;
      const u = data.usage;
      const r = data.router;
      const initials = (c.name || c.username || "U").slice(0, 2).toUpperCase();
      const isExp = c.profileStatus === "EXPIRED" || c.profileStatus === "DISABLED";
      const pillCls = isExp ? "expired" : (c.isOnline ? "online" : "offline");
      const pillTxt = isExp ? t("expired") : (c.isOnline ? t("online") : t("offline"));

      // Progress ring stroke calculation
      const pct = u.limitGb > 0 ? Math.min(100, Math.round((u.totalGb / u.limitGb) * 100)) : Math.min(82, Math.max(18, Math.round(u.totalGb % 85)));
      const radius = 72;
      const circ = 2 * Math.PI * radius;
      const offset = circ - (pct / 100) * circ;

      return `
        <div class="home-top">
          <div class="user-greet">
            <div class="avatar-circle">${esc(initials)}</div>
            <div>
              <div style="font-size:12px;color:var(--muted);font-weight:600;">${t("salam")}</div>
              <div style="font-size:16px;font-weight:800;line-height:1.2;">${esc(c.name)}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="status-pill ${pillCls}">● ${pillTxt}</span>
            <button type="button" onclick="CAPP.setLang(lang==='ur'?'en':'ur')" style="border:1px solid var(--border);background:#fff;border-radius:999px;padding:4px 9px;font-size:11px;font-weight:800;color:var(--teal-dark);cursor:pointer;">${lang === "ur" ? "EN" : "اردو"}</button>
          </div>
        </div>

        <div class="screen-body">
          <!-- Package Card -->
          <div class="card pkg-row">
            <div class="pkg-ico">
              <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:15.5px;font-weight:800;color:var(--text);">${esc(c.pkg)}</div>
              <div style="font-size:12px;color:var(--muted);margin-top:2px;">
                ${c.daysLeft !== null ? `<strong>${Math.max(0, c.daysLeft)} ${t("daysLeft")}</strong> • ` : ""}${t("expiresOn")} ${esc(c.expiry)}
              </div>
            </div>
            <button type="button" onclick="CAPP.loadProfile(true)" title="Refresh" style="border:none;background:#f1f5f9;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:15px;">↻</button>
          </div>

          <!-- Data Usage Ring Card -->
          <div class="card usage-card">
            <div class="ring-box">
              <svg width="172" height="172" viewBox="0 0 172 172">
                <circle cx="86" cy="86" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="14" />
                <circle cx="86" cy="86" r="${radius}" fill="none" stroke="url(#anRingGrad)" stroke-width="14" stroke-linecap="round"
                  stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 86 86)" />
                <defs>
                  <linearGradient id="anRingGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#0d9488"/>
                    <stop offset="100%" stop-color="#10b981"/>
                  </linearGradient>
                </defs>
              </svg>
              <div class="ring-center">
                <div class="ring-val">${u.totalGb} GB</div>
                <div class="ring-lbl">${t("usedMonth")}</div>
                <div class="ring-sub">${u.limitGb > 0 ? `/ ${u.limitGb} GB` : "Unlimited"}</div>
              </div>
            </div>

            <div class="two-tiles">
              <div class="mini-tile">
                <div style="font-size:18px;color:#0d9488;">↓</div>
                <div>
                  <div class="t-lbl">${t("download")}</div>
                  <div class="t-val">${u.downloadGb} GB</div>
                </div>
              </div>
              <div class="mini-tile">
                <div style="font-size:18px;color:#2563eb;">↑</div>
                <div>
                  <div class="t-lbl">${t("upload")}</div>
                  <div class="t-val">${u.uploadGb} GB</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Main Prominent CTA: 1-Click Dual-Band WiFi Change -->
          <button type="button" class="wifi-cta" onclick="CAPP.go('wifi')">
            <div style="display:flex;align-items:center;gap:12px;">
              <div class="wifi-cta-ico">
                <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z"/></svg>
              </div>
              <div>
                <div style="font-size:16px;font-weight:800;">${t("changeWifiTitle")}</div>
                <div style="font-size:12px;opacity:0.9;margin-top:2px;">${t("changeWifiSub")}</div>
              </div>
            </div>
            <div style="font-size:20px;font-weight:800;">→</div>
          </button>

          <!-- Current WiFi Summary & Device Info -->
          <div class="two-tiles">
            <div class="card" style="padding:12px;">
              <div style="font-size:11px;color:var(--muted);font-weight:700;">📶 2.4 GHz / 5 GHz</div>
              <div style="font-size:13px;font-weight:800;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.wifi24.ssid)}</div>
              <div style="font-size:11px;color:var(--teal-dark);font-weight:700;margin-top:2px;">${r.dualBandSync ? "Dual-Band Sync ON" : esc(r.wifi5.ssid)}</div>
            </div>
            <div class="card" style="padding:12px;">
              <div style="font-size:11px;color:var(--muted);font-weight:700;">📡 ${t("signal")}</div>
              <div style="font-size:13px;font-weight:800;margin-top:4px;color:#15803d;">${r.rxDbm !== null ? `${r.rxDbm} dBm` : t("sigGood")}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">${r.connectedDevices} ${t("devices")}</div>
            </div>
          </div>

          <a href="${waLink()}" target="_blank" rel="noopener" class="btn-wa-support">
            💬 ${t("waSupport")} (<bdi dir="ltr" style="direction:ltr;unicode-bidi:isolate;display:inline-block;">${esc(String(cfg.supportPhone || "03009058945").replace(/-/g, ""))}</bdi>)
          </a>
        </div>
        ${renderBottomNav()}
      `;
    }

    let wifiForm = { dualBandSync: true, add5gSuffix: true, ssid24: "", pass24: "", ssid5: "", pass5: "" };

    function initWifiFormFromData() {
      if (!data || !data.router) return;
      const r = data.router;
      wifiForm.dualBandSync = r.dualBandSync !== false;
      wifiForm.ssid24 = (r.wifi24 && r.wifi24.ssid) || (data.customer.username + "_WiFi");
      wifiForm.pass24 = (r.wifi24 && r.wifi24.password) || "";
      wifiForm.ssid5  = (r.wifi5 && r.wifi5.ssid) || (wifiForm.ssid24 + "_5G");
      wifiForm.pass5  = (r.wifi5 && r.wifi5.password) || wifiForm.pass24;
      wifiForm.add5gSuffix = wifiForm.ssid5.endsWith("_5G");
    }

    function renderWifiScreen(errMsg) {
      const isUr = lang === "ur";
      const preview5g = wifiForm.add5gSuffix ? ((wifiForm.ssid24 || "MyWiFi").slice(0, 29) + "_5G") : (wifiForm.ssid24 || "MyWiFi");
      return `
        <div class="sub-header">
          <button type="button" class="back-btn" onclick="CAPP.go('home')">←</button>
          <div style="flex:1;">
            <div style="font-size:16px;font-weight:800;">${t("wifiHeader")}</div>
            <div style="font-size:11.5px;color:var(--muted);">${esc(data.router.model)}</div>
          </div>
          <button type="button" onclick="CAPP.setLang(lang==='ur'?'en':'ur')" style="border:1px solid var(--border);background:#f8fafc;border-radius:999px;padding:4px 9px;font-size:11px;font-weight:800;color:var(--teal-dark);cursor:pointer;">${lang === "ur" ? "EN" : "اردو"}</button>
        </div>

        <form class="screen-body" onsubmit="CAPP.saveWifi(event)">
          ${errMsg ? `<div class="err-banner ${isUr ? "rtl-text" : ""}">❌ ${esc(errMsg)}</div>` : ""}

          <!-- Dual-Band 1-Click Sync Toggle Card -->
          <div class="card" style="background:linear-gradient(135deg,#f0fdfa 0%,#ecfdf5 100%);border-color:#99f6e4;">
            <div class="switch-row">
              <div>
                <div style="font-size:14.5px;font-weight:800;color:#0f766e;">⚡ ${t("dualBandTitle")}</div>
                <div style="font-size:12px;color:#065f46;margin-top:2px;">${t("dualBandSub")}</div>
              </div>
              <label class="toggle-switch">
                <input type="checkbox" id="wfSync" ${wifiForm.dualBandSync ? "checked" : ""} onchange="CAPP.toggleDualBand(this.checked)" />
                <span class="toggle-slider"></span>
              </label>
            </div>
            ${wifiForm.dualBandSync ? `
              <label style="display:flex;align-items:center;gap:8px;margin-top:12px;padding-top:10px;border-top:1px dashed #99f6e4;font-size:12.5px;font-weight:700;color:#0f766e;cursor:pointer;">
                <input type="checkbox" id="wfSuffix" ${wifiForm.add5gSuffix ? "checked" : ""} onchange="CAPP.toggleSuffix(this.checked)" />
                <span>${t("add5gSuffix")}</span>
              </label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                <span class="band-badge band-24">2.4 GHz: <strong id="prev24">${esc(wifiForm.ssid24 || "MyWiFi")}</strong></span>
                <span class="band-badge band-5">5 GHz: <strong id="prev5">${esc(preview5g)}</strong></span>
              </div>
            ` : ""}
          </div>

          <!-- 2.4 GHz (or Unified Dual-Band) Inputs -->
          <div class="card" style="display:flex;flex-direction:column;gap:14px;">
            ${!wifiForm.dualBandSync ? `<div><span class="band-badge band-24">📶 ${t("band24Title")}</span></div>` : ""}
            <div>
              <label class="field-lbl ${isUr ? "rtl-text" : ""}">${t("wifiName")}</label>
              <input id="wfSsid24" class="input-ctrl" value="${esc(wifiForm.ssid24)}" maxlength="32" required oninput="CAPP.onSsid24Input(this.value)" placeholder="e.g. Home_Fiber" />
            </div>
            <div>
              <label class="field-lbl ${isUr ? "rtl-text" : ""}">${t("wifiPass")}</label>
              <div class="input-wrap">
                <input id="wfPass24" type="password" class="input-ctrl" style="padding-right:44px;" value="${esc(wifiForm.pass24)}" minlength="8" maxlength="63" required oninput="CAPP.onPass24Input(this.value)" placeholder="••••••••" />
                <button type="button" class="eye-btn" onclick="CAPP.toggleVis('wfPass24')">👁</button>
              </div>
              <div id="wfStr24">${passStrengthHtml(wifiForm.pass24)}</div>
            </div>
          </div>

          <!-- Separate 5 GHz Card (only shown when Dual-Band Sync is OFF) -->
          ${!wifiForm.dualBandSync ? `
            <div class="card" style="display:flex;flex-direction:column;gap:14px;">
              <div><span class="band-badge band-5">⚡ ${t("band5Title")}</span></div>
              <div>
                <label class="field-lbl ${isUr ? "rtl-text" : ""}">5 GHz ${t("wifiName")}</label>
                <input id="wfSsid5" class="input-ctrl" value="${esc(wifiForm.ssid5)}" maxlength="32" required oninput="CAPP.onSsid5Input(this.value)" placeholder="e.g. Home_Fiber_5G" />
              </div>
              <div>
                <label class="field-lbl ${isUr ? "rtl-text" : ""}">5 GHz ${t("wifiPass")}</label>
                <div class="input-wrap">
                  <input id="wfPass5" type="password" class="input-ctrl" style="padding-right:44px;" value="${esc(wifiForm.pass5)}" minlength="8" maxlength="63" required oninput="CAPP.onPass5Input(this.value)" placeholder="••••••••" />
                  <button type="button" class="eye-btn" onclick="CAPP.toggleVis('wfPass5')">👁</button>
                </div>
                <div id="wfStr5">${passStrengthHtml(wifiForm.pass5)}</div>
              </div>
            </div>
          ` : ""}

          <div class="info-banner ${isUr ? "rtl-text" : ""}">
            <div style="font-size:20px;flex-shrink:0;">📡</div>
            <div>${t("routerNote")}</div>
          </div>

          <button type="submit" id="wfSaveBtn" class="btn-primary-app">
            ✅ ${t("saveBtn")} →
          </button>
        </form>
        ${renderBottomNav()}
      `;
    }

    function renderSuccessScreen() {
      const r = lastSaveResult || { wifi24: wifiForm, wifi5: wifiForm, whatsappNotified: false };
      return `
        <div class="screen-body" style="justify-content:center;padding-top:40px;">
          <div class="card" style="text-align:center;padding:28px 20px;display:flex;flex-direction:column;gap:14px;">
            <div style="width:68px;height:68px;border-radius:50%;background:#dcfce7;color:#15803d;font-size:34px;display:flex;align-items:center;justify-content:center;margin:0 auto;">✓</div>
            <div style="font-size:20px;font-weight:900;color:#15803d;">${t("successTitle")}</div>
            <div style="font-size:13px;color:var(--muted);">${t("successSub")}</div>
            <div style="background:#f8fafc;border:1px solid var(--border);border-radius:14px;padding:14px;text-align:left;display:flex;flex-direction:column;gap:8px;font-size:13px;">
              <div><span class="band-badge band-24">2.4 GHz</span> <strong>${esc(r.wifi24.ssid)}</strong> • <code>${esc(r.wifi24.password)}</code></div>
              <div><span class="band-badge band-5">5 GHz</span> <strong>${esc(r.wifi5.ssid)}</strong> • <code>${esc(r.wifi5.password)}</code></div>
            </div>
            ${r.whatsappNotified ? `<div style="font-size:12px;color:#15803d;font-weight:700;">💬 WhatsApp پر نیا پاسورڈ بھیج دیا گیا ہے</div>` : ""}
            <button type="button" class="btn-primary-app" onclick="CAPP.go('home')">${t("backHome")}</button>
          </div>
        </div>
        ${renderBottomNav()}
      `;
    }

    function render(errMsg) {
      const root = document.getElementById("app");
      if (!root) return;
      if (screen === "loading") {
        root.innerHTML = `<div style="flex:1;display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--teal-dark);">⏳ Loading ${esc(cfg.brandName)}...</div>`;
      } else if (screen === "login") {
        root.innerHTML = renderLogin(errMsg);
      } else if (screen === "home") {
        root.innerHTML = renderHome();
      } else if (screen === "wifi") {
        root.innerHTML = renderWifiScreen(errMsg);
      } else if (screen === "success") {
        root.innerHTML = renderSuccessScreen();
      }
    }

    async function loadProfile(showToastMsg) {
      try {
        const res = await fetch(`${API}?action=profile&t=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
        if (res.status === 401) {
          screen = "login";
          render();
          return;
        }
        const d = await res.json();
        if (d && d.ok) {
          data = d;
          cfg.brandName = d.brandName || cfg.brandName;
          cfg.supportPhone = d.supportPhone || cfg.supportPhone;
          initWifiFormFromData();
          if (screen === "loading" || screen === "login") screen = "home";
          render();
          if (showToastMsg) showToast(lang === "ur" ? "ڈیٹا اپڈیٹ ہو گیا ✓" : "Refreshed ✓");
        } else {
          screen = "login";
          render(d && d.error);
        }
      } catch (e) {
        screen = "login";
        render("Server connection error");
      }
    }

    window.CAPP = {
      setLang,
      go(s) {
        screen = s;
        if (s === "wifi") initWifiFormFromData();
        render();
      },
      toggleVis(id) {
        const el = document.getElementById(id);
        if (el) el.type = el.type === "password" ? "text" : "password";
      },
      toggleDualBand(checked) {
        wifiForm.dualBandSync = !!checked;
        if (!checked && !wifiForm.ssid5) {
          wifiForm.ssid5 = (wifiForm.ssid24 || "MyWiFi") + "_5G";
          wifiForm.pass5 = wifiForm.pass24;
        }
        render();
      },
      toggleSuffix(checked) {
        wifiForm.add5gSuffix = !!checked;
        render();
      },
      onSsid24Input(v) {
        wifiForm.ssid24 = v;
        const p24 = document.getElementById("prev24");
        const p5 = document.getElementById("prev5");
        if (p24) p24.textContent = v || "MyWiFi";
        if (p5) p5.textContent = wifiForm.add5gSuffix ? ((v || "MyWiFi").slice(0, 29) + "_5G") : (v || "MyWiFi");
      },
      onPass24Input(v) {
        wifiForm.pass24 = v;
        const el = document.getElementById("wfStr24");
        if (el) el.innerHTML = passStrengthHtml(v);
      },
      onSsid5Input(v) { wifiForm.ssid5 = v; },
      onPass5Input(v) {
        wifiForm.pass5 = v;
        const el = document.getElementById("wfStr5");
        if (el) el.innerHTML = passStrengthHtml(v);
      },
      loadProfile,
      async login(e) {
        e.preventDefault();
        const btn = document.getElementById("cLoginBtn");
        const u = (document.getElementById("cUser").value || "").trim();
        const p = document.getElementById("cPass").value || "";
        if (btn) { btn.disabled = true; btn.textContent = "⏳ ..."; }
        try {
          const res = await fetch(`${API}?action=login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ username: u, password: p })
          });
          const d = await res.json();
          if (d && d.ok) {
            await loadProfile(false);
          } else {
            render((d && d.error) || "Login failed");
          }
        } catch (err) {
          render("Server se rabta nahi ho saka");
        }
      },
      async saveWifi(e) {
        e.preventDefault();
        const btn = document.getElementById("wfSaveBtn");
        if (btn) { btn.disabled = true; btn.textContent = "⏳ " + t("saving"); }
        try {
          const payload = {
            dualBandSync: wifiForm.dualBandSync,
            add5gSuffix: wifiForm.add5gSuffix,
            ssid24: wifiForm.ssid24.trim(),
            pass24: wifiForm.pass24.trim(),
            ssid5: wifiForm.dualBandSync ? "" : wifiForm.ssid5.trim(),
            pass5: wifiForm.dualBandSync ? "" : wifiForm.pass5.trim()
          };
          const res = await fetch(`${API}?action=update_wifi`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify(payload)
          });
          const d = await res.json();
          if (d && d.ok) {
            lastSaveResult = d;
            await loadProfile(false);
            screen = "success";
            render();
            showToast(t("successTitle"));
          } else {
            render((d && d.error) || "Update failed");
          }
        } catch (err) {
          render("Network error — try again");
        }
      },
      async logout() {
        await fetch(`${API}?action=logout`, { method: "POST", credentials: "same-origin" }).catch(() => {});
        data = null;
        screen = "login";
        render();
      },
      async installPwa() {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        render();
      }
    };

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (screen === "login") render();
    });
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }

    (async function boot() {
      render();
      try {
        const res = await fetch(`${API}?action=config&t=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
        const d = await res.json();
        if (d && d.ok) {
          cfg.brandName = d.brandName || cfg.brandName;
          cfg.supportPhone = d.supportPhone || cfg.supportPhone;
          if (d.loggedIn) {
            await loadProfile(false);
            return;
          }
        }
      } catch (_) {}
      screen = "login";
      render();
    })();
  })();
  </script>
</body>
</html>
