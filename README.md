# road-to-dostojewski

Deutschsprachige Lese-App für die Brüder Karamasow. Die russische Ausgabe ist der Originaltext. Die deutsche Ausgabe ist nur Hilfe.

## Start

```bash
npm install
npm run import
npm run dev
```

`npm run import` liest die beiden EPUB-Dateien unverändert und schreibt versionierte Inhalte nach `content/`. Die Sitzungen laden danach ohne erneute Erzeugung.

## Erster Stand

- Import beider Ausgaben mit Bericht über fehlende und doppelte Abschnitte
- Zuordnung aller russischen Absätze von Buch I als Kontext; russische Absatzfolge ist maßgeblich
- Satzlektionen Kapitel für Kapitel durch Buch I. Die kyrillischen Buchstaben gelten als bekannt.
- Jeder russische Absatz von Buch I steht in einer Lektion. Der Originaltext bleibt maßgeblich.
- Ansichten Heute, Roman, Wiederholen, Figuren, Fortschritt
- Bericht über offene Zuordnungen, ungeprüfte Aufgaben und Absätze, die noch in keiner Lektion stehen

Umschrift erscheint nur auf Abruf. Lerntexte sind als Lerntext gekennzeichnet.
