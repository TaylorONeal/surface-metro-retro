# Copies your feed from the stick to the board. Your agent saves feed.js (or feed.json) at the root of the stick;
# this puts it where the local board reads it. Run it whenever your agent writes a new one (START.cmd, option 6).
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
$Web = 'C:\Board\web'
Head 'Your feed'
if (-not (Test-Path $Web)) { Say '  No board on this tablet yet. Set up the board first (START.cmd, option 2).'; return }
$js = Join-Path $Stick 'feed.js'
$json = Join-Path $Stick 'feed.json'
if (Test-Path $js) {
  Copy-Item $js (Join-Path $Web 'feed.js') -Force
  Say '  Copied feed.js from the stick.'
} elseif (Test-Path $json) {
  $text = (Get-Content $json -Raw)
  Set-Content -Path (Join-Path $Web 'feed.js') -Value ('window.RETRO_FEED = ' + $text + ';') -Encoding UTF8
  Say '  Turned feed.json on the stick into the board''s feed.js.'
} else {
  Say '  No feed.js or feed.json on the stick, so the board shows the sample feed. That''s fine to start.'
  return
}
Get-Process iexplore -ErrorAction SilentlyContinue | Stop-Process -Force
if (Test-Path 'C:\Board\open-board.cmd') { Start-Process 'C:\Board\open-board.cmd' }
Say '  The board reloads with your feed in about 20 seconds.'
