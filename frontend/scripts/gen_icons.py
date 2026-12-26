#!/usr/bin/env python3
"""Gera os icones PNG do PWA (cadeado no gradiente do SingleVault) sem dependencias externas."""
import struct, zlib, math, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public')
TOP = (108, 143, 255)   # --accent  #6c8fff
BOT = (139, 111, 255)   # --accent2 #8b6fff
WHITE = (255, 255, 255)

def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def rr_inside(x, y, x0, y0, x1, y1, rr):
    cx = min(max(x, x0 + rr), x1 - rr)
    cy = min(max(y, y0 + rr), y1 - rr)
    return (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr

def sample(x, y):
    """Retorna (r,g,b,a) em coordenadas normalizadas 0..1."""
    # fundo: quadrado arredondado com gradiente vertical
    if not rr_inside(x, y, 0.0, 0.0, 1.0, 1.0, 0.22):
        return (0, 0, 0, 0)
    bg = lerp(TOP, BOT, y)

    # cadeado (branco)
    body = rr_inside(x, y, 0.30, 0.46, 0.70, 0.80, 0.07)
    dxs, dys = x - 0.5, y - 0.44
    dist = math.hypot(dxs, dys)
    shackle = (0.105 < dist <= 0.17) and y <= 0.52
    lock = body or shackle

    # buraco da fechadura (recorte mostrando o gradiente)
    hole = ((x - 0.5) ** 2 + (y - 0.60) ** 2 <= 0.045 ** 2) or \
           rr_inside(x, y, 0.475, 0.60, 0.525, 0.72, 0.02)

    if lock and not hole:
        return (*WHITE, 255)
    return (*bg, 255)

def render(size, ss=4):
    rows = []
    for py in range(size):
        row = bytearray()
        for px in range(size):
            r = g = b = a = 0
            for sy in range(ss):
                for sx in range(ss):
                    nx = (px + (sx + 0.5) / ss) / size
                    ny = (py + (sy + 0.5) / ss) / size
                    cr, cg, cb, ca = sample(nx, ny)
                    r += cr * ca; g += cg * ca; b += cb * ca; a += ca
            n = ss * ss
            if a > 0:
                row += bytes((round(r / a), round(g / a), round(b / a), round(a / n)))
            else:
                row += bytes((0, 0, 0, 0))
        rows.append(bytes(row))
    return rows

def write_png(path, size):
    rows = render(size)
    raw = b''.join(b'\x00' + r for r in rows)
    def chunk(tag, data):
        c = tag + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)
    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9))
    png += chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)
    print('gerado', path, size)

for name, size in [('icon-192.png', 192), ('icon-512.png', 512), ('apple-touch-icon.png', 180)]:
    write_png(os.path.join(OUT, name), size)
