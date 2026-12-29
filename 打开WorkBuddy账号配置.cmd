@echo off
setlocal
set "NODE=C:\Users\Administrator\.workbuddy\binaries\node\versions\22.23.4-6\node.exe"
if not exist "%NODE%" (
  echo Node 22 not found: %NODE%
  pause
  exit /b 1
)
set "PORT=8786"
start "WorkBuddy Account Config" /min "%NODE%" "%~dp0wb-accounts\server.mjs"
timeout /t 2 /nobreak >nul
if not defined WB_NO_BROWSER start "" "http://127.0.0.1:8786/"
endlocal
