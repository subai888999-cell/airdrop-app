"""生成 App 图标（1024x1024）：蓝紫渐变底 + 白色礼盒。
用法：python tools/make_icon.py
输出：ios/AirdropApp/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png
      public/assets/appicon.png（网页 favicon 备用）
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 1024
C1 = (0x3F, 0x6D, 0xFF)
C2 = (0x20, 0x49, 0xD8)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make() -> Image.Image:
    img = Image.new("RGB", (S, S), C1)
    d = ImageDraw.Draw(img)

    # 对角渐变
    for y in range(S):
        for_x_step = 4
        for x in range(0, S, for_x_step):
            t = (x + y) / (2.0 * S - 2)
            d.rectangle([x, y, x + for_x_step - 1, y], fill=lerp(C1, C2, t))

    # 右上角光晕
    glow = Image.new("L", (S, S), 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([S * 0.42, -S * 0.3, S * 1.25, S * 0.55], fill=46)
    img.paste(Image.new("RGB", (S, S), (255, 255, 255)), (0, 0), glow)

    d = ImageDraw.Draw(img)
    WHITE = (255, 255, 255)
    RIBBON = (0x2B, 0x53, 0xE0)

    cx = S // 2
    # 盒身
    body = [cx - 246, 452, cx + 246, 792]
    d.rounded_rectangle(body, radius=44, fill=WHITE)
    # 盒盖
    lid = [cx - 300, 358, cx + 300, 492]
    d.rounded_rectangle(lid, radius=30, fill=WHITE)
    # 竖向丝带（挖空成蓝）
    d.rectangle([cx - 44, 358, cx + 44, 792], fill=RIBBON)
    # 横向丝带
    d.rectangle([cx - 300, 432, cx + 300, 462], fill=RIBBON)
    # 蝴蝶结
    d.ellipse([cx - 168, 258, cx - 18, 372], fill=WHITE)
    d.ellipse([cx + 18, 258, cx + 168, 372], fill=WHITE)
    d.ellipse([cx - 60, 288, cx + 60, 392], fill=WHITE)
    d.ellipse([cx - 34, 314, cx + 34, 382], fill=RIBBON)

    # 底部高光
    d.rounded_rectangle([cx - 246, 452, cx + 246, 792], radius=44, outline=(255, 255, 255), width=0)
    return img


def main():
    img = make()
    out1 = os.path.join(ROOT, "ios", "AirdropApp", "Assets.xcassets",
                        "AppIcon.appiconset", "AppIcon-1024.png")
    os.makedirs(os.path.dirname(out1), exist_ok=True)
    img.save(out1, "PNG")
    print("icon ->", out1)

    out2 = os.path.join(ROOT, "public", "assets", "appicon.png")
    os.makedirs(os.path.dirname(out2), exist_ok=True)
    img.resize((256, 256), Image.LANCZOS).save(out2, "PNG")
    print("icon ->", out2)

    out3 = os.path.join(ROOT, "sign", "icon-preview.png")
    os.makedirs(os.path.dirname(out3), exist_ok=True)
    img.resize((180, 180), Image.LANCZOS).save(out3, "PNG")
    print("icon ->", out3)


if __name__ == "__main__":
    main()
