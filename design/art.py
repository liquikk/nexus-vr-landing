"""Generates the neon-sign illustrations used on the site.

Each scene is an SVG (900x1200): neon tubes on a dark brick wall. The SVGs
are written to design/art/*.svg; design/render.mjs rasterises them into
AVIF/WebP for the site.

Run: python3 design/art.py
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent / "art"
W, H = 900, 1200

PINK, CYAN, VIOLET, BLUE = "#ff3d9a", "#2fe0ff", "#a35bff", "#3d8bff"
YELLOW, ORANGE, GREEN = "#ffd23d", "#ff8a3d", "#3dffa8"


def lighten(hex_color, amount=0.65):
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    mix = lambda c: round(c + (255 - c) * amount)
    return f"#{mix(r):02x}{mix(g):02x}{mix(b):02x}"


def neon(shapes, color, width=10):
    """Three stacked copies of the same shapes: wide glow, halo, bright core."""
    body = "".join(shapes)
    return (
        f'<g fill="none" stroke-linecap="round" stroke-linejoin="round">'
        f'<g stroke="{color}" stroke-width="{width * 3.2}" opacity=".45" filter="url(#glow-l)">{body}</g>'
        f'<g stroke="{color}" stroke-width="{width * 1.7}" opacity=".9" filter="url(#glow-s)">{body}</g>'
        f'<g stroke="{lighten(color)}" stroke-width="{width * .55}">{body}</g>'
        f"</g>"
    )


def path(d):
    return f'<path d="{d}"/>'


def circle(cx, cy, r):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}"/>'


def ellipse(cx, cy, rx, ry, rot=0):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})"/>'


def sparkle(cx, cy, r):
    k = r * 0.22
    return path(f"M{cx} {cy - r} Q{cx + k} {cy - k} {cx + r} {cy} Q{cx + k} {cy + k} {cx} {cy + r} "
                f"Q{cx - k} {cy + k} {cx - r} {cy} Q{cx - k} {cy - k} {cx} {cy - r} Z")


def wall(light, light_y=480, seed=1):
    """Brick wall lit by the sign, with vignette and a little grain."""
    rnd = random.Random(seed)
    bricks = []
    bw, bh, gap = 150, 56, 6
    for row in range(H // bh + 1):
        off = 0 if row % 2 == 0 else -bw / 2
        for col in range(-1, W // bw + 2):
            x, y = col * bw + off, row * bh
            shade = rnd.randint(17, 26)
            bricks.append(f'<rect x="{x + gap / 2}" y="{y + gap / 2}" width="{bw - gap}" height="{bh - gap}" '
                          f'rx="3" fill="rgb({shade},{shade - 4},{shade + 8})"/>')
    return (
        f'<rect width="{W}" height="{H}" fill="#08070c"/>'
        + "".join(bricks)
        + f'<rect width="{W}" height="{H}" fill="url(#light)"/>'
        + f'<rect width="{W}" height="{H}" filter="url(#grain)" opacity=".18"/>'
        + f'<rect width="{W}" height="{H}" fill="url(#vignette)"/>'
    ), (
        f'<radialGradient id="light" cx="450" cy="{light_y}" r="560" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0" stop-color="{light}" stop-opacity=".42"/>'
        f'<stop offset=".45" stop-color="{light}" stop-opacity=".12"/>'
        f'<stop offset="1" stop-color="{light}" stop-opacity="0"/></radialGradient>'
    )


def svg(scene_body, light, light_y=480, seed=1):
    wall_body, light_def = wall(light, light_y, seed)
    defs = (
        "<defs>"
        '<filter id="glow-l" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>'
        '<filter id="glow-s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>'
        '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/>'
        '<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .6 0"/></filter>'
        '<radialGradient id="vignette" cx="50%" cy="45%" r="75%">'
        '<stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/>'
        "</radialGradient>"
        f"{light_def}</defs>"
    )
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            f"{defs}{wall_body}{scene_body}</svg>\n")


# ---------------------------------------------------------------- scenes


def scene_kids():
    cake = neon([
        path("M290 560 Q290 530 320 530 H580 Q610 530 610 560 V680 Q610 700 590 700 H310 Q290 700 290 680 Z"),
        path("M345 530 V455 Q345 430 370 430 H530 Q555 430 555 455 V530"),
    ], PINK, 11)
    drip = neon([path("M290 590 q25 35 50 0 q25 35 53 0 q25 35 53 0 q25 35 53 0 q25 35 53 0 q25 35 58 0")], CYAN, 8)
    candles = neon([path(f"M{x} 430 V360") for x in (400, 450, 500)], VIOLET, 9)
    flames = neon([path(f"M{x} 338 q-18 -22 0 -52 q18 30 0 52 Z") for x in (400, 450, 500)], YELLOW, 7)
    balloons = (
        neon([ellipse(205, 330, 62, 78, -10), path("M215 408 q-25 40 0 80 q25 40 0 90")], CYAN, 9)
        + neon([ellipse(700, 280, 58, 74, 12), path("M690 354 q25 45 0 90 q-25 45 0 100")], PINK, 9)
        + neon([ellipse(620, 150, 40, 52, 8), path("M616 202 q-15 30 0 60")], YELLOW, 7)
    )
    sparks = neon([sparkle(170, 640, 26), sparkle(760, 560, 30), sparkle(300, 190, 18), sparkle(470, 220, 14)], YELLOW, 5)
    return svg(cake + drip + candles + flames + balloons + sparks, VIOLET, 470, seed=11)


def flute(cx, cy, angle):
    shapes = [
        path("M-34 -150 L34 -150 L22 10 Q0 30 -22 10 Z"),
        path("M0 28 V140"),
        path("M-40 145 H40"),
    ]
    return f'<g transform="translate({cx} {cy}) rotate({angle})">' + "".join(shapes) + "</g>"


def scene_adults():
    glasses = neon([flute(360, 470, -16)], CYAN, 10) + neon([flute(540, 470, 16)], PINK, 10)
    wine = neon([
        f'<g transform="translate(360 470) rotate(-16)">{path("M-28 -95 H28")}</g>',
        f'<g transform="translate(540 470) rotate(16)">{path("M-28 -95 H28")}</g>',
    ], YELLOW, 6)
    rnd = random.Random(5)
    bubbles = neon([circle(rnd.randint(380, 520), rnd.randint(170, 300), rnd.randint(5, 11)) for _ in range(9)], YELLOW, 4)
    clink = neon([sparkle(450, 280, 44)], "#ffffff", 6)
    rays = neon([path(f"M{450 + math.cos(a) * 70:.0f} {280 + math.sin(a) * 70:.0f} "
                      f"L{450 + math.cos(a) * 110:.0f} {280 + math.sin(a) * 110:.0f}")
                 for a in [math.radians(d) for d in (200, 230, 310, 340)]], YELLOW, 5)
    number = neon([
        # stylised "VR" under the glasses
        path("M300 690 L345 790 L390 690"),
        path("M450 790 V690 H500 Q535 690 535 722 Q535 752 500 752 H450 M500 752 L540 790"),
    ], VIOLET, 9)
    stars = neon([sparkle(180, 300, 22), sparkle(720, 360, 26), sparkle(660, 160, 16), sparkle(230, 560, 14)], PINK, 5)
    return svg(glasses + wine + bubbles + clink + rays + number + stars, BLUE, 460, seed=22)


def scene_party():
    cx, cy, r = 450, 430, 160
    ball = [circle(cx, cy, r)]
    for rx in (55, 112):
        ball.append(ellipse(cx, cy, rx, r))
    for dy in (-110, -55, 0, 55, 110):
        half = math.sqrt(r * r - dy * dy)
        ball.append(path(f"M{cx - half:.0f} {cy + dy} H{cx + half:.0f}"))
    disco = neon(ball, VIOLET, 8) + neon([path(f"M{cx} 0 V{cy - r}")], "#cfc6ff", 6)
    rays = neon([path(f"M{cx + math.cos(a) * 200:.0f} {cy + math.sin(a) * 200:.0f} "
                      f"L{cx + math.cos(a) * 290:.0f} {cy + math.sin(a) * 290:.0f}")
                 for a in [math.radians(d) for d in range(15, 360, 30)]], CYAN, 6)

    def note(x, y, s=1.0):
        return (f'<g transform="translate({x} {y}) scale({s})">'
                + path("M0 0 V-110 L60 -128 V-18") + ellipse(-16, 2, 20, 14, -20) + ellipse(44, -16, 20, 14, -20)
                + "</g>")

    notes = neon([note(150, 830, 1.1)], PINK, 9) + neon([note(660, 850, .9)], YELLOW, 8)
    sparks = neon([sparkle(170, 220, 24), sparkle(760, 180, 30), sparkle(450, 760, 22)], "#ffffff", 5)
    return svg(disco + rays + notes + sparks, VIOLET, 430, seed=33)


def scene_vr():
    s = 3.4
    visor = ("M22 10 H98 Q114 10 114 26 V50 Q114 66 98 66 H78 L68 54 H52 L42 66 H22 "
             "Q6 66 6 50 V26 Q6 10 22 10 Z")
    head = neon([f'<g transform="translate({450 - 60 * s} 300) scale({s})">'
                 f'<path d="{visor}" vector-effect="non-scaling-stroke"/></g>',
                 path("M262 360 Q450 150 638 360")], BLUE, 11)
    lenses = neon([circle(370, 405, 38), circle(530, 405, 38)], CYAN, 7)
    def controller(cx, cy, mirror):
        # Tracking ring open towards the hand + angled grip with a trigger.
        k = -1 if mirror else 1
        return (f'<g transform="translate({cx} {cy}) scale({k} 1) rotate(-12)">'
                + path("M-30 48 A58 58 0 1 1 30 48")
                + '<rect x="-24" y="34" width="48" height="128" rx="24"/>'
                + path("M-24 72 Q-48 82 -40 104")
                + circle(0, 66, 8)
                + "</g>")

    controllers = neon([controller(230, 650, False), controller(670, 650, True)], PINK, 9)
    floor = []
    for i in range(-6, 7):
        floor.append(path(f"M{450 + i * 40} 900 L{450 + i * 140} 1200"))
    for y in (930, 975, 1035, 1110, 1200):
        floor.append(path(f"M0 {y} H900"))
    grid = neon(floor, VIOLET, 3)
    sparks = neon([sparkle(160, 230, 22), sparkle(740, 210, 28), sparkle(450, 620, 18)], "#ffffff", 5)
    return svg(head + lenses + controllers + grid + sparks, BLUE, 450, seed=44)


def scene_console():
    body = neon([path(
        "M250 380 Q300 340 360 345 H540 Q600 340 650 380 Q720 440 738 560 Q748 640 700 650 "
        "Q655 660 615 590 L585 545 H315 L285 590 Q245 660 200 650 Q152 640 162 560 Q180 440 250 380 Z"
    )], BLUE, 11)
    dpad = neon([path("M290 455 H370"), path("M330 415 V495")], CYAN, 11)
    buttons = neon([circle(580, 418, 15), circle(622, 456, 15), circle(580, 494, 15), circle(538, 456, 15)], PINK, 7)
    sticks = neon([circle(395, 540, 26), circle(505, 540, 26)], VIOLET, 8)
    bolts = neon([
        path("M180 210 L140 290 H185 L150 370"),
        path("M740 200 L700 280 H745 L710 360"),
    ], YELLOW, 8)
    vs = neon([path("M370 760 L410 850 L450 760"), path("M545 770 Q510 755 490 775 Q475 800 515 808 Q552 816 540 840 Q525 862 485 848")],
              PINK, 9)
    sparks = neon([sparkle(450, 220, 26), sparkle(780, 700, 18), sparkle(120, 760, 20)], "#ffffff", 5)
    return svg(body + dpad + buttons + sticks + bolts + vs + sparks, BLUE, 470, seed=55)


def scene_board():
    def die(cx, cy, rot, pips):
        shapes = [f'<rect x="-80" y="-80" width="160" height="160" rx="26"/>'] + [circle(x, y, 9) for x, y in pips]
        return f'<g transform="translate({cx} {cy}) rotate({rot})">' + "".join(shapes) + "</g>"

    dice = (neon([die(300, 640, -14, [(-40, -40), (0, 0), (40, 40)])], CYAN, 9)
            + neon([die(530, 700, 18, [(-40, -40), (40, -40), (-40, 40), (40, 40), (0, 0)])], PINK, 9))
    mic = neon([
        '<rect x="560" y="150" width="120" height="170" rx="60"/>',
        path("M560 230 H680"), path("M575 195 H665"), path("M575 270 H665"),
        path("M590 320 L605 440 H635 L650 320"),
    ], VIOLET, 10)
    waves = neon([path("M720 180 Q750 235 720 290"), path("M755 150 Q805 235 755 320"),
                  path("M520 180 Q490 235 520 290")], YELLOW, 7)
    stars = neon([sparkle(170, 250, 26), sparkle(400, 380, 18), sparkle(760, 520, 22)], "#ffffff", 5)
    return svg(dice + mic + waves + stars, VIOLET, 480, seed=66)


SCENES = {
    "rent-kids": scene_kids,
    "rent-adults": scene_adults,
    "rent-party": scene_party,
    "games-vr": scene_vr,
    "games-console": scene_console,
    "games-board": scene_board,
}


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, build in SCENES.items():
        (OUT / f"{name}.svg").write_text(build())
    print("written:", ", ".join(SCENES))
