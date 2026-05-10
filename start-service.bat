@echo off
REM MyTodo Service Startup Script
REM This script starts the MyTodo server and keeps it running

cd /d "%~dp0"

REM Check if already running
tasklist /FI "WINDOWTITLE eq MyTodo*" /NH | find "node.exe" >nul
if %errorlevel%==0 (
    echo MyTodo is already running.
    exit /b 0
)

REM Start MyTodo server
echo Starting MyTodo server...
start "MyTodo" /MIN node server\index.js

REM Wait a moment and verify
timeout /t 2 /nobreak >nul
tasklist /FI "WINDOWTITLE eq MyTodo*" /NH | find "node.exe" >nul
if %errorlevel%==0 (
    echo MyTodo server started successfully.
) else (
    echo Failed to start MyTodo server.
)
