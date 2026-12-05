import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from texture_lib import fnoise, tnorm, dots, seg, smoothstep, save_rgb

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "assets", "textures", "materials")
N = 512
Y, X = np.mgrid[0:N, 0:N].astype(float)
os.makedirs(OUT, exist_ok=True)


def ch(n, amp):
    return 128 + amp * n


def ceramic():
    rng = np.random.default_rng(1)
    r = ch(fnoise(rng, 1), 10) - 25 * dots(N, N, rng, 150, 1, 1)
    g = ch(fnoise(rng, 40), 14)
    b = ch(fnoise(rng, 60), 8)
    return r, g, b


def graphite():
    rng = np.random.default_rng(2)
    r = ch(fnoise(rng, 3), 28)
    g = ch(fnoise(rng, 1), 18)
    b = ch(fnoise(rng, 50), 6)
    return r, g, b


def brushed():
    rng = np.random.default_rng(3)
    streak = fnoise(rng, 60, 0.6)
    bn = fnoise(rng, 60, 0.6)
    scr = np.zeros((N, N), bool)
    for _ in range(40):
        ang = np.deg2rad(rng.uniform(-25, 25))
        scr |= seg(N, N, rng.uniform(0, N), rng.uniform(0, N), ang, rng.uniform(40, 200))
    s = scr.astype(float)
    r = ch(streak, 30) - 18 * s
    g = ch(streak, 12) + 30 * s
    b = ch(bn, 4)
    return r, g, b


def brass():
    rng = np.random.default_rng(4)
    streak = fnoise(rng, 25, 0.6)
    gn = fnoise(rng, 25, 0.6)
    r = ch(streak, 16) - 30 * dots(N, N, rng, 300, 1, 2)
    g = ch(gn, 16)
    c = fnoise(rng, 28)
    q = np.quantile(c, 0.76)
    p = np.clip(0.5 + (c - q) / 0.2, 0, 1)
    b = np.clip(15 + 8 * fnoise(rng, 4) + 240 * p, 0, 255)
    return r, g, b


def clay():
    rng = np.random.default_rng(5)
    r = ch(fnoise(rng, 1.5), 26) - 35 * dots(N, N, rng, 400, 1, 2)
    g = ch(fnoise(rng, 2), 25)
    b = ch(fnoise(rng, 20), 16)
    return r, g, b


def jade():
    rng = np.random.default_rng(6)
    T = tnorm(fnoise(rng, 30))
    v = np.sin(2 * np.pi * (3 * X / N + 2 * Y / N) + 6 * T)
    b = 128 + 60 * (np.abs(v) ** 0.35 - 0.6) + 12 * fnoise(rng, 3)
    r = ch(fnoise(rng, 1), 5)
    g = ch(fnoise(rng, 20), 10)
    return r, g, b


def walnut():
    rng = np.random.default_rng(7)
    T = tnorm(fnoise(rng, 90, 6))
    gr = np.sin(2 * np.pi * (14 * Y / N) + 5 * T)
    lines = smoothstep(0.55, 0.95, (gr + 1) / 2)
    pores = dots(N, N, rng, 0, 1, 1)
    for _ in range(900):
        pores |= seg(N, N, rng.uniform(0, N), rng.uniform(0, N), 0.0, rng.uniform(2, 5))
    r = 128 - 20 * lines - 30 * pores
    g = 128 + 18 * lines + 10 * fnoise(rng, 3)
    b = 128 - 70 * lines + 14 * fnoise(rng, 30, 0.5)
    return r, g, b


def enamel():
    rng = np.random.default_rng(8)
    r = ch(fnoise(rng, 4), 8)
    g = ch(fnoise(rng, 30), 6)
    b = ch(fnoise(rng, 60), 4)
    return r, g, b


MATS = {
    "ceramic": ceramic, "graphite": graphite, "brushed": brushed, "brass": brass,
    "clay": clay, "jade": jade, "walnut": walnut, "enamel": enamel,
}

if __name__ == "__main__":
    for name, fn in MATS.items():
        r, g, b = fn()
        save_rgb(os.path.join(OUT, name + ".png"), r, g, b)
        print("wrote", name + ".png")
