"""Videos lesen und schreiben. Beide Durchgänge (Messen, Bericht) benutzen dieselbe Bildauswahl,
damit Linien und Video auf das Bild genau zusammenpassen, auch bei iPhone-Videos mit schwankender Bildrate."""
import os
import shutil
import subprocess
import zipfile

import cv2
import numpy as np

ENDUNGEN = ('.mp4', '.mov', '.m4v', '.avi', '.mkv', '.webm')


class Hinweis(Exception):
    """Fehler, den die Person selbst beheben kann. Der Text wird unverändert angezeigt."""


def auspacken(pfad, ziel):
    """Nimmt ein Video oder ein ZIP mit genau einem Video und gibt den Pfad zum Video zurück."""
    if not os.path.exists(pfad):
        raise Hinweis(f'Datei nicht gefunden: {pfad}')
    if not pfad.lower().endswith('.zip'):
        return pfad
    with zipfile.ZipFile(pfad) as z:
        namen = [n for n in z.namelist() if n.lower().endswith(ENDUNGEN) and '__MACOSX' not in n]
        if len(namen) != 1:
            raise Hinweis(f'Im ZIP {os.path.basename(pfad)} muss genau ein Video liegen, gefunden: {len(namen)}. '
                          'Bitte jedes Tempo als eigenes ZIP hochladen.')
        # Nur der reine Dateiname zählt, Pfade im ZIP werden ignoriert
        out = os.path.join(ziel, os.path.basename(pfad)[:-4] + os.path.splitext(namen[0])[1].lower())
        with z.open(namen[0]) as src, open(out, 'wb') as dst:
            shutil.copyfileobj(src, dst)
    return out


def eckdaten(pfad):
    cap = cv2.VideoCapture(pfad)
    if not cap.isOpened():
        raise Hinweis(f'{os.path.basename(pfad)} lässt sich nicht als Video öffnen.')
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    ok, img = cap.read()
    cap.release()
    if not ok:
        raise Hinweis(f'{os.path.basename(pfad)} enthält keine lesbaren Bilder.')
    # Zeitlupen (120/240 Bilder pro Sekunde) auf rund 60 ausdünnen, mehr bringt der Messung nichts
    schritt = max(1, int(round(fps / 60))) if fps > 66 else 1
    return {'fps_quelle': fps, 'fps': fps / schritt, 'dauer': n / fps, 'h': img.shape[0], 'w': img.shape[1]}


def ausschnitt(info, start, dauer):
    """Legt den Messbereich fest. Kurze Videos werden ganz genutzt."""
    ges = info['dauer']
    if ges and ges < start + dauer:
        start = max(0.0, min(start, (ges - dauer) / 2 if ges > dauer else 0.0))
        dauer = min(dauer, max(0.0, ges - start - 0.05))
    return start, int(dauer * info['fps'])


def bilder(pfad, info, start, n):
    """Liefert n Bilder in gleichmäßigem Abstand als (Nummer, Bild)."""
    cap = cv2.VideoCapture(pfad)
    takt, halb = 1.0 / info['fps'], 0.5 / info['fps_quelle']
    k, i = 0, 0
    try:
        while k < n and cap.grab():
            t = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000.0
            if i and t <= 0:
                t = i / info['fps_quelle']
            i += 1
            if t < start + k * takt - halb:
                continue
            ok, img = cap.retrieve()
            if not ok:
                break
            while k < n and t >= start + k * takt - halb:
                yield k, img
                k += 1
    finally:
        cap.release()


def ffmpeg():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


FILM = (324, 456)                                # Größe der Einzelbilder für die Ersatz-Wiedergabe


def clip_schreiben(pfad, info, start, matrizen, groesse, out, standbilder=()):
    """Schneidet je Bild den Ausschnitt laut 2x3-Matrix aus, schreibt ein kleines Schwarz-Weiß-Video und gibt die gewünschten
    Standbilder als JPEG zurück, dazu den Lauf als Einzelbilder. Die braucht der Bericht, wo Videos gesperrt sind (Vorschau der Claude-App)."""
    w, h = groesse
    p = subprocess.Popen([ffmpeg(), '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', f'{w}x{h}',
                          '-r', f'{info["fps"]:.6f}', '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '31',
                          '-g', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    jpgs, film, schritt = {}, [], max(1, int(round(info['fps'] / 30)))
    for k, img in bilder(pfad, info, start, len(matrizen)):
        g = cv2.warpAffine(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), np.asarray(matrizen[k], np.float64), (w, h),
                           flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT, borderValue=14)
        p.stdin.write(g.tobytes())
        if k % schritt == 0:
            film.append(cv2.imencode('.jpg', cv2.resize(g, FILM, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 50])[1].tobytes())
        if k in standbilder:
            jpgs[k] = cv2.imencode('.jpg', g, [cv2.IMWRITE_JPEG_QUALITY, 84])[1].tobytes()
    p.stdin.close()
    if p.wait():
        raise RuntimeError('ffmpeg konnte das Video nicht schreiben')
    return jpgs, {'schritt': schritt, 'bilder': film}
