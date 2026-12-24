@echo off
cd /d "%~dp0"
title Dinesh portfolio
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org then open this file again.
) else (
  node scripts\local.mjs
)
echo.
pause
