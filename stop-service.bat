@echo off
REM MyTodo Service Stop Script
echo Stopping MyTodo server...
taskkill /F /IM node.exe /FI "WINDOWTITLE eq MyTodo*" 2>nul
if %errorlevel%==0 (
    echo MyTodo server stopped.
) else (
    echo MyTodo server was not running.
)
