# -*- coding: utf-8 -*-
"""生成 iOS App 图标：用同行最近像素填充圆角外部，保证渐变连续"""
import os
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


def is_magenta(p):
    r, g, b = p
    return r > 170 and g < 100 and b > 170


im = Image.open(SRC).convert('RGB')
crop = im.crop((183, 190, 1098, 1096))
w, h = crop.size
px = crop.load()
print(f'裁剪: {w}x{h}')

# 横向扫描：品红像素继承同行最近的非品红像素颜色（左右两个方向）
for y in range(h):
    last = None
    for x in range(w):
        p = px[x, y]
        if is_magenta(p):
            if last:
                px[x, y] = last
        else:
            last = p
    last = None
    for x in range(w - 1, -1, -1):
        p = px[x, y]
        if is_magenta(p):
            if last:
                px[x, y] = last
        else:
            last = p

# 纵向再扫一遍，处理上下边缘
for x in range(w):
    last = None
    for y in range(h):
        p = px[x, y]
        if p[0] > 250 and p[1] < 5 and p[2] > 250:   # 仅极端品红
            if last:
                px[x, y] = last
        else:
            last = p

print('填充完成')

# 居中裁正方形
side = min(w, h)
sq = crop.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))

os.makedirs(OUT, exist_ok=True)
for name, size in SIZES:
    sq.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), 'PNG', optimize=True)
    print(f'  {name:22} {size}x{size}')

# 同时导出一份给网页用
web = r'D:\空投APP制作\public\assets\app-icon.png'
sq.resize((512, 512), Image.LANCZOS).save(web, 'PNG', optimize=True)
print('  网页版: public/assets/app-icon.png (512)')

# 检查四角是否还有品红
check = sq.resize((64, 64), Image.LANCZOS)
bad = 0
p2 = check.load()
for y in range(64):
    for x in range(64):
        if is_magenta(p2[x, y]):
            bad += 1
print(f'\n四角残留品红像素: {bad}（应为 0）')
