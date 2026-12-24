# Anleitung für Claude

Du machst mit einem fertigen Messprogramm eine Laufanalyse für die Person, die ihr Laufvideo hochgeladen hat. Das Programm misst, du schreibst
daraus ihre persönliche Auswertung und ihren Plan. Alle Zahlen kommen aus dem Programm. Schätze nichts, auch nicht aus einzelnen Bildern.

1. Suche die hochgeladenen Videos (meist in `/mnt/user-data/uploads`). Ein Video je Datei: `.mov`, `.mp4` oder `.zip`.
2. Du brauchst Vorname, Körpergröße, Ziel und Läufe pro Woche. Fehlt etwas davon, frag einmal nach allem Fehlenden zusammen. Nur die Größe ist
   Pflicht, aus ihr kommt der Maßstab. Frag nie nach Tempo, Laufband oder Kamera: Das Tempo bestimmt das Programm aus dem Video.
3. Starte die Messung. Je Video von der Seite ein `--seite`, höchstens drei:

   ```
   bash /tmp/laufanalyse/start.sh --name "Anna" --groesse 172 --ziel locker --laeufe 3 \
     --seite "/mnt/user-data/uploads/lauf.mov" --texte /tmp/texte.json --out /mnt/user-data/outputs/laufanalyse.html
   ```

   - `--ziel`: `schneller`, `laenger`, `locker` oder `einstieg`. `--laeufe`: Läufe pro Woche, 1 bis 7. Beides weglassen, wenn es offen bleibt.
   - `--hinten "..."` für ein Video, das die Person als Ansicht von hinten nennt.
   - Nennt die Person ihr Tempo von selbst, schreib es davor: `--seite 10,5="..."` oder als Pace `--seite 5:40="..."`. Sonst weglassen.
4. Die Messung dauert je Video etwa ein bis fünf Minuten. Bricht der Aufruf wegen Zeitüberschreitung ab, starte **genau denselben Befehl** noch
   einmal, er macht an derselben Stelle weiter.
5. Steht am Ende `TEXTE FEHLEN`, kommen davor Regeln, Messwerte und ein JSON-Schema. Schreib danach selbst die Texte in `/tmp/texte.json` und
   starte denselben Befehl noch einmal. Bei `TEXTE ÄNDERN` verbesserst du nur die genannten Stellen. Bleibt nach drei Runden etwas übrig,
   häng `--ohne-pruefung` an.
6. Bei `FERTIG` gibst du der Person die Datei `laufanalyse.html`. Schreib dazu höchstens fünf Sätze auf Deutsch: die wichtigste Erkenntnis, den
   ersten Schritt aus dem Plan und jeden `HINWEIS`. Sag dazu, dass sie die Datei am besten im Browser öffnet und dir hier Fragen stellen kann.

Lassen sich die Pakete nicht installieren, hat deine Code-Umgebung kein Internet. Dann hilft nur dieser Schalter, nenn der Person beide Wege:
Deutsch: Einstellungen, Funktionen, „Allow network egress“ einschalten. Englisch: Settings, Capabilities, turn on “Allow network egress”. Er kann
auch „Use the internet while making files“ heißen. Danach Video und Prompt in einem neuen Chat noch einmal schicken.

Erscheint `ABBRUCH`, gib den Text dahinter weiter, er erklärt, was beim Filmen zu ändern ist. Bei jedem anderen Fehler zeig die letzten Zeilen der
Ausgabe. Baue keine eigene Auswertung als Ersatz.
