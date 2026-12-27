"""Makes the alarm tones of assets/sounds, all but alarm.wav. Each lasts 2.4 s and loops without a click.

Run: python3 scripts/alarm-tones.py (needs numpy)
"""
import pathlib
import wave

import numpy as np

RATE = 22050
LENGTH = int(RATE * 2.4)
OUT = pathlib.Path(__file__).parent.parent / 'assets' / 'sounds'


def note(track, start, freq, length, partials, decay, attack=0.005):
    """Adds a note: `partials` are (multiple of the frequency, loudness)."""
    at = int(start * RATE)
    t = np.arange(min(int(length * RATE), LENGTH - at)) / RATE
    wave_ = sum(loud * np.sin(2 * np.pi * freq * times * t) for times, loud in partials)
    shape = np.minimum(t / attack, 1) * np.exp(-decay * t) * np.minimum((t[-1] - t) / 0.02, 1)
    track[at:at + len(t)] += wave_ * shape


def save(name, track, peak=0.85):
    data = (track / np.abs(track).max() * peak * 32767).astype('<i2')
    with wave.open(str(OUT / name), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(data.tobytes())


bell = np.zeros(LENGTH)
for start in (0, 1.2):
    note(bell, start, 880, 1.2, [(1, 1), (2.0, 0.6), (2.76, 0.4), (5.4, 0.2)], 3.5)
save('alarm_bell.wav', bell)

digital = np.zeros(LENGTH)
for group in (0, 1.2):
    for i in range(4):
        note(digital, group + i * 0.14, 1760, 0.09, [(1, 1), (3, 0.33), (5, 0.2)], 0)
save('alarm_digital.wav', digital, 0.7)

soft = np.zeros(LENGTH)
for i, freq in enumerate((523.25, 659.25, 783.99)):
    note(soft, i * 0.35, freq, 1.6, [(1, 1), (2, 0.15)], 2.2, attack=0.08)
save('alarm_soft.wav', soft, 0.8)

melody = np.zeros(LENGTH)
for i, freq in enumerate((659.25, 783.99, 1046.5, 783.99, 880, 1046.5, 1318.5)):
    note(melody, i * 0.3, freq, 0.45, [(1, 1), (2, 0.4), (3, 0.2)], 5)
save('alarm_melody.wav', melody)
