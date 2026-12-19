# Wall board setup: the board opens full screen at sign-in, the tablet never sleeps on the charger, restarts
# daily, and comes back by itself after any crash (harden.ps1 adds the watchdog).
#
# Two ways to run the board, picked by BOARD_URL in settings.txt:
#   blank -> local: the board's files are copied to C:\Board\web and opened from disk. No server, no account.
#   set   -> hosted: IE opens your relay (relay/README.md), and DEVICE_TOKEN pairs it with your private feed.
# Undo it all with START.cmd, option 8.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
$Board = 'C:\Board'
$Web = Join-Path $Board 'web'
if (-not (Test-Path $Board)) { New-Item -ItemType Directory -Path $Board | Out-Null }

function Enc($v) { ([string]$v).Replace('%', '%25').Replace(' ', '%20').Replace('&', '%26').Replace('#', '%23').Replace('=', '%3D') }
function JsText($v) { "'" + ([string]$v).Replace('\', '\\').Replace("'", "\'") + "'" }

$url = Setting 'BOARD_URL' ''
$token = Setting 'DEVICE_TOKEN' ''

Head 'Board files'
$src = Join-Path $Stick 'board'
if (Test-Path (Join-Path $src 'index.html')) {
  if (Test-Path $Web) { Remove-Item $Web -Recurse -Force }
  Copy-Item $src $Web -Recurse -Force
  Say ('  Copied the board to ' + $Web)
} elseif ($url) {
  Say '  No board folder on the stick. That''s fine: the board comes from your relay.'
  if (-not (Test-Path $Web)) { New-Item -ItemType Directory -Path $Web | Out-Null }
} else {
  Say '  The stick has no board folder. Build the stick with "npm run stick", or download the stick zip from the'
  Say '  repo''s Releases page, and copy everything in it to the stick.'
  return
}

# settings.js: settings.txt turned into the board's settings (title, city, units, theme, night hours).
$dim = (Setting 'DIM_AT' '22:00').Split(':')[0]
$bright = (Setting 'BRIGHT_AT' '06:30').Split(':')[0]
$lines = @(
  '/* Written by the Surface Metro Retro stick from settings.txt. */',
  'window.RETRO_SETTINGS = {',
  ('  title: ' + (JsText (Setting 'TITLE' 'start')) + ','),
  ('  city: ' + (JsText (Setting 'CITY' '')) + ','),
  ('  lat: ' + (JsText (Setting 'LAT' '')) + ','),
  ('  lon: ' + (JsText (Setting 'LON' '')) + ','),
  ('  units: ' + (JsText (Setting 'UNITS' 'fahrenheit')) + ','),
  ('  theme: ' + (JsText (Setting 'THEME' 'dark')) + ','),
  ('  night: [' + [int]$dim + ', ' + [int]$bright + ']'),
  '};'
)
Set-Content -Path (Join-Path $Web 'settings.js') -Value $lines -Encoding UTF8
Say '  Wrote settings.js from settings.txt.'
& (Join-Path $PSScriptRoot 'feed.ps1')

if ($url) {
  # A bare relay address gets its trailing slash; a path (like /board) is kept exactly as written, because some
  # hosts answer a stray slash with a redirect to an address old IE can't reach.
  if ($url -match '^https?://[^/]+$') { $url = $url + '/' }
  # A hosted page can't read settings.js from this disk, so the same settings ride in the URL fragment, which
  # IE never sends to any server.
  $frag = 'title=' + (Enc (Setting 'TITLE' 'start')) + '&city=' + (Enc (Setting 'CITY' '')) + '&lat=' + (Enc (Setting 'LAT' '')) +
    '&lon=' + (Enc (Setting 'LON' '')) + '&units=' + (Enc (Setting 'UNITS' 'fahrenheit')) + '&theme=' + (Enc (Setting 'THEME' 'dark'))
  if ($token) { $frag = 'device=' + $token + '&relay=1&' + $frag; Say ('  Hosted mode, paired with your device token: ' + $url) }
  else { Say ('  Hosted mode, no device token (sample or public feed only): ' + $url) }
  $open = $url + '#' + $frag
} else {
  $open = 'file:///C:/Board/web/index.html'
  Say '  Local mode: the board runs from this tablet. No server needed.'
}
Set-Content -Path (Join-Path $Board 'url.txt') -Value $open -Encoding Ascii

Head 'Power: never sleep on the charger'
powercfg /change monitor-timeout-ac 0
powercfg /change standby-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
Say '  Screen and sleep set to Never while plugged in.'

Head 'Open the board full screen at sign-in'
$startup = $env:APPDATA + '\Microsoft\Windows\Start Menu\Programs\Startup'
# Hosted mode waits until Windows says the internet is reachable (up to 3 minutes): IE opened offline shows an
# error page and never retries, which is the classic "blank board after the 4 AM restart". Local mode needs no wait.
$wait = 'timeout /t 3 /nobreak >nul'
if ($url) { $wait = 'powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "for ($i = 0; $i -lt 36; $i++) { if (Get-NetConnectionProfile | Where-Object { $_.IPv4Connectivity -eq ''Internet'' }) { break }; Start-Sleep -Seconds 5 }"' }
# In a .cmd file % starts a variable (%20 would turn into 0), so the address's % signs are doubled.
$cmd = @(
  '@echo off',
  'rem Surface Metro Retro: wait for the network, then open the board in Internet Explorer kiosk mode. Alt+F4 closes it.',
  $wait,
  'rem Only one board: skip if the watchdog or an earlier start already opened it while this one waited.',
  ('tasklist /fi "imagename eq iexplore.exe" | find /i "iexplore.exe" >nul || start "" "%ProgramFiles%\Internet Explorer\iexplore.exe" -k "' + $open.Replace('%', '%%') + '"')
)
Set-Content -Path ($startup + '\retro-board.cmd') -Value $cmd -Encoding Ascii
Copy-Item ($startup + '\retro-board.cmd') (Join-Path $Board 'open-board.cmd') -Force
Say ('  Wrote ' + $startup + '\retro-board.cmd')
# Windows 8.1 signs in to the Start screen and runs startup programs on the desktop behind it, so without this
# the board opens where nobody can see it. Also drop the 10-second delay Windows adds before startup programs.
reg.exe add 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\StartPage' /v OpenAtLogon /t REG_DWORD /d 0 /f | Out-Null
reg.exe add 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\Serialize' /v StartupDelayInMSec /t REG_DWORD /d 0 /f | Out-Null
Say '  Sign-in goes straight to the desktop (not Start), so the board is what you see.'
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\Personalization' 'NoLockScreen' 1
Say '  Lock screen picture off.'

Head 'Internet Explorer: no crash-restore, first-run or close prompts'
reg.exe add 'HKCU\Software\Microsoft\Internet Explorer\Recovery' /v AutoRecover /t REG_DWORD /d 2 /f | Out-Null
reg.exe add 'HKCU\Software\Microsoft\Internet Explorer\Main' /v DisableFirstRunCustomize /t REG_DWORD /d 1 /f | Out-Null
reg.exe add 'HKCU\Software\Microsoft\Internet Explorer\TabbedBrowsing' /v WarnOnClose /t REG_DWORD /d 0 /f | Out-Null
reg.exe add 'HKCU\Software\Microsoft\Internet Explorer\Main' /v Check_Associations /t REG_SZ /d no /f | Out-Null
# Let pages opened from disk run their scripts without the yellow "allow blocked content" bar.
reg.exe add 'HKCU\Software\Microsoft\Internet Explorer\Main\FeatureControl\FEATURE_LOCALMACHINE_LOCKDOWN' /v iexplore.exe /t REG_DWORD /d 0 /f | Out-Null
Say '  Done.'

Head 'Daily restart'
$at = Setting 'RESTART_AT' '04:00'
schtasks /create /tn RetroRestart /tr 'shutdown /r /t 0 /f' /sc daily /st $at /ru SYSTEM /f | Out-Null
Say ('  The tablet restarts every day at ' + $at + '. Old IE leaks memory; a fresh start every day keeps it smooth.')

$auto = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon').AutoAdminLogon
if ($auto -eq '1') {
  Head 'Auto sign-in'
  Say '  Already on. Nothing to do.'
} elseif (SettingYes 'AUTO_SIGNIN' 'yes') {
  Head 'Auto sign-in (the one thing only you can do, about 30 seconds)'
  Say '  A window opens: untick "Users must enter a user name and password", tap OK, type your password twice.'
  Say '  Without this the board stops at the sign-in screen after every restart.'
  Start-Process netplwiz
}

