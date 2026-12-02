from pathlib import Path
import re

D = 2.87
GAMMA = 0.028
LINEWIDTH = 0.010


def resonances(field_mt):
    shift = GAMMA * field_mt
    return D - shift, D + shift


def brightness(frequency, lower, upper):
    def lorentzian(target):
        delta = frequency - target
        return LINEWIDTH**2 / (delta**2 + LINEWIDTH**2)
    return 1 - 0.25 * min(1, lorentzian(lower) + lorentzian(upper))


assert resonances(0) == (2.87, 2.87)
assert resonances(3) == (2.786, 2.954)
assert all(abs(a - b) < 1e-12 for a, b in zip(resonances(8), (2.646, 3.094)))
for field_mt in (0, 1, 3, 8):
    lower, upper = resonances(field_mt)
    assert abs((lower + upper) / 2 - D) < 1e-12
    assert abs((upper - lower) - 2 * GAMMA * field_mt) < 1e-12
    assert abs(brightness(lower, lower, upper) - 0.75) < 1e-12
    assert brightness(D + 0.4, lower, upper) > 0.999

source = Path(__file__).with_name("nv_spin_widget.html").read_text(encoding="utf-8")
ids = re.findall(r'\bid="([^"]+)"', source)
assert len(ids) == len(set(ids)), "HTML contains duplicate IDs"
for required in ("field", "frequency", "energySvg", "spectrumSvg", "statusText"):
    assert required in ids
assert "https://" not in source and "fetch(" not in source
print("OK: resonance frequencies, symmetry, fluorescence contrast, IDs, offline assets")
