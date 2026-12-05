import numpy as np
from PIL import Image


def fnoise(rng, sx, sy=None, shape=(512, 512)):
    """Periodic gaussian-filtered noise (FFT domain), zero mean, unit std. sx/sy in px."""
    H, W = shape
    sy = sx if sy is None else sy
    w = rng.standard_normal((H, W))
    fy = np.fft.fftfreq(H)[:, None]
    fx = np.fft.fftfreq(W)[None, :]
    G = np.exp(-2 * np.pi ** 2 * ((sx * fx) ** 2 + (sy * fy) ** 2))
    n = np.real(np.fft.ifft2(np.fft.fft2(w) * G))
    return (n - n.mean()) / n.std()


def tnorm(n):
    return n / np.abs(n).max()


def dots(H, W, rng, n, rmin, rmax):
    m = np.zeros((H, W), bool)
    for y, x, r in zip(rng.integers(0, H, n), rng.integers(0, W, n), rng.integers(rmin, rmax + 1, n)):
        oy, ox = np.mgrid[-r:r + 1, -r:r + 1]
        d = (oy * oy + ox * ox) <= r * r
        m[(y + oy[d]) % H, (x + ox[d]) % W] = True
    return m


def seg(H, W, x0, y0, ang, length):
    """Wrapped 1px line segment (angle in radians)."""
    m = np.zeros((H, W), bool)
    t = np.arange(0, length + 0.5, 0.5)
    xs = np.floor(x0 + t * np.cos(ang) + 0.5).astype(int) % W
    ys = np.floor(y0 + t * np.sin(ang) + 0.5).astype(int) % H
    m[ys, xs] = True
    return m


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def save_rgb(path, r, g, b, **kw):
    arr = np.clip(np.round(np.stack([r, g, b], -1)), 0, 255).astype(np.uint8)
    Image.fromarray(arr).save(path, **kw)
