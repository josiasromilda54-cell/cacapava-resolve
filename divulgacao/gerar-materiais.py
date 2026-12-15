from PIL import Image, ImageDraw, ImageFont
import math, os
import qrcode

URL = "https://cacapava-resolve.vercel.app"
BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
FONT_B = "C:/Windows/Fonts/segoeuib.ttf"
FONT_R = "C:/Windows/Fonts/segoeui.ttf"
FONT_SB = "C:/Windows/Fonts/segoeuisb.ttf"
GREEN = (11, 107, 83)
DARK = (5, 47, 36)
CREAM = (244, 251, 247)
AMBER = (245, 207, 88)


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", size)


LOGO = os.path.join(ROOT, "assets", "jr-design-digital.png")
LOGO_BG = (16, 16, 16)


def paste_logo(img, width=300, right=None, bottom=None, center_x=False, caption=None,
               caption_fill=(178, 214, 199)):
    """Cola o logo da JR Design Digital num cartão escuro arredondado."""
    logo = Image.open(LOGO).convert("RGB")
    h = round(logo.height * width / logo.width)
    logo = logo.resize((width, h), Image.LANCZOS)
    pad = max(8, round(width * 0.035))
    bw, bh = width + pad * 2, h + pad * 2
    if center_x:
        x0 = (img.width - bw) // 2
    else:
        x0 = right - bw
    y0 = bottom - bh
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=round(pad * 1.5), fill=LOGO_BG)
    img.paste(logo, (x0 + pad, y0 + pad))
    if caption:
        f = font(FONT_R, 19)
        w = d.textlength(caption, font=f)
        d.text(((img.width - w) / 2 if center_x else x0 + (bw - w) / 2, y0 - 30), caption,
               font=f, fill=caption_fill)
    return (x0, y0, x0 + bw, y0 + bh)


def center_text(d, box, text, f, fill):
    x0, y0, x1, y1 = box
    w = d.textlength(text, font=f)
    d.text(((x0 + x1 - w) / 2, y0), text, font=f, fill=fill)


def gradient(w, h, c1, c2):
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (x / w * 0.55) + (y / h * 0.45)
            px[x, y] = (
                round(c1[0] + (c2[0] - c1[0]) * t),
                round(c1[1] + (c2[1] - c1[1]) * t),
                round(c1[2] + (c2[2] - c1[2]) * t),
            )
    return img


def draw_pin(img, cx, cy, r, color=(255, 255, 255), check=GREEN, scale=4):
    """Desenha o pino com check em uma camada 4x para ficar suave."""
    w, h = img.size
    layer = Image.new("RGBA", (w * scale, h * scale), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    C = cx * scale
    R = r * scale
    CY = cy * scale
    pts = []
    for deg in range(125, 416, 4):
        a = math.radians(deg)
        pts.append((C + R * math.cos(a), CY + R * math.sin(a)))
    pts.append((cx * scale, (cy + r * 1.92) * scale))
    d.polygon(pts, fill=color + (255,))
    # miolo claro
    d.ellipse([C - R * 0.75, CY - R * 0.75, C + R * 0.75, CY + R * 0.75], fill=(223, 244, 234, 255))
    # check
    wdt = int(r * 0.21 * scale)
    p = [
        (C - R * 0.52, CY),
        (C - R * 0.13, CY + R * 0.39),
        (C + R * 0.55, CY - R * 0.31),
    ]
    d.line(p, fill=check + (255,), width=wdt, joint="curve")
    for q in p:
        d.ellipse([q[0] - wdt / 2, q[1] - wdt / 2, q[0] + wdt / 2, q[1] + wdt / 2], fill=check + (255,))
    layer = layer.resize((w, h), Image.LANCZOS)
    img.alpha_composite(layer)


def make_share():
    W, H = 1200, 630
    img = gradient(W, H, (14, 130, 101), (4, 48, 37)).convert("RGBA")
    deco = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    dd.ellipse([950, -160, 1420, 310], fill=(255, 255, 255, 16))
    dd.ellipse([-180, 430, 300, 910], fill=(0, 0, 0, 35))
    dd.ellipse([820, 150, 1040, 370], fill=(255, 255, 255, 10))
    img = Image.alpha_composite(img, deco)
    draw_pin(img, 940, 290, 120)
    d = ImageDraw.Draw(img)
    d.text((78, 150), "Caçapava Resolve", font=font(FONT_B, 74), fill=CREAM)
    d.text((80, 250), "Sua cidade, sua voz.", font=font(FONT_B, 46), fill=AMBER)
    d.text((82, 340), "Reclamações com foto e vídeo,", font=font(FONT_R, 28), fill=(214, 236, 226))
    d.text((82, 380), "apoio da comunidade e respostas.", font=font(FONT_R, 28), fill=(214, 236, 226))
    d.rounded_rectangle([82, 462, 302, 516], radius=27, fill=(255, 255, 255, 235))
    d.text((110, 476), "Caçapava · SP", font=font(FONT_SB, 24), fill=GREEN)
    d.text((82, 558), "cacapava-resolve.vercel.app", font=font(FONT_R, 23), fill=(178, 214, 199))
    box = paste_logo(img, width=286, right=1128, bottom=618)
    cap = "App criado por"
    fcap = font(FONT_R, 20)
    wcap = d.textlength(cap, font=fcap)
    d.text((box[0] - 14 - wcap, (box[1] + box[3]) / 2 - 13), cap, font=fcap, fill=(178, 214, 199))
    img.convert("RGB").save(os.path.join(ROOT, "assets", "share.png"), quality=92)
    print("share.png ok")


def make_apple_icon():
    icon = Image.open(os.path.join(ROOT, "assets", "icon-512.png")).convert("RGBA")
    icon.resize((180, 180), Image.LANCZOS).convert("RGB").save(
        os.path.join(ROOT, "assets", "apple-touch-icon.png")
    )
    print("apple-touch-icon.png ok")


def make_qr(path):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=22, border=4)
    qr.add_data(URL)
    qr.make(fit=True)
    img = qr.make_image(fill_color=(7, 61, 47), back_color="white").convert("RGB")
    img.save(path)
    print("QR ok:", img.size)


def make_poster():
    W, H = 1240, 1754  # A4 a 150 dpi
    img = Image.new("RGB", (W, H), (247, 250, 247))
    d = ImageDraw.Draw(img)
    # faixa superior
    head = gradient(W, 330, (14, 130, 101), (5, 60, 46))
    img.paste(head, (0, 0))
    d = ImageDraw.Draw(img)
    d.text((70, 64), "Caçapava Resolve", font=font(FONT_B, 66), fill=CREAM)
    d.text((72, 152), "Sua cidade, sua voz.", font=font(FONT_B, 40), fill=AMBER)
    d.text((72, 222), "Aponte a câmera do celular para o QR code", font=font(FONT_R, 28), fill=(212, 236, 226))

    # cartão branco
    d.rounded_rectangle([70, 390, W - 70, 1440], radius=28, fill="white", outline=(223, 232, 223), width=2)
    qr_img = Image.open(os.path.join(BASE, "qr-code-cacapava-resolve.png")).convert("RGB")
    qr_size = 700
    qr_img = qr_img.resize((qr_size, qr_size), Image.LANCZOS)
    img.paste(qr_img, ((W - qr_size) // 2, 440))

    center_text(d, (90, 1160, W - 90, 1230), "Registre o problema do seu bairro", font(FONT_B, 42), (18, 33, 26))
    center_text(d, (110, 1225, W - 110, 1285), "com foto e vídeo, acompanhe as respostas", font(FONT_R, 28), (80, 98, 88))
    center_text(d, (110, 1265, W - 110, 1325), "e apoie as demandas da cidade.", font(FONT_R, 28), (80, 98, 88))

    # passos
    d.rounded_rectangle([110, 1360, W - 110, 1418], radius=18, fill=(226, 242, 236))
    center_text(d, (120, 1373, W - 120, 1425), "1. Aponte a câmera   2. Abra o link   3. Instale na tela inicial",
                font(FONT_SB, 23), GREEN)

    # rodapé
    center_text(d, (70, 1455, W - 70, 1510), "cacapava-resolve.vercel.app", font(FONT_SB, 34), GREEN)
    center_text(d, (80, 1518, W - 80, 1568), "100% gratuito · funciona no navegador do celular", font(FONT_R, 22), (95, 112, 102))
    center_text(d, (80, 1574, W - 80, 1621),
                "Projeto independente, sem vínculo oficial com a Prefeitura de Caçapava.", font(FONT_R, 17), (140, 152, 144))
    paste_logo(img, width=260, bottom=1728, center_x=True,
               caption="Desenvolvido pela JR Design Digital", caption_fill=(110, 128, 118))
    img.save(os.path.join(BASE, "cartaz-a4.png"), quality=95)
    print("cartaz ok")


if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "assets"), exist_ok=True)
    make_share()
    make_apple_icon()
    make_qr(os.path.join(BASE, "qr-code-cacapava-resolve.png"))
    make_poster()
