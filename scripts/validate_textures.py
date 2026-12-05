import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIRS = [os.path.join(ROOT, "public", "assets", "textures", d) for d in ("materials", "paper")]
BUILD = os.path.join(ROOT, "scripts", "build")
SEAM_MAX = 1.6
TILE = 192


def seam(a):
    sx = np.abs(a[:, 0] - a[:, -1]).mean()
    ix = np.abs(np.diff(a, axis=1)).mean()
    sy = np.abs(a[0] - a[-1]).mean()
    iy = np.abs(np.diff(a, axis=0)).mean()
    return max(sx / max(ix, 1e-6), sy / max(iy, 1e-6))


def main():
    os.makedirs(BUILD, exist_ok=True)
    rows = []
    failed = False
    print(f"{'name':<22}{'size':<11}{'mode':<6}{'mean':<30}{'std':<30}{'seam':>6}")
    for d in DIRS:
        for name in sorted(os.listdir(d)):
            if not name.lower().endswith((".png", ".webp")):
                continue
            path = os.path.join(d, name)
            im = Image.open(path)
            mode = im.mode
            arr = np.asarray(im).astype(float)
            if arr.ndim == 2:
                arr = arr[..., None]
            means = " ".join(f"{m:.1f}" for m in arr.reshape(-1, arr.shape[2]).mean(0))
            stds = " ".join(f"{s:.1f}" for s in arr.reshape(-1, arr.shape[2]).std(0))
            s = seam(arr)
            if s > SEAM_MAX:
                failed = True
            print(f"{name:<22}{str(im.size[0])+'x'+str(im.size[1]):<11}{mode:<6}{means:<30}{stds:<30}{s:>6.2f}")
            rows.append((name, d, im, arr))

    font = ImageFont.load_default()
    cell_h = TILE + 18
    sheet = Image.new("RGB", (TILE + 3 * 96 + 40, cell_h * len(rows) + 10), (235, 235, 235))
    draw = ImageDraw.Draw(sheet)
    for i, (name, d, im, arr) in enumerate(rows):
        y = 10 + i * cell_h
        rgb = im.convert("RGB").resize((TILE, TILE), Image.LANCZOS)
        sheet.paste(rgb, (10, y))
        draw.text((10, y + TILE + 3), name, fill=(0, 0, 0), font=font)
        if arr.shape[2] == 3 and d.endswith("materials"):
            for c, lab in enumerate("RGB"):
                x = TILE + 20 + c * 96
                tile = Image.fromarray(np.clip(arr[..., c], 0, 255).astype(np.uint8), "L").resize((90, 90), Image.LANCZOS)
                sheet.paste(tile.convert("RGB"), (x, y + 2))
                draw.text((x, y + TILE - 8), lab, fill=(0, 0, 0), font=font)
    sheet.save(os.path.join(BUILD, "texture_contact.png"))
    print("contact sheet:", os.path.join(BUILD, "texture_contact.png"))
    if failed:
        print("FAIL: seam score >", SEAM_MAX)
        sys.exit(1)
    print("PASS")


if __name__ == "__main__":
    main()
