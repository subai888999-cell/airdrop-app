@echo off
chcp 936 >nul
title 超级签 · 生成安装页

if "%~1"=="" goto usage

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0mkota.ps1" %*
echo.
pause
exit /b 0

:usage
echo.
echo 用法：
echo   mkota.bat -Ipa 已签名.ipa -BaseUrl https://你的域名
echo.
echo 可选：-Title 空投  -BundleId com.yg.airdrop  -Version 1.0.0
echo.
pause
exit /b 0
