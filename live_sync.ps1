# AirNova ISP RADIUS - Live Auto-Sync Watcher for Windows 10/11 (Pure ASCII)
$RepoRefsUrl = "https://github.com/zawarnd11/airnova-radius-demo.git/info/refs?service=git-upload-pack"
$ZipUrl      = "https://github.com/zawarnd11/airnova-radius-demo/archive/refs/heads/main.zip"
$TargetDir   = $PSScriptRoot
$ShaFile     = Join-Path $TargetDir ".last_sync_sha"
$TempZip     = Join-Path $env:TEMP "airnova_live_sync.zip"

$Host.UI.RawUI.WindowTitle = "AirNova RADIUS - Live Auto-Sync (Running)"
Clear-Host
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  AirNova RADIUS + IPTV - Windows PC Live Auto-Sync" -ForegroundColor White
Write-Host "  Folder : $TargetDir" -ForegroundColor Gray
Write-Host "  Status : Watching GitHub every 5 seconds..." -ForegroundColor Green
Write-Host "  Keep this window open; press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

$LastSha = ""
if (Test-Path $ShaFile) {
  $LastSha = (Get-Content $ShaFile -Raw).Trim()
}

while ($true) {
  try {
    $raw = & curl.exe -sL --max-time 10 $RepoRefsUrl
    $joined = ($raw -join "`n")
    if ($joined -match "([0-9a-f]{40}) refs/heads/main") {
      $CurrentSha = $Matches[1]
      if ($CurrentSha -ne $LastSha) {
        $ts = Get-Date -Format "HH:mm:ss"
        Write-Host "[$ts] New update found ($($CurrentSha.Substring(0,7))) - downloading..." -ForegroundColor Yellow

        & curl.exe -sL --max-time 30 $ZipUrl -o $TempZip
        if ((Test-Path $TempZip) -and ((Get-Item $TempZip).Length -gt 1000)) {
          & tar.exe -xf $TempZip --strip-components=1 -C $TargetDir
          Set-Content -Path $ShaFile -Value $CurrentSha -NoNewline
          $LastSha = $CurrentSha
          Write-Host "[$ts] UPDATED SUCCESSFULLY! Press Ctrl+F5 in browser." -ForegroundColor Green
          try { [console]::beep(950, 140) } catch {}
        } else {
          Write-Host "[$ts] Download failed, will retry in 5s..." -ForegroundColor Red
        }
      }
    } else {
      $ts = Get-Date -Format "HH:mm:ss"
      Write-Host "[$ts] Waiting for GitHub response..." -ForegroundColor DarkGray
    }
  } catch {
    $ts = Get-Date -Format "HH:mm:ss"
    Write-Host "[$ts] Sync error: $($_.Exception.Message)" -ForegroundColor Red
  }
  Start-Sleep -Seconds 5
}
