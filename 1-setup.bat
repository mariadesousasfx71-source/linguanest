@echo off
title LinguaNest setup
cd /d "%~dp0"
echo ============================================
echo  LinguaNest: installing packages (2-5 min)
echo ============================================
where node >nul 2>nul || (echo Node.js is not installed. Install it from nodejs.org, then run this again. & pause & exit /b 1)
cd server
echo.
echo [1/2] Installing server packages...
call npm install || goto :fail
if not exist .env copy .env.example .env >nul
cd ..\client
echo.
echo [2/2] Installing website packages...
call npm install || goto :fail
if not exist .env copy .env.example .env >nul
cd ..
echo.
echo ============================================
echo  DONE. Notepad will now open server\.env
echo  Paste your 4 keys, then Save and close it.
echo ============================================
start "" notepad "%~dp0server\.env"
pause
exit /b 0
:fail
echo.
echo SOMETHING FAILED ABOVE. Take a screenshot of this window for Claude.
pause
exit /b 1
