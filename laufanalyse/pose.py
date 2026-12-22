"""Posenerkennung: YOLOX-tiny findet die Person, RTMPose-m (Halpe26) 26 Körperpunkte inklusive Ferse und Zehen.
Jedes Bild wird normal und gespiegelt ausgewertet und gemittelt."""
import hashlib
import os
import time

import cv2
import numpy as np
import onnxruntime as ort

from .video import bilder

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.environ.get('LAUF_MODELS', os.path.join(os.path.dirname(HERE), 'models'))
FLIP = [0,2,1,4,3,6,5,8,7,10,9,12,11,14,13,16,15,17,18,19,21,20,23,22,25,24]

def _sess(path):
    so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('LAUF_THREADS') or min(8, os.cpu_count() or 2))
    so.inter_op_num_threads = 1; so.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    so.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    return ort.InferenceSession(path, so, providers=['CPUExecutionProvider'])

class Detector:
    def __init__(self):
        self.s = _sess(os.path.join(MODELS, 'yolox-tiny-humanart.onnx')); self.size = (416, 416)
    def __call__(self, img):
        h, w = img.shape[:2]; r = min(self.size[0] / h, self.size[1] / w)
        pad = np.full((self.size[0], self.size[1], 3), 114, np.uint8)
        rs = cv2.resize(img, (int(w * r), int(h * r)), interpolation=cv2.INTER_LINEAR); pad[:rs.shape[0], :rs.shape[1]] = rs
        x = pad.transpose(2, 0, 1)[None].astype(np.float32)
        out = self.s.run(None, {self.s.get_inputs()[0].name: x})
        dets, labels = out[0][0], out[1][0]
        keep = (labels == 0) & (dets[:, 4] > 0.3)
        b = dets[keep]; b[:, :4] /= r
        return b  # x1,y1,x2,y2,score

class Pose:
    def __init__(self):
        self.s = _sess(os.path.join(MODELS, 'rtmpose-m-halpe26.onnx')); self.W, self.H = 192, 256
        self.mean = np.array([123.675, 116.28, 103.53], np.float32); self.std = np.array([58.395, 57.12, 57.375], np.float32)
    def _one(self, img, box):
        x1, y1, x2, y2 = box[:4]; cx, cy = (x1 + x2) / 2, (y1 + y2) / 2; w, h = (x2 - x1) * 1.25, (y2 - y1) * 1.25
        ar = self.W / self.H
        if w / h > ar: h = w / ar
        else: w = h * ar
        src = np.array([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx - w / 2, cy + h / 2]], np.float32)
        dst = np.array([[0, 0], [self.W, 0], [0, self.H]], np.float32)
        M = cv2.getAffineTransform(src, dst)
        crop = cv2.warpAffine(img, M, (self.W, self.H), flags=cv2.INTER_LINEAR)
        x = ((crop[..., ::-1].astype(np.float32) - self.mean) / self.std).transpose(2, 0, 1)[None]
        sx, sy = self.s.run(None, {self.s.get_inputs()[0].name: x})
        sx, sy = sx[0], sy[0]
        kx = sx.argmax(1) / 2.0; ky = sy.argmax(1) / 2.0; sc = np.minimum(sx.max(1), sy.max(1))
        k = np.stack([kx / self.W * w + cx - w / 2, ky / self.H * h + cy - h / 2], 1)
        return k, sc
    def __call__(self, img, box):
        k, s = self._one(img, box)
        W = img.shape[1]; fb = [W - box[2], box[1], W - box[0], box[3]]
        k2, s2 = self._one(img[:, ::-1].copy(), fb); k2, s2 = k2[FLIP], s2[FLIP]; k2[:, 0] = W - 1 - k2[:, 0]
        wa, wb = np.clip(s, 1e-3, None), np.clip(s2, 1e-3, None)
        d = np.linalg.norm(k - k2, axis=1)
        # weichen beide Durchläufe stark ab, gilt der sicherere
        kk = np.where((d > 0.04 * (box[3] - box[1]))[:, None], np.where((wa >= wb)[:, None], k, k2), (k * wa[:, None] + k2 * wb[:, None]) / (wa + wb)[:, None])
        return kk, np.maximum(s, s2) * np.where(d > 0.04 * (box[3] - box[1]), 0.6, 1.0)

def iou(a, c):
    ix = max(0, min(a[2], c[2]) - max(a[0], c[0])); iy = max(0, min(a[3], c[3]) - max(a[1], c[1])); i = ix * iy
    return i / ((a[2] - a[0]) * (a[3] - a[1]) + (c[2] - c[0]) * (c[3] - c[1]) - i + 1e-9)

def kasten_suchen(b, prev, breite):
    """Am Anfang die größte Person nahe der Bildmitte, danach nur noch dieselbe Person. Andere im Bild zählen nicht."""
    if not len(b):
        return prev
    if prev is None:
        flaeche = [(x[2] - x[0]) * (x[3] - x[1]) * (1.2 - abs((x[0] + x[2]) / 2 / breite - 0.5)) for x in b]
        return [float(v) for v in b[int(np.argmax(flaeche))][:4]]
    neu = max(b, key=lambda x: iou(x, prev))[:4]
    return [0.7 * a + 0.3 * float(c) for a, c in zip(prev, neu)] if iou(neu, prev) > 0.5 else prev


def kasten_folgen(prev, k, s):
    """Der Kasten folgt weich den sicheren Körperpunkten statt bei jedem Bild neu gesucht zu werden."""
    ok = s > 0.35
    if ok.sum() < 14:
        return prev
    (x1, y1), (x2, y2) = k[ok].min(0), k[ok].max(0)
    rx, ry = 0.06 * (y2 - y1), 0.05 * (y2 - y1)
    neu = [x1 - rx, y1 - ry, x2 + rx, y2 + ry]
    return [0.8 * a + 0.2 * float(c) for a, c in zip(prev, neu)]


def cache_pfad(ordner, pfad, start, n):
    st = os.stat(pfad)
    kennung = f'{os.path.basename(pfad)}|{st.st_size}|{start:.3f}|{n}|v3'
    return os.path.join(ordner, hashlib.sha1(kennung.encode()).hexdigest()[:16] + '.npz')


def punkte(pfad, info, start, n, cache=None, log=print):
    """Verfolgt die Hauptperson und gibt je Bild 26 Punkte (Pixel) und Sicherheiten zurück.
    Zwischenstände werden gespeichert: Bricht der Aufruf ab, macht der nächste an derselben Stelle weiter."""
    K, S, B = np.full((n, 26, 2), np.nan), np.zeros((n, 26)), np.full((n, 4), np.nan)
    fertig = 0
    cp = cache_pfad(cache, pfad, start, n) if cache else None
    if cp and os.path.exists(cp):
        z = np.load(cp)
        K, S, B, fertig, n = z['K'], z['S'], z['B'], int(z['fertig']), int(z['n'])
        if 0 < fertig < n:
            log(f'  Zwischenstand gefunden, weiter ab Bild {fertig} von {n}')

    def sichern(m, gesamt):
        if cp:
            np.savez(cp + '.tmp.npz', K=K, S=S, B=B, fertig=m, n=gesamt)
            os.replace(cp + '.tmp.npz', cp)

    if fertig < n:
        det, pose = Detector(), Pose()
        da = np.where(~np.isnan(B[:fertig, 0]))[0]
        prev = [float(v) for v in B[da[-1]]] if len(da) else None
        t0, k = time.time(), fertig - 1
        for k, img in bilder(pfad, info, start, n):
            if k < fertig:
                continue
            if prev is None or k % 15 == 0:
                prev = kasten_suchen(det(img), prev, img.shape[1])
            if prev is not None:
                K[k], S[k] = pose(img, prev)
                B[k] = prev
                prev = kasten_folgen(prev, K[k], S[k])
            if k % 100 == 99:
                sichern(k + 1, n)
                rest = (time.time() - t0) / (k + 1 - fertig) * (n - k - 1)
                log(f'  Bild {k + 1} von {n}, noch etwa {rest:.0f} s')
        n = k + 1                           # Video kürzer als angegeben
        K, S, B = K[:n], S[:n], B[:n]
        sichern(n, n)
    return K, S, B
