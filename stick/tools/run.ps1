# One entry point for START.cmd. Runs elevated (START asks Windows for permission).
param([string]$Mode = 'report')
$here = $PSScriptRoot
$script:Log = Join-Path (Join-Path (Split-Path -Parent $here) 'reports') ($Mode + '-' + (Get-Date -Format 'yyyy-MM-dd_HHmm') + '.txt')
. (Join-Path $here 'common.ps1')

if (-not (IsAdmin)) {
  Write-Host 'This window is not running as Administrator, so Windows would silently block most steps.' -ForegroundColor Red
  Write-Host 'Close it, double-tap START.cmd again, and tap Yes when Windows asks.' -ForegroundColor Red
  return
}

function Part($file) { Write-Host ''; Write-Host ('########## ' + $file + ' ##########') -ForegroundColor Cyan; & (Join-Path $here $file) }

# Your own extra steps: if tools\local.ps1 exists on the stick, it runs at the end of board setup. Nothing ships in it.
function RunLocal { if (Test-Path (Join-Path $here 'local.ps1')) { Part 'local.ps1' } }

# Show the board right away. Through the watchdog task, so IE runs as you, not as Administrator.
function ShowBoard {
  Get-Process iexplore -ErrorAction SilentlyContinue | Stop-Process -Force
  schtasks /run /tn RetroWatchdog | Out-Null
  Say 'The board is opening now. From here on it opens by itself at sign-in and reopens within 5 minutes if closed.'
}

function CleanAll {
  $env:RETRO_ALL = '1'
  Part 'installer-cleanup.ps1'
  Part 'privacy.ps1'
  Part 'clean.ps1'
  Say ''
  Say ('CLEANING DONE. Free space now: ' + (GB (FreeC)) + '. Reports are in the stick''s reports folder.')
}

switch ($Mode) {
  'report' { Part 'investigate.ps1' }
  'update' { Part 'update.ps1' }
  'clean'  { Part 'installer-cleanup.ps1'; Part 'clean.ps1'; Part 'privacy.ps1' }
  'board'  { Part 'board-setup.ps1'; Part 'harden.ps1'; RunLocal; ShowBoard }
  'all' {
    # The one to pick: the board first (a few minutes, so it's done even if you stop the cleanup), then every
    # cleanup step with its suggested answer, then one restart. The board is back by itself after it.
    Write-Host 'SET UP EVERYTHING: the board first, then the cleanup, then one restart.' -ForegroundColor Yellow
    Write-Host 'Keep the tablet on the charger. 30 to 90 minutes; the last part is slow.' -ForegroundColor Yellow
    Write-Host 'Close this window in the next 15 seconds to cancel. Nothing has changed yet.' -ForegroundColor Yellow
    Start-Sleep -Seconds 15
    Part 'board-setup.ps1'
    Part 'harden.ps1'
    RunLocal
    CleanAll
    Write-Host 'Restarting in 2 minutes. The board opens by itself after sign-in. To stop the restart: shutdown /a' -ForegroundColor Green
    shutdown /r /t 120
  }
  'feed'   { Part 'feed.ps1' }
  'undo'   { Part 'undo.ps1' }
  'cleanall' {
    # Cleans only, every question answered with its suggested answer. Never touches the board.
    Write-Host 'CLEAN EVERYTHING (cleans only; the board is untouched). 30 to 90 minutes, on the charger.' -ForegroundColor Yellow
    Write-Host 'Close this window in the next 15 seconds to cancel. Nothing has changed yet.' -ForegroundColor Yellow
    Start-Sleep -Seconds 15
    CleanAll
    Write-Host 'Restarting in 2 minutes to finish (page file, locked files). To stop it: shutdown /a' -ForegroundColor Green
    shutdown /r /t 120
  }
  default { Write-Host ('Unknown mode: ' + $Mode) }
}
