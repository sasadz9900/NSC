import os
import math
from PIL import Image

def make_seamless_tile(sample, border_fraction=0.25):
    """
    Given an image sample, makes it seamlessly tileable horizontally and vertically
    by blending opposing edges with linear cross-fade.
    """
    w, h = sample.size
    bx = int(w * border_fraction)
    by = int(h * border_fraction)
    
    img = sample.convert('RGBA')
    pixels = img.load()
    
    # 1. Horizontal seam blending: blend left edge into right edge
    for y in range(h):
        for i in range(bx):
            t = i / float(bx)
            x_left = i
            x_right = w - bx + i
            rl, gl, bl, al = pixels[x_left, y]
            rr, gr, br, ar = pixels[x_right, y]
            
            r = int(rl * (1 - t) + rr * t)
            g = int(gl * (1 - t) + gr * t)
            b = int(bl * (1 - t) + br * t)
            
            pixels[x_left, y] = (int(rl * t + rr * (1 - t)), int(gl * t + gr * (1 - t)), int(bl * t + br * (1 - t)), al)
            pixels[x_right, y] = (r, g, b, ar)
            
    # 2. Vertical seam blending: blend top edge into bottom edge
    for x in range(w):
        for j in range(by):
            t = j / float(by)
            y_top = j
            y_bottom = h - by + j
            rt, gt, bt, at = pixels[x, y_top]
            rb, gb, bb, ab = pixels[x, y_bottom]
            
            r = int(rt * (1 - t) + rb * t)
            g = int(gt * (1 - t) + gb * t)
            b = int(bt * (1 - t) + bb * t)
            
            pixels[x, y_top] = (int(rt * t + rb * (1 - t)), int(gt * t + gb * (1 - t)), int(bt * t + bb * (1 - t)), at)
            pixels[x, y_bottom] = (r, g, b, ab)
            
    return img.convert('RGB')

def main():
    out_dir = 'public/assets/nsc/page06/background'
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs('scripts', exist_ok=True)
    
    ref_path = 'scripts/ref_lossless.png'
    if not os.path.exists(ref_path):
        import zipfile, io
        zip_path = r'c:\Users\MED HIGH TECH\Downloads\Telegram Desktop\NSC_Our_Achievements_Complete_Package.zip'
        with zipfile.ZipFile(zip_path, 'r') as z:
            data = z.read('NSC_Our_Achievements_Complete_Package/preview/NSC_Our_Achievements_Final_Trophies_Replaced.png')
            ref = Image.open(io.BytesIO(data)).convert('RGBA')
            ref.save(ref_path)
    else:
        ref = Image.open(ref_path).convert('RGBA')
        
    rw, rh = ref.size
    print(f'Reference size: {rw}x{rh}')
    
    # ── 1. Seamless Damask Wallpaper Pattern ──
    sample_patch = ref.crop((730, 25, 820, 115)).convert('RGB')
    tile = make_seamless_tile(sample_patch, border_fraction=0.25)
    
    tile_path = os.path.join(out_dir, 'achievements_damask_pattern.png')
    tile.save(tile_path, 'PNG')
    tile.save('scripts/achievements_damask_pattern.png', 'PNG')
    print(f'Saved seamless pattern tile: {tile_path}')
    
    # ── 2. Create Master Clean-Plate Wall (2000 x 1126) ──
    cw, ch = 2000, 1126
    canvas = Image.new('RGB', (cw, ch))
    tw, th = tile.size
    
    for y in range(0, ch, th):
        for x in range(0, cw, tw):
            canvas.paste(tile, (x, y))
            
    # ── 3. Apply Warm Radial Lamp Spotlight & Subtle Vignette ──
    # Industrial lamp bulb center: x ~ 1750, y ~ 190
    lx, ly = 1750, 190
    pix = canvas.load()
    
    for y in range(ch):
        for x in range(cw):
            r, g, b = pix[x, y]
            
            # Lamp spotlight glow
            d = math.hypot(x - lx, y - ly)
            glow = math.exp(-((d / 720.0) ** 1.5))
            
            # Edge vignette
            dx = (x - cw/2) / (cw/2)
            dy = (y - ch/2) / (ch/2)
            dist_edge = math.hypot(dx, dy)
            vig = max(0.0, min(0.2, (dist_edge - 0.7) * 0.3))
            
            # Golden amber lighting
            nr = min(255, int((r + 52 * glow) * (1.0 - vig * 0.4)))
            ng = min(255, int((g + 36 * glow) * (1.0 - vig * 0.4)))
            nb = min(255, int((b + 8 * glow) * (1.0 - vig * 0.6)))
            pix[x, y] = (nr, ng, nb)
            
    print('Applied realistic lighting and chalkboard depth')
    
    canvas_rgba = canvas.convert('RGBA')
    
    # ── 4. Continuous Seamless Top Torn Parchment Border ──
    edge_sample = ref.crop((735, 0, 815, 36)).convert('RGBA')
    ew, eh = edge_sample.size
    epix = edge_sample.load()
    fade_w = 15
    for y in range(eh):
        for i in range(fade_w):
            t = i / float(fade_w)
            rl, gl, bl, al = epix[i, y]
            rr, gr, br, ar = epix[ew - fade_w + i, y]
            r = int(rl * (1 - t) + rr * t)
            g = int(gl * (1 - t) + gr * t)
            b = int(bl * (1 - t) + br * t)
            epix[i, y] = (int(rl * t + rr * (1 - t)), int(gl * t + gr * (1 - t)), int(bl * t + br * (1 - t)), al)
            epix[ew - fade_w + i, y] = (r, g, b, ar)

    top_strip = Image.new('RGBA', (cw, 72))
    edge_scaled = edge_sample.resize((int(ew * 2.5), 72), Image.Resampling.LANCZOS)
    esw, esh = edge_scaled.size
    for x in range(0, cw, esw):
        top_strip.paste(edge_scaled, (x, 0))

    tl_corner = ref.crop((0, 0, 215, 36)).resize((430, 72), Image.Resampling.LANCZOS)
    tl_pix = tl_corner.load()
    for y in range(72):
        for x in range(350, 430):
            t = (429 - x) / 80.0
            r, g, b, a = tl_pix[x, y]
            tl_pix[x, y] = (r, g, b, int(a * t))
    top_strip.alpha_composite(tl_corner, (0, 0))

    tr_corner = ref.crop((830, 0, 1000, 36)).resize((340, 72), Image.Resampling.LANCZOS)
    tr_pix = tr_corner.load()
    for y in range(72):
        for x in range(0, 80):
            t = x / 80.0
            r, g, b, a = tr_pix[x, y]
            tr_pix[x, y] = (r, g, b, int(a * t))
    top_strip.alpha_composite(tr_corner, (cw - 340, 0))

    canvas_rgba.alpha_composite(top_strip, (0, 0))
    print('Composited continuous top torn parchment paper')

    # ── 5. Bottom Torn Parchment Border ──
    bot_sample = ref.crop((150, 532, 850, 563)).resize((cw, 62), Image.Resampling.LANCZOS)
    canvas_rgba.alpha_composite(bot_sample, (0, ch - 62))
    print('Composited bottom torn parchment paper')

    # ── 6. Bookshelf & Glowing Fairy Light Jar (Upper-Left) ──
    bs = ref.crop((0, 0, 215, 122)).resize((430, 244), Image.Resampling.LANCZOS)
    bs_pix = bs.load()
    for y in range(244):
        for x in range(430):
            fade_x = (429 - x) / 60.0 if x > 370 else 1.0
            fade_y = (243 - y) / 40.0 if y > 204 else 1.0
            t = min(1.0, max(0.0, fade_x * fade_y))
            r, g, b, a = bs_pix[x, y]
            bs_pix[x, y] = (r, g, b, int(a * t))
    canvas_rgba.alpha_composite(bs, (0, 0))
    print('Composited bookshelf and fairy light jar')

    # ── 7. Hanging Industrial Lamp (Upper-Right) ──
    lamp = ref.crop((830, 0, 950, 115)).resize((240, 230), Image.Resampling.LANCZOS)
    lamp_pix = lamp.load()
    for y in range(230):
        for x in range(240):
            fade_x = x / 50.0 if x < 50 else ((239 - x) / 50.0 if x > 190 else 1.0)
            fade_y = (229 - y) / 40.0 if y > 190 else 1.0
            t = min(1.0, max(0.0, fade_x * fade_y))
            r, g, b, a = lamp_pix[x, y]
            lamp_pix[x, y] = (r, g, b, int(a * t))
    canvas_rgba.alpha_composite(lamp, (1660, 0))
    print('Composited hanging industrial lamp')

    # ── 8. Upper Right Ceiling Leaves ──
    leaves_tr = ref.crop((950, 0, 1000, 120)).resize((100, 240), Image.Resampling.LANCZOS)
    ltr_pix = leaves_tr.load()
    for y in range(240):
        for x in range(100):
            fade_x = x / 30.0 if x < 30 else 1.0
            fade_y = (239 - y) / 30.0 if y > 210 else 1.0
            t = min(1.0, max(0.0, fade_x * fade_y))
            r, g, b, a = ltr_pix[x, y]
            ltr_pix[x, y] = (r, g, b, int(a * t))
    canvas_rgba.alpha_composite(leaves_tr, (cw - 100, 0))

    # ── 9. Lower Corners: Pink Hibiscus Flowers and Leaves ──
    fl_src = Image.open('public/assets/nsc/backgrounds/mobile-flowers-corner.webp').convert('RGBA')
    fl_cluster = fl_src.crop((0, 80, 225, 376))
    fl_l = fl_cluster.resize((190, 250), Image.Resampling.LANCZOS)
    canvas_rgba.alpha_composite(fl_l, (0, ch - 250))

    fl_r = fl_l.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    canvas_rgba.alpha_composite(fl_r, (cw - 190, ch - 250))
    print('Composited bottom corner pink hibiscus flowers')

    # ── 10. Save Final Production Assets ──
    final_rgb = canvas_rgba.convert('RGB')
    clean_webp = os.path.join(out_dir, 'achievements_clean_background.webp')
    clean_png = os.path.join(out_dir, 'achievements_clean_background.png')
    
    final_rgb.save(clean_webp, 'WEBP', quality=92)
    final_rgb.save(clean_png, 'PNG', optimize=True)
    
    print(f'Master WebP Background: {clean_webp} ({os.path.getsize(clean_webp)} bytes)')
    print(f'Master PNG Background: {clean_png} ({os.path.getsize(clean_png)} bytes)')

if __name__ == '__main__':
    main()
