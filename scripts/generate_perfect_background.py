import math
import random
from PIL import Image, ImageFilter

def create_perfect_seamless_background():
    clean_path = r'public\assets\nsc\page03\background\the_sofa_background_clean_original_defective.png'
    ref_path = r'public\assets\nsc\page03\references\original_full_scene_reference.png'
    out_repaired_path = r'public\assets\nsc\page03\background\the_sofa_background_clean_repaired.png'
    out_with_guitar_path = r'public\assets\nsc\page03\background\the_sofa_background_clean_repaired_with_guitar.png'

    clean_img = Image.open(clean_path).convert('RGB')
    ref_img = Image.open(ref_path).convert('RGB')
    w, h = clean_img.size

    # -------------------------------------------------------------
    # 1. Sample genuine wall micro-texture (isotropic chalkboard dust & grain)
    # -------------------------------------------------------------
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

    # -------------------------------------------------------------
    # 2. Reconstruct the central sofa area with a continuous 2D field
    # Continuous box: x in [155, 1205], y in [325, 852]
    # -------------------------------------------------------------
    bx1, bx2 = 155, 1205
    by1, by2 = 325, 852
    bw = bx2 - bx1 + 1
    bh = by2 - by1 + 1

    lx, ly = 985, 230

    result_img = clean_img.copy()
    random.seed(42)

    for iy in range(bh):
        y = by1 + iy
        vy = iy / (bh - 1.0) # 0 at top, 1 at bottom

        for ix in range(bw):
            x = bx1 + ix
            ux = ix / (bw - 1.0) # 0 at left, 1 at right

            # Distance to lamp at (985, 230)
            dist_lamp = math.hypot(x - lx, y - ly)
            # Smooth gaussian falloff from lamp
            lamp_factor = math.exp(-((dist_lamp / 420.0) ** 1.9))
            # Directional weight (mostly downward cone)
            if y > ly:
                angle = math.atan2(y - ly, x - lx)
                lamp_dir = max(0.0, math.sin(angle))
                lamp_factor *= (0.6 + 0.4 * lamp_dir)

            # Continuous baseline chalkboard wall color
            # At top (y=325), genuine wall is around (20, 30, 18) to (42, 41, 20 near lamp)
            # Far left (x=160), wall is (18, 27, 16)
            # Far right (x=1200), wall is (20, 28, 17)
            # Bottom (y=848), wall transitions into floor shadow
            base_r = 19.0 + 26.0 * lamp_factor
            base_g = 28.0 + 20.0 * lamp_factor
            base_b = 16.5 + 8.0 * lamp_factor

            # Bottom floor shadow gradient (darker contact near bottom floor edge)
            if y > 840:
                shadow_t = min(1.0, (y - 840) / 10.0)
                base_r *= (1.0 - 0.75 * shadow_t)
                base_g *= (1.0 - 0.75 * shadow_t)
                base_b *= (1.0 - 0.75 * shadow_t)

            # High-frequency chalkboard grain
            tx = (ix * 2 + int(math.sin(iy * 0.08) * 12)) % tex_w
            ty = (iy * 2 + int(math.cos(ix * 0.08) * 12)) % tex_h
            delta = tex_delta[ty][tx]

            final_r = min(255, max(0, int(base_r + delta[0] * 0.75)))
            final_g = min(255, max(0, int(base_g + delta[1] * 0.75)))
            final_b = min(255, max(0, int(base_b + delta[2] * 0.75)))

            # Seamless wide feathering (radius 55px)
            d_edge = min(ix, bw - 1 - ix, iy, bh - 1 - iy)
            feather_r = 55
            if d_edge < feather_r:
                alpha = 0.5 * (1.0 - math.cos(math.pi * (d_edge / feather_r)))
                orig = clean_img.getpixel((x, y))
                final_r = int(orig[0] * (1.0 - alpha) + final_r * alpha)
                final_g = int(orig[1] * (1.0 - alpha) + final_g * alpha)
                final_b = int(orig[2] * (1.0 - alpha) + final_b * alpha)

            result_img.putpixel((x, y), (final_r, final_g, final_b))

    # -------------------------------------------------------------
    # 3. Clean up wheel remnants at the bottom
    # Left wheel area: x in [180, 320], y in [846, 886]
    # Right wheel area: x in [1060, 1140], y in [846, 886]
    # -------------------------------------------------------------
    for dy in range(846, 887):
        for dx in range(180, 321):
            p = result_img.getpixel((dx, dy))
            is_wheel = (p[0] > 40 and p[0] > p[1] * 1.5) or (p[0] > 60 and p[1] < 50)
            if is_wheel:
                clean_sample = clean_img.getpixel((dx + 160, dy))
                result_img.putpixel((dx, dy), clean_sample)

    for dy in range(846, 887):
        for dx in range(1060, 1141):
            p = result_img.getpixel((dx, dy))
            is_wheel = (p[0] > 40 and p[0] > p[1] * 1.5) or (p[0] > 60 and p[1] < 50)
            if is_wheel:
                clean_sample = clean_img.getpixel((dx - 100, dy))
                result_img.putpixel((dx, dy), clean_sample)

    # -------------------------------------------------------------
    # 4. Remove baked guitar so independent cutout tilts with zero ghosting
    # -------------------------------------------------------------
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
                    # Red torn paper border
                    sample_sy = 260 + (sy % 70)
                    bg_col = clean_img.getpixel((sx, sample_sy))
                elif sx < 112:
                    u = (sx - 92) / 20.0
                    sample_sy = 260 + (sy % 70)
                    c_red = clean_img.getpixel((sx, sample_sy))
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
    repaired_clean_plate.save(r'public\assets\nsc\page03\background\the_sofa_background_clean.png', format='PNG', optimize=True)
    result_img.save(out_with_guitar_path, format='PNG', optimize=True)
    print('Perfect seamless clean plate generated and saved!')

if __name__ == '__main__':
    create_perfect_seamless_background()
