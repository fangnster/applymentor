#!/bin/sh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v python3 >/dev/null; then
    echo 'Install Python 3.11+ first / 请先安装 Python 3.11+ (python.org)'
elif python3 scripts/launch.py; then
    exit 0
fi
echo 'Press Return to close / 按回车关闭'
read -r answer
