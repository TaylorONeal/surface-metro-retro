# Where did the space go? Read-only: deletes nothing, changes nothing. Writes a report to the stick's reports folder.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }
$size = SizeC; $free = FreeC; $used = $size - $free

Head 'DRIVE C:'
Say ('Size ' + (GB $size) + '   Used ' + (GB $used) + '   Free ' + (GB $free))

Head 'PARTITIONS ON THE INTERNAL DRIVE (recovery partition shows here)'
Get-WmiObject Win32_DiskPartition | Sort-Object Index | ForEach-Object { Say ('  #' + $_.Index + '  ' + (GB $_.Size) + '  ' + $_.Type + '  ' + $_.Name) }
Get-WmiObject Win32_Volume | ForEach-Object { Say ('  Volume ' + $_.DriveLetter + ' "' + $_.Label + '"  ' + (GB $_.Capacity) + ' total, ' + (GB $_.FreeSpace) + ' free') }

Head 'BIG FILES AT THE TOP OF C: (pagefile, swapfile, hiberfil)'
Get-ChildItem C:\ -Force -File | Sort-Object Length -Descending | ForEach-Object { Say ('  ' + (MB $_.Length) + '  ' + $_.Name) }

Head 'FOLDERS AT THE TOP OF C:'
Get-ChildItem C:\ -Force -Directory | ForEach-Object { Say ('  ' + $_.Name + '   (' + $_.LastWriteTime.ToString('yyyy-MM-dd') + ')') }
$junk = RootJunk
if ($junk) { Say '  ^ These random-hex folders are leftovers from update installers:'; foreach ($j in $junk) { Say ('    ' + (GB (SizeOf $j.FullName)) + '  C:\' + $j.Name); Get-ChildItem -LiteralPath $j.FullName -Force | Select-Object -First 12 | ForEach-Object { Say ('        ' + (MB $_.Length) + '  ' + $_.Name) } } }
if (Test-Path C:\sources) { Say ('  C:\sources is ' + (GB (SizeOf 'C:\sources')) + '. What is in it:'); Get-ChildItem C:\sources -Force | Sort-Object Length -Descending | Select-Object -First 15 | ForEach-Object { Say ('    ' + (MB $_.Length) + '  ' + $_.Name) } }

Head 'KNOWN HIDING SPOTS'
foreach ($h in $Hogs) { $s = 0; foreach ($p in $h.p) { $s += SizeOf $p }; Say ('  ' + (GB $s) + '  ' + $h.n) }

Head 'RESTORE POINTS AND SHADOW COPIES (System Volume Information)'
vssadmin list shadowstorage 2>&1 | ForEach-Object { Say ('  ' + $_) }
$shadows = (vssadmin list shadows 2>&1 | Select-String 'Shadow Copy ID').Count
Say ('  Shadow copies present: ' + $shadows)

Head 'NTFS HIDDEN METADATA ($MFT, change journal)'
fsutil fsinfo ntfsinfo C: 2>&1 | Select-String 'Mft Valid Data Length|Bytes Per Cluster' | ForEach-Object { Say ('  ' + $_.Line.Trim()) }
fsutil usn queryjournal C: 2>&1 | Select-String 'Maximum Size|Allocation Delta' | ForEach-Object { Say ('  ' + $_.Line.Trim()) }

Head 'WINDOWS VERSION'
(Get-WmiObject Win32_OperatingSystem) | ForEach-Object { Say ('  ' + $_.Caption + '  build ' + $_.BuildNumber + '  ' + $_.OSArchitecture) }

Head 'SAVED WI-FI NETWORKS (each one is a place this tablet remembers)'
netsh wlan show profiles | Select-String 'Profile' | ForEach-Object { Say ('  ' + $_.Line.Trim()) }

Head 'VPN AND DIAL-UP ENTRIES'
foreach ($pbk in @(Get-ChildItem 'C:\ProgramData\Microsoft\Network\Connections\Pbk\*.pbk','C:\Users\*\AppData\Roaming\Microsoft\Network\Connections\Pbk\*.pbk' -Force)) { Get-Content $pbk.FullName | Where-Object { $_ -match '^\[.+\]$' } | ForEach-Object { Say ('  ' + $_) } }

Head 'INSTALLED APPS (Store apps for this account)'
Get-AppxPackage | Sort-Object Name | ForEach-Object { Say ('  ' + $_.Name) }
Head 'APP COPIES WINDOWS KEEPS FOR NEW ACCOUNTS (provisioned)'
Get-AppxProvisionedPackage -Online | ForEach-Object { Say ('  ' + $_.DisplayName) }

Head 'FULL WALK OF C: (slow on this tablet: 10 to 30 minutes)'
Write-Host 'Walking every file on C:. Leave it plugged in...' -ForegroundColor Yellow
$folders = @{}; $big = @(); $counted = 0; $files = 0; $denied = @()
Get-ChildItem C:\ -Recurse -Force -File -ErrorVariable +walkErr | ForEach-Object {
  $len = $_.Length; $counted += $len; $files++
  if ($len -ge 50MB) { $big += $_ }
  $parts = $_.DirectoryName.Split('\')
  $key = $parts[0]
  for ($i = 1; $i -lt $parts.Count -and $i -le 4; $i++) { $key = $key + '\' + $parts[$i]; $folders[$key] = $folders[$key] + $len }
  if ($files % 20000 -eq 0) { Write-Host ('  ' + $files + ' files so far...') }
}
foreach ($e in $walkErr) { if ($e.TargetObject) { $denied += [string]$e.TargetObject } }
Say ('Files counted: ' + $files + '   Bytes counted: ' + (GB $counted))
Say ('NOT ACCOUNTED FOR (used minus counted): ' + (GB ($used - $counted)))
Say '  That gap is files Windows will not let even an admin list: System Volume Information (restore points),'
Say '  NTFS metadata, the Store app folder, and anything in the locked folders below.'

Head 'BIGGEST FOLDERS (up to 4 levels deep)'
$folders.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 60 | ForEach-Object { Say ('  ' + (GB $_.Value) + '  ' + $_.Key) }

Head 'BIGGEST FILES (50 MB and up)'
$big | Sort-Object Length -Descending | Select-Object -First 50 | ForEach-Object { Say ('  ' + (MB $_.Length) + '  ' + $_.FullName) }

Head 'FOLDERS WINDOWS REFUSED TO OPEN'
$denied | Sort-Object -Unique | Select-Object -First 60 | ForEach-Object { Say ('  ' + $_) }

Head 'COMPONENT STORE (WinSxS) - takes a few minutes'
Dism /Online /Cleanup-Image /AnalyzeComponentStore 2>&1 | Select-String 'Size|Reclaimable|Recommended|Date' | ForEach-Object { Say ('  ' + $_.Line.Trim()) }

Say ''
Say ('Report saved: ' + $global:RetroLog)
Write-Host ''
Write-Host 'Done. The report is on the stick. Hand it to your agent if you want a second opinion on what to delete.' -ForegroundColor Green
