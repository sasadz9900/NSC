import math
import random
from PIL import Image, ImageFilter, ImageDraw

def repair_background():
    clean_path = r'public\assets\nsc\page03\background\the_sofa_background_clean.png'
    ref_path = r'public\assets\nsc\page03\references\original_full_scene_reference.png'
    out_path = r'public\assets\nsc\page03\background\the_sofa_background_clean_repaired.png'

    clean_img = Image.open(clean_path).convert('RGB')
    ref_img = Image.open(ref_path).convert('RGB')
    w, h = clean_img.size

    # We will build our repaired image starting from the reference image outside the sofa area,
    # and the clean image where it has valid background.
    # Note that outside the sofa area, clean_img and ref_img are identical, EXCEPT:
    # clean_img has the dark rectangular defect inside x in [183, 1180], y in [344, 846]
    # and wheel remnants at y in [846, 860].
    
    # 1. First, let's extract pristine texture details from clean green wall:
    # Region x in [220, 680], y in [150, 320] is pure pristine chalkboard wall.
    texture_crop = clean_img.crop((220, 150, 680, 320))
    # Gaussian blur to get low-frequency lighting of the texture crop
    texture_low = texture_crop.filter(ImageFilter.GaussianBlur(radius=6))
    
    tw, th = texture_crop.size
    # Compute high-frequency detail delta
    texture_delta = []
    for ty in range(th):
        row = []
        for tx in range(tw):
            c_orig = texture_crop.getpixel((tx, ty))
            c_low = texture_low.getpixel((tx, ty))
            delta = (c_orig[0] - c_low[0], c_orig[1] - c_low[1], c_orig[2] - c_low[2])
            row.append(delta)
        texture_delta.append(row)

    # 2. Transfinite Coons interpolation for the central sofa defect:
    # Box bounds:
    bx1 = 170
    bx2 = 1205
    by1 = 338
    by2 = 862
    bw = bx2 - bx1 + 1
    bh = by2 - by1 + 1

    # Sample top boundary (y = by1): clean genuine wall with lamp glow
    # We sample a 5-pixel average around by1 for stability
    top_colors = []
    for x in range(bx1, bx2 + 1):
        cols = [clean_img.getpixel((x, y)) for y in range(by1 - 3, by1 + 1)]
        top_colors.append((
            sum(c[0] for c in cols) / len(cols),
            sum(c[1] for c in cols) / len(cols),
            sum(c[2] for c in cols) / len(cols)
        ))

    # Sample bottom boundary (y = by2): clean floor/bottom torn paper border
    bottom_colors = []
    for x in range(bx1, bx2 + 1):
        cols = [clean_img.getpixel((x, y)) for y in range(by2, min(h - 1, by2 + 4))]
        bottom_colors.append((
            sum(c[0] for c in cols) / len(cols),
            sum(c[1] for c in cols) / len(cols),
            sum(c[2] for c in cols) / len(cols)
        ))

    # Sample left boundary (x = bx1): left green wall / red paper border
    left_colors = []
    for y in range(by1, by2 + 1):
        cols = [clean_img.getpixel((x, y)) for x in range(bx1 - 3, bx1 + 1)]
        left_colors.append((
            sum(c[0] for c in cols) / len(cols),
            sum(c[1] for c in cols) / len(cols),
            sum(c[2] for c in cols) / len(cols)
        ))

    # Sample right boundary (x = bx2): wall next to the note
    right_colors = []
    for y in range(by1, by2 + 1):
        cols = [clean_img.getpixel((x, y)) for x in range(bx2, min(w - 1, bx2 + 4))]
        right_colors.append((
            sum(c[0] for c in cols) / len(cols),
            sum(c[1] for c in cols) / len(cols),
            sum(c[2] for c in cols) / len(cols)
        ))

    # Corners
    c00 = left_colors[0]
    c10 = right_colors[0]
    c01 = left_colors[-1]
    c11 = right_colors[-1]

    # Lamp radial light calculation
    # Lamp position is approximately (985, 230)
    lx, ly = 985, 230

    reconstructed_pixels = {}
    random.seed(42)

    for iy in range(bh):
        y = by1 + iy
        v = iy / (bh - 1.0)
        # Smooth cosine weight
        sv = 0.5 * (1.0 - math.cos(math.pi * v))
        
        # In the upper 40% of the box, we want stronger influence from the top lamp lighting
        # Lamp distance and cone calculation:
        for ix in range(bw):
            x = bx1 + ix
            u = ix / (bw - 1.0)
            su = 0.5 * (1.0 - math.cos(math.pi * u))

            # Coons patch base color
            c_top = top_colors[ix]
            c_bot = bottom_colors[ix]
            c_left = left_colors[iy]
            c_right = right_colors[iy]

            # Coons surface formula
            r_coons = (1.0 - sv) * c_top[0] + sv * c_bot[0] + (1.0 - su) * c_left[0] + su * c_right[0] - \
                      ((1.0 - su) * (1.0 - sv) * c00[0] + su * (1.0 - sv) * c10[0] + (1.0 - su) * sv * c01[0] + su * sv * c11[0])
            g_coons = (1.0 - sv) * c_top[1] + sv * c_bot[1] + (1.0 - su) * c_left[1] + su * c_right[1] - \
                      ((1.0 - su) * (1.0 - sv) * c00[1] + su * (1.0 - sv) * c10[1] + (1.0 - su) * sv * c01[1] + su * sv * c11[1])
            b_coons = (1.0 - sv) * c_top[2] + sv * c_bot[2] + (1.0 - su) * c_left[2] + su * c_right[2] - \
                      ((1.0 - su) * (1.0 - sv) * c00[2] + su * (1.0 - sv) * c10[2] + (1.0 - su) * sv * c01[2] + su * sv * c11[2])

            # Lamp radial warmth enhancement (adds warm amber radiance centered at lamp)
            dist_lamp = math.hypot(x - lx, y - ly)
            angle_lamp = math.atan2(y - ly, x - lx)
            # Lamp cone is primarily downward (angle between 45 deg and 135 deg)
            is_downward = max(0.0, math.sin(angle_lamp))
            lamp_factor = math.exp(-((dist_lamp - 120.0) / 280.0) ** 2) * is_downward * (1.0 - sv * 0.7)
            
            warm_r = 18.0 * lamp_factor
            warm_g = 11.0 * lamp_factor
            warm_b = 3.0 * lamp_factor

            # High-frequency texture noise from genuine green wall
            tx = (ix * 3 + int(math.sin(iy * 0.05) * 20)) % tw
            ty = (iy * 3 + int(math.cos(ix * 0.05) * 20)) % th
            tdelta = texture_delta[ty][tx]

            final_r = min(255, max(0, int(r_coons + warm_r + tdelta[0])))
            final_g = min(255, max(0, int(g_coons + warm_g + tdelta[1])))
            final_b = min(255, max(0, int(b_coons + warm_b + tdelta[2])))

            reconstructed_pixels[(x, y)] = (final_r, final_g, final_b)

    # 3. Apply the reconstruction with edge feathering onto clean_img
    result_img = clean_img.copy()
    feather_size = 14

    for y in range(by1, by2 + 1):
        for x in range(bx1, bx2 + 1):
            recon = reconstructed_pixels.get((x, y))
            if recon is None:
                continue

            # Calculate distance from border for feathering
            d_left = x - bx1
            d_right = bx2 - x
            d_top = y - by1
            d_bottom = by2 - y
            min_dist = min(d_left, d_right, d_top, d_bottom)

            if min_dist >= feather_size:
                alpha = 1.0
            else:
                alpha = 0.5 * (1.0 - math.cos(math.pi * (min_dist / feather_size)))

            orig = clean_img.getpixel((x, y))
            blended = (
                int(orig[0] * (1.0 - alpha) + recon[0] * alpha),
                int(orig[1] * (1.0 - alpha) + recon[1] * alpha),
                int(orig[2] * (1.0 - alpha) + recon[2] * alpha),
            )
            result_img.putpixel((x, y), blended)

    # 4. Now clean up the red wheel fragments specifically at the bottom:
    # In original reference, wheels were at:
    # Left wheel: x in [180, 230], y in [800, 855]
    # Right wheel: x in [915, 1030], y in [845, 875]
    # And clean_img left wheel bits at x in [260, 290], y in [846, 860] and x in [1075, 1105], y in [846, 860]
    # Let's inspect rows 846..870 in those columns and ensure they blend into the floor/paper smoothly!
    for wx, wy in [(275, 852), (1090, 852)]:
        for dy in range(-8, 12):
            for dx in range(-25, 25):
                cur_x = wx + dx
                cur_y = wy + dy
                if 0 <= cur_x < w and 0 <= cur_y < h:
                    p = result_img.getpixel((cur_x, cur_y))
                    # If pixel is reddish (wheel remnant)
                    if p[0] > 110 and p[1] < 70 and p[2] < 70:
                        # Replace with floor tone sampled from adjacent clean area (e.g. cur_x + 35)
                        ref_p = result_img.getpixel((cur_x + 40, cur_y))
                        result_img.putpixel((cur_x, cur_y), ref_p)

    # 5. Clean up the guitar from the background clean plate:
    # Guitar bounding box: x in [0, 225], y in [350, 875]
    # The guitar sits over the red torn paper (x in [0, 110]) and green wall (x in [110, 225]).
    # Let's reconstruct the background behind the guitar so the independent guitar cutout sits on top!
    # Sample clean red paper from y in [240, 340], x in [0, 120]
    # Sample clean green wall from y in [340, 450], x in [120, 220]
    guitar_cutout = Image.open(r'public\assets\nsc\page03\guitar\nsc_guitar_floral_cutout.png')
    gcw, gch = guitar_cutout.size
    
    # We create a version of the background with guitar removed:
    guitar_clean_bg = result_img.copy()
    for gy in range(gch):
        for gx in range(gcw):
            gp = guitar_cutout.getpixel((gx, gy))
            if gp[3] > 20: # pixel belongs to guitar
                screen_x = 4 + gx
                screen_y = 352 + gy
                if screen_x < w and screen_y < h:
                    # Inpaint based on x:
                    # If screen_x < 90: red paper border
                    # If screen_x >= 90: green chalkboard wall
                    if screen_x < 90:
                        # Sample clean red paper above (e.g. at screen_y = 320 - (gy % 40))
                        sample_y = 280 + (screen_y % 50)
                        sample_x = screen_x
                        p_bg = result_img.getpixel((sample_x, sample_y))
                    elif screen_x < 115:
                        # Blend red paper and green wall
                        t = (screen_x - 90) / 25.0
                        p_red = result_img.getpixel((screen_x, 280 + (screen_y % 50)))
                        p_green = result_img.getpixel((screen_x + 100, min(by2 - 10, max(by1 + 10, screen_y))))
                        p_bg = (
                            int(p_red[0] * (1 - t) + p_green[0] * t),
                            int(p_red[1] * (1 - t) + p_green[1] * t),
                            int(p_red[2] * (1 - t) + p_green[2] * t),
                        )
                    else:
                        # Green wall with texture
                        p_bg = reconstructed_pixels.get((screen_x, screen_y), result_img.getpixel((screen_x + 60, min(by2 - 10, max(by1 + 10, screen_y)))))
                    
                    # If near bottom (y > 840), blend with bottom floor/paper
                    if screen_y > 840:
                        bfactor = (screen_y - 840) / 35.0
                        floor_p = result_img.getpixel((screen_x, min(h - 1, 875)))
                        p_bg = (
                            int(p_bg[0] * (1 - bfactor) + floor_p[0] * bfactor),
                            int(p_bg[1] * (1 - bfactor) + floor_p[1] * bfactor),
                            int(p_bg[2] * (1 - bfactor) + floor_p[2] * bfactor),
                        )
                    guitar_clean_bg.putpixel((screen_x, screen_y), p_bg)

    # Smooth the guitar inpainting region with a slight median / bilateral blur to eliminate noise
    guitar_clean_bg.save(out_path, format='PNG', optimize=True)
    print('Repaired background saved successfully to:', out_path)

    # Also save the version with guitar intact as reference / fallback
    intact_guitar_path = r'public\assets\nsc\page03\background\the_sofa_background_clean_repaired_with_guitar.png'
    result_img.save(intact_guitar_path, format='PNG', optimize=True)
    print('Intact guitar background saved to:', intact_guitar_path)

if __name__ == '__main__':
    repair_background()

