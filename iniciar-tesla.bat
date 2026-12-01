@echo off
chcp 65001 >nul
cd /d "%~dp0"
title TESLA (desenvolvimento)
where node >nul 2>nul || (echo Instale o Node.js LTS em https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install
start "" http://localhost:3000
call npm run dev
pause
