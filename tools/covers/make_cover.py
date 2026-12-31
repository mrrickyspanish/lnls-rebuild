"""Build a Daily Dribble cover from a player cutout and a world plate.

See COVER_STANDARD.md at the repo root for the rules this follows.

    python tools/covers/make_cover.py wash  --cutout cut.png --out cover.jpg
    python tools/covers/make_cover.py paper --cutout cut.png --out cover.jpg

The cutout is a transparent PNG made by cutout.py from a real photo. The
player's pixels are only re-toned and screened here, never redrawn.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1920, 1080
PLATES = Path(__file__).parent / 'plates'

# The link preview shows the middle of the cover: a 640 by 618 window of a
# 1200 by 630 card (lib/share/card.tsx). Keep the hero inside it.
PREVIEW_W, PREVIEW_H = 640, 618


def screen(w, h, period, angle=45.0):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    a = np.deg2rad(angle)
    u = x * np.cos(a) + y * np.sin(a)
    v = -x * np.sin(a) + y * np.cos(a)
    return (np.cos(2 * np.pi * u / period) + np.cos(2 * np.pi * v / period)) / 4 + 0.5


def tone(gray, lo, hi, gamma):
    return np.clip((gray - lo) / (hi - lo), 0, 1) ** gamma


def halftone(g, mix, period):
    hard = np.clip((g - screen(g.shape[1], g.shape[0], period)) * 6 + 0.5, 0, 1)
    return g * (1 - mix) + hard * mix


def ramp(g, stops):
    xs = np.array([s[0] for s in stops], np.float32)
    cols = np.array([s[1] for s in stops], np.float32)
    return np.stack([np.interp(g, xs, cols[:, c]) for c in range(3)], -1)


def lum(img):
    a = np.asarray(img.convert('RGB'), np.float32) / 255
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def sharpen(g, amount):
    im = Image.fromarray((g * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(2, amount, 2))
    return np.asarray(im, np.float32) / 255


def place(cutout, scale, x, drop):
    """Scale the cutout and stand it on the bottom edge of the frame."""
    c = cutout.resize((round(cutout.width * scale), round(cutout.height * scale)), Image.LANCZOS)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    layer.paste(c, (x, H - c.height + drop))
    return layer


def wash(args, rng):
    """Two-color wash: the hero in gold and purple, anyone else pushed back in purple, over smoke."""
    plate = Image.open(args.plate or PLATES / 'smoke-purple-gold.jpg').convert('RGB').resize((W, H))
    layer = place(Image.open(args.cutout).convert('RGBA'), args.scale or 0.96, args.x if args.x is not None else 206, args.drop)
    alpha = np.asarray(layer.split()[3], np.float32) / 255
    g = sharpen(tone(lum(layer), 0.04, 0.92, 0.95), 90)
    hero = ramp(halftone(g ** 0.78, 0.38, 6.5), [
        (0.0, (14, 4, 34)), (0.30, (58, 20, 118)), (0.55, (120, 62, 170)),
        (0.72, (232, 150, 40)), (1.0, (255, 214, 120))])
    side = ramp(halftone(g, 0.38, 6.5), [
        (0.0, (12, 4, 30)), (0.45, (62, 26, 120)), (0.8, (128, 84, 178)), (1.0, (196, 160, 226))])
    # Everything left of --split is the hero. Past it, players are pushed back.
    xs = np.linspace(0, 1, W, dtype=np.float32)[None, :]
    m = np.clip((xs - args.split) / 0.02, 0, 1)[..., None] if args.split < 1 else np.zeros((1, W, 1), np.float32)
    fig = hero * (1 - m) + side * m
    base = np.asarray(plate, np.float32)
    seat = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(26)), np.float32)[..., None] / 255
    base = base * (1 - 0.35 * seat)
    out = base * (1 - alpha[..., None]) + fig * alpha[..., None]
    return out + rng.normal(0, 3.2, out.shape)


def paper(args, rng):
    """One color on paper: a black and white halftone cutout on cream paper with one flat color circle."""
    base = np.asarray(Image.open(args.plate or PLATES / 'paper-cream.jpg').convert('RGB').resize((W, H)), np.float32)
    cx, cy, r = args.circle
    circ = Image.new('L', (W, H), 0)
    ImageDraw.Draw(circ).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    ca = np.asarray(circ.filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255 * 0.96
    ink_color = np.array(args.color, np.float32)
    grain = base.mean(-1, keepdims=True) / 235.0
    base = base * (1 - ca[..., None]) + (ink_color * grain) * ca[..., None]
    layer = place(Image.open(args.cutout).convert('RGBA'), args.scale or 1.48, args.x if args.x is not None else 720, args.drop)
    alpha = np.asarray(layer.split()[3], np.float32) / 255
    g = sharpen(tone(lum(layer), 0.03, 0.93, 1.35), 110)
    ink = ramp(halftone(g, 0.42, 6.0), [(0.0, (22, 20, 20)), (1.0, (244, 240, 230))])
    out = base * (1 - alpha[..., None]) + ink * alpha[..., None]
    return out + rng.normal(0, 2.2, out.shape)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('look', choices=['wash', 'paper'])
    p.add_argument('--cutout', required=True, help='transparent PNG from cutout.py')
    p.add_argument('--out', required=True, help='where to save the 1920 by 1080 cover')
    p.add_argument('--plate', help='world plate to use in place of the stock one')
    p.add_argument('--scale', type=float, help='size of the cutout against its own pixels')
    p.add_argument('--x', type=int, help='left edge of the cutout in the frame')
    p.add_argument('--drop', type=int, default=0, help='push the cutout down past the bottom edge, in pixels')
    p.add_argument('--split', type=float, default=0.392, help='wash: share of the width that is the hero (1 for a lone player)')
    p.add_argument('--circle', type=int, nargs=3, default=[905, 520, 440], metavar=('X', 'Y', 'R'), help='paper: the color circle')
    p.add_argument('--color', type=int, nargs=3, default=[204, 163, 58], metavar=('R', 'G', 'B'), help='paper: the one color')
    p.add_argument('--preview', help='also save what the link preview will show')
    args = p.parse_args()

    rng = np.random.default_rng(11)
    out = wash(args, rng) if args.look == 'wash' else paper(args, rng)
    cover = Image.fromarray(out.clip(0, 255).astype(np.uint8))
    cover.save(args.out, quality=93)
    if args.preview:
        w = round(W * PREVIEW_H / H)
        left = (w - PREVIEW_W) // 2
        cover.resize((w, PREVIEW_H), Image.LANCZOS).crop((left, 0, left + PREVIEW_W, PREVIEW_H)).save(args.preview, quality=88)
    print(f'saved {args.out} ({W} by {H})')


if __name__ == '__main__':
    main()
