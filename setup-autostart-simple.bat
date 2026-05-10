@echo off
REM Setup MyTodo Auto-Start on Login
echo Setting up MyTodo to start automatically when you log in...
echo.

REM Get the startup folder path
set STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup

REM Copy the VBScript to startup folder
copy /Y "%~dp0start-mytodo.vbs" "%STARTUP%\MyTodo.vbs"

if %errorlevel%==0 (
    echo.
    echo =============================================
    echo Success! MyTodo will start automatically when you log in.
    echo.
    echo To remove auto-start, delete this file:
    echo   %STARTUP%\MyTodo.vbs
    echo =============================================
) else (
    echo.
    echo Setup failed.
)

pause
