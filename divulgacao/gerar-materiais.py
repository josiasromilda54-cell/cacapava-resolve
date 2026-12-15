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


def paste_rounded(img, src, xy, size, radius):
    q = src.convert("RGB").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size, size], radius=radius, fill=255)
    img.paste(q, xy, mask)


def make_social_background(w, h):
    img = gradient(w, h, (14, 130, 101), (4, 48, 37)).convert("RGBA")
    deco = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    dd.ellipse([w - 420, -260, w + 300, 460], fill=(255, 255, 255, 16))
    dd.ellipse([-300, h - 620, 360, h + 40], fill=(0, 0, 0, 38))
    dd.ellipse([w - 360, h * 0.55, w - 60, h * 0.55 + 300], fill=(255, 255, 255, 10))
    return Image.alpha_composite(img, deco)


def fit_font(d, path, size, text, max_width, min_size=14):
    """Reduz a fonte até o texto caber em max_width."""
    while size > min_size:
        f = font(path, size)
        if d.textlength(text, font=f) <= max_width:
            return f
        size -= 1
    return font(path, size)


def draw_chip(d, x, y, text, f, h=54, pad_x=24, fill=(28, 112, 90), color=CREAM):
    w = d.textlength(text, font=f) + pad_x * 2
    d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=fill)
    asc, desc = f.getmetrics()
    d.text((x + pad_x, y + (h - (asc + desc)) / 2), text, font=f, fill=color)
    return w


def draw_chips_row(d, W, y, items, f, gap=14, **kw):
    pad_x = kw.get("pad_x", 24)
    widths = [d.textlength(t, font=f) + pad_x * 2 for t in items]
    total = sum(widths) + gap * (len(items) - 1)
    x = (W - total) / 2
    for t in items:
        x += draw_chip(d, x, y, t, f, **kw) + gap


def make_instagram_feed(qr_path):
    W, H = 1080, 1350
    img = make_social_background(W, H)
    draw_pin(img, W // 2, 112, 52)
    d = ImageDraw.Draw(img)

    center_text(d, (40, 236, W - 40, 340), "Caçapava Resolve", font(FONT_B, 88), CREAM)
    center_text(d, (40, 348, W - 40, 420), "Sua cidade, sua voz.", font(FONT_B, 54), AMBER)

    # chips de recursos
    fchip = font(FONT_SB, 24)
    draw_chips_row(d, W, 448, ["Foto e vídeo", "Apoio da comunidade", "Respostas oficiais"], fchip)

    # cartão com QR code + chamada
    d.rounded_rectangle([60, 540, W - 60, 1096], radius=36, fill=(255, 255, 255))
    qr = Image.open(qr_path).convert("RGB")
    qr_size = 470
    paste_rounded(img, qr, (100, 594), qr_size, 28)
    d = ImageDraw.Draw(img)
    tx = 622
    maxw = (W - 60) - 44 - tx
    f1 = fit_font(d, FONT_B, 44, "Aponte a câmera", maxw)
    f2 = fit_font(d, FONT_R, 30, "do seu bairro com foto", maxw)
    d.text((tx, 614), "Aponte a câmera", font=f1, fill=(18, 33, 26))
    d.text((tx, 672), "do celular", font=f1, fill=(18, 33, 26))
    d.text((tx, 756), "e registre o problema", font=f2, fill=(68, 88, 78))
    d.text((tx, 798), "do seu bairro com foto", font=f2, fill=(68, 88, 78))
    d.text((tx, 840), "e vídeo.", font=f2, fill=(68, 88, 78))
    d.rounded_rectangle([tx, 900, tx + 300, 956], radius=28, fill=(226, 242, 236))
    d.text((tx + 26, 917), "100% gratuito", font=font(FONT_SB, 26), fill=GREEN)
    furl = fit_font(d, FONT_SB, 25, "cacapava-resolve.vercel.app", maxw)
    d.text((tx, 992), "cacapava-resolve.vercel.app", font=furl, fill=GREEN)

    # rodapé: crédito
    fcap = fit_font(d, FONT_SB, 25, "Desenvolvido pela JR Design Digital", W - 120)
    center_text(d, (40, 1108, W - 40, 1148), "Desenvolvido pela JR Design Digital", fcap, (214, 236, 226))
    box = paste_logo(img, width=300, bottom=1254, center_x=True)
    d = ImageDraw.Draw(img)
    legal = "Projeto independente, sem vínculo oficial com a Prefeitura de Caçapava."
    fl = fit_font(d, FONT_R, 17, legal, W - 100)
    center_text(d, (40, box[3] + 16, W - 40, H), legal, fl, (150, 178, 166))
    img.convert("RGB").save(os.path.join(BASE, "instagram-feed-1080x1350.png"), quality=95)
    print("instagram feed ok")


def make_instagram_story(qr_path):
    W, H = 1080, 1920
    img = make_social_background(W, H)
    draw_pin(img, W // 2, 400, 132)
    d = ImageDraw.Draw(img)

    center_text(d, (60, 640, W - 60, 760), "Caçapava Resolve", font(FONT_B, 104), CREAM)
    center_text(d, (60, 772, W - 60, 862), "Sua cidade, sua voz.", font(FONT_B, 62), AMBER)
    center_text(d, (90, 878, W - 90, 946),
                "Registre problemas do seu bairro com foto e vídeo,", font(FONT_R, 31), (214, 236, 226))
    center_text(d, (90, 922, W - 90, 990),
                "apoie as demandas da cidade e acompanhe as respostas.", font(FONT_R, 31), (214, 236, 226))

    # cartão do QR
    d.rounded_rectangle([108, 1050, W - 108, 1616], radius=40, fill=(255, 255, 255))
    qr = Image.open(qr_path).convert("RGB")
    paste_rounded(img, qr, (156, 1108), 478, 30)
    d = ImageDraw.Draw(img)
    tx = 672
    maxw = (W - 108) - 32 - tx
    f1 = fit_font(d, FONT_B, 42, "câmera do", maxw)
    d.text((tx, 1146), "Aponte a", font=f1, fill=(18, 33, 26))
    d.text((tx, 1200), "câmera do", font=f1, fill=(18, 33, 26))
    d.text((tx, 1254), "celular", font=f1, fill=(18, 33, 26))
    d.text((tx, 1338), "100% gratuito", font=fit_font(d, FONT_SB, 27, "100% gratuito", maxw), fill=GREEN)
    d.text((tx, 1380), "e instalável", font=fit_font(d, FONT_SB, 27, "e instalável", maxw), fill=GREEN)
    d.text((tx, 1454), "cacapava-resolve", font=fit_font(d, FONT_SB, 23, "cacapava-resolve", maxw), fill=(68, 88, 78))
    d.text((tx, 1488), ".vercel.app", font=fit_font(d, FONT_SB, 23, ".vercel.app", maxw), fill=(68, 88, 78))

    # rodapé: crédito (acima da zona segura do story)
    paste_logo(img, width=300, bottom=1772, center_x=True)
    d = ImageDraw.Draw(img)
    cap = "Desenvolvido pela JR Design Digital"
    fcap = fit_font(d, FONT_SB, 24, cap, W - 100)
    center_text(d, (40, 1784, W - 40, 1830), cap, fcap, (214, 236, 226))
    img.convert("RGB").save(os.path.join(BASE, "instagram-story-1080x1920.png"), quality=95)
    print("instagram story ok")


if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "assets"), exist_ok=True)
    make_share()
    make_apple_icon()
    qr_path = os.path.join(BASE, "qr-code-cacapava-resolve.png")
    make_qr(qr_path)
    make_poster()
    make_instagram_feed(qr_path)
    make_instagram_story(qr_path)
