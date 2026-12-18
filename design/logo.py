"""Builds the NEXUS logo from the Michroma typeface (SIL OFL 1.1).

Premium-minimal wordmark: wide tracked capitals in white, the X as the only
accent (brand gradient). The X on its own is the brand mark (favicon).
Glyph outlines are converted to plain SVG paths, so no font is needed to
display the logo.

Run: pip install fonttools brotli && python3 design/logo.py
"""
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "design/fonts/michroma-latin-400-normal.woff2"

CAP = 100          # cap height in SVG units
TRACKING = 0.3     # letter spacing, in cap heights
WHITE = "#f5f3fb"
GRADIENT = (
    '<linearGradient id="nx-x" x1="0" y1="0" x2="1" y2="1">'
    '<stop offset="0" stop-color="#3d8bff"/><stop offset=".5" stop-color="#9b3dff"/>'
    '<stop offset="1" stop-color="#ff3d9a"/></linearGradient>'
)


def glyphs(text):
    font = TTFont(FONT)
    gs, cmap = font.getGlyphSet(), font.getBestCmap()
    scale = CAP / font["OS/2"].sCapHeight
    x, out = 0.0, []
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, CAP)))
        bounds = BoundsPen(gs)
        gs[name].draw(TransformPen(bounds, (scale, 0, 0, -scale, x, CAP)))
        out.append((ch, pen.getCommands(), bounds.bounds))
        x += gs[name].width * scale + TRACKING * CAP
    return out


def svg(view_w, view_h, body, label="NEXUS", vb_x=0.0, vb_y=0.0):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb_x:.1f} {vb_y:.1f} {view_w:.1f} {view_h:.1f}" '
            f'width="{view_w:.0f}" height="{view_h:.0f}" role="img" aria-label="{label}">{body}</svg>\n')


def main():
    letters = glyphs("NEXUS")
    x_min = min(b[0] for *_, b in letters)
    x_max = max(b[2] for *_, b in letters)
    paths = "".join(
        f'<path d="{d}" fill="{"url(#nx-x)" if ch == "X" else WHITE}"/>' for ch, d, _ in letters
    )
    width = x_max - x_min
    (ROOT / "assets/img/logo.svg").write_text(
        svg(width, CAP, f"<defs>{GRADIENT}</defs>{paths}", vb_x=x_min))

    # Brand mark: the gradient X centred on a dark rounded square.
    _, x_path, (bx0, by0, bx1, by1) = letters[2]
    size, pad = 128, 24
    k = (size - 2 * pad) / max(bx1 - bx0, by1 - by0)
    tx = (size - (bx1 - bx0) * k) / 2 - bx0 * k
    ty = (size - (by1 - by0) * k) / 2 - by0 * k
    # A matching stroke thickens the thin Michroma X so it stays legible at 16 px.
    mark = (f'<path d="{x_path}" fill="url(#nx-x)" stroke="url(#nx-x)" stroke-width="{7 / k:.2f}" '
            f'stroke-linejoin="round" transform="translate({tx:.2f} {ty:.2f}) scale({k:.4f})"/>')
    (ROOT / "assets/icons/favicon.svg").write_text(
        svg(size, size, f'<defs>{GRADIENT}</defs><rect width="{size}" height="{size}" rx="28" fill="#0b0a10"/>{mark}'))
    (ROOT / "assets/img/logo-mark.svg").write_text(
        svg(size, size, f"<defs>{GRADIENT}</defs>{mark}"))
    print(f"logo.svg {width:.0f}x{CAP}")


if __name__ == "__main__":
    main()
