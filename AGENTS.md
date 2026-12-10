# CirclePanels: Regeln für Änderungen im Repository

Diese Regeln gelten für das gesamte Repository. CirclePanels besteht aus fünf kompakten, passiven Monitoring-Panels in einem gemeinsamen Perses-Modul. Änderungen sollen Kennzahlen leichter erfassbar machen und die Bedienbarkeit bei kleinen Panelbreiten erhalten.

## Mobile-first und Designsystem

- Prüfe Änderungen gedanklich zuerst bei **280–450 CSS-Pixeln Panelbreite**. Verwende die Breite des Panels, nicht die Breite des Browserfensters. Nutze CSS Grid, Flexbox und Container Queries. Lange Zahlen, Einheiten und Labels müssen lesbar bleiben und bei Bedarf umbrechen.
- Perses bestimmt die äußere Panelgröße. Verwende den gemeinsamen Panelrahmen mit vertikalem Überlauf; verlasse dich nicht auf automatische Höhenanpassung. Vermeide horizontalen Überlauf, verschachtelte Karten, übergroße Einzelwerte, redundante Legenden und dicht beschriftete Achsen.
- Verwende die gemeinsamen Komponenten in `src/components/` und die Panel-Tokens in `src/theme/panels.css`. Übernimm den Perses Light-/Dark-Mode. Zahlen sind neutral; Grün steht für gesund, Orange für Warnungen oder Updates, Rot für kritische Zustände und Grau für Unbekannt, fehlende oder veraltete Daten. Datenreihen erhalten unterscheidbare Farben. Statusinformationen benötigen Text oder Symbole zusätzlich zur Farbe.
- Neue Charts sind native SVG-Darstellungen. Begrenze DOM und Pfadgröße anhand der verfügbaren Breite. Keine neue Chart-Bibliothek, dauerhafte Animation oder einzelne SVG-Knoten für jeden Rohmesspunkt.

## Passive Diagramme und Touch-Gesten

- Vertikales Scrollen muss auch über Diagrammen, Balken und Legenden möglich sein. Erhalte `touch-action: pan-y pinch-zoom` in den betroffenen Bereichen und Browser-Pinch-Zoom. Ein Panel kann blockierende Gestenregeln eines übergeordneten Perses-Grids nicht aufheben.
- Implementiere keinen Brush-, Drag- oder Wheel-Zoom, keine Pointer Capture und keine Zeitbereichsauswahl per Ziehen. Verwende keine Touch-/Pointer-Handler oder `preventDefault()` für normales Scrollen. Ändere den globalen Dashboard-Zeitraum nicht aus der Visualisierung.
- Links und optionale Details brauchen eine bewusste Aktivierung per Tap, Klick oder Tastatur. Verwende native Links oder Buttons und sichtbaren Tastaturfokus. Scrollen darf keine Aktivierung auslösen.

## Daten und Konfiguration

- Zielplattform ist Perses 0.55.1. Nutze den offiziellen Query-Kontext, die Zeitbereichs- und Theme-Integration sowie die SDK-Funktionen für Einheiten und Berechnungen. Datenzugriff, Dashboard-Variablen, Refresh und Proxy bleiben in Perses. Keine direkten Datasource-Requests, Polling-Intervalle oder Hintergrundservices hinzufügen.
- Nutze `src/hooks/usePanelData.ts` und die gemeinsamen Daten- und Anzeigehelfer in `src/utils/`. Query-Indizes entsprechen der konfigurierten Reihenfolge; leere oder fehlgeschlagene Ergebnisse verändern sie nicht. Verwende Label-Schlüssel und -Werte als Teil der Serienidentität. Anzeigenamen, Kürzungen und Sortierreihenfolgen sind keine Identitäten.
- Halte `0`, fehlende Messpunkte, Query-Fehler, unbekannte Zustände und veraltete Daten auseinander. Stelle `NaN` oder unendliche Werte nicht dar. Bewerte das Alter gegen das ausgewählte Zeitfenster. Gib bei fehlender Abdeckung keine Verfügbarkeit vor.
- Visuelle Reduktion muss Spitzen, kritische Zustände und Datenlücken erhalten. Kennzahlen werden aus den vollständigen Abfragedaten berechnet. Ändere bei Arbeiten an CircleTable weder Join- noch Konfliktverhalten versehentlich; fehlende Status- oder Registry-Daten sind kein gesunder Zustand.
- Änderungen an Optionen synchron in TypeScript, CUE, visuellen Editoren, Beispielen und Dokumentation umsetzen. Behalte bestehende Felder und sinnvolle Defaults bei, sofern die Aufgabe sie nicht bewusst ändert. Neue Panels im selben Modul registrieren: `package.json`, Federation-Exporte in `rsbuild.config.ts`, Panel-Exports und CUE-Schemas gehören zusammen.
- Stelle Labels und JSON-Werte als Text dar. Keine unkontrollierten HTML-Inhalte oder Ausführung von Benutzercode. Verwende die gemeinsamen Linkfunktionen für kodierte Vorlagen und erlaubte URL-Schemata. Keine Zugangsdaten, externen Skripte, Fonts oder Icon-CDNs in Plugins oder Beispielen.

## Tests, Werkzeuge und Veröffentlichungen

- Browser-, Touch- und Perses-Integrationstests führt der Eigentümer selbst durch. Keine Browser oder Testserver dafür herunterladen, installieren oder starten. Dokumentiere bei relevanten UI-Änderungen die manuell zu prüfenden Fälle, insbesondere für 280, 320, 360 und 400 px, Light-/Dark-Mode und Scroll-Gesten.
- Lokale Downloads, Installationen (einschließlich Paketmanager- und Browser-Caches) oder das Starten zusätzlicher Dienste brauchen vorher eine ausdrückliche Freigabe. Verwende bereits vorhandene Werkzeuge. Für automatische Codeprüfungen dienen die Unit-Tests und der bestehende GitHub-Workflow. Stelle nicht ausgeführte Prüfungen nicht als bestanden dar.
- Installierbare Archive werden ausschließlich mit `percli plugin build` erzeugt. GitHub Actions auf vollständige Commit-SHAs pinnen. Pull Requests ohne Schreibberechtigungen und ohne Secrets prüfen. Assets nur nach erfolgreich abgeschlossenen Prüfungen an ein bereits veröffentlichtes, passendes Release hängen. Keinen Tag und keinen Commit auf dem Hauptbranch automatisch erstellen.
