@echo off
setlocal
cd /d "%~dp0" || exit /b 1
docker compose -f compose.yaml down
if errorlevel 1 (
 pause
 exit /b 1
)
echo Arret termine. Vos donnees de test restent dans Docker.
timeout /t 3 /nobreak >nul
