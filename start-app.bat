@echo off
title Plant Pal AI - Launcher
cd /d "%~dp0"
echo.
echo  Plant Pal AI - One-click startup
echo  ================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-app.ps1"
if errorlevel 1 (
    echo.
    echo  Launcher exited with errors.
    pause
)
