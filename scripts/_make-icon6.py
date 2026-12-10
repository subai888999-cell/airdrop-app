# -*- coding: utf-8 -*-
"""生成 iOS App 图标（终极版）：品红区域统一填深紫主色"""
import os
import numpy as np
from PIL import Image

SRC = r'C:\Users\subai\.dsh\attachments\v1\objects\22\22cacc0ef069a683499f5de6c50dbe4b5615e2c52b2a0e9715ad3cc8ca32a848'
OUT = r'D:\空投APP制作\ios\AirdropApp\Assets.xcassets\AppIcon.appiconset'

SIZES = [
    ('AppIcon-20@2x.png', 40), ('AppIcon-20@3x.png', 60),
    ('AppIcon-29@2x.png', 58), ('AppIcon-29@3x.png', 87),
    ('AppIcon-40@2x.png', 80), ('AppIcon-40@3x.png', 120),
    ('AppIcon-60@2x.png', 120), ('AppIcon-60@3x.png', 180),
    ('AppIcon-1024.png', 1024),
]

im = Image.open(SRC).convert('RGB')
arr = np.array(im.crop((183, 190, 1098, 1096)))
h, w, _ = arr.shape
print(f'裁剪: {w}x{h}')

r = arr[:, :, 0].astype(int)
g = arr[:, :, 1].astype(int)
b = arr[:, :, 2].astype(int)

# 深紫判定：蓝 > 红 > 绿，且整体偏暗
is_purple = (b > r) & (r > g) & (g < 90) & (b > 60)
# 品红判定：红和蓝都远高于绿
is_magenta = (r > g + 40) & (b > g + 40) & (r > 100) & (b > 100)

purple_px = arr[is_purple]
print(f'深紫像素: {len(purple_px):,} | 品红像素: {int(is_magenta.sum()):,}')
print(f'深紫中位色: {np.median(purple_px, axis=0).astype(int).tolist()}')

# 用深紫中位色填充所有品红像素（含抗锯齿过渡带：再外扩几像素）
base = np.median(purple_px, axis=0).astype(np.uint8)
# 保护白色和黄色图案，外扩时不吃掉图案边缘
bright = (r > 140) & (g > 140) & (b > 140)
yellowish = (r > 170) & (g > 130) & (b < 110)
protected = bright | yellowish
fill_mask = is_magenta & ~protected
for _ in range(4):
    m2 = fill_mask.copy()
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        m2 |= np.roll(np.roll(fill_mask, dy, axis=0), dx, axis=1)
    fill_mask = m2 & ~protected

out = arr.copy()
out[fill_mask] = base
print(f'填充像素: {int(fill_mask.sum()):,}')

img = Image.fromarray(out)
side = min(w, h)
img = img.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))

os.makedirs(OUT, exist_ok=True)
for name, size in SIZES:
    img.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), 'PNG', optimize=True)
img.resize((512, 512), Image.LANCZOS).save(
    r'D:\空投APP制作\public\assets\app-icon.png', 'PNG', optimize=True)

chk = np.array(img.resize((256, 256), Image.LANCZOS)).astype(int)
cr, cg, cb = chk[:, :, 0], chk[:, :, 1], chk[:, :, 2]
left = int(((cr > cg + 40) & (cb > cg + 40) & (cr > 100) & (cb > 100)).sum())
print(f'\n残留品红: {left}')
print(f'四角: {chk[3,3].tolist()} {chk[3,-3].tolist()} {chk[-3,3].tolist()} {chk[-3,-3].tolist()}')
