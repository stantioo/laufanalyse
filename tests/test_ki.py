"""Prüft die Kontrolle der Claude-Texte, ohne Claude zu fragen."""
import copy
import re
import unittest

from laufanalyse import ki

DATEN = 'Ferse 16,5 cm, Knie 12°, 172 Schritte, Elite 4 bis 9 cm'
U = lambda i: {'id': i, 'dosis': '4 × 1 min', 'fuer_dich': 'Weil deine Ferse 16,5 cm vorn landet.'}
GUT = {'headline': 'Dein Fuß landet weit vorn', 'einleitung': 'Es sind 16,5 cm.', 'aufsetzen': 'a', 'knie': '12°', 'vergleich': 'a', 'profil': 'a', 'plan_titel': 'a', 'plan_einleitung': 'a',
       'besonders': [{'titel': 'a', 'text': 'b'}] * 3, 'vermeiden': [{'titel': 'a', 'text': 'b'}] * 3,
       'phasen': [{'titel': 'a', 'satz': 'b', 'uebungen': [U('wand'), U('knie')]}] * 3,
       'woche': [{'tag': 'Montag', 'titel': 'a', 'text': '30 min'}, {'tag': 'Freitag', 'titel': 'a', 'text': 'b'}]}


class Ki(unittest.TestCase):
    def fehler(self, **neu):
        return ki.pruefen({**copy.deepcopy(GUT), **neu}, DATEN, 2)

    def test_gut(self):
        self.assertEqual(self.fehler(), [])
        self.assertEqual(self.fehler(knie='Rund 17 cm und 5 % mehr'), [])

    def test_erfundene_zahl(self):
        self.assertTrue(self.fehler(knie='Dein Knie ist 23° gebeugt'))
        self.assertTrue(self.fehler(einleitung='Es sind 16,9 cm'))

    def test_verbotenes(self):
        self.assertTrue(self.fehler(knie='Das schützt vor Verletzungen'))
        self.assertTrue(self.fehler(knie='Gut – weiter so'))
        self.assertTrue(self.fehler(woche=GUT['woche'][:1]))

    def test_uebungen_im_bericht(self):
        with open('template/report.js', encoding='utf-8') as f:
            block = re.search(r'const UEBUNGEN=\{.*?\n(?=const KIPH)', f.read(), re.S)[0]
        for i in ki.UEBUNGEN:
            self.assertRegex(block, rf'[{{,\s]{i}:')
