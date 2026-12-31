@echo off
title ShopSphere Frontend (React + Vite)
echo ============================================
echo   Starting ShopSphere Frontend on port 5173
echo ============================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js 18+ is not installed or not in PATH.
  pause
  exit /b 1
)

cd /d "%~dp0frontend"
if not exist "node_modules" (
  echo Installing frontend dependencies for the first time...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

call npm run dev
pause
