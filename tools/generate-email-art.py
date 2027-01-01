"""Generate lightweight decorative email illustrations for Signal."""
from __future__ import annotations

import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "email"
OUT.mkdir(parents=True, exist_ok=True)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(width, height, stops):
    """Vertical multi-stop gradient as an RGB image."""
    img = Image.new("RGB", (width, height))
    px = img.load()
    stops = sorted(stops)
    for y in range(height):
        t = y / max(1, height - 1)
        for i in range(len(stops) - 1):
            p0, c0 = stops[i]
            p1, c1 = stops[i + 1]
            if p0 <= t <= p1:
                local = (t - p0) / max(1e-6, p1 - p0)
                col = lerp(c0, c1, local)
                for x in range(width):
                    px[x, y] = col
                break
    return img


def add_glow(base, center, radius, color, strength=1.0, scale=1.0):
    """Add a soft radial glow using Gaussian-blurred ellipse on an overlay."""
    w, h = base.size
    glow = Image.new("RGB", (w, h), (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = center
    rx, ry = radius * scale, radius
    gd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=color)
    glow = glow.filter(ImageFilter.GaussianBlur(radius * 0.72))
    from PIL import ImageChops
    blended = ImageChops.add(base, glow.point(lambda v: min(255, int(v * strength))))
    return blended


def draw_stars(draw, width, height, seed, count=90, max_radius=1.5):
    rng = random.Random(seed)
    for _ in range(count):
        x = rng.randint(0, width - 1)
        y = rng.randint(0, height - 1)
        r = rng.choice([0.5, 0.6, 0.8, 1.0, 1.2, 1.5]) * max_radius
        alpha = rng.randint(95, 220)
        tint = rng.choice([(205, 235, 255), (170, 215, 255), (230, 245, 255), (190, 180, 255)])
        draw.ellipse([x - r, y - r, x + r, y + r], fill=tuple(int(c * alpha / 255) for c in tint))


def hero():
    W, H = 1200, 380
    base = gradient(W, H, [
        (0.0, (5, 10, 24)),
        (0.45, (8, 22, 54)),
        (0.78, (18, 13, 58)),
        (1.0, (6, 9, 24)),
    ])
    # nebula glows
    base = add_glow(base, (950, 30), 290, (26, 76, 170), 0.9)
    base = add_glow(base, (160, 320), 270, (72, 34, 150), 0.65)
    base = add_glow(base, (760, 260), 150, (20, 128, 140), 0.42)
    # stars on an overlay (bright, crisp)
    stars = Image.new("RGB", (W, H), (0, 0, 0))
    sd = ImageDraw.Draw(stars)
    draw_stars(sd, W, H, 20270101, count=170, max_radius=1.4)
    from PIL import ImageChops
    base = ImageChops.add(base, stars)

    # planet: large lower-right sphere, partly outside frame
    planet = Image.new("RGB", (W, H), (0, 0, 0))
    pd = ImageDraw.Draw(planet)
    cx, cy, r = 1030, 320, 190
    # atmosphere glow rings
    for rr, col in [(r + 34, (13, 42, 84)), (r + 20, (17, 76, 112)), (r + 9, (25, 132, 160))]:
        pd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=col)
    # main sphere gradient by concentric ellipses
    for i in range(36, 0, -1):
        t = i / 36
        rr = r * t
        col = lerp((108, 226, 238), (8, 22, 51), 1 - t)
        pd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=col)
    planet = planet.filter(ImageFilter.GaussianBlur(2.2))
    base = ImageChops.add(base, planet.point(lambda v: min(255, int(v * 0.9))))

    # orbit ring
    orbit = Image.new("RGB", (W, H), (0, 0, 0))
    od = ImageDraw.Draw(orbit)
    od.ellipse([cx - 290, cy - 90, cx + 290, cy + 110], outline=(57, 126, 190), width=2)
    orbit = orbit.filter(ImageFilter.GaussianBlur(1.2))
    base = ImageChops.add(base, orbit)

    # tiny red/blue distant moons
    moons = Image.new("RGB", (W, H), (0, 0, 0))
    md = ImageDraw.Draw(moons)
    md.ellipse([260, 78, 276, 94], fill=(64, 108, 180))
    md.ellipse([103, 210, 111, 218], fill=(160, 92, 200))
    md.ellipse([560, 56, 566, 62], fill=(210, 235, 255))
    moons = moons.filter(ImageFilter.GaussianBlur(0.6))
    base = ImageChops.add(base, moons)

    # subtle bottom vignette to merge with email body
    vign = gradient(W, H, [(0.0, (0, 0, 0)), (0.72, (0, 0, 0)), (1.0, (5, 10, 22))])
    # no need to blend; add slight dark bottom bar visible only for fallback
    base.save(OUT / "hero-cosmos.jpg", "JPEG", quality=78, optimize=True, progressive=True)


def esim_active():
    W, H = 720, 300
    base = gradient(W, H, [(0, (4, 9, 22)), (0.6, (7, 20, 42)), (1, (5, 8, 20))])
    base = add_glow(base, (540, 90), 190, (18, 95, 150), 0.8)
    base = add_glow(base, (130, 245), 170, (42, 24, 110), 0.6)
    stars = Image.new("RGB", (W, H), (0, 0, 0))
    draw_stars(ImageDraw.Draw(stars), W, H, 4242, count=70, max_radius=1.1)

    from PIL import ImageChops
    base = ImageChops.add(base, stars)

    # eSIM chip on the left (flat vector-like, no text/ids)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # signal rings
    for rad, alpha in [(300, 28), (240, 42), (180, 60), (120, 80)]:
        d.arc([250 - rad, 280 - rad, 250 + rad, 280 + rad], start=190, end=350, fill=(70, 220, 255, alpha), width=8)
    # chip shadow / glow
    chip_box = [100, 94, 300, 294]
    glow = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle([x - 22 for x in chip_box[:2]] + [x + 22 for x in chip_box[2:]], radius=58, fill=(44, 145, 255, 90))
    glow = glow.filter(ImageFilter.GaussianBlur(38))
    layer = Image.alpha_composite(glow, layer)
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle(chip_box, radius=42, fill=(14, 38, 78, 255), outline=(115, 230, 255, 255), width=5)
    d.rounded_rectangle([132, 126, 268, 262], radius=26, fill=(8, 22, 48, 255), outline=(66, 139, 214, 255), width=3)
    # SIM cut corner / contact grid
    for x in (154, 190, 226):
        for y in (148, 180, 212):
            d.rounded_rectangle([x, y, x + 24, y + 20], radius=6, fill=(255, 205, 111, 255))
            d.line([x + 5, y + 10, x + 19, y + 10], fill=(154, 92, 22, 255), width=2)
    # active check
    cx, cy, r = 305, 168, 38
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(25, 170, 106, 255), outline=(150, 255, 205, 255), width=4)
    d.line([cx - 16, cy + 1, cx - 4, cy + 14, cx + 19, cy - 14], fill=(255, 255, 255, 255), width=8, joint="curve")
    # small orbit dot
    d.ellipse([438, 180, 458, 200], fill=(102, 229, 255, 255))
    d.arc([300, 10, 680, 300], start=205, end=325, fill=(65, 160, 240, 125), width=3)

    overlay = Image.new("RGB", (W, H), (0, 0, 0))
    overlay.paste(layer.convert("RGB"), (0, 0), layer.getchannel("A"))
    base = ImageChops.add(base, overlay)
    base.save(OUT / "esim-active.jpg", "JPEG", quality=80, optimize=True, progressive=True)


def package_added():
    W, H = 720, 300
    base = gradient(W, H, [(0, (4, 9, 20)), (0.55, (8, 22, 38)), (1, (8, 7, 26))])
    base = add_glow(base, (590, 220), 200, (15, 105, 130), 0.8)
    base = add_glow(base, (150, 60), 190, (68, 30, 140), 0.65)
    stars = Image.new("RGB", (W, H), (0, 0, 0))
    draw_stars(ImageDraw.Draw(stars), W, H, 9191, count=65, max_radius=1.1)

    from PIL import ImageChops
    base = ImageChops.add(base, stars)

    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # stacked package tiles, no text
    tiles = [
        ([130, 118, 390, 208], (17, 48, 88, 255), (74, 167, 255, 255)),
        ([160, 86, 420, 176], (14, 38, 74, 255), (91, 221, 255, 255)),
        ([190, 54, 450, 144], (20, 64, 106, 255), (144, 255, 222, 255)),
    ]
    for box, fill, outline in tiles:
        d.rounded_rectangle(box, radius=30, fill=fill, outline=outline, width=4)
        # tiny abstract data bars
        bx, by = box[0] + 28, box[1] + 28
        for k in range(4):
            d.rounded_rectangle([bx + k * 42, by + 16, bx + k * 42 + 26, by + 44], radius=9, fill=(111, 196, 255, 160))
    # plus badge
    cx, cy, r = 530, 112, 46
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(12, 30, 64, 255), outline=(108, 235, 255, 255), width=4)
    d.line([cx - 21, cy, cx + 21, cy], fill=(255, 255, 255, 255), width=8)
    d.line([cx, cy - 21, cx, cy + 21], fill=(255, 255, 255, 255), width=8)
    # rising arrow / orbit
    d.arc([160, 185, 690, 390], start=198, end=352, fill=(60, 180, 235, 140), width=4)
    d.line([640, 210, 680, 250, 630, 262], fill=(104, 231, 255, 190), width=5)
    d.ellipse([620, 286, 640, 306], fill=(147, 255, 207, 220))

    overlay = Image.new("RGB", (W, H), (0, 0, 0))
    overlay.paste(layer.convert("RGB"), (0, 0), layer.getchannel("A"))
    base = ImageChops.add(base, overlay)
    base.save(OUT / "package-added.jpg", "JPEG", quality=80, optimize=True, progressive=True)


if __name__ == "__main__":
    hero()
    esim_active()
    package_added()
    for name in ("hero-cosmos.jpg", "esim-active.jpg", "package-added.jpg"):
        path = OUT / name
        print(name, path.stat().st_size, "bytes")
