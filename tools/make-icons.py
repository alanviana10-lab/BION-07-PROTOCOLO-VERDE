#!/usr/bin/env python3
"""Gera os ícones do app (Android + PWA) a partir das camadas renderizadas do jogo.

Uso:  node tools/render-icon.js && python3 tools/make-icons.py
As camadas saem do próprio motor do jogo (KAI-4, inimigos e cenário da selva neon).
"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'android', 'icon-src')
bg = Image.open(os.path.join(SRC, 'bg.png')).convert('RGBA')
# transparência da camada da frente: diferença entre as versões sobre preto e sobre branco
import numpy as np
B = np.asarray(Image.open(os.path.join(SRC, 'fgB.png')).convert('RGB')).astype(np.float32) / 255
W = np.asarray(Image.open(os.path.join(SRC, 'fgW.png')).convert('RGB')).astype(np.float32) / 255
a = np.clip(1 - (W - B).max(axis=2), 0, 1)
col = np.where(a[..., None] > 0.004, np.clip(B / np.maximum(a[..., None], 1e-3), 0, 1), 0)
fg = Image.fromarray(np.dstack([col, a]).__mul__(255).round().astype(np.uint8), 'RGBA')
full = Image.open(os.path.join(SRC, 'full.png')).convert('RGBA')
S = full.size[0]

def rounded(img, radius_k=0.2, border=True):
    m = Image.new('L', img.size, 0)
    r = int(img.size[0] * radius_k)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], r, fill=255)
    out = img.copy()
    if border:   # contorno néon fino
        d = ImageDraw.Draw(out)
        w = max(2, img.size[0] // 90)
        d.rounded_rectangle([w // 2, w // 2, img.size[0] - 1 - w // 2, img.size[1] - 1 - w // 2], r, outline=(85, 255, 154, 200), width=w)
    out.putalpha(m)
    return out

def circle(img):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).ellipse([0, 0, img.size[0] - 1, img.size[1] - 1], fill=255)
    out = img.copy(); out.putalpha(m); return out

legacy = rounded(full)
# camada da frente do ícone adaptativo: personagens dentro da zona segura (66 de 108 dp)
fg_safe = Image.new('RGBA', (S, S), (0, 0, 0, 0))
k = 0.80
small = fg.resize((int(S * k), int(S * k)), Image.LANCZOS)
fg_safe.alpha_composite(small, ((S - small.size[0]) // 2, (S - small.size[1]) // 2 + int(S * 0.02)))

res = os.path.join(ROOT, 'android', 'res')
for name, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    d = os.path.join(res, 'mipmap-' + name); os.makedirs(d, exist_ok=True)
    legacy.resize((px, px), Image.LANCZOS).save(os.path.join(d, 'ic_launcher.png'), optimize=True)
dn = os.path.join(res, 'drawable-nodpi'); os.makedirs(dn, exist_ok=True)
bg.convert('RGB').resize((432, 432), Image.LANCZOS).save(os.path.join(dn, 'ic_bg.png'), optimize=True)
fg_safe.resize((432, 432), Image.LANCZOS).save(os.path.join(dn, 'ic_fg.png'), optimize=True)
# PWA / web
ic = os.path.join(ROOT, 'icons')
legacy.resize((512, 512), Image.LANCZOS).save(os.path.join(ic, 'icon-512.png'), optimize=True)
legacy.resize((192, 192), Image.LANCZOS).save(os.path.join(ic, 'icon-192.png'), optimize=True)
full.convert('RGB').resize((180, 180), Image.LANCZOS).save(os.path.join(ic, 'apple-touch-icon.png'), optimize=True)
full.convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(ic, 'icon-maskable-512.png'), optimize=True)
# ícone grande para lojas (Play Store pede 512x512 sem transparência)
os.makedirs(os.path.join(ROOT, 'covers'), exist_ok=True)
full.convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'covers', 'icon-store-512.png'), optimize=True)
print('ícones gerados')
