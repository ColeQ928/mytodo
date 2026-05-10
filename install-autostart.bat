@echo off
REM Install MyTodo Auto-Start Service
echo Installing MyTodo auto-start service...
echo.

REM Import the scheduled task
schtasks /Create /TN "MyTodo-StartService" /XML "%~dp0install-autostart.xml" /F

if %errorlevel%==0 (
    echo.
    echo =============================================
    echo MyTodo auto-start service installed successfully!
    echo The service will start automatically when you log in.
    echo.
    echo To start now, run: start-service.bat
    echo To uninstall, run:   uninstall-autostart.bat
    echo =============================================
) else (
    echo.
    echo Failed to install auto-start service.
    echo Please run this script as Administrator.
)

pause
