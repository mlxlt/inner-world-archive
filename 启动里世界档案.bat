@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "NODE=node"
where node >nul 2>nul
if errorlevel 1 set "NODE=C:\Users\21729\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
start "里世界档案服务器" "%NODE%" server.mjs
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4173"
