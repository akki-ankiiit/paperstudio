"""Step 1/2 - cut and synthesise the raw typewriter sound library.

Real recordings (all CC0, see public/sounds/LICENSES.md) provide the key,
hammer, release, space, carriage and bell material. Backspace, rail, paper and
interface sounds are layered from real transients plus modal / filtered-noise
synthesis. Raw 48 kHz float files go to scripts/build/raw/<folder>/<name>.wav;
run scripts/process_audio.py afterwards.

    python3 scripts/generate_typewriter_audio.py
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
SRC = Path("scripts/sources")
RAW = Path("scripts/build/raw")
rng = np.random.default_rng(32)


def load(name):
    p = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(SRC / name), "-f", "f32le",
         "-ac", "1", "-ar", str(SR), "-"],
        check=True, capture_output=True)
    return np.frombuffer(p.stdout, "<f4").astype(np.float64)


def save(folder, name, x):
    d = RAW / folder
    d.mkdir(parents=True, exist_ok=True)
    wavfile.write(d / f"{name}.wav", SR, x.astype(np.float32))


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], "bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, "lowpass", fs=SR, output="sos"), x)


def hp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, "highpass", fs=SR, output="sos"), x)


def t_(d):
    return np.arange(int(SR * d)) / SR


def fades(x, head=.0008, tail=.012):
    x = x.copy()
    h, t = int(SR * head), int(SR * tail)
    x[:h] *= np.linspace(0, 1, h)
    x[-t:] *= np.linspace(1, 0, t) ** 1.5
    return x


def onsets(a, thr, gap):
    win = int(.004 * SR)
    env = np.sqrt(np.convolve(a ** 2, np.ones(win) / win, "same"))
    cross = np.where((env[1:] > thr) & (env[:-1] <= thr))[0]
    res, last = [], -10 ** 9
    for c in cross:
        if c - last > gap * SR:
            s = c
            while s > 0 and env[s] > thr * .25 and c - s < .01 * SR:
                s -= 1
            res.append(s)
            last = c
    return np.array(res)


def centroid(seg):
    seg = np.pad(seg, (0, max(0, 2048 - len(seg))))[:2048] * np.hanning(2048)
    s = np.abs(np.fft.rfft(seg))
    return float((np.fft.rfftfreq(2048, 1 / SR) * s).sum() / (s.sum() + 1e-12))


# --------------------------------------------------------------------------
# Real strikes from the Olivetti Lettera 22 recording
# --------------------------------------------------------------------------
oli = load("olivetti-lettera22.mp3")
ons = onsets(oli[int(12 * SR):int(100 * SR)], .03, .12) + int(12 * SR)
rows = []
for i, o in enumerate(ons):
    nxt = ons[i + 1] - o if i + 1 < len(ons) else 10 ** 9
    if nxt < .24 * SR:
        continue
    seg = oli[o:o + int(.2 * SR)]
    rows.append(dict(o=o, peak=np.abs(seg[:int(.03 * SR)]).max(),
                     cen=centroid(oli[o:o + int(.06 * SR)])))
print(f"isolated strikes found: {len(rows)}")
assert len(rows) >= 36, "not enough isolated strikes"

by_cen = sorted(rows, key=lambda r: r["cen"])
space_rows = by_cen[:4]
rest = [r for r in rows if r not in space_rows]
rest.sort(key=lambda r: r["peak"])
lo, hi = int(len(rest) * .12), int(len(rest) * .92)
rest = rest[lo:hi]
rng.shuffle(rest)
key_rows, hammer_rows, release_rows, bs_rows = rest[:16], rest[16:22], rest[22:26], rest[26:30]
assert len(bs_rows) == 4, "pool too small"


def cut(o, start=0.0, length=.11, pre=.002):
    s = max(0, o + int((start - pre) * SR))
    return oli[s:s + int(length * SR)].copy()


for i, r in enumerate(key_rows):
    save("keys", f"key-{i + 1:02d}", fades(cut(r["o"], 0, .105), tail=.02))

# soft hammer: the muted body of the print impact (ink into paper), no
# sharp mechanism transient
for i, r in enumerate(hammer_rows):
    x = lp(cut(r["o"], .006, .075, 0), 3600)
    x[:int(.003 * SR)] *= np.linspace(0, 1, int(.003 * SR))
    save("hammer", f"hammer-{i + 1:02d}", fades(x, .0, .02))

# release: the spring / linkage settling after the strike, taken from the tail
release_tails = []
for i, r in enumerate(release_rows):
    x = bp(cut(r["o"], .075, .09, 0), 350, 4200)
    x[:int(.006 * SR)] *= np.linspace(0, 1, int(.006 * SR))
    release_tails.append(x)
    save("release", f"release-{i + 1:02d}", fades(x, .0, .03))

for i, r in enumerate(space_rows):
    save("space", f"space-{i + 1:02d}", fades(cut(r["o"], 0, .125), tail=.03))

# --------------------------------------------------------------------------
# Backspace: small metallic tick (real transient) + reverse ratchet + spring
# --------------------------------------------------------------------------
for i, r in enumerate(bs_rows):
    d = .105
    out = np.zeros(int(SR * d))
    tick = bp(cut(r["o"], 0, .012, 0), 1500, 5200) * .55
    out[:len(tick)] += tick
    # reverse ratchet: three decreasing-interval pawl ticks, rising in level
    for k, at in enumerate((.028, .047, .061)):
        pawl = bp(cut(key_rows[(i + k) % 16]["o"], 0, .006, 0), 1800, 5000) * (.18 + .1 * k)
        j = int(at * SR)
        out[j:j + len(pawl)] += pawl
    spring = release_tails[i % 4][:int(.04 * SR)][::-1] * .5
    spring = lp(spring, 3000)
    j = int(.064 * SR)
    out[j:j + len(spring)] += spring[: len(out) - j]
    save("backspace", f"backspace-{i + 1:02d}", fades(out, .0005, .02))

# --------------------------------------------------------------------------
# Rail: tiny metal-on-metal slide tick (modal synthesis, extremely quiet)
# --------------------------------------------------------------------------
for i in range(4):
    t = t_(.03)
    f0 = rng.uniform(3000, 3600)
    x = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * dec)
            for f, a, dec in ((f0, 1, 260), (f0 * 1.52, .6, 340), (f0 * 2.31, .3, 420)))
    x += bp(rng.normal(0, 1, len(t)), 2500, 7000) * np.exp(-t * 500) * .5
    x[: int(.0004 * SR)] *= np.linspace(0, 1, int(.0004 * SR))
    save("rail", f"rail-{i + 1:02d}", fades(x, 0, .008))

# --------------------------------------------------------------------------
# Carriage return: real recording of a carriage reset (lever, ratchet, stop)
# --------------------------------------------------------------------------
car = load("typewriter-bell-carriage-reset.mp3")
for i, (a, b, rate) in enumerate(((2.01, 2.455, 1.0), (1.97, 2.47, 1.12), (2.03, 2.47, .985))):
    seg = car[int(a * SR):int(b * SR)]
    if rate != 1.0:
        seg = signal.resample_poly(seg, 1000, int(rate * 1000))
    seg = fades(seg, .004, .03)
    save("carriage", f"carriage-{i + 1:02d}", seg)

# --------------------------------------------------------------------------
# Margin bells
# --------------------------------------------------------------------------
ding = load("typewriter-ding.mp3")
normal = ding[int(.004 * SR):int(.004 * SR) + int(.66 * SR)]
save("bell", "bell-normal", fades(normal, .001, .12))
t = t_(.5)
soft = lp(ding[int(.004 * SR):int(.004 * SR) + len(t)], 3300) * np.exp(-t * 4.5) * .7
save("bell", "bell-soft", fades(soft, .002, .1))

# --------------------------------------------------------------------------
# Paper: fibres + rubber platen friction + faint mechanism (layered synthesis)
# --------------------------------------------------------------------------
def grains(d, density, lo, hi):
    n = int(SR * d)
    x = np.zeros(n)
    for _ in range(int(density * d)):
        at = rng.integers(0, n - 200)
        g = bp(rng.normal(0, 1, 160), lo, hi) * np.hanning(160) * rng.uniform(.3, 1)
        x[at:at + 160] += g
    return x


def paper_layer(d, rise=.35, fall=.5, fiber=1.0, rubber=1.0):
    t = t_(d)
    u = t / d
    env = np.minimum(u / rise, 1) ** 1.2 * np.minimum((1 - u) / fall, 1) ** 1.2
    env = np.clip(env, 0, 1)
    fib = grains(d, 1400, 1800, 7500) * fiber
    rub = lp(rng.normal(0, 1, len(t)), 700) * .5 * rubber
    rub *= (.6 + .4 * np.sin(2 * np.pi * rng.uniform(18, 30) * t))
    mech = grains(d, 40, 2500, 5500) * .25
    return (fib * .5 + rub + mech) * env


for i, d in enumerate((.24, .2, .28)):
    save("paper", f"scroll-{i + 1:02d}", fades(paper_layer(d), .003, .03))

for i, d in enumerate((.62, .55)):
    x = paper_layer(d, .5, .3, 1.2, 1.2)
    for at in np.linspace(.05, d - .1, 7):
        p = bp(rng.normal(0, 1, 90), 1800, 4800) * np.hanning(90) * .5
        j = int(at * SR)
        x[j:j + 90] += p
    save("paper", f"load-{i + 1:02d}", fades(x, .004, .05))

for i, d in enumerate((.5, .6)):
    x = paper_layer(d, .15, .6, 1.1, .8)
    save("paper", f"release-{i + 1:02d}", fades(x, .002, .06))

# --------------------------------------------------------------------------
# Interface + capsule: soft, close materials (ceramic / brushed metal / ink)
# --------------------------------------------------------------------------
def modal(d, modes, tick=0.0, tick_band=(1200, 4500)):
    t = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * dec)
            for f, a, dec in modes)
    if tick:
        x += bp(rng.normal(0, 1, len(t)), *tick_band) * np.exp(-t * 600) * tick
    x[: int(.0006 * SR)] *= np.linspace(0, 1, int(.0006 * SR))
    return x


ui = [
    modal(.09, ((520, 1, 55), (910, .4, 80), (1480, .15, 110)), .35),
    modal(.11, ((640, 1, 50), (1020, .5, 70), (1700, .2, 100)), .3),
    modal(.11, ((470, 1, 55), (760, .5, 75), (1250, .2, 100)), .3),
    modal(.1, ((820, 1, 60), (1330, .45, 85), (2100, .15, 120)), .3),
]
for i, x in enumerate(ui):
    save("interface", f"ui-{i + 1:02d}", fades(x, 0, .02))

caps = [
    modal(.11, ((1850, 1, 55), (3300, .55, 85), (5100, .25, 130)), .25, (2000, 6000)),  # ceramic
    modal(.14, ((1250, 1, 35), (2480, .6, 48), (3770, .35, 70), (5200, .2, 100)), .3, (1500, 6000)),  # brushed metal
    modal(.09, ((340, 1, 90), (640, .5, 120)), .45, (500, 2500)),  # ink / rubber
]
for i, x in enumerate(caps):
    save("interface", f"capsule-{i + 1:02d}", fades(x, 0, .025))

print("raw library written to", RAW)
