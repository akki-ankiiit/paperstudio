import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from texture_lib import fnoise, save_rgb

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "assets", "textures", "paper")
os.makedirs(OUT, exist_ok=True)


def paper_fibers():
    S = 1024
    rng = np.random.default_rng(101)
    img = 238 + 6 * fnoise(rng, 0.8, shape=(S, S)) + 5 * fnoise(rng, 80, shape=(S, S))
    for _ in range(6000):
        L = int(rng.integers(6, 31))
        x0, y0 = rng.uniform(0, S, 2)
        th = rng.uniform(0, 2 * np.pi) + np.concatenate([[0], np.cumsum(rng.normal(0, 0.12, L))])
        xs = np.floor(x0 + np.concatenate([[0], np.cumsum(np.cos(th[1:]))]) + 0.5).astype(int) % S
        ys = np.floor(y0 + np.concatenate([[0], np.cumsum(np.sin(th[1:]))]) + 0.5).astype(int) % S
        v = rng.uniform(205, 228)
        img[ys, xs] = img[ys, xs] * 0.65 + v * 0.35
    img = np.clip(img, 0, 255)
    save_rgb(os.path.join(OUT, "paper-fibers.webp"), img, img, img, quality=92)


def paper_tooth():
    rng = np.random.default_rng(102)
    t = np.clip(128 + 22 * fnoise(rng, 0.7), 0, 255)
    save_rgb(os.path.join(OUT, "paper-tooth.webp"), t, t, t, quality=92)


def ink_distress():
    rng = np.random.default_rng(103)
    base = np.clip(255 + 8 * fnoise(rng, 50), 225, 255)
    n = fnoise(rng, 0.9)
    t = np.quantile(n, 0.93)
    alpha = np.clip((n - t) / 0.3, 0, 1)
    val = 90 + 110 * np.clip(0.5 + 0.3 * fnoise(rng, 3), 0, 1)
    out = base * (1 - alpha) + val * alpha
    arr = np.clip(np.round(out), 0, 255).astype(np.uint8)
    Image.fromarray(arr, mode="L").save(os.path.join(OUT, "ink-distress.png"))


if __name__ == "__main__":
    paper_fibers()
    print("wrote paper-fibers.webp")
    paper_tooth()
    print("wrote paper-tooth.webp")
    ink_distress()
    print("wrote ink-distress.png")
