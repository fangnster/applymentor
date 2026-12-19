@echo off
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
where py >nul 2>&1
if errorlevel 1 (
    python scripts\launch.py
) else (
    py -3 scripts\launch.py
)
if errorlevel 1 (
    echo Check Python 3.11+ and Node.js 22.13+ are installed. / 请检查 Python 和 Node.js 版本
    pause
)
