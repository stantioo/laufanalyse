"""Baut aus den Messergebnissen den fertigen Bericht: eine einzige HTML-Datei mit Videos, Bildern und Schriften."""
import base64
import json
import math
import os
import struct

import numpy as np

from .video import clip_schreiben

HIER = os.path.dirname(os.path.abspath(__file__))
VORLAGE = os.path.join(os.path.dirname(HIER), 'template')
B, H = 540, 760                                 # Bildausschnitt im Bericht
IDEAL = (15.5, -1.5)                            # Ober- und Unterschenkel von Elite-Läufern beim Aufsetzen, Grad zur Senkrechten


def text(name):
    with open(os.path.join(VORLAGE, name), encoding='utf-8') as f:
        return f.read()


def daten_uri(roh, mime):
    return f'data:{mime};base64,' + base64.b64encode(roh).decode()


def datei_uri(name, mime):
    with open(os.path.join(VORLAGE, name), 'rb') as f:
        return daten_uri(f.read(), mime)


def packen(pts, schritt=1):
    """(N,J,2) -> Int16 als Base64."""
    a = np.clip(np.rint(np.asarray(pts)[::schritt]), -32767, 32767).astype('<i2')
    return base64.b64encode(a.tobytes()).decode()


def zahl(kmh):
    return f'{kmh:.1f}'.replace('.', ',') if kmh else ''


def ausschnitt(oben, unten, mitte_x, breite, hoehe, fps):
    """Zoom und Position je Bild, so dass die Person immer gleich groß im Bericht steht. Steht die Kamera fest
    und läuft die Person auf der Stelle, bleibt der Ausschnitt ganz ruhig."""
    N = len(mitte_x)
    gross = float(np.median(unten) - np.percentile(oben, 5))
    z = (H - 130) / gross
    z = max(z, min(B / breite, H / hoehe)) if breite * z < B or hoehe * z < H else z
    weich = lambda v: np.convolve(np.pad(v, (int(fps // 2),) * 2, mode='edge'), np.ones(2 * int(fps // 2) + 1) / (2 * int(fps // 2) + 1), 'valid')
    ruhig = lambda v: np.full(N, np.median(v)) if np.ptp(weich(v)) < 0.12 * gross else weich(v)
    x0, y0 = ruhig(mitte_x) * z - 0.46 * B, ruhig(unten) * z - (H - 62)
    klemme = lambda v, m: np.clip(v, 0, m) if m > 0 else np.full(N, m / 2)
    return z, klemme(x0, breite * z - B), klemme(y0, hoehe * z - H)


def matrizen(z, x0, y0, breite, spiegeln):
    if spiegeln:
        return [[[-z, 0, z * (breite - 1) - x], [0, z, -y]] for x, y in zip(x0, y0)]
    return [[[z, 0, -x], [0, z, -y]] for x, y in zip(x0, y0)]


def idealbein(hip, kn, an, he, ze):
    lo, lu, a, b = math.dist(hip, kn), math.dist(kn, an), *map(math.radians, IDEAL)
    k2 = np.array([hip[0] + lo * math.sin(a), hip[1] + lo * math.cos(a)])
    a2 = k2 + [lu * math.sin(b), lu * math.cos(b)]
    return np.array([hip, k2, a2, he + (a2 - an), ze + (a2 - an)])


def seite_bauen(D, lauf, ordner, nr):
    r, info = lauf['res'], lauf['info']
    X, O, N = r['bein'], r['oben'], r['n']
    z, x0, y0 = ausschnitt(O[:, 3, 1], r['boden'], X[:, 0, 0], info['w'], info['h'], r['fps'])
    v = np.stack([x0, y0], 1)[:, None]
    Xw, Ow, boden = X * z - v, O * z - v, r['boden'] * z - y0
    ics = []
    for p in r['ics']:
        f = min(N - 1, int(round(p['f'])))
        ics.append({'f': f, 'cm': round(p['cm'], 1), 'ideal': np.rint(idealbein(*Xw[f])).astype(int).tolist()})
    med = np.median([c['cm'] for c in ics])
    best = min(ics, key=lambda c: abs(c['cm'] - med))
    clip = os.path.join(ordner, f'seite{nr}.mp4')
    jpg, film = clip_schreiben(lauf['pfad'], info, lauf['start'], matrizen(z, x0, y0, info['w'], r['gespiegelt']), (B, H), clip, {best['f']})
    m, name = r['werte'], zahl(lauf['tempo'])
    pxcm = round(r['pxcm'] * z, 3)
    D['tempi'].append(name)
    D['werte'][name] = {k: (None if w is None else round(w, 2)) for k, w in m.items()}
    D['werte'][name]['cad'] = int(round(m['cad']))
    D['kurven'][name] = [round(w) for w in r['kniekurve']]
    D['pose'].append({'f': best['f'], 'pxcm': pxcm, 'ground': round(float(boden[best['f']]), 1), 'cm': best['cm'], 'ideal': best['ideal'],
                      'R': [[0, 0]] + np.rint(Xw[best['f']]).astype(int).tolist()})
    D['ov'].append({'fps': r['fps'], 'n': N, 'pxcm': pxcm, 'ground': round(float(np.median(boden)), 1), 'R': packen(Xw), 'ic': ics,
                    'U': packen(np.stack([Ow[:, 3], Ow[:, 0], Ow[:, 1], Ow[:, 2], Xw[:, 0]], 1), 2)})
    return clip, jpg[best['f']], film


def hinten_bauen(D, lauf, ordner, nr):
    r, info = lauf['res'], lauf['info']
    P = r['P']                                  # L: Hüfte Knie Knöchel Ferse, R: ebenso, Schultern
    unten = np.maximum(P[:, 3, 1], P[:, 7, 1])
    schulter = P[:, 8:, 1].min(1)
    oben = schulter - 0.35 * (P[:, [0, 4], 1].mean(1) - schulter)
    z, x0, y0 = ausschnitt(oben, np.full(len(P), np.percentile(unten, 95)), P[:, [0, 4], 0].mean(1) + 0.04 * B, info['w'], info['h'], r['fps'])
    Pw = P * z - np.stack([x0, y0], 1)[:, None]
    clip = os.path.join(ordner, f'hinten{nr}.mp4')
    _, film = clip_schreiben(lauf['pfad'], info, lauf['start'], matrizen(z, x0, y0, info['w'], False), (B, H), clip)
    D['hinten']['tempi'].append(zahl(lauf['tempo']))
    for s in 'LR':
        D['hinten'][s].append(round(r['fuss'][s], 1))
        D['hinten']['knie' + s].append(round(r['knie'][s], 1))
    D['hinten']['ov'].append({'fps': r['fps'], 'n': len(P), 'P': packen(Pw, 2), 'ic': r['ics']})
    return clip, film


def bauen(person, laeufe, hinten, ziel, ordner, ki=None):
    laeufe, hinten = sorted(laeufe, key=lambda l: l['tempo']), sorted(hinten, key=lambda l: l['tempo'] or 0)
    D = {'person': person, 'ki': ki, 'tempi': [], 'werte': {}, 'kurven': {}, 'pose': [], 'ov': [],
         'hinten': {'tempi': [], 'L': [], 'R': [], 'knieL': [], 'knieR': [], 'ov': []} if hinten else None}
    person['bilder'] = sum(l['res']['n'] if 'n' in l['res'] else len(l['res']['P']) for l in laeufe + hinten)
    person['seite'] = laeufe[-1]['res']['seite']
    teile = [seite_bauen(D, l, ordner, i) for i, l in enumerate(laeufe)]
    hclips = [hinten_bauen(D, l, ordner, i) for i, l in enumerate(hinten)]
    video = lambda p: daten_uri(open(p, 'rb').read(), 'video/mp4')
    D['videos'], D['bilder'] = [video(c) for c, _, _ in teile], [daten_uri(j, 'image/jpeg') for _, j, _ in teile]
    D['videosHinten'] = [video(c) for c, _ in hclips]
    film = lambda f: {'schritt': f['schritt'], 'bilder': [base64.b64encode(b).decode() for b in f['bilder']]}
    D['filme'], D['filmeHinten'] = [film(f) for _, _, f in teile], [film(f) for _, f in hclips]
    D['studien'] = json.loads(text('studien.json'))
    # </script> in Namen kann die Seite sonst aufbrechen
    js = 'const D=' + json.dumps(D, separators=(',', ':'), ensure_ascii=False).replace('<', '\\u003c') + ';\n' + text('report.js')
    html = text('body.html')
    html = html.replace('{{CSS}}', text('style.css')
                        .replace('{{SCHRIFT_KOPF}}', datei_uri('fonts/archivo-sub.woff2', 'font/woff2'))
                        .replace('{{SCHRIFT_TEXT}}', datei_uri('fonts/geist.woff2', 'font/woff2'))
                        .replace('{{SCHRIFT_DATEN}}', datei_uri('fonts/geistmono-400.woff2', 'font/woff2')))
    html = html.replace('{{ICON}}', datei_uri('appicon.jpg', 'image/jpeg')).replace('{{APP}}', datei_uri('apphome.jpg', 'image/jpeg'))
    html = html.replace('{{JS}}', js)
    with open(ziel, 'w', encoding='utf-8') as f:
        f.write(html)
    return D
