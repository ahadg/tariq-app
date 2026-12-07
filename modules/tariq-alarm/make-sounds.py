# Original alarm sounds for Tariq, synthesized from scratch (no samples).
import numpy as np, wave, sys
SR = 44100
DUR = 29.5
t = np.arange(int(SR * DUR)) / SR

def bell(f, start, length=4.5, amp=1.0):
    out = np.zeros_like(t)
    i0 = int(start * SR); n = min(int(length * SR), len(t) - i0)
    if n <= 0: return out
    tt = np.arange(n) / SR
    tone = np.zeros(n)
    for ratio, a, d in [(1, 1.0, 1.6), (2.0, 0.35, 1.0), (2.76, 0.18, 0.7), (5.4, 0.06, 0.35)]:
        tone += a * np.sin(2 * np.pi * f * ratio * tt) * np.exp(-tt / d)
    attack = np.minimum(1, tt / 0.012)
    out[i0:i0 + n] = tone * attack * amp
    return out

def fade_in(sig, secs, floor_db=-32):
    k = np.clip(t / secs, 0, 1)
    db = floor_db * (1 - k) ** 2  # slow at first, then rises
    return sig * 10 ** (db / 20)

def finish(sig, name):
    sig = sig / np.max(np.abs(sig)) * 0.7
    tail = int(0.4 * SR); sig[-tail:] *= np.linspace(1, 0, tail)
    head = int(0.05 * SR); sig[:head] *= np.linspace(0, 1, head)
    data = (sig * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())

# Gentle chime: a slow pentatonic arpeggio of soft bells.
D = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25]
pattern = [0, 2, 4, 5, 4, 2, 3, 5, 6, 5, 3, 1]
sig = np.zeros_like(t)
step = 1.25
for k, start in enumerate(np.arange(0.2, DUR - 1.5, step)):
    f = D[pattern[k % len(pattern)]]
    sig += bell(f, start, amp=0.9 if k % 4 == 0 else 0.6)
    if k % 4 == 0: sig += bell(f / 2, start, length=6, amp=0.35)
sig += 0.08 * np.sin(2 * np.pi * 146.83 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.1 * t))
finish(fade_in(sig, 16), sys.argv[1] + '/tariq_gentle_chime.wav')

# Soft dawn: a warm, slowly breathing chord with light glints above it.
sig = np.zeros_like(t)
for f in [146.83, 220.0, 293.66, 369.99, 440.0]:
    for det in (-0.6, 0.6):
        sig += np.sin(2 * np.pi * (f + det) * t) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * t + f))
sig *= 0.25
for k, start in enumerate(np.arange(1.5, DUR - 2, 3.0)):
    sig += bell([587.33, 739.99, 880.0, 659.25][k % 4], start, length=5, amp=0.5)
finish(fade_in(sig, 20, floor_db=-30), sys.argv[1] + '/tariq_soft_dawn.wav')
print('ok')
