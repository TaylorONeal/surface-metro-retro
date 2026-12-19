# Back to a normal tablet: removes the board's startup entry, scheduled tasks and C:\Board, and restores power
# defaults. Cleanup can't be undone (deleted files are gone), and privacy settings stay as they are.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
Head 'Undo the wall board'
Remove-Item ($env:APPDATA + '\Microsoft\Windows\Start Menu\Programs\Startup\retro-board.cmd') -Force
foreach ($t in 'RetroRestart', 'RetroWatchdog', 'RetroRefresh', 'RetroDim', 'RetroBright') { schtasks /delete /tn $t /f 2>$null | Out-Null; Say ('  Removed task ' + $t) }
Get-Process iexplore -ErrorAction SilentlyContinue | Stop-Process -Force
Remove-Item 'C:\Board' -Recurse -Force
powercfg -restoredefaultschemes
reg.exe delete 'HKCU\Software\Policies\Microsoft\Windows\EdgeUI' /f 2>$null | Out-Null
reg.exe delete 'HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' /f 2>$null | Out-Null
Pol 'HKCU\Software\Microsoft\Windows\CurrentVersion\PushNotifications' 'ToastEnabled' 1
reg.exe delete 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\StartPage' /v OpenAtLogon /f 2>$null | Out-Null
reg.exe delete 'HKLM\SOFTWARE\Policies\Microsoft\Windows\Personalization' /v NoLockScreen /f 2>$null | Out-Null
Say '  Board removed, power settings back to default, charms, notifications, Start at sign-in and lock screen back on.'
reg.exe delete 'HKLM\SOFTWARE\Policies\Microsoft\WindowsStore' /f 2>$null | Out-Null
Say '  Store unblocked if BLOCK_STORE had turned it off. Removed apps come back from the Store.'
Say '  To turn auto sign-in off again: Win+R, netplwiz, tick "Users must enter a user name and password".'
