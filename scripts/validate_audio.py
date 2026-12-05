"""Validate the exported library: counts, format, duration, clipping, DC,
silence, headroom and Opus availability.

    python3 scripts/validate_audio.py
"""
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path("public/sounds/typewriter")

# folder -> (expected count, min ms, max ms)
SPEC = {
    "keys": (16, 60, 110),
    "hammer": (6, 40, 110),
    "release": (4, 40, 110),
    "space": (4, 80, 130),
    "backspace": (4, 70, 120),
    "carriage": (3, 300, 470),
    "rail": (4, 10, 40),
    "paper": (7, 150, 700),
    "bell": (2, 400, 700),
    "interface": (7, 60, 200),
}

problems = []
report = []

for folder, (count, lo, hi) in SPEC.items():
    files = sorted((ROOT / folder).glob("*.wav"))
    if len(files) != count:
        problems.append(f"{folder}: expected {count} files, found {len(files)}")
    for f in files:
        if not f.with_suffix(".webm").exists():
            problems.append(f"{f.name}: missing .webm")
        with wave.open(str(f)) as w:
            ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
            raw = np.frombuffer(w.readframes(n), np.uint8).reshape(-1, 3)
        if (ch, sw, sr) != (1, 3, 48000):
            problems.append(f"{f.name}: format {ch}ch {sw * 8}bit {sr}Hz")
        v = (raw[:, 0].astype(np.int32) | raw[:, 1].astype(np.int32) << 8
             | raw[:, 2].astype(np.int32) << 16)
        v = np.where(v >= 1 << 23, v - (1 << 24), v) / 8388608
        ms = n / sr * 1000
        peak = np.abs(v).max()
        pk_db = 20 * np.log10(peak + 1e-12)
        rms_db = 20 * np.log10(np.sqrt((v[: int(.15 * sr)] ** 2).mean()) + 1e-12)
        dc = abs(v.mean())
        if not lo <= ms <= hi:
            problems.append(f"{f.name}: {ms:.0f} ms outside {lo}-{hi}")
        if peak >= .95:
            problems.append(f"{f.name}: peak {pk_db:.1f} dBFS (clipping risk)")
        if peak < 1e-3:
            problems.append(f"{f.name}: silent")
        if dc > 5e-4:
            problems.append(f"{f.name}: DC offset {dc:.5f}")
        if abs(v[0]) > .02 or abs(v[-1]) > .02:
            problems.append(f"{f.name}: edge click risk")
        report.append((folder, f.stem, ms, pk_db, rms_db))

print(f"{'folder':10} {'name':14} {'ms':>6} {'peak':>7} {'rms':>7}")
for r in report:
    print(f"{r[0]:10} {r[1]:14} {r[2]:6.0f} {r[3]:7.1f} {r[4]:7.1f}")
print(f"\n{len(report)} sounds checked")
if problems:
    print("\nPROBLEMS:")
    print("\n".join(" - " + p for p in problems))
    sys.exit(1)
print("OK - all checks passed")
