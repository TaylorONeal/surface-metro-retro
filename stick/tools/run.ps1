# One entry point for START.cmd. Runs elevated (START asks Windows for permission).
param([string]$Mode = 'everything')
$here = $PSScriptRoot
$script:Log = Join-Path (Join-Path (Split-Path -Parent $here) 'reports') ($Mode + '-' + (Get-Date -Format 'yyyy-MM-dd_HHmm') + '.txt')
. (Join-Path $here 'common.ps1')

if (-not (IsAdmin)) {
  Write-Host 'This window is not running as Administrator, so Windows would silently block most steps.' -ForegroundColor Red
  Write-Host 'Close it, double-tap START.cmd again, and tap Yes when Windows asks.' -ForegroundColor Red
  return
}

function Part($file) { Write-Host ''; Write-Host ('########## ' + $file + ' ##########') -ForegroundColor Cyan; & (Join-Path $here $file) }

switch ($Mode) {
  'report' { Part 'investigate.ps1' }
  'update' { Part 'update.ps1' }
  'clean'  { Part 'installer-cleanup.ps1'; Part 'clean.ps1'; Part 'privacy.ps1' }
  'board'  { Part 'board-setup.ps1'; Part 'harden.ps1' }
  'feed'   { Part 'feed.ps1' }
  'undo'   { Part 'undo.ps1' }
  'everything' {
    $env:RETRO_ALL = '1'
    Write-Host 'DOING EVERYTHING. Keep the tablet on the charger. 30 to 90 minutes; the last part is slow.' -ForegroundColor Yellow
    Write-Host 'Close this window in the next 15 seconds to cancel. Nothing has changed yet.' -ForegroundColor Yellow
    Start-Sleep -Seconds 15
    Part 'installer-cleanup.ps1'
    Part 'privacy.ps1'
    Part 'clean.ps1'
    Part 'board-setup.ps1'
    Part 'harden.ps1'
    Say ''
    Say ('ALL DONE. Free space now: ' + (GB (FreeC)) + '. Reports are in the stick''s reports folder.')
    Write-Host 'Restarting in 2 minutes to finish (page file, locked files). Take a photo of this window if you like.' -ForegroundColor Green
    Write-Host 'To stop the restart: shutdown /a' -ForegroundColor Green
    shutdown /r /t 120
  }
  default { Write-Host ('Unknown mode: ' + $Mode) }
}
