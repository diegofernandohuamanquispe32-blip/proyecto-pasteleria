@echo off
title Dulce Selva (no cerrar)
cd /d "%~dp0frontend"
start "" http://localhost:5173
npm run dev
pause
