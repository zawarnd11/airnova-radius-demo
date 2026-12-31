# AirNova ISP RADIUS + IPTV - 1-Click Windows PC PHP Server Launcher (Pure ASCII)
$RootDir = $PSScriptRoot
$Port    = 8080
$Url     = "http://127.0.0.1:$Port/login.php"

$Host.UI.RawUI.WindowTitle = "AirNova PHP Server - http://127.0.0.1:$Port"
Clear-Host
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  AirNova ISP RADIUS + IPTV - Local Windows PHP Server" -ForegroundColor White
Write-Host "  Folder : $RootDir" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

function Find-PhpExe {
  $cmd = Get-Command php.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }

  $candidates = @(
    "C:\xampp\php\php.exe",
    "C:\php\php.exe",
    (Join-Path $RootDir ".php\php.exe")
  )
  foreach ($p in $candidates) {
    if (Test-Path $p) { return $p }
  }

  $globs = @(
    "C:\laragon\bin\php\php*\php.exe",
    "C:\wamp64\bin\php\php*\php.exe",
    "C:\tools\php*\php.exe",
    "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\PHP*\php.exe",
    "$env:LOCALAPPDATA\Microsoft\WinGet\Links\php.exe"
  )
  foreach ($g in $globs) {
    $found = Get-ChildItem -Path $g -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) { return $found.FullName }
  }
  return $null
}

$PhpExe = Find-PhpExe

if (-not $PhpExe) {
  Write-Host "PHP not found on this PC. Installing PHP 8.3 via Windows winget..." -ForegroundColor Yellow
  & winget install --id PHP.PHP.8.3 --exact --accept-package-agreements --accept-source-agreements
  Start-Sleep -Seconds 2
  $PhpExe = Find-PhpExe
}

if (-not $PhpExe) {
  Write-Host ""
  Write-Host "Could not find php.exe automatically." -ForegroundColor Red
  Write-Host "Please install XAMPP (https://www.apachefriends.org) or run:" -ForegroundColor Yellow
  Write-Host "  winget install PHP.PHP.8.3" -ForegroundColor White
  Write-Host "Then double-click start_pc_server.bat again." -ForegroundColor Yellow
  Read-Host "Press Enter to exit"
  exit 1
}

$PhpDir = Split-Path -Parent $PhpExe
$ExtDir = Join-Path $PhpDir "ext"
$PhpIni = Join-Path $PhpDir "php.ini"
if (-not (Test-Path $PhpIni)) {
  $devIni = Join-Path $PhpDir "php.ini-development"
  if (Test-Path $devIni) {
    Copy-Item $devIni $PhpIni -Force
  }
}

Write-Host "Using PHP : $PhpExe" -ForegroundColor Green
Write-Host "Database  : Zero-Config SQLite (database\airnova_pc.sqlite)" -ForegroundColor Green
Write-Host "Portal URL: $Url" -ForegroundColor Cyan
Write-Host ""
Write-Host "Default PC Login Accounts (Password: Admin@123):" -ForegroundColor Yellow
Write-Host "  Super Admin : superadmin" -ForegroundColor White
Write-Host "  Dealer      : dealer1" -ForegroundColor White
Write-Host "  Sub-Dealer  : tarnol_net" -ForegroundColor White
Write-Host ""
Write-Host "Opening browser... Keep this window open while customizing!" -ForegroundColor Green
Write-Host "----------------------------------------------------------" -ForegroundColor DarkGray

# Open browser after a short delay
Start-Job -ScriptBlock { param($u) Start-Sleep -Seconds 2; Start-Process $u } -ArgumentList $Url | Out-Null

# Run PHP built-in server with SQLite PDO enabled
$argsList = @()
if (Test-Path $ExtDir) {
  $argsList += @("-d", "extension_dir=$ExtDir")
  if (Test-Path (Join-Path $ExtDir "php_pdo_sqlite.dll")) { $argsList += @("-d", "extension=pdo_sqlite") }
  if (Test-Path (Join-Path $ExtDir "php_sqlite3.dll"))    { $argsList += @("-d", "extension=sqlite3") }
  if (Test-Path (Join-Path $ExtDir "php_curl.dll"))       { $argsList += @("-d", "extension=curl") }
  if (Test-Path (Join-Path $ExtDir "php_mbstring.dll"))   { $argsList += @("-d", "extension=mbstring") }
}
$argsList += @("-S", "127.0.0.1:$Port", "-t", $RootDir)

& $PhpExe @argsList
