"""Start a loopback-only workspace from a trusted, unpacked source tree."""
import hashlib
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import time
import urllib.request
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
PORT = 8765
URL = f"http://127.0.0.1:{PORT}/"
WIN = os.name == "nt"
PYTHON = ROOT / (".venv/Scripts/python.exe" if WIN else ".venv/bin/python")
NO_BROWSER = "--no-browser" in sys.argv


def digest(paths):
    h = hashlib.sha256()
    for file in sorted(paths):
        if file.is_file():
            h.update(str(file.relative_to(ROOT)).encode() + b"\0" + file.read_bytes())
    return h.hexdigest()


def setup():
    if sys.version_info < (3, 11):
        raise RuntimeError("Python 3.11+ required / 请安装新版 Python · python.org")
    node, npm = shutil.which("node"), shutil.which("npm.cmd" if WIN else "npm")
    if not node or not npm or tuple(map(int, subprocess.check_output(
            [node, "-p", "process.versions.node"], text=True).strip().split(".")[:2])) < (22, 13):
        raise RuntimeError("Node.js 22.13+ and npm required / 请安装新版 Node.js · nodejs.org")
    print("[1/3] Checking Python · 检查运行环境", flush=True)
    if not PYTHON.is_file():
        subprocess.run([sys.executable, "-m", "venv", ".venv"], check=True)
    requirements = ROOT / "requirements.txt"
    marker = PYTHON.parents[1] / ".requirements-installed"
    stamp = digest([requirements])
    if not marker.exists() or marker.read_text().strip() != stamp:
        subprocess.run([PYTHON, "-m", "pip", "install", "-r", requirements], check=True)
        marker.write_text(stamp)
    print("[2/3] Preparing workspace · 准备工作台，首次需要联网", flush=True)
    lock = ROOT / "package-lock.json"
    deps = ROOT / "node_modules/.installed-lock"
    if not deps.exists() or deps.read_bytes() != lock.read_bytes() or not (ROOT / "node_modules/vite/bin/vite.js").is_file():
        subprocess.run([npm, "ci", "--no-fund", "--no-audit"], check=True)
        shutil.copyfile(lock, deps)
    sources = [lock, ROOT / "package.json", ROOT / "index.html", ROOT / "vite.config.js", ROOT / "tsconfig.json"]
    sources.extend(ROOT / name for name in (
        "analytics/channels.json", "analytics/channels.js", "analytics/events.js",
        "docs/demo.mp4", "docs/demo-zh.mp4",
    ))
    for name in ("public", "src", "scripts"):
        sources.extend(p for p in (ROOT / name).rglob("*") if "__pycache__" not in p.parts)
    build = digest(sources)
    cached = ROOT / ".venv/.workspace-build"
    if not cached.exists() or not (ROOT / "dist/index.html").exists() or cached.read_text() != build:
        subprocess.run([npm, "run", "build"], check=True)
        cached.write_text(build)


def run():
    os.chdir(ROOT)
    os.umask(0o077)
    with socket.socket() as probe:
        if not WIN:
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            probe.bind(("127.0.0.1", PORT))
            probe.listen(1)
        except OSError:
            raise RuntimeError("Port 8765 in use. Check the running workspace. / 端口被占用，请检查是否已启动。")
    setup()
    print("[3/3] Starting · 启动本机服务", flush=True)
    child = subprocess.Popen([PYTHON, "-m", "uvicorn", "server.main:app", "--host", "127.0.0.1",
                              "--port", str(PORT), "--no-access-log", "--no-proxy-headers"])
    try:
        client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        for _ in range(150):
            if child.poll() is not None:
                raise RuntimeError("Startup failed / 服务启动失败")
            try:
                with client.open(URL+"api/v1/health", timeout=1) as res:
                    if res.status == 200:
                        break
            except OSError:
                time.sleep(.2)
        else:
            raise RuntimeError("Startup timed out / 启动超时")
        print(URL+"#/start", "· Keep this window open / 使用期间请保留窗口，Ctrl+C 停止", flush=True)
        if not NO_BROWSER:
            webbrowser.open(URL+"#/start")
        return child.wait()
    finally:
        if child.poll() is None:
            child.terminate()
            child.wait()


if __name__ == "__main__":
    try:
        sys.exit(run())
    except KeyboardInterrupt:
        sys.exit(0)
    except (RuntimeError, OSError, subprocess.CalledProcessError) as err:
        print(err, file=sys.stderr)
        print("Browser version / 可改用网页版 https://fangnster.github.io/applymentor/", file=sys.stderr)
        sys.exit(1)
