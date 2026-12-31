@echo off
title ShopSphere Full-Stack Launcher
echo ================================================
echo   Launching ShopSphere (Backend + Frontend)
echo ================================================
echo.
start "ShopSphere Backend" cmd /k "%~dp0start-backend.bat"
timeout /t 8 /nobreak >nul
start "ShopSphere Frontend" cmd /k "%~dp0start-frontend.bat"
echo.
echo Both servers are launching in separate terminal windows:
echo   Backend API : http://localhost:8080
echo   Swagger Docs: http://localhost:8080/swagger-ui.html
echo   Storefront  : http://localhost:5173
echo.
pause
