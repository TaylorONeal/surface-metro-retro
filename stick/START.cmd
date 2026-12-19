@echo off
rem Surface Metro Retro. Double-tap this file on the device. Everything else on the stick is used from here.
title Surface Metro Retro
cd /d "%~dp0"
:menu
cls
echo.
echo   S U R F A C E   M E T R O   R E T R O
echo.
echo   New tablet? Run Windows Update until nothing is left (option 6), then pick 1. That's it.
echo   Keep the tablet on the charger. Tap Yes when Windows asks for permission.
echo.
echo   1  Set up everything: the wall board, lockdown, then the full cleanup and one restart.
echo      The board opens by itself after that. Pick this one.
echo   2  Set up the wall board only (a few minutes, no cleanup). Also fixes a board that stopped opening.
echo   3  Clean everything only (leaves the board alone)
echo   4  Clean, one step at a time (shows each step's size and asks first)
echo   5  Report: where did my space go? (changes nothing)
echo   6  Windows Update helper
echo   7  Copy my new feed from this stick to the board
echo   8  Undo the board (back to a normal tablet)
echo   Q  Quit
echo.
choice /c 12345678Q /n /m "  Pick one: "
set PICK=%errorlevel%
if %PICK%==9 goto :eof
if %PICK%==1 set MODE=all
if %PICK%==2 set MODE=board
if %PICK%==3 set MODE=cleanall
if %PICK%==4 set MODE=clean
if %PICK%==5 set MODE=report
if %PICK%==6 set MODE=update
if %PICK%==7 set MODE=feed
if %PICK%==8 set MODE=undo
cls
echo.
echo   Starting. On this tablet Windows takes 20 to 40 seconds to ask for permission.
echo   Tap Yes when it does. The work then runs in a new blue window that counts down
echo   10 seconds (close it to cancel) and numbers every step: STEP 1 OF 6 and so on.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -ExecutionPolicy Bypass -NoExit -File %~dp0tools\run.ps1 -Mode %MODE%'"
echo.
echo   If no permission box showed up, pick again. Otherwise follow the blue window.
echo   You can close this one.
timeout /t 8 >nul
goto menu
