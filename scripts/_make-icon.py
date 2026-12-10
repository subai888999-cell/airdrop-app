# -*- coding: utf-8 -*-
"""生成 iOS App 图标全套尺寸"""
import os
from PIL import Image

SRC = r'C:\Users\subai\.dsh\attachments\v1\objects\22\22cacc0ef069a683499f5de6c50dbe4b5615e2c52b2a0e9715ad3cc8ca32a848'
OUT = r'D:\空投APP制作\ios\AirdropApp\Assets.xcassets\AppIcon.appiconset'

SIZES = [
    ('AppIcon-20@2x.png', 40),
    ('AppIcon-20@3x.png', 60),
    ('AppIcon-29@2x.png', 58),
    ('AppIcon-29@3x.png', 87),
    ('AppIcon-40@2x.png', 80),
    ('AppIcon-40@3x.png', 120),
    ('AppIcon-60@2x.png', 120),
    ('AppIcon-60@3x.png', 180),
    ('AppIcon-1024.png', 1024),
]

im = Image.open(SRC).convert('RGB')
print('源图:', im.size)

# 1. 裁剪出深紫方块（去掉外层品红边）
box = (183, 190, 1098, 1096)
crop = im.crop(box)
print('裁剪:', crop.size)

# 2. 取样深紫主色（裁剪后左上角附近）
sample = crop.getpixel((int(crop.width * 0.08), int(crop.height * 0.08)))
print('深紫主色:', sample)

# 3. 把残留的品红像素（圆角四角）替换成深紫
px = crop.load()
w, h = crop.size
fixed = 0
for y in range(h):
    for x in range(w):
        r, g, b = px[x, y]
        if r > 180 and g < 90 and b > 180:      # 品红判定
            px[x, y] = sample
            fixed += 1
print('替换品红像素:', fixed)

# 4. 居中裁成正方形
side = min(w, h)
left = (w - side) // 2
top = (h - side) // 2
sq = crop.crop((left, top, left + side, top + side))
print('正方形:', sq.size)

# 5. 生成各尺寸
os.makedirs(OUT, exist_ok=True)
for name, size in SIZES:
    out = sq.resize((size, size), Image.LANCZOS)
    path = os.path.join(OUT, name)
    out.save(path, 'PNG', optimize=True)
    print(f'  {name:24} {size}x{size}  {os.path.getsize(path) // 1024} KB')

print('\n全部生成完成')
