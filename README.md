# stantioo Laufanalyse

Aus einem Laufvideo wird ein Laufbericht: Aufsetzpunkt, Unterschenkel, Knie, Schrittfrequenz, Bodenkontakt, Laufprofil, Vergleich mit
Elite-Läufern und ein Plan für sechs Wochen, der zum Befund passt. Dasselbe Video ergibt immer dieselben Zahlen.

**Du willst nur deine Analyse?** Alles dafür steht in [PROMPT.md](PROMPT.md).

## Selbst starten

```
bash start.sh --name Anna --groesse 172 --seite 10,5=lauf1.mp4 --seite 12=lauf2.mov --hinten 12=hinten.mp4 --out bericht.html
```

Tempo in km/h oder als Pace (`5:40`), oder ganz weglassen: Dann wird es mit der Körpergröße aus dem Video bestimmt, auf etwa 10 % genau. Videos als `.mp4`, `.mov` oder `.zip`. Bricht der Aufruf ab, macht derselbe Befehl dort weiter.

## Wie gemessen wird

1. `pose.py`: 26 Körperpunkte je Bild, normal und gespiegelt. Verfolgt wird nur die Hauptperson.
2. `analyze.py`: Beine auseinanderhalten, Ausreißer ersetzen, Aufsetzen und Abheben finden. Der Fuß hat Bodenkontakt, sobald er sich mit dem
   Boden mitbewegt. Daraus kommt auch der Maßstab: Im Kontakt wandert der Fuß genau mit Lauftempo nach hinten.
3. `rear.py`: Abstand der Füße zur Körpermitte und Knieachse von hinten.
4. `report.py` und `template/`: baut die HTML-Datei, alles in einer Datei, ohne Verbindung nach außen.

**Genauigkeit (geschätzt):** Frequenz ±1 pro Minute, Bodenkontakt ±20 ms, Winkel ±3 bis 5°, Abstände ±3 cm. Ein Bild früher oder später sind
bei 12 km/h rund 5 cm, deshalb zählt der Median über alle Schritte. Kein Medizinprodukt, keine Diagnose.

## Tests

`python3 -m unittest` prüft die Messung an einer berechneten Figur mit bekannten Werten: verschiedene Tempi, beide Richtungen, bewegte Kamera.

## Fremde Bestandteile

RTMPose-m (Halpe26) und YOLOX-tiny aus MMPose von OpenMMLab, Apache 2.0. Schriften Archivo, Geist und Geist Mono, SIL Open Font License 1.1.
Elite-Vergleichswerte aus MotionMetrix-Laufanalysen, Studien mit PubMed-Nummer im Bericht.
