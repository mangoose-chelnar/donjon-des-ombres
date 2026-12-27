@echo off
rem Lance le jeu : demarre un petit serveur local et ouvre le navigateur.
rem Avec Node si present, sinon avec PowerShell (fourni avec Windows).
where node >nul 2>nul
if %errorlevel%==0 (
  node "%~dp0tools\serveur.mjs"
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\serveur.ps1"
)
