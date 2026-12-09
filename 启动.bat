@echo off
chcp 936 >nul
title 空投 APP
cd /d "%~dp0"

echo ================================================
echo   空投 APP 正在启动...
echo ================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 没找到 node，请先安装 Node.js https://nodejs.org
  pause
  exit /b 1
)

start "" http://127.0.0.1:5178/
node server.js
pause
