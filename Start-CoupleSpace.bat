@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 24 with npm first. Then open this file again.
 pause
 exit /b 1
)
if not exist "node_modules\jose\package.json" (
 call npm.cmd ci --include=dev --include=optional
 if errorlevel 1 goto failed
)
node scripts\prepare-local.mjs
if errorlevel 1 goto failed
echo.
echo When the server is ready, open this address in your browser
echo http://localhost:5173/
echo Leave this window open while using CoupleSpace.
call npm.cmd run dev -- --hostname localhost
if errorlevel 1 goto failed
exit /b 0
:failed
echo Setup stopped. Check the error above and README.md.
pause
exit /b 1
