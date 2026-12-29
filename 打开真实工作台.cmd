@echo off
setlocal
set "YE17_DIR="
for /d %%D in ("%~dp0*") do if exist "%%~fD\src\core.ts" if exist "%%~fD\node_modules\node-win-x64\bin\node.exe" set "YE17_DIR=%%~fD"
if not defined YE17_DIR (
  echo Could not find workbench dependencies.
  pause
  exit /b 1
)
cd /d "%YE17_DIR%"
call npm.cmd run build
if errorlevel 1 (
  echo Build failed.
  pause
  exit /b 1
)
if defined YE17_LAUNCH_CHECK exit /b 0
start "Ye17 Workbench" /min "node_modules\node-win-x64\bin\node.exe" "dist\src\server.js"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8790/"
endlocal