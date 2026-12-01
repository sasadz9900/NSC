import math
import random
from PIL import Image, ImageFilter

def reconstruct_clean_plate():
    ref_path = r'public\assets\nsc\page03\references\original_full_scene_reference.png'
    out_repaired_path = r'public\assets\nsc\page03\background\the_sofa_background_clean_repaired.png'
    out_clean_path = r'public\assets\nsc\page03\background\the_sofa_background_clean.png'

    ref_img = Image.open(ref_path).convert('RGB')
    w, h = ref_img.size

    # 1. Texture noise from genuine chalkboard wall
    tex_crop = ref_img.crop((320, 160, 580, 290))
    tex_w, tex_h = tex_crop.size
    tex_low = tex_crop.filter(ImageFilter.GaussianBlur(radius=8))

    tex_delta = []
    for ty in range(tex_h):
        row = []
        for tx in range(tex_w):
            c_orig = tex_crop.getpixel((tx, ty))
            c_low = tex_low.getpixel((tx, ty))
            delta = (c_orig[0] - c_low[0], c_orig[1] - c_low[1], c_orig[2] - c_low[2])
            row.append(delta)
        tex_delta.append(row)

    # 2. Reconstruct zone: x in [95, 1206], y in [316, 856]
    bx1, bx2 = 95, 1206
    by1, by2 = 316, 856
    bw = bx2 - bx1 + 1
    bh = by2 - by1 + 1

    lx, ly = 985, 230

    result_img = ref_img.copy()
    random.seed(1337)

    for iy in range(bh):
        y = by1 + iy
        vy = iy / (bh - 1.0)

        for ix in range(bw):
            x = bx1 + ix
            ux = ix / (bw - 1.0)

            if x < 95:
                continue

            # Lamp distance & warmth
            dist_lamp = math.hypot(x - lx, y - ly)
            lamp_factor = math.exp(-((dist_lamp / 430.0) ** 1.85))
            if y > ly:
                angle = math.atan2(y - ly, x - lx)
                lamp_dir = max(0.0, math.sin(angle))
                lamp_factor *= (0.65 + 0.35 * lamp_dir)

            # Continuous baseline chalkboard wall with lamp glow
            base_r = 18.5 + 34.0 * lamp_factor
            base_g = 27.0 + 26.0 * lamp_factor
            base_b = 16.5 + 10.0 * lamp_factor

            # Floor contact shadow gradient at bottom (y > 842)
            if y > 842:
                shadow_t = min(1.0, (y - 842) / 12.0)
                base_r *= (1.0 - 0.78 * shadow_t)
                base_g *= (1.0 - 0.78 * shadow_t)
                base_b *= (1.0 - 0.78 * shadow_t)

            # Chalkboard grain
            tx = (ix * 2 + int(math.sin(iy * 0.08) * 12)) % tex_w
            ty = (iy * 2 + int(math.cos(ix * 0.08) * 12)) % tex_h
            delta = tex_delta[ty][tx]

            final_r = min(255, max(0, int(base_r + delta[0] * 0.75)))
            final_g = min(255, max(0, int(base_g + delta[1] * 0.75)))
            final_b = min(255, max(0, int(base_b + delta[2] * 0.75)))

            # Seamless feathering only at exterior boundaries where genuine artwork exists:
            # - Top (y < 334 and x >= 265) -> blend into genuine wall above sofa
            if iy < 18 and x >= 265:
                orig = ref_img.getpixel((x, y))
                # Only blend if orig is green wall, not red title
                if not (orig[0] > 180 and orig[1] > 120):
                    alpha = 0.5 * (1.0 - math.cos(math.pi * (iy / 18.0)))
                    final_r = int(orig[0] * (1.0 - alpha) + final_r * alpha)
                    final_g = int(orig[1] * (1.0 - alpha) + final_g * alpha)
                    final_b = int(orig[2] * (1.0 - alpha) + final_b * alpha)

            # - Right (x >= 1200) -> blend into genuine wall at note edge
            if x >= 1200:
                alpha = min(1.0, (x - 1200) / 5.0)
                orig = ref_img.getpixel((x, y))
                final_r = int(final_r * (1.0 - alpha) + orig[0] * alpha)
                final_g = int(final_g * (1.0 - alpha) + orig[1] * alpha)
                final_b = int(final_b * (1.0 - alpha) + orig[2] * alpha)

            # - Left (x in [95, 114]) -> blend into red torn paper border
            if x < 115:
                alpha = min(1.0, (x - 95) / 20.0)
                sample_y = 260 + (y % 70)
                c_red = ref_img.getpixel((x, sample_y))
                final_r = int(c_red[0] * (1.0 - alpha) + final_r * alpha)
                final_g = int(c_red[1] * (1.0 - alpha) + final_g * alpha)
                final_b = int(c_red[2] * (1.0 - alpha) + final_b * alpha)

            result_img.putpixel((x, y), (final_r, final_g, final_b))

    # 3. Clean up floor shadow & caster wheel remnants
    for dy in range(846, 887):
        for dx in range(180, 325):
            p = result_img.getpixel((dx, dy))
            is_wheel = (p[0] > 40 and p[0] > p[1] * 1.5) or (p[0] > 60 and p[1] < 50)
            if is_wheel or dy <= 854:
                clean_sample = ref_img.getpixel((dx + 160, dy))
                if not (clean_sample[0] > 40 and clean_sample[0] > clean_sample[1] * 1.5):
                    result_img.putpixel((dx, dy), clean_sample)

    for dy in range(846, 887):
        for dx in range(1060, 1145):
            p = result_img.getpixel((dx, dy))
            is_wheel = (p[0] > 40 and p[0] > p[1] * 1.5) or (p[0] > 60 and p[1] < 50)
            if is_wheel or dy <= 854:
                clean_sample = ref_img.getpixel((dx - 100, dy))
                if not (clean_sample[0] > 40 and clean_sample[0] > clean_sample[1] * 1.5):
                    result_img.putpixel((dx, dy), clean_sample)

    # 4. Inpaint the baked guitar from the background clean plate
    guitar_cutout = Image.open(r'public\assets\nsc\page03\guitar\nsc_guitar_floral_cutout.png')
    gw, gh = guitar_cutout.size
    
    repaired_clean_plate = result_img.copy()

    for gy in range(gh):
        for gx in range(gw):
            gp = guitar_cutout.getpixel((gx, gy))
            if gp[3] > 15:
                sx = 4 + gx
                sy = 352 + gy
                if sx >= w or sy >= h:
                    continue

                if sx < 92:
                    sample_sy = 260 + (sy % 70)
                    bg_col = ref_img.getpixel((sx, sample_sy))
                elif sx < 112:
                    u = (sx - 92) / 20.0
                    sample_sy = 260 + (sy % 70)
                    c_red = ref_img.getpixel((sx, sample_sy))
                    c_green = result_img.getpixel((sx + 65, min(by2 - 10, sy)))
                    bg_col = (
                        int(c_red[0] * (1.0 - u) + c_green[0] * u),
                        int(c_red[1] * (1.0 - u) + c_green[1] * u),
                        int(c_red[2] * (1.0 - u) + c_green[2] * u)
                    )
                else:
                    wall_x = min(bx2 - 20, sx + 80)
                    wall_y = min(by2 - 10, max(by1 + 10, sy))
                    bg_col = result_img.getpixel((wall_x, wall_y))

                if sy > 846:
                    floor_u = min(1.0, (sy - 846) / 25.0)
                    floor_col = result_img.getpixel((min(w - 1, sx + 220), sy))
                    bg_col = (
                        int(bg_col[0] * (1.0 - floor_u) + floor_col[0] * floor_u),
                        int(bg_col[1] * (1.0 - floor_u) + floor_col[1] * floor_u),
                        int(bg_col[2] * (1.0 - floor_u) + floor_col[2] * floor_u)
                    )

                repaired_clean_plate.putpixel((sx, sy), bg_col)

    repaired_clean_plate.save(out_repaired_path, format='PNG', optimize=True)
    repaired_clean_plate.save(out_clean_path, format='PNG', optimize=True)
    print('Flawless background plate saved successfully!')

if __name__ == '__main__':
    reconstruct_clean_plate()
