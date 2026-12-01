import math
import random
from PIL import Image, ImageFilter

def build():
    ref_path = r'public/assets/nsc/page03/references/original_full_scene_reference.png'
    out_path = r'public/assets/nsc/page03/background/the_sofa_background_clean_repaired.png'
    out_clean_path = r'public/assets/nsc/page03/background/the_sofa_background_clean.png'

    ref = Image.open(ref_path).convert('RGB')
    w, h = ref.size
    print('Ref loaded:', w, h)

    # 1. Texture delta from authentic clean wall
    tex_crop = ref.crop((220, 160, 580, 310))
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

    # 2. Determine mask boundaries
    # x in [186, 1192]
    # Head x in [615, 825]: y_top = 232
    # Body: y_top = 342
    # Bottom: torn paper edge or wheel bottom
    mask = Image.new('L', (w, h), 0)
    for x in range(186, 1192):
        if 615 <= x <= 825:
            # head shape with slightly rounded top corners
            # center at 720, half-width 105
            dist_c = abs(x - 720) / 105.0
            corner_y = 232 + int(12 * (dist_c ** 4))
            y_top = min(342, corner_y)
        else:
            y_top = 342

        # Bottom boundary
        # If wheel column:
        if (255 <= x <= 315) or (1065 <= x <= 1125):
            y_bot = 854
        else:
            # Scan for torn paper
            y_bot = 832
            for y in range(805, 860):
                p = ref.getpixel((x, y))
                # Tan torn paper fiber or red paper
                if (p[0] > 115 and p[1] > 90 and p[2] > 65) or (p[0] > 95 and p[1] < 45 and p[2] < 45):
                    y_bot = y
                    break
            y_bot = min(846, max(820, y_bot))

        for y in range(y_top, y_bot):
            mask.putpixel((x, y), 255)

    print('Mask defined. Inpainted area count:', sum(1 for p in mask.getdata() if p == 255))

    # 3. Create a 4x downsampled grid for Laplace harmonic solver
    ds = 4
    gw = (w + ds - 1) // ds
    gh = (h + ds - 1) // ds

    # Grid holds (r, g, b) floats
    # is_fixed: boolean
    grid_r = [[0.0]*gw for _ in range(gh)]
    grid_g = [[0.0]*gw for _ in range(gh)]
    grid_b = [[0.0]*gw for _ in range(gh)]
    fixed = [[True]*gw for _ in range(gh)]

    for gy in range(gh):
        y = min(h - 1, gy * ds)
        for gx in range(gw):
            x = min(w - 1, gx * ds)
            m = mask.getpixel((x, y))
            p = ref.getpixel((x, y))
            grid_r[gy][gx] = float(p[0])
            grid_g[gy][gx] = float(p[1])
            grid_b[gy][gx] = float(p[2])
            if m == 255:
                fixed[gy][gx] = False

    # Also for bottom boundary of fixed cells, ensure they reflect the floor green tone
    # instead of the red wheel pixels
    for gy in range(gh):
        y = min(h - 1, gy * ds)
        for gx in range(gw):
            x = min(w - 1, gx * ds)
            if fixed[gy][gx] and y >= 820:
                p = (grid_r[gy][gx], grid_g[gy][gx], grid_b[gy][gx])
                # If reddish (wheel remnant on boundary):
                if p[0] > 100 and p[1] < 50 and p[2] < 50:
                    # set to floor dark green
                    grid_r[gy][gx] = 24.0
                    grid_g[gy][gx] = 32.0
                    grid_b[gy][gx] = 20.0

    print('Starting SOR Laplace relaxation on downsampled grid...')
    omega = 1.82
    for it in range(350):
        for gy in range(1, gh - 1):
            row_fix = fixed[gy]
            row_r = grid_r[gy]
            row_g = grid_g[gy]
            row_b = grid_b[gy]
            
            up_r = grid_r[gy - 1]
            up_g = grid_g[gy - 1]
            up_b = grid_b[gy - 1]
            
            dn_r = grid_r[gy + 1]
            dn_g = grid_g[gy + 1]
            dn_b = grid_b[gy + 1]
            
            for gx in range(1, gw - 1):
                if not row_fix[gx]:
                    avg_r = 0.25 * (row_r[gx - 1] + row_r[gx + 1] + up_r[gx] + dn_r[gx])
                    avg_g = 0.25 * (row_g[gx - 1] + row_g[gx + 1] + up_g[gx] + dn_g[gx])
                    avg_b = 0.25 * (row_b[gx - 1] + row_b[gx + 1] + up_b[gx] + dn_b[gx])
                    
                    row_r[gx] += omega * (avg_r - row_r[gx])
                    row_g[gx] += omega * (avg_g - row_g[gx])
                    row_b[gx] += omega * (avg_b - row_b[gx])

    print('Relaxation complete. Building smooth field image...')
    low_field = Image.new('RGB', (gw, gh))
    for gy in range(gh):
        for gx in range(gw):
            r = min(255, max(0, int(round(grid_r[gy][gx]))))
            g = min(255, max(0, int(round(grid_g[gy][gx]))))
            b = min(255, max(0, int(round(grid_b[gy][gx]))))
            low_field.putpixel((gx, gy), (r, g, b))

    # Upsample with bicubic to original dimensions (1671 x 941)
    smooth_field = low_field.resize((w, h), Image.BICUBIC)

    # Blur the mask slightly to create an organic, feather transition
    # Gaussian blur radius 10 on mask
    feathered_mask = mask.filter(ImageFilter.GaussianBlur(radius=8))

    # 4. Composite the inpainted result onto ref
    result = ref.copy()
    random.seed(12345)

    for y in range(h):
        for x in range(w):
            alpha = feathered_mask.getpixel((x, y)) / 255.0
            if alpha > 0.001:
                orig_c = ref.getpixel((x, y))
                smooth_c = smooth_field.getpixel((x, y))
                
                # Chalkboard high frequency grain
                td = tex_delta[y % th][x % tw]
                # Modulate grain slightly with subtle Gaussian noise for organic non-repeating look
                grain = random.gauss(0, 1.2)
                
                final_r = min(255, max(0, int(round(smooth_c[0] + td[0] * 0.85 + grain))))
                final_g = min(255, max(0, int(round(smooth_c[1] + td[1] * 0.85 + grain))))
                final_b = min(255, max(0, int(round(smooth_c[2] + td[2] * 0.85 + grain))))
                
                blended = (
                    int(round(orig_c[0] * (1.0 - alpha) + final_r * alpha)),
                    int(round(orig_c[1] * (1.0 - alpha) + final_g * alpha)),
                    int(round(orig_c[2] * (1.0 - alpha) + final_b * alpha)),
                )
                result.putpixel((x, y), blended)

    # Save to both paths
    result.save(out_path, format='PNG', optimize=True)
    result.save(out_clean_path, format='PNG', optimize=True)
    print('Seamless background saved to:', out_path)

if __name__ == '__main__':
    build()
