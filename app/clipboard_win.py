"""Windows native clipboard helper writing both PNG (alpha) and CF_DIB formats."""

from __future__ import annotations

from io import BytesIO
import sys
import time

from PIL import Image

from app.export_service import decode_png_data_url

try:
    import win32clipboard  # type: ignore
    import win32con  # type: ignore
except ImportError:  # pragma: no cover - non-Windows fallback
    win32clipboard = None
    win32con = None


def is_clipboard_supported() -> bool:
    """Return True when running on Windows with pywin32 clipboard support."""
    return sys.platform == "win32" and win32clipboard is not None and win32con is not None


def png_bytes_to_dib_bytes(png_bytes: bytes) -> bytes:
    """Convert PNG bytes to CF_DIB bytes composited onto a solid white background."""
    with Image.open(BytesIO(png_bytes)) as img:
        has_alpha = img.mode in ("RGBA", "LA", "PA") or (
            img.mode == "P" and "transparency" in img.info
        )
        if has_alpha:
            rgba = img.convert("RGBA")
            white_bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
            composited = Image.alpha_composite(white_bg, rgba).convert("RGB")
        else:
            composited = img.convert("RGB")

        bmp_buffer = BytesIO()
        composited.save(bmp_buffer, format="BMP")
        bmp_bytes = bmp_buffer.getvalue()

    if len(bmp_bytes) <= 14:
        raise ValueError("Generated BMP data is too small to extract CF_DIB header.")
    # Strip the 14-byte BITMAPFILEHEADER; CF_DIB begins at BITMAPINFOHEADER.
    return bmp_bytes[14:]


def copy_png_bytes_to_clipboard(png_bytes: bytes, retries: int = 3) -> None:
    """Write raw PNG bytes (preserving alpha for PowerPoint) and CF_DIB to clipboard."""
    if not is_clipboard_supported():
        raise RuntimeError("Windows clipboard API (win32clipboard) is not available.")

    dib_bytes = png_bytes_to_dib_bytes(png_bytes)
    png_format_id = win32clipboard.RegisterClipboardFormat("PNG")

    last_error: Exception | None = None
    opened = False
    for attempt in range(max(1, retries)):
        try:
            win32clipboard.OpenClipboard()
            opened = True
            break
        except Exception as exc:  # pragma: no cover - transient clipboard lock on Windows
            last_error = exc
            if attempt + 1 < retries:
                time.sleep(0.02)

    if not opened:
        raise RuntimeError(f"Failed to open Windows clipboard: {last_error}")

    try:
        win32clipboard.EmptyClipboard()
        # Write registered "PNG" format first so PowerPoint pastes full alpha transparency.
        win32clipboard.SetClipboardData(png_format_id, png_bytes)
        # Also write CF_DIB (white-composited) for apps that only read standard DIBs.
        win32clipboard.SetClipboardData(win32con.CF_DIB, dib_bytes)
    finally:
        win32clipboard.CloseClipboard()


def copy_png_data_url_to_clipboard(png_data_url: str) -> None:
    """Decode a ``data:image/png;base64,...`` URL and place it on the Windows clipboard."""
    png_bytes = decode_png_data_url(png_data_url)
    copy_png_bytes_to_clipboard(png_bytes)
