# The big hidden one. On a Surface RT, C:\Windows\Installer fills up with years of Office RT update files (.msp):
# about 6 GB on the tablet this kit was built on, invisible to File Explorer and to Disk Cleanup.
# Step 1 deletes patch files Windows no longer tracks at all (safe). Step 2 deletes patches Windows marks as
# replaced by newer ones (Office keeps working; only its Repair button may stop working). Step 3 resets the
# Windows Update database. Step 4 (only if settings.txt says so) deletes Office itself. Shows sizes, asks first.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
$start = FreeC
Say ('Free space now: ' + (GB $start))
$ud = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Installer\UserData'

Head 'Reading what Windows Installer still uses (about a minute)'
$used = @(Get-ChildItem $ud -Recurse | Get-ItemProperty | ForEach-Object { $_.LocalPackage } | Where-Object { $_ })
Say ('  Files Windows still references: ' + $used.Count)
if ($used.Count -lt 10) {
  Say '  Could not read that list (is this window "Administrator"?). Stopping without deleting anything.'
  return
}

Head 'Step 1: patch files Windows no longer tracks'
$orph = @(Get-ChildItem C:\Windows\Installer\*.ms? -Force | Where-Object { $used -notcontains $_.FullName })
$s = 0; foreach ($f in $orph) { $s += $f.Length }
Say ('  ' + $orph.Count + ' files, ' + (GB $s))
if ($s -gt 1MB -and (Ask '  Delete them?' $true)) { $b = FreeC; $orph | Remove-Item -Force; Say ('  Freed ' + (GB ((FreeC) - $b))) }

Head 'Step 2: old Office updates replaced by newer ones'
$old = @()
foreach ($p in (Get-ChildItem "$ud\S-1-5-18\Products\*\Patches\*")) {
  $state = (Get-ItemProperty $p.PSPath).State
  if ($state -eq 2 -or $state -eq 4) {
    $pkg = (Get-ItemProperty ("$ud\S-1-5-18\Patches\" + $p.PSChildName)).LocalPackage
    if ($pkg -and (Test-Path $pkg)) { $old += Get-Item $pkg -Force }
  }
}
$old = @($old | Sort-Object FullName -Unique)
$s = 0; foreach ($f in $old) { $s += $f.Length }
Say ('  ' + $old.Count + ' files, ' + (GB $s) + '. Office keeps working; its Repair option may not.')
if ($s -gt 1MB -and (Ask '  Delete them?' $true)) { $b = FreeC; $old | Remove-Item -Force; Say ('  Freed ' + (GB ((FreeC) - $b))) }

Head 'Step 3: Windows Update database'
$s = SizeOf 'C:\Windows\SoftwareDistribution\DataStore\DataStore.edb'
Say ('  ' + (GB $s) + '. History of past update checks; Windows rebuilds it.')
if ($s -gt 1MB -and (Ask '  Delete it?' $true)) {
  Stop-Service wuauserv, bits -Force
  $b = FreeC; Remove-Item 'C:\Windows\SoftwareDistribution\DataStore\*' -Recurse -Force; Say ('  Freed ' + (GB ((FreeC) - $b)))
  Start-Service wuauserv, bits
}

Head 'Step 4: delete Office itself (Word, Excel, PowerPoint, OneNote, Outlook)'
$office = @('C:\Program Files\Microsoft Office','C:\Program Files\Common Files\microsoft shared\OFFICE15','C:\Program Files\Common Files\microsoft shared\Office Setup Controller','C:\ProgramData\Microsoft\Office','C:\MSOCache')
$s = 0; foreach ($d in $office) { $s += SizeOf $d }
$choice = (Setting 'DELETE_OFFICE' 'ask').ToLower()
Say ('  ' + (GB $s) + ' of Office program files. settings.txt says DELETE_OFFICE=' + $choice + '.')
Say '  Windows RT has no uninstall for Office, so this deletes the files directly. Only a full Windows reset'
Say '  brings Office back. Office updates from Windows Update will then fail harmlessly (and are switched off).'
$a = ''
if ($s -lt 1MB) { Say '  Office is not here, nothing to do.' }
elseif ($choice -eq 'yes') { $a = 'office' }
elseif ($choice -eq 'ask' -and -not (AutoYes)) { $a = Read-Host '  Type office to delete it, or press Enter to keep it' }
else { Say '  Keeping Office.' }
if ($a -match 'office') {
  Get-Process WINWORD, EXCEL, POWERPNT, ONENOTE, OUTLOOK, MSOSYNC -ErrorAction SilentlyContinue | Stop-Process -Force
  $b = FreeC
  foreach ($d in $office) { if (Test-Path $d) { Seize $d; Remove-Item $d -Recurse -Force } }
  Remove-Item 'C:\ProgramData\Microsoft\Windows\Start Menu\Programs\Microsoft Office 2013*' -Recurse -Force
  Get-ChildItem 'C:\ProgramData\Microsoft\Windows\Start Menu\Programs' -Recurse -Force -Filter '*.lnk' | Where-Object { $_.Name -match 'Word 2013|Excel 2013|PowerPoint 2013|OneNote 2013|Outlook 2013' } | Remove-Item -Force
  Pol 'HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update' 'IncludeRecommendedUpdates' 0
  Say ('  Freed ' + (GB ((FreeC) - $b)) + '. Anything left was locked; restart and run this again to finish it.')
}

Head 'RESULT'
$end = FreeC
Say ('Free space: ' + (GB $start) + ' before, ' + (GB $end) + ' now. Freed ' + (GB ($end - $start)) + '.')
Write-Host 'Installer cleanup done.' -ForegroundColor Green
