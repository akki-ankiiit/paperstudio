"""Step 2/2 - condition the raw library and export web assets.

For every raw file: remove DC, trim silence, high-pass (90 Hz), tame the
3-7 kHz band, match perceptual level per category, leave headroom, fade the
edges and export
    public/sounds/typewriter/<folder>/<name>.wav   mono 48 kHz 24-bit PCM
    public/sounds/typewriter/<folder>/<name>.webm  Opus (browser-optimised)

    python3 scripts/process_audio.py
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
RAW = Path("scripts/build/raw")
OUT = Path("public/sounds/typewriter")

# target RMS (dBFS) of the first 150 ms, per folder - keeps one machine's
# loudness hierarchy: keys > space > bell > carriage > backspace > paper > rail
TARGET = {
    "keys": -27, "hammer": -33, "release": -40, "space": -27,
    "backspace": -31, "carriage": -29, "rail": -45, "paper": -37,
    "bell": -31, "interface": -35,
}
PEAK_CEILING = -4.0  # dBFS headroom for overlapping voices


def peaking(x, f0, gain_db, q):
    a = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / SR
    al = np.sin(w) / (2 * q)
    b = [1 + al * a, -2 * np.cos(w), 1 - al * a]
    aa = [1 + al / a, -2 * np.cos(w), 1 - al / a]
    return signal.lfilter(b, aa, x)


def trim(x, floor_db=-48, pre=.0015):
    peak = np.abs(x).max()
    idx = np.where(np.abs(x) > peak * 10 ** (floor_db / 20))[0]
    if not len(idx):
        return x
    s = max(0, idx[0] - int(pre * SR))
    return x[s:idx[-1] + 1]


def write24(path, x):
    pcm = np.clip(x, -1, 1)
    ints = np.round(pcm * 8388607).astype("<i4")
    raw = ints.view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    import wave
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(raw)


def process(x, folder):
    x = x - x.mean()
    x = trim(x)
    sos = signal.butter(2, 90, "highpass", fs=SR, output="sos")
    x = signal.sosfilt(sos, x)
    if folder not in ("interface", "rail"):
        x = peaking(x, 4800, -2.5, .8)  # control 3-7 kHz harshness
    head = x[: int(.15 * SR)]
    rms = np.sqrt((head ** 2).mean()) + 1e-12
    x = x * 10 ** ((TARGET[folder] - 20 * np.log10(rms)) / 20)
    ceiling = 10 ** (PEAK_CEILING / 20)
    peak = np.abs(x).max()
    if peak > ceiling:
        x = x * ceiling / peak
    n = int(.0008 * SR)
    x[:n] *= np.linspace(0, 1, n)
    t = int(min(.02, len(x) / SR / 4) * SR)
    x[-t:] *= np.linspace(1, 0, t)
    return x


count = 0
for f in sorted(RAW.glob("*/*.wav")):
    folder = f.parent.name
    _, data = wavfile.read(f)
    y = process(data.astype(np.float64), folder)
    dest = OUT / folder
    dest.mkdir(parents=True, exist_ok=True)
    wav = dest / f"{f.stem}.wav"
    write24(wav, y)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "libopus",
         "-b:a", "72k", "-application", "audio", str(dest / f"{f.stem}.webm")],
        check=True)
    count += 1

print(f"processed {count} sounds -> {OUT}")
