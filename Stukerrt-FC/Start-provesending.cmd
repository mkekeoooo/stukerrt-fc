@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Provesendingen krever Node.js 22 eller nyere.
  pause
  exit /b 1
)
node host.cjs --open
if errorlevel 1 pause
