# Shared helpers for every stick script.
# Windows RT runs PowerShell in Constrained Language mode: no Add-Type, no arbitrary .NET. So this sticks to
# cmdlets, operators, and methods on plain strings and numbers. It also runs fine on regular Windows 8.1/10.
$ErrorActionPreference = 'SilentlyContinue'
$Stick = Split-Path -Parent $PSScriptRoot
$Reports = Join-Path $Stick 'reports'
if (-not (Test-Path $Reports)) { New-Item -ItemType Directory -Path $Reports | Out-Null }
# One log per run, shared by every step. A step run through run.ps1 has its own script scope, so the log path
# lives in a global: before this, the steps' lines reached the screen but never the report.
if ($script:Log) { $global:RetroLog = $script:Log }
elseif (-not $global:RetroLog) { $global:RetroLog = Join-Path $Reports ('log-' + (Get-Date -Format 'yyyy-MM-dd_HHmm') + '.txt') }

# "Clean everything" sets this so yes/no questions take their suggested answer without waiting.
function AutoYes { $env:RETRO_ALL -eq '1' }

function GB($bytes) { if (-not $bytes) { $bytes = 0 }; '{0,7:N2} GB' -f ($bytes / 1GB) }
function MB($bytes) { if (-not $bytes) { $bytes = 0 }; '{0,8:N0} MB' -f ($bytes / 1MB) }
function Say($text) { Write-Host $text; Add-Content -Path $global:RetroLog -Value $text }
function Head($text) { Say ''; Say ('==== ' + $text + ' ===='); Write-Host '' }
function FreeC { (Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'").FreeSpace }
function SizeC { (Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'").Size }
# A visible countdown on one line, so a pause never looks like a hang.
function Countdown($secs, $what) {
  for ($i = $secs; $i -gt 0; $i--) { Write-Host -NoNewline ("`r  " + $what + ' in ' + $i + ' s.   ') -ForegroundColor Yellow; Start-Sleep -Seconds 1 }
  Write-Host ''
}
# The window's title bar, so progress shows even when the text has scrolled away.
function Title($text) { cmd /c ('title ' + $text.Replace('&', 'and')) }
function IsAdmin { [bool](whoami /groups | Select-String 'S-1-16-12288') }

# settings.txt next to START.cmd: NAME=value lines, # for notes.
function ReadSettings {
  $s = @{}
  $f = Join-Path $Stick 'settings.txt'
  if (Test-Path $f) {
    foreach ($line in (Get-Content $f)) {
      $t = $line.Trim()
      if ($t -and -not $t.StartsWith('#') -and $t.Contains('=')) {
        $i = $t.IndexOf('=')
        $s[$t.Substring(0, $i).Trim().ToUpper()] = $t.Substring($i + 1).Trim()
      }
    }
  }
  $s
}
$Settings = ReadSettings
function Setting($name, $default) { $v = $Settings[$name]; if ($v) { $v } else { $default } }
function SettingYes($name, $default) { (Setting $name $default) -match '^(y|yes|true|1)$' }

# Yes/no question. Enter takes the suggested answer; "Clean everything" answers it automatically.
function Ask($question, $defaultYes) {
  if (AutoYes) { $word = 'no'; if ($defaultYes) { $word = 'yes' }; Say ($question + ' -> ' + $word + ' (clean everything)'); return $defaultYes }
  $hint = '[Y/n]'; if (-not $defaultYes) { $hint = '[y/N]' }
  $a = Read-Host ($question + ' ' + $hint)
  if ($a -eq '') { return $defaultYes }
  return ($a -match '^[yY]')
}

# Total size of everything a path (wildcards allowed) points at, hidden and system files included.
function SizeOf($path) {
  $sum = 0
  foreach ($item in (Get-Item -Path $path -Force)) {
    if ($item.PSIsContainer) { $m = Get-ChildItem -LiteralPath $item.FullName -Recurse -Force -File | Measure-Object Length -Sum; $sum += $m.Sum }
    else { $sum += $item.Length }
  }
  $sum
}

# Folders Windows locks even from admins: take ownership first.
function Seize($dir) { if (Test-Path $dir) { takeown /f $dir /r /d y | Out-Null; icacls $dir /grant 'Administrators:F' /t /c /q | Out-Null } }
function Svc($name) { sc.exe stop $name | Out-Null; sc.exe config $name start= disabled | Out-Null }
function Pol($key, $name, $val) { reg.exe add $key /v $name /t REG_DWORD /d $val /f | Out-Null }

# Leftover update-unpack folders at the top of C: (random hex names). Not malware.
function RootJunk { Get-ChildItem C:\ -Directory -Force | Where-Object { $_.Name -match '^[0-9a-f]{16,}$' } }

# The places Windows RT 8.1 quietly fills up, for the report.
$Hogs = @(
  @{ n='Windows temp';                 p=@('C:\Windows\Temp\*') },
  @{ n='User temp (all accounts)';     p=@('C:\Users\*\AppData\Local\Temp\*') },
  @{ n='Installer cache (Office/Windows patches)'; p=@('C:\Windows\Installer\*.msp','C:\Windows\Installer\*.msi') },
  @{ n='Installer patch baselines';    p=@('C:\Windows\Installer\$PatchCache$\*') },
  @{ n='Crash dumps';                  p=@('C:\Windows\MEMORY.DMP','C:\Windows\Minidump\*','C:\Windows\LiveKernelReports\*','C:\Users\*\AppData\Local\CrashDumps\*') },
  @{ n='Error report queues (WER)';    p=@('C:\ProgramData\Microsoft\Windows\WER\*','C:\Users\*\AppData\Local\Microsoft\Windows\WER\*') },
  @{ n='Windows setup/servicing logs'; p=@('C:\Windows\Logs\*','C:\Windows\Panther\*','C:\Windows\inf\setupapi*.log','C:\Windows\SoftwareDistribution\DataStore\Logs\*') },
  @{ n='Windows Update downloads';     p=@('C:\Windows\SoftwareDistribution\Download\*') },
  @{ n='Windows Update database';      p=@('C:\Windows\SoftwareDistribution\DataStore\DataStore.edb') },
  @{ n='Event logs';                   p=@('C:\Windows\System32\winevt\Logs\*') },
  @{ n='Trace logs (ETL/WDI)';         p=@('C:\Windows\System32\LogFiles\*','C:\Windows\System32\WDI\LogFiles\*') },
  @{ n='Search index';                 p=@('C:\ProgramData\Microsoft\Search\Data\*') },
  @{ n='IE and app web caches';        p=@('C:\Users\*\AppData\Local\Microsoft\Windows\INetCache\*','C:\Users\*\AppData\Local\Microsoft\Windows\Temporary Internet Files\*','C:\Users\*\AppData\Local\Packages\*\AC\INetCache\*','C:\Users\*\AppData\Local\Packages\*\TempState\*') },
  @{ n='Mail app store';               p=@('C:\Users\*\AppData\Local\Packages\microsoft.windowscommunicationsapps_*') },
  @{ n='Office program files';         p=@('C:\Program Files\Microsoft Office','C:\Program Files\Common Files\microsoft shared\OFFICE15') },
  @{ n='SkyDrive/OneDrive local copy'; p=@('C:\Users\*\SkyDrive\*','C:\Users\*\OneDrive\*') },
  @{ n='Recycle Bin';                  p=@('C:\$Recycle.Bin\*') },
  @{ n='Old Windows copies';           p=@('C:\Windows.old','C:\$Windows.~BT','C:\$Windows.~WS','C:\$SysReset') },
  @{ n='Downloads folders';            p=@('C:\Users\*\Downloads\*') }
)
