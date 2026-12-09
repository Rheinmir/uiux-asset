#!/usr/bin/env python3
"""themes/: 134 DESIGN.md of VoltAgent/awesome-design-md (MIT) -> one theme each.

  python3 tools/build-themes.py --src <awesome-design-md>/design-md     build themes/ (md copy, css, index.json)
  python3 tools/build-themes.py --check                                  themes/ matches what the builder makes from themes/md

Per theme: themes/md/<slug>.md (the DESIGN.md, copied word for word), themes/css/<slug>.css (CSS variables under
[data-theme-pack="<slug>"]), and one row in themes/index.json (the gallery reads it).

A DESIGN.md with a front matter (124 of 134) gives real tokens: colors, typography, rounded, spacing. The other 10 are
plain prose: their colors are read from the hex codes in the text (most used first) and the row says structured=false.
The semantic names (--t-bg, --t-fg, --t-accent, --t-surface, --t-border) are picked by name from the colors; when no name
fits they are guessed from the palette and the row says inferred=[...]. Nothing is invented beyond that.
"""
import json, os, re, sys, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'themes')
SOURCE_REPO = 'https://github.com/VoltAgent/awesome-design-md'


# ---- a small parser for the YAML subset these files use (nested maps, quoted scalars, plain lists) ----
def scalar(v):
    v = v.strip()
    if len(v) >= 2 and v[0] == v[-1] and v[0] in '"\'':
        v = v[1:-1]
    return v


def parse_front(text):
    root = {}
    stack = [(-1, root)]
    lines = text.splitlines()
    i = 0
    while i < len(lines):
        raw = lines[i]
        i += 1
        if not raw.strip() or raw.lstrip().startswith('#'):
            continue
        indent = len(raw) - len(raw.lstrip(' '))
        line = raw.strip()
        while stack and indent <= stack[-1][0]:
            stack.pop()
        parent = stack[-1][1]
        if line.startswith('- '):
            if isinstance(parent, list):
                parent.append(scalar(line[2:]))
            continue
        m = re.match(r'^([^:]+?)\s*:\s*(.*)$', line)
        if not m or not isinstance(parent, dict):
            continue
        key, val = m.group(1).strip().strip('"\''), m.group(2)
        if val in ('|', '>', '|-', '>-', '|+', '>+'):
            buf = []
            while i < len(lines) and (not lines[i].strip() or len(lines[i]) - len(lines[i].lstrip(' ')) > indent):
                buf.append(lines[i].strip())
                i += 1
            parent[key] = ' '.join(x for x in buf if x)
        elif val == '':
            child = {}
            parent[key] = child
            stack.append((indent, child))
        else:
            parent[key] = scalar(val)
    return root


HEX = re.compile(r'#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')


def norm_hex(h):
    h = h.lower()
    if len(h) == 4:
        h = '#' + ''.join(c * 2 for c in h[1:])
    return h[:7] if len(h) == 9 else h


def lum(h):
    h = norm_hex(h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def pick(colors, patterns):
    """First color whose name matches a pattern, patterns in priority order."""
    for p in patterns:
        for k, v in colors.items():
            if re.fullmatch(p, k) and HEX.fullmatch(v):
                return norm_hex(v), k
    return None, None


def semantic(colors, prefer_dark=None):
    inferred = []
    out = {}
    bg, _ = pick(colors, [r'canvas', r'background', r'bg', r'surface-?0', r'page', r'base', r'surface'])
    fg, _ = pick(colors, [r'ink', r'text', r'on-background', r'on-canvas', r'foreground', r'fg', r'on-surface', r'body'])
    ac, _ = pick(colors, [r'primary', r'accent', r'brand', r'brand-primary', r'link'])
    sf, _ = pick(colors, [r'surface-?1', r'surface', r'card', r'surface-card', r'panel', r'elevated'])
    bd, _ = pick(colors, [r'hairline', r'border', r'divider', r'outline', r'line', r'hairline-strong'])
    hexes = [norm_hex(v) for v in colors.values() if isinstance(v, str) and HEX.fullmatch(v)]
    if not bg:
        if prefer_dark and hexes:
            bg = min(hexes, key=lum)
        else:
            bg = max(hexes, key=lum) if hexes else '#ffffff'
        inferred.append('bg')
    if not fg:
        fg = min(hexes, key=lum) if lum(bg) > 0.4 and hexes else (max(hexes, key=lum) if hexes else '#111111')
        inferred.append('fg')
    if not ac:
        sat = lambda h: max(int(h[i:i + 2], 16) for i in (1, 3, 5)) - min(int(h[i:i + 2], 16) for i in (1, 3, 5))
        ac = max(hexes, key=sat) if hexes else fg
        inferred.append('accent')
    if not sf:
        sf = bg
        inferred.append('surface')
    if not bd:
        bd = fg
        inferred.append('border')
    out.update({'bg': bg, 'fg': fg, 'accent': ac, 'surface': sf, 'border': bd})
    return out, inferred


def brand_name(raw, slug):
    """«Linear-design-analysis» / «1win Analysis» / «Design System Inspired by Kraken» -> the brand name."""
    n = re.sub(r'(?i)^\s*(design[\s_-]*(system|analysis)[\s_-]*)?(inspired[\s_-]*by|of|for)?[\s_-]+', '', raw) if re.match(r'(?i)^\s*design[\s_-]*(system|analysis)', raw) else raw
    n = re.sub(r'(?i)[\s_-]*(design[\s_-]*)?(analysis|system|design[\s_-]*language)\s*$', '', n).strip(' -_')
    n = re.sub(r'(?i)[\s_-]*inspired\s*$', '', n).strip(' -_')
    n = n.replace('-', ' ') if re.fullmatch(r'[A-Za-z0-9-]+', n) else n
    return n or slug.replace('-', ' ')


def css_name(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def build_one(slug, text):
    m = re.match(r'^---\r?\n(.*?)\r?\n---', text, re.S)
    data = parse_front(m.group(1)) if m else {}
    structured = bool(m and isinstance(data.get('colors'), dict) and data['colors'])
    if structured:
        colors = {css_name(k): v for k, v in data['colors'].items() if isinstance(v, str) and HEX.fullmatch(v.strip())}
        colors = {k: norm_hex(v) for k, v in colors.items()}
        name = data.get('name') if isinstance(data.get('name'), str) and data.get('name') else slug
        desc = data.get('description')
        desc = desc if isinstance(desc, str) else ''
        typo = data.get('typography') if isinstance(data.get('typography'), dict) else {}
        rounded = data.get('rounded') if isinstance(data.get('rounded'), dict) else {}
        spacing = data.get('spacing') if isinstance(data.get('spacing'), dict) else {}
    else:
        body = re.sub(r'```[\s\S]*?```', lambda x: x.group(0), text)
        counts = {}
        for h in HEX.findall(body):
            counts[norm_hex(h)] = counts.get(norm_hex(h), 0) + 1
        top = sorted(counts, key=lambda h: (-counts[h], h))[:12]
        colors = {f'c{i + 1}': h for i, h in enumerate(top)}
        h1 = re.search(r'^#\s+(.+)$', text, re.M)
        name = (h1.group(1).strip() if h1 else slug)
        para = re.search(r'^(?!#)(?!\s*$)(.{40,})$', text, re.M)
        desc = para.group(1).strip() if para else ''
        typo, rounded, spacing = {}, {}, {}
    prefer_dark = None
    if not structured:
        # plain prose: read the dark/light hint from the opening of the text (first 1500 characters)
        head = text[:1500].lower()
        dark_hits = len(re.findall(r'\bdark\b|near-black|\bblack (?:background|canvas|surface)|\bnight\b', head))
        light_hits = len(re.findall(r'\blight (?:background|canvas|theme|mode)|\bwhite (?:background|canvas)|\bcream\b|\bpaper\b', head))
        prefer_dark = dark_hits > light_hits
    sem, inferred = semantic(colors, prefer_dark)
    fonts = []
    for role, props in typo.items():
        if isinstance(props, dict) and props.get('fontFamily') and props['fontFamily'] not in fonts:
            fonts.append(props['fontFamily'])
    lines = [f'/* {slug}: from {SOURCE_REPO} (MIT). Variables only; fonts are named, not loaded. */',
             f'[data-theme-pack="{slug}"] {{']
    for k, v in sem.items():
        lines.append(f'  --t-{k}: {v};')
    for k, v in colors.items():
        lines.append(f'  --t-color-{k}: {v};')
    for role, props in typo.items():
        if not isinstance(props, dict):
            continue
        for p, v in props.items():
            if isinstance(v, str) and v:
                lines.append(f'  --t-type-{css_name(role)}-{css_name(p)}: {v if p != "fontFamily" else v};')
    for k, v in rounded.items():
        if isinstance(v, str):
            lines.append(f'  --t-rounded-{css_name(k)}: {v};')
    for k, v in spacing.items():
        if isinstance(v, str):
            lines.append(f'  --t-space-{css_name(k)}: {v};')
    lines.append('}')
    css = '\n'.join(lines) + '\n'
    display = typo.get('display-xl') or typo.get('display-lg') or typo.get('headline') or next(iter(typo.values()), {}) if typo else {}
    row = {
        'slug': slug, 'name': brand_name(name, slug), 'title': name, 'description': re.sub(r'\s+', ' ', desc)[:220],
        'mode': 'dark' if lum(sem['bg']) < 0.3 else 'light', 'structured': structured, 'inferred': inferred,
        'semantic': sem, 'palette': list(colors.values())[:10], 'colors': len(colors), 'fonts': fonts[:3],
        'display_font': (display or {}).get('fontFamily', '') if isinstance(display, dict) else '',
        'bytes': len(text.encode('utf-8')),
    }
    return css, row


def render(md_dir):
    rows, css_by = [], {}
    for fn in sorted(os.listdir(md_dir)):
        if not fn.endswith('.md'):
            continue
        slug = fn[:-3]
        with open(os.path.join(md_dir, fn), encoding='utf-8') as f:
            text = f.read()
        css, row = build_one(slug, text)
        css_by[slug] = css
        rows.append(row)
    idx = {'total': len(rows), 'structured': sum(1 for r in rows if r['structured']), 'source': SOURCE_REPO, 'license': 'MIT', 'themes': rows}
    return css_by, idx


def main():
    args = sys.argv[1:]
    if '--check' in args:
        css_by, idx = render(os.path.join(OUT, 'md'))
        ok = json.dumps(idx, ensure_ascii=False, indent=1) + '\n' == open(os.path.join(OUT, 'index.json'), encoding='utf-8').read()
        for slug, css in css_by.items():
            p = os.path.join(OUT, 'css', slug + '.css')
            ok = ok and os.path.exists(p) and open(p, encoding='utf-8').read() == css
        print('build-themes --check:', 'ok' if ok else 'LECH: chay lai python3 tools/build-themes.py --src <design-md>')
        sys.exit(0 if ok else 1)
    if '--src' not in args:
        print(__doc__)
        sys.exit(2)
    src = os.path.abspath(args[args.index('--src') + 1])
    md_out = os.path.join(OUT, 'md')
    os.makedirs(md_out, exist_ok=True)
    os.makedirs(os.path.join(OUT, 'css'), exist_ok=True)
    n = 0
    for d in sorted(os.listdir(src)):
        f = os.path.join(src, d, 'DESIGN.md')
        if os.path.isfile(f):
            slug = re.sub(r'[^a-z0-9]+', '-', d.lower()).strip('-')
            shutil.copyfile(f, os.path.join(md_out, slug + '.md'))
            n += 1
    css_by, idx = render(md_out)
    for slug, css in css_by.items():
        with open(os.path.join(OUT, 'css', slug + '.css'), 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(css)
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps(idx, ensure_ascii=False, indent=1) + '\n')
    print(f'build-themes: {n} md -> {idx["total"]} theme ({idx["structured"]} co token, {idx["total"] - idx["structured"]} doc tu van ban)')


if __name__ == '__main__':
    main()
