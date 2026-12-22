@echo off
setlocal
cd /d "%~dp0"
if not defined LIFEBRANCH_KIT_ROOT for %%I in ("%~dp0..\..") do set "LIFEBRANCH_KIT_ROOT=%%~fI"
if not exist "%LIFEBRANCH_KIT_ROOT%\work\os-state\gateway.toml" (
  echo No prepared Windows AI kit found. See PERSONAL.md for setup. Local planning remains available.
)
if exist "%~dp0LifeBranch-Personal.exe" (
  "%~dp0LifeBranch-Personal.exe" %*
) else (
  python -I -B personal.py %*
)
if errorlevel 1 pause
