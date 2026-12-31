@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "application.tar.gz" goto extraire
if not exist "compose.yaml" goto extraire
docker info >nul 2>&1 || goto indisponible
docker compose version >nul 2>&1 || goto indisponible
echo Demarrage du SMSI de demonstration. Le premier lancement prend quelques minutes.
docker compose -f compose.yaml up -d
if errorlevel 1 goto erreur
echo Preparation de la base et de l'interface...
for /L %%i in (1,1,180) do (
 docker compose -f compose.yaml ps -q --status exited | findstr . >nul && goto erreur
 curl.exe --noproxy localhost -sf --max-time 4 http://localhost:5173/api/auth/me -o NUL && curl.exe --noproxy localhost -sf --max-time 6 http://localhost:5173/pilotage/etudes -o NUL && goto ouvrir
 timeout /t 4 /nobreak >nul
)
:erreur
echo Echec ou demarrage encore en cours. Verifiez la connexion et le port 5173.
docker compose -f compose.yaml ps -a
echo Lancez Diagnostic.cmd et consultez LISEZ-MOI.txt.
pause
exit /b 1
:extraire
echo Extraire tout le ZIP dans un dossier local avant le lancement.
pause
exit /b 1
:indisponible
echo Installez ou demarrez Docker Desktop en mode conteneurs Linux.
pause
exit /b 1
:ouvrir
start "" "http://localhost:5173/pilotage/etudes"
exit /b 0
