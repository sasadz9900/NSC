from PIL import Image, ImageFilter

def inspect():
    im = Image.open('temp_repair_kit/references/04_new_five_medal_rack_reference.png')
    w, h = im.size
    print(f"Loaded image {w}x{h}")

    # Inspect bounds of rack
    # Left knob: around x in 0..150, y in 80..220
    # Right knob: around x in 1900..2048, y in 80..220
    # Top rail: y in 80..180
    # Bottom rail/base: y in 860..1270
    
    # Let's find exactly where the background vs rack pixels are.
    # The background is the dark green wall:
    # Characterized by:
    # - Low red (R < 55)
    # - Green slightly higher or dominant (G between 10 and 65, R < G or close)
    # - Low blue (B < 45)
    # - Low overall brightness (Luminance < 60)
    
    # Meanwhile:
    # Wood: Warm brown/amber (R > 70, R > G, R > B)
    # Gold knobs & medals: Bright gold (R > 130, G > 90)
    # Red ribbon: Saturated red (R > 100, R > G + 40, R > B + 40)
    # White ribbon: Bright white/cream (R > 140, G > 140, B > 140)
    # Green ribbon: Vivid emerald green (G > 60, G > R + 15, G > B + 15)
    
    # Let's test a segmentation function
    return im

inspect()
