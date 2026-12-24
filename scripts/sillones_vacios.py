"""Arma el sillón vacío de cada especialidad a partir de la foto de un paciente sentado.

Uso: python scripts/sillones_vacios.py     (necesita Pillow y numpy)

Los sillones son simétricos y se ven de frente. En cada fila se quita a la persona
(`persona`: y, borde izquierdo y borde derecho, en % de la foto) y se une la tela de
ambos lados, entre el borde superior del espaldar (`arriba`: a los lados y al centro) y el
inferior del asiento (`abajo`). `asiento` es donde el espaldar toca el cojín.
Escribe src/art/sillones/<especialidad>.webp con el mismo encuadre de la foto.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ARTE = Path(__file__).resolve().parent.parent / 'src' / 'art'
SILLONES = {
    'general': dict(foto='valeria', asiento=60.6, arriba=(27.3, 27.0), abajo=82.6, persona=[
        (0, 30, 66), (22, 22, 77), (27, 20.5, 77.5), (48, 20, 78), (53, 22, 76), (60, 25, 73), (65, 28, 70), (75, 32, 68), (100, 34, 65)]),
    'clinica': dict(foto='natalia', asiento=59.2, arriba=(22.9, 22.7), abajo=81.6, persona=[
        (0, 34, 68), (17, 30, 70), (20, 27, 74), (40, 25, 75), (50, 23, 76), (58, 23, 76), (62, 25, 74), (65, 31, 69), (80, 34, 66), (100, 35, 65)]),
    'educativa': dict(foto='isabella', asiento=57.4, arriba=(15.4, 14.4), abajo=79.4, persona=[
        (0, 30, 71), (30, 28, 72), (37, 28, 74), (50, 26, 74), (60, 25, 77), (63, 32, 68), (80, 34, 66), (100, 34, 64)]),
    'neuropsicologia': dict(foto='lina', asiento=56.6, arriba=(17.0, 16.9), abajo=77.2, persona=[
        (0, 30, 71), (22, 27, 73), (45, 28, 72), (50, 26, 73), (55, 20, 76), (60, 17, 78), (62, 19, 76), (65, 31, 67), (100, 33, 64)]),
    'organizacional': dict(foto='sandra', asiento=57.6, espejo=.503, arriba=(27.0, 26.6), abajo=69.4, persona=[
        (0, 34, 66), (18, 30, 70), (22, 23, 82), (27, 21, 84), (40, 18, 87), (57, 17, 88), (61, 19, 88), (64, 31, 80), (68, 33, 72), (100, 34, 78)]),
    'juridica': dict(foto='marcela', asiento=56.6, arriba=(24.1, 24.0), abajo=78.1, persona=[
        (0, 34, 66), (21, 32, 68), (24, 22, 77), (35, 19, 80), (50, 18.5, 80.5), (55, 19, 79), (62, 21, 78), (66, 27, 73), (75, 30, 70), (100, 32, 65)]),
    'social': dict(foto='yorbelis', asiento=61.5, arriba=(19.3, 18.2), abajo=69.8, listones=True, persona=[
        (0, 30, 67), (18, 31, 67), (22, 27, 69), (25, 19, 79), (30, 15, 87), (45, 13, 89), (62, 13, 87), (66, 17, 83), (70, 27, 73), (100, 30, 68)]),
}


def suave(v: np.ndarray, r: int) -> np.ndarray:
    k = np.ones(2 * r + 1) / (2 * r + 1)
    return np.stack([np.convolve(np.pad(v[:, c], r, 'edge'), k, 'valid') for c in range(3)], 1)


def sillon(d: dict) -> Image.Image:
    im = Image.open(ARTE / 'cases' / d['foto'] / 'cuerpo.webp').convert('RGBA')
    a = np.asarray(im).astype(float)
    h, w = a.shape[:2]
    ys = np.arange(h) / h * 100
    py, pl, pr = zip(*d['persona'])
    izq = np.interp(ys, py, pl) / 100 * w
    der = np.interp(ys, py, pr) / 100 * w
    borde, centro = d['arriba']
    y1 = int(d['abajo'] / 100 * h)
    y0 = int(borde / 100 * h) + 3
    lados = []
    for x0, s in ((izq, -1), (der, 1)):
        fila = np.full((h, 3), np.nan)
        for y in range(y0, y1):
            xs = np.clip((x0[y] + s * np.arange(2, 9)).astype(int), 0, w - 1)
            ok = a[y, xs, 3] > 240
            if ok.sum() >= 4:
                fila[y] = a[y, xs, :3][ok].mean(0)
        bien = np.flatnonzero(~np.isnan(fila[:, 0]))
        fila = np.stack([np.interp(np.arange(h), bien, fila[bien, c]) for c in range(3)], 1)
        lados.append(suave(fila, 2))
    # el espaldar es liso: un degradado suave evita rayas y la sombra que dejaba el cuerpo
    ya = int(d['asiento'] / 100 * h)
    esp = np.arange(y0, ya)
    media = (lados[0] + lados[1])[y0:ya] / 2
    luz = media.sum(1)
    claras = luz >= np.quantile(luz, .3)
    liso = np.stack([np.polyval(np.polyfit(esp[claras], media[claras, c], 1), esp) for c in range(3)], 1)
    liso *= (1 - .4 * np.exp(-(ya - esp) / (.02 * h)))[:, None]
    # el grano de la tela, medido en la parte visible
    gris = im.convert('L')
    fino = np.asarray(gris).astype(float) - np.asarray(gris.filter(ImageFilter.GaussianBlur(2))).astype(float)
    grano = np.median(np.abs(fino[int(.45 * h):int(.6 * h)][a[int(.45 * h):int(.6 * h), :, 3] > 250])) * 1.4
    ruido = np.random.default_rng(7).normal(0, grano, (h, w))
    r = a.copy()
    for y in range(h):
        x0, x1 = int(izq[y]), int(der[y])
        xs = np.arange(x0, x1)
        t = ((xs - x0) / max(1, x1 - x0))[:, None]
        m = t * t * (3 - 2 * t)
        r[y, x0:x1, :3] = lados[0][y] * (1 - m) + lados[1][y] * m + ruido[y, x0:x1, None]
        if y0 <= y < ya:
            c = np.clip(np.minimum(t, 1 - t) / .16, 0, 1)
            c = c * c * (3 - 2 * c)
            r[y, x0:x1, :3] = r[y, x0:x1, :3] * (1 - c) + (liso[y - y0] + ruido[y, x0:x1, None]) * c
        u = (xs / w - .5) / .22
        alto = (centro + (borde - centro) * np.minimum(1, u * u)) / 100 * h
        alfa = np.clip(y - alto + .5, 0, 1) * np.clip(y1 - y + .5, 0, 1)
        if d.get('listones'):
            # silla plástica: marco, listones en abanico y asiento
            v = y / h
            fondo = .5 + (xs / w - .5) * (1 - .55 * (v - .2))
            hueco = np.clip((.19 - np.abs(((fondo * 19) % 1) - .5)) / .1, 0, 1)
            zona = np.clip((y - alto - .034 * h) / 2, 0, 1) * np.clip((.52 * h - y) / 2, 0, 1)
            alfa = alfa * (1 - zona * hueco)
            r[y, x0:x1, :3] = np.clip(r[y, x0:x1, :3], 206, 236)
        r[y, x0:x1, 3] = 255 * alfa
    if 'espejo' in d:
        eje = int(d['espejo'] * w)
        for x in range(eje, w):
            r[:, x] = r[:, max(0, 2 * eje - x)]
    return Image.fromarray(np.clip(r, 0, 255).astype('uint8'), 'RGBA')


if __name__ == '__main__':
    (ARTE / 'sillones').mkdir(exist_ok=True)
    for especialidad, d in SILLONES.items():
        sillon(d).save(ARTE / 'sillones' / f'{especialidad}.webp', quality=84, method=6)
