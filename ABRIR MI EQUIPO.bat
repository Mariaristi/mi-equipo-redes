@echo off
chcp 65001 >nul
title Mi equipo de redes
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto falta
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 goto falta
node server\index.mjs --abrir
if errorlevel 1 pause
exit /b
:falta
echo.
echo   Para abrir el panel hace falta Node.js 24 o más nuevo. Es gratis.
echo   Descárgalo en https://nodejs.org, instálalo y vuelve a abrir este archivo.
echo.
pause
