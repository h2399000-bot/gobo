@echo off
cd /d "%~dp0"
start "" "http://127.0.0.1:4177/"
"runtime\node.exe" --no-warnings server.mjs
echo.
echo The app stopped. Close this window.
pause
