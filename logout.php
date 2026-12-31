<?php
require_once __DIR__ . '/api/bootstrap.php';
$u = current_user();
if ($u) {
    log_activity($u, 'Auth', 'Signed out');
}
$_SESSION = [];
session_destroy();
header('Location: login.php');
exit;
