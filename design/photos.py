"""Prepares stock photos for the site.

    python3 design/photos.py hero  SRC  [--crop x,y,size]   # square hero photo + cut-out
    python3 design/photos.py card  SRC  NAME [--crop x,y,w,h] # 3:4 card image

The hero cut-out (person without background) is made with rembg; it is drawn
over the canvas ring so the head and hands come out of the portal.
Outputs AVIF + WebP into assets/img. Needs: pillow, rembg, and `sharp`-free
encoding is done by Pillow (AVIF via pillow>=11).
"""
import argparse
from pathlib import Path

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/img"


def crop(img, box):
    if not box:
        return img
    nums = [int(v) for v in box.split(",")]
    if len(nums) == 3:
        x, y, size = nums
        return img.crop((x, y, x + size, y + size))
    x, y, w, h = nums
    return img.crop((x, y, x + w, y + h))


def grade(img):
    """Light, consistent grade: a touch more contrast and saturation."""
    img = ImageEnhance.Contrast(img).enhance(1.06)
    return ImageEnhance.Color(img).enhance(1.08)


def save(img, name, widths, alpha=False):
    for w in widths:
        h = round(img.height * w / img.width)
        out = img.resize((w, h), Image.LANCZOS)
        if not alpha:
            out = out.convert("RGB")
            out.save(OUT / f"{name}-{w}.avif", quality=58)
        out.save(OUT / f"{name}-{w}.webp" if not alpha else OUT / f"{name}.webp", quality=82, method=6)


def hero(src, box):
    from rembg import remove

    img = grade(crop(Image.open(src).convert("RGB"), box))
    side = min(img.size)
    img = img.crop(((img.width - side) // 2, 0, (img.width - side) // 2 + side, side))
    save(img, "hero-player", [640, 1000])
    cut = remove(img.resize((1000, 1000), Image.LANCZOS))
    save(cut, "hero-player-cut", [1000], alpha=True)


def card(src, name, box):
    img = grade(crop(Image.open(src).convert("RGB"), box))
    # Cover-crop to 3:4.
    target = 3 / 4
    if img.width / img.height > target:
        w = round(img.height * target)
        img = img.crop(((img.width - w) // 2, 0, (img.width - w) // 2 + w, img.height))
    else:
        h = round(img.width / target)
        img = img.crop((0, 0, img.width, h))
    save(img, name, [480, 800])


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("kind", choices=["hero", "card"])
    ap.add_argument("src")
    ap.add_argument("name", nargs="?")
    ap.add_argument("--crop")
    a = ap.parse_args()
    if a.kind == "hero":
        hero(a.src, a.crop)
    else:
        card(a.src, a.name, a.crop)
