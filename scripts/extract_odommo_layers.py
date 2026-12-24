#!/usr/bin/env python3
"""
Extract and enhance razor-sharp, zero-bleed alpha-transparent parallax layers
from the user-supplied Odommo '71 artwork as compact WebP files for a full-scale
homepage centerpiece.

Enhancements applied (preserving authentic artwork fidelity):
  - Richer tonal separation & crisp woodcut contrast on the sculpture & pedestal
  - Subtle print-grade saturation lift & deep sapphire-to-sky harmony on the 4 bars
  - Clean white highlight protection on the plaque & freedom fighters
  - Seamless background continuity behind foreground layers during 3D parallax
"""

from __future__ import annotations

from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

SRC = Path("/home/alemran/.gemini/antigravity-cli/brain/458c5be5-eabd-43ff-a87d-406c89fd2b23/.user_uploaded/uploaded_media_1798124614806.jpg")
OUT = Path(__file__).resolve().parent.parent / "public" / "odommo"
OUT.mkdir(parents=True, exist_ok=True)


def save_webp_rgba(arr: np.ndarray, path: Path, quality: int = 92) -> None:
    Image.fromarray(arr.astype(np.uint8), mode="RGBA").save(path, "WEBP", quality=quality, method=6)
    print(f"  -> {path.name} ({path.stat().st_size / 1024:.1f} KB)")


def flood_from_outside(walkable: np.ndarray) -> np.ndarray:
    h, w = walkable.shape
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        if walkable[0, x] and not visited[0, x]:
            visited[0, x] = True; q.append((0, x))
        if walkable[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if walkable[y, 0] and not visited[y, 0]:
            visited[y, 0] = True; q.append((y, 0))
        if walkable[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True; q.append((y, w - 1))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and walkable[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    return visited


def point_in_poly(xx: np.ndarray, yy: np.ndarray, poly: list[tuple[float, float]]) -> np.ndarray:
    inside = np.zeros(xx.shape, dtype=bool)
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        cond = ((yi > yy) != (yj > yy)) & (xx < (xj - xi) * (yy - yi) / ((yj - yi) + 1e-9) + xi)
        inside ^= cond
        j = i
    return inside


def enhance_ink(rgb: np.ndarray) -> np.ndarray:
    """Deepen woodcut blacks and brighten white carved highlights for gallery-grade clarity."""
    pil = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), mode="RGB")
    pil = ImageEnhance.Contrast(pil).enhance(1.18)
    pil = ImageEnhance.Sharpness(pil).enhance(1.35)
    out = np.array(pil, dtype=np.float32)
    # Crush very dark greys slightly toward rich deep ink (#091422) without killing white highlights
    lum = 0.299 * out[:, :, 0] + 0.587 * out[:, :, 1] + 0.114 * out[:, :, 2]
    deep = lum < 55
    out[deep, 0] = np.clip(out[deep, 0] * 0.5 + 4, 0, 255)
    out[deep, 1] = np.clip(out[deep, 1] * 0.5 + 9, 0, 255)
    out[deep, 2] = np.clip(out[deep, 2] * 0.5 + 16, 0, 255)
    # Gently lift bright white highlights
    hi = lum > 228
    out[hi] = np.clip(out[hi] * 1.03, 0, 255)
    return out


def enhance_bars(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Give the 4 iconic vertical blue bars richer editorial color saturation & subtle vertical light falloff."""
    pil = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), mode="RGB")
    pil = ImageEnhance.Color(pil).enhance(1.16)
    pil = ImageEnhance.Contrast(pil).enhance(1.08)
    out = np.array(pil, dtype=np.float32)
    h = out.shape[0]
    # Subtle daylight sheen: slightly brighter at top, richer deep blue near horizon base
    y_norm = np.linspace(1.06, 0.90, h, dtype=np.float32)[:, None, None]
    out = np.where(alpha[:, :, None] > 0, np.clip(out * y_norm, 0, 255), out)
    return out


def main() -> None:
    img = Image.open(SRC).convert("RGB")
    w, h = img.size
    rgb = np.array(img, dtype=np.float32)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    yy, xx = np.mgrid[0:h, 0:w]

    # Enhanced faithful full poster copy for modal / campus page
    poster_enh = ImageEnhance.Contrast(img).enhance(1.10)
    poster_enh = ImageEnhance.Color(poster_enh).enhance(1.12)
    poster_enh = ImageEnhance.Sharpness(poster_enh).enhance(1.18)
    poster_enh.save(OUT / "full-poster.webp", "WEBP", quality=92, method=6)
    print(f"  -> full-poster.webp ({(OUT / 'full-poster.webp').stat().st_size / 1024:.1f} KB)")

    is_blue = (b - r > 22) & (lum < 245)
    is_neutral_ink = (lum < 140) & (np.abs(b - r) < 28) & (sat < 35)

    dark_rows = is_neutral_ink.sum(axis=1) > w * 0.65
    plinth_ys = np.where(dark_rows & (np.arange(h) > h * 0.85))[0]
    crop_bottom = int(plinth_ys.max()) + 6 if len(plinth_ys) else int(h * 0.925)

    band = is_blue[85:150, :].mean(axis=0) > 0.5
    bar_bounds: list[tuple[int, int]] = []
    in_b = False
    for x in range(w):
        if band[x] and not in_b:
            sx = x; in_b = True
        elif not band[x] and in_b:
            if x - sx > 60:
                bar_bounds.append((sx, x))
            in_b = False
    if in_b and w - sx > 60:
        bar_bounds.append((sx, w))

    bar_col = is_blue[:, bar_bounds[0][0] + 10:bar_bounds[0][1] - 10].mean(axis=1) > 0.35
    bar_top = int(np.where(bar_col)[0].min())
    bar_bot = int(h * 0.815)

    # 1) Enhanced 4 vertical blue bars
    bars_arr = np.zeros((crop_bottom, w, 4), dtype=np.uint8)
    bars_rgb_work = np.zeros((crop_bottom, w, 3), dtype=np.float32)
    bars_alpha_work = np.zeros((crop_bottom, w), dtype=np.uint8)
    for x0, x1 in bar_bounds:
        swatch_h = 68
        swatch = rgb[bar_top + 8:bar_top + 8 + swatch_h, x0 + 4:x1 - 4].copy()
        bar_h_px = bar_bot - bar_top
        bar_w_px = x1 - x0
        tiled = np.tile(swatch, (int(np.ceil(bar_h_px / swatch_h)) + 1, int(np.ceil(bar_w_px / swatch.shape[1])) + 1, 1))
        tiled = tiled[:bar_h_px, :bar_w_px]
        orig = rgb[bar_top:bar_bot, x0:x1]
        orig_is_blue = is_blue[bar_top:bar_bot, x0:x1]
        orig_clean_blue = orig_is_blue & ((b[bar_top:bar_bot, x0:x1] - r[bar_top:bar_bot, x0:x1]) > 38) & (lum[bar_top:bar_bot, x0:x1] < 228)
        out_rgb = np.where(orig_clean_blue[:, :, None], orig, tiled)
        bars_rgb_work[bar_top:bar_bot, x0:x1] = np.clip(out_rgb, 0, 255)
        bars_alpha_work[bar_top:bar_bot, x0:x1] = 255

    bars_enh = enhance_bars(bars_rgb_work, bars_alpha_work)
    bars_arr[:, :, :3] = np.clip(bars_enh, 0, 255)
    bars_arr[:, :, 3] = bars_alpha_work

    fade_start = bar_bot - 50
    for y in range(fade_start, bar_bot):
        a = int(255 * (bar_bot - y) / 50)
        bars_arr[y, :, 3] = np.minimum(bars_arr[y, :, 3], a)

    # Ink-enhanced master RGB
    ink_rgb = enhance_ink(rgb[:crop_bottom, :])

    # 2) Enhanced "JUST" distressed letters
    pole_cx = 579.0 + (yy - 340.0) * 0.205
    in_pole = (yy >= 334) & (yy <= 510) & (np.abs(xx - pole_cx) <= 10.5)
    letter_zone = (yy >= 145) & (yy <= 488) & (xx >= 110) & (xx <= 990) & (~in_pole)
    letters_mask = (letter_zone & is_neutral_ink & (lum < 115))[:crop_bottom, :]
    l_alpha = np.clip((145.0 - lum[:crop_bottom, :]) / 65.0, 0, 1) * 255.0
    letters_arr = np.zeros((crop_bottom, w, 4), dtype=np.uint8)
    letters_arr[:, :, :3] = np.where(letters_mask[:, :, None], ink_rgb, 0)
    letters_arr[:, :, 3] = np.where(letters_mask, np.clip(l_alpha, 0, 255), 0)

    # 3) Enhanced Odommo '71 sculpture + hexagonal brick pedestal
    sculp_poly = [
        (569, 336), (591, 336), (626, 495), (666, 615), (672, 690), (689, 882),
        (718, 895), (711, 965), (686, 982), (697, 1080), (722, 1225), (736, 1272),
        (366, 1272), (382, 1225), (406, 1080), (417, 982), (392, 960), (392, 892),
        (414, 875), (456, 745), (492, 640), (522, 545), (562, 505),
    ]
    in_sculp_poly = point_in_poly(xx[:crop_bottom, :], yy[:crop_bottom, :], sculp_poly)
    ext_bg_walkable = (~is_neutral_ink[:crop_bottom, :]) & (is_blue[:crop_bottom, :] | ((lum[:crop_bottom, :] > 225) & (sat[:crop_bottom, :] < 20)))
    outside_bg = flood_from_outside(ext_bg_walkable)
    sculp_mask = in_sculp_poly & (~outside_bg) & (b[:crop_bottom, :] - r[:crop_bottom, :] <= 20)

    sculp_arr = np.zeros((crop_bottom, w, 4), dtype=np.uint8)
    sculp_arr[:, :, :3] = np.where(sculp_mask[:, :, None], ink_rgb, 0)
    sculp_arr[:, :, 3] = np.where(sculp_mask, 255, 0)

    # 4) Enhanced flanking trees + circular plaza base
    lower_zone = yy[:crop_bottom, :] >= 940
    plaza_floor = yy[:crop_bottom, :] >= crop_bottom - 90
    trees_raw = (lower_zone | plaza_floor) & (~sculp_mask) & is_neutral_ink[:crop_bottom, :]
    trees_interior = (yy[:crop_bottom, :] >= crop_bottom - 88) & (~sculp_mask) & (~outside_bg)
    trees_mask = trees_raw | trees_interior
    trees_arr = np.zeros((crop_bottom, w, 4), dtype=np.uint8)
    trees_arr[:, :, :3] = np.where(trees_mask[:, :, None], ink_rgb, 0)
    trees_arr[:, :, 3] = np.where(trees_mask, 255, 0)

    save_webp_rgba(bars_arr, OUT / "layer-bars.webp", quality=90)
    save_webp_rgba(letters_arr, OUT / "layer-letters.webp", quality=93)
    save_webp_rgba(trees_arr, OUT / "layer-trees.webp", quality=91)
    save_webp_rgba(sculp_arr, OUT / "layer-sculpture.webp", quality=93)
    print("Enhanced Odommo '71 layers complete!")


if __name__ == "__main__":
    main()
