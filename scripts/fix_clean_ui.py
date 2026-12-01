from collections import deque
from PIL import Image
import math
import os

OUT_DIR = "public/assets/nsc/page06/clean_ui"
os.makedirs(OUT_DIR, exist_ok=True)

up = Image.open("public/assets/nsc/page06/4k_references/NSC_Achievements_Upper_4K.png").convert("RGBA")
lo = Image.open("public/assets/nsc/page06/4k_references/NSC_Achievements_Lower_4K.png").convert("RGBA")

def flood_bg(im: Image.Image, bg_fn, seeds=None, seed_all_edges=True):
    w, h = im.size
    px = im.load()
    bg = [[False] * w for _ in range(h)]
    q = deque()

    def try_seed(x, y):
        if 0 <= x < w and 0 <= y < h and not bg[y][x]:
            r, g, b, _ = px[x, y]
            if bg_fn(r, g, b, x, y, w, h):
                bg[y][x] = True
                q.append((x, y))

    if seed_all_edges:
        for x in range(w):
            try_seed(x, 0)
            try_seed(x, h - 1)
        for y in range(h):
            try_seed(0, y)
            try_seed(w - 1, y)
    if seeds:
        for sx, sy in seeds:
            try_seed(sx, sy)

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if bg_fn(r, g, b, nx, ny, w, h):
                    bg[ny][nx] = True
                    q.append((nx, ny))
    return bg

def apply_bg_and_feather(im: Image.Image, bg, bg_fn):
    w, h = im.size
    out = im.copy()
    opx = out.load()
    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                opx[x, y] = (0, 0, 0, 0)
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if bg[y][x]:
                continue
            if bg[y-1][x] or bg[y+1][x] or bg[y][x-1] or bg[y][x+1]:
                r, g, b, a = opx[x, y]
                lum = 0.299 * r + 0.587 * g + 0.114 * b
                if lum < 65 and g >= r - 2:
                    opx[x, y] = (r, g, b, min(a, 110))
                elif bg_fn(r, g, b, x, y, w, h):
                    opx[x, y] = (0, 0, 0, 0)
    return out

def trim_save(out: Image.Image, name: str):
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
    out.save(os.path.join(OUT_DIR, name))
    print(f"Saved {name}: {out.size}")

def is_parchment_wall(r, g, b, x, y, w, h):
    if r > 78 or b > 65 or g > 105:
        return False
    return g >= r - 2 or (r < 48 and g < 70 and b < 42)

# Find badge splits cleanly
upx = up.load()
col_bright = []
for x in range(1580, 2320):
    bright = sum(1 for y in range(930, 1185) if (upx[x,y][0] > 120 or upx[x,y][2] > 100 or upx[x,y][1] > 130))
    col_bright.append((x, bright))
zero_12 = [x for x, c in col_bright if 1620 <= x <= 1730 and c == 0]
zero_23 = [x for x, c in col_bright if 2170 <= x <= 2290 and c == 0]
s12 = zero_12[len(zero_12)//2] if zero_12 else 1633
s23 = zero_23[len(zero_23)//2] if zero_23 else 2247

# 1. main_title_banner.png (mask out top-left bookshelf vine & top torn-paper crumbs before trimming)
mt_crop = up.crop((1225, 342, 2675, 912))
mt_px = mt_crop.load()
# Erase top-left corner vine crumb ONLY (x < 68, y < 230) and top crumbs
for y in range(mt_crop.height):
    for x in range(mt_crop.width):
        if x < 68 and y < 230:
            mt_px[x, y] = (10, 35, 16, 255)
        elif y < 22 and not (220 <= x <= 480) and not (815 <= x <= 1055):
            mt_px[x, y] = (10, 35, 16, 255)
bg = flood_bg(mt_crop, is_parchment_wall)
trim_save(apply_bg_and_feather(mt_crop, bg, is_parchment_wall), "main_title_banner.png")

# 2. badge_10_certificates.png (clean top-left/top-right stray crumbs from above)
b10_crop = up.crop((715, 932, s12, 1185))
b10_px = b10_crop.load()
for y in range(18):
    for x in range(b10_crop.width):
        if x < 40 or x > b10_crop.width - 140:
            b10_px[x, y] = (10, 35, 16, 255)
bg = flood_bg(b10_crop, is_parchment_wall)
trim_save(apply_bg_and_feather(b10_crop, bg, is_parchment_wall), "badge_10_certificates.png")

# 3. badge_5_medals.png (clean top 18px crumbs from title banner border above)
b5_crop = up.crop((s12, 932, s23, 1155))
b5_px = b5_crop.load()
for y in range(22):
    for x in range(b5_crop.width):
        b5_px[x, y] = (10, 35, 16, 255)
bg = flood_bg(b5_crop, is_parchment_wall)
trim_save(apply_bg_and_feather(b5_crop, bg, is_parchment_wall), "badge_5_medals.png")

# 4. badge_11_awards.png
b11_crop = up.crop((s23, 932, 3110, 1185))
bg = flood_bg(b11_crop, is_parchment_wall)
trim_save(apply_bg_and_feather(b11_crop, bg, is_parchment_wall), "badge_11_awards.png")

# 5. cert_ribbon.png
cr_crop = up.crop((1515, 1158, 2295, 1345))
bg = flood_bg(cr_crop, is_parchment_wall)
trim_save(apply_bg_and_feather(cr_crop, bg, is_parchment_wall), "cert_ribbon.png")

# 6. awards_banner.png
aw_crop = lo.crop((1150, 690, 2655, 1200))
bg = flood_bg(aw_crop, is_parchment_wall)
trim_save(apply_bg_and_feather(aw_crop, bg, is_parchment_wall), "awards_banner.png")

# 7. corner_bookshelf.png (clean right sliver of title banner, feather jar glow softly)
def is_foliage_wall(r, g, b, x, y, w, h):
    return r < 42 and g < 66 and b < 38 and g >= r - 2

bs_crop = up.crop((576, 338, 1230, 955))
bs_px = bs_crop.load()
# Erase right-bottom sliver (x > 640 and y > 360) where title banner edge touched
for y in range(350, bs_crop.height):
    for x in range(638, bs_crop.width):
        bs_px[x, y] = (10, 35, 16, 255)
bw, bh = bs_crop.size
bs_seeds = [(bw - 1, y) for y in range(bh)] + [(x, bh - 1) for x in range(bw)] + [(int(bw * 0.7), int(bh * 0.12))]
bg = flood_bg(bs_crop, is_foliage_wall, seeds=bs_seeds, seed_all_edges=False)
trim_save(apply_bg_and_feather(bs_crop, bg, is_foliage_wall), "corner_bookshelf.png")

# 8. corner_lamp.png (keep dark charcoal metal dome intact! Seed ONLY forest green wall, and apply smooth radial fade below bulb)
lamp_crop = up.crop((2675, 295, 3236, 985))
lw, lh = lamp_crop.size
lpx = lamp_crop.load()
# Clean torn paper top border overlapping y < 58 outside black cord and green vines
for y in range(58):
    for x in range(445):
        r, g, b, _ = lpx[x, y]
        if (x < 295 and (r > 85 or x < 238 or x > 266)) or (x >= 295 and r > g + 8 and r > 75):
            lpx[x, y] = (10, 35, 16, 255)
# Clean any banner border sliver at bottom-left / bottom-center (x < 410, y > 645)
for y in range(645, lh):
    for x in range(410):
        lpx[x, y] = (10, 35, 16, 255)

def is_green_lamp_wall(r, g, b, x, y, w, h):
    if y > 402 and x < 312:
        return False
    if 85 < x < 395 and 115 < y < 402:
        if r > 32 or abs(g - r) <= 7:
            return False
    return (g >= r + 3 and r < 52 and g < 78 and b < 45) or (r < 25 and g < 35 and b < 25 and not (120 < x < 380 and 120 < y < 385))

lamp_seeds = [(0, y) for y in range(390)] + [(x, 0) for x in range(230)]
bg = flood_bg(lamp_crop, is_green_lamp_wall, seeds=lamp_seeds, seed_all_edges=False)
lamp_out = apply_bg_and_feather(lamp_crop, bg, is_green_lamp_wall)
lopx = lamp_out.load()

# Smoothly dissolve warm spotlight glow across full width (stopping only for metal dome, bulb, and right green leaves)
bx, by = 248, 378
for y in range(382, lh):
    for x in range(lw):
        r, g, b, a = lopx[x, y]
        if a == 0:
            continue
        if (205 < x < 292 and y < 424 and r > 210 and g > 185) or (y < 402 and 45 < x < 400 and (r > 120 or (r < 65 and g < 65))):
            continue
        if x > 315 and (g > r + 12 or (g > 72 and r > 55)):
            continue
        dx = (x - bx) * 1.15
        dy = (y - by) * 1.45
        dist = math.hypot(dx, dy)
        if dist <= 26:
            factor = 1.0
        elif dist < 105:
            t = 1.0 - (dist - 26) / 79.0
            factor = t * t * (3 - 2 * t)
        else:
            factor = 0.0
        lopx[x, y] = (r, g, b, int(a * factor))

bg2 = flood_bg(lamp_out, lambda r,g,b,x,y,w,h: r < 44 and g < 68 and b < 40 and g >= r + 2,
               seeds=[(x, lh-1) for x in range(300, lw)] + [(lw-1, y) for y in range(lh)], seed_all_edges=False)
for y in range(lh):
    for x in range(lw):
        if bg2[y][x]:
            lopx[x, y] = (0, 0, 0, 0)

trim_save(lamp_out, "corner_lamp.png")

# 9. Botanical bottom-left & bottom-right leaves directly from NSC_Achievements_Lower_4K.png (clean top leaves ONLY, zero trophy rims!)
def is_lower_wall(r, g, b, x, y, w, h):
    return r < 42 and g < 68 and b < 38 and g >= r - 2

fl_crop = lo.crop((575, 1180, 748, 1368))
bg_fl = flood_bg(fl_crop, is_lower_wall, seeds=[(fl_crop.width-1, y) for y in range(fl_crop.height)] + [(x, 0) for x in range(fl_crop.width)], seed_all_edges=False)
trim_save(apply_bg_and_feather(fl_crop, bg_fl, is_lower_wall), "flower_bl.png")

fr_crop = lo.crop((3060, 1180, 3236, 1368))
bg_fr = flood_bg(fr_crop, is_lower_wall, seeds=[(0, y) for y in range(fr_crop.height)] + [(x, 0) for x in range(fr_crop.width)], seed_all_edges=False)
trim_save(apply_bg_and_feather(fr_crop, bg_fr, is_lower_wall), "flower_br.png")
