import math
import random
from PIL import Image, ImageFilter

def solve_background():
    ref = Image.open('public/assets/nsc/page03/references/original_full_scene_reference.png').convert('RGB')
    w, h = ref.size
    print('Ref loaded:', w, h)

    # 1. First, let us detect the exact torn paper top edge across x in [0, w-1]
    # Torn paper is tan/white/red (lum or r/g ratio high compared to dark green wall)
    paper_top = [h] * w
    for x in range(w):
        for y in range(780, h):
            p = ref.getpixel((x, y))
            # Torn paper fiber is light tan: r>100, g>80, b>60
            # Red paper below is r>100, g<60, b<60
            if (p[0] > 110 and p[1] > 85 and p[2] > 60) or (p[0] > 95 and p[1] < 45 and p[2] < 45):
                paper_top[x] = y
                break

    print('Paper top detected. Sample x=300:', paper_top[300], 'x=600:', paper_top[600], 'x=900:', paper_top[900])

if __name__ == '__main__':
    solve_background()
