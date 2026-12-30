# Privacy pass: the things Windows keeps without asking. Location history, telemetry, logs, activity history,
# old VPN and Wi-Fi profiles (every saved network is a place this tablet remembers), crash and trace files, and a
# smaller page file. Does not touch documents, photos, the board, or the Wi-Fi network you're on now.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
$start = FreeC

function Wipe($label, $paths) {
  $b = FreeC
  foreach ($p in $paths) { Remove-Item -Path $p -Recurse -Force }
  Say ('  ' + $label + ': freed ' + (MB ((FreeC) - $b)))
}

Say ('Free space now: ' + (GB $start))
Say 'This runs everything below without more questions. Close the window now to cancel.'
if (AutoYes) { $go = 'go' } else { $go = Read-Host 'Type go and press Enter to start' }
if ($go -notmatch 'go') { Say 'Cancelled. Nothing changed.'; return }

Head '1. Location: off, and history wiped'
if (-not (SettingYes 'LOCATION_OFF' 'yes')) { Say '  settings.txt says LOCATION_OFF=no, skipping.' } else {
Svc 'lfsvc'
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors' 'DisableLocation' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors' 'DisableWindowsLocationProvider' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors' 'DisableSensors' 1
reg.exe add 'HKCU\Software\Microsoft\Windows\CurrentVersion\DeviceAccess\Global\{BFA794E4-F964-4FDB-90F6-51056BFE4B44}' /v Value /t REG_SZ /d Deny /f | Out-Null
Seize 'C:\ProgramData\Microsoft\Windows\LocationProvider'
Wipe 'Location provider data' @('C:\ProgramData\Microsoft\Windows\LocationProvider\*')
Say '  The board uses LAT/LON from settings.txt for weather, so it never needs location.'
}

Head '2. Telemetry and "experience improvement" reporting: off'
foreach ($s in @('DiagTrack','dmwappushservice','WerSvc','wercplsupport','PcaSvc','DPS','WdiServiceHost','WdiSystemHost')) { Svc $s }
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\DataCollection' 'AllowTelemetry' 0
Pol 'HKLM\SOFTWARE\Policies\Microsoft\SQMClient\Windows' 'CEIPEnable' 0
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\AppCompat' 'AITEnable' 0
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\AppCompat' 'DisableInventory' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\AppCompat' 'DisableUAR' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\Windows Error Reporting' 'Disabled' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\HandwritingErrorReports' 'PreventHandwritingErrorReports' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\TabletPC' 'PreventHandwritingDataSharing' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\InputPersonalization' 'RestrictImplicitInkCollection' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\InputPersonalization' 'RestrictImplicitTextCollection' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\AdvertisingInfo' 'DisabledByGroupPolicy' 1
reg.exe add 'HKCU\Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo' /v Enabled /t REG_DWORD /d 0 /f | Out-Null
foreach ($t in @(
  '\Microsoft\Windows\Customer Experience Improvement Program\Consolidator',
  '\Microsoft\Windows\Customer Experience Improvement Program\KernelCeipTask',
  '\Microsoft\Windows\Customer Experience Improvement Program\UsbCeip',
  '\Microsoft\Windows\Customer Experience Improvement Program\BthSQM',
  '\Microsoft\Windows\Application Experience\AitAgent',
  '\Microsoft\Windows\Application Experience\ProgramDataUpdater',
  '\Microsoft\Windows\Application Experience\StartupAppTask',
  '\Microsoft\Windows\Autochk\Proxy',
  '\Microsoft\Windows\DiskDiagnostic\Microsoft-Windows-DiskDiagnosticDataCollector',
  '\Microsoft\Windows\Power Efficiency Diagnostics\AnalyzeSystem',
  '\Microsoft\Windows\Windows Error Reporting\QueueReporting',
  '\Microsoft\Windows\Maintenance\WinSAT',
  '\Microsoft\Windows\Location\Notifications',
  '\Microsoft\Windows\Feedback\Siuf\DmClient')) { schtasks /change /tn $t /disable 2>$null | Out-Null }
Seize 'C:\ProgramData\Microsoft\Diagnosis'
Wipe 'Diagnosis and error reports' @('C:\ProgramData\Microsoft\Diagnosis\*','C:\ProgramData\Microsoft\Windows\WER\*','C:\Users\*\AppData\Local\Microsoft\Windows\WER\*','C:\Windows\appcompat\Programs\*.txt','C:\Windows\appcompat\Programs\Install\*')

Head '3. Logs: wiped, and capped small from now on'
$b = FreeC
foreach ($l in (wevtutil el)) { wevtutil cl "$l" 2>$null }
foreach ($l in @('Application','System','Security','Setup','Microsoft-Windows-Diagnosis-PCW/Operational')) { wevtutil sl "$l" /ms:1048576 2>$null }
Say ('  Event logs: freed ' + (MB ((FreeC) - $b)))
Svc 'diagnosticshub.standardcollector.service'
Wipe 'Windows logs and traces' @('C:\Windows\Logs\*','C:\Windows\Panther\*','C:\Windows\inf\setupapi*.log','C:\Windows\debug\*','C:\Windows\tracing\*','C:\Windows\System32\LogFiles\*','C:\Windows\System32\WDI\LogFiles\*','C:\Windows\System32\WDI\{*','C:\Windows\System32\SleepStudy\*','C:\Windows\System32\sru\*','C:\Windows\SoftwareDistribution\ReportingEvents.log','C:\Windows\WindowsUpdate.log','C:\Windows\SoftwareDistribution\DataStore\Logs\*','C:\Windows\LiveKernelReports\*','C:\Windows\Minidump\*','C:\Windows\MEMORY.DMP','C:\Users\*\AppData\Local\CrashDumps\*','C:\Windows\Performance\WinSAT\DataStore\*')

Head '4. Activity history: recent files, jump lists, IE history, typed text'
Wipe 'Recent items and jump lists' @('C:\Users\*\AppData\Roaming\Microsoft\Windows\Recent\*','C:\Windows\Prefetch\*','C:\Users\*\AppData\Local\Microsoft\Windows\Explorer\thumbcache_*.db','C:\Users\*\AppData\Local\Microsoft\Windows\History\*','C:\Users\*\AppData\Local\Microsoft\InputPersonalization\*','C:\Users\*\AppData\Roaming\Microsoft\InputMethod\*','C:\Users\*\AppData\Local\Microsoft\Windows\ConnectedSearch\History\*')
# IE: history (1) and form data (16) only. Never cookies, site storage or the database IE keeps them in: the board
# keeps its pairing there, and wiping it unpairs the wall.
RunDll32.exe InetCpl.cpl,ClearMyTracksByProcess 17
reg.exe delete 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\RunMRU' /f 2>$null | Out-Null
reg.exe delete 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\TypedPaths' /f 2>$null | Out-Null
reg.exe delete 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\RecentDocs' /f 2>$null | Out-Null
reg.exe delete 'HKCU\Software\Microsoft\Internet Explorer\TypedURLs' /f 2>$null | Out-Null
reg.exe add 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' /v Start_TrackDocs /t REG_DWORD /d 0 /f | Out-Null
reg.exe add 'HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' /v Start_TrackProgs /t REG_DWORD /d 0 /f | Out-Null
Say '  IE history and saved form data cleared. Cookies and site data kept, so the board stays paired. Recent-file tracking off.'

Head '5. VPN and old network profiles'
foreach ($pbk in @('C:\ProgramData\Microsoft\Network\Connections\Pbk\rasphone.pbk') + @(Get-ChildItem 'C:\Users\*\AppData\Roaming\Microsoft\Network\Connections\Pbk\*.pbk' -Force | ForEach-Object { $_.FullName })) {
  if (Test-Path $pbk) {
    $names = @(Get-Content $pbk | Where-Object { $_ -match '^\[.+\]$' })
    Say ('  VPN/dial-up entries removed: ' + ($names -join ', '))
    Remove-Item $pbk -Force
  }
}
Wipe 'RAS/VPN logs' @('C:\Windows\tracing\*','C:\Windows\System32\ras\*.log','C:\Windows\ModemLogs\*')
$now = ''
if (SettingYes 'FORGET_OLD_WIFI' 'yes') {
foreach ($line in (netsh wlan show interfaces)) { if ($line -match '^\s+SSID\s+:\s(.+)$') { $now = $matches[1].Trim() } }
foreach ($line in (netsh wlan show profiles)) {
  if ($line -match 'Profile' -and $line -match ':\s(.+)$') {
    $p = $matches[1].Trim()
    if ($p -and $p -ne $now) { netsh wlan delete profile name="$p" | Out-Null; Say ('  Forgot Wi-Fi: ' + $p) }
  }
}
Say ('  Kept current Wi-Fi: ' + $now)
} else { Say '  settings.txt says FORGET_OLD_WIFI=no, keeping saved Wi-Fi networks.' }
foreach ($k in @('HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\NetworkList\Signatures\Unmanaged','HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\NetworkList\Profiles')) {
  foreach ($sub in (reg.exe query $k 2>$null)) { if ($sub -match '^HKEY') { if ($sub -ne $k.Replace('HKLM','HKEY_LOCAL_MACHINE')) { reg.exe delete $sub /f | Out-Null } } }
}
Say '  Network history cleared. The current Wi-Fi comes back as a new Public network.'

Head '6. Search index: off and deleted'
Svc 'WSearch'
Wipe 'Search index' @('C:\ProgramData\Microsoft\Search\Data\*')

Head '7. Page file: down to a fixed 256 MB (it was 704 MB on the test tablet), wiped at shutdown'
$cs = Get-CimInstance Win32_ComputerSystem
Set-CimInstance -InputObject $cs -Property @{ AutomaticManagedPagefile = $false }
$pf = Get-CimInstance Win32_PageFileSetting
if ($pf) { Set-CimInstance -InputObject $pf -Property @{ InitialSize = [uint32]256; MaximumSize = [uint32]256 } }
else { New-CimInstance -ClassName Win32_PageFileSetting -Property @{ Name = 'C:\pagefile.sys'; InitialSize = [uint32]256; MaximumSize = [uint32]256 } | Out-Null }
reg.exe add 'HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management' /v ClearPageFileAtShutdown /t REG_DWORD /d 1 /f | Out-Null
powercfg -h off
$chk = Get-CimInstance Win32_PageFileSetting
Say ('  Page file set to ' + $chk.InitialSize + '-' + $chk.MaximumSize + ' MB. The space comes back after the restart.')

Head '8. Leftovers'
Seize 'C:\$SysReset'
Wipe 'Old reset, perf and Office install leftovers' @('C:\$SysReset','C:\PerfLogs','C:\MSOCache','C:\Config.Msi\*','C:\Windows\Downloaded Installations\*','C:\Windows\Installer\*.tmp')
Wipe 'Temp, update downloads, recycle bin' @('C:\Windows\Temp\*','C:\Users\*\AppData\Local\Temp\*','C:\Windows\SoftwareDistribution\Download\*','C:\$Recycle.Bin\*','C:\Windows\Installer\$PatchCache$\*')
foreach ($d in (RootJunk)) { Remove-Item $d.FullName -Recurse -Force; Say ('  Removed leftover folder C:\' + $d.Name) }

Head '9. SkyDrive: sync off for good, then the local copy deleted'
$sd = 'HKLM\SOFTWARE\Policies\Microsoft\Windows\Skydrive'
$already = (reg.exe query $sd /v DisableFileSync 2>$null) -match '0x1'
Pol $sd 'DisableFileSync' 1
Pol $sd 'DisableLibrariesDefaultSaveToSkyDrive' 1
Pol 'HKLM\SOFTWARE\Policies\Microsoft\Windows\OneDrive' 'DisableFileSyncNGSC' 1
$local = SizeOf 'C:\Users\*\SkyDrive'
Say ('  Local SkyDrive folder: ' + (GB $local) + '. File Explorer can show far more than this: online-only placeholders take no real space.')
if ($already) {
  Get-Process SkyDrive, OneDrive -ErrorAction SilentlyContinue | Stop-Process -Force
  Wipe 'SkyDrive local copy and cache' @('C:\Users\*\SkyDrive\*','C:\Users\*\OneDrive\*','C:\Users\*\AppData\Local\Microsoft\Windows\SkyDrive\*','C:\Users\*\AppData\Local\Microsoft\OneDrive\*')
  Say '  Sync was already off since the last restart, so your photos online are untouched.'
} else {
  Say '  Sync is now switched off. To be sure deleting here cannot delete your photos online,'
  Say '  the local copy gets deleted on the NEXT run: restart, then run the cleanup (START.cmd, 3) again.'
}

Head '10. Store, and the Start tiles a script can''t remove'
if (SettingYes 'BLOCK_STORE' 'no') {
  Pol 'HKLM\SOFTWARE\Policies\Microsoft\WindowsStore' 'RemoveWindowsStore' 1
  Pol 'HKLM\SOFTWARE\Policies\Microsoft\WindowsStore' 'AutoDownload' 2
  Say '  Store turned off and app auto-downloads stopped (BLOCK_STORE=yes).'
} else { Say '  settings.txt says BLOCK_STORE=no, Store left alone.' }
Say '  Removed apps take their tiles with them. Store and SkyDrive are part of Windows, and Windows 8.1 lets'
Say '  only you unpin tiles: on Start, swipe down on each tile (or right-click) to select several, then Unpin from Start.'

Head 'Done'
$end = FreeC
Say ('Free space: ' + (GB $start) + ' before, ' + (GB $end) + ' now (' + (GB ($end - $start)) + ' freed, more after restart).')
Say ('Report saved on the stick: ' + $global:RetroLog)
Say 'Privacy pass done. Restart to get the page file space back.'
