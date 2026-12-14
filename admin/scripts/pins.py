#!/usr/bin/env python3
"""Pinterest pin images for ProjectCostKit (1000 x 1500 JPG).

Three layouts that share the site's look (navy, tape yellow, Poppins):
  a     photo on top, tape ruler, navy text panel (the original pin style)
  b     tape-yellow headline panel on top, photo below (second design)
  state photo strip, navy panel with the state name and price range

Usage (from the repo root):
  python3 admin/scripts/pins.py a  <slug> [<slug> ...]
  python3 admin/scripts/pins.py b  <slug> [<slug> ...]
  python3 admin/scripts/pins.py state <slug> [<slug> ...]
Writes assets/img/pins/<slug>.jpg (a, state) or <slug>-2.jpg (b).
"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FONT_DIR = '/usr/share/fonts/truetype/google-fonts'
SEMIBOLD = os.environ.get('POPPINS_600', '/home/claude/work/Poppins-SemiBold.ttf')
W, H = 1000, 1500
NAVY = (22, 50, 79)
TAPE = (255, 201, 60)
TAPE_INK = (43, 33, 0)
SOFT = (197, 212, 227)
WHITE = (255, 255, 255)


def font(weight, size):
    files = {400: 'Poppins-Regular.ttf', 500: 'Poppins-Medium.ttf', 700: 'Poppins-Bold.ttf'}
    if weight == 600:
        return ImageFont.truetype(SEMIBOLD if os.path.exists(SEMIBOLD) else os.path.join(FONT_DIR, 'Poppins-Bold.ttf'), size)
    return ImageFont.truetype(os.path.join(FONT_DIR, files[weight]), size)


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def load(slug):
    return json.load(open(os.path.join(ROOT, 'content/posts', slug + '.json')))


SITE = json.load(open(os.path.join(ROOT, 'content/site.json')))
CATS = {c['slug']: c for c in SITE['categories']}


def photo(p, w, h, shift=0.0):
    src = os.path.join(ROOT, p['cover']['src'].lstrip('/'))
    im = Image.open(src).convert('RGB')
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x = round((im.width - w) / 2 + shift * (im.width - w) / 2)
    y = round((im.height - h) / 2)
    return im.crop((x, y, x + w, y + h))


def wrap(text, f, maxw, draw):
    words, lines, cur = text.split(), [], ''
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if draw.textlength(t, font=f) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    return lines


def tape(draw, y0, y1, bg=TAPE, ink=TAPE_INK):
    draw.rectangle((0, y0, W, y1), fill=bg)
    for x in range(4, W, 10):
        major = (x - 4) % 50 == 0
        draw.rectangle((x, y0, x + (2 if major else 1), y0 + (17 if major else 9)), fill=ink)


def footer(img, draw, y, dark=True):
    logo = Image.open(os.path.join(ROOT, 'assets/img/icon-192.png')).convert('RGBA').resize((56, 56), Image.LANCZOS)
    img.paste(logo, (70, y), logo)
    draw.text((146, y + 28), 'projectcostkit.com', font=font(600, 34), fill=WHITE if dark else NAVY, anchor='lm')


def chip(draw, text, color, x, y):
    f = font(600, 28)
    tw = draw.textlength(text, font=f)
    draw.rounded_rectangle((x, y, x + tw + 56, y + 58), radius=29, fill=WHITE)
    draw.text((x + 28, y + 29), text, font=f, fill=color, anchor='lm')


def split_title(p):
    t = p['title']
    m = re.match(r'^(.*?(?:Calculator|Checklist|Template)):\s+(.*)$', t)
    if m:
        return m.group(1), m.group(2)
    return ('Free calculator' if p.get('tool') else 'Plain-English guide'), t


def subline(p):
    return 'Free calculator with a worked example' if p.get('tool') else 'Plain-English guide, every source linked'


def fit_title(draw, text, maxw, sizes, max_lines):
    for s in sizes:
        f = font(700, s)
        lines = wrap(text, f, maxw, draw)
        if len(lines) <= max_lines:
            return f, lines, round(s * 1.2)
    return f, lines, round(s * 1.2)


def design_a(slug, eyebrow=None, title=None, sub=None):
    p = load(slug)
    eb, tt = split_title(p)
    eyebrow, title, sub = eyebrow or eb, title or tt, sub or subline(p)
    cat = CATS[p['category']]
    img = Image.new('RGB', (W, H), NAVY)
    img.paste(photo(p, W, 900), (0, 0))
    d = ImageDraw.Draw(img)
    chip(d, cat['name'], hexrgb(cat['color']), 50, 810)
    tape(d, 900, 940)
    f, lines, lh = fit_title(d, title, 860, [78, 72, 66], 3)
    if len(lines) > 3:
        f, lines, lh = fit_title(d, title, 860, [60, 56, 52], 4)
    block = 30 + 26 + (len(lines) - 1) * lh + f.size + 34 + 30
    top = 960 + max(0, (1380 - 960 - block) // 2)
    d.text((70, top + 30), eyebrow, font=font(600, 30), fill=TAPE, anchor='ls')
    y = top + 56
    for ln in lines:
        d.text((70, y), ln, font=f, fill=WHITE, anchor='lt')
        y += lh
    d.text((70, top + 56 + (len(lines) - 1) * lh + f.size + 34), sub, font=font(400, 30), fill=SOFT, anchor='lt')
    footer(img, d, 1404)
    out = os.path.join(ROOT, 'assets/img/pins', slug + '.jpg')
    img.save(out, quality=86, optimize=True, progressive=True)
    return out


def design_b(slug, title=None, eyebrow=None):
    p = load(slug)
    title = title or p.get('seoTitle') or p['title']
    eyebrow = eyebrow or ('Free calculator' if p.get('tool') else 'Plain-English guide')
    img = Image.new('RGB', (W, H), TAPE)
    img.paste(photo(p, W, 900, shift=0.35), (0, 600))
    d = ImageDraw.Draw(img)
    fe = font(600, 28)
    tw = d.textlength(eyebrow, font=fe)
    d.rounded_rectangle((70, 70, 70 + tw + 52, 126), radius=28, fill=NAVY)
    d.text((70 + 26, 98), eyebrow, font=fe, fill=WHITE, anchor='lm')
    for size in [86, 80, 74, 68, 62, 56, 50]:
        f = font(700, size)
        lines = wrap(title, f, 860, d)
        lh = round(size * 1.16)
        block = (len(lines) - 1) * lh + f.size
        if block <= 360:
            break
    y = 150 + max(0, (390 - block) // 2)
    for ln in lines:
        d.text((70, y), ln, font=f, fill=NAVY, anchor='lt')
        y += lh
    # ruler edge between headline and photo
    tape(d, 560, 600, bg=NAVY, ink=TAPE)
    # site badge over the photo
    fb = font(600, 32)
    bw = 56 + 18 + d.textlength('projectcostkit.com', font=fb) + 40
    d.rounded_rectangle((50, 1390, 50 + bw, 1462), radius=36, fill=NAVY)
    logo = Image.open(os.path.join(ROOT, 'assets/img/icon-192.png')).convert('RGBA').resize((48, 48), Image.LANCZOS)
    img.paste(logo, (66, 1402), logo)
    d.text((66 + 48 + 16, 1426), 'projectcostkit.com', font=fb, fill=WHITE, anchor='lm')
    out = os.path.join(ROOT, 'assets/img/pins', slug + '-2.jpg')
    img.save(out, quality=86, optimize=True, progressive=True)
    return out


def money(x):
    return '${:,.0f}'.format(x)


def design_state(slug, shift=0.0):
    p = load(slug)
    state = re.search(r'(?:Exterior|Interior) in (.+?) \(', p['title']).group(1)
    inside = 'Interior' in p['title']
    lo, hi = p['tool']['defaults']['lo'], p['tool']['defaults']['hi']
    cat = CATS[p['category']]
    img = Image.new('RGB', (W, H), NAVY)
    img.paste(photo(p, W, 700, shift=shift), (0, 0))
    d = ImageDraw.Draw(img)
    # faint blueprint grid on the panel
    for x in range(0, W, 40):
        d.line((x, 740, x, H), fill=(30, 60, 92))
    for y in range(740, H, 40):
        d.line((0, y, W, y), fill=(30, 60, 92))
    chip(d, cat['name'], hexrgb(cat['color']), 50, 610)
    tape(d, 700, 740)
    d.text((70, 840), ('Interior' if inside else 'Exterior') + ' painting cost in 2026', font=font(600, 32), fill=TAPE, anchor='ls')
    fs = font(700, 108 if d.textlength(state, font=font(700, 108)) <= 860 else 86)
    d.text((66, 868), state, font=fs, fill=WHITE, anchor='lt')
    price = money(2000 * lo) + ' to ' + money(2000 * hi)
    d.text((70, 1030), price, font=font(700, 78), fill=TAPE, anchor='lt')
    d.text((70, 1140), 'to paint the inside of a 2,000 sq ft home' if inside else 'to paint a 2,000 sq ft house', font=font(500, 34), fill=WHITE, anchor='lt')
    d.text((70, 1200), ('${:.2f} to ${:.2f} per sq ft, plus room prices' if inside else '${:.2f} to ${:.2f} per sq ft, plus metro prices').format(lo, hi), font=font(400, 30), fill=SOFT, anchor='lt')
    footer(img, d, 1404)
    out = os.path.join(ROOT, 'assets/img/pins', slug + '.jpg')
    img.save(out, quality=86, optimize=True, progressive=True)
    return out


if __name__ == '__main__':
    kind, slugs = sys.argv[1], sys.argv[2:]
    fn = {'a': design_a, 'b': design_b, 'state': design_state}[kind]
    for i, s in enumerate(slugs):
        print(fn(s, shift=((i % 5) - 2) * 0.4) if kind == 'state' else fn(s))
