"""Check explicit public inputs and optionally package exactly the checked bytes."""
import argparse
import re
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "scripts/release-files.txt"
MEDIA = {"docs/preview.png": b"\x89PNG\r\n\x1a\n", "docs/tour.gif": b"GIF8", "docs/social.png": b"\x89PNG\r\n\x1a\n", "docs/demo.mp4": b"ftyp", "docs/demo-zh.mp4": b"ftyp"}
MEDIA.update({f"docs/discovery-{lang}.png": MEDIA["docs/preview.png"] for lang in ("en", "zh")})
RULES = {
    "home directory": r"(?i)(?:/(?:Users(?!/me/)|home)/[^/\s]+|[a-z]:[\\/]+Users[\\/]+)",
    "private key": r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "credential": r"(?:gh[pousr]_|github_pat_|sk-|AIza|ya29\.|xox[baprs]-)[\w.-]{20,}|AKIA[A-Z0-9]{16}",
    "credential URL": r"https?://[^/\s:@]+:[^/\s@]+@",
    "email": r"(?i)[\w.+-]+@(?!(?:[\w.-]+\.invalid|example\.(?:org|com|net))\b)[\w.-]+\.[a-z]{2,}\b",
}


def scan(name, data, denied):
    if name in MEDIA:
        header = data[4:] if name.endswith(".mp4") else data
        if not header.startswith(MEDIA[name]):
            raise ValueError(f"Invalid demo media in {name}")
        if denied:
            raw = data.decode("utf8", errors="replace").casefold()
            if any(term.casefold() in raw for term in denied):
                raise ValueError("Private denylist match. Review inputs locally.")
        text = "\n".join(chunk.decode("ascii") for chunk in re.findall(rb"[ -~]{12,}", data))
    else:
        text = data.decode("utf8")
        if "\0" in text:
            raise ValueError(f"Unexpected binary data in {name}")
    content = name + "\n" + text
    folded = content.casefold()
    if any(term.casefold() in folded for term in denied):
        raise ValueError("Private denylist match. Review inputs locally.")
    for reason, pattern in RULES.items():
        if re.search(pattern, content):
            raise ValueError(f"Possible {reason} in {name}. Inspect locally.")


def collect(root, names, denied):
    files = {}
    for name in names:
        path = root / name
        if (not name or name in files or "\\" in name or
                not path.is_relative_to(root) or name != path.relative_to(root).as_posix()
                or path.resolve() != path or not path.is_file()):
            raise ValueError(f"Missing, duplicate or unsafe release entry {name!r}")
        data = path.read_bytes()
        scan(name, data, denied)
        files[name] = data
    if not files:
        raise ValueError("Empty release manifest")
    return files


def write_archive(target, files):
    with ZipFile(target, "x", compression=ZIP_DEFLATED) as archive:
        for name, data in sorted(files.items()):
            info = ZipInfo("ApplyTrellis/" + name)
            info.create_system = 3
            info.external_attr = (0o100755 if name == "start.sh" else 0o100644) << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--deny-file", type=Path, help="External UTF-8 file, one literal per line")
    parser.add_argument("--archive", type=Path, help="New ZIP destination (must not exist)")
    args = parser.parse_args()
    denied = []
    if args.deny_file:
        private = args.deny_file.resolve(strict=True)
        if private.is_relative_to(ROOT):
            parser.error("Keep the private denylist outside this repository")
        denied = [s.strip() for s in private.read_text(encoding="utf-8-sig").splitlines() if s.strip()]
        if not denied:
            parser.error("Empty private denylist")
    names = (ROOT / MANIFEST).read_text(encoding="utf8").splitlines()
    files = collect(ROOT, names, denied)
    if (ROOT / ".git").exists():
        tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT)
        if set(tracked.decode().split("\0")) - {""} - files.keys():
            parser.error("Tracked files outside the allowlist. Review git ls-files privately.")
    if args.archive:
        write_archive(args.archive, files)
    print(f"Checked {len(files)} public inputs. Review media, metadata and history manually.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as exc:
        raise SystemExit(str(exc)) from None
