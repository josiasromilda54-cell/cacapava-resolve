@echo off
title Cacapava Resolve - servidor local
cd /d "%~dp0"
echo.
echo  ==========================================
echo   CACAPAVA RESOLVE - iniciando servidor...
echo  ==========================================
echo.
echo  Abra no navegador: http://localhost:5173
echo  Para encerrar, feche esta janela.
echo.
start "" "http://localhost:5173"
python -m http.server 5173
if errorlevel 1 (
  echo.
  echo  Python nao encontrado. Tentando com "py"...
  start "" "http://localhost:5173"
  py -m http.server 5173
)
pause
