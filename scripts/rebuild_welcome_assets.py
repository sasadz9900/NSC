import os
import math
import random
import collections
from PIL import Image, ImageDraw, ImageFilter, ImageChops

REF_PATH = "public/assets/nsc/welcome-reference.jfif"
OUT_BG = "public/assets/nsc/welcome-bg.jpg"
OUT_BOARD = "public/assets/nsc/welcome-board.png"
OUT_LOGO = "public/assets/nsc/welcome-logo.png"
OUT_WOODEN = "public/assets/nsc/interactive/wooden-club-sign.png"
OUT_PLAQUE = "public/assets/nsc/interactive/Handcrafted String-Art Plaque with NSC.png"
OUT_KB = "public/assets/nsc/interactive/nsc-keyboard.png"
KB_SRC = "public/assets/nsc/interactive/nsc-keyboard-transparent.png"


def is_chalkboard_green(r, g, b, max_g=118):
    return g > r + 4 and g > b + 3 and g < max_g and r < 72 and b < 72


def smooth_chalkboard_alpha(img, seed_points, max_g=115, feather=1.0):
    rgba = img.convert("RGBA")
    w, h = rgba.size
    pix = rgba.load()

    visited = bytearray(w * h)
    mask = bytearray(w * h)
    q = collections.deque()

    for sx, sy in seed_points:
        if 0 <= sx < w and 0 <= sy < h:
            idx = sy * w + sx
            if not visited[idx]:
                visited[idx] = 1
                q.append((sx, sy))

    while q:
        x, y = q.popleft()
        r, g, b, _ = pix[x, y]
        if is_chalkboard_green(r, g, b, max_g=max_g):
            mask[y * w + x] = 1
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h:
                    nidx = ny * w + nx
                    if not visited[nidx]:
                        visited[nidx] = 1
                        q.append((nx, ny))

    alpha_img = Image.new("L", (w, h), 255)
    apix = alpha_img.load()
    for y in range(h):
        row_off = y * w
        for x in range(w):
            if mask[row_off + x]:
                apix[x, y] = 0

    if feather > 0:
        blurred = alpha_img.filter(ImageFilter.GaussianBlur(radius=feather))
        bpix = blurred.load()
        for y in range(h):
            row_off = y * w
            for x in range(w):
                if mask[row_off + x]:
                    apix[x, y] = 0
                else:
                    bv = bpix[x, y]
                    if bv < 250:
                        r, g, b, _ = pix[x, y]
                        if g > r and g > b:
                            new_g = min(g, max(r, b) + 4)
                            pix[x, y] = (r, new_g, b, max(0, min(255, bv * 2 - 255 if bv > 128 else 0)))
                        else:
                            apix[x, y] = bv

    rgba.putalpha(alpha_img)
    return rgba


def remove_small_islands(rgba, min_area=100):
    w, h = rgba.size
    pix = rgba.load()
    visited = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if not visited[idx] and pix[x, y][3] > 20:
                comp = []
                q = collections.deque([(x, y)])
                visited[idx] = 1
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            nidx = ny * w + nx
                            if not visited[nidx] and pix[nx, ny][3] > 20:
                                visited[nidx] = 1
                                q.append((nx, ny))
                if len(comp) < min_area:
                    for cx, cy in comp:
                        pix[cx, cy] = (0, 0, 0, 0)
    return rgba


def build_seamless_background(ref):
    w, h = ref.size  # 2752 x 1536

    # 1. Procedural 100% seamless green chalkboard (zero repeating tiles, authentic chalk vignette & dust)
    bg_draw = Image.new("L", (w // 4, h // 4), 0)
    d = ImageDraw.Draw(bg_draw)
    d.ellipse((-100, -50, w // 4 + 100, h // 4 + 50), fill=255)
    bg_grad = bg_draw.filter(ImageFilter.GaussianBlur(radius=140)).resize((w, h), Image.Resampling.BICUBIC)

    dark_img = Image.new("RGB", (w, h), (5, 36, 22))
    light_img = Image.new("RGB", (w, h), (15, 76, 48))
    seamless = Image.composite(light_img, dark_img, bg_grad)

    # Organic non-repeating soft cloudy chalk smudges + fine chalk dust noise
    rng = random.Random(42)
    low_res_noise = Image.new("L", (w // 16, h // 16))
    lr_pix = low_res_noise.load()
    for yy in range(low_res_noise.height):
        for xx in range(low_res_noise.width):
            lr_pix[xx, yy] = max(0, min(255, int(128 + rng.gauss(0, 24))))
    clouds = low_res_noise.resize((w, h), Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(radius=45))

    fine_noise = Image.new("L", (w // 2, h // 2))
    fn_pix = fine_noise.load()
    for yy in range(fine_noise.height):
        for xx in range(fine_noise.width):
            fn_pix[xx, yy] = max(0, min(255, int(128 + rng.gauss(0, 6.5))))
    dust = fine_noise.resize((w, h), Image.Resampling.BILINEAR)

    s_pix = seamless.load()
    c_pix = clouds.load()
    d_pix = dust.load()
    for y in range(h):
        for x in range(w):
            sr, sg, sb = s_pix[x, y]
            delta = (c_pix[x, y] - 128) // 4 + (d_pix[x, y] - 128) // 2
            s_pix[x, y] = (
                max(0, min(255, sr + delta // 2)),
                max(0, min(255, sg + delta)),
                max(0, min(255, sb + (delta * 2) // 3)),
            )

    # Helper to paste torn paper border cleanly (only keeping warm kraft / white paper / shadow edge, never chalkboard green)
    def extract_paper_strip(crop_box):
        c = ref.crop(crop_box).convert("RGBA")
        cw, ch = c.size
        cp = c.load()
        for yy in range(ch):
            for xx in range(cw):
                r, g, b, _ = cp[xx, yy]
                # Keep warm tan kraft paper (r > g + 8) or torn white inner fiber (r > 135, g > 115, sat low or warm)
                is_kraft = (r > g + 10 and r > 80)
                is_white_fiber = (r > 130 and g > 115 and b > 85 and (r - g) > -8)
                if is_kraft or is_white_fiber:
                    cp[xx, yy] = (r, g, b, 255)
                else:
                    cp[xx, yy] = (0, 0, 0, 0)
        # Soften 1px alpha edge
        alpha = c.split()[3].filter(ImageFilter.GaussianBlur(radius=0.8))
        c.putalpha(alpha)
        return c

    # Top torn kraft strips continuously across whole top (covering top-center seam seamlessly!)
    top_clean_a = extract_paper_strip((475, 0, 1170, 92))
    top_clean_b = extract_paper_strip((1570, 0, 2085, 88))
    top_mid_fill = top_clean_a.crop((140, 0, 620, 92)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    seamless.paste(top_clean_a.transpose(Image.Transpose.FLIP_LEFT_RIGHT).crop((150, 0, 695, 92)), (0, 0),
                   top_clean_a.transpose(Image.Transpose.FLIP_LEFT_RIGHT).crop((150, 0, 695, 92)))
    seamless.paste(top_clean_a, (475, 0), top_clean_a)
    seamless.paste(top_mid_fill, (1145, 0), top_mid_fill)
    seamless.paste(top_clean_b, (1570, 0), top_clean_b)
    seamless.paste(top_clean_b.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (2080, 0),
                   top_clean_b.transpose(Image.Transpose.FLIP_LEFT_RIGHT))

    # Top-left leaves ONLY (mask out black keyboard top-right corner inside crop)
    crop_tl = ref.crop((0, 0, 295, 315)).convert("RGBA")
    tl_p = crop_tl.load()
    for yy in range(crop_tl.height):
        for xx in range(crop_tl.width):
            r, g, b, _ = tl_p[xx, yy]
            # Exclude keyboard keycaps on bottom-right corner of this box (x > 160 and y > 130)
            if xx > 165 and yy > 130 and max(r, g, b) < 95:
                tl_p[xx, yy] = (10, 58, 36, 255)
    tl_rgba = smooth_chalkboard_alpha(crop_tl, [(290, 310), (290, 140), (140, 310), (280, 10)], max_g=118, feather=1.2)
    # Also remove stray dark specks inside the former keyboard zone (x > 145 and y > 145)
    tp = tl_rgba.load()
    for yy in range(145, tl_rgba.height):
        for xx in range(145, tl_rgba.width):
            if xx > 155 and yy > 265:
                tp[xx, yy] = (0, 0, 0, 0)
            elif xx > 175 and yy > 145:
                tp[xx, yy] = (0, 0, 0, 0)
    tl_rgba = remove_small_islands(tl_rgba, min_area=180)
    seamless.paste(tl_rgba, (0, 0), tl_rgba)

    # Top-right mandala ONLY (mask out wooden plank corner at bottom-left of box: x < 120 and y > 240)
    crop_tr = ref.crop((2340, 0, 2752, 540)).convert("RGBA")
    tr_p = crop_tr.load()
    for yy in range(crop_tr.height):
        for xx in range(crop_tr.width):
            # Mandala stays above diagonal: y < 380 + (xx)*0.38 AND exclude plank region on left (x < 120, y > 235)
            if xx < 130 and yy > 230:
                tr_p[xx, yy] = (10, 58, 36, 255)
    tr_rgba = smooth_chalkboard_alpha(crop_tr, [(10, 530), (10, 280), (200, 530), (40, 60)], max_g=108, feather=1.0)
    # Remove any small yellow chalk marks near bottom-left
    trp = tr_rgba.load()
    for yy in range(380, tr_rgba.height):
        for xx in range(0, 195):
            r, g, b, a = trp[xx, yy]
            if r > 180 and g > 140 and b < 80:  # yellow chalk stroke
                trp[xx, yy] = (0, 0, 0, 0)
    seamless.paste(tr_rgba, (2340, 0), tr_rgba)

    # Bottom torn corrugated cardboard across entire bottom cleanly!
    # Clean bottom strip from reference starting below y=1328 (so zero shadows from board float above it!)
    bot_mid = extract_paper_strip((930, 1328, 1990, 1536))
    bm_flip = bot_mid.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    seamless.paste(bm_flip.crop((100, 0, 1060, 208)), (0, 1328), bm_flip.crop((100, 0, 1060, 208)))
    seamless.paste(bot_mid, (930, 1328), bot_mid)
    seamless.paste(bm_flip, (1950, 1328), bm_flip)

    # Bottom-left pink hibiscus + yellow flower ONLY (let continuous bottom corrugated strip remain underneath!)
    crop_bl = ref.crop((0, 995, 345, 1536)).convert("RGBA")
    blp = crop_bl.load()
    for yy in range(crop_bl.height):
        for xx in range(crop_bl.width):
            r, g, b, _ = blp[xx, yy]
            is_flower_or_leaf = (
                (r > 145 and r > g + 35)  # pink hibiscus
                or (r > 175 and g > 135 and b < 95)  # yellow flower
                or (g > r + 14 and g > b + 20 and g > 85)  # vibrant leaf
            )
            # Clear cardboard boot & any kraft paper below y=1325 (yy > 330) so bottom strip never seams!
            if (xx > 265 and yy > 110) or (yy > 330 and not is_flower_or_leaf):
                blp[xx, yy] = (10, 58, 36, 255)
            elif xx > 240 and yy < 90:
                blp[xx, yy] = (10, 58, 36, 255)
    bl_rgba = smooth_chalkboard_alpha(crop_bl, [(10, 10), (340, 10), (340, 200), (200, 10), (340, 480), (10, 530)], max_g=128, feather=1.0)
    bl_rgba = remove_small_islands(bl_rgba, min_area=180)
    seamless.paste(bl_rgba, (0, 995), bl_rgba)

    # Bottom-right hibiscus + yellow flower ONLY (keep ONLY petals/leaves below y=1325 so zero kraft vertical seam!)
    crop_br = ref.crop((2445, 1055, 2752, 1536)).convert("RGBA")
    brp = crop_br.load()
    for yy in range(crop_br.height):
        for xx in range(crop_br.width):
            r, g, b, _ = brp[xx, yy]
            is_flower_or_leaf = (
                (r > 145 and r > g + 35)
                or (r > 175 and g > 135 and b < 95)
                or (g > r + 14 and g > b + 20 and g > 85)
            )
            if yy > 270 and not is_flower_or_leaf:
                brp[xx, yy] = (10, 58, 36, 255)
    br_rgba = smooth_chalkboard_alpha(crop_br, [(5, 5), (150, 5), (5, 260), (280, 5), (5, 420), (20, 470)], max_g=128, feather=1.0)
    br_rgba = remove_small_islands(br_rgba, min_area=180)
    seamless.paste(br_rgba, (2445, 1055), br_rgba)

    # Chalk doodles (pure crisp white/green chalk extraction with smooth delta alpha, ZERO rectangular clip boxes!)
    def paste_chalk(box, is_beaker=False, custom_crop_mask=None):
        x1, y1, x2, y2 = box
        c = ref.crop(box).convert("RGBA")
        cw, ch = c.size
        cpix = c.load()
        for yy in range(ch):
            for xx in range(cw):
                if custom_crop_mask and not custom_crop_mask(xx, yy):
                    cpix[xx, yy] = (0, 0, 0, 0)
                    continue
                r, g, b, _ = cpix[xx, yy]
                if is_beaker:
                    lum = 0.3 * r + 0.6 * g + 0.1 * b
                    # Keep bright white glass rim + vibrant neon lime liquid inside flask
                    if lum > 92 or (g > 92 and g > b + 28 and g > r + 10):
                        alpha = min(255, int(max(lum - 86, g - 84) * 5.0))
                        cpix[xx, yy] = (r, g, b, max(0, alpha))
                    else:
                        cpix[xx, yy] = (0, 0, 0, 0)
                else:
                    lum = (r + g + b) / 3.0
                    sat = max(r, g, b) - min(r, g, b)
                    if lum > 96 and sat < 52:
                        alpha = min(255, int((lum - 92) * 4.0))
                        cpix[xx, yy] = (min(255, r + 25), min(255, g + 25), min(255, b + 25), alpha)
                    else:
                        cpix[xx, yy] = (0, 0, 0, 0)
        seamless.paste(c, (x1, y1), c)

    # DNA helix left
    paste_chalk((0, 425, 168, 665))
    # Botanical stem left
    paste_chalk((145, 625, 345, 855))
    # Atom left (exclude bottom-left leaf overlap y > 135 inside box)
    paste_chalk((85, 860, 285, 1005))
    # Microscope right
    paste_chalk((2505, 540, 2735, 860))
    # Green beaker bottom-right (clip strictly x < 120 so blue plaque on right is NEVER touched!)
    paste_chalk((1885, 1090, 2005, 1280), is_beaker=True)
    # Scattered leaves & stars (mask strictly to clean star on left, excluding hair highlight sparks on right)
    paste_chalk((585, 455, 765, 575), custom_crop_mask=lambda xx, yy: xx < 75 and yy > 35)
    paste_chalk((2475, 900, 2705, 1060))

    seamless.save(OUT_BG, "JPEG", quality=94, optimize=True)
    print(f"Saved seamless clean background: {OUT_BG} ({w}x{h})")


def build_logo(ref):
    box = (1080, 6, 1675, 295)
    crop = ref.crop(box).convert("RGBA")
    cw, ch = crop.size
    cpix = crop.load()
    # Wipe ONLY corner kraft border & leaf tips strictly outside NS Club logo + "S"/"Club" bottom baseline (y > 264)
    for y in range(ch):
        for x in range(cw):
            if (y < 48 and (x < 175 or x > 410)) or (y > 264) or (y > 256 and (x < 145 or x > 430)):
                cpix[x, y] = (10, 58, 36, 255)

    # Exterior floodfill removes dark chalkboard around logo/rays/letters while KEEPING darker emerald inner stripes intact!
    seeds = []
    for x in range(0, cw, 6):
        seeds.append((x, 1))
        seeds.append((x, ch - 2))
    for y in range(0, ch, 6):
        seeds.append((1, y))
        seeds.append((cw - 2, y))
    # Seed inner holes inside O/C/swirl gap + letter counters ("b", center swirl hole)
    for sx, sy in [(295, 125), (392, 238), (305, 235), (275, 115), (165, 175), (435, 175)]:
        seeds.append((sx, sy))

    rgba = smooth_chalkboard_alpha(crop, seeds, max_g=100, feather=0.8)
    rgba = remove_small_islands(rgba, min_area=40)
    bbox = rgba.getbbox()
    if bbox:
        pad = 8
        rgba = rgba.crop((max(0, bbox[0]-pad), max(0, bbox[1]-pad), min(cw, bbox[2]+pad), min(ch, bbox[3]+pad)))
    rgba.save(OUT_LOGO)
    print(f"Saved top-center NS Club logo: {OUT_LOGO} ({rgba.size})")


def build_central_board(ref):
    box = (735, 240, 1985, 1345)
    crop = ref.crop(box).convert("RGBA")
    w, h = crop.size
    pix = crop.load()

    # Clear surrounding overlapping elements from margins BEFORE floodfill:
    for y in range(h):
        for x in range(w):
            # Top-center "Club" overlap (y < 26)
            if y < 26 and 320 < x < 850:
                pix[x, y] = (10, 58, 36, 255)
            # Far-left girl arm / cardboard edge (x < 125 and y > 480) + bottom-left chalk leaf (x < 165 and y > 820)
            elif (x < 130 and y > 495) or (x < 165 and y > 860):
                pix[x, y] = (10, 58, 36, 255)
            # Far-left yellow sparks / ticks (x < 75 and y < 500)
            elif x < 75 and y < 500:
                pix[x, y] = (10, 58, 36, 255)
            # Far-right wooden plank edge & stars (x > 1165 and y < 590) + flask/sparkles (x > 1135 and y > 840)
            elif (x > 1175 and y < 590) or (x > 1135 and y > 840):
                pix[x, y] = (10, 58, 36, 255)

    seeds = []
    for x in range(0, w, 8):
        seeds.append((x, 2))
        seeds.append((x, h - 3))
    for y in range(0, h, 8):
        seeds.append((2, y))
        seeds.append((w - 3, y))
    for sx, sy in [(1160, 420), (1180, 560), (1195, 700), (1150, 820), (1115, 780), (1080, 920)]:
        seeds.append((sx, sy))

    rgba = smooth_chalkboard_alpha(crop, seeds, max_g=108, feather=1.0)
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    rgba.save(OUT_BOARD)
    print(f"Saved central welcome board: {OUT_BOARD} ({rgba.size})")


def build_wooden_sign(ref):
    box = (1915, 65, 2500, 710)
    crop = ref.crop(box).convert("RGBA")
    w, h = crop.size
    pix = crop.load()

    for y in range(h):
        for x in range(w):
            # Left yellow tick marks + tiny blue jellyfish dot on left edge
            if (x < 130 and y < 225) or (x < 28):
                pix[x, y] = (10, 58, 36, 255)
            # Top-right mandala ONLY (clear above x > 450 and y < 185, or x > 515 and y < 325)
            elif (x > 450 and y < 185) or (x > 515 and y < 325):
                pix[x, y] = (10, 58, 36, 255)
            # Bottom-right yellow tick / star
            elif x > 545 and y > 340:
                pix[x, y] = (10, 58, 36, 255)
            # Below bottom plank edge (remove twine ropes belonging to plaque below!):
            bottom_plank_y = 635 - (x - 65) * 0.145
            if y > bottom_plank_y + 3:
                pix[x, y] = (10, 58, 36, 255)

    seeds = []
    for x in range(0, w, 6):
        seeds.append((x, 1))
        seeds.append((x, h - 2))
    for y in range(0, h, 6):
        seeds.append((1, y))
        seeds.append((w - 2, y))
    for sx in range(250, 340, 10):
        for sy in range(135, 225, 10):
            seeds.append((sx, sy))

    rgba = smooth_chalkboard_alpha(crop, seeds, max_g=108, feather=0.9)
    rgba = remove_small_islands(rgba, min_area=120)
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    rgba.save(OUT_WOODEN)
    print(f"Saved wooden hanging sign: {OUT_WOODEN} ({rgba.size})")


def build_plaque(ref):
    box = (2005, 705, 2495, 1480)
    crop = ref.crop(box).convert("RGBA")
    w, h = crop.size
    pix = crop.load()

    # Exact rotated outer boundary of the vertical blue plaque frame + rope top loop
    # Top edge: (132, 65) -> (460, 128)
    # Bottom edge: (18, 704) -> (326, 754)
    for y in range(h):
        for x in range(w):
            x_left = 132 - (y - 65) * (132 - 18) / (704 - 65)
            x_right = 456 - (y - 128) * (456 - 326) / (754 - 128)
            y_top = 65 + (x - 132) * (128 - 65) / (456 - 132)
            y_bot = 704 + (x - 18) * (754 - 704) / (326 - 18)

            in_frame = (x >= x_left - 1 and x <= x_right + 1 and y >= y_top - 1 and y <= y_bot + 1)
            in_rope_zone = (y < y_top and 150 <= x <= 410)

            if not in_frame and not in_rope_zone:
                pix[x, y] = (10, 58, 36, 255)
            elif in_frame and x > 310 and y > 550 and x <= x_right - 3 and y <= y_bot - 2:
                r, g, b, _ = pix[x, y]
                if (g > 72 and b < 85 and r > 32) or (r > 125 and g > 105 and b < 80):
                    sx = max(0, min(w - 1, int(x + 28)))
                    sy = max(0, min(h - 1, int(y - 165)))
                    sr, sg, sb, _ = pix[sx, sy]
                    if sb > sr + 20:
                        pix[x, y] = (sr, sg, sb, 255)
                    else:
                        pix[x, y] = (14, 92, 185, 255)

    seeds = []
    for x in range(0, w, 6):
        seeds.append((x, 1))
        seeds.append((x, h - 2))
    for y in range(0, h, 6):
        seeds.append((1, y))
        seeds.append((w - 2, y))
    for sx in range(255, 330, 8):
        for sy in range(45, 95, 8):
            seeds.append((sx, sy))

    rgba = smooth_chalkboard_alpha(crop, seeds, max_g=108, feather=0.9)
    rgba = remove_small_islands(rgba, min_area=120)
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    rgba.save(OUT_PLAQUE)
    print(f"Saved vertical string-art plaque: {OUT_PLAQUE} ({rgba.size})")


def build_keyboard():
    src = Image.open(KB_SRC).convert("RGBA")
    w, h = src.size
    pix = src.load()
    # Clear baked light gray checkerboard triangle between the twine rope strands at top center (y < h*0.32, x between 43%..57%)
    for y in range(int(h * 0.34)):
        for x in range(int(w * 0.42), int(w * 0.58)):
            r, g, b, a = pix[x, y]
            if a > 0:
                sat = max(r, g, b) - min(r, g, b)
                # Twine rope is warm tan (r > b + 28); checkerboard is neutral light gray/white (sat < 22 and brightness > 150)
                if sat < 24 and min(r, g, b) > 140:
                    pix[x, y] = (0, 0, 0, 0)

    bbox = src.getbbox()
    if bbox:
        src = src.crop(bbox)
    rotated = src.rotate(12, resample=Image.Resampling.BICUBIC, expand=True)
    bbox2 = rotated.getbbox()
    if bbox2:
        rotated = rotated.crop(bbox2)
    rotated.thumbnail((720, 720), Image.Resampling.LANCZOS)
    rotated.save(OUT_KB)
    print(f"Saved spotless transparent heart keyboard: {OUT_KB} ({rotated.size})")


def main():
    ref = Image.open(REF_PATH).convert("RGB")
    build_seamless_background(ref)
    build_logo(ref)
    build_central_board(ref)
    build_wooden_sign(ref)
    build_plaque(ref)
    build_keyboard()
    print("ALL 6 WELCOME ASSETS SPOTLESSLY REBUILT!")


if __name__ == "__main__":
    main()
