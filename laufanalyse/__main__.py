"""python3 -m laufanalyse --name Anna --groesse 172 --seite 10,5=lauf1.zip --seite 12=lauf2.mov --hinten 12=hinten.mp4"""
import argparse
import datetime
import json
import os
import re
import sys
import tempfile

from .analyze import SHANK_ANTEIL, analyse
from .ki import ZIELE, aus_datei, auftrag, form, schreiben
from .pose import punkte
from .rear import analyse_hinten
from .report import bauen, zahl
from .video import Hinweis, auspacken, ausschnitt, eckdaten


def paar(v):
    """DATEI oder TEMPO=DATEI, Tempo mit Punkt oder Komma, in km/h oder als Pace 5:30. Ohne Tempo wird es aus dem Video bestimmt."""
    links, gleich, pfad = v.partition('=')
    if not gleich or os.path.exists(v):
        return None, v
    if not pfad:
        raise argparse.ArgumentTypeError(f'erwartet DATEI oder TEMPO=DATEI, bekommen: {v}')
    links = links.strip().lower().replace('km/h', '').replace('/km', '').strip()
    pace = re.fullmatch(r'(\d+):(\d{2})', links)
    try:
        tempo = 3600 / (int(pace[1]) * 60 + int(pace[2])) if pace else float(links.replace(',', '.'))
    except ValueError:
        raise argparse.ArgumentTypeError(f'Tempo nicht lesbar: {links}')
    if not 4 <= tempo <= 30:
        raise argparse.ArgumentTypeError(f'Tempo {tempo:.1f} km/h liegt nicht zwischen 4 und 30')
    return tempo, pfad


def lesen(pfad, a, ordner):
    pfad = auspacken(pfad, ordner)
    info = eckdaten(pfad)
    start, n = ausschnitt(info, a.start, a.dauer)
    if n / info['fps'] < 4:
        raise Hinweis(f'{os.path.basename(pfad)} ist zu kurz. Nötig sind mindestens 5, besser 10 Sekunden.')
    K, S, _ = punkte(pfad, info, start, n, cache=a.zwischenstand, log=lambda t: print(t, flush=True))
    return pfad, info, start, K, S


def main(argv=None):
    ap = argparse.ArgumentParser(prog='laufanalyse', description='Laufvideo rein, Bericht raus.')
    ap.add_argument('--seite', action='append', required=True, type=paar, metavar='[TEMPO=]DATEI', help='Video von der Seite, 1 bis 3 Tempi')
    ap.add_argument('--hinten', action='append', default=[], type=paar, metavar='[TEMPO=]DATEI', help='Video von hinten (freiwillig)')
    ap.add_argument('--name', default='')
    ap.add_argument('--groesse', type=float, help='Körpergröße in cm')
    ap.add_argument('--laufband', dest='band', action='store_const', const=True, help='auf dem Laufband gefilmt, falls bekannt')
    ap.add_argument('--draussen', dest='band', action='store_const', const=False, help='draußen gefilmt, falls bekannt')
    ap.add_argument('--start', type=float, default=1.0, help='Beginn der Messung in Sekunden')
    ap.add_argument('--dauer', type=float, default=8.0, help='gemessene Sekunden je Video')
    ap.add_argument('--ziel', choices=ZIELE, help='was die Person erreichen will')
    ap.add_argument('--laeufe', type=int, choices=range(1, 8), help='Läufe pro Woche')
    ap.add_argument('--ki', action='store_true', help='persönliche Texte und Plan von Claude schreiben lassen')
    ap.add_argument('--texte', metavar='DATEI', help='JSON mit den persönlichen Texten. Fehlt die Datei, zeigt das Programm, was hineingehört')
    ap.add_argument('--ohne-pruefung', action='store_true', help='Texte trotz Beanstandungen übernehmen')
    ap.add_argument('--out', default='laufanalyse.html')
    ap.add_argument('--zwischenstand', default=os.path.join(tempfile.gettempdir(), 'laufanalyse-zwischenstand'), help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    if len(a.seite) > 3 or len(a.hinten) > 3:
        ap.error('höchstens 3 Tempi je Ansicht')
    bekannt = [zahl(t) for t, _ in a.seite if t]
    if len(set(bekannt)) < len(bekannt):
        ap.error('jedes Tempo darf nur einmal vorkommen')
    if a.groesse and a.groesse < 3:
        a.groesse *= 100                                             # 1.78 -> 178
    if a.groesse and not 120 <= a.groesse <= 230:
        ap.error('Körpergröße bitte in cm angeben, z. B. 178')
    if not a.groesse and len(bekannt) < len(a.seite):
        ap.error('Ohne Tempo ist die Körpergröße nötig (--groesse), sonst fehlt der Maßstab')
    ort = lambda t: f', {zahl(t)} km/h' if t else ''
    os.makedirs(a.zwischenstand, exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)

    laeufe, hinten, hinweise = [], [], []
    with tempfile.TemporaryDirectory(prefix='lauf_') as ordner:
        try:
            for tempo, datei in a.seite:
                print(f'Seite{ort(tempo)}: {os.path.basename(datei)}', flush=True)
                pfad, info, start, K, S = lesen(datei, a, ordner)
                res = analyse(K, S, info['w'], info['fps'], tempo, a.groesse)
                tempo = res['tempo']
                if any(zahl(l['tempo']) == zahl(tempo) for l in laeufe):
                    hinweise.append(f'{os.path.basename(datei)} zeigt das gleiche Tempo wie ein anderes Video und wurde weggelassen.')
                    continue
                laeufe.append({'tempo': tempo, 'pfad': pfad, 'info': info, 'start': start, 'res': res})
                hinweise += [f'{zahl(tempo)} km/h: {h}' for h in res['hinweise']]
        except Hinweis as e:
            print(f'\nABBRUCH: {e}')
            return 2
        shank = sum(l['res']['unterschenkel_cm'] for l in laeufe) / len(laeufe)
        for tempo, datei in a.hinten:
            print(f'Hinten{ort(tempo)}: {os.path.basename(datei)}', flush=True)
            try:
                pfad, info, start, K, S = lesen(datei, a, ordner)
                res = analyse_hinten(K, S, info['fps'], SHANK_ANTEIL * a.groesse if a.groesse else shank)
                hinten.append({'tempo': tempo, 'pfad': pfad, 'info': info, 'start': start, 'res': res})
            except Hinweis as e:                                    # Rückansicht ist freiwillig, der Bericht kommt trotzdem
                hinweise.append(f'Ansicht von hinten{ort(tempo)}, weggelassen: {e}')
        person = {'name': a.name.strip()[:40], 'datum': datetime.date.today().strftime('%d.%m.%Y'), 'band': a.band, 'geschaetzt': len(bekannt) < len(a.seite), 'groesse': bool(a.groesse),
                  'hinweise': hinweise, 'ziel': a.ziel, 'laeufe': a.laeufe, 'eigen': bool(a.texte)}
        ki = None
        if a.ki:
            print('Claude schreibt die Auswertung', flush=True)
            ki = schreiben(person, laeufe, hinten, log=lambda t: print(t, flush=True))
        if a.texte and not os.path.exists(a.texte):
            print(f'\n{auftrag(person, laeufe, hinten)}\n\nTEXTE FEHLEN: Schreib die Texte nach diesen Regeln als JSON in {a.texte} und starte danach denselben Befehl noch einmal.')
            return 3
        if a.texte:
            ki, fehler = aus_datei(a.texte, person, laeufe, hinten)
            if fehler and not (a.ohne_pruefung and ki and not form(ki)):
                print('\nTEXTE ÄNDERN: Verbessere nur diese Stellen in ' + a.texte + ' und starte denselben Befehl noch einmal.\n' + '\n'.join(f'- {x}' for x in fehler))
                return 4
        print('Bericht wird gebaut', flush=True)
        D = bauen(person, laeufe, hinten, a.out, ordner, ki)

    werte = os.path.splitext(a.out)[0] + '-werte.json'
    with open(werte, 'w', encoding='utf-8') as f:
        json.dump({'person': person, 'werte': D['werte'], 'pruefung': {zahl(l['tempo']): l['res']['pruefung'] for l in laeufe}}, f, ensure_ascii=False, indent=1)
    print(f'\nFERTIG: {a.out} ({os.path.getsize(a.out) / 1e6:.1f} MB)')
    for l in laeufe:
        w, p = l['res']['werte'], l['res']['pruefung']
        print(f'{zahl(l["tempo"])} km/h: Ferse {zahl(w["heel"])} cm vor der Hüfte, {w["cad"]:.0f} Schritte pro Minute, '
              f'Knie beim Aufsetzen {w["knee"]:.0f}°, Bodenkontakt {w["tc"] * 1000:.0f} ms ({p["schritte"]} Schritte gemessen)')
    for h in hinweise:
        print(f'HINWEIS {h}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
