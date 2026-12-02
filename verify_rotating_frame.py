from pathlib import Path
import math
import re


def close_vec(a, b, tolerance=1e-9):
    assert len(a) == len(b)
    assert all(abs(x - y) < tolerance for x, y in zip(a, b)), (a, b)


def cross(a, b):
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


for elapsed in (0, 0.4, 1.3, 3.0):
    phi = 0.35 - elapsed * 2.4
    theta = 0.45 - elapsed * 0.55
    sin_t, cos_t = math.sin(theta), math.cos(theta)
    mu_lab = (sin_t * math.cos(phi), sin_t * math.sin(phi), cos_t)
    b1_lab = (0.82 * math.cos(phi + math.pi / 2), 0.82 * math.sin(phi + math.pi / 2), 0)

    # Rotate coordinates by -phi: both vectors keep fixed phases in the rotating frame.
    mu_rot = (
        math.cos(phi) * mu_lab[0] + math.sin(phi) * mu_lab[1],
        -math.sin(phi) * mu_lab[0] + math.cos(phi) * mu_lab[1],
        mu_lab[2],
    )
    b1_rot = (
        math.cos(phi) * b1_lab[0] + math.sin(phi) * b1_lab[1],
        -math.sin(phi) * b1_lab[0] + math.cos(phi) * b1_lab[1],
        0,
    )
    close_vec(mu_rot, (sin_t, 0, cos_t))
    close_vec(b1_rot, (0, 0.82, 0))

    # With theta decreasing, d(mu)/dt is parallel to mu x B1.
    derivative = (-0.55 * cos_t, 0, 0.55 * sin_t)
    torque = cross(mu_rot, b1_rot)
    close_vec(derivative, tuple(0.55 / 0.82 * value for value in torque))

    # Positive B0 along z gives the negative azimuthal precession used in the animation.
    free_torque = cross(mu_lab, (0, 0, 2.4))
    azimuth_direction = (-math.sin(phi), math.cos(phi), 0)
    close_vec(free_torque, tuple(-2.4 * sin_t * value for value in azimuth_direction))

source = Path(__file__).with_name("rotating_frame_resonance.html").read_text(encoding="utf-8")
ids = re.findall(r'\bid="([^"]+)"', source)
assert len(ids) == len(set(ids)), "Duplicate HTML IDs"
assert "fetch(" not in source and "https://" not in source
for required in ("labSvg", "rotSvg", "labMu", "labB1", "rotMu", "rotB1", "play", "reset"):
    assert required in ids
print("OK: rotating-frame phases, torque direction, precession sense, IDs, offline assets")
