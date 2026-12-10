# -*- coding: utf-8 -*-
"""生成 iOS App 图标：纯 numpy 最近邻填充，彻底去掉品红边"""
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
arr = np.array(im.crop((183, 190, 1098, 1096)))     # 裁掉外层品红
h, w, _ = arr.shape
print(f'裁剪: {w}x{h}')

r = arr[:, :, 0].astype(np.int16)
g = arr[:, :, 1].astype(np.int16)
b = arr[:, :, 2].astype(np.int16)

# 品红：红高、绿低、蓝高（含抗锯齿过渡色）
mask = (r > 120) & (g < 110) & (b > 120) & (r > g + 60) & (b > g + 60)
print(f'品红像素: {mask.sum():,} / {h * w:,}')

# 最近邻填充：多轮膨胀，把有效像素向外扩散
fill = arr.copy()
valid = ~mask
for step in range(1, 400):
    if valid.all():
        break
    # 上/下/左/右 四个方向各挪一格，取已填充的值
    shifted = []
    moved = fill.copy()
    ok = valid.copy()
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        src = np.roll(np.roll(fill, dy, axis=0), dx, axis=1)
        src_ok = np.roll(np.roll(ok, dy, axis=0), dx, axis=1)
        # 边缘回绕要失效
        if dy == -1: src_ok[-1, :] = False
        if dy == 1:  src_ok[0, :] = False
        if dx == -1: src_ok[:, -1] = False
        if dx == 1:  src_ok[:, 0] = False
        take = (~ok) & src_ok
        moved[take] = src[take]
        ok = ok | src_ok
    fill = moved
    valid = ok
    if step % 50 == 0:
        print(f'  膨胀 {step} 轮，剩余未填 {int((~valid).sum()):,}')

print('填充完成')

# 居中裁正方形
side = min(w, h)
sq = Image.fromarray(fill)
sq = sq.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))

os.makedirs(OUT, exist_ok=True)
for name, size in SIZES:
    sq.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), 'PNG', optimize=True)
    print(f'  {name:22} {size}x{size}')

sq.resize((512, 512), Image.LANCZOS).save(
    r'D:\空投APP制作\public\assets\app-icon.png', 'PNG', optimize=True)
print('  网页版: public/assets/app-icon.png')

# 验证
check = np.array(sq.resize((128, 128)))
cr, cg, cb = check[:, :, 0].astype(int), check[:, :, 1].astype(int), check[:, :, 2].astype(int)
left = ((cr > 120) & (cg < 110) & (cb > 120) & (cr > cg + 60) & (cb > cg + 60)).sum()
print(f'\n残留品红: {left}（应为 0）')
