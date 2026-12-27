"""Build local, offline depots on macOS. No Steamworks credentials or uploads."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import shutil
import subprocess
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CACHE = Path(os.environ.get("SKYLANDS_RUNTIME_CACHE",
                            Path.home() / ".cache/skylands-studio-tools/electron/verified"))
OUTPUT = ROOT / "release"
ELECTRON = "45.8.2"
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
RUNTIMES = {
    "macos-arm64": ("darwin-arm64", "4b70082b29acbb746d1a0d4f20290ca7f988f2c07a29a2082b2b3b88bac79b1e"),
    "windows-x64": ("win32-x64", "995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3"),
}


def run(*args):
    subprocess.run(args, check=True, cwd=ROOT)


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def runtime(platform):
    target, expected = RUNTIMES[platform]
    name = f"electron-v{ELECTRON}-{target}.zip"
    path = CACHE / name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=CACHE) as temp:
            partial = Path(temp) / name
            run("curl", "--fail", "--location", "--retry", "2", "--max-time", "900",
                f"https://github.com/electron/electron/releases/download/v{ELECTRON}/{name}",
                "-o", partial)
            if digest(partial) != expected:
                raise ValueError("Electron download does not match the pinned SHA-256")
            partial.rename(path)
    if path.is_symlink() or digest(path) != expected:
        raise ValueError(f"Unverified runtime at {path}")
    return path


def install(resources):
    (resources / "default_app.asar").unlink()
    app = resources / "app"
    app.mkdir()
    pkg = dict(name="skylands", productName="Skylands", version=VERSION, main="main.cjs")
    (app / "package.json").write_text(json.dumps(pkg, indent=2) + "\n")
    for item in ("main.cjs", "preload.cjs", "resources.cjs"):
        shutil.copy2(HERE / item, app)
    game = app / "game"
    (game / "assets").mkdir(parents=True)
    shutil.copy2(ROOT / "dist/index.html", game)
    for item in (ROOT / "dist/assets").iterdir():
        if item.is_symlink() or not re.fullmatch(
            r"[\w.-]+\.(js|css|glb|png|jpg|webp|svg|woff2|wasm)", item.name, re.ASCII
        ):
            raise ValueError(f"Unexpected asset: {item.name}")
        shutil.copy2(item, game / "assets")
    shutil.copy2(HERE / "art/icon.png", game)
    notices = resources / "ThirdPartyNotices"
    notices.mkdir()
    for path in ("three", "@dimforge/rapier3d-compat"):
        shutil.copy2(ROOT / "node_modules" / path / "LICENSE",
                     notices / (Path(path).name + ".txt"))
    for notice in (ROOT / "assets/fonts").glob("*.txt"):
        shutil.copy2(notice, notices)


def darwin(folder):
    run("ditto", "-x", "-k", runtime("macos-arm64"), folder)
    app = folder / "Skylands.app"
    (folder / "Electron.app").rename(app)
    contents = app / "Contents"
    plist = contents / "Info.plist"
    info = plistlib.loads(plist.read_bytes())
    info.pop("ElectronAsarIntegrity", None)
    info.update(
        CFBundleName="Skylands", CFBundleDisplayName="山河行 · 驿路疑云",
        CFBundleExecutable="Skylands", CFBundleIdentifier="games.skylands.threerealms",
        CFBundleShortVersionString=VERSION.split("-")[0],
        CFBundleVersion=VERSION.split("-")[0], CFBundleIconFile="Skylands.icns",
        LSApplicationCategoryType="public.app-category.role-playing-games",
        NSHumanReadableCopyright="See bundled notices",
    )
    for permission in ("NSCameraUsageDescription", "NSMicrophoneUsageDescription",
                       "NSBluetoothAlwaysUsageDescription", "NSBluetoothPeripheralUsageDescription",
                       "NSLocationWhenInUseUsageDescription"):
        info.pop(permission, None)
    plist.write_bytes(plistlib.dumps(info))
    (contents / "MacOS/Electron").rename(contents / "MacOS/Skylands")
    resources = contents / "Resources"
    (resources / "electron.icns").unlink()
    shutil.copy2(HERE / "art/Skylands.icns", resources)
    install(resources)
    for notice in ["LICENSE", "LICENSES.chromium.html"]:
        (folder / notice).rename(resources / "ThirdPartyNotices" / notice)
    (folder / "version").unlink()
    # For local tests only. Never claim this is a Developer ID/notarized build.
    # Sign inside out, including the resources of each embedded framework.
    frameworks = contents / "Frameworks"
    for bundle in sorted(frameworks.glob("*.framework")) + sorted(frameworks.glob("*.app")):
        run("codesign", "--force", "--sign", "-", "--timestamp=none", bundle)
    run("codesign", "--force", "--sign", "-", "--timestamp=none", app)
    run("codesign", "--verify", "--deep", "--strict", app)


def windows(folder):
    with zipfile.ZipFile(runtime("windows-x64")) as archive:
        archive.extractall(folder)
    run("node", HERE / "brand.mjs", folder / "electron.exe",
        folder / "Skylands.exe", VERSION.split("-")[0])
    (folder / "electron.exe").unlink()
    install(folder / "resources")


def package(platform):
    output = OUTPUT / platform
    manifest = OUTPUT / f"{platform}.json"
    if output.is_symlink() or (output.exists() and not manifest.is_file()):
        raise ValueError(f"Refusing to replace an unmanaged directory: {output}")
    with tempfile.TemporaryDirectory(dir=OUTPUT, prefix=".staging-") as temp:
        staged = Path(temp) / platform
        staged.mkdir()
        (darwin if platform == "macos-arm64" else windows)(staged)
        files = {str(p.relative_to(staged)): p for p in sorted(staged.rglob("*"))
                 if not p.is_symlink() and p.is_file()}
        size = sum(p.stat().st_size for p in files.values())
        if size > 1_500_000_000:
            raise ValueError("Desktop depot size budget exceeded")
        data = {"version": VERSION, "electron": ELECTRON, "platform": platform,
                "bytes": size, "files": {n: digest(p) for n, p in files.items()}}
        new_manifest = Path(temp) / "manifest.json"
        new_manifest.write_text(json.dumps(data, indent=2) + "\n")
        previous = Path(temp) / "previous"
        if output.exists():
            output.rename(previous)
        try:
            staged.rename(output)
            new_manifest.replace(manifest)
        except BaseException:
            if output.exists():
                output.rename(staged)
            if previous.exists():
                previous.rename(output)
            raise
        print(platform, VERSION, len(files), "files", size, "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=[*RUNTIMES, "all"], default="all")
    args = parser.parse_args()
    OUTPUT.mkdir(exist_ok=True)
    for name in RUNTIMES:
        if args.target in (name, "all"):
            package(name)
