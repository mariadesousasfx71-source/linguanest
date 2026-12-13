@echo off
title LinguaNest start
cd /d "%~dp0"
if not exist server\node_modules (echo Run 1-setup.bat first. & pause & exit /b 1)
start "LinguaNest API (keep open)" cmd /k "cd /d %~dp0server && npm run dev"
start "LinguaNest website (keep open)" cmd /k "cd /d %~dp0client && npm run dev"
echo Starting... the website opens in 10 seconds.
timeout /t 10 >nul
start "" http://localhost:5173
