import math
import random
from PIL import Image, ImageFilter

def generate():
    ref_path = r'public/assets/nsc/page03/references/original_full_scene_reference.png'
    out_repaired = r'public/assets/nsc/page03/background/the_sofa_background_clean_repaired.png'
    out_clean = r'public/assets/nsc/page03/background/the_sofa_background_clean.png'

    ref = Image.open(ref_path).convert('RGB')
    w, h = ref.size
    print('Ref loaded:', w, h)

    # 1. Texture delta from authentic clean wall
    tex_crop = Image.open(r'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/patch_420_220.png').convert('RGB')
    tex_low = tex_crop.filter(ImageFilter.GaussianBlur(radius=8))
    tw, th = tex_crop.size

    tex_delta = []
    for ty in range(th):
        row = []
        for tx in range(tw):
            co = tex_crop.getpixel((tx, ty))
            cl = tex_low.getpixel((tx, ty))
            row.append((co[0] - cl[0], co[1] - cl[1], co[2] - cl[2]))
        tex_delta.append(row)

    # 2. Map torn paper top edge across x in [180, 1200]
    paper_edge_map = {}
    for x in range(180, 1200):
        # Wheel columns
        if (255 <= x <= 315) or (1065 <= x <= 1125):
            edge_y = 854
        else:
            edge_y = 832
            for y in range(825, 875):
                p = ref.getpixel((x, y))
                # Tan paper fiber (r>135, g>105, b>70) or red paper (r>80, g<40, b<40)
                if (p[0] > 135 and p[1] > 105 and p[2] > 70) or (p[0] > 80 and p[1] < 40 and p[2] < 40):
                    edge_y = y
                    break
            edge_y = min(854, max(825, edge_y))
        paper_edge_map[x] = edge_y

    # Smooth the paper edge map horizontally over window 9
    smoothed_edge = {}
    for x in range(180, 1200):
        vals = [paper_edge_map.get(x + dx, 832) for dx in range(-4, 5)]
        smoothed_edge[x] = sum(vals) / len(vals)

    # 3. Create raw mask of inpainting region
    # 0 = keep authentic ref, 255 = inpaint
    raw_mask = Image.new('L', (w, h), 0)

    for x in range(186, 1192):
        if 615 <= x <= 825:
            # head area with rounded top corners
            dist_c = abs(x - 720) / 105.0
            corner_y = 232 + int(14 * (dist_c ** 4))
            y_top = min(340, corner_y)
        else:
            y_top = 340

        y_bot = int(round(smoothed_edge.get(x, 832)))
        for y in range(y_top, y_bot):
            raw_mask.putpixel((x, y), 255)

    # Inward feathering:
    # We blur the mask slightly (radius 6), but multiply with raw_mask so it NEVER bleeds outside raw_mask!
    blurred_mask = raw_mask.filter(ImageFilter.GaussianBlur(radius=8))
    final_alpha = Image.new('L', (w, h), 0)
    for y in range(h):
        for x in range(w):
            if raw_mask.getpixel((x, y)) > 0:
                final_alpha.putpixel((x, y), blurred_mask.getpixel((x, y)))

    # Lamp position
    lx, ly = 985.0, 230.0

    inpaint_img = ref.copy()
    random.seed(42)

    # Build the continuous wall field
    for y in range(220, 875):
        for x in range(180, 1200):
            alpha = final_alpha.getpixel((x, y)) / 255.0
            if alpha <= 0.001:
                continue

            # Vertical progression from ceiling (y=200) to floor (y=840)
            v = max(0.0, min(1.0, (y - 200.0) / 640.0))
            sv = 0.5 * (1.0 - math.cos(math.pi * v))

            # Horizontal progression from left (x=186) to right (x=1192)
            u = max(0.0, min(1.0, (x - 186.0) / (1192.0 - 186.0)))

            # Base ambient wall color
            base_r = (46.0 * (1.0 - u) + 48.0 * u) * (1.0 - sv) + 23.0 * sv
            base_g = (42.0 * (1.0 - u) + 44.0 * u) * (1.0 - sv) + 32.0 * sv
            base_b = (29.0 * (1.0 - u) + 30.0 * u) * (1.0 - sv) + 20.0 * sv

            # Lamp radial warmth
            dx = x - lx
            dy = y - ly
            dist = math.hypot(dx, dy)
            angle = math.atan2(dy, dx)
            cone = max(0.0, math.sin(angle)) if dy > 0 else 0.0
            lamp_factor = math.exp(-((dist - 80.0) / 320.0) ** 2) * (0.35 + 0.65 * cone) * (1.0 - sv * 0.45)

            lamp_r = 78.0 * lamp_factor
            lamp_g = 42.0 * lamp_factor
            lamp_b = 10.0 * lamp_factor

            # Damask texture detail
            td = tex_delta[y % th][x % tw]
            grain = random.gauss(0, 1.0)

            recon_r = min(255, max(0, int(round(base_r + lamp_r + td[0] + grain))))
            recon_g = min(255, max(0, int(round(base_g + lamp_g + td[1] + grain))))
            recon_b = min(255, max(0, int(round(base_b + lamp_b + td[2] + grain))))

            orig = ref.getpixel((x, y))
            final_pixel = (
                int(round(orig[0] * (1.0 - alpha) + recon_r * alpha)),
                int(round(orig[1] * (1.0 - alpha) + recon_g * alpha)),
                int(round(orig[2] * (1.0 - alpha) + recon_b * alpha)),
            )
            inpaint_img.putpixel((x, y), final_pixel)

    # Save to public assets
    inpaint_img.save(out_repaired, format='PNG', optimize=True)
    inpaint_img.save(out_clean, format='PNG', optimize=True)
    print('Pristine background successfully updated!')

if __name__ == '__main__':
    generate()
