# One entry point for START.cmd. Runs elevated (START asks Windows for permission).
param([string]$Mode = 'report')
Write-Host ''
Write-Host '  Loading. The first lines can take a few seconds on this tablet.' -ForegroundColor Yellow
$here = $PSScriptRoot
$script:Log = Join-Path (Join-Path (Split-Path -Parent $here) 'reports') ($Mode + '-' + (Get-Date -Format 'yyyy-MM-dd_HHmm') + '.txt')
. (Join-Path $here 'common.ps1')

if (-not (IsAdmin)) {
  Write-Host 'This window is not running as Administrator, so Windows would silently block most steps.' -ForegroundColor Red
  Write-Host 'Close it, double-tap START.cmd again, and tap Yes when Windows asks.' -ForegroundColor Red
  return
}

$script:Step = 0
$script:Steps = 1
$script:Began = Get-Date
function Mins($since) { [int]((Get-Date) - $since).TotalMinutes }

# One numbered step: a banner with what it does and roughly how long, then the elapsed time when it ends.
function Part($file, $what, $time) {
  $script:Step++
  $n = 'STEP ' + $script:Step + ' OF ' + $script:Steps
  if (-not $what) { $what = $file }
  Title ($n + ': ' + $what + ' - Surface Metro Retro')
  Write-Host ''
  Write-Host ('########## ' + $n + ': ' + $what + ' ##########') -ForegroundColor Cyan
  if ($time) { Write-Host ('           Usually ' + $time + '. Text keeps appearing while it works.') -ForegroundColor Cyan }
  Add-Content -Path $global:RetroLog -Value ($n + ': ' + $what + ' (' + $file + ')')
  $t = Get-Date
  & (Join-Path $here $file)
  Say ('Step ' + $script:Step + ' done in ' + (Mins $t) + ' min. ' + (Mins $script:Began) + ' min so far.')
}

# Your own extra steps: if tools\local.ps1 exists on the stick, it runs at the end of board setup. Nothing ships in it.
function HasLocal { Test-Path (Join-Path $here 'local.ps1') }
function RunLocal { if (HasLocal) { Part 'local.ps1' 'Your own extra steps (local.ps1)' 'under a minute' } }

# Show the board right away. Through the watchdog task, so IE runs as you, not as Administrator.
function ShowBoard {
  Get-Process iexplore -ErrorAction SilentlyContinue | Stop-Process -Force
  schtasks /run /tn RetroWatchdog | Out-Null
  Say 'The board is opening now. From here on it opens by itself at sign-in and reopens within 5 minutes if closed.'
}

function CleanAll {
  $env:RETRO_ALL = '1'
  Part 'installer-cleanup.ps1' 'Old Office and Windows update files' '10 to 40 minutes, the slow one'
  Part 'privacy.ps1' 'Privacy: logs, history, telemetry' '5 to 15 minutes'
  Part 'clean.ps1' 'Junk and caches' '5 to 20 minutes'
  Say ''
  Say ('CLEANING DONE. Free space now: ' + (GB (FreeC)) + '. Reports are in the stick''s reports folder.')
}

# The restart, counted down where you can see it. Windows also shows its own notice.
function Restart($why) {
  shutdown /r /t 120
  Title 'Restarting soon - Surface Metro Retro'
  Write-Host ''
  Write-Host ('ALL DONE in ' + (Mins $script:Began) + ' min. ' + $why) -ForegroundColor Green
  Write-Host 'To stop the restart, close this window and type: shutdown /a' -ForegroundColor Green
  Countdown 120 'Restarting'
}

function Cancelable($what) {
  Write-Host $what -ForegroundColor Yellow
  Write-Host 'Nothing has changed yet. Close this window now to cancel.' -ForegroundColor Yellow
  Countdown 10 'Starting'
}

switch ($Mode) {
  'report' { Part 'investigate.ps1' 'Where did my space go? (changes nothing)' 'about 5 minutes' }
  'update' { Part 'update.ps1' 'Windows Update helper' }
  'clean'  { $script:Steps = 3; Part 'installer-cleanup.ps1' 'Old Office and Windows update files'; Part 'clean.ps1' 'Junk and caches'; Part 'privacy.ps1' 'Privacy: logs, history, telemetry' }
  'board'  {
    $script:Steps = 2; if (HasLocal) { $script:Steps = 3 }
    Part 'board-setup.ps1' 'The wall board' '1 to 3 minutes'
    Part 'harden.ps1' 'Lockdown and keep-alive' '1 to 3 minutes'
    RunLocal
    ShowBoard
    Title 'Board set up - Surface Metro Retro'
    Write-Host ('BOARD SET UP in ' + (Mins $script:Began) + ' min. You can close this window.') -ForegroundColor Green
  }
  'all' {
    # The one to pick: the board first (a few minutes, so it's done even if you stop the cleanup), then every
    # cleanup step with its suggested answer, then one restart. The board is back by itself after it.
    $script:Steps = 5; if (HasLocal) { $script:Steps = 6 }
    Cancelable ('SET UP EVERYTHING in ' + $script:Steps + ' steps: the board first, then the cleanup, then one restart.' + "`n" + 'Keep the tablet on the charger. 30 to 90 minutes in all; step ' + ($script:Steps - 2) + ' is the slow one.')
    Part 'board-setup.ps1' 'The wall board' '1 to 3 minutes'
    Part 'harden.ps1' 'Lockdown and keep-alive' '1 to 3 minutes'
    RunLocal
    CleanAll
    Restart 'The board opens by itself after sign-in.'
  }
  'feed'   { Part 'feed.ps1' 'Copy the new feed to the board' 'a few seconds' }
  'undo'   { Part 'undo.ps1' 'Undo the board' 'under a minute' }
  'cleanall' {
    # Cleans only, every question answered with its suggested answer. Never touches the board.
    $script:Steps = 3
    Cancelable 'CLEAN EVERYTHING in 3 steps (cleans only; the board is untouched). 30 to 90 minutes, on the charger.'
    CleanAll
    Restart 'Restarting finishes the page file and locked files.'
  }
  default { Write-Host ('Unknown mode: ' + $Mode) }
}
