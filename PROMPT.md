# Deine Laufanalyse mit Claude

1. **Filmen:** genau von der Seite, Handy auf Hüfthöhe, ganzer Körper im Bild. 10 Sekunden reichen, in HD mit 60 Bildern pro Sekunde. Keine Zeitlupe, kein 4K.
2. **In Claude** (App oder Browser, kostenlos reicht) das Video anhängen und diesen Text dazu senden:

```
Mach meine Laufanalyse aus dem Video, das ich angehängt habe.

Vorname:
Größe in cm:
Ziel (schneller, länger, lockerer oder Anfänger):
Läufe pro Woche:

Fehlt oben etwas, frag mich kurz danach.

Schreib mir ganz am Anfang, noch vor jedem anderen Schritt, diesen Hinweis und mach dann gleich weiter: „Schau kurz, ob in deinen Claude-Einstellungen unter Funktionen (englisch: Capabilities) der Schalter ‚Allow network egress‘ an ist. Ohne ihn kann ich das Messprogramm nicht laden.“

Lade dann mit `git clone --depth 1 https://github.com/stantioo/laufanalyse /tmp/laufanalyse` das Messprogramm in deine Code-Umgebung, lies `/tmp/laufanalyse/ANLEITUNG.md` und mach es genau so. Am Ende will ich den fertigen Bericht als Datei.

Klappt das Laden nicht (zum Beispiel „Could not resolve host“), dann ist dieser Schalter aus. Schlag keinen anderen Weg vor und mach keine eigene Analyse, sondern zeig mir beide Wege:
Deutsch: Seitenmenü öffnen, auf Zahnrad, Initialen oder Profilbild tippen, Einstellungen, Funktionen, „Allow network egress“ einschalten.
Englisch: Open the side menu, tap the gear, your initials or photo, Settings, Capabilities, turn on “Allow network egress”.
Sag dazu, dass der Schalter auch „Use the internet while making files“ heißen kann und dass ich danach Video und Prompt in einem neuen Chat noch einmal schicken soll.
```

Claude hat kein Internet oder kommt nicht an GitHub? Dann in Claude unter Einstellungen, Funktionen (englisch: Settings, Capabilities) den
Schalter „Allow network egress“ einschalten. Er kann auch „Use the internet while making files“ heißen. Danach Video und Prompt in einem neuen
Chat noch einmal schicken.

Claude nimmt das Video nicht an? Dann in Claude unter Einstellungen, Funktionen „Codeausführung und Dateierstellung“ einschalten. Normalerweise
ist das schon an. Größer als 30 MB darf das Video nicht sein.

Mehrere Tempi? Einfach je Tempo ein Video anhängen, bis zu drei.
