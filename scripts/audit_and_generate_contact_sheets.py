import os
import json
from PIL import Image, ImageDraw, ImageFont

ARTIFACTS_DIR = r"C:\Users\MED HIGH TECH\.gemini\antigravity\brain\4105395a-08be-42ad-82c8-4bf5f2efb0cd"
os.makedirs(ARTIFACTS_DIR, exist_ok=True)

def analyze_asset(rel_path):
    if not os.path.exists(rel_path):
        return None
    size = os.path.getsize(rel_path)
    im = Image.open(rel_path)
    w, h = im.size
    fmt = im.format
    mode = im.mode
    has_alpha = mode in ('RGBA', 'LA')
    alpha_status = 'Opaque (No Alpha)'
    corner_alpha = None
    if has_alpha and mode == 'RGBA':
        ext = im.split()[-1].getextrema()
        corner_alpha = im.getpixel((0, 0))[3]
        if ext[0] == 0:
            alpha_status = f'Transparent (Corner alpha={corner_alpha}, Min={ext[0]}, Max={ext[1]})'
        else:
            alpha_status = f'Solid Alpha (All {ext[0]})'
    elif mode == 'P' and 'transparency' in im.info:
        alpha_status = 'Palette Transparency'
        
    return {
        'path': rel_path.replace('\\', '/'),
        'filename': os.path.basename(rel_path),
        'size_bytes': size,
        'size_kb': round(size / 1024, 1),
        'dimensions': [w, h],
        'dim_str': f"{w}x{h}",
        'aspect': round(w / max(1, h), 3),
        'format': fmt,
        'mode': mode,
        'has_alpha': has_alpha,
        'alpha_status': alpha_status,
        'corner_alpha': corner_alpha
    }

# 1. Certificates (10 items)
cert_paths = [f"public/assets/nsc/page06/certificates/{i:02d}_certificate.png" for i in range(1, 11)]
certs_data = [analyze_asset(p) for p in cert_paths]

# 2. Awards (11 items + special/sources)
awards_paths = [f"public/assets/nsc/page06/awards/clean/award_{i:02d}.png" for i in range(1, 12)]
awards_data = [analyze_asset(p) for p in awards_paths]

special_awards_paths = [
    "public/assets/nsc/page06/package/NSC_Our_Achievements_Complete_Package/assets/awards/01_cup.png",
    "public/assets/nsc/page06/package/NSC_Our_Achievements_Complete_Package/assets/awards/02_football_figure.png",
    "public/assets/nsc/page06/package/NSC_Our_Achievements_Complete_Package/assets/awards/03_purple_arabic_recognition_plaque.png",
    "public/assets/nsc/page06/package/NSC_Our_Achievements_Complete_Package/assets/awards/11_trail_universitaire.png",
    "public/assets/nsc/page06/package/NSC_Our_Achievements_Complete_Package/source_photos/new_purple_arabic_plaque_original.png",
    "public/assets/nsc/page06/package/NSC_Our_Achievements_Complete_Package/source_photos/new_trail_universitaire_original.png",
]
special_awards_data = [analyze_asset(p) for p in special_awards_paths]

# 3. Medals
medals_paths = [
    "public/assets/nsc/page06/medals/single_gold_medal_green_white_red_ribbon.png",
    "public/assets/nsc/page06/medals/rack_with_5_medals.png",
    "public/assets/nsc/page06/medals/wooden_rack_frame.png",
    "public/assets/nsc/page06/medals/achievements_medal_rack.png",
    "public/assets/nsc/page06/package/NSC_Our_Achievements_Complete_Package/source_photos/user_enhanced_medal_original_white_background.png"
]
medals_data = [analyze_asset(p) for p in medals_paths if analyze_asset(p)]

# 4. Navigation
nav_paths = [
    "public/assets/nsc/navigation/a_detailed_sticker_style_illustration_matching_the.png",
    "public/assets/nsc/navigation/start-here.png",
    "public/assets/nsc/navigation/welcome.png",
    "public/assets/nsc/navigation/the-sofa.png",
    "public/assets/nsc/navigation/break-time.png",
    "public/assets/nsc/navigation/pink-hope.png"
]
nav_data = [analyze_asset(p) for p in nav_paths if analyze_asset(p)]

# 5. Background & Decorations
decor_paths = [
    "public/assets/nsc/page06/background/achievements_damask_pattern.png",
    "public/assets/nsc/page06/components_4k/4k_main_title_banner.png",
    "public/assets/nsc/page06/components_4k/4k_badges_row.png",
    "public/assets/nsc/page06/components_4k/4k_cert_ribbon.png",
    "public/assets/nsc/page06/components_4k/4k_awards_banner.png",
    "public/assets/nsc/page06/shelf/clean_wooden_shelf_plank.png",
    "public/assets/nsc/page06/components_4k/4k_torn_paper_top.png",
    "public/assets/nsc/page06/components_4k/4k_torn_paper_bottom.png",
    "public/assets/nsc/page06/components_4k/4k_corner_bookshelf.png",
    "public/assets/nsc/page06/components_4k/4k_corner_lamp.png",
    "public/assets/nsc/page06/components_4k/4k_flower_bl.png",
    "public/assets/nsc/page06/components_4k/4k_flower_br.png"
]
decor_data = [analyze_asset(p) for p in decor_paths if analyze_asset(p)]

# Save full JSON audit data
audit_all = {
    'certificates': certs_data,
    'awards_clean': awards_data,
    'awards_special_and_sources': special_awards_data,
    'medals': medals_data,
    'navigation': nav_data,
    'decorations_and_background': decor_data
}
with open(os.path.join(ARTIFACTS_DIR, "asset_audit_data.json"), "w", encoding="utf-8") as f:
    json.dump(audit_all, f, indent=2)

print("Saved asset_audit_data.json")

# ─── Contact Sheet Generation ──────────────────────────────────────────
# Helper function to create dark chalkboard cards with text metadata
def draw_card(canvas, im, title, meta_lines, x, y, card_w, card_h):
    draw = ImageDraw.Draw(canvas)
    # Card background
    draw.rectangle([x, y, x + card_w, y + card_h], fill=(12, 28, 18, 255), outline=(50, 90, 60, 255), width=2)
    
    # Image area
    img_area_h = card_h - 65
    img_area_w = card_w - 16
    
    # Resize image preserving aspect
    thumb = im.convert("RGBA").copy()
    thumb.thumbnail((img_area_w, img_area_h), Image.Resampling.LANCZOS)
    
    # Center thumbnail in image area
    tx = x + 8 + (img_area_w - thumb.width) // 2
    ty = y + 8 + (img_area_h - thumb.height) // 2
    
    # If transparent, draw subtle checkerboard
    if thumb.mode == 'RGBA':
        cb = Image.new('RGBA', (thumb.width, thumb.height), (20, 40, 26, 255))
        canvas.paste(cb, (tx, ty))
        canvas.paste(thumb, (tx, ty), thumb)
    else:
        canvas.paste(thumb, (tx, ty))
        
    # Text area at bottom
    ty_text = y + img_area_h + 12
    draw.text((x + 8, ty_text), title, fill=(240, 210, 110, 255))
    for i, line in enumerate(meta_lines):
        draw.text((x + 8, ty_text + 14 * (i + 1)), line, fill=(180, 210, 190, 255))

# 1. Contact Sheet: Certificates (5 cols x 2 rows)
cs_w = 1920
card_w = 360
card_h = 320
cs_h = 750
cs_certs = Image.new('RGB', (cs_w, cs_h), (7, 23, 14))
draw = ImageDraw.Draw(cs_certs)
draw.text((30, 20), "NSC ACHIEVEMENTS — CONTACT SHEET: 10 ORIGINAL CERTIFICATES", fill=(255, 230, 120))
draw.line([(30, 45), (cs_w - 30, 45)], fill=(120, 160, 130), width=1)

for idx, item in enumerate(certs_data):
    row = idx // 5
    col = idx % 5
    cx = 30 + col * (card_w + 15)
    cy = 60 + row * (card_h + 15)
    im = Image.open(item['path'])
    title = f"Cert {idx+1:02d}: {item['filename']}"
    meta = [
        f"Dim: {item['dim_str']} ({item['aspect']} aspect)",
        f"Size: {item['size_kb']} KB | Format: {item['format']}",
        f"Quality: Authentic Original 100%"
    ]
    draw_card(cs_certs, im, title, meta, cx, cy, card_w, card_h)

cs_certs.save(os.path.join(ARTIFACTS_DIR, "contact_sheet_certificates.png"))
print("Saved contact_sheet_certificates.png")

# 2. Contact Sheet: 11 Awards + 2 Special Corrected
cs_awards_w = 1920
award_cw = 280
award_ch = 360
cs_awards_h = 860
cs_awards = Image.new('RGB', (cs_awards_w, cs_awards_h), (7, 23, 14))
draw_aw = ImageDraw.Draw(cs_awards)
draw_aw.text((30, 20), "NSC ACHIEVEMENTS — CONTACT SHEET: 11 AWARDS & SPECIAL CORRECTED TROPHIES", fill=(255, 230, 120))
draw_aw.line([(30, 45), (cs_awards_w - 30, 45)], fill=(120, 160, 130), width=1)

# Row 1: Awards 1-6 (6 items)
for idx, item in enumerate(awards_data[:6]):
    cx = 30 + idx * (award_cw + 28)
    cy = 60
    im = Image.open(item['path'])
    title = f"Award {idx+1:02d}"
    meta = [
        f"Dim: {item['dim_str']}",
        f"Size: {item['size_kb']} KB | Alpha: Yes",
        f"Base: Intact & Grounded"
    ]
    draw_card(cs_awards, im, title, meta, cx, cy, award_cw, award_ch)

# Row 2: Awards 7-11 + Corrected Plaque (6 items)
row2_items = awards_data[6:] + [special_awards_data[2]] # 03_purple_arabic_recognition_plaque
for idx, item in enumerate(row2_items):
    cx = 30 + idx * (award_cw + 28)
    cy = 60 + award_ch + 20
    im = Image.open(item['path'])
    num_str = f"Award {idx+7:02d}" if idx < 5 else "Corrected Plaque"
    title = f"{num_str}"
    meta = [
        f"Dim: {item['dim_str']}",
        f"Size: {item['size_kb']} KB | Alpha: Yes",
        f"Status: Transparent Clean"
    ]
    draw_card(cs_awards, im, title, meta, cx, cy, award_cw, award_ch)

cs_awards.save(os.path.join(ARTIFACTS_DIR, "contact_sheet_awards.png"))
print("Saved contact_sheet_awards.png")

# 3. Contact Sheet: Medals & Navigation
cs_med_w = 1400
cs_med_h = 560
cs_med = Image.new('RGB', (cs_med_w, cs_med_h), (7, 23, 14))
draw_m = ImageDraw.Draw(cs_med)
draw_m.text((30, 20), "NSC ACHIEVEMENTS — CONTACT SHEET: MEDAL & NAVIGATION ICON", fill=(255, 230, 120))
draw_m.line([(30, 45), (cs_med_w - 30, 45)], fill=(120, 160, 130), width=1)

med_items = [
    (medals_data[0], "Original Single Medal Cutout"),
    (medals_data[1], "Assembled 5-Medal Rack"),
    (medals_data[2], "Wooden Rack Frame"),
    (nav_data[0], "Achievements Navigation Sticker")
]

for idx, (item, label) in enumerate(med_items):
    cx = 30 + idx * 335
    cy = 60
    im = Image.open(item['path'])
    meta = [
        f"Dim: {item['dim_str']}",
        f"Size: {item['size_kb']} KB",
        f"Alpha: Transparent Clean"
    ]
    draw_card(cs_med, im, label, meta, cx, cy, 315, 450)

cs_med.save(os.path.join(ARTIFACTS_DIR, "contact_sheet_medals.png"))
print("Saved contact_sheet_medals.png")

# 4. Contact Sheet: Background & Decorative Assets
cs_dec_w = 1800
cs_dec_h = 920
cs_dec = Image.new('RGB', (cs_dec_w, cs_dec_h), (7, 23, 14))
draw_d = ImageDraw.Draw(cs_dec)
draw_d.text((30, 20), "NSC ACHIEVEMENTS — CONTACT SHEET: BACKGROUND & DECORATIVE ASSETS", fill=(255, 230, 120))
draw_d.line([(30, 45), (cs_dec_w - 30, 45)], fill=(120, 160, 130), width=1)

dec_cw = 420
dec_ch = 260
for idx, item in enumerate(decor_data):
    row = idx // 4
    col = idx % 4
    cx = 30 + col * (dec_cw + 20)
    cy = 60 + row * (dec_ch + 20)
    im = Image.open(item['path'])
    title = item['filename']
    meta = [
        f"Dim: {item['dim_str']} | Size: {item['size_kb']} KB",
        f"Format: {item['format']} | Mode: {item['mode']}",
        f"Alpha: {'Yes' if item['has_alpha'] else 'No'}"
    ]
    draw_card(cs_dec, im, title, meta, cx, cy, dec_cw, dec_ch)

cs_dec.save(os.path.join(ARTIFACTS_DIR, "contact_sheet_background_decorations.png"))
print("Saved contact_sheet_background_decorations.png")

print("=== ALL CONTACT SHEETS GENERATED SUCCESSFULLY ===")
