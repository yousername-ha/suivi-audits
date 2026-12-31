@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo EBIOS RM - Diagnostic local @@VERSION@@
if not exist compose.yaml goto incomplet
if not exist application.tar.gz goto incomplet
docker info >nul 2>&1 || goto docker
docker compose version || goto docker
docker compose -f compose.yaml config -q || goto incomplet
docker compose -f compose.yaml ps -a
docker compose -f compose.yaml ps -q --status running porte | findstr . >nul || goto arret
curl.exe --noproxy localhost -fs --max-time 6 http://localhost:5173/api/auth/me -o NUL || goto attente
curl.exe --noproxy localhost -fs --max-time 6 http://localhost:5173/pilotage/etudes -o NUL || goto attente
echo API et page EBIOS accessibles sur http://localhost:5173/pilotage/etudes
pause
exit /b 0
:incomplet
echo Archive incomplete ou configuration invalide. Extraire tout le ZIP.
goto fin
:docker
echo Verifier Docker Desktop, les conteneurs Linux et Docker Compose v2.
goto fin
:arret
echo La pile de cette version est arretee ou en cours de lancement.
echo Si le port 5173 est occupe, arreter la version precedente avant de lancer Demarrer.cmd.
goto fin
:attente
echo Application indisponible. Le premier lancement peut prendre plusieurs minutes.
echo Si un service a quitte, verifier Internet puis lancer Arreter.cmd et Demarrer.cmd.
:fin
pause
exit /b 1
