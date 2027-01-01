<?php
require_once __DIR__ . '/api/bootstrap.php';

if (current_user()) {
    header('Location: index.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = (string)($_POST['password'] ?? '');
    try {
        $st = db()->prepare('SELECT * FROM resellers WHERE LOWER(username) = LOWER(?) AND is_active = 1 LIMIT 1');
        $st->execute([$username]);
        $user = $st->fetch();
        if ($user && password_verify($password, $user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['reseller_id'] = (int)$user['id'];
            log_activity($user, 'Auth', 'Signed in to AirNova RADIUS + IPTV Portal');
            header('Location: index.php');
            exit;
        }
        $error = 'Wrong Credentials. Please check your username and password.';
    } catch (Throwable $e) {
        $error = 'Database connection error. Check config/env.php.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AirNova ISP — Reseller Login</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      background: #2b333c;
      color: #e2e8f0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .login-wrap { width: 100%; max-width: 520px; }
    .brand { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
    .brand-icon {
      width: 44px; height: 44px; border-radius: 10px;
      background: linear-gradient(135deg, #38bdf8, #5b6be1);
      display: flex; align-items: center; justify-content: center; color: #fff;
    }
    .brand h1 { font-size: 22px; color: #fff; font-weight: 700; }
    .brand p { font-size: 12px; color: #94a3b8; letter-spacing: 0.4px; }
    .welcome { font-size: 18px; color: #f8fafc; margin-bottom: 4px; }
    .subtitle { font-size: 13.5px; color: #94a3b8; margin-bottom: 20px; }
    .divider { border: none; border-top: 1px solid rgba(255,255,255,0.22); margin: 18px 0; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    label { display: block; font-size: 12px; color: #cbd5e1; margin-bottom: 6px; }
    input {
      width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 4px;
      background: #ffffff; color: #1e293b; font-size: 14px;
    }
    input:focus { outline: none; border-color: #5b6be1; }
    .error-box {
      background: rgba(220, 38, 69, 0.16); border: 1px solid #dc2645; color: #fecdd3;
      padding: 10px 12px; border-radius: 4px; font-size: 13px; margin-bottom: 14px;
    }
    .actions { display: flex; justify-content: flex-end; }
    button {
      background: #5b6be1; color: #fff; border: none; border-radius: 4px;
      padding: 10px 26px; font-size: 14px; font-weight: 600; cursor: pointer;
    }
    button:hover { background: #4959d0; }
    .footer { margin-top: 38px; text-align: center; font-size: 12px; color: #94a3b8; }
    .footer span { color: #38bdf8; }
    @media (max-width: 520px) { .form-row { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="login-wrap">
    <div class="brand">
      <div class="brand-icon">
        <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z"/></svg>
      </div>
      <div>
        <h1>AirNova ISP</h1>
        <p>RADIUS + IPTV RESELLER PORTAL</p>
      </div>
    </div>

    <div class="welcome">Welcome back,</div>
    <div class="subtitle">Please sign in to your account.</div>

    <?php if ($error): ?>
      <div class="error-box"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
    <?php endif; ?>

    <form method="post" autocomplete="off">
      <hr class="divider" />
      <div class="form-row">
        <div>
          <label for="username">Username</label>
          <input id="username" name="username" type="text" placeholder="Username" required autofocus />
        </div>
        <div>
          <label for="password">Password</label>
          <input id="password" name="password" type="password" placeholder="Password" required />
        </div>
      </div>
      <hr class="divider" />
      <div class="actions">
        <button type="submit">Login</button>
      </div>
    </form>

    <?php if (($CONFIG['db']['driver'] ?? '') === 'sqlite'): ?>
      <div style="margin-top:18px;padding:10px 14px;border-radius:4px;background:rgba(56,189,248,0.1);border:1px solid rgba(56,189,248,0.3);font-size:12px;color:#cbd5e1;line-height:1.6;">
        <strong style="color:#38bdf8;">Local PC PHP Mode (SQLite Database Active):</strong><br/>
        Default Initial Login (until changed inside portal):<br/>
        Super Admin: <code>superadmin</code> &nbsp;|&nbsp; Dealer: <code>dealer1</code> &nbsp;|&nbsp; Sub-Dealer: <code>tarnol_net</code> &nbsp;|&nbsp; Password: <code>Admin@123</code>
      </div>
    <?php endif; ?>

    <div class="footer">Powered by · <span>AirNova Technologies</span></div>
  </div>
</body>
</html>
