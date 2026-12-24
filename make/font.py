# Draws the app's heading font and writes fonts/cut.ttf. Run from the project folder: python make/font.py
# Every edge is a straight cut, the way letters are inlaid in a tile floor. No outside font is used.

import math, struct, time

H, D = 700, 66          # letter height, and half the thickness of a stroke
B, T, M, C = D, H - D, 350, 92  # centerlines of the bottom, top and middle bars, and the corner cut


def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def solid(p):  # outside edges run clockwise in this format, holes the other way
    return p if area(p) < 0 else p[::-1]


def hole(p):
    return p if area(p) > 0 else p[::-1]


def offset(points, closed, d):
    n, out = len(points), []
    for i, (x, y) in enumerate(points):
        a = points[i - 1] if closed or i else None
        b = points[(i + 1) % n] if closed or i < n - 1 else None
        dirs = []
        for p, q in ((a, (x, y)), ((x, y), b)):
            if p and q:
                k = math.hypot(q[0] - p[0], q[1] - p[1])
                dirs.append(((q[0] - p[0]) / k, (q[1] - p[1]) / k))
        if len(dirs) == 1:
            ux, uy = dirs[0]
            out.append((x - uy * d, y + ux * d))
        else:
            (ax, ay), (bx, by) = dirs
            nx, ny = -(ay + by), ax + bx
            k = d / ((nx * -ay + ny * ax) or 1)
            out.append((x + nx * k, y + ny * k))
    return out


def stroke(points, closed=False, d=D):
    a, b = offset(points, closed, d), offset(points, closed, -d)
    if closed:
        a, b = (a, b) if abs(area(a)) > abs(area(b)) else (b, a)
        return [solid(a), hole(b)]
    return [solid(a + b[::-1])]


def diag(x0, y0, x1, y1, w):  # a slanted stroke with flat ends
    return [solid([(x0 - w / 2, y0), (x0 + w / 2, y0), (x1 + w / 2, y1), (x1 - w / 2, y1)])]


def box(x0, y0, x1, y1):
    return [solid([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])]


def loop(x0, y0, x1, y1, c=C, d=D):
    return stroke([(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)], True, d)


G = {}


def glyph(chars, w, *parts):
    shapes = [c for p in parts for c in p]
    for ch in chars:
        G[ch] = (w, shapes)


def letters():
    w = 424; l, r = D, w - D
    stem = box(0, 0, 2 * D, H)
    glyph('A', w, stroke([(l, 0), (l, T - C), (l + C, T), (r - C, T), (r, T - C), (r, 0)]), box(D, 180, r, 300))
    glyph('B', w + 6, stem, stroke([(l, B), (r - C + 6, B), (r + 6, B + C), (r + 6, 300), (r - 54, 360), (l, 360)]), stroke([(l, 360), (r - 74, 360), (r - 14, 420), (r - 14, T - 80), (r - 94, T), (l, T)]))
    glyph('C', w, stroke([(r, 232), (r, B + C), (r - C, B), (l + C, B), (l, B + C), (l, T - C), (l + C, T), (r - C, T), (r, T - C), (r, 468)]))
    glyph('D', w + 8, stem, stroke([(l, B), (r - 112, B), (r + 8, B + 120), (r + 8, T - 120), (r - 112, T), (l, T)]))
    glyph('E', 366, stem, box(D, 0, 366, 126), box(D, 294, 336, 414), box(D, 574, 366, H))
    glyph('F', 356, stem, box(D, 264, 326, 384), box(D, 574, 356, H))
    glyph('G', w + 4, stroke([(r + 4, 490), (r + 4, T - C), (r - C, T), (l + C, T), (l, T - C), (l, B + C), (l + C, B), (r - C, B), (r + 4, B + C), (r + 4, 390)]), box(212, 274, r + 4, 390))
    glyph('H', w + 8, stem, box(w + 8 - 2 * D, 0, w + 8, H), box(D, 290, w, 410))
    glyph('I', 132, stem)
    glyph('J', 396, stroke([(330, H), (330, B + C), (330 - C, B), (l + C, B), (l, B + C), (l, 236)]))
    glyph('K', 450, stem, diag(172, 262, 368, H, 158), diag(206, 424, 366, 0, 162))
    glyph('L', 352, stem, box(D, 0, 352, 126))
    glyph('M', 560, [solid([(0, 0), (0, H), (138, H), (280, 392), (422, H), (560, H), (560, 0), (430, 0), (430, 420), (330, 206), (230, 206), (130, 420), (130, 0)])])
    glyph('N', 456, [solid([(0, 0), (0, H), (128, H), (326, 296), (326, H), (456, H), (456, 0), (328, 0), (130, 404), (130, 0)])])
    glyph('O', w + 4, loop(l, B, r + 4, T))
    glyph('P', w - 4, stem, stroke([(l, T), (r - C - 4, T), (r - 4, T - C), (r - 4, 288 + C), (r - C - 4, 288), (l, 288)]))
    glyph('Q', w + 4, loop(l, B, r + 4, T), diag(262, 222, 392, -46, 150))
    glyph('R', w + 6, stem, stroke([(l, T), (r - C - 4, T), (r - 4, T - C), (r - 4, 300 + C), (r - C - 4, 300), (l, 300)]), diag(232, 300, 350, 0, 154))
    glyph('S', w - 6, stroke([(r - 6, 484), (r - 6, T - C), (r - 6 - C, T), (l + C, T), (l, T - C), (l, M + 82), (l + 82, M), (r - 88, M), (r - 6, M - 82), (r - 6, B + C), (r - 6 - C, B), (l + C, B), (l, B + C), (l, 216)]))
    glyph('T', 408, box(0, 574, 408, H), box(138, 0, 270, H))
    glyph('U', w + 2, stroke([(l, H), (l, B + C), (l + C, B), (r + 2 - C, B), (r + 2, B + C), (r + 2, H)]))
    glyph('V', 456, [solid([(0, H), (140, H), (228, 226), (316, H), (456, H), (306, 0), (150, 0)])])
    glyph('W', 660, [solid([(0, H), (134, H), (190, 246), (270, 610), (390, 610), (470, 246), (526, H), (660, H), (544, 0), (406, 0), (330, 356), (254, 0), (116, 0)])])
    glyph('X', 456, diag(76, 0, 380, H, 152), diag(380, 0, 76, H, 152))
    glyph('Y', 448, [solid([(0, H), (146, H), (224, 452), (302, H), (448, H), (290, 272), (290, 0), (158, 0), (158, 272)])])
    glyph('Z', 398, [solid([(0, H), (398, H), (398, 584), (160, 126), (398, 126), (398, 0), (0, 0), (0, 116), (238, 574), (0, 574)])])


def digits():
    w = 414; l, r = D, w - D  # all one width, so columns of numbers line up
    glyph('0', w, loop(l, B, r, T))
    glyph('1', w, [solid([(166, 0), (166, 532), (62, 480), (62, 606), (196, H), (298, H), (298, 0)])])
    glyph('2', w, [solid([(0, 470), (0, 580), (120, H), (294, H), (w, 580), (w, 424), (176, 126), (w, 126), (w, 0), (0, 0), (0, 124), (282, 470), (282, 526), (240, 570), (174, 570), (132, 526), (132, 470)])])
    up = [(l, 484), (l, T - C), (l + C, T), (r - C, T), (r, T - C), (r, M + 74), (r - 74, M), (150, M)]
    glyph('3', w, stroke(up), stroke([(150, M), (r - 74, M), (r, M - 74), (r, B + C), (r - C, B), (l + C, B), (l, B + C), (l, 216)]))
    glyph('4', w, [solid([(206, H), (356, H), (356, 252), (w, 252), (w, 132), (356, 132), (356, 0), (228, 0), (228, 132), (0, 132), (0, 246)]), hole([(228, 252), (228, 512), (112, 252)])])
    glyph('5', w - 0, box(0, 574, 392, H), box(0, 338, 132, H), stroke([(l, 396), (r - C, 396), (r, 396 - C), (r, B + C), (r - C, B), (l + C, B), (l, B + C), (l, 200)]))
    six = [stroke([(r, 500), (r, T - C), (r - C, T), (l + C, T), (l, T - C), (l, 200)])[0]] + stroke([(l + C, B), (r - C, B), (r, B + C), (r, 402 - C), (r - C, 402), (l, 402), (l, B + C)], True)
    glyph('6', w, six)
    glyph('7', w, [solid([(0, H), (w, H), (w, 580), (224, 0), (84, 0), (272, 574), (0, 574)])])
    glyph('8', w, loop(l + 6, 366, r - 6, T, 78), loop(l, B, r, 366, 82))
    glyph('9', w, [[(w - x, H - y) for x, y in p] for p in six])


def marks():
    dot = lambda x, y, k=132: box(x, y, x + k, y + k)
    glyph('.', 132, dot(0, 0)); glyph(':', 132, dot(0, 40), dot(0, 380))
    glyph(',', 132, [solid([(0, 132), (132, 132), (132, 20), (62, -120), (0, -120), (30, 0), (0, 0)])])
    glyph("'\u2019", 126, [solid([(0, H), (126, H), (98, 440), (28, 440)])])
    glyph('"\u201d', 296, [solid([(0, H), (126, H), (98, 440), (28, 440)])], [solid([(170, H), (296, H), (268, 440), (198, 440)])])
    glyph('-\u2212', 270, box(0, 292, 270, 412)); glyph('/', 330, diag(66, -40, 264, H + 40, 132))
    glyph('+', 360, box(0, 292, 360, 412), box(120, 172, 240, 532)); glyph('=', 340, box(0, 180, 340, 296), box(0, 404, 340, 520))
    glyph('\u00f7', 360, box(0, 292, 360, 412), dot(120, 490, 120), dot(120, 94, 120)); glyph('\u00d7', 360, diag(75, 170, 285, 534, 150), diag(285, 170, 75, 534, 150))
    glyph('!', 140, [solid([(0, H), (140, H), (118, 206), (22, 206)])], dot(4, 0)); glyph('\u00b0', 230, loop(50, 520, 180, 650, 44, 48))
    glyph('?', 390, stroke([(D, 484), (D, T - C), (D + C, T), (324 - C, T), (324, T - C), (324, 440), (236, 352), (236, 206)]), dot(170, 0))
    glyph('(', 210, stroke([(210, 640), (170, 640), (D, 536), (D, 164), (170, 60), (210, 60)])); glyph(')', 210, [[(210 - x, H - y) for x, y in p] for p in stroke([(210, 640), (170, 640), (D, 536), (D, 164), (170, 60), (210, 60)])])
    glyph('%', 560, diag(130, 0, 430, H, 116), loop(50, 420, 190, 650, 50, 50), loop(370, 50, 510, 280, 50, 50))
    glyph('#', 470, box(96, 0, 196, H), box(274, 0, 374, H), box(0, 180, 470, 280), box(0, 420, 470, 520))
    glyph('&', 470, stroke([(400, 330), (400, B + C), (400 - C, B), (l0 := D, B + C), (D, 250), (270, 470), (270, T - 60), (210, T), (150, T), (90, T - 60), (90, 500), (420, 30)], False, 58))


letters(); digits(); marks()
for a in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
    G[a.lower()] = G[a]

SIDE = 36
order, cmap = [(500, [solid([(60, 0), (440, 0), (440, H), (60, H)]), hole([(130, 70), (370, 70), (370, 630), (130, 630)])]), (150, [])], {32: 1, 160: 1}
seen = {}
for ch, (w, shapes) in G.items():
    key = id(shapes)
    if key not in seen:
        seen[key] = len(order)
        order.append((w + 2 * SIDE, [[(x + SIDE, y) for x, y in p] for p in shapes]))
    cmap[ord(ch)] = seen[key]

glyf, loca, hmtx, boxes, maxpts, maxcon = b'', [0], b'', [], 0, 0
for adv, shapes in order:
    if shapes:
        pts = [[(round(x), round(y)) for x, y in p] for p in shapes]
        pts = [[q for i, q in enumerate(p) if q != p[i - 1]] for p in pts]
        flat = [q for p in pts for q in p]
        xs, ys = [q[0] for q in flat], [q[1] for q in flat]
        bb = (min(xs), min(ys), max(xs), max(ys))
        ends, k = [], -1
        for p in pts:
            k += len(p); ends.append(k)
        dx = b''.join(struct.pack('>h', x - (flat[i - 1][0] if i else 0)) for i, (x, _) in enumerate(flat))
        dy = b''.join(struct.pack('>h', y - (flat[i - 1][1] if i else 0)) for i, (_, y) in enumerate(flat))
        g = struct.pack('>hhhhh', len(pts), *bb) + b''.join(struct.pack('>H', e) for e in ends) + b'\0\0' + bytes([0x41] + [1] * (len(flat) - 1)) + dx + dy
        maxpts, maxcon = max(maxpts, len(flat)), max(maxcon, len(pts))
    else:
        g, bb = b'', (0, 0, 0, 0)
    g += b'\0' * (-len(g) % 4)
    glyf += g; loca.append(len(glyf)); boxes.append(bb)
    hmtx += struct.pack('>Hh', round(adv), bb[0])

xmin, ymin, xmax, ymax = min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)
ASC, DESC, N = 860, -200, len(order)
codes = sorted(c for c in cmap if c < 0xffff)
segs = []
for c in codes:
    if segs and segs[-1][1] == c - 1 and cmap[c] - c == segs[-1][2]: segs[-1][1] = c
    else: segs.append([c, c, cmap[c] - c])
segs.append([0xffff, 0xffff, 1])
sc = len(segs); p2 = 2 ** int(math.log2(sc))
sub = struct.pack('>HHHH', sc * 2, p2 * 2, int(math.log2(p2)), sc * 2 - p2 * 2) + b''.join(struct.pack('>H', s[1]) for s in segs) + b'\0\0' + b''.join(struct.pack('>H', s[0]) for s in segs) + b''.join(struct.pack('>H', s[2] & 0xffff) for s in segs) + b'\0\0' * sc
sub = struct.pack('>HHH', 4, len(sub) + 6, 0) + sub
names = [(1, 'Squared Up Cut'), (2, 'Regular'), (3, 'Squared Up Cut 1.0'), (4, 'Squared Up Cut'), (5, 'Version 1.0'), (6, 'SquaredUpCut')]
strs, recs = b'', b''
for i, t in names:
    e = t.encode('utf-16-be'); recs += struct.pack('>HHHHHH', 3, 1, 0x409, i, len(e), len(strs)); strs += e
now = 3881520000  # fixed, so the same drawing always gives the same file
tables = {
    b'OS/2': struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH', 3, 460, 700, 5, 0, 600, 600, 0, 100, 600, 600, 0, 400, 60, 300, 0, bytes(10), 1, 0, 0, 0, b'NONE', 0x40, codes[0], codes[-1], ASC, DESC, 0, ASC, -DESC, 1, 0, H, H, 0, 32, 1),
    b'cmap': struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub,
    b'glyf': glyf,
    b'head': struct.pack('>IIIIHHqqhhhhHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, 1000, now, now, xmin, ymin, xmax, ymax, 0, 8, 2, 1, 0),
    b'hhea': struct.pack('>IhhhHhhhhhhhhhhhH', 0x10000, ASC, DESC, 0, max(round(o[0]) for o in order), 0, 0, xmax, 1, 0, 0, 0, 0, 0, 0, 0, N),
    b'hmtx': hmtx,
    b'loca': b''.join(struct.pack('>I', x) for x in loca),
    b'maxp': struct.pack('>IHHHHHHHHHHHHHH', 0x10000, N, maxpts, maxcon, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0),
    b'name': struct.pack('>HHH', 0, len(names), 6 + len(recs)) + recs + strs,
    b'post': struct.pack('>IIhhIIIII', 0x30000, 0, -100, 60, 0, 0, 0, 0, 0),
}


def total(b):
    b += b'\0' * (-len(b) % 4)
    return sum(struct.unpack(f'>{len(b) // 4}I', b)) & 0xffffffff


def build():
    n = len(tables); p = 2 ** int(math.log2(n)); at = 12 + 16 * n
    head, body = struct.pack('>IHHHH', 0x10000, n, p * 16, int(math.log2(p)), n * 16 - p * 16), b''
    for tag, data in sorted(tables.items()):
        head += tag + struct.pack('>III', total(data), at + len(body), len(data))
        body += data + b'\0' * (-len(data) % 4)
    return head + body


f = build()
tables[b'head'] = tables[b'head'][:8] + struct.pack('>I', (0xB1B0AFBA - total(f)) & 0xffffffff) + tables[b'head'][12:]
f = build()
open('fonts/cut.ttf', 'wb').write(f)
print(f'fonts/cut.ttf, {len(f)} bytes, {N} glyphs')
