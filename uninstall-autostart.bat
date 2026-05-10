@echo off
REM Uninstall MyTodo Auto-Start Service
echo Uninstalling MyTodo auto-start service...
echo.

schtasks /Delete /TN "MyTodo-StartService" /F

if %errorlevel%==0 (
    echo.
    echo MyTodo auto-start service removed.
) else (
    echo.
    echo Failed to remove auto-start service.
    echo Please run this script as Administrator.
)

pause
