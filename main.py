"""Desktop entry point for PPT灵感工坊 · 可视化素材生成器."""

from __future__ import annotations

import argparse
import base64
from io import BytesIO
from pathlib import Path
import sys

from PIL import Image
import webview

from app.bridge import BridgeAPI
from app.export_service import decode_png_data_url, normalize_svg

APP_TITLE = "PPT灵感工坊 · 可视化素材生成器"
WINDOW_SIZE = (1400, 880)
WINDOW_MIN_SIZE = (1180, 760)


def resource_path(relative_path: str | Path) -> Path:
    """Resolve asset paths for both source execution and PyInstaller bundles."""
    meipass = getattr(sys, "_MEIPASS", None)
    base_dir = Path(meipass) if meipass else Path(__file__).resolve().parent
    return (base_dir / relative_path).resolve()


def run_smoke_test() -> int:
    """Verify bundled resources, BridgeAPI initialization, and core export helpers."""
    index_path = resource_path("web/index.html")
    if not index_path.is_file():
        print(f"[smoke-test] ERROR: missing web entry at {index_path}", file=sys.stderr)
        return 1

    api = BridgeAPI()
    info = api.get_app_info()
    if not info.get("ok"):
        print(f"[smoke-test] ERROR: get_app_info failed: {info}", file=sys.stderr)
        return 1

    normalized = normalize_svg('<svg width="10" height="10"><rect width="10" height="10"/></svg>')
    if 'xmlns="http://www.w3.org/2000/svg"' not in normalized:
        print("[smoke-test] ERROR: normalize_svg did not add SVG xmlns", file=sys.stderr)
        return 1

    buf = BytesIO()
    Image.new("RGBA", (2, 2), (37, 99, 235, 180)).save(buf, format="PNG")
    data_url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
    decoded = decode_png_data_url(data_url)
    if not decoded.startswith(b"\x89PNG\r\n\x1a\n"):
        print("[smoke-test] ERROR: PNG data URL roundtrip failed", file=sys.stderr)
        return 1

    print(
        f"[smoke-test] OK: index={index_path} version={info['version']} "
        f"platform={info['platform']} clipboard={info['clipboard_supported']}"
    )
    return 0


def launch_app(debug: bool = False) -> int:
    """Launch the pywebview desktop window."""
    index_path = resource_path("web/index.html")
    if not index_path.is_file():
        raise FileNotFoundError(f"Unable to locate web UI entry: {index_path}")

    api = BridgeAPI()
    icon_path = resource_path("assets/icon.ico")
    window = webview.create_window(
        title=APP_TITLE,
        url=str(index_path),
        js_api=api,
        width=WINDOW_SIZE[0],
        height=WINDOW_SIZE[1],
        min_size=WINDOW_MIN_SIZE,
        background_color="#F8FAFC",
        text_select=False,
    )
    api.set_window(window)

    start_kwargs: dict[str, object] = {
        "http_server": True,
        "debug": debug,
    }
    if icon_path.is_file():
        start_kwargs["icon"] = str(icon_path)

    webview.start(**start_kwargs)
    return 0


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=APP_TITLE)
    parser.add_argument(
        "--smoke-test",
        action="store_true",
        help="Run non-GUI startup and asset verification, then exit.",
    )
    parser.add_argument(
        "--debug",
        action="store_true",
        help="Enable pywebview developer tools / debug mode.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if args.smoke_test:
        return run_smoke_test()
    return launch_app(debug=args.debug)


if __name__ == "__main__":
    raise SystemExit(main())
