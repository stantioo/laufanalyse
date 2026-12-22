"""Prüft die Messung an einer berechneten Läuferfigur, deren wahre Werte bekannt sind.   python3 -m unittest"""
import math
import unittest

import numpy as np

from laufanalyse.__main__ import paar
from laufanalyse.analyze import analyse
from laufanalyse.video import Hinweis


def figur(tempo=11.0, kadenz=172.0, ferse_cm=17.0, kontakt=0.27, fps=60.0, sek=8.0, pxcm=7.5, kamera=False, rauschen=0.8, spiegeln=False, breite=1080):
    """26 Punkte je Bild (Halpe26). Der Fuß wandert im Kontakt mit Lauftempo nach hinten und schwingt dann weich nach vorn."""
    n, T, v = int(sek * fps), 120.0 / kadenz, tempo / 3.6 * 100
    t = np.arange(n) / fps
    boden, lo, lu, huefthoehe = 1500.0, 43.0, 44.0, 90.0

    def fuss(phase):
        s, x_ab = phase * T, ferse_cm - v * kontakt
        if s <= kontakt:
            return ferse_cm - v * s, 0.0
        u = (s - kontakt) / (T - kontakt)
        d = T - kontakt                          # Hermite: Tempo beim Abheben und Aufsetzen, dazwischen Schwung
        h = lambda a, b, ma, mb: (2*u**3-3*u**2+1)*a + (u**3-2*u**2+u)*d*ma + (-2*u**3+3*u**2)*b + (u**3-u**2)*d*mb
        return h(x_ab, ferse_cm, -v, -0.65 * v), 42 * math.sin(math.pi * u) ** 1.3

    K = np.zeros((n, 26, 2))
    for i in range(n):
        for idx, versatz in (([11, 13, 15, 24, 20, 5, 7, 9, 3], 0.5), ([12, 14, 16, 25, 21, 6, 8, 10, 4], 0.0)):
            fx, fy = fuss((t[i] / T + versatz + 0.3) % 1)
            hx, hy = 0.0, huefthoehe + 3 * math.sin(4 * math.pi * t[i] / T)
            ax, ay = fx + 5, fy + 8
            L = min(math.hypot(ax - hx, ay - hy), lo + lu - 0.1)
            w = math.atan2(ax - hx, hy - ay) + math.acos((lo**2 + L**2 - lu**2) / (2 * lo * L))
            kx, ky = hx + lo * math.sin(w), hy - lo * math.cos(w)
            for j, (x, y) in zip(idx, [(hx, hy), (kx, ky), (ax, ay), (fx, fy), (fx + 20, fy), (3, 142), (-14, 118), (8, 105), (7, 165)]):
                K[i, j] = 540 + x * pxcm, boden - y * pxcm
    if kamera:
        K += np.stack([120 * np.sin(0.7 * t), 25 * np.sin(1.1 * t)], 1)[:, None]
    K += np.random.default_rng(1).normal(0, rauschen, K.shape)
    if spiegeln:
        K[:, :, 0] = breite - 1 - K[:, :, 0]
    S = np.full((n, 26), 0.8)
    S[:, [11, 13, 15, 24, 20]] = 0.6              # linkes Bein ist verdeckt
    return K, S, breite, fps


class Messung(unittest.TestCase):
    def pruefe(self, tol=3.5, groesse=None, tempo=11.0, **kw):
        r = analyse(*figur(tempo=tempo, **kw), tempo, groesse)
        w = r['werte']
        self.assertAlmostEqual(w['heel'], kw.get('ferse_cm', 17.0), delta=tol)
        self.assertAlmostEqual(w['cad'], kw.get('kadenz', 172.0), delta=0.6)
        self.assertAlmostEqual(w['tc'], kw.get('kontakt', 0.27), delta=0.03)
        self.assertAlmostEqual(r['pxcm'], 7.5, delta=0.25)
        self.assertEqual(r['pruefung']['verworfen'], 0)
        return r

    def test_tempo_aus_dem_video(self):
        for tempo, kadenz, kontakt in ((8.0, 158.0, 0.34), (11.0, 172.0, 0.27), (16.0, 184.0, 0.21)):
            r = analyse(*figur(tempo=tempo, kadenz=kadenz, kontakt=kontakt), None, 87 / 0.491)
            self.assertAlmostEqual(r['tempo'], tempo, delta=0.07 * tempo)
            self.assertAlmostEqual(r['werte']['heel'], 17.0, delta=3.5)

    def test_laufband(self): self.assertEqual(self.pruefe()['seite'], 'R')
    def test_landung_unter_dem_koerper(self): self.pruefe(ferse_cm=6.0)
    def test_langsam(self): self.pruefe(tempo=8.0, kadenz=158.0, kontakt=0.34, ferse_cm=14.0)
    def test_schnell(self): self.pruefe(tempo=16.0, kadenz=184.0, kontakt=0.21, ferse_cm=22.0)
    def test_von_links_gefilmt(self): self.pruefe(spiegeln=True)
    def test_mitbewegte_kamera(self): self.pruefe(kamera=True)
    def test_30_bilder(self): self.pruefe(fps=30.0, tol=4.5)

    def test_dasselbe_video_gibt_dieselben_zahlen(self):
        self.assertEqual(analyse(*figur(), 11.0)['werte'], analyse(*figur(), 11.0)['werte'])

    def test_falsches_tempo_faellt_auf(self):
        r = analyse(*figur(tempo=11.0), 14.0, 177)
        self.assertTrue(any('passen nicht zusammen' in h for h in r['hinweise']))

    def test_ohne_massstab(self):
        with self.assertRaises(Hinweis): analyse(*figur())

    def test_zu_kurz(self):
        with self.assertRaises(Hinweis): analyse(*figur(sek=1.5), 11.0)

    def test_person_fehlt(self):
        K, S, b, f = figur()
        K[:200] = np.nan
        with self.assertRaises(Hinweis): analyse(K, S, b, f, 11.0)

    def test_tempo_schreibweisen(self):
        self.assertEqual(paar('10,5=a.mp4'), (10.5, 'a.mp4'))
        self.assertEqual(paar('a b.mp4'), (None, 'a b.mp4'))
        self.assertAlmostEqual(paar('5:00/km=a.mp4')[0], 12.0)


if __name__ == '__main__':
    unittest.main()
