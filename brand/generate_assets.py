#!/usr/bin/env python3
"""Generate the 'Голос' brand assets (master icon, macOS iconset, tray icons)."""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np, os, sys, subprocess, shutil, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAND = os.path.join(ROOT, "brand")
RES = os.path.join(ROOT, "Golos", "src-tauri", "resources")
ICONS = os.path.join(ROOT, "Golos", "src-tauri", "icons")
os.makedirs(BRAND, exist_ok=True)

S = 2048  # supersample canvas

def lerp(c1, c2, t):
    return tuple(int(round(a + (b - a) * t)) for a, b in zip(c1, c2))

def vertical_gradient(size, top, bottom):
    w, h = size
    t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    arr = (np.array(top, dtype=np.float32)[None, None, :] * (1 - t) + np.array(bottom, dtype=np.float32)[None, None, :] * t)
    arr = np.repeat(arr, w, axis=1)
    return Image.fromarray(arr.astype(np.uint8), "RGB")

def rounded_mask(size, box, radius):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle(box, radius=radius, fill=255)
    return m

def make_icon():
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    # macOS-style squircle (rounded square) with margin
    m = int(S * 0.058)
    box = (m, m, S - m, S - m)
    r = int(S * 0.215)

    # soft drop shadow
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    shd = ImageDraw.Draw(sh)
    shd.rounded_rectangle((box[0], box[1] + int(S * 0.018), box[2], box[3] + int(S * 0.018)), radius=r, fill=(0, 0, 0, 120))
    sh = sh.filter(ImageFilter.GaussianBlur(int(S * 0.028)))
    canvas.alpha_composite(sh)

    # background gradient rounded to the squircle
    mask = rounded_mask((S, S), box, r)
    bg = vertical_gradient((S, S), (17, 36, 52), (5, 17, 22)).convert("RGBA")
    # radial teal glow behind the waveform
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = S // 2, int(S * 0.49)
    for rad, alpha in [(int(S*0.44), 28), (int(S*0.36), 42), (int(S*0.28), 60), (int(S*0.19), 70)]:
        gd.ellipse((cx-rad, cy-rad*0.86, cx+rad, cy+rad*0.86), fill=(28, 180, 164, alpha))
    glow = glow.filter(ImageFilter.GaussianBlur(int(S * 0.055)))
    bg = Image.alpha_composite(bg, glow)

    # subtle top sheen
    sheen = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sheen)
    sd.ellipse((int(S*0.10), int(S*-0.22), int(S*0.90), int(S*0.42)), fill=(255, 255, 255, 15))
    sheen = sheen.filter(ImageFilter.GaussianBlur(int(S*0.05)))
    bg = Image.alpha_composite(bg, sheen)

    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    layer.paste(bg, (0, 0), mask)
    canvas.alpha_composite(layer)

    # inner edge highlight
    edge = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ed = ImageDraw.Draw(edge)
    ed.rounded_rectangle((box[0]+3, box[1]+3, box[2]-3, box[3]-3), radius=r-3, outline=(255, 255, 255, 40), width=5)
    ed.rounded_rectangle((box[0]+12, box[1]+12, box[2]-12, box[3]-12), radius=r-12, outline=(120, 240, 225, 20), width=2)
    edge.putalpha(ImageChops.multiply(edge.getchannel("A"), mask))
    canvas.alpha_composite(edge)

    # decorative voice ring with two arcs
    ring = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rcx, rcy, rr = S//2, int(S*0.49), int(S*0.315)
    rb = (rcx-rr, rcy-rr, rcx+rr, rcy+rr)
    rd.arc(rb, start=205, end=335, fill=(94, 234, 212, 235), width=int(S*0.020))
    rd.arc(rb, start=25, end=155, fill=(94, 234, 212, 235), width=int(S*0.020))
    # round the arc caps manually
    for ang, col in [(205, (94,234,212,235)), (335, (94,234,212,235)), (25, (94,234,212,235)), (155, (94,234,212,235))]:
        a = math.radians(ang)
        px, py = rcx + rr*math.cos(a), rcy + rr*math.sin(a)
        rad = int(S*0.010)
        rd.ellipse((px-rad, py-rad, px+rad, py+rad), fill=col)
    # faint full ring
    rd.ellipse(rb, outline=(255, 255, 255, 22), width=int(S*0.004))
    ring = ring.filter(ImageFilter.GaussianBlur(int(S*0.0016)))
    canvas.alpha_composite(ring)

    # coral accent dot (recording / voice spark)
    dot = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dot)
    dx, dy, dr = int(S*0.712), int(S*0.268), int(S*0.037)
    dd.ellipse((dx-dr, dy-dr, dx+dr, dy+dr), fill=(255, 128, 102, 255))
    halo = dot.filter(ImageFilter.GaussianBlur(int(S*0.022)))
    canvas.alpha_composite(halo)
    canvas.alpha_composite(dot)
    # small highlight on the dot
    hl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(hl).ellipse((dx-dr*0.52, dy-dr*0.58, dx+dr*0.02, dy-dr*0.08), fill=(255, 225, 210, 150))
    canvas.alpha_composite(hl)

    # waveform bars: five rounded capsules
    heights = [0.19, 0.37, 0.53, 0.37, 0.19]
    bw = 0.081
    gap = 0.043
    total_w = 5*bw + 4*gap
    x0 = (1 - total_w) / 2
    center_y = 0.49
    bars = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bars)
    for i, hgt in enumerate(heights):
        bx0 = int((x0 + i*(bw+gap)) * S)
        bx1 = int((x0 + i*(bw+gap) + bw) * S)
        bh = int(hgt * S)
        by0 = int((center_y - hgt/2) * S)
        by1 = by0 + bh
        rad = (bx1 - bx0) // 2
        # gradient fill via mask
        bar_mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(bar_mask).rounded_rectangle((bx0, by0, bx1, by1), radius=rad, fill=255)
        # vertical gradient: warm-white top -> mint -> teal bottom
        grad = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        ga = np.zeros((S, S, 4), dtype=np.uint8)
        ys = np.arange(S)
        t = np.clip((ys - by0) / max(1, by1 - by0), 0, 1)
        top = np.array([214, 255, 247, 255], dtype=np.float32)
        mid = np.array([94, 234, 212, 255], dtype=np.float32)
        bot = np.array([20, 184, 166, 255], dtype=np.float32)
        col = np.where(t[:, None] < 0.55, top + (mid - top) * (t[:, None] / 0.55), mid + (bot - mid) * ((t[:, None] - 0.55) / 0.45))
        ga[:, :, :] = col[:, None, :].astype(np.uint8)
        grad = Image.fromarray(ga, "RGBA")
        bars.paste(grad, (0, 0), bar_mask)
    # glow behind bars
    glow_bars = bars.filter(ImageFilter.GaussianBlur(int(S*0.026)))
    glow_bars.putalpha(glow_bars.getchannel("A").point(lambda a: int(a * 0.42)))
    canvas.alpha_composite(glow_bars)
    canvas.alpha_composite(bars)

    # extra specular glint on bars (top third)
    spec = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    spd = ImageDraw.Draw(spec)
    for i, hgt in enumerate(heights):
        bx0 = int((x0 + i*(bw+gap)) * S)
        bx1 = int((x0 + i*(bw+gap) + bw) * S)
        bh = int(hgt * S)
        by0 = int((center_y - hgt/2) * S)
        spd.rounded_rectangle((bx0+int(bw*S*0.20), by0+int(bh*0.10), bx0+int(bw*S*0.44), by0+int(bh*0.42)), radius=int(bw*S*0.11), fill=(255, 255, 255, 85))
    spec = spec.filter(ImageFilter.GaussianBlur(int(S*0.006)))
    # clip spec to bars area roughly
    canvas.alpha_composite(spec)

    return canvas.resize((1024, 1024), Image.LANCZOS)


def make_tray(kind, color, size=64, accent=None):
    """Draw a crisp menu-bar glyph (waveform + state marker) on transparent 64px canvas."""
    scale = 4
    c = size * scale
    im = Image.new("RGBA", (c, c), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    col = color
    if kind == "transcribing":
        # circular ring + center dot
        rr = int(c*0.33)
        cx = cy = c//2
        d.ellipse((cx-rr, cy-rr, cx+rr, cy+rr), outline=col, width=int(c*0.085))
        d.ellipse((cx-int(c*0.09), cy-int(c*0.09), cx+int(c*0.09), cy+int(c*0.09)), fill=accent or col)
        # arc gap marker
        d.arc((cx-rr, cy-rr, cx+rr, cy+rr), start=-50, end=40, fill=(0,0,0,0), width=int(c*0.11))
    else:
        # five bars
        heights = [0.22, 0.40, 0.60, 0.40, 0.22]
        if kind == "warning":
            heights = [0.24, 0.44, 0.62, 0.44, 0.24]
        bw = c*0.085
        gap = c*0.052
        total = 5*bw + 4*gap
        x0 = (c-total)/2
        cy = c/2
        for i, hgt in enumerate(heights):
            x = x0 + i*(bw+gap)
            hh = c*hgt
            d.rounded_rectangle((x, cy-hh/2, x+bw, cy+hh/2), radius=bw/2, fill=col)
        if kind in ("recording", "warning") and accent:
            r = c*0.15
            ax, ay = c*0.80, c*0.22
            d.ellipse((ax-r, ay-r, ax+r, ay+r), fill=accent)
    return im.resize((size, size), Image.LANCZOS)


def save_png(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, "PNG")


def main():
    master = make_icon()
    save_png(master, os.path.join(BRAND, "golos-icon-1024.png"))
    save_png(master.resize((512, 512), Image.LANCZOS), os.path.join(BRAND, "golos-icon-512.png"))
    save_png(master.resize((256, 256), Image.LANCZOS), os.path.join(BRAND, "golos-icon-256.png"))
    save_png(master.resize((64, 64), Image.LANCZOS), os.path.join(BRAND, "golos-icon-64.png"))

    # iconset -> icns + Tauri icons
    if os.path.isdir(ICONS):
        iconset = os.path.join(BRAND, "Golos.iconset")
        if os.path.isdir(iconset): shutil.rmtree(iconset)
        os.makedirs(iconset)
        for pts, name in [(16,"icon_16x16.png"),(32,"icon_16x16@2x.png"),(32,"icon_32x32.png"),(64,"icon_32x32@2x.png"),(128,"icon_128x128.png"),(256,"icon_128x128@2x.png"),(256,"icon_256x256.png"),(512,"icon_256x256@2x.png"),(512,"icon_512x512.png"),(1024,"icon_512x512@2x.png")]:
            save_png(master.resize((pts, pts), Image.LANCZOS), os.path.join(iconset, name))
        try:
            subprocess.run(["iconutil", "-c", "icns", iconset, "-o", os.path.join(ICONS, "icon.icns")], check=True)
        except Exception as e:
            print("iconutil failed:", e)
        for sz, name in [(32,"32x32.png"),(64,"64x64.png"),(128,"128x128.png"),(256,"128x128@2x.png"),(512,"128x128@2x.png"),(1024,"icon.png")]:
            save_png(master.resize((sz, sz), Image.LANCZOS), os.path.join(ICONS, name))
        # Windows store logos (sizes Tauri expects)
        for sz, name in [(30,"Square30x30Logo.png"),(44,"Square44x44Logo.png"),(71,"Square71x71Logo.png"),(89,"Square89x89Logo.png"),(107,"Square107x107Logo.png"),(142,"Square142x142Logo.png"),(150,"Square150x150Logo.png"),(284,"Square284x284Logo.png"),(310,"Square310x310Logo.png"),(50,"StoreLogo.png")]:
            save_png(master.resize((sz, sz), Image.LANCZOS), os.path.join(ICONS, name))
        save_png(master.resize((512, 512), Image.LANCZOS), os.path.join(ICONS, "logo.png"))

    if os.path.isdir(RES):
        white = (255, 255, 255, 255)
        dark = (20, 20, 22, 255)
        mint = (94, 234, 212, 255)
        coral = (255, 128, 102, 255)
        amber = (251, 191, 36, 255)
        # idle: light glyph for dark menu bars, dark glyph for light menu bars
        save_png(make_tray("idle", white), os.path.join(RES, "tray_idle.png"))
        save_png(make_tray("idle", dark), os.path.join(RES, "tray_idle_dark.png"))
        save_png(make_tray("recording", white, accent=coral), os.path.join(RES, "tray_recording.png"))
        save_png(make_tray("recording", dark, accent=coral), os.path.join(RES, "tray_recording_dark.png"))
        save_png(make_tray("transcribing", white, accent=mint), os.path.join(RES, "tray_transcribing.png"))
        save_png(make_tray("transcribing", dark, accent=mint), os.path.join(RES, "tray_transcribing_dark.png"))
        save_png(make_tray("warning", white, accent=amber), os.path.join(RES, "tray_idle_warning.png"))
        save_png(make_tray("warning", dark, accent=amber), os.path.join(RES, "tray_idle_warning_dark.png"))
        # colored (Linux / app icon 64px)
        save_png(make_tray("idle", mint), os.path.join(RES, "handy.png"))
        save_png(make_tray("warning", mint, accent=amber), os.path.join(RES, "handy_warning.png"))
        save_png(make_tray("recording", mint, accent=coral), os.path.join(RES, "recording.png"))
        save_png(make_tray("transcribing", mint, accent=mint), os.path.join(RES, "transcribing.png"))
    print("brand assets generated")

if __name__ == "__main__":
    main()
