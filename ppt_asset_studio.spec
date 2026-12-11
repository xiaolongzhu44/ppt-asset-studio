# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller spec for PPTAssetStudio (PPT 灵感工坊) portable one-file Windows executable."""

from pathlib import Path
from PyInstaller.utils.hooks import collect_data_files, collect_dynamic_libs

PROJECT_ROOT = Path(SPECPATH).resolve()

datas = [
    (str(PROJECT_ROOT / "web"), "web"),
    (str(PROJECT_ROOT / "assets" / "icon.ico"), "assets"),
]
datas += collect_data_files("webview", subdir="lib")
datas += collect_data_files("webview", subdir="js")

binaries = []
binaries += collect_dynamic_libs("webview")
binaries += collect_dynamic_libs("clr_loader")

hiddenimports = [
    "webview",
    "webview.platforms.winforms",
    "webview.platforms.edgechromium",
    "webview.platforms.mshtml",
    "webview.platforms.win32",
    "clr",
    "pythonnet",
    "clr_loader",
    "bottle",
    "win32clipboard",
    "win32con",
    "win32api",
    "pywintypes",
    "PIL",
    "PIL.Image",
    "app",
    "app.bridge",
    "app.clipboard_win",
    "app.export_service",
]

excludes = [
    "tkinter",
    "pytest",
    "playwright",
    "PyQt5",
    "PyQt6",
    "PySide2",
    "PySide6",
    "gi",
]

a = Analysis(
    [str(PROJECT_ROOT / "main.py")],
    pathex=[str(PROJECT_ROOT)],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=excludes,
    noarchive=False,
    optimize=0,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="PPTAssetStudio",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=str(PROJECT_ROOT / "assets" / "icon.ico"),
)
