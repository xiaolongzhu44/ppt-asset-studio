from __future__ import annotations

import base64
import functools
import http.server
import os
import re
import socketserver
import struct
import threading
from pathlib import Path
from typing import Any

import pytest
from playwright.sync_api import Page, sync_playwright

PROJECT_ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = PROJECT_ROOT / "web"
DEFAULT_SCREENSHOT_DIR = Path(
    os.environ.get(
        "PPT_VERIFY_SCREENSHOT_DIR",
        r"C:\Users\longb\.gemini\antigravity\brain\27b3eb4b-9787-4f95-93ff-e53a18d194fb",
    )
)


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        pass


class _ReusableTCPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_static_server(directory: Path) -> tuple[_ReusableTCPServer, int]:
    handler = functools.partial(_QuietHandler, directory=str(directory))
    server = _ReusableTCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def inspect_rendered_svg(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const container = document.getElementById('svg-preview-container');
            if (!container) return { ok: false, reason: 'missing #svg-preview-container' };
            const svg = container.querySelector('svg');
            if (!svg) return { ok: false, reason: 'missing <svg> inside #svg-preview-container' };
            const rect = svg.getBoundingClientRect();
            const childCount = svg.children ? svg.children.length : 0;
            const viewBox = svg.getAttribute('viewBox') || '';
            const markup = svg.outerHTML || '';
            const badTokens = [];
            for (const el of [svg, ...svg.querySelectorAll('*')]) {
                for (const attr of el.attributes) {
                    const v = attr.value || '';
                    if (/\\bNaN\\b/i.test(v) || /\\bundefined\\b/i.test(v) || /\\bInfinity\\b/i.test(v)) {
                        badTokens.push(`${el.tagName}@${attr.name}=${v}`);
                    }
                }
            }
            return {
                ok: rect.width > 0 && rect.height > 0 && childCount > 0 && badTokens.length === 0,
                width: rect.width,
                height: rect.height,
                childCount,
                viewBox,
                badTokens,
                textContent: (svg.textContent || '').trim(),
                markupLength: markup.length,
            };
        }"""
    )


def parse_png_dimensions(data_url: str) -> tuple[int, int]:
    assert data_url.startswith("data:image/png;base64,"), "Expected PNG data URL"
    raw = base64.b64decode(data_url.split(",", 1)[1])
    assert raw[:8] == b"\x89PNG\r\n\x1a\n", "Invalid PNG magic bytes"
    assert raw[12:16] == b"IHDR", "Missing PNG IHDR chunk"
    width, height = struct.unpack(">II", raw[16:24])
    return width, height


def run_e2e_verification(screenshot_dir: Path = DEFAULT_SCREENSHOT_DIR) -> dict[str, Any]:
    assert WEB_DIR.joinpath("index.html").is_file(), f"Missing {WEB_DIR / 'index.html'}"
    screenshot_dir.mkdir(parents=True, exist_ok=True)

    server, port = start_static_server(WEB_DIR)
    url = f"http://127.0.0.1:{port}/index.html"

    console_errors: list[str] = []
    page_errors: list[str] = []
    screenshots: dict[str, Path] = {}

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1400, "height": 880}, device_scale_factor=1)
            page = context.new_page()

            page.on(
                "console",
                lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            page.goto(url, wait_until="networkidle")
            page.wait_for_function("() => window.__PPTStudioReady === true", timeout=10000)

            # Verify no horizontal scrollbar at 1400x880
            overflow = page.evaluate(
                "() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })"
            )
            assert overflow["sw"] <= overflow["cw"], f"Horizontal overflow detected: {overflow}"

            # 1. Verify all 3 category pills exist and test presets across all 3 categories
            expected_categories = [
                ("flowchart", "流程图与结构"),
                ("arrow", "箭头与标注"),
                ("chart", "数据图表"),
            ]
            verified_presets: list[str] = []
            for cat_id, cat_name in expected_categories:
                pill = page.locator(f'#top-category-pills .cat-pill[data-category="{cat_id}"]')
                assert pill.count() == 1, f"Missing category pill {cat_id}"
                assert cat_name in pill.inner_text(), f"Unexpected label for {cat_id}: {pill.inner_text()}"
                pill.click()

                # Filter sidebar to this category so all its presets are visible
                sidebar_tab = page.locator(f'#sidebar-category-tabs .sidebar-tab[data-category="{cat_id}"]')
                sidebar_tab.click()

                cards = page.locator(f'#preset-list .preset-card[data-category="{cat_id}"]')
                count = cards.count()
                assert count >= 6, f"Expected >=6 presets for {cat_id}, got {count}"

                for idx in range(count):
                    card = cards.nth(idx)
                    preset_id = card.get_attribute("data-preset-id") or f"{cat_id}-{idx}"
                    card.click()
                    page.wait_for_timeout(60)
                    info = inspect_rendered_svg(page)
                    assert info["ok"], f"Preset {preset_id} failed SVG check: {info}"
                    verified_presets.append(preset_id)

            # Reset filter to All
            page.locator('#sidebar-category-tabs .sidebar-tab[data-category="all"]').click()

            # 2. Interactive Editing & Screenshot (a): Flowchart Studio View
            page.locator('#top-category-pills .cat-pill[data-category="flowchart"]').click()
            first_flow_card = page.locator('#preset-list .preset-card[data-category="flowchart"]').first
            first_flow_card.click()
            page.wait_for_timeout(120)

            title_input = page.locator('#inspector-body input[data-field="title"]')
            title_input.fill("2026 Q4 核心产品路线图")
            first_node_label = page.locator('#flowchart-nodes-list .node-card[data-node-index="0"] input[data-node-field="label"]')
            first_node_label.fill("需求洞察")
            before_nodes = page.locator('#flowchart-nodes-list .node-card').count()
            page.locator("#btn-add-node").click()
            after_nodes = page.locator('#flowchart-nodes-list .node-card').count()
            assert after_nodes == before_nodes + 1, f"Expected node count {before_nodes + 1}, got {after_nodes}"

            flow_svg_info = inspect_rendered_svg(page)
            assert flow_svg_info["ok"], f"Flowchart edit SVG check failed: {flow_svg_info}"
            assert "2026 Q4 核心产品路线图" in flow_svg_info["textContent"], "Edited flowchart title missing in SVG"
            assert "需求洞察" in flow_svg_info["textContent"], "Edited node label missing in SVG"
            assert f"新增步骤 {after_nodes}" in flow_svg_info["textContent"], "Added node missing in SVG"

            flow_shot = screenshot_dir / "01_flowchart_studio.png"
            page.screenshot(path=str(flow_shot), full_page=False)
            screenshots["flowchart"] = flow_shot

            # 3. Interactive Editing & Screenshot (b): Arrow/Callout Studio View
            page.locator('#top-category-pills .cat-pill[data-category="arrow"]').click()
            first_arrow_card = page.locator('#preset-list .preset-card[data-category="arrow"]').first
            first_arrow_card.click()
            page.wait_for_timeout(120)

            arrow_label = page.locator('#inspector-body input[data-field="label"]')
            arrow_label.fill("增长引擎加速")
            curvature_slider = page.locator('#inspector-body input[data-field="curvature"]')
            curvature_slider.evaluate(
                """(el) => {
                    el.value = '68';
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                }"""
            )
            page.wait_for_timeout(80)

            arrow_svg_info = inspect_rendered_svg(page)
            assert arrow_svg_info["ok"], f"Arrow edit SVG check failed: {arrow_svg_info}"
            assert "增长引擎加速" in arrow_svg_info["textContent"], "Edited arrow label missing in SVG"

            arrow_shot = screenshot_dir / "02_arrow_studio.png"
            page.screenshot(path=str(arrow_shot), full_page=False)
            screenshots["arrow"] = arrow_shot

            # 4. Interactive Editing & Screenshot (c): Chart Studio View + Customized Theme
            page.locator('#top-category-pills .cat-pill[data-category="chart"]').click()
            first_chart_card = page.locator('#preset-list .preset-card[data-category="chart"]').first
            first_chart_card.click()
            page.wait_for_timeout(120)

            before_rows = page.locator("#chart-data-list .data-row-card").count()
            page.locator("#btn-add-data-row").click()
            after_rows = page.locator("#chart-data-list .data-row-card").count()
            assert after_rows == before_rows + 1, f"Expected chart rows {before_rows + 1}, got {after_rows}"

            new_row_label = page.locator(
                f'#chart-data-list .data-row-card[data-row-index="{after_rows - 1}"] input[data-row-field="label"]'
            )
            new_row_label.fill("Q5 冲刺预测")

            # Switch theme swatch to violet_pro and apply custom primary color
            page.locator('#theme-swatches-grid .theme-swatch-btn[data-theme-id="violet_pro"]').click()
            page.wait_for_timeout(80)
            page.locator("#input-custom-primary").evaluate(
                """(el) => {
                    el.value = '#7c3aed';
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                }"""
            )
            page.wait_for_timeout(80)

            # Toggle transparentBg and verify status + frame class update in both directions
            bg_toggle = page.locator('#inspector-body input[data-field="transparentBg"]')
            initial_transparent = bg_toggle.is_checked()
            if initial_transparent:
                bg_toggle.uncheck()
            else:
                bg_toggle.check()
            page.wait_for_timeout(80)

            expected_mode = "带底色卡片" if initial_transparent else "透明背景"
            assert page.locator("#status-bg-mode").inner_text().strip() == expected_mode
            has_card_cls = page.locator("#svg-preview-frame").evaluate(
                "el => el.classList.contains('has-card-backdrop')"
            )
            assert has_card_cls == initial_transparent, "Unexpected .has-card-backdrop state after toggle"

            chart_svg_info = inspect_rendered_svg(page)
            assert chart_svg_info["ok"], f"Chart edit SVG check failed: {chart_svg_info}"
            assert "Q5 冲刺预测" in chart_svg_info["textContent"], "Added chart row label missing in SVG"

            chart_shot = screenshot_dir / "03_chart_custom_theme.png"
            page.screenshot(path=str(chart_shot), full_page=False)
            screenshots["chart"] = chart_shot

            # Toggle transparentBg back to verify reverse transition
            if initial_transparent:
                bg_toggle.check()
            else:
                bg_toggle.uncheck()
            page.wait_for_timeout(80)
            reverse_mode = "透明背景" if initial_transparent else "带底色卡片"
            assert page.locator("#status-bg-mode").inner_text().strip() == reverse_mode

            # 5. Verify export_client.svgToPngDataUrl produces valid PNG with expected 2x dimensions
            export_res = page.evaluate(
                """async () => {
                    const svgEl = document.querySelector('#svg-preview-container svg');
                    const vb = (svgEl.getAttribute('viewBox') || '0 0 960 540').trim().split(/[\\s,]+/).map(Number);
                    const w = vb[2] || 960;
                    const h = vb[3] || 540;
                    const dataUrl = await window.export_client.svgToPngDataUrl(svgEl.outerHTML, w, h, 2);
                    return { w, h, dataUrl };
                }"""
            )
            png_w, png_h = parse_png_dimensions(export_res["dataUrl"])
            assert png_w == round(export_res["w"] * 2), f"Unexpected PNG width {png_w} vs {export_res['w'] * 2}"
            assert png_h == round(export_res["h"] * 2), f"Unexpected PNG height {png_h} vs {export_res['h'] * 2}"

            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    assert not console_errors, f"Console errors detected: {console_errors}"
    assert not page_errors, f"Page errors detected: {page_errors}"

    return {
        "verified_presets": verified_presets,
        "screenshots": {k: str(v) for k, v in screenshots.items()},
        "png_export_dimensions": (png_w, png_h),
        "console_errors": console_errors,
        "page_errors": page_errors,
    }


def test_ui_end_to_end() -> None:
    result = run_e2e_verification()
    assert len(result["verified_presets"]) >= 18
    assert result["png_export_dimensions"][0] > 0
    assert result["png_export_dimensions"][1] > 0


if __name__ == "__main__":
    summary = run_e2e_verification()
    print("E2E_VERIFICATION_OK", summary)
