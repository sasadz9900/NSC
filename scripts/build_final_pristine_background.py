import math
import random
from PIL import Image, ImageFilter

def build():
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

    # 2. Solve head area with Laplace relaxation
    # Head region: x in [612, 828], y in [228, 342]
    hw = 828 - 612 + 1
    hh = 342 - 228 + 1
    grid_r = [[0.0]*hw for _ in range(hh)]
    grid_g = [[0.0]*hw for _ in range(hh)]
    grid_b = [[0.0]*hw for _ in range(hh)]

    # Top boundary: clamp chalk heart rays if any
    top_p = []
    for ix in range(hw):
        p = ref.getpixel((612 + ix, 227))
        # if bright chalk ray:
        if p[0] > 50 or p[1] > 50:
            top_p.append((28.0, 38.0, 24.0))
        else:
            top_p.append((float(p[0]), float(p[1]), float(p[2])))

    left_p = [ref.getpixel((611, 228 + iy)) for iy in range(hh)]
    right_p = [ref.getpixel((829, 228 + iy)) for iy in range(hh)]
    bot_p = []
    for ix in range(hw):
        u = ix / (hw - 1.0)
        lp = left_p[-1]
        rp = right_p[-1]
        bot_p.append((
            lp[0] * (1.0 - u) + rp[0] * u,
            lp[1] * (1.0 - u) + rp[1] * u,
            lp[2] * (1.0 - u) + rp[2] * u,
        ))

    # Initialize grid with Coons surface
    c00 = top_p[0]
    c10 = top_p[-1]
    c01 = bot_p[0]
    c11 = bot_p[-1]

    for iy in range(hh):
        v = iy / (hh - 1.0)
        for ix in range(hw):
            u = ix / (hw - 1.0)
            c_t = top_p[ix]
            c_b = bot_p[ix]
            c_l = left_p[iy]
            c_r = right_p[iy]
            r = (1.0 - v) * c_t[0] + v * c_b[0] + (1.0 - u) * c_l[0] + u * c_r[0] -                 ((1.0 - u) * (1.0 - v) * c00[0] + u * (1.0 - v) * c10[0] + (1.0 - u) * v * c01[0] + u * v * c11[0])
            g = (1.0 - v) * c_t[1] + v * c_b[1] + (1.0 - u) * c_l[1] + u * c_r[1] -                 ((1.0 - u) * (1.0 - v) * c00[1] + u * (1.0 - v) * c10[1] + (1.0 - u) * v * c01[1] + u * v * c11[1])
            b = (1.0 - v) * c_t[2] + v * c_b[2] + (1.0 - u) * c_l[2] + u * c_r[2] -                 ((1.0 - u) * (1.0 - v) * c00[2] + u * (1.0 - v) * c10[2] + (1.0 - u) * v * c01[2] + u * v * c11[2])
            grid_r[iy][ix] = r
            grid_g[iy][ix] = g
            grid_b[iy][ix] = b

    # Relax
    for it in range(250):
        for iy in range(1, hh - 1):
            for ix in range(1, hw - 1):
                grid_r[iy][ix] = 0.25 * (grid_r[iy][ix-1] + grid_r[iy][ix+1] + grid_r[iy-1][ix] + grid_r[iy+1][ix])
                grid_g[iy][ix] = 0.25 * (grid_g[iy][ix-1] + grid_g[iy][ix+1] + grid_g[iy-1][ix] + grid_g[iy+1][ix])
                grid_b[iy][ix] = 0.25 * (grid_b[iy][ix-1] + grid_b[iy][ix+1] + grid_b[iy-1][ix] + grid_b[iy+1][ix])

    # 3. Model for the main sofa body
    # Top boundary at y = 340 (under backrest)
    # Bottom boundary at y = 844 (meeting torn paper) / 854 (wheel columns)
    def model_pixel(x, y):
        v = (y - 340.0) / (844.0 - 340.0)
        v = max(0.0, min(1.0, v))
        sv = 0.5 * (1.0 - math.cos(math.pi * v))

        # At top y=340:
        # left wall is (17, 24, 14), right wall under lamp is (78, 53, 16)
        u = (x - 191.0) / (1187.0 - 191.0)
        u = max(0.0, min(1.0, u))

        # Lamp illumination centered at (985, 230)
        lx, ly = 985.0, 230.0
        dx = x - lx
        dy = y - ly
        dist = math.hypot(dx, dy)
        angle = math.atan2(dy, dx)
        cone = (max(0.0, math.sin(angle)) ** 0.85) if dy > 0 else 0.5
        f_lamp = math.exp(-((dist / 310.0) ** 2)) * (0.3 + 0.7 * cone)

        base_r = (18.0 * (1.0 - u) + 24.0 * u) * (1.0 - sv) + 22.0 * sv
        base_g = (25.0 * (1.0 - u) + 32.0 * u) * (1.0 - sv) + 30.0 * sv
        base_b = (15.0 * (1.0 - u) + 20.0 * u) * (1.0 - sv) + 18.0 * sv

        r = base_r + 62.0 * f_lamp * (1.0 - sv * 0.45)
        g = base_g + 28.0 * f_lamp * (1.0 - sv * 0.45)
        b = base_b + 4.0 * f_lamp * (1.0 - sv * 0.45)
        return (r, g, b)

    result_bg = ref.copy()
    random.seed(42)

    for y in range(220, 860):
        for x in range(191, 1188):
            # Check if inside head or body
            is_head = (612 <= x <= 828) and (228 <= y <= 342)
            
            if 612 <= x <= 828:
                dist_c = abs(x - 720) / 105.0
                corner_y = 228 + int(10 * (dist_c ** 4))
                y_t = corner_y
            else:
                y_t = 340

            if (250 <= x <= 320) or (1060 <= x <= 1130):
                y_b = 854
            else:
                y_b = 844

            if y < y_t or y >= y_b:
                continue

            # Compute inpainting color
            if is_head:
                ix = x - 612
                iy = y - 228
                r_val = grid_r[iy][ix]
                g_val = grid_g[iy][ix]
                b_val = grid_b[iy][ix]
            else:
                r_val, g_val, b_val = model_pixel(x, y)

            td = tex_delta[y % th][x % tw]
            grain = random.gauss(0, 0.8)

            final_r = min(255, max(0, int(round(r_val + td[0] + grain))))
            final_g = min(255, max(0, int(round(g_val + td[1] + grain))))
            final_b = min(255, max(0, int(round(b_val + td[2] + grain))))

            # Edge feathering
            d_top = y - y_t
            d_bot = y_b - y
            d_left = x - 191
            d_right = 1187 - x
            min_d = min(d_top, d_bot, d_left, d_right)

            feather = 10
            if min_d >= feather:
                alpha = 1.0
            else:
                alpha = 0.5 * (1.0 - math.cos(math.pi * (min_d / float(feather))))

            orig = ref.getpixel((x, y))
            blended = (
                int(round(orig[0] * (1.0 - alpha) + final_r * alpha)),
                int(round(orig[1] * (1.0 - alpha) + final_g * alpha)),
                int(round(orig[2] * (1.0 - alpha) + final_b * alpha)),
            )
            result_bg.putpixel((x, y), blended)

    # Save to public assets
    result_bg.save(out_repaired, format='PNG', optimize=True)
    result_bg.save(out_clean, format='PNG', optimize=True)
    print('Pristine background built and saved!')

if __name__ == '__main__':
    build()
