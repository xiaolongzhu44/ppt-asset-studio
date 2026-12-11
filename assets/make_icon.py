"""Generate multi-resolution Windows icon (assets/icon.ico) for PPT 灵感工坊."""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw

ICON_SIZES = [16, 32, 48, 64, 128, 256]


def _lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def _lerp_color(c1: tuple[int, int, int], c2: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return (
        int(round(_lerp(c1[0], c2[0], t))),
        int(round(_lerp(c1[1], c2[1], t))),
        int(round(_lerp(c1[2], c2[2], t))),
    )


def _create_gradient_card(size: int) -> Image.Image:
    """Create a diagonal blue-indigo-violet gradient background masked to a rounded square."""
    # Multi-stop gradient: #2563EB -> #4F46E5 -> #7C3AED
    c_start = (37, 99, 235)
    c_mid = (79, 70, 229)
    c_end = (124, 58, 237)

    grad = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = grad.load()
    denom = max(1, 2 * (size - 1))
    for y in range(size):
        for x in range(size):
            t = (x + y) / denom
            if t < 0.5:
                rgb = _lerp_color(c_start, c_mid, t * 2.0)
            else:
                rgb = _lerp_color(c_mid, c_end, (t - 0.5) * 2.0)
            px[x, y] = (*rgb, 255)

    # Subtle radial glow in top-right corner for depth
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gpx = glow.load()
    cx, cy = size * 0.78, size * 0.22
    max_r = size * 0.65
    for y in range(size):
        for x in range(size):
            d = math.hypot(x - cx, y - cy)
            if d < max_r:
                alpha = int(55 * (1.0 - d / max_r) ** 2)
                gpx[x, y] = (165, 243, 252, alpha)
    grad = Image.alpha_composite(grad, glow)

    # Rounded square mask
    margin = int(round(size * 0.06))
    radius = int(round(size * 0.22))
    mask = Image.new("L", (size, size), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle(
        [margin, margin, size - margin - 1, size - margin - 1],
        radius=radius,
        fill=255,
    )

    card = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    card.paste(grad, (0, 0), mask)

    # Crisp subtle inner border highlight
    border_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(border_layer)
    stroke_w = max(2, int(round(size * 0.014)))
    bdraw.rounded_rectangle(
        [margin + stroke_w // 2, margin + stroke_w // 2, size - margin - 1 - stroke_w // 2, size - margin - 1 - stroke_w // 2],
        radius=max(2, radius - stroke_w // 2),
        outline=(255, 255, 255, 72),
        width=stroke_w,
    )
    card = Image.alpha_composite(card, border_layer)
    return card


def render_icon_master(size: int = 1024) -> Image.Image:
    """Render a crisp 1024x1024 master icon with a geometric PPT flowchart & arrow motif."""
    img = _create_gradient_card(size)
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    s = size / 1024.0

    # Soft shadow layer behind foreground shapes
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)

    def draw_motif(d: ImageDraw.ImageDraw, dx: float, dy: float, is_shadow: bool) -> None:
        white = (15, 23, 42, 65) if is_shadow else (255, 255, 255, 248)
        soft_fill = (15, 23, 42, 45) if is_shadow else (224, 231, 255, 235)
        accent_cyan = (15, 23, 42, 55) if is_shadow else (103, 232, 249, 255)
        line_color = (15, 23, 42, 55) if is_shadow else (224, 242, 254, 230)

        # Left column: two geometric flowchart node cards
        node_x0, node_x1 = 195 * s + dx, 445 * s + dx
        top_y0, top_y1 = 240 * s + dy, 430 * s + dy
        bot_y0, bot_y1 = 560 * s + dy, 750 * s + dy
        node_r = 46 * s

        d.rounded_rectangle([node_x0, top_y0, node_x1, top_y1], radius=node_r, fill=white)
        d.rounded_rectangle([node_x0, bot_y0, node_x1, bot_y1], radius=node_r, fill=soft_fill)

        # Inner accent bars inside the top flowchart node (slide/card feel)
        bar_pad_x = 40 * s
        d.rounded_rectangle(
            [node_x0 + bar_pad_x, top_y0 + 52 * s, node_x1 - bar_pad_x, top_y0 + 84 * s],
            radius=16 * s,
            fill=(79, 70, 229, 210) if not is_shadow else white,
        )
        d.rounded_rectangle(
            [node_x0 + bar_pad_x, top_y0 + 108 * s, node_x1 - 78 * s, top_y0 + 136 * s],
            radius=14 * s,
            fill=(99, 102, 241, 145) if not is_shadow else white,
        )

        # Inner pill inside bottom node
        d.rounded_rectangle(
            [node_x0 + bar_pad_x, bot_y0 + 68 * s, node_x1 - 56 * s, bot_y0 + 116 * s],
            radius=22 * s,
            fill=(124, 58, 237, 175) if not is_shadow else white,
        )

        # Connector lines from left nodes to right hub/arrow
        lw = max(2, int(round(36 * s)))
        mid_x = 525 * s + dx
        top_cy = (top_y0 + top_y1) * 0.5
        bot_cy = (bot_y0 + bot_y1) * 0.5
        target_cy = 495 * s + dy

        # Upper branch
        d.line([(node_x1 - 6 * s, top_cy), (mid_x, top_cy), (mid_x, target_cy), (608 * s + dx, target_cy)], fill=line_color, width=lw, joint="curve")
        # Lower branch
        d.line([(node_x1 - 6 * s, bot_cy), (mid_x, bot_cy), (mid_x, target_cy)], fill=line_color, width=lw, joint="curve")
        # Rounded joint dots at elbow turns
        dot_r = lw * 0.5
        for jx, jy in [(mid_x, top_cy), (mid_x, bot_cy), (mid_x, target_cy)]:
            d.ellipse([jx - dot_r, jy - dot_r, jx + dot_r, jy + dot_r], fill=line_color)

        # Right side: bold forward/upward geometric PPT arrow / diamond-head node
        # Shaft + sleek stealth arrowhead pointing right-upwards
        arrow_pts = [
            (580 * s + dx, 442 * s + dy),
            (695 * s + dx, 442 * s + dy),
            (695 * s + dx, 345 * s + dy),
            (855 * s + dx, 495 * s + dy),
            (695 * s + dx, 645 * s + dy),
            (695 * s + dx, 548 * s + dy),
            (580 * s + dx, 548 * s + dy),
        ]
        d.polygon(arrow_pts, fill=accent_cyan)

        # Accent sparkle / rising diamond badge at top-right of arrow
        sp_cx, sp_cy = 778 * s + dx, 295 * s + dy
        sp_r = 56 * s
        sparkle_pts = [
            (sp_cx, sp_cy - sp_r),
            (sp_cx + sp_r * 0.34, sp_cy - sp_r * 0.34),
            (sp_cx + sp_r, sp_cy),
            (sp_cx + sp_r * 0.34, sp_cy + sp_r * 0.34),
            (sp_cx, sp_cy + sp_r),
            (sp_cx - sp_r * 0.34, sp_cy + sp_r * 0.34),
            (sp_cx - sp_r, sp_cy),
            (sp_cx - sp_r * 0.34, sp_cy - sp_r * 0.34),
        ]
        d.polygon(sparkle_pts, fill=white)

    draw_motif(sdraw, 0, 18 * s, is_shadow=True)
    draw_motif(draw, 0, 0, is_shadow=False)

    img = Image.alpha_composite(img, shadow)
    img = Image.alpha_composite(img, overlay)
    return img


def generate_icon(output_path: Path) -> Path:
    """Generate multi-size .ico file at output_path."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    master = render_icon_master(1024)
    # Save master ICO containing all required Windows resolutions
    master.save(
        output_path,
        format="ICO",
        sizes=[(sz, sz) for sz in ICON_SIZES],
    )
    return output_path


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parent.parent
    ico_path = project_root / "assets" / "icon.ico"
    generate_icon(ico_path)
    with Image.open(ico_path) as ico:
        print(f"Generated {ico_path} ({ico_path.stat().st_size} bytes), sizes={ico.info.get('sizes')}")
