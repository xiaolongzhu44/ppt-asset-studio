"""Build script for packaging PPT 灵感工坊 into a portable Windows .exe via PyInstaller."""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
SPEC_PATH = PROJECT_ROOT / "ppt_asset_studio.spec"
ICON_PATH = PROJECT_ROOT / "assets" / "icon.ico"
ICON_SCRIPT = PROJECT_ROOT / "assets" / "make_icon.py"
EXE_PATH = PROJECT_ROOT / "dist" / "PPTAssetStudio.exe"


def ensure_icon() -> None:
    """Generate assets/icon.ico if missing."""
    if ICON_PATH.is_file():
        return
    if not ICON_SCRIPT.is_file():
        raise FileNotFoundError(f"Missing icon script: {ICON_SCRIPT}")
    print(f"[build] Generating icon via {ICON_SCRIPT} ...")
    subprocess.run([sys.executable, str(ICON_SCRIPT)], check=True, cwd=str(PROJECT_ROOT))


def validate_inputs() -> None:
    """Ensure required application entrypoint and web assets exist before building."""
    main_py = PROJECT_ROOT / "main.py"
    index_html = PROJECT_ROOT / "web" / "index.html"
    if not main_py.is_file():
        raise FileNotFoundError(f"Missing entrypoint: {main_py}")
    if not index_html.is_file():
        raise FileNotFoundError(f"Missing frontend entry: {index_html}")
    if not SPEC_PATH.is_file():
        raise FileNotFoundError(f"Missing PyInstaller spec: {SPEC_PATH}")


def build_exe() -> Path:
    """Run PyInstaller using ppt_asset_studio.spec and return the built .exe path."""
    ensure_icon()
    validate_inputs()

    cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        str(SPEC_PATH),
    ]
    print(f"[build] Running: {' '.join(cmd)}")
    subprocess.run(cmd, check=True, cwd=str(PROJECT_ROOT))

    if not EXE_PATH.is_file():
        raise FileNotFoundError(f"Expected executable not found after build: {EXE_PATH}")

    size_mb = EXE_PATH.stat().st_size / (1024 * 1024)
    print(f"[build] Success: {EXE_PATH} ({size_mb:.2f} MB)")
    return EXE_PATH


def run_smoke_test(exe_path: Path) -> None:
    """Verify the built executable runs cleanly in --smoke-test mode."""
    print(f"[smoke] Running {exe_path} --smoke-test ...")
    proc = subprocess.run(
        [str(exe_path), "--smoke-test"],
        cwd=str(exe_path.parent),
        capture_output=True,
        text=True,
        timeout=60,
    )
    if proc.stdout:
        print(f"[smoke] stdout: {proc.stdout.strip()}")
    if proc.stderr:
        print(f"[smoke] stderr: {proc.stderr.strip()}")
    if proc.returncode != 0:
        raise RuntimeError(f"--smoke-test failed with exit code {proc.returncode}")
    print("[smoke] --smoke-test passed (exit code 0).")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build PPTAssetStudio Windows .exe")
    parser.add_argument(
        "--smoke-test",
        action="store_true",
        help="Run --smoke-test against the built .exe after packaging.",
    )
    args = parser.parse_args()

    exe_path = build_exe()
    if args.smoke_test:
        run_smoke_test(exe_path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
