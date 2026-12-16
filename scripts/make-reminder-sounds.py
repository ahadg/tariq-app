# Tariq's reminder sounds, synthesized from scratch (no samples, so nothing to license).
# Usage: python3 scripts/make-reminder-sounds.py assets/sounds
# The names match src/data/notificationSound.ts and plugins/with-notification-sounds.js.
import sys
import wave

import numpy as np

SR = 32000
D4, A4, D5, E5, FS5, A5, B5, D6 = 293.66, 440.0, 587.33, 659.25, 739.99, 880.0, 987.77, 1174.66

# (note, start in seconds, loudness, pan from -1 to 1)
SOUNDS = {
    'chime': [(D5, 0.00, 0.80, -0.25), (A5, 0.17, 0.85, 0.20), (FS5, 0.34, 0.70, -0.10), (D6, 0.53, 0.95, 0.10)],
    'warm': [(D4, 0.00, 0.70, -0.15), (A4, 0.22, 0.80, 0.15), (D5, 0.44, 0.90, 0.00)],
    'bright': [(A5, 0.00, 0.80, -0.20), (B5, 0.14, 0.70, 0.20), (D6, 0.28, 0.90, 0.00)],
    'tap': [(D5, 0.00, 0.85, -0.10), (A5, 0.13, 0.90, 0.10)],
}


def strike(f, n, ring):
    """One soft bell: a felt-hammer attack, a round body, and thin glass on top that fades first."""
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, amp, decay in [(1, 1.0, 0.85), (2.001, 0.28, 0.50), (3.01, 0.10, 0.26), (4.2, 0.07, 0.14), (6.8, 0.025, 0.06)]:
        # Two strings a hair apart give a slow shimmer.
        for detune in (-0.0006, 0.0006):
            out += 0.5 * amp * np.sin(2 * np.pi * f * ratio * (1 + detune) * t) * np.exp(-t / (decay * ring))
    out += 0.22 * np.sin(2 * np.pi * f / 2 * t) * np.exp(-t / (0.7 * ring))  # warmth an octave below
    return out * (1 - np.exp(-t / 0.004))


def hall(x, seed, seconds=1.6):
    """A small, dark hall: noise that decays, with its highs softened, as an impulse response."""
    n = int(seconds * SR)
    noise = np.random.default_rng(seed).standard_normal(n) * np.exp(-np.arange(n) / SR / 0.38)
    spectrum = np.fft.rfft(noise)
    freq = np.fft.rfftfreq(n, 1 / SR)
    spectrum *= 1 / (1 + (freq / 3200) ** 2) * (freq / (freq + 180))
    ir = np.fft.irfft(spectrum, n)
    ir[: int(0.012 * SR)] = 0
    ir /= np.sqrt(np.sum(ir**2))
    size = len(x) + n
    return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]


def make(notes, seconds=3.0, ring=1.0):
    n = int(seconds * SR)
    left, right = np.zeros(n), np.zeros(n)
    for f, start, amp, pan in notes:
        i = int(start * SR)
        s = strike(f, n - i, ring) * amp
        left[i:] += s * np.sqrt((1 - pan) / 2)
        right[i:] += s * np.sqrt((1 + pan) / 2)
    mix = np.stack([left + 0.16 * hall(left, 1), right + 0.16 * hall(right, 2)])
    mix = np.tanh(mix / np.max(np.abs(mix)) * 1.1)  # rounds the loudest peaks
    mix *= 0.8 / np.max(np.abs(mix))
    tail = int(0.3 * seconds * SR)
    mix[:, -tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
    return mix


def save(mix, path):
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix.T * 32767).astype('<i2').tobytes())


for name, notes in SOUNDS.items():
    short = name == 'tap'
    save(make(notes, 1.2, 0.25) if short else make(notes), f'{sys.argv[1]}/tariq_{name}.wav')
