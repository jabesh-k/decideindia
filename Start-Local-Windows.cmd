@echo off
setlocal
cd /d "%~dp0"
node --version >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 24 LTS before running this file.
 pause
 exit /b 1
)
if not exist node_modules\.bin\next.cmd call npm ci --no-audit --no-fund
if errorlevel 1 (
 pause
 exit /b 1
)
echo Open http://localhost:3000 in your browser when Next.js is ready.
call npm run dev -- --hostname 127.0.0.1
pause
