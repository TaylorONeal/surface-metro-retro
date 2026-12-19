# Lock down what an unpatched 2012 tablet exposes, keep the board running without babysitting, and dim it at
# night. Windows RT 8.1 stopped getting security updates in January 2023, so: no sharing, no remote access, Wi-Fi
# treated as public, and the browser pointed only at your board.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
$Board = 'C:\Board'
if (-not (Test-Path $Board)) { New-Item -ItemType Directory -Path $Board | Out-Null }
$user = $env:USERNAME

Head 'Security'
Get-NetConnectionProfile | Set-NetConnectionProfile -NetworkCategory Public; Say '  Wi-Fi set to Public: the tablet hides from other devices on the network.'
Stop-Service LanmanServer -Force; Set-Service LanmanServer -StartupType Disabled; Say '  File and printer sharing server off.'
Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force; Say '  Old SMB1 protocol off.'
Pol 'HKLM\SYSTEM\CurrentControlSet\Control\Remote Assistance' 'fAllowToGetHelp' 0; Say '  Remote Assistance off.'
Stop-Service RemoteRegistry -Force; Set-Service RemoteRegistry -StartupType Disabled; Say '  Remote Registry off.'
Set-MpPreference -DisableRealtimeMonitoring $false; Update-MpSignature; Say '  Windows Defender on (signature update attempted).'
Pol 'HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting' 'Disabled' 1; Say '  Error reporting off (no more crash dumps piling up).'

Head 'No interruptions on the wall'
Pol 'HKCU\Software\Microsoft\Windows\CurrentVersion\PushNotifications' 'ToastEnabled' 0; Say '  Pop-up notifications off.'
Pol 'HKLM\SOFTWARE\Policies\Microsoft\WindowsStore' 'AutoDownload' 2; Say '  Store app auto-updates off.'
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU' 'NoAutoRebootWithLoggedOnUsers' 1; Say '  Windows Update will not restart the tablet on its own.'
foreach ($n in 'DisableCharmsHint', 'DisableTLcorner', 'DisableTRcorner', 'DisableHelpSticker') { Pol 'HKCU\Software\Policies\Microsoft\Windows\EdgeUI' $n 1 }
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' 'AllowEdgeSwipe' 0; Say '  Charms bar, corner hot spots and tips off.'
powercfg /SETACVALUEINDEX SCHEME_CURRENT SUB_NONE CONSOLELOCK 0; powercfg /SETACTIVE SCHEME_CURRENT; Say '  No password screen when the display wakes.'

Head 'Self-healing board'
$watch = @('@echo off', 'rem Reopen the board if Internet Explorer is not running.', 'tasklist /fi "imagename eq iexplore.exe" | find /i "iexplore.exe" >nul || call "C:\Board\open-board.cmd"')
Set-Content -Path "$Board\watchdog.cmd" -Value $watch -Encoding Ascii
schtasks /create /tn RetroWatchdog /tr "$Board\watchdog.cmd" /sc minute /mo 5 /ru $user /it /f | Out-Null
Say '  Every 5 minutes: if the board is closed or crashed, it reopens.'
schtasks /create /tn RetroRefresh /tr 'taskkill /im iexplore.exe /f' /sc daily /st 14:00 /ru $user /it /f | Out-Null
Say '  2:00 PM daily: IE restarts to clear its memory (the watchdog brings it back).'

Head 'Night dimming'
Set-Content -Path "$Board\brightness.ps1" -Value @('param($level)', 'Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightnessMethods | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{ Brightness = [byte]$level; Timeout = [uint32]1 }') -Encoding Ascii
$ps = 'powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ' + $Board + '\brightness.ps1'
$dimAt = Setting 'DIM_AT' '22:00'; $brightAt = Setting 'BRIGHT_AT' '06:30'
schtasks /create /tn RetroDim /tr ($ps + ' ' + (Setting 'DIM_LEVEL' '20')) /sc daily /st $dimAt /ru SYSTEM /f | Out-Null
schtasks /create /tn RetroBright /tr ($ps + ' ' + (Setting 'BRIGHT_LEVEL' '80')) /sc daily /st $brightAt /ru SYSTEM /f | Out-Null
Say ('  ' + $dimAt + ': screen dims. ' + $brightAt + ': back up.')

Write-Host ''
Write-Host 'Hardening done. Restart once to make everything take effect.' -ForegroundColor Green
