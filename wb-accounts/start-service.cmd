@echo off
setlocal
set "NODE=C:\Users\Administrator\.workbuddy\binaries\node\versions\22.23.4-6\node.exe"
if not exist "%NODE%" exit /b 1
start "WorkBuddy Account Config" /min "%NODE%" "%~dp0server.mjs"
endlocal
