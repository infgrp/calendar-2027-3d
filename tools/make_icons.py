"""앱 아이콘(하늘 바탕에 구름빛 달력 주사위)을 icons/ 에 만든다."""
from PIL import Image, ImageDraw, ImageFilter
SKY_T, SKY_B = (127, 185, 227), (213, 235, 248)
NAVY, SUN, CLOUD, SIDE = (30, 53, 87), (242, 207, 99), (247, 250, 252), (200, 216, 230)

def icon(size, full):
    S = 4; W = size * S
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    bg = Image.new('RGBA', (W, W))
    d = ImageDraw.Draw(bg)
    for y in range(W):
        t = y / W; d.line([(0, y), (W, y)], fill=tuple(int(SKY_T[i] + (SKY_B[i] - SKY_T[i]) * t) for i in range(3)) + (255,))
    mask = Image.new('L', (W, W), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, W - 1], radius=0 if full else int(W * .22), fill=255)
    im.paste(bg, (0, 0), mask)
    sc = .62 if full else .74                       # 가리개(maskable) 아이콘은 가운데 안전 영역 안에
    tw = W * sc * .78; x0 = (W - tw) / 2; y0 = (W - tw) / 2 - W * .02; r = tw * .16
    sh = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([x0 + W * .02, y0 + W * .05, x0 + tw + W * .02, y0 + tw + W * .05], radius=r, fill=(30, 53, 87, 70))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(W * .02)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([x0 + tw * .06, y0 + tw * .08, x0 + tw * 1.06, y0 + tw * 1.08], radius=r, fill=SIDE)   # 주사위 옆면
    d.rounded_rectangle([x0, y0, x0 + tw, y0 + tw], radius=r, fill=CLOUD)
    d.rounded_rectangle([x0, y0, x0 + tw, y0 + tw * .27], radius=r, fill=SUN)
    d.rectangle([x0, y0 + tw * .15, x0 + tw, y0 + tw * .27], fill=SUN)
    g = tw * .2; gx0 = x0 + tw * .2; gy0 = y0 + tw * .45; dot = tw * .075
    for row in range(2):
        for col in range(3):
            cx, cy = gx0 + col * (tw * .3), gy0 + row * (tw * .27)
            c = SUN if (row, col) == (1, 1) else NAVY
            d.rounded_rectangle([cx - dot, cy - dot, cx + dot, cy + dot], radius=dot * .35, fill=c)
    return im.resize((size, size), Image.LANCZOS)

for s in (192, 512): icon(s, False).save(f'icons/icon-{s}.png')
icon(512, True).save('icons/maskable-512.png')
icon(180, True).convert('RGB').save('icons/apple-touch-icon.png')
print('ok')
