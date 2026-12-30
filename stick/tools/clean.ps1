# Junk cleaner. Shows the size of each category and asks before deleting it ("Clean everything" takes the
# suggested answer). Never touches your documents or photos. Logs everything to the stick's reports folder.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
$start = FreeC
Say ('Free space now: ' + (GB $start))

function Wipe($paths) { foreach ($p in $paths) { Remove-Item -Path $p -Recurse -Force } }
function Step($name, $paths, $why, $defaultYes) {
  $s = 0; foreach ($p in $paths) { $s += SizeOf $p }
  Head $name
  Say ('  Size: ' + (GB $s) + '   ' + $why)
  if ($s -lt 1MB) { Say '  Nothing worth deleting, skipping.'; return }
  if (Ask '  Delete it?' $defaultYes) { $b = FreeC; Wipe $paths; Say ('  Freed ' + (GB ((FreeC) - $b))) } else { Say '  Skipped.' }
}

# 1. Plain junk. Safe on any Windows.
Step 'Temp files' @('C:\Windows\Temp\*','C:\Users\*\AppData\Local\Temp\*') 'Scratch files programs forgot to delete.' $true
Step 'Crash dumps and error reports' @('C:\Windows\MEMORY.DMP','C:\Windows\Minidump\*','C:\Windows\LiveKernelReports\*','C:\Users\*\AppData\Local\CrashDumps\*','C:\ProgramData\Microsoft\Windows\WER\*','C:\Users\*\AppData\Local\Microsoft\Windows\WER\*') 'Memory snapshots from old crashes, queued to send to Microsoft.' $true
Step 'Windows servicing and setup logs' @('C:\Windows\Logs\CBS\*','C:\Windows\Logs\DISM\*','C:\Windows\Logs\WindowsUpdate\*','C:\Windows\Panther\*','C:\Windows\inf\setupapi*.log','C:\Windows\SoftwareDistribution\DataStore\Logs\*','C:\Windows\System32\LogFiles\*','C:\Windows\System32\WDI\LogFiles\*') 'Years of update and setup logs. Files in use are skipped.' $true
Step 'Web and thumbnail caches' @('C:\Users\*\AppData\Local\Microsoft\Windows\INetCache\*','C:\Users\*\AppData\Local\Microsoft\Windows\Temporary Internet Files\*','C:\Users\*\AppData\Local\Packages\*\AC\INetCache\*','C:\Users\*\AppData\Local\Packages\*\TempState\*','C:\Users\*\AppData\Local\Microsoft\Windows\Explorer\thumbcache_*.db') 'IE and app caches; they rebuild as needed.' $true
Step 'Recycle Bin' @('C:\$Recycle.Bin\*') 'Deleted files still taking space.' $true
Step 'Old Windows copies' @('C:\Windows.old','C:\$Windows.~BT','C:\$Windows.~WS','C:\$WINDOWS.~Q') 'Leftovers from the 8 to 8.1 upgrade, if any.' $true

# 2. Leftover update-unpack folders at the top of C:.
$junk = RootJunk
if ($junk) { Step 'Random-hex leftover folders at C:\' ($junk | ForEach-Object { $_.FullName }) 'Unpacked update installers that never cleaned up (not malware).' $true }

# 3. Windows Update download cache. Services must stop first.
Head 'Windows Update download cache'
$s = SizeOf 'C:\Windows\SoftwareDistribution\Download\*'
Say ('  Size: ' + (GB $s) + '   Downloaded updates already installed or abandoned.')
if ($s -gt 1MB -and (Ask '  Delete it?' $true)) {
  Stop-Service wuauserv, bits, cryptsvc -Force
  $b = FreeC; Wipe @('C:\Windows\SoftwareDistribution\Download\*'); Say ('  Freed ' + (GB ((FreeC) - $b)))
  Start-Service wuauserv, bits, cryptsvc
}

# 4. Office RT's stored old updates (Microsoft's own cleanup tool, already on the Surface).
Head 'Office RT old-update cleanup'
if (AutoYes) { Say '  Skipped in do-everything mode: the installer cleanup already covered this, and this tool can stall waiting for a tap.' }
elseif (Test-Path C:\Windows\System32\OfficeRTCleanup.exe) {
  if (Ask '  Run Microsoft''s OfficeRTCleanup.exe?' $true) { $b = FreeC; & C:\Windows\System32\OfficeRTCleanup.exe | Out-Null; Start-Sleep 5; Say ('  Freed ' + (GB ((FreeC) - $b))) }
} else { Say '  Tool not found, skipping.' }

# 5. Restore points and shadow copies (hidden in System Volume Information).
Head 'Restore points and shadow copies'
vssadmin list shadowstorage 2>&1 | Select-String 'Used|Allocated|Maximum' | ForEach-Object { Say ('  ' + $_.Line.Trim()) }
if (Ask '  Delete all restore points and cap their space at 300 MB?' $true) {
  $b = FreeC
  vssadmin delete shadows /for=C: /all /quiet | Out-Null
  vssadmin resize shadowstorage /for=C: /on=C: /maxsize=300MB | Out-Null
  Say ('  Freed ' + (GB ((FreeC) - $b)))
}

# 6. Hibernation file.
Head 'Hibernation file'
if (Test-Path C:\hiberfil.sys) { if (Ask ('  hiberfil.sys is ' + (GB (Get-Item C:\hiberfil.sys -Force).Length) + '. Turn hibernation off?') $true) { powercfg -h off; Say '  Hibernation off.' } } else { Say '  No hiberfil.sys, nothing to do.' }

# 7. Built-in apps you don't use, plus the hidden copies Windows keeps to reinstall them.
Head 'Built-in apps'
if (-not (SettingYes 'REMOVE_APPS' 'yes')) { Say '  settings.txt says REMOVE_APPS=no, keeping them.' } else {
$appPattern = 'windowscommunicationsapps|Bing|Zune|Xbox|Skype|SkyDrive|Reader|HelpAndTips|Camera|WindowsAlarms|WindowsScan|WindowsSoundRecorder|ReadingList|WindowsReadingList|Getstarted|MoCamera|FreshPaint|Office.OneNote|CheckPoint|f5\.vpn|JunosPulse|Juniper|SonicWALL|VPN|Amazon|Windows\.Photos|WindowsCamera'
$apps = Get-AppxPackage | Where-Object { $_.Name -match $appPattern }
$prov = Get-AppxProvisionedPackage -Online | Where-Object { $_.DisplayName -match $appPattern }
Say '  These would be removed (Mail/Calendar/People, Bing news/sports/finance/travel/food/health/weather, Xbox, Music/Video, Skype, Reader, Help, Camera, Alarms, Scan, Sound Recorder, Reading List, OneNote app, preinstalled corporate VPN apps, Amazon, Photos):'
$apps | ForEach-Object { Say ('    ' + $_.Name) }
Say ('  Plus ' + @($prov).Count + ' hidden reinstall copies. Store, Settings and Internet Explorer are kept. Removed apps take their Start tiles with them.')
if (Ask '  Remove them?' $true) {
  $b = FreeC
  $apps | ForEach-Object { Remove-AppxPackage -Package $_.PackageFullName }
  $prov | ForEach-Object { Remove-AppxProvisionedPackage -Online -PackageName $_.PackageName | Out-Null }
  Wipe @('C:\Users\*\AppData\Local\Packages\microsoft.windowscommunicationsapps_*')
  Say ('  Freed ' + (GB ((FreeC) - $b)))
}
}

# 8. Search indexing. A wall board doesn't need it, and the index can be large.
Head 'Search index'
$s = SizeOf 'C:\ProgramData\Microsoft\Search\Data\*'
Say ('  Size: ' + (GB $s) + '   Turns off Windows Search indexing (search still works, just slower).')
if (Ask '  Turn indexing off and delete the index?' $true) {
  Stop-Service WSearch -Force; Set-Service WSearch -StartupType Disabled
  $b = FreeC; Wipe @('C:\ProgramData\Microsoft\Search\Data\Applications\Windows\*'); Say ('  Freed ' + (GB ((FreeC) - $b)))
}

# 9. Event logs.
Head 'Event logs'
Say ('  Size: ' + (GB (SizeOf 'C:\Windows\System32\winevt\Logs\*')))
if (Ask '  Clear every event log?' $true) { wevtutil el | ForEach-Object { wevtutil cl "$_" 2>$null }; Say '  Cleared.' }

# 10. Installer patch cache.
Step 'Installer patch cache' @('C:\Windows\Installer\$PatchCache$\*') 'Baseline copies of patched files. Only needed to uninstall old patches.' $false

# 11. Component store, deepest pass. Off by default in do-everything mode because it takes up to an hour.
Head 'Component store (WinSxS)'
if (Ask '  Run DISM component cleanup? Makes installed updates permanent. (20 to 60 minutes)' $false) { Dism /Online /Cleanup-Image /StartComponentCleanup /ResetBase }

$end = FreeC
Head 'RESULT'
Say ('Free space: ' + (GB $start) + ' before, ' + (GB $end) + ' now. Freed ' + (GB ($end - $start)) + '.')
Say ('Log saved: ' + $global:RetroLog)
Write-Host 'Cleanup done. Some space only comes back after a restart.' -ForegroundColor Green
