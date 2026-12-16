#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): mesa de pinball
caótica; o GIF lança a bola ricocheteando entre os bumpers da demo."""
from PIL import Image, ImageDraw, ImageFont
import math
import os

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 820, 460
# (tipo, contagem real da demo seed 733, cor, cx, cy)
BUMPERS = [("ok", 307, (55, 214, 122), 170, 215),
           ("erro-tratado", 1204, (255, 210, 63), 410, 185),
           ("crash", 374, (255, 59, 107), 650, 215),
           ("invariante", 115, (255, 140, 66), 410, 325)]


def fonte(tam, negrito=False):
    nomes = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if negrito
             else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    for n in nomes:
        if os.path.exists(n):
            return ImageFont.truetype(n, tam)
    return ImageFont.load_default()


def cena(quadro=11):
    img = Image.new("RGB", (W, H), (18, 8, 38))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([18, 14, 802, 446], radius=26, outline=(58, 28, 94), width=6)
    d.text((410, 46), "ARA 733 · FUZZER", font=fonte(32, True), fill=(255, 238, 247), anchor="mm")
    d.text((410, 80), "2000 bolas · seed 733 · 374 crashes antes dos usuários",
           font=fonte(16), fill=(201, 168, 216), anchor="mm")
    # trilho de lançamento
    d.line([762, 100, 762, 380], fill=(201, 168, 216), width=3)
    for tipo, n, cor, cx, cy in BUMPERS:
        raio = 26 + round(n / 1204 * 26)
        aceso = quadro >= 11 or BUMPERS.index((tipo, n, cor, cx, cy)) == quadro % 4
        d.ellipse([cx - raio - 8, cy - raio - 8, cx + raio + 8, cy + raio + 8],
                  outline=cor, width=3 if aceso else 1)
        d.ellipse([cx - raio, cy - raio, cx + raio, cy + raio],
                  fill=(27, 16, 48), outline=cor, width=5)
        d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], fill=cor)
        d.text((cx, cy + raio + 20), tipo, font=fonte(15, True), fill=cor, anchor="mm")
        d.text((cx, cy - raio - 22), str(n), font=fonte(20, True), fill=(255, 238, 247), anchor="mm")
    # bola ricocheteando (trajetória determinística por quadro)
    t = quadro / 11
    bx = 762 - t * 560 + math.sin(t * 9) * 60
    by = 120 + abs(math.sin(t * 12)) * 230
    if quadro >= 11:
        bx, by = 712, 128
    d.ellipse([bx - 11, by - 11, bx + 11, by + 11], fill=(230, 236, 245), outline=(120, 130, 145), width=2)
    d.ellipse([bx - 5, by - 6, bx, by - 1], fill=(255, 255, 255))
    # flippers
    d.line([250, 412, 360, 438], fill=(255, 210, 63), width=16)
    d.line([570, 412, 460, 438], fill=(255, 210, 63), width=16)
    d.text((410, 450), "mesa local em 127.0.0.1:7330", font=fonte(12),
           fill=(201, 168, 216), anchor="mm")
    return img


def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena().save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [cena(q) for q in range(12)]
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=200, loop=0)
    print("print.png e demo.gif gerados")


if __name__ == "__main__":
    main()
