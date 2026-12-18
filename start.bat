@echo off
setlocal

set "ROOT_DIR=%~dp0"

echo Lancement du Back-end...
cd /d "%ROOT_DIR%back-end"
start "Blog3 - Back-end" cmd /k "npm run dev"

echo Lancement du Front-end...
cd /d "%ROOT_DIR%frontend"
start "Blog3 - Front-end" cmd /k "npm run dev"

echo Les deux serveurs ont ete lances dans des fenetres separees.
endlocal
