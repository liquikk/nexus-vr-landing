"""Generates the NEXUS logo SVGs (neon-tube monoline lettering + visor emblem).

Run: python3 design/logo.py   (writes into assets/img and assets/icons)
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLUE, VIOLET, PINK, CYAN = "#3d8bff", "#9b3dff", "#ff3d9a", "#2fe0ff"
STROKE = 12

# Monoline letters on a 64x100 box (stroke centres inset by 6).
# Paths are generated in absolute coordinates so a userSpaceOnUse gradient
# flows across the whole word instead of restarting in every letter.
LETTERS = {
    "N": lambda x, y: [f"M{x+6} {y+94} V{y+6} L{x+58} {y+94} V{y+6}"],
    "E": lambda x, y: [f"M{x+58} {y+6} H{x+6} V{y+94} H{x+58}", f"M{x+6} {y+50} H{x+44}"],
    "U": lambda x, y: [f"M{x+6} {y+6} V{y+68} A26 26 0 0 0 {x+58} {y+68} V{y+6}"],
    "S": lambda x, y: [f"M{x+58} {y+6} H{x+28} A22 22 0 0 0 {x+28} {y+50} H{x+36} "
                       f"A22 22 0 0 1 {x+36} {y+94} H{x+6}"],
}
ADVANCE = 82


def wordmark(x0=0.0, y0=0.0, grad="url(#nx-grad)"):
    parts = []
    for i, ch in enumerate("NEXUS"):
        x, y = x0 + i * ADVANCE, y0
        if ch == "X":
            parts.append(f'<path d="M{x+6} {y+6} L{x+58} {y+94}" stroke="{CYAN}"/>'
                         f'<path d="M{x+58} {y+6} L{x+6} {y+94}" stroke="{PINK}"/>'
                         f'<circle cx="{x+32}" cy="{y+50}" r="9" fill="#fff" stroke="none"/>')
        else:
            parts.extend(f'<path d="{d}" stroke="{grad}"/>' for d in LETTERS[ch](x, y))
    return "".join(parts)


VISOR = ("M22 10 H98 Q114 10 114 26 V50 Q114 66 98 66 H78 L68 54 H52 L42 66 H22 "
         "Q6 66 6 50 V26 Q6 10 22 10 Z")


def emblem(x0=0.0, y0=0.0, s=1.0, grad="url(#nx-grad-bb)"):
    return (f'<g transform="translate({x0} {y0}) scale({s})" stroke-width="{STROKE / s:.2f}">'
            f'<path d="{VISOR}" stroke="{grad}"/>'
            f'<path d="M47 24 L73 46" stroke="{CYAN}"/>'
            f'<path d="M73 24 L47 46" stroke="{PINK}"/>'
            f'<circle cx="60" cy="35" r="{6 / s * 0.9:.2f}" fill="#fff" stroke="none"/>'
            "</g>")


def defs(x1, x2):
    return (f'<defs><linearGradient id="nx-grad" gradientUnits="userSpaceOnUse" x1="{x1}" y1="0" x2="{x2}" y2="0">'
            f'<stop offset="0" stop-color="{BLUE}"/><stop offset=".5" stop-color="{VIOLET}"/>'
            f'<stop offset="1" stop-color="{PINK}"/></linearGradient>'
            f'<linearGradient id="nx-grad-bb" x1="0" y1="0" x2="1" y2="0">'
            f'<stop offset="0" stop-color="{BLUE}"/><stop offset=".5" stop-color="{VIOLET}"/>'
            f'<stop offset="1" stop-color="{PINK}"/></linearGradient></defs>')


STYLE = f'fill="none" stroke-width="{STROKE}" stroke-linecap="round" stroke-linejoin="round"'


def svg(w, h, body, extra=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" {extra}>'
            f"{body}</svg>\n")


def main():
    # Horizontal logo: emblem + wordmark. Emblem scaled to the cap height.
    s = 100 / 76
    em_w = 120 * s
    gap = 30
    word_x = em_w + gap
    W = round(word_x + 4 * ADVANCE + 64 + 8)
    H = 112
    body = defs(word_x, W) + f"<g {STYLE}>" + emblem(0, 6 - 10 * s + 6, s) + wordmark(word_x, 6) + "</g>"
    (ROOT / "assets/img/logo.svg").write_text(svg(W, H, body, 'role="img" aria-label="NEXUS"'))

    # Wordmark only.
    Ww = 4 * ADVANCE + 64 + 8
    body = defs(0, Ww) + f"<g {STYLE}>" + wordmark(4, 6) + "</g>"
    (ROOT / "assets/img/logo-wordmark.svg").write_text(svg(Ww, 112, body, 'role="img" aria-label="NEXUS"'))

    # Emblem only (transparent).
    body = defs(0, 120) + f"<g {STYLE}>" + emblem(0, 0, 1) + "</g>"
    (ROOT / "assets/img/logo-mark.svg").write_text(svg(120, 76, body, 'role="img" aria-label="NEXUS"'))

    # Favicon: emblem on a dark rounded square.
    body = (defs(14, 114)
            + '<rect width="128" height="128" rx="28" fill="#0b0a10"/>'
            + f'<g {STYLE}>' + emblem(10, 28, 0.9) + "</g>")
    (ROOT / "assets/icons/favicon.svg").write_text(svg(128, 128, body))


if __name__ == "__main__":
    main()
