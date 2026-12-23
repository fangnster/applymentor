"""Check explicit public inputs and optionally package exactly the checked bytes."""
import argparse
import hashlib
import struct
import re
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "scripts/release-files.txt"
MEDIA = {"docs/preview.png": b"\x89PNG\r\n\x1a\n", "docs/tour.gif": b"GIF8", "docs/social.png": b"\x89PNG\r\n\x1a\n", "docs/demo.mp4": b"ftyp", "docs/demo-zh.mp4": b"ftyp"}
MEDIA["public/icon-192.png"] = MEDIA["docs/preview.png"]
MEDIA["public/icon-512.png"] = MEDIA["docs/preview.png"]
MEDIA["public/jobs-zh.png"] = MEDIA["docs/preview.png"]
MEDIA["public/alipay.png"] = b"\x89PNG\r\n\x1a\n"
MEDIA.update({f"docs/discovery-{lang}.png": MEDIA["docs/preview.png"] for lang in ("en", "zh")})
MEDIA["docs/preview-zh.png"] = MEDIA["docs/preview.png"]
MEDIA["docs/tour-zh.gif"] = b"GIF8"
for lang in ("zh", "en"):
    for screen in ("practice", "sourcing"):
        MEDIA[f"docs/{screen}-{lang}.png"] = MEDIA["docs/preview.png"]
    MEDIA[f"public/recruit-card-{lang}.png"] = MEDIA["docs/preview.png"]
    MEDIA[f"public/recruiter-{lang}.png"] = MEDIA["docs/preview.png"]
    for step in range(1, 8):
        MEDIA[f"public/tours/{lang}-{step}.png"] = MEDIA["docs/preview.png"]
# Pin manually inspected font and fictional document binaries. Review replacements before changing hashes.
MEDIA["public/review-card-preview.png"] = MEDIA["docs/preview.png"]
MEDIA["public/support-cover.png"] = MEDIA["docs/preview.png"]
REVIEWED = {
    "public/support-cover.png": "87aa4ac4a674047699d4d32f3352f1558adffbc1dc040d28e3e7ce375d890525",
    "public/recruit-card-zh.png": "c0c5da51fe735c238dd90f41496bec9c2fb6365b2c9ef74860f11b347a94f2fb",
    "public/recruit-card-en.png": "33503dc1d64ebbaa589ea7bd007979fb179441cf5dc69764ba35848e8aa9ce14",
    "public/jobs-zh.png": "5cd5a5dd907245f4b1fa3304deca598ea871185faf2e4b03854aaec34c33eef6",
    "public/icon-512.png": "517f0a07f60c6fe9272f2e8b7772869a6e069795741cb04ed678202ca71724aa",
    "public/icon-192.png": "633097152e2bdb4391e2efcf57fe49d16ba030a6c3b71bf560dedb229cc75858",
    "public/review-card-preview.png": "e735ca6f9584bcb0a31c4928af3fc536857df8c1477003b45482cbe2754a4e13",
    "public/alipay.png": "3df9a8ea4d1b4ad04e29f5fe659eeeab47d2727ac43e28d1120de509accc3750",
    "public/examples/resume-en.docx": "5817e5159028199ff3461484ee06f8b54f006b39d262f52998a4505b51cf9c60",
    "public/examples/resume-en.pdf": "3b9fabcd22cefef37ef3ff1f5d498b0aac0592e0a68b8ac6caff6bd06cafa03a",
    "public/examples/resume-en.png": "fe596d8c1974ee2874cfaa97cfd8c74ab7b807ade21c847040956b3ce5abf263",
    "public/examples/resume-zh.docx": "28b8a52c349aaee416168f0eb47299a3c25cddac1fec0fe01974f2e4f54ad098",
    "public/examples/resume-zh.pdf": "bd2a53f0654badcd39514f986094c64820c9f5ab8fa6efe6e10fb8d8750175de",
    "public/examples/resume-zh.png": "3955272fce69f6bd379f04da61d15cd5c8ce79a5ca7d2c15535354e3b3627c58",
    "server/fonts/regular.ttf": "558ef72ae64f908553a553ede7f3c3935978d0a04f245e45c401d9a2a7f4e34a",
}
MEDIA["server/fonts/regular.ttf"] = b"\x00\x01\x00\x00"
for lang in ("zh", "en"):
    for ext, header in {"pdf": b"%PDF-", "docx": b"PK\x03\x04", "png": MEDIA["docs/preview.png"]}.items():
        MEDIA[f"public/examples/resume-{lang}.{ext}"] = header
RULES = {
    "home directory": r"(?i)(?:(?<!https://api\.github\.com)/(?:Users(?!/me/)|home)/[^/\s]+|[a-z]:[\\/]+Users[\\/]+)",
    "private key": r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "credential": r"(?:gh[pousr]_|github_pat_|sk-|AIza|ya29\.|xox[baprs]-)[\w.-]{20,}|AKIA[A-Z0-9]{16}",
    "credential URL": r"https?://[^/\s:@]+:[^/\s@]+@",
    "email": r"(?i)[\w.+-]+@(?!(?:[\w.-]+\.invalid|example\.(?:org|com|net))\b)[\w.-]+\.[a-z]{2,}\b",
}


def font_names(data):
    # Scan actual TrueType metadata. Glyph instructions contain random ASCII
    # runs that can look like addresses. The entire file is also hash-pinned.
    count = struct.unpack_from(">H", data, 4)[0]
    for i in range(count):
        tag, _, offset, length = struct.unpack_from(">4sIII", data, 12 + i * 16)
        if tag != b"name":
            continue
        table = data[offset:offset + length]
        _, records, base = struct.unpack_from(">HHH", table)
        names = []
        for j in range(records):
            platform, _, _, _, size, start = struct.unpack_from(">6H", table, 6 + j * 12)
            encoding = "utf-16-be" if platform in (0, 3) else "mac_roman"
            names.append(table[base + start:base + start + size].decode(encoding))
        return "\n".join(names)
    raise ValueError("Missing font metadata")


def scan(name, data, denied):
    if name in REVIEWED and hashlib.sha256(data).hexdigest() != REVIEWED[name]:
        raise ValueError(f"Review changed binary before release: {name}")
    if name in MEDIA:
        header = data[4:] if name.endswith(".mp4") else data
        if not header.startswith(MEDIA[name]):
            raise ValueError(f"Invalid demo media in {name}")
        if denied:
            raw = data.decode("utf8", errors="replace").casefold()
            if any(term.casefold() in raw for term in denied):
                raise ValueError("Private denylist match. Review inputs locally.")
        text = font_names(data) if name == "server/fonts/regular.ttf" else "\n".join(chunk.decode("ascii") for chunk in re.findall(rb"[ -~]{12,}", data))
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
            info = ZipInfo("ApplyMentor/" + name)
            info.create_system = 3
            info.external_attr = (0o100755 if name in {"start.sh", "ApplyMentor.command"} else 0o100644) << 16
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
