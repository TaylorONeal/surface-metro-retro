# Windows Update helper. Do this BEFORE cleaning, and repeat it until Windows says there's nothing left.
# Why: an old tablet that has been in a drawer is often dozens of updates behind, and they arrive in rounds
# (each round unlocks the next). Updating leaves gigabytes of downloads and logs behind, which the cleanup then
# removes. Clean first and update after, and you'd be cleaning twice.
if (-not $Settings) { . "$PSScriptRoot\common.ps1" }

Head 'Windows Update'
$os = Get-WmiObject Win32_OperatingSystem
Say ('  ' + $os.Caption + ', build ' + $os.BuildNumber)
if ($os.BuildNumber -eq '9200') {
  Say '  This is Windows RT 8.0. Get Windows 8.1 first: install every update below, then look for the free'
  Say '  "Windows 8.1" update in the Store. If the Store no longer offers it, see docs/CLEANUP.md.'
}
Say ''
Say '  The loop (budget an evening; it is slow on a 2012 tablet):'
Say '    1. Check for updates, install everything offered (including optional ones you want).'
Say '    2. Restart, even if it does not ask.'
Say '    3. Check again. Repeat until "No updates are available" twice in a row.'
Say '  Some updates only appear after the previous round is installed and the tablet has restarted.'
Say '  A Surface RT is fully current when it is on Windows RT 8.1 Update 3 (build 9600) and nothing is offered.'
Say ''
Say '  Opening Windows Update now and asking it to check...'
Start-Service wuauserv
wuauclt /detectnow
Start-Process control.exe -ArgumentList '/name Microsoft.WindowsUpdate'
Say ''
Say '  Stuck at 0% or failing with an error code? Run option 4 (clean, one step at a time): its "Windows Update download cache"'
Say '  and "Windows Update database" steps reset Windows Update. Restart, then try again.'
Write-Host ''
Write-Host 'When Windows Update has nothing left, come back to START.cmd and pick 1.' -ForegroundColor Green
