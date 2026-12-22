"""Rückansicht: Wie weit neben der Körpermitte landet der Fuß, und knickt das Knie beim Aufsetzen ein?
Links im Bild ist links am Körper, die Kamera steht hinter der Person."""
import numpy as np
from scipy.signal import savgol_filter

from .analyze import ausreisser, luecken_fuellen
from .video import Hinweis

KETTE = {'L': [11, 13, 15, 24], 'R': [12, 14, 16, 25]}             # Hüfte, Knie, Knöchel, Ferse


def analyse_hinten(K, S, fps, unterschenkel_cm):
    A, W = luecken_fuellen(K, S)
    N, t = len(A), np.arange(len(A))
    tausch = A[:, 11, 0] > A[:, 12, 0]                              # Modell hat die Seiten verwechselt
    P = np.stack([A[:, KETTE['L']], A[:, KETTE['R']]], 1)
    PW = np.stack([W[:, KETTE['L']], W[:, KETTE['R']]], 1)
    SH = A[:, [5, 6]].copy()
    P[tausch], PW[tausch], SH[tausch] = P[tausch][:, ::-1], PW[tausch][:, ::-1], SH[tausch][:, ::-1]

    # Knie, Knöchel, Ferse durchgehend demselben Bein zuordnen: kleinste Bewegung, Füße nur selten überkreuz
    strafe = lambda q: 3.0 * np.maximum(0, P[:, q, 2, 0] - P[:, 1 - q, 2, 0])
    u = np.stack([strafe(0), strafe(1)], 1)
    cost, back = u[0].copy(), np.zeros((N, 2), int)
    weg = lambda i, a, b: np.linalg.norm(P[i, [a, 1 - a], 1:] - P[i - 1, [b, 1 - b], 1:], axis=2).sum()
    for i in range(1, N):
        gleich, quer = weg(i, 0, 0), weg(i, 0, 1)
        c = np.array([[cost[0] + gleich, cost[1] + quer], [cost[0] + quer, cost[1] + gleich]])
        back[i] = c.argmin(1)
        cost = c.min(1) + u[i]
    st = np.zeros(N, int)
    st[-1] = int(np.argmin(cost))
    for i in range(N - 1, 0, -1):
        st[i - 1] = back[i, st[i]]
    q = st == 1
    P[q, :, 1:], PW[q, :, 1:] = P[q][:, ::-1, 1:], PW[q][:, ::-1, 1:]

    ref = float(np.percentile(np.linalg.norm(P[:, :, 1] - P[:, :, 2], axis=2), 90))    # Unterschenkel im Stand (px)
    win = max(5, int(round(fps * 0.15)) | 1)
    for i in (0, 1):
        P[:, i] = savgol_filter(ausreisser(P[:, i].copy(), PW[:, i] < 0.3, ref), win, 3, axis=0, mode='interp')
    SH = savgol_filter(ausreisser(SH, np.zeros((N, 2), bool), ref), win, 3, axis=0, mode='interp')

    # Aufsetzen: Ende des schnellen Absenkens der Ferse nahe der tiefsten Lage (Bild-y wächst nach unten)
    takt = 60.0 / fps
    ics = []
    for i, seite in enumerate('LR'):
        y = P[:, i, 3, 1]
        boden, v, letzt = np.percentile(y, 90), np.gradient(y) / takt / ref, -10 ** 6
        r = max(3, int(0.12 * fps))
        for k in range(r, N - int(0.1 * fps)):
            if v[k] <= 0.033 and v[k - r:k].max() > 0.057 and y[k] > boden - 0.33 * ref \
                    and y[max(0, k - 2 * r):k].min() < boden - 0.24 * ref and k - letzt > 0.35 * fps:
                ics.append({'f': k, 'side': seite})
                letzt = k
    ics.sort(key=lambda d: d['f'])
    je = {s: [d['f'] for d in ics if d['side'] == s] for s in 'LR'}
    if min(len(je['L']), len(je['R'])) < 4:
        raise Hinweis('Von hinten sind zu wenige Schritte sauber erkennbar.')

    mitten = [min(N - 1, k + int(0.1 * fps)) for s in 'LR' for k in je[s]]
    shank = np.median([np.linalg.norm(P[m, i, 1] - P[m, i, 2]) for m in mitten for i in (0, 1) if m in t])
    shank = max(float(shank), 0.85 * ref)
    pxcm = shank / unterschenkel_cm
    becken = (P[:, 0, 0, 0] + P[:, 1, 0, 0]) / 2                    # Körpermitte = Beckenmitte, über einen Doppelschritt gemittelt
    breite = max(3, int(round(2 * np.median(np.diff([d['f'] for d in ics])))))
    pad = np.pad(becken, (breite // 2, breite - 1 - breite // 2), mode='edge')
    mitte = np.convolve(pad, np.ones(breite) / breite, 'valid')

    fuss, knie = {}, {}
    for i, s in enumerate('LR'):
        aussen = -1 if s == 'L' else 1
        k = np.array(je[s])
        h, kn, an, fe = (P[k, i, j] for j in range(4))
        fuss[s] = float(np.median(aussen * (fe[:, 0] - mitte[k]) / pxcm))
        a, b = h - kn, an - kn
        w = 180 - np.degrees(np.arccos(np.clip((a * b).sum(1) / np.linalg.norm(a, axis=1) / np.linalg.norm(b, axis=1), -1, 1)))
        linie = h[:, 0] + (kn[:, 1] - h[:, 1]) / (an[:, 1] - h[:, 1]) * (an[:, 0] - h[:, 0])
        knie[s] = float(np.median(w * np.where(aussen * (kn[:, 0] - linie) > 0, 1, -1)))     # minus = knickt nach innen
    return {'fps': fps, 'fuss': fuss, 'knie': knie, 'ics': ics, 'P': np.concatenate([P[:, 0], P[:, 1], SH], 1),
            'schritte': {s: len(je[s]) for s in 'LR'}}
