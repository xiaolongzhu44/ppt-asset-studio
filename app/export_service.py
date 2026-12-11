"""Export and asset normalization helpers for SVG and PNG files."""

from __future__ import annotations

import base64
import binascii
from io import BytesIO
from pathlib import Path
import re

from PIL import Image, UnidentifiedImageError

SVG_XMLNS = "http://www.w3.org/2000/svg"
XLINK_XMLNS = "http://www.w3.org/1999/xlink"

_PNG_DATA_URL_RE = re.compile(
    r"^\s*data:image/png(?:;[a-zA-Z0-9.+_-]+=[^;,]+)*;base64,(?P<payload>.+)\s*$",
    re.IGNORECASE | re.DOTALL,
)
_SVG_OPEN_TAG_RE = re.compile(r"<svg\b(?P<attrs>[^>]*)>", re.IGNORECASE | re.DOTALL)
_XMLNS_ATTR_RE = re.compile(r"""\bxmlns\s*=\s*(['"]).*?\1""", re.IGNORECASE)
_XMLNS_XLINK_RE = re.compile(r"""\bxmlns:xlink\s*=\s*(['"]).*?\1""", re.IGNORECASE)
_INVALID_FILENAME_CHARS_RE = re.compile(r'[<>:"/\\|?*\x00-\x1f]')


def decode_png_data_url(data_url: str) -> bytes:
    """Decode a ``data:image/png;base64,...`` URL and verify it is a valid PNG."""
    if not isinstance(data_url, str) or not data_url.strip():
        raise ValueError("PNG data URL must be a non-empty string.")

    match = _PNG_DATA_URL_RE.match(data_url)
    if not match:
        raise ValueError("Expected a valid 'data:image/png;base64,...' data URL.")

    payload = re.sub(r"\s+", "", match.group("payload"))
    if not payload:
        raise ValueError("PNG data URL contains an empty base64 payload.")

    try:
        raw_bytes = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError(f"Invalid base64 payload in PNG data URL: {exc}") from exc

    if not raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("Decoded payload does not have a valid PNG signature.")

    try:
        with Image.open(BytesIO(raw_bytes)) as img:
            img.verify()
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        raise ValueError(f"Decoded bytes are not a valid PNG image: {exc}") from exc

    return raw_bytes


def normalize_svg(svg_content: str, include_xml_declaration: bool = True) -> str:
    """Validate an SVG markup string and ensure standard SVG namespaces are declared."""
    if not isinstance(svg_content, str) or not svg_content.strip():
        raise ValueError("SVG content must be a non-empty string.")

    cleaned = svg_content.strip()
    match = _SVG_OPEN_TAG_RE.search(cleaned)
    if not match:
        raise ValueError("SVG content must contain an <svg> root element.")

    attrs = match.group("attrs")
    additions: list[str] = []
    if not _XMLNS_ATTR_RE.search(attrs):
        additions.append(f'xmlns="{SVG_XMLNS}"')
    if "xlink:" in cleaned and not _XMLNS_XLINK_RE.search(attrs):
        additions.append(f'xmlns:xlink="{XLINK_XMLNS}"')

    if additions:
        injected_tag = f"<svg {' '.join(additions)}{attrs}>"
        cleaned = f"{cleaned[:match.start()]}{injected_tag}{cleaned[match.end():]}"

    if include_xml_declaration and not cleaned.lstrip().startswith("<?xml"):
        cleaned = f'<?xml version="1.0" encoding="UTF-8"?>\n{cleaned}'

    return cleaned


def sanitize_filename(name: str | None, default_ext: str) -> str:
    """Sanitize a suggested file name and enforce the expected extension."""
    ext = default_ext if default_ext.startswith(".") else f".{default_ext}"
    raw = (name or "").strip()
    safe = _INVALID_FILENAME_CHARS_RE.sub("_", raw).strip(" .")
    if not safe:
        safe = "ppt-asset"

    if not safe.lower().endswith(ext.lower()):
        stem = Path(safe).stem if "." in safe else safe
        safe = f"{stem or 'ppt-asset'}{ext}"
    return safe


def ensure_extension(path: str | Path, default_ext: str) -> Path:
    """Ensure the destination path ends with ``default_ext`` if it has no extension."""
    ext = default_ext if default_ext.startswith(".") else f".{default_ext}"
    target = Path(path)
    if target.suffix.lower() != ext.lower() and not target.suffix:
        target = target.with_suffix(ext)
    return target


def save_svg_file(path: str | Path, svg_content: str) -> Path:
    """Normalize and write SVG content as UTF-8 to disk."""
    normalized = normalize_svg(svg_content)
    target = ensure_extension(path, ".svg")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(normalized, encoding="utf-8")
    return target.resolve()


def save_png_file(path: str | Path, png_data_url: str) -> Path:
    """Decode a PNG data URL and write raw PNG bytes to disk."""
    raw_bytes = decode_png_data_url(png_data_url)
    return save_png_bytes(path, raw_bytes)


def save_png_bytes(path: str | Path, png_bytes: bytes) -> Path:
    """Write validated PNG bytes to disk."""
    target = ensure_extension(path, ".png")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(png_bytes)
    return target.resolve()
