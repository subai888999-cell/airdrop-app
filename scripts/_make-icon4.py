# -*- coding: utf-8 -*-
"""生成 iOS App 图标：flood fill 精确提取品红背景，再最近邻填充"""
import os
from collections import deque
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

# 品红特征：红和蓝都明显高于绿
magenta_like = (r > g + 40) & (b > g + 40) & (r > 100) & (b > 100)
print(f'疑似品红: {magenta_like.sum():,}')

# 从四条边的品红像素开始 flood fill，只保留与边缘连通的（真正的外圈背景）
visited = np.zeros((h, w), dtype=bool)
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if magenta_like[y, x] and not visited[y, x]:
            visited[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if magenta_like[y, x] and not visited[y, x]:
            visited[y, x] = True; q.append((y, x))

while q:
    y, x = q.popleft()
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and magenta_like[ny, nx]:
            visited[ny, nx] = True
            q.append((ny, nx))

print(f'外圈品红连通区: {visited.sum():,}')

# 关键：把边界外扩 4 像素，吃掉抗锯齿过渡色
for _ in range(4):
    v2 = visited.copy()
    for dy, dx in ((-1,0),(1,0),(0,-1),(0,1)):
        v2 |= np.roll(np.roll(visited, dy, axis=0), dx, axis=1)
    visited = v2
print(f'外扩后待填: {visited.sum():,}')

# 最近邻膨胀填充
fill = arr.copy()
valid = ~visited
for step in range(600):
    if valid.all():
        break
    moved = fill.copy()
    ok = valid.copy()
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        src = np.roll(np.roll(fill, dy, axis=0), dx, axis=1)
        src_ok = np.roll(np.roll(ok, dy, axis=0), dx, axis=1)
        if dy == -1: src_ok[-1, :] = False
        if dy == 1:  src_ok[0, :] = False
        if dx == -1: src_ok[:, -1] = False
        if dx == 1:  src_ok[:, 0] = False
        take = (~ok) & src_ok
        moved[take] = src[take]
        ok = ok | src_ok
    fill = moved
    valid = ok

print(f'填充轮次: {step + 1}，剩余未填: {int((~valid).sum())}')

side = min(w, h)
sq = Image.fromarray(fill)
sq = sq.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))

os.makedirs(OUT, exist_ok=True)
for name, size in SIZES:
    sq.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), 'PNG', optimize=True)
    print(f'  {name:22} {size}x{size}')

sq.resize((512, 512), Image.LANCZOS).save(
    r'D:\空投APP制作\public\assets\app-icon.png', 'PNG', optimize=True)

# 验证四角
check = np.array(sq.resize((256, 256), Image.LANCZOS)).astype(int)
cr, cg, cb = check[:, :, 0], check[:, :, 1], check[:, :, 2]
left = ((cr > cg + 40) & (cb > cg + 40) & (cr > 100) & (cb > 100)).sum()
print(f'\n残留品红: {left}（应为 0）')
