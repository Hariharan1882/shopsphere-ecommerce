@echo off
title ShopSphere Backend (Spring Boot + NeonDB)
echo ============================================
echo   Starting ShopSphere Backend on port 8080
echo ============================================

where java >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Java 21 is not installed or not in PATH.
  pause
  exit /b 1
)

where mvn >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Apache Maven is not installed or not in PATH.
  pause
  exit /b 1
)

if not exist "%~dp0.env" (
  echo [WARN] .env file not found. Copy .env.example to .env and fill in DB credentials.
  pause
  exit /b 1
)

cd /d "%~dp0backend"
mvn spring-boot:run
pause
