@echo off
chcp 65001 >nul
title AulaQuiz
echo.
echo  ==========================================
echo    AulaQuiz - inicio local
echo  ==========================================
echo.

where java >nul 2>nul
if errorlevel 1 (
  echo  [X] No se encontro Java. Instala Java 21: https://adoptium.net
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo  [X] No se encontro Node.js. Instala Node 20 o superior: https://nodejs.org
  pause
  exit /b 1
)

if not exist "%~dp0frontend\node_modules" (
  echo  Instalando dependencias del frontend ^(solo la primera vez^)...
  pushd "%~dp0frontend"
  call npm install
  popd
)

echo  Iniciando backend ^(Spring Boot + PostgreSQL embebido^). La primera vez descarga dependencias y puede tardar unos minutos...
start "AulaQuiz Backend" cmd /k "cd /d "%~dp0backend" && .\mvnw.cmd spring-boot:run"

echo  Iniciando frontend ^(Vite^)...
start "AulaQuiz Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo  Esperando a que el backend responda en http://localhost:8080 ...
:wait
timeout /t 3 /nobreak >nul
powershell -NoProfile -Command "try { (Invoke-WebRequest -UseBasicParsing http://localhost:8080/api/health -TimeoutSec 2) | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 goto wait

echo  Listo. Abriendo http://localhost:5173
start "" http://localhost:5173
echo.
echo  Para detener AulaQuiz cierra las ventanas "AulaQuiz Backend" y "AulaQuiz Frontend".
pause
