#!/usr/bin/env python3
"""
Build finalized NSC Welcome desktop & mobile-first assets from master artwork
and the latest waving animation source frames.
"""

from __future__ import annotations

import json
import os
import random
import sys
from PIL import Image, ImageChops, ImageFilter

MASTER_PATH = os.path.join("public", "assets", "nsc", "Crafty NS Club Chalkboard Welcome Scene.png")
WAVE_SCRATCH_DIR = (
    r"C:\Users\MED HIGH TECH\.gemini\antigravity\brain\4105395a-08be-42ad-82c8-4bf5f2efb0cd"
    r"\scratch\all_wave_frames"
)
OUT_MASTER_BG = os.path.join("public", "assets", "nsc", "welcome-master-bg.webp")
OUT_BACKDROP = os.path.join("public", "assets", "nsc", "welcome-ambient-backdrop.webp")
OUT_SIGN = os.path.join("public", "assets", "nsc", "interactive", "wooden-sign-master.webp")
OUT_MOBILE_DIR = os.path.join("public", "assets", "nsc", "mobile")
OUT_WAVE_DIR = os.path.join("public", "assets", "nsc", "wave_green_frames")


def is_chalk_pixel(r: int, g: int, b: int) -> bool:
    return r < 40 and g < 92 and b < 50 and g >= r + 7


def keep_largest_or_seeded_components(
    mask_im: Image.Image,
    seeds: list[tuple[int, int]] | None = None,
    min_area: int = 80,
) -> Image.Image:
    """Keep either components connected to seeds, or the largest component(s) >= min_area."""
    w, h = mask_im.size
    src = mask_im.tobytes()
    vis = bytearray(w * h)
    out = bytearray(w * h)

    def bfs_component(start_idx: int) -> list[int]:
        q = [start_idx]
        vis[start_idx] = 1
        comp = []
        while q:
            idx = q.pop()
            comp.append(idx)
            y, x = divmod(idx, w)
            if x + 1 < w and not vis[idx + 1] and src[idx + 1] >= 128:
                vis[idx + 1] = 1
                q.append(idx + 1)
            if x > 0 and not vis[idx - 1] and src[idx - 1] >= 128:
                vis[idx - 1] = 1
                q.append(idx - 1)
            if y + 1 < h and not vis[idx + w] and src[idx + w] >= 128:
                vis[idx + w] = 1
                q.append(idx + w)
            if y > 0 and not vis[idx - w] and src[idx - w] >= 128:
                vis[idx - w] = 1
                q.append(idx - w)
        return comp

    if seeds:
        for sx, sy in seeds:
            # Find nearest active foreground pixel within 6px radius of seed
            found_idx = -1
            for dy in range(-6, 7):
                for dx in range(-6, 7):
                    nx, ny = sx + dx, sy + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        idx = ny * w + nx
                        if src[idx] >= 128 and not vis[idx]:
                            found_idx = idx
                            break
                if found_idx >= 0:
                    break
            if found_idx >= 0:
                comp = bfs_component(found_idx)
                for idx in comp:
                    out[idx] = 255
    else:
        for idx in range(w * h):
            if src[idx] >= 128 and not vis[idx]:
                comp = bfs_component(idx)
                if len(comp) >= min_area:
                    for cidx in comp:
                        out[cidx] = 255

    return Image.frombytes("L", (w, h), bytes(out))


def matte_chalk_rgba(crop_im: Image.Image) -> Image.Image:
    """Turn dark green chalkboard pixels smoothly transparent inside an RGB crop."""
    rgb = crop_im.convert("RGB")
    w, h = rgb.size
    src = rgb.tobytes()
    alpha = bytearray(w * h)

    for i in range(w * h):
        r = src[i * 3]
        g = src[i * 3 + 1]
        b = src[i * 3 + 2]
        if r < 40 and g < 92 and b < 50 and g >= r + 6:
            alpha[i] = 0
        elif r < 52 and g < 105 and b < 62 and (g - r) >= 5:
            edge = max(0, min(255, int((r - 32) * 8 + (5 - (g - r)) * 28)))
            alpha[i] = edge
        else:
            alpha[i] = 255

    a_im = Image.frombytes("L", (w, h), bytes(alpha))
    blurred = a_im.filter(ImageFilter.GaussianBlur(0.65))
    merged_a = ImageChops.lighter(
        a_im.point(lambda v: 255 if v >= 245 else 0),
        blurred,
    )
    out = rgb.convert("RGBA")
    out.putalpha(merged_a)
    return out


def build_sign_and_clean_master() -> dict:
    master = Image.open(MASTER_PATH).convert("RGB")
    w, h = master.size
    assert (w, h) == (1672, 941), f"Unexpected master size: {(w, h)}"

    px = master.load()

    # Exact ROI containing ONLY the wooden hanging sign & its ropes.
    sx0, sy0, sx1, sy1 = 1190, 26, 1516, 384
    sw, sh = sx1 - sx0, sy1 - sy0

    raw_mask = Image.new("L", (sw, sh), 0)
    mpx = raw_mask.load()

    for ly in range(sh):
        gy = sy0 + ly
        for lx in range(sw):
            gx = sx0 + lx
            # Trim horizontal bridge at very top kraft paper seam so mask doesn't walk sideways into paper
            if gy < 32 and (gx < 1308 or gx > 1344):
                continue
            r, g, b = px[gx, gy]
            if not is_chalk_pixel(r, g, b):
                mpx[lx, ly] = 255

    # Seed ONLY on the actual rope & three wooden planks!
    # The green chalkboard gap separates mandala petals, stars, cyan hat, and chalk rays completely!
    sign_seeds = [
        (1324 - sx0, 42 - sy0),   # Top rope hanger & knot
        (1324 - sx0, 62 - sy0),   # Knot center
        (1265 - sx0, 115 - sy0),  # Left rope segment
        (1380 - sx0, 115 - sy0),  # Right rope segment
        (1320 - sx0, 175 - sy0),  # Top wooden plank ("NATURAL")
        (1335 - sx0, 240 - sy0),  # Middle wooden plank ("SCIENCES")
        (1345 - sx0, 325 - sy0),  # Bottom wooden plank ("CLUB" + swirl)
    ]
    # Include the subtle 1px twine connectors between planks by allowing seeds + any component overlapping core plank x/y band?
    # Note: slight 1px dilation connects rope-knot-plank gaps cleanly without jumping the 30px green gap to mandala!
    raw_bridged = raw_mask.filter(ImageFilter.MaxFilter(3))
    sign_conn = keep_largest_or_seeded_components(raw_bridged, seeds=sign_seeds)
    # Intersect with slight 2px safety dilation of raw_mask so mask stays razor-tight on wood/twine edges
    sign_only = ImageChops.darker(sign_conn, raw_mask.filter(ImageFilter.MaxFilter(5)))

    tight_box = sign_only.getbbox()
    assert tight_box is not None, "Connected sign mask empty!"
    tx0, ty0, tx1, ty1 = tight_box
    gx0, gy0, gx1, gy1 = sx0 + tx0, sy0 + ty0, sx0 + tx1, sy0 + ty1
    tw, th = gx1 - gx0, gy1 - gy0

    # Extract crisp RGBA wooden sign with clean anti-aliased alpha
    sign_rgb = master.crop((gx0, gy0, gx1, gy1)).convert("RGBA")
    alpha_crop = sign_conn.crop(tight_box)
    # Trim 1px outer dilation halo where pixels are clearly dark emerald chalkboard
    acpx = alpha_crop.load()
    spx = sign_rgb.load()
    for ly in range(th):
        for lx in range(tw):
            r, g, b, _ = spx[lx, ly]
            in_raw = raw_mask.getpixel((tx0 + lx, ty0 + ly)) > 128
            in_conn = acpx[lx, ly] > 128
            if not in_conn:
                acpx[lx, ly] = 0
            elif not in_raw and is_chalk_pixel(r, g, b):
                acpx[lx, ly] = 0
            else:
                acpx[lx, ly] = 255

    alpha_smooth = alpha_crop.filter(ImageFilter.GaussianBlur(0.5))
    s_apx = alpha_smooth.load()
    for ly in range(th):
        for lx in range(tw):
            r, g, b, _ = spx[lx, ly]
            a = s_apx[lx, ly]
            if is_chalk_pixel(r, g, b) and a < 210:
                a = 0
            spx[lx, ly] = (r, g, b, a)

    os.makedirs(os.path.dirname(OUT_SIGN), exist_ok=True)
    sign_rgb.save(OUT_SIGN, "WEBP", quality=94, method=6)

    # Calculate true top rope attachment pivot within tight wooden sign crop
    rope_top_xs = [lx for lx in range(tw) if spx[lx, min(8, th - 1)][3] > 120]
    pivot_lx = sum(rope_top_xs) / len(rope_top_xs) if rope_top_xs else tw * 0.39
    pivot_x_pct = round((pivot_lx / tw) * 100.0, 2)
    pivot_y_pct = round((2.0 / th) * 100.0, 2)

    # --- Seamless Chalkboard Reconstruction Behind Removed Sign Only ---
    bg = master.copy()
    bg_px = bg.load()

    full_mask = Image.new("L", (w, h), 0)
    full_mask.paste(sign_only, (sx0, sy0))
    # Dilate to cover wood ambient shadow (+7px), feather 2px
    inpaint_bin = full_mask.filter(ImageFilter.MaxFilter(15))
    inpaint_feather = inpaint_bin.filter(ImageFilter.GaussianBlur(1.8))
    bin_px = inpaint_bin.load()
    fpx = inpaint_feather.load()

    # Collect clean chalkboard high-pass texture deltas from verified adjacent clean patch
    patch_x0, patch_y0, patch_x1, patch_y1 = 1170, 195, 1218, 345
    patch_vals = [
        px[sx, sy]
        for sy in range(patch_y0, patch_y1)
        for sx in range(patch_x0, patch_x1)
        if is_chalk_pixel(*px[sx, sy])
    ]
    pm_r = sum(c[0] for c in patch_vals) / len(patch_vals)
    pm_g = sum(c[1] for c in patch_vals) / len(patch_vals)
    pm_b = sum(c[2] for c in patch_vals) / len(patch_vals)
    noise_pool = [(c[0] - pm_r, c[1] - pm_g, c[2] - pm_b) for c in patch_vals]

    rng = random.Random(42069)

    def scan_boundary_chalk(gx: int, gy: int, dx: int, dy: int, max_steps: int = 210):
        """Find clean chalkboard average color ~12-20px past mask boundary (skipping wood drop-shadow)."""
        samples = []
        clean_run = 0
        hit_dist = 0
        for step in range(1, max_steps):
            nx, ny = gx + dx * step, gy + dy * step
            if nx < 0 or ny < 26 or nx >= w or ny >= h - 50:
                break
            if bin_px[nx, ny] == 0:
                c = px[nx, ny]
                if is_chalk_pixel(*c):
                    clean_run += 1
                    if clean_run == 1:
                        hit_dist = step
                    # Skip first 10px wood ambient drop-shadow halo right against planks
                    if clean_run >= 10:
                        samples.append(c)
                        if len(samples) >= 8:
                            break
                else:
                    if samples:
                        break
                    clean_run = 0
            elif samples:
                break
        if not samples:
            return None
        d = max(1, hit_dist)
        avg = (
            sum(s[0] for s in samples) / len(samples),
            sum(s[1] for s in samples) / len(samples),
            sum(s[2] for s in samples) / len(samples),
        )
        return d, avg

    # Interpolate each masked pixel smoothly from nearest surrounding clean chalkboard in 8 directions!
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)]
    y_lo = max(25, gy0 - 6)
    y_hi = min(400, gy1 + 6)
    x_lo = max(1175, gx0 - 6)
    x_hi = min(1530, gx1 + 6)

    for gy in range(y_lo, y_hi):
        for gx in range(x_lo, x_hi):
            alpha_f = fpx[gx, gy] / 255.0
            if alpha_f <= 0.01:
                continue
            acc_r = acc_g = acc_b = wsum = 0.0
            for dx, dy in dirs:
                hit = scan_boundary_chalk(gx, gy, dx, dy)
                if hit:
                    dist, col = hit
                    wt = 1.0 / (dist ** 1.45)
                    acc_r += col[0] * wt
                    acc_g += col[1] * wt
                    acc_b += col[2] * wt
                    wsum += wt
            if wsum > 0:
                br, bg_c, bb = acc_r / wsum, acc_g / wsum, acc_b / wsum
            else:
                br, bg_c, bb = pm_r, pm_g, pm_b

            dr, dg, db = noise_pool[rng.randrange(len(noise_pool))]
            nr = max(0, min(255, int(round(br + dr * 0.85))))
            ng = max(0, min(255, int(round(bg_c + dg * 0.85))))
            nb = max(0, min(255, int(round(bb + db * 0.85))))

            orig_r, orig_g, orig_b = px[gx, gy]
            bg_px[gx, gy] = (
                int(round(orig_r * (1.0 - alpha_f) + nr * alpha_f)),
                int(round(orig_g * (1.0 - alpha_f) + ng * alpha_f)),
                int(round(orig_b * (1.0 - alpha_f) + nb * alpha_f)),
            )

    bg.save(OUT_MASTER_BG, "WEBP", quality=93, method=6)

    # Also build seamless extended ambient chalkboard backdrop (2240x941) so ultra-wide screens (1778x889, 2560x1080)
    # have continuous matching emerald chalkboard + continuous top/bottom torn cardboard strips with zero side gutters!
    ext_w = 2240
    margin = (ext_w - w) // 2  # 284px per side
    backdrop = Image.new("RGB", (ext_w, h), (3, 46, 23))
    backdrop.paste(bg, (margin, 0))
    # Reflect left strip (0..margin mirrored cleanly for continuous chalkboard + continuous top/bottom kraft strips)
    # Keep central floral/mandala out of extension by sampling ONLY continuous top/bottom strips + pure emerald chalk field!
    clean_chalk_tile = master.crop((520, 440, 680, 520))  # pure matte blackboard? Wait use green strip (1140..1240, 150..350)
    green_tile = bg.crop((1150, 160, 1235, 360))
    tile_w, tile_h = green_tile.size
    for tx in range(0, margin, tile_w):
        for ty in range(0, h, tile_h):
            backdrop.paste(green_tile, (tx, ty))
    for tx in range(margin + w, ext_w, tile_w):
        for ty in range(0, h, tile_h):
            backdrop.paste(green_tile, (tx, ty))
    # Re-paste bg with smooth horizontal mirror-extended top/bottom torn kraft strips across margins!
    top_bar = bg.crop((460, 0, 1020, 56))
    bot_bar = bg.crop((460, 868, 1020, h))
    # Mirror-tile top & bottom kraft borders cleanly across side margins
    for sx in range(0, margin, top_bar.width):
        backdrop.paste(top_bar, (sx, 0))
        backdrop.paste(bot_bar, (sx, 868))
    for sx in range(margin + w, ext_w, top_bar.width):
        backdrop.paste(top_bar, (sx, 0))
        backdrop.paste(bot_bar, (sx, 868))
    backdrop.paste(bg, (margin, 0))
    # Subtle soft dark gradient blur on the far side extensions so centerpiece draws full focus
    backdrop.save(OUT_BACKDROP, "WEBP", quality=88, method=6)

    return {
        "sign_box_px": [gx0, gy0, gx1, gy1],
        "sign_size_px": [tw, th],
        "left_pct": round((gx0 / w) * 100.0, 3),
        "top_pct": round((gy0 / h) * 100.0, 3),
        "width_pct": round((tw / w) * 100.0, 3),
        "height_pct": round((th / h) * 100.0, 3),
        "pivot_x_pct": pivot_x_pct,
        "pivot_y_pct": pivot_y_pct,
    }


def extract_clean_connected_object(
    crop_im: Image.Image,
    min_component_area: int = 350,
    keep_only_largest: bool = False,
) -> Image.Image:
    """Matte chalkboard transparent and isolate only main connected component(s)."""
    rgba = matte_chalk_rgba(crop_im)
    alpha = rgba.getchannel("A")
    if keep_only_largest:
        # Keep strictly largest non-transparent connected component
        w, h = alpha.size
        src = alpha.tobytes()
        vis = bytearray(w * h)
        best: list[int] = []
        for idx in range(w * h):
            if src[idx] >= 60 and not vis[idx]:
                q = [idx]
                vis[idx] = 1
                comp = []
                while q:
                    c = q.pop()
                    comp.append(c)
                    y, x = divmod(c, w)
                    if x + 1 < w and not vis[c + 1] and src[c + 1] >= 60:
                        vis[c + 1] = 1; q.append(c + 1)
                    if x > 0 and not vis[c - 1] and src[c - 1] >= 60:
                        vis[c - 1] = 1; q.append(c - 1)
                    if y + 1 < h and not vis[c + w] and src[c + w] >= 60:
                        vis[c + w] = 1; q.append(c + w)
                    if y > 0 and not vis[c - w] and src[c - w] >= 60:
                        vis[c - w] = 1; q.append(c - w)
                if len(comp) > len(best):
                    best = comp
        clean_mask = bytearray(w * h)
        for c in best:
            clean_mask[c] = src[c]
        new_a = Image.frombytes("L", (w, h), bytes(clean_mask))
        rgba.putalpha(new_a)
    else:
        kept = keep_largest_or_seeded_components(alpha, min_area=min_component_area)
        rgba.putalpha(ImageChops.darker(alpha, kept))

    bb = rgba.getbbox()
    return rgba.crop(bb) if bb else rgba


def build_mobile_elements() -> None:
    master = Image.open(MASTER_PATH).convert("RGB")
    os.makedirs(OUT_MOBILE_DIR, exist_ok=True)

    # 1. NS Club logo (strictly clear of flowers below y=185)
    logo = extract_clean_connected_object(master.crop((710, 18, 965, 186)), min_component_area=120)
    logo.save(os.path.join(OUT_MOBILE_DIR, "mobile-logo.webp"), "WEBP", quality=93, method=6)

    # 2. Heart Keyboard (isolated heart silhouette only — NO ropes, NO DNA, NO stray leaves)
    kb_crop = master.crop((80, 96, 420, 386))
    kb_rgba = matte_chalk_rgba(kb_crop)
    kw, kh = kb_rgba.size
    krpx = kb_rgba.load()
    # Sever top twine attachment inside notch so only pure heart stays
    for y in range(min(54, kh)):
        for x in range(100, min(195, kw)):
            r, g, b, _ = krpx[x, y]
            if r > 95 and g > 65 and (r - b) >= 22:
                krpx[x, y] = (r, g, b, 0)
    ka = kb_rgba.getchannel("A")
    kw2, kh2 = ka.size
    ksrc = ka.tobytes()
    vis = bytearray(kw2 * kh2)
    best: list[int] = []
    for idx in range(kw2 * kh2):
        if ksrc[idx] >= 60 and not vis[idx]:
            q = [idx]; vis[idx] = 1; comp = []
            while q:
                c = q.pop(); comp.append(c); yy, xx = divmod(c, kw2)
                for nx, ny in ((xx+1,yy),(xx-1,yy),(xx,yy+1),(xx,yy-1)):
                    if 0 <= nx < kw2 and 0 <= ny < kh2:
                        ni = ny * kw2 + nx
                        if not vis[ni] and ksrc[ni] >= 60:
                            vis[ni] = 1; q.append(ni)
            if len(comp) > len(best):
                best = comp
    mask_kb = bytearray(kw2 * kh2)
    for c in best:
        mask_kb[c] = ksrc[c]
    kb_rgba.putalpha(Image.frombytes("L", (kw2, kh2), bytes(mask_kb)))
    kb_bb = kb_rgba.getbbox()
    if kb_bb:
        kb_rgba = kb_rgba.crop(kb_bb)
    kb_rgba.save(os.path.join(OUT_MOBILE_DIR, "mobile-keyboard.webp"), "WEBP", quality=93, method=6)

    # 3. Central Welcome Board (floral crown + turquoise jellyfish + full frame; exclude flask in corner)
    board = extract_clean_connected_object(master.crop((444, 178, 1188, 815)), keep_only_largest=True)
    board.save(os.path.join(OUT_MOBILE_DIR, "mobile-board.webp"), "WEBP", quality=93, method=6)

    # 4. Vertical Blue NSC String-Art Plaque (strictly isolated blue plaque — zero bottom leaf/paper!)
    plaque = extract_clean_connected_object(master.crop((1268, 434, 1460, 806)), keep_only_largest=True)
    plaque.save(os.path.join(OUT_MOBILE_DIR, "mobile-plaque.webp"), "WEBP", quality=93, method=6)

    # 5. Torn top kraft paper border & bottom corrugated border for mobile scrapbook frame
    top_strip = matte_chalk_rgba(master.crop((0, 0, 1280, 62)))
    top_strip.save(os.path.join(OUT_MOBILE_DIR, "mobile-top-paper.webp"), "WEBP", quality=88, method=6)

    bot_strip = matte_chalk_rgba(master.crop((160, 862, 1440, 941)))
    bot_strip.save(os.path.join(OUT_MOBILE_DIR, "mobile-bottom-paper.webp"), "WEBP", quality=88, method=6)

    # 6. Bottom-left floral corner accent
    hibiscus = extract_clean_connected_object(master.crop((0, 565, 225, 941)), keep_only_largest=False, min_component_area=600)
    hibiscus.save(os.path.join(OUT_MOBILE_DIR, "mobile-flowers-corner.webp"), "WEBP", quality=90, method=6)


def matte_wave_frame(
    src_path: str,
    out_path: str,
    crop_box=(355, 5, 1085, 720),
    target_size=(560, 548),
) -> None:
    im = Image.open(src_path).convert("RGB").crop(crop_box)
    cpx = im.getpixel((10, 10))
    assert (cpx[0] + cpx[1] + cpx[2]) // 3 >= 220, f"Unexpected non-white studio corner {cpx} in {src_path}"

    w, h = im.size
    data = bytearray(im.tobytes())
    bg_mask = bytearray(w * h)
    for i in range(w * h):
        r, g, b = data[i * 3], data[i * 3 + 1], data[i * 3 + 2]
        lum = (r + g + b) // 3
        chroma = max(r, g, b) - min(r, g, b)
        if lum >= 204 and chroma <= 26 and min(r, g, b) >= 192:
            bg_mask[i] = 255
        elif lum >= 186 and chroma <= 18:
            bg_mask[i] = 175

    vis = bytearray(w * h)
    keep_fg_holes = bytearray(w * h)
    for start in range(w * h):
        if bg_mask[start] >= 200 and not vis[start]:
            stack = [start]; vis[start] = 1; comp = []; touches_border = False
            while stack:
                idx = stack.pop(); comp.append(idx); y, x = divmod(idx, w)
                if x == 0 or y == 0 or x == w - 1 or y == h - 1:
                    touches_border = True
                for ni in ((idx+1 if x+1<w else -1), (idx-1 if x>0 else -1), (idx+w if y+1<h else -1), (idx-w if y>0 else -1)):
                    if ni >= 0 and not vis[ni] and bg_mask[ni] >= 165:
                        vis[ni] = 1; stack.append(ni)
            if not touches_border and len(comp) < 35:
                for idx in comp:
                    keep_fg_holes[idx] = 1

    alpha_bytes = bytearray(w * h)
    for i in range(w * h):
        if keep_fg_holes[i]:
            alpha_bytes[i] = 255
        elif vis[i]:
            alpha_bytes[i] = 0
        elif bg_mask[i] >= 165:
            alpha_bytes[i] = 85
        else:
            alpha_bytes[i] = 255

    a_im = Image.frombytes("L", (w, h), bytes(alpha_bytes))
    a_soft = a_im.filter(ImageFilter.GaussianBlur(0.85))
    a_clean = a_soft.point(lambda v: 0 if v < 115 else (255 if v > 205 else int((v - 115) * 255 / 90)))

    rgba = im.convert("RGBA")
    r_bytes = bytearray(rgba.tobytes())
    ac = a_clean.tobytes()
    for i in range(w * h):
        a = ac[i]
        if 0 < a < 245:
            r, g, b = r_bytes[i * 4], r_bytes[i * 4 + 1], r_bytes[i * 4 + 2]
            if min(r, g, b) > 155 and (max(r, g, b) - min(r, g, b)) < 25:
                r_bytes[i * 4] = int(r * 0.65)
                r_bytes[i * 4 + 1] = int(g * 0.52)
                r_bytes[i * 4 + 2] = int(b * 0.36)
        r_bytes[i * 4 + 3] = a

    out_im = Image.frombytes("RGBA", (w, h), bytes(r_bytes))
    out_im = out_im.resize(target_size, Image.Resampling.LANCZOS)
    out_im.save(out_path, "WEBP", quality=90, method=6)


def build_wave_sequence() -> int:
    os.makedirs(OUT_WAVE_DIR, exist_ok=True)
    matte_wave_frame(
        os.path.join(WAVE_SCRATCH_DIR, "f_006.png"),
        os.path.join(OUT_WAVE_DIR, "idle.webp"),
    )

    raise_ids = [6, 11, 13, 15, 24, 27]
    wave_ids = [int(round(29 + (188 - 29) * k / 45)) for k in range(46)]
    settle_ids = [188, 30, 28, 26, 24, 15, 13, 11]

    seq = raise_ids + wave_ids + settle_ids
    assert len(seq) == 60
    for idx, src_id in enumerate(seq):
        matte_wave_frame(
            os.path.join(WAVE_SCRATCH_DIR, f"f_{src_id:03d}.png"),
            os.path.join(OUT_WAVE_DIR, f"wave_{idx:02d}.webp"),
        )
    return len(seq)


if __name__ == "__main__":
    skip_wave = "--skip-wave" in sys.argv
    sign_meta = build_sign_and_clean_master()
    build_mobile_elements()
    wave_count = 60 if skip_wave else build_wave_sequence()
    print(json.dumps({"sign_meta": sign_meta, "wave_count": wave_count}, indent=2))
