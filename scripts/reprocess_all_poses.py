import os
import collections
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

def remove_bg(img_path):
    img = Image.open(img_path).convert('RGBA')
    w, h = img.size
    pix = img.load()
    visited = set()
    queue = collections.deque()
    for x in range(w):
        queue.append((x, 0))
        queue.append((x, 1))
    for y in range(h):
        queue.append((0, y))
        queue.append((1, y))
        queue.append((w - 1, y))
        queue.append((w - 2, y))

    def is_bg(r, g, b):
        maxC = max(r, g, b)
        minC = min(r, g, b)
        sat = maxC - minC
        brightness = (r + g + b) / 3
        return brightness > 190 and sat < 28

    while queue:
        x, y = queue.popleft()
        if (x, y) in visited:
            continue
        visited.add((x, y))
        r, g, b, a = pix[x, y]
        if is_bg(r, g, b):
            brightness = (r + g + b) / 3
            if brightness > 218:
                pix[x, y] = (0, 0, 0, 0)
            else:
                alpha = int(((218 - brightness) / 28) * 255)
                pix[x, y] = (r, g, b, max(0, min(255, alpha)))
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in visited:
                    queue.append((nx, ny))
    return img

def process_task(args):
    in_path, out_path = args
    transparent = remove_bg(in_path)
    resized = transparent.resize((1280, 720), Image.Resampling.LANCZOS)
    resized.save(out_path, 'WEBP', quality=88, method=3)
    return out_path

def main():
    frames = sorted(os.listdir('scripts/debug_all_video_frames'))
    out_dir = 'public/assets/nsc/frames'
    os.makedirs(out_dir, exist_ok=True)

    left_idxs = [int(round(42 - i * (42 - 2) / 18)) for i in range(18)]
    center_idx = 2
    right_idxs = [int(round(158 - (i + 1) * (158 - 130) / 18)) for i in range(18)]
    all_37 = left_idxs + [center_idx] + right_idxs

    tasks = []
    for pose_idx, frame_idx in enumerate(all_37):
        in_p = os.path.join('scripts/debug_all_video_frames', frames[frame_idx])
        out_p = os.path.join(out_dir, f'dense_pose_{pose_idx:02d}.webp')
        tasks.append((in_p, out_p))

    # Also update pose_center.webp
    tasks.append((
        os.path.join('scripts/debug_all_video_frames', frames[2]),
        os.path.join(out_dir, 'pose_center.webp')
    ))

    # Also create pose_down.webp from frame 163 (head tilted down looking at sign)
    tasks.append((
        os.path.join('scripts/debug_all_video_frames', frames[163]),
        os.path.join(out_dir, 'pose_down.webp')
    ))

    print(f"Starting parallel processing of {len(tasks)} frames...")
    workers = min(6, os.cpu_count() or 4)
    with ProcessPoolExecutor(max_workers=workers) as executor:
        for res in executor.map(process_task, tasks):
            print(f"Done: {os.path.basename(res)}")
    print("ALL POSES PROCESSED WITH CLEAN TRANSPARENCY!")

if __name__ == '__main__':
    main()

