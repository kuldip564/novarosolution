"""
Crop the card's Blender renders to their visible pixels and save them as small WebP files.

  python3 scripts/card-3d/to_webp.py <png-dir> frontend/public/images/card

Needs Pillow. Each output keeps its alpha channel and is at most MAX_SIDE pixels on its long
side: enough for the largest size the card page shows it at on a 2x screen.
"""

import os
import sys

from PIL import Image

MAX_SIDE = 440
PAD = 6

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)

for name in sorted(os.listdir(src)):
    if not name.endswith(".png"):
        continue
    image = Image.open(os.path.join(src, name)).convert("RGBA")
    # Ignore the faint denoiser haze so the crop hugs the object.
    box = image.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    left, top, right, bottom = box
    image = image.crop((max(left - PAD, 0), max(top - PAD, 0), min(right + PAD, image.width), min(bottom + PAD, image.height)))
    image.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    out = os.path.join(dst, name.replace(".png", ".webp"))
    image.save(out, "WEBP", quality=84, alpha_quality=90, method=6)
    print(f"{out}  {image.width}x{image.height}  {os.path.getsize(out) // 1024} KB")
