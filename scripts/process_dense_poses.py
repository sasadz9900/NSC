import os
import collections
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

def process_one(args):
    idx, file_name, out_name = args
    in_path = os.path.join('temp_all_frames', file_name)
    out_path = os.path.join('public/assets/nsc/frames', out_name)

    img = Image.open(in_path).convert('RGBA')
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

    resized = img.resize((1280, 720), Image.Resampling.LANCZOS)
    resized.save(out_path, 'WEBP', quality=88, method=3)
    return out_name

def main():
    files = sorted(os.listdir('temp_all_frames'))

    # Target: 37 dense frames (18 left, 1 center, 18 right)
    left_indices = [int(31 + i * (82 - 31) / 18) for i in range(18)]
    center_index = 82 # frame_0083
    right_indices = [int(83 + (i + 1) * (128 - 83) / 18) for i in range(18)]

    selected_indices = left_indices + [center_index] + right_indices

    tasks = []
    for out_idx, frame_idx in enumerate(selected_indices):
        tasks.append((out_idx, files[frame_idx], f'dense_pose_{out_idx:02d}.webp'))

    print(f'Starting processing of {len(tasks)} dense poses...')
    workers = min(6, os.cpu_count() or 4)
    with ProcessPoolExecutor(max_workers=workers) as executor:
        for res in executor.map(process_one, tasks):
            print(f'Processed: {res}')

    print('All dense frames processed successfully!')

if __name__ == '__main__':
    main()

