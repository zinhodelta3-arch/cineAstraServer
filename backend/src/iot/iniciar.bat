@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instale o Node.js 22.12 ou superior.
  pause
  exit /b 1
)
if not exist .env copy .env.example .env >nul
if not exist node_modules\mqtt (
  call npm ci --omit=dev
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Abra http://localhost:8787/previa.html quando aparecer a mensagem de inicio.
call npm start
pause
