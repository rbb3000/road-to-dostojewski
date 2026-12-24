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
- Zuordnung nur für Buch I, Kapitel 1; russische Absatzfolge ist maßgeblich
- Zwölf Einstiegssitzungen
- Ansichten Heute, Roman, Wiederholen, Figuren, Fortschritt

Umschrift erscheint nur auf Abruf. Lerntexte sind als Lerntext gekennzeichnet.
