"""Seitenansicht: Beine verfolgen, Bodenkontakte finden, Maßstab bestimmen, Kennzahlen rechnen.

Alles sind feste Regeln ohne Zufall. Bewegungen werden relativ zum Körper gemessen. Dadurch ist es egal, ob die
Person auf dem Band läuft oder draußen jemand mit der Kamera mitfährt: Im Bodenkontakt wandert der Fuß immer mit
Lauftempo unter dem Körper nach hinten. Das liefert den genauen Zeitpunkt des Aufsetzens und den Maßstab."""
import math

import numpy as np
from scipy.ndimage import percentile_filter
from scipy.signal import savgol_filter

from .video import Hinweis

LEG = {'L': [11, 13, 15, 24, 20], 'R': [12, 14, 16, 25, 21]}      # Hüfte, Knie, Knöchel, Ferse, Großzeh
ARM = {'L': [5, 7, 9, 3], 'R': [6, 8, 10, 4]}                      # Schulter, Ellbogen, Handgelenk, Ohr
BEIN_ANTEIL = 0.245 + 0.246                                        # Ober- plus Unterschenkel je Körpergröße (Winter 2009)
SHANK_ANTEIL = 0.246


def winkel(a, b):
    """Winkel der Strecken a->b zur Senkrechten in Grad, positiv = b liegt vorne (+x). Arrays (N,2)."""
    d = b - a
    return np.degrees(np.arctan2(d[:, 0], d[:, 1]))


def luecken_fuellen(K, S):
    A, W = K.copy(), S.copy()
    ok = ~np.isnan(A[:, 0, 0])
    if ok.mean() < 0.8:
        raise Hinweis('Die Person ist in zu wenigen Bildern erkennbar. Bitte so filmen, dass der ganze Körper '
                      'durchgehend im Bild und nicht verdeckt ist.')
    t = np.arange(len(A))
    for j in range(26):
        for c in (0, 1):
            A[~ok, j, c] = np.interp(t[~ok], t[ok], A[ok, j, c])
    return A, W


def beine_verfolgen(P):
    """P: (N,2,J,2) Beinpunkte laut Modell. Gibt je Bild 0/1 (Etiketten tauschen), so dass jede Spur ein Bein
    durchgehend verfolgt. Viterbi: kleinste Gesamtbewegung von Bild zu Bild."""
    N = len(P)
    cost, back = np.zeros((N, 2)), np.zeros((N, 2), int)
    d = lambda a, b: np.linalg.norm(a[:, 1:] - b[:, 1:], axis=2).sum()
    for t in range(1, N):
        gleich, tausch = d(P[t], P[t - 1]), d(P[t], P[t - 1][::-1])
        for s in (0, 1):
            c = [cost[t - 1, p] + (gleich if p == s else tausch) for p in (0, 1)]
            back[t, s] = int(np.argmin(c))
            cost[t, s] = min(c)
    st = np.zeros(N, int)
    st[-1] = int(np.argmin(cost[-1]))
    for t in range(N - 1, 0, -1):
        st[t - 1] = back[t, st[t]]
    return st


def ausreisser(X, schlecht, ref, faktor=0.05):
    """Hampel-Filter: Sprünge gegen den gleitenden Median über 7 Bilder markieren und interpolieren."""
    t = np.arange(len(X))
    for j in range(X.shape[1]):
        for c in (0, 1):
            w = np.lib.stride_tricks.sliding_window_view(np.pad(X[:, j, c], 3, mode='edge'), 7)
            med = np.median(w, 1)
            mad = np.median(np.abs(w - med[:, None]), 1) * 1.4826
            schlecht[:, j] |= np.abs(X[:, j, c] - med) > np.maximum(4 * mad, faktor * ref)
        ok = ~schlecht[:, j]
        if 3 <= ok.sum() < len(X):
            for c in (0, 1):
                X[~ok, j, c] = np.interp(t[~ok], t[ok], X[ok, j, c])
    return X


def bein_saeubern(X, W, win):
    X = X.copy()
    schlecht = W < 0.15
    laenge = lambda a, b: np.linalg.norm(X[:, a] - X[:, b], axis=1)
    for (a, b), tol, ziel in (((0, 1), 0.15, [1]), ((1, 2), 0.15, [2]), ((3, 4), 0.3, [3, 4])):
        v = laenge(a, b)
        schlecht[np.abs(v / np.median(v) - 1) > tol] |= np.isin(np.arange(5), ziel)
    X = ausreisser(X, schlecht, float(np.median(laenge(1, 2))))
    return savgol_filter(X, win, 3, axis=0, mode='interp'), float(schlecht.mean())


def kontakte(tief, fps, shank):
    """Grobe Kontakte: tiefster Fußpunkt auf Bodenhöhe. Die Bodenhöhe wandert langsam mit (bewegte Kamera)."""
    boden = percentile_filter(tief, 95, size=max(3, int(1.6 * fps)), mode='nearest')
    boden = savgol_filter(boden, max(5, int(fps) | 1), 1, mode='interp')
    an = np.concatenate([[False], tief > boden - 0.07 * shank, [False]])
    kanten = np.flatnonzero(np.diff(an.astype(int)))
    segs = []
    for a, b in zip(kanten[::2], kanten[1::2] - 1):
        if segs and a - segs[-1][1] < 0.12 * fps:                       # kurzer Aussetzer im selben Kontakt
            segs[-1][1] = b
        else:
            segs.append([a, b])
    return [(a, b) for a, b in segs if a > 0 and b < len(tief) - 1 and b - a >= max(3, 0.08 * fps)], boden


def kreuzung(v, k, schwelle):
    """Bruchteil des Bildes, an dem v zwischen k und k+1 die Schwelle kreuzt."""
    d = v[k + 1] - v[k]
    return k + float(np.clip((schwelle - v[k]) / d, 0, 1)) if abs(d) > 1e-9 else float(k)


def analyse(K, S, breite, fps, tempo=None, groesse=None):
    A, W = luecken_fuellen(K, S)
    N = len(A)
    # Laufrichtung: Zehen zeigen nach vorn. Danach gilt immer: vorne = +x
    fuss = np.concatenate([A[:, 20, 0] - A[:, 24, 0], A[:, 21, 0] - A[:, 25, 0]])
    gespiegelt = bool(np.median(fuss) < 0)
    if gespiegelt:
        A[:, :, 0] = breite - 1 - A[:, :, 0]

    P, PW = np.stack([A[:, LEG['L']], A[:, LEG['R']]], 1), np.stack([W[:, LEG['L']], W[:, LEG['R']]], 1)
    st, t = beine_verfolgen(P), np.arange(N)
    T, TW = [np.stack([Q[t, st], Q[t, 1 - st]], 1) for Q in (P, PW)]
    nah = int(np.argmax(TW.mean(axis=(0, 2))))                         # besser sichtbares Bein = das kameranahe
    seite = 'R' if ((st == 1) if nah == 0 else (st == 0)).mean() >= 0.5 else 'L'
    win = max(5, int(round(fps * 0.15)) | 1)
    X, ersetzt = bein_saeubern(T[:, nah], TW[:, nah], win)             # Hüfte, Knie, Knöchel, Ferse, Zeh
    hip, kn, an, he, ze = (X[:, j] for j in range(5))
    shank, thigh = [float(np.median(np.linalg.norm(a - b, axis=1))) for a, b in ((kn, an), (hip, kn))]

    grob, boden = kontakte(np.maximum(he[:, 1], ze[:, 1]), fps, shank)
    # Geschwindigkeit des Fußes (px/Bild) gegen den Körper, der über gut einen Schrittzyklus gemittelt ist. Das kürzt
    # eine mitbewegte Kamera heraus, ohne dass Beckendrehung und Vor-Zurück der Hüfte den Maßstab verfälschen.
    ferse = he[:, 0] - hip[:, 0]
    becken = (T[:, 0, 0, 0] + T[:, 1, 0, 0]) / 2
    koerper = savgol_filter(becken, min(int(1.5 * fps) | 1, (N - 1) | 1), 1, mode='interp')
    vf, vz = np.gradient(he[:, 0] - koerper), np.gradient(ze[:, 0] - koerper)
    # Gemessen wird, solange der Fuß flach steht (25 bis 55 % des Kontakts), Steigung einer Geraden durch die Fußmitte.
    # Geprüft an drei Tempi mit gleicher Kamera: dieses Fenster gibt den stabilsten Maßstab (Spanne unter 2 %).
    fuss_x = (he[:, 0] + ze[:, 0]) / 2 - koerper
    flach = [np.arange(int(a + 0.25 * (b - a)), int(a + 0.55 * (b - a)) + 1) for a, b in grob]
    tempi = [float(np.polyfit(f, fuss_x[f], 1)[0]) for f in flach if len(f) >= 2]
    if len(grob) < 4:
        raise Hinweis(f'Nur {len(grob)} vollständige Schritte erkannt, nötig sind mindestens 4 mit dem vorderen Bein. '
                      'Bitte mindestens 10 Sekunden am Stück filmen, auf dem Laufband oder mit mitbewegter Kamera, und nicht in Zeitlupe.')
    vb = float(np.median(tempi))
    if vb >= 0:
        raise Hinweis('Die Laufrichtung ist nicht eindeutig. Bitte genau von der Seite filmen.')

    schritte = []
    for a, b in grob:
        m = (a + b) // 2
        s = max(1, a - int(0.15 * fps))
        s += int(np.argmax(ferse[s:m + 1]))                            # weitester Punkt vorn, danach Richtung Boden
        ab = next((k for k in range(s, m) if vf[k] > 0.75 * vb and vf[k + 1] <= 0.75 * vb and vf[min(k + 2, m)] <= 0.7 * vb), None)
        if ab is None:
            continue
        ic = kreuzung(vf, ab, 0.75 * vb)
        en = next((k for k in range(m, min(N - 2, b + int(0.1 * fps))) if vz[k + 1] > 0.75 * vb), None)
        schritte.append((ic, kreuzung(vz, en, 0.75 * vb) if en else float(b)))

    # Maßstab aus dem Lauftempo und aus der Körpergröße. Liegt beides vor und passt zusammen, zählt das Mittel.
    massstab = {}
    if tempo:
        massstab['tempo'] = -vb * fps / (tempo / 3.6 * 100)
    if groesse:
        massstab['groesse'] = (thigh + shank) / (BEIN_ANTEIL * groesse)
    pxcm = massstab.get('tempo') or massstab.get('groesse')
    if len(massstab) == 2 and abs(massstab['groesse'] / massstab['tempo'] - 1) <= 0.12:
        pxcm = math.sqrt(massstab['tempo'] * massstab['groesse'])
    if not pxcm:
        raise Hinweis('Ohne Tempo oder Körpergröße gibt es keinen Maßstab. Bitte eines davon angeben.')

    if not tempo:
        # Im Kontakt wandert der Fuß genau mit Lauftempo nach hinten. Mit dem Maßstab aus der Körpergröße ergibt das km/h, auf etwa 10 % genau
        tempo = round(-vb * fps / pxcm / 100 * 3.6 * 2) / 2
        if not 4 <= tempo <= 30:
            raise Hinweis('Das Lauftempo lässt sich nicht erkennen. Bitte in normaler Geschwindigkeit filmen, nicht in Zeitlupe.')
    bei = lambda sig, x: float(np.interp(x, t, sig))
    w_th, w_sh = winkel(hip, kn), winkel(kn, an)
    knie = w_th - w_sh
    werte = np.array([bei(ferse, a) / pxcm for a, _ in schritte])
    if len(werte):
        md = np.median(werte)
        streu = max(np.median(np.abs(werte - md)) * 1.4826, 1.33)      # Fehlerkennungen: weiter als 3 MAD, mindestens 4 cm
        gut = np.abs(werte - md) <= 3 * streu
        schritte = [s for s, g in zip(schritte, gut) if g]
        werte = werte[gut]
    if len(schritte) < 4:
        raise Hinweis('Zu wenige saubere Schritte. Bitte ruhiger filmen und darauf achten, dass die Füße immer sichtbar sind.')

    ic, to = np.array([s[0] for s in schritte]), np.array([s[1] for s in schritte])
    # Schrittfrequenz: Dauer eines Doppelschritts aus der Wiederkehr der Bewegung (gilt auch, wenn Schritte fehlen),
    # danach genau aus einer Geraden durch alle Aufsetzpunkte
    f0 = ferse - ferse.mean()
    lags = np.arange(int(0.5 * fps), min(int(1.1 * fps), N // 2))
    aehnlich = np.array([np.dot(f0[:-k], f0[k:]) / (N - k) for k in lags])
    grund = float(lags[int(np.argmax(aehnlich))])
    nr = np.concatenate([[0], np.cumsum(np.maximum(1, np.round(np.diff(ic) / grund)))])
    zyklus = float(np.polyfit(nr, ic, 1)[0])
    kadenz = 120.0 * fps / zyklus

    zyklen = [(a, o, b) for a, o, b in zip(ic[:-1], to[:-1], ic[1:]) if 0.7 * zyklus < b - a < 1.4 * zyklus]
    if len(zyklen) < 2:
        raise Hinweis('Es fehlen zwei aufeinanderfolgende saubere Schritte. Bitte länger am Stück filmen.')
    z = [(int(round(a)), int(round(o)), int(round(b))) for a, o, b in zyklen]
    med = lambda v: float(np.median(v))
    kurve = lambda sig, n: np.median([np.interp(np.linspace(a, b, n), t, sig) for a, _, b in zyklen], 0)

    O = savgol_filter(ausreisser(A[:, ARM[seite]].copy(), W[:, ARM[seite]] < 0.2, shank), win, 3, axis=0, mode='interp')
    sho, elb, wri, _ = (O[:, j] for j in range(4))
    rumpf = np.degrees(np.arctan2(sho[:, 0] - hip[:, 0], hip[:, 1] - sho[:, 1]))
    u, v = sho - elb, wri - elb
    arm = np.degrees(np.arccos(np.clip((u * v).sum(1) / (np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1) + 1e-9), -1, 1)))
    # Hüfthöhe relativ zum Boden, damit eine bewegte Kamera nicht als Auf und Ab zählt
    huefte = boden - hip[:, 1]

    kontakt = med((to - ic) / fps)
    m = {
        'heel': med(werte), 'shank': med([bei(w_sh, a) for a in ic]), 'knee': med([bei(knie, a) for a in ic]),
        'thigh': med([w_th[a:b].max() for a, _, b in z]), 'hip': med([-w_th[a:b].min() for a, _, b in z]),
        'kst': med([knie[a:o + 1].max() for a, o, _ in z]), 'ksw': med([knie[o:b].max() for _, o, b in z]),
        'cad': kadenz, 'tc': kontakt, 'stance': kontakt * fps / zyklus * 100,
        'step': tempo / 3.6 / (kadenz / 60) if tempo else None,
        'vo': med([np.ptp(huefte[a:b]) for a, _, b in z]) / pxcm,
        'trunk': med(rumpf), 'elbow': med(arm),
    }

    # Prüfung der Aufnahme
    hinweise = []
    schraeg = med(np.abs(A[:, 11, 0] - A[:, 12, 0])) / (thigh + shank)
    if schraeg > 0.16:
        hinweise.append('Das Video ist schräg gefilmt. Winkel und Abstände werden dadurch ungenauer, die Kamera gehört genau auf Hüfthöhe neben dich.')
    if fps < 45:
        hinweise.append(f'Das Video hat nur {fps:.0f} Bilder pro Sekunde. Der Abstand der Ferse ist damit nur auf etwa ±5 cm genau, mit 60 Bildern auf ±3 cm.')
    if not 140 <= kadenz <= 215:
        hinweise.append(f'Die Schrittfrequenz von {kadenz:.0f} pro Minute ist ungewöhnlich. Bitte prüfen, ob das Video in Zeitlupe gespeichert ist.')
    if len(massstab) == 2:
        ab = massstab['groesse'] / massstab['tempo'] - 1
        if abs(ab) > 0.12:
            hinweise.append(f'Tempo und Körpergröße passen nicht zusammen (Abweichung {abs(ab) * 100:.0f} %). Bitte beide Angaben prüfen, '
                            'sonst sind alle Werte in Zentimetern falsch.')
    if ersetzt > 0.08:
        hinweise.append('Das Bein war oft verdeckt oder unscharf. Die Werte sind deshalb unsicherer.')

    return {
        'tempo': tempo, 'fps': fps, 'n': N, 'gespiegelt': gespiegelt, 'seite': seite, 'pxcm': pxcm, 'boden': boden, 'werte': m,
        'ics': [{'f': float(a), 'cm': float(c)} for a, c in zip(ic, werte)],
        'kniekurve': kurve(knie, 101), 'bein': X, 'oben': O, 'unterschenkel_cm': shank / pxcm,
        'hinweise': hinweise,
        'pruefung': {'schritte': len(schritte), 'verworfen': len(grob) - len(schritte), 'streuung_ferse_cm': round(float(np.std(werte)), 2),
                     'massstab_px_je_cm': {k: round(v, 3) for k, v in massstab.items()}, 'oberschenkel_cm': round(thigh / pxcm, 1),
                     'unterschenkel_cm': round(shank / pxcm, 1), 'schraeg': round(schraeg, 3), 'ersetzte_punkte': round(ersetzt, 3)},
    }
