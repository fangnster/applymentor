from zipfile import ZipFile

import pytest

from scripts.release import collect, write_archive, scan


@pytest.mark.parametrize("value", [
    "person@" + "private.example",
    "/" + "Users/private/project",
    "ghp_" + "a" * 36,
    "-----BEGIN " + "PRIVATE KEY-----",
    "Private Marker",
])
def test_reject(value):
    with pytest.raises(ValueError):
        scan("example.txt", value.encode(), ["private marker"])


def test_archive(tmp_path):
    (tmp_path / "start.sh").write_text("echo hello")
    (tmp_path / "secret").write_text("hidden")
    files = collect(tmp_path, ["start.sh"], [])
    target = tmp_path / "source.zip"
    write_archive(target, files)
    with ZipFile(target) as archive:
        assert archive.namelist() == ["ApplyTrellis/start.sh"]
        assert archive.getinfo(archive.namelist()[0]).external_attr >> 16 & 0o111
    (tmp_path / "link").symlink_to("secret")
    with pytest.raises(ValueError):
        collect(tmp_path, ["link"], [])
    with pytest.raises(ValueError):
        collect(tmp_path, ["../outside"], [])


def test_public_api_route():
    scan("example.txt", b"https://example.org/v1/users/me/", [])


def test_cli_external_denylist_blocks_archive_without_echo(tmp_path):
    import shutil
    import subprocess
    import sys
    from scripts import release

    root = tmp_path / "project"
    scripts = root / "scripts"
    scripts.mkdir(parents=True)
    command = scripts / "release.py"
    shutil.copyfile(release.__file__, command)
    (scripts / "release-files.txt").write_text("sample.txt\n")
    (root / "sample.txt").write_text("sensitive test marker")
    private = tmp_path / "terms"
    private.write_text("Sensitive Test Marker\n")
    target = tmp_path / "checked.zip"
    args = [sys.executable, command, "--archive", target, "--deny-file", private]
    result = subprocess.run(args, capture_output=True, text=True)
    assert result.returncode != 0 and "denylist match" in result.stderr
    assert "sensitive test marker" not in result.stderr.lower()
    assert not target.exists()
    private.write_text("different marker\n")
    subprocess.run(args, check=True)
    assert target.exists()
