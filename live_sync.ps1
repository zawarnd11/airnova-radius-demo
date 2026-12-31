# ============================================================================
# AirNova ISP RADIUS — Live Auto-Sync Watcher for Windows PC
# Watches zawarnd11/airnova-radius-demo (main) every 5 seconds and
# automatically updates E:\Training Softwar\airnova\Reduis on every push.
# ============================================================================
$RepoRefsUrl = "https://github.com/zawarnd11/airnova-radius-demo.git/info/refs?service=git-upload-pack"
$ZipUrl      = "https://github.com/zawarnd11/airnova-radius-demo/archive/refs/heads/main.zip"
$TargetDir   = $PSScriptRoot
$ShaFile     = Join-Path $TargetDir ".last_sync_sha"
$TempZip     = Join-Path $env:TEMP "airnova_live_sync.zip"

$Host.UI.RawUI.WindowTitle = "AirNova RADIUS — Live Auto-Sync (Running)"
Clear-Host
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  AirNova RADIUS + IPTV — Windows PC Live Auto-Sync" -ForegroundColor White
Write-Host "  Folder : $TargetDir" -ForegroundColor Gray
Write-Host "  Status : Watching GitHub every 5 seconds..." -ForegroundColor Green
Write-Host "  Keep this window open; press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$LastSha = ""
if (Test-Path $ShaFile) {
  $LastSha = (Get-Content $ShaFile -Raw).Trim()
}

while ($true) {
  try {
    $wc = New-Object System.Net.WebClient
    $raw = $wc.DownloadString($RepoRefsUrl)
    if ($raw -match "([0-9a-f]{40}) refs/heads/main") {
      $CurrentSha = $Matches[1]
      if ($CurrentSha -ne $LastSha) {
        $ts = Get-Date -Format "HH:mm:ss"
        Write-Host "[$ts] New update detected ($($CurrentSha.Substring(0,7))) — downloading..." -ForegroundColor Yellow

        $wc.DownloadFile($ZipUrl, $TempZip)
        & tar -xf $TempZip --strip-components=1 -C $TargetDir

        Set-Content -Path $ShaFile -Value $CurrentSha -NoNewline
        $LastSha = $CurrentSha

        Write-Host "[$ts] UPDATED! Press F5 in your browser to see changes." -ForegroundColor Green
        try { [console]::beep(950, 140) } catch {}
      }
    }
  } catch {
    $ts = Get-Date -Format "HH:mm:ss"
    Write-Host "[$ts] Waiting for network... ($($_.Exception.Message))" -ForegroundColor DarkGray
  }
  Start-Sleep -Seconds 5
}
