@echo off
setlocal
cd /d "%~dp0"
python -I -B serve.py
if errorlevel 1 pause
