@echo off
chcp 936 >nul
title 超级签 · 重签名

if "%~1"=="" goto usage

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0resign.ps1" %*
echo.
pause
exit /b 0

:usage
echo.
echo 用法：
echo   resign.bat -Ipa 未签名.ipa -P12 dev.p12 -Provision adhoc.mobileprovision -Password 密码
echo.
echo 先把三样东西放好：
echo   sign\certs\dev.p12
echo   sign\certs\adhoc.mobileprovision
echo   sign\bin\zsign.exe    下载 https://github.com/zhlynn/zsign/releases
echo.
pause
exit /b 0
