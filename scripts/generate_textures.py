from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import random
from pathlib import Path

random.seed(42)
rng = np.random.default_rng(42)

output = Path("public/textures")
output.mkdir(parents=True, exist_ok=True)

size = 1024

noise = rng.normal(0, 2.8, (size, size, 1))
base = np.array([243, 239, 224], dtype=float)

pixels = np.clip(
    base + noise, 0, 255
).astype(np.uint8)

paper = Image.fromarray(pixels, "RGB")
draw = ImageDraw.Draw(paper, "RGBA")

for i in range(8500):
    x = random.randint(0, size - 1)
    y = random.randint(0, size - 1)
    length = random.uniform(0.5, 3.5)

    draw.line(
        (x, y, x + length, y + 1),
        fill=(86, 67, 41, random.randint(5, 23)),
        width=1
    )

for i in range(650):
    x = random.randint(0, size - 1)
    y = random.randint(0, size - 1)
    r = random.uniform(0.3, 1.1)

    draw.ellipse(
        (x, y, x + r, y + r),
        fill=(67, 54, 34, random.randint(15, 65))
    )

paper = paper.filter(ImageFilter.GaussianBlur(0.18))
paper.save(output / "paper.webp", quality=94)

grain = rng.integers(
    0, 255, (512, 512), dtype=np.uint8
)

Image.fromarray(grain).save(
    output / "grain.png"
)

print("Paper and grain textures generated.")
