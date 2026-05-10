' MyTodo Auto-Start VBScript
' This script starts MyTodo server silently (no window)

Dim shell
Set shell = CreateObject("WScript.Shell")

' Get the directory where this script is located
Dim scriptPath
scriptPath = shell.CurrentDirectory

' Start MyTodo server
shell.Run "cmd /c cd /d ""D:\Mytodo"" && node server\index.js", 0, False

Set shell = Nothing
