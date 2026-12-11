"""Unit tests for PPT灵感工坊 backend shell, export helpers, clipboard, and BridgeAPI."""

from __future__ import annotations

import base64
from io import BytesIO
from pathlib import Path
import struct
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock

from PIL import Image
import pytest
import webview

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app import bridge, clipboard_win, export_service  # noqa: E402
import main as app_main  # noqa: E402


def _make_png_bytes(
    size: tuple[int, int] = (4, 4),
    mode: str = "RGBA",
    color: tuple[int, ...] = (37, 99, 235, 128),
) -> bytes:
    buf = BytesIO()
    img = Image.new(mode, size, color)
    if mode == "RGBA" and size[0] >= 2:
        # Leave (0, 0) fully transparent to verify alpha preservation & white compositing.
        img.putpixel((0, 0), (0, 0, 0, 0))
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_png_data_url(
    size: tuple[int, int] = (4, 4),
    mode: str = "RGBA",
    color: tuple[int, ...] = (37, 99, 235, 128),
) -> str:
    raw = _make_png_bytes(size=size, mode=mode, color=color)
    return "data:image/png;base64," + base64.b64encode(raw).decode("ascii")


class TestResourcePath:
    def test_source_mode_resolves_relative_to_project_root(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.delattr(sys, "_MEIPASS", raising=False)
        resolved = app_main.resource_path("web/index.html")
        assert resolved == (PROJECT_ROOT / "web" / "index.html").resolve()

    def test_meipass_mode_resolves_relative_to_bundle_dir(
        self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setattr(sys, "_MEIPASS", str(tmp_path), raising=False)
        resolved = app_main.resource_path("web/index.html")
        assert resolved == (tmp_path / "web" / "index.html").resolve()


class TestExportService:
    def test_decode_png_data_url_valid_rgba(self) -> None:
        data_url = _make_png_data_url()
        raw = export_service.decode_png_data_url(data_url)
        assert raw.startswith(b"\x89PNG\r\n\x1a\n")
        with Image.open(BytesIO(raw)) as img:
            assert img.mode == "RGBA"
            assert img.getpixel((0, 0))[3] == 0

    def test_decode_png_data_url_handles_case_and_whitespace(self) -> None:
        raw_url = _make_png_data_url()
        header, payload = raw_url.split(",", 1)
        messy_url = f"  {header.upper()},{payload[:12]}\n{payload[12:]}  "
        raw = export_service.decode_png_data_url(messy_url)
        assert raw.startswith(b"\x89PNG\r\n\x1a\n")

    @pytest.mark.parametrize(
        "bad_input",
        [
            "",
            "   ",
            "data:image/jpeg;base64,/9j/4AAQ",
            "data:image/png;base64,",
            "data:image/png;base64,!!!not-base64!!!",
            "data:image/png;base64," + base64.b64encode(b"not a png").decode("ascii"),
        ],
    )
    def test_decode_png_data_url_rejects_invalid_inputs(self, bad_input: str) -> None:
        with pytest.raises(ValueError):
            export_service.decode_png_data_url(bad_input)

    def test_normalize_svg_injects_xmlns_and_declaration(self) -> None:
        raw = '<svg viewBox="0 0 100 100"><rect width="100" height="100"/></svg>'
        normalized = export_service.normalize_svg(raw)
        assert normalized.startswith('<?xml version="1.0" encoding="UTF-8"?>')
        assert 'xmlns="http://www.w3.org/2000/svg"' in normalized
        assert 'viewBox="0 0 100 100"' in normalized

    def test_normalize_svg_preserves_existing_xmlns_and_adds_xlink_when_used(self) -> None:
        raw = (
            '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50">'
            '<use xlink:href="#icon"/></svg>'
        )
        normalized = export_service.normalize_svg(raw, include_xml_declaration=False)
        assert normalized.count('xmlns="http://www.w3.org/2000/svg"') == 1
        assert 'xmlns:xlink="http://www.w3.org/1999/xlink"' in normalized
        assert not normalized.startswith("<?xml")

    @pytest.mark.parametrize("bad_svg", ["", "   ", "<div>hello</div>"])
    def test_normalize_svg_rejects_invalid_markup(self, bad_svg: str) -> None:
        with pytest.raises(ValueError):
            export_service.normalize_svg(bad_svg)

    def test_sanitize_filename(self) -> None:
        assert export_service.sanitize_filename("流程图:Q1/计划*", ".svg") == "流程图_Q1_计划_.svg"
        sanitized_traversal = export_service.sanitize_filename("  ../../evil<name>.png ", ".png")
        assert "/" not in sanitized_traversal and "\\" not in sanitized_traversal
        assert sanitized_traversal.endswith(".png")
        assert export_service.sanitize_filename("", ".svg") == "ppt-asset.svg"
        assert export_service.sanitize_filename("diagram", "png") == "diagram.png"

    def test_save_svg_and_png_files(self, tmp_path: Path) -> None:
        svg_dest = tmp_path / "nested" / "flow"
        saved_svg = export_service.save_svg_file(svg_dest, "<svg><circle r='5'/></svg>")
        assert saved_svg.suffix == ".svg"
        assert saved_svg.exists()
        assert 'xmlns="http://www.w3.org/2000/svg"' in saved_svg.read_text(encoding="utf-8")

        png_dest = tmp_path / "nested" / "chart"
        saved_png = export_service.save_png_file(png_dest, _make_png_data_url())
        assert saved_png.suffix == ".png"
        assert saved_png.read_bytes().startswith(b"\x89PNG\r\n\x1a\n")


class TestClipboardWin:
    def test_png_bytes_to_dib_bytes_composites_transparency_on_white(self) -> None:
        png_bytes = _make_png_bytes(size=(2, 2), mode="RGBA", color=(0, 0, 255, 255))
        dib_bytes = clipboard_win.png_bytes_to_dib_bytes(png_bytes)

        # BITMAPINFOHEADER size is 40 bytes.
        header_size, width, height = struct.unpack("<Iii", dib_bytes[:12])
        assert header_size == 40
        assert (width, height) == (2, 2)

        # Reconstruct BMP file header to verify composited pixel values via Pillow.
        bmp_file_size = 14 + len(dib_bytes)
        bmp_header = struct.pack("<2sIHHI", b"BM", bmp_file_size, 0, 0, 54)
        with Image.open(BytesIO(bmp_header + dib_bytes)) as bmp:
            assert bmp.mode == "RGB"
            # (0, 0) was transparent alpha=0 -> composited onto pure white.
            assert bmp.getpixel((0, 0)) == (255, 255, 255)
            assert bmp.getpixel((1, 1)) == (0, 0, 255)

    def test_copy_png_data_url_to_clipboard_sets_png_and_dib(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        calls: list[tuple[str, object]] = []

        fake_win32 = SimpleNamespace(
            RegisterClipboardFormat=lambda fmt: 49999 if fmt == "PNG" else 0,
            OpenClipboard=lambda: calls.append(("OpenClipboard", None)),
            EmptyClipboard=lambda: calls.append(("EmptyClipboard", None)),
            SetClipboardData=lambda fmt, data: calls.append(("SetClipboardData", (fmt, data))),
            CloseClipboard=lambda: calls.append(("CloseClipboard", None)),
        )
        fake_con = SimpleNamespace(CF_DIB=8)

        monkeypatch.setattr(clipboard_win, "win32clipboard", fake_win32)
        monkeypatch.setattr(clipboard_win, "win32con", fake_con)
        monkeypatch.setattr(clipboard_win, "is_clipboard_supported", lambda: True)

        data_url = _make_png_data_url()
        expected_png = export_service.decode_png_data_url(data_url)

        clipboard_win.copy_png_data_url_to_clipboard(data_url)

        assert calls[0] == ("OpenClipboard", None)
        assert calls[1] == ("EmptyClipboard", None)
        assert calls[2][0] == "SetClipboardData"
        assert calls[2][1][0] == 49999
        assert calls[2][1][1] == expected_png
        assert calls[3][0] == "SetClipboardData"
        assert calls[3][1][0] == 8
        assert isinstance(calls[3][1][1], bytes)
        assert calls[4] == ("CloseClipboard", None)

    def test_clipboard_always_closes_on_error(self, monkeypatch: pytest.MonkeyPatch) -> None:
        closed = {"count": 0}

        def fail_set(*_args: object) -> None:
            raise OSError("clipboard write failed")

        fake_win32 = SimpleNamespace(
            RegisterClipboardFormat=lambda _fmt: 49999,
            OpenClipboard=lambda: None,
            EmptyClipboard=lambda: None,
            SetClipboardData=fail_set,
            CloseClipboard=lambda: closed.__setitem__("count", closed["count"] + 1),
        )
        fake_con = SimpleNamespace(CF_DIB=8)

        monkeypatch.setattr(clipboard_win, "win32clipboard", fake_win32)
        monkeypatch.setattr(clipboard_win, "win32con", fake_con)
        monkeypatch.setattr(clipboard_win, "is_clipboard_supported", lambda: True)

        with pytest.raises(OSError, match="clipboard write failed"):
            clipboard_win.copy_png_data_url_to_clipboard(_make_png_data_url())

        assert closed["count"] == 1


class TestBridgeAPI:
    def test_get_app_info(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setattr(bridge, "is_clipboard_supported", lambda: True)
        api = bridge.BridgeAPI()
        info = api.get_app_info()
        assert info["ok"] is True
        assert info["version"] == "1.0.0"
        assert info["clipboard_supported"] is True

    def test_save_svg_tuple_return_from_pywebview(self, tmp_path: Path) -> None:
        dest = tmp_path / "diagram.svg"
        mock_window = MagicMock()
        mock_window.create_file_dialog.return_value = (str(dest),)

        api = bridge.BridgeAPI(window=mock_window)
        result = api.save_svg("流程图", '<svg width="10" height="10"></svg>')

        assert result == {"ok": True, "path": str(dest.resolve())}
        assert dest.exists()
        assert 'xmlns="http://www.w3.org/2000/svg"' in dest.read_text(encoding="utf-8")

        args, kwargs = mock_window.create_file_dialog.call_args
        assert args[0] == webview.FileDialog.SAVE
        assert kwargs["save_filename"] == "流程图.svg"

    def test_save_svg_cancelled(self) -> None:
        mock_window = MagicMock()
        mock_window.create_file_dialog.return_value = None

        api = bridge.BridgeAPI(window=mock_window)
        result = api.save_svg("test", "<svg></svg>")
        assert result["ok"] is False
        assert result["cancelled"] is True

    def test_save_svg_invalid_markup_does_not_open_dialog(self) -> None:
        mock_window = MagicMock()
        api = bridge.BridgeAPI(window=mock_window)
        result = api.save_svg("bad", "not svg")

        assert result["ok"] is False
        assert result["cancelled"] is False
        mock_window.create_file_dialog.assert_not_called()

    def test_save_png_success_and_cancel(self, tmp_path: Path) -> None:
        dest = tmp_path / "export.png"
        mock_window = MagicMock()
        mock_window.create_file_dialog.return_value = (str(dest),)

        api = bridge.BridgeAPI(window=mock_window)
        result = api.save_png("chart", _make_png_data_url())
        assert result == {"ok": True, "path": str(dest.resolve())}
        assert dest.read_bytes().startswith(b"\x89PNG\r\n\x1a\n")

        mock_window.create_file_dialog.return_value = ()
        cancel_res = api.save_png("chart", _make_png_data_url())
        assert cancel_res["ok"] is False
        assert cancel_res["cancelled"] is True

    def test_copy_png_to_clipboard_success_and_error(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        captured: list[str] = []
        monkeypatch.setattr(bridge, "copy_png_data_url_to_clipboard", captured.append)

        api = bridge.BridgeAPI()
        data_url = _make_png_data_url()
        assert api.copy_png_to_clipboard(data_url) == {"ok": True}
        assert captured == [data_url]

        def raise_err(_url: str) -> None:
            raise RuntimeError("clipboard unavailable")

        monkeypatch.setattr(bridge, "copy_png_data_url_to_clipboard", raise_err)
        err_res = api.copy_png_to_clipboard(data_url)
        assert err_res == {"ok": False, "error": "clipboard unavailable"}

    def test_open_folder_selects_file_or_rejects_missing(
        self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        sample = tmp_path / "asset.svg"
        sample.write_text("<svg/>", encoding="utf-8")

        popen_calls: list[list[str]] = []
        monkeypatch.setattr(bridge.subprocess, "Popen", lambda cmd: popen_calls.append(cmd))
        monkeypatch.setattr(bridge.sys, "platform", "win32")

        api = bridge.BridgeAPI()
        res = api.open_folder(str(sample))
        assert res == {"ok": True}
        assert popen_calls == [["explorer", f"/select,{sample.resolve()}"]]

        missing = api.open_folder(str(tmp_path / "no_such_dir" / "missing.svg"))
        assert missing["ok"] is False


class TestMainEntry:
    def test_smoke_test_succeeds_when_index_present(
        self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        web_dir = tmp_path / "web"
        web_dir.mkdir()
        (web_dir / "index.html").write_text("<html></html>", encoding="utf-8")

        monkeypatch.setattr(sys, "_MEIPASS", str(tmp_path), raising=False)
        assert app_main.main(["--smoke-test"]) == 0

    def test_smoke_test_fails_when_index_missing(
        self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setattr(sys, "_MEIPASS", str(tmp_path), raising=False)
        assert app_main.main(["--smoke-test"]) == 1

    def test_launch_app_configures_pywebview_window(
        self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        web_dir = tmp_path / "web"
        web_dir.mkdir()
        index_file = web_dir / "index.html"
        index_file.write_text("<html></html>", encoding="utf-8")

        monkeypatch.setattr(sys, "_MEIPASS", str(tmp_path), raising=False)

        fake_window = object()
        create_calls: list[dict[str, object]] = []
        start_calls: list[dict[str, object]] = []

        def fake_create_window(**kwargs: object) -> object:
            create_calls.append(kwargs)
            return fake_window

        def fake_start(**kwargs: object) -> None:
            start_calls.append(kwargs)

        monkeypatch.setattr(app_main.webview, "create_window", fake_create_window)
        monkeypatch.setattr(app_main.webview, "start", fake_start)

        assert app_main.launch_app(debug=True) == 0
        assert len(create_calls) == 1
        assert create_calls[0]["title"] == "PPT灵感工坊 · 可视化素材生成器"
        assert create_calls[0]["width"] == 1400
        assert create_calls[0]["height"] == 880
        assert create_calls[0]["min_size"] == (1180, 760)
        assert create_calls[0]["url"] == str(index_file.resolve())
        js_api = create_calls[0]["js_api"]
        assert isinstance(js_api, bridge.BridgeAPI)
        assert js_api._window is fake_window
        assert start_calls == [{"http_server": True, "debug": True}]
