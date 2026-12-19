@echo off
rem Surface Metro Retro. Double-tap this file on the device. Everything else on the stick is used from here.
title Surface Metro Retro
cd /d "%~dp0"
:menu
cls
echo.
echo   S U R F A C E   M E T R O   R E T R O
echo.
echo   Order: 5 first (Windows Update, until nothing is left), then 1, then 2.
echo   Keep the tablet on the charger. Tap Yes when Windows asks for permission.
echo.
echo   1  Clean everything: junk, hidden Office patches, privacy. Yes to all, then restart.
echo      (Cleans only. Does NOT set up the board.)
echo   2  Set up the wall board: full-screen board at sign-in, lockdown, night dimming
echo   3  Clean, one step at a time (shows each step's size and asks first)
echo   4  Report: where did my space go? (changes nothing)
echo   5  Windows Update helper
echo   6  Copy my new feed from this stick to the board
echo   7  Undo the board (back to a normal tablet)
echo   Q  Quit
echo.
choice /c 1234567Q /n /m "  Pick one: "
set PICK=%errorlevel%
if %PICK%==8 goto :eof
if %PICK%==1 set MODE=cleanall
if %PICK%==2 set MODE=board
if %PICK%==3 set MODE=clean
if %PICK%==4 set MODE=report
if %PICK%==5 set MODE=update
if %PICK%==6 set MODE=feed
if %PICK%==7 set MODE=undo
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -ExecutionPolicy Bypass -NoExit -File %~dp0tools\run.ps1 -Mode %MODE%'"
echo.
echo   Started in a new window. You can close this one, or pick again.
timeout /t 4 >nul
goto menu
