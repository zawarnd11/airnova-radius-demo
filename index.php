<?php
require_once __DIR__ . '/api/bootstrap.php';
$user = current_user();
if (!$user) {
    header('Location: login.php');
    exit;
}
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

$roleMap = [
    'super_admin' => 'admin',
    'dealer'      => 'dealer',
    'sub_dealer'  => 'subdealer',
];
$uiRole = $roleMap[$user['role']] ?? 'dealer';
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AirNova ISP — RADIUS + IPTV Portal (PHP)</title>
  <link rel="stylesheet" href="css/styles.css?v=27" />
</head>
<body>
  <div id="anTopLoader" class="an-top-loader"></div>
  <div id="anPageLoader" class="an-page-loader">
    <div class="an-spinner"></div>
    <div style="font-size:13px;font-weight:700;color:#1e293b;">Loading AirNova ISP Portal...</div>
  </div>
  <div class="app-shell">
    <!-- Top Header -->
    <header class="topbar">
      <div class="topbar-left">
        <button onclick="AN.toggleSidebar()" class="icon-btn" title="Toggle Menu">
          <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
        <button onclick="AN.navigate('dashboard')" class="brand-btn">
          <div class="brand-logo">
            <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z"/></svg>
          </div>
          <div>
            <div id="brandNameEl" class="brand-name">AirNova ISP</div>
            <div id="brandTaglineEl" class="brand-sub">RADIUS + IPTV (PHP)</div>
          </div>
        </button>
        <div class="balance-pill">
          <span class="lbl">Balance:</span>
          <span id="headerBalance" class="val">Rs. <?= number_format((float)$user['wallet_balance'], 0) ?></span>
          <?php if ($user['role'] !== 'sub_dealer'): ?>
            <button onclick="AN.openModal('deposit')" class="btn btn-xs btn-ghost-light">+ Add</button>
          <?php endif; ?>
        </div>
        <div id="headerPanelNav" class="header-panel-nav"></div>
      </div>

      <div class="topbar-right">
        <div id="anBellWrap" class="an-bell-wrap">
          <button type="button" id="anBellBtn" onclick="AN.toggleNotifBell(event)" class="an-bell-btn" title="Notifications & Portal Updates" aria-label="Notifications & Updates">
            <svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
            <span id="anUpdateBadge" class="an-bell-badge">0</span>
          </button>
          <div id="anBellMenu" class="an-bell-menu"></div>
        </div>
        <div class="user-chip">
          <div id="userAvatar" class="user-avatar"><?= strtoupper(substr($user['username'], 0, 2)) ?></div>
          <div>
            <div id="userDisplayName" class="user-name"><?= htmlspecialchars($user['business_name'], ENT_QUOTES, 'UTF-8') ?></div>
            <div id="userRoleLabel" class="user-role"><?= htmlspecialchars(ucwords(str_replace('_', ' ', $user['role'])), ENT_QUOTES, 'UTF-8') ?></div>
          </div>
        </div>
        <a href="logout.php" class="btn btn-xs btn-danger">Logout</a>
      </div>
    </header>

    <div class="body-wrap">
      <div id="sidebarBackdrop" class="sidebar-backdrop" onclick="AN.toggleSidebar(false)"></div>

      <!-- Left Sidebar -->
      <aside id="sidebar" class="sidebar">
        <div class="quick-actions">
          <button onclick="AN.quickFilter('Online')" class="quick-btn" title="Online Users">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.14 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"/></svg>
          </button>
          <button onclick="AN.navigate('customers')" class="quick-btn" title="All Customers">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          </button>
          <button onclick="AN.openModal('addCustomer')" class="quick-btn" title="Create Customer">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
          </button>
          <button onclick="AN.openModal('quickRecharge')" class="quick-btn" title="Quick Recharge (RS.)">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
          </button>
        </div>

        <nav id="sidebarNav" class="sidebar-nav"></nav>

        <div class="sidebar-footer">
          <span>App Version: <strong id="appVerEl" style="color:#fff;">2.0</strong></span>
          <span class="badge badge-active">PHP + IPTV</span>
        </div>
      </aside>

      <!-- Main Area -->
      <main id="mainContent" class="main-content"></main>
    </div>
  </div>

  <div id="modalOverlay" class="modal-overlay"><div id="modalBox" class="modal-box"></div></div>
  <div id="toastContainer" class="toast-container"></div>

  <script>
    window.AIRNOVA_PHP_SESSION = <?= json_encode([
      'mode' => 'php',
      'user' => $user,
      'uiRole' => $uiRole,
    ], JSON_UNESCAPED_UNICODE) ?>;
  </script>
  <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js" defer></script>
  <script src="js/config.js?v=54"></script>
  <script src="js/data.js?v=54"></script>
  <script src="js/settings.js?v=54"></script>
  <script src="js/network_olt.js?v=54"></script>
  <script src="js/area_perms.js?v=54"></script>
  <script src="js/app.js?v=54"></script>
  <script src="js/accounts_db.js?v=54"></script>
</body>
</html>
