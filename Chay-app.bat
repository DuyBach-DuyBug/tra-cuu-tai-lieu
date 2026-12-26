@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Tai lieu noi bo
where node >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Hay cai ban LTS tai https://nodejs.org roi mo lai file nay.
  pause
  exit /b 1
)
if not exist .env.local (
  echo Thieu file .env.local. Hay tao file nay, ghi mot dong: MAT_KHAU_MAU=mat-khau-ban-tu-dat
  pause
  exit /b 1
)
if not exist node_modules\next (
  echo Lan dau chay: dang tai thu vien, can co mang...
  call npm ci
  if errorlevel 1 goto loi
)
if not exist .next\BUILD_ID (
  echo Dang chuan bi app...
  call npm run build
  if errorlevel 1 goto loi
)
echo.
echo App se mo tai http://localhost:3000
echo Giu cua so nay mo trong khi dung. Muon tat app thi dong cua so nay.
echo.
start "" /min cmd /c "timeout /t 4 >nul & start http://localhost:3000"
call npm start
pause
exit /b 0
:loi
echo.
echo Chua chay duoc. Hay chup lai cua so nay va gui cho Claude.
pause
exit /b 1
