"""pywebview JS-Python bridge API exposed as window.pywebview.api."""

from __future__ import annotations

import os
from pathlib import Path
import subprocess
import sys
from typing import Any

import webview

from app import __version__
from app.clipboard_win import copy_png_data_url_to_clipboard, is_clipboard_supported
from app.export_service import (
    decode_png_data_url,
    normalize_svg,
    sanitize_filename,
    save_png_bytes,
    save_svg_file,
)


def _get_save_dialog_type() -> Any:
    """Resolve pywebview save dialog type without triggering deprecation warnings."""
    file_dialog_enum = getattr(webview, "FileDialog", None)
    if file_dialog_enum is not None and hasattr(file_dialog_enum, "SAVE"):
        return file_dialog_enum.SAVE
    return webview.SAVE_DIALOG


def _extract_dialog_path(result: Any) -> str | None:
    """Normalize pywebview create_file_dialog return values (tuple, list, str, or None)."""
    if not result:
        return None
    if isinstance(result, (tuple, list)):
        first = result[0] if result else None
        return str(first) if first else None
    if isinstance(result, os.PathLike):
        return os.fspath(result)
    if isinstance(result, str):
        return result.strip() or None
    return str(result)


class BridgeAPI:
    """Native desktop capabilities exposed to the web UI via ``window.pywebview.api``."""

    def __init__(self, window: Any = None) -> None:
        self._window = window

    def set_window(self, window: Any) -> None:
        """Attach the active pywebview window instance."""
        self._window = window

    def get_app_info(self) -> dict[str, Any]:
        """Return runtime platform and capability metadata."""
        platform_name = "windows" if sys.platform == "win32" else sys.platform
        return {
            "ok": True,
            "version": __version__,
            "platform": platform_name,
            "clipboard_supported": is_clipboard_supported(),
        }

    def _prompt_save_path(
        self,
        default_name: str,
        default_ext: str,
        file_types: tuple[str, ...],
    ) -> str | None:
        if self._window is None:
            raise RuntimeError("Desktop window is not initialized.")

        safe_name = sanitize_filename(default_name, default_ext)
        dialog_type = _get_save_dialog_type()
        selection = self._window.create_file_dialog(
            dialog_type,
            save_filename=safe_name,
            file_types=file_types,
        )
        return _extract_dialog_path(selection)

    def save_svg(self, default_name: str, svg_content: str) -> dict[str, Any]:
        """Open a Save dialog and write a normalized SVG file."""
        try:
            normalized_svg = normalize_svg(svg_content)
            chosen_path = self._prompt_save_path(
                default_name=default_name,
                default_ext=".svg",
                file_types=("SVG 矢量图 (*.svg)",),
            )
            if not chosen_path:
                return {"ok": False, "cancelled": True, "error": "已取消保存"}

            saved_path = save_svg_file(chosen_path, normalized_svg)
            return {"ok": True, "path": str(saved_path)}
        except Exception as exc:
            return {"ok": False, "cancelled": False, "error": str(exc)}

    def save_png(self, default_name: str, png_data_url: str) -> dict[str, Any]:
        """Open a Save dialog and write a decoded PNG file."""
        try:
            png_bytes = decode_png_data_url(png_data_url)
            chosen_path = self._prompt_save_path(
                default_name=default_name,
                default_ext=".png",
                file_types=("PNG 透明图片 (*.png)",),
            )
            if not chosen_path:
                return {"ok": False, "cancelled": True, "error": "已取消保存"}

            saved_path = save_png_bytes(chosen_path, png_bytes)
            return {"ok": True, "path": str(saved_path)}
        except Exception as exc:
            return {"ok": False, "cancelled": False, "error": str(exc)}

    def copy_png_to_clipboard(self, png_data_url: str) -> dict[str, Any]:
        """Copy a PNG data URL to the Windows clipboard (PNG alpha + CF_DIB)."""
        try:
            copy_png_data_url_to_clipboard(png_data_url)
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def open_folder(self, file_path: str) -> dict[str, Any]:
        """Reveal a saved file or open its parent directory in Explorer."""
        try:
            if not isinstance(file_path, str) or not file_path.strip():
                return {"ok": False, "error": "文件路径不能为空"}

            target = Path(file_path).expanduser().resolve()
            if sys.platform == "win32":
                if target.is_file():
                    subprocess.Popen(["explorer", f"/select,{target}"])
                    return {"ok": True}
                folder = target if target.is_dir() else target.parent
                if folder.exists():
                    os.startfile(str(folder))  # type: ignore[attr-defined]
                    return {"ok": True}
                return {"ok": False, "error": f"目标路径不存在: {target}"}

            folder = target if target.is_dir() else target.parent
            if not folder.exists():
                return {"ok": False, "error": f"目标路径不存在: {target}"}
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}
