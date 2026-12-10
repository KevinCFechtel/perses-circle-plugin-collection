# CirclePanels

CirclePanels ist eine Sammlung kompakter, responsiver Panels für Perses. Sie richtet sich an Monitoring-Dashboards, auf denen viele Kennzahlen und Zustände auch auf einem Smartphone schnell erfassbar sein sollen. Alle fünf Panels werden als ein gemeinsames Plugin-Modul installiert und können neben den offiziellen Perses-Panels verwendet werden.

| Panel | Geeignet für | Darstellung |
|---|---|---|
| **CircleTrend** | Traffic, Ressourcen, Latenzen | Gemeinsames Zeitdiagramm, getrennte Sparklines oder eine Liste mit Verlauf pro Serie |
| **CircleStat** | Router-, Host- und Dienstübersichten | Kennzahlen, Label-Texte, Status, Fortschrittsbalken und Sparklines in einer Karte |
| **CircleBars** | Geräte-, Domain- und Container-Ranglisten | Horizontale Balken mit direkt zugeordnetem Wert |
| **CircleTimeline** | Erreichbarkeit, Handshake-Alter und Healthchecks | Kompakte Status-Historie mit Datenlücken und optionaler Verfügbarkeit |
| **CircleTable** | Inventar über mehrere Hosts | Desktop-Tabelle und mobile Liste mit Suche, Filtern und Join über Labels |

## Kompatibilität und Architektur

Zielplattform ist **Perses 0.55.1**. Dazu passen `@perses-dev/plugin-system` und `@perses-dev/components` in Version **0.55.1**, `@perses-dev/spec` in Version **0.3.0** und React **18.3**. Die CUE-Schemas verwenden `perses/shared/cue` **0.55.1**. Andere Perses-Versionen sind noch nicht verifiziert.

Das Repository verwendet die von `percli plugin generate` erzeugte Modulstruktur: `package.json` registriert die fünf Panels, [Rsbuild](rsbuild.config.ts) exportiert sie über Module Federation, und [CUE](schemas/) prüft ihre Konfiguration. Jedes Panel hat ein TypeScript-Datenmodell und einen visuellen Einstellungseditor. Daten kommen aus dem Perses Query-Kontext; Variablen, Dashboard-Zeitraum, Datenquellenproxy und automatische Aktualisierung bleiben bei Perses. SVG rendert die Diagramme, CSS Grid und Flexbox das Layout. Das Modul braucht keinen eigenen Backend-Service und lädt keine externen Skripte oder Fonts.

| Pfad | Inhalt |
|---|---|
| [`src/panels/`](src/panels/) | Panelregistrierungen, Komponenten, Editoren und spezifische Datenverarbeitung |
| [`src/hooks/`](src/hooks/) und [`src/utils/`](src/utils/) | Query-Ergebnisse, Serienidentität, Formatierung, Berechnungen und Darstellungslogik |
| [`src/components/`](src/components/) und [`src/theme/`](src/theme/) | Gemeinsame Anzeige, Editorfelder und Styles |
| [`schemas/`](schemas/) und [`cue.mod/`](cue.mod/) | CUE-Modelle und Modulabhängigkeiten |
| [`examples/`](examples/) | Importierbare Dashboard-Ressourcen |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Unit-Tests, Build und Release-Assets |

## Installation und Aktualisierung

1. Das gemeinsame Archiv `CirclePanels-0.1.0.tar.gz` aus dem passenden GitHub Release beziehen oder mit `percli plugin build` erstellen. Wenn die Release-Prüfsumme vorliegt, aus dem Verzeichnis mit beiden Dateien prüfen:

   ```sh
   sha256sum -c CirclePanels-0.1.0.tar.gz.sha256     # Linux
   shasum -a 256 -c CirclePanels-0.1.0.tar.gz.sha256  # macOS
   ```

2. Das Archiv unverändert in ein Verzeichnis legen, das der Perses-Server lesen kann. `plugin.archive_paths` enthält **Verzeichnisse**, keine Dateinamen. Vorhandene Archivpfade beibehalten, damit die offiziellen Module weiterhin verfügbar sind. Beispiel für eine Container-Installation:

   ```yaml
   plugin:
     archive_paths:
       - /etc/perses/plugins-archive
       - /etc/perses/circlepanels-archive
   ```

   Das zusätzliche Verzeichnis lässt sich in den bestehenden Container einbinden. Ein eigenes Perses-Image ist nicht erforderlich. Falls `plugin.enabled` gesetzt ist, `CirclePanels` in die bestehende Auswahl aufnehmen.

3. Perses neu starten. Der Server entpackt die Archive in seinen konfigurierten Plugin-Pfad. In der Panelauswahl nach `Circle` suchen, einen Paneltyp auswählen und im normalen Perses Query Editor eine Abfrage hinzufügen. Im Tab **Settings** stehen die spezifischen Einstellungen.

**Update:** Ein neues, jeweils anders versioniertes Archiv in den Archivpfad legen und Perses neu starten. Falls ein Dashboard über `spec.plugin.metadata.version` eine konkrete Plugin-Version referenziert, die Referenz gezielt aktualisieren, wenn es die neue Version verwenden soll. Das bisherige Archiv für einen möglichen Rückwechsel aufbewahren. Vor dem Ausräumen älterer Versionen prüfen, welche Dashboards diese noch referenzieren und ob im Plugin-Pfad bereits entpackte Kopien liegen.

## Beispiel-Dashboards

Alle drei Beispiele nutzen synthetisches PromQL wie `vector()`, `time()` und `label_replace()`. Sie benötigen eine funktionierende **Standard-Prometheus-Datenquelle im Zielprojekt**, aber keine vorhandenen Metriken und keine Exporter. Die Dateien referenzieren standardmäßig das Projekt `circlepanels-demo`; für ein anderes Zielprojekt die Projektzuordnung und internen Beispiellinks entsprechend anpassen.

| Dashboard | Inhalt |
|---|---|
| [CirclePanels Demo](examples/circlepanels-demo.json) | Drei Trendmodi, eine Routerkarte mit unterschiedlichen Einheiten und Label-Texten, lange Balkenbeschriftungen, Statussegmente mit Datenlücken und ein Container-Join über mehrere Hosts |
| [Network Monitoring](examples/network-monitoring.json) | Router, Internettraffic, CPU/RAM, RX/TX, Geräte, WireGuard, TLS-Restlaufzeit, Erreichbarkeit, Ping und AdGuard-Kennzahlen |
| [Server & Container Monitoring](examples/server-containers.json) | Hoststatus, CPU/RAM/Disk, Systemdienste, Containerstatus und -updates sowie CPU-, RAM- und Health-Verläufe |

Import per CLI nach Anmeldung am gewünschten Perses-Server:

```sh
percli apply --create-project -d examples
```

`--create-project` benötigt die entsprechende Berechtigung und ist bei einem vorhandenen Projekt nicht erforderlich. Die Beispiele können auch einzeln mit `percli apply -f examples/circlepanels-demo.json` importiert werden. Die Dashboard-Dateien werden mit `node scripts/generate-examples.mjs` aus der gemeinsamen Vorlage erzeugt.

Das Netzwerkbeispiel ist neu erstellt; im Ausgangsrepository gab es kein umzubauendes Dashboard. Das Serverbeispiel setzt kein produktiv verfügbares Beszel-Exporterschema voraus. Für den späteren produktiven Einsatz die synthetischen PromQL-Ausdrücke durch die tatsächlichen Metriken ersetzen und die Join-Labels beibehalten oder anpassen.

## Konfiguration

### Gemeinsame Optionen

- **Query und Serie:** Die gespeicherte `query` ist nullbasiert. Der Editor zeigt die natürliche Nummerierung ab 1. `series`-Regeln können eine ganze Abfrage oder Serien mit genau passenden Labelwerten adressieren; mehrere `match`-Bedingungen gelten gemeinsam. Panelspezifische Standardwerte werden zuerst angewendet, danach Query-Regeln, dann spezifische Serienregeln. Innerhalb derselben Ebene gewinnt bei einem Konflikt die spätere Regel. Nach einer Änderung der Query-Reihenfolge die Zuordnungen prüfen.
- **Name und Farbe:** Anzeigenamen kommen aus der Datasource oder aus einem eigenen Namen mit `{{label}}`, etwa `{{instance}} · RX`. Farben können als `#RGB` oder `#RRGGBB` gesetzt werden. Namen sind Anzeige, keine Identität. Serien mit gleichem Namen und unterschiedlichen Labels bleiben getrennt.
- **Einheiten und Berechnungen:** `format` nutzt Perses-Einheiten und Dezimalstellen. Rohwerte werden dadurch nicht umgerechnet, bevor sie in Schwellenwertregeln oder feste Skalen eingehen. Berechnungen sind `last`, `last-number`, `min`, `max`, `mean` und `sum`; der Standard ist `last-number`, sofern das Panel keine spezifischere Semantik hat. `sum` addiert die verfügbaren Stichproben und integriert keine Rate über die Zeit.
- **Mappings und Schwellenwerte:** Das erste typgenau passende `mappings`-Element hat Vorrang. Ein Mapping kann Text und/oder einen Zustand setzen. Ohne Mapping greift der höchste `thresholds`-Eintrag, dessen Grenze erreicht oder überschritten ist. Zustände: `ok`, `warning`, `critical`, `unknown`, `noData`.
- **Links:** CircleStat und CircleTable unterstützen absolute HTTP(S)-URLs und Pfade relativ zum Ursprung (`/projects/...`). `{{label}}` in Pfad oder Query-Parameter wird URL-kodiert; Labels können den Host nicht ersetzen. Ungültige Templates oder fehlende Werte führen zu einer Anzeige ohne Link.

### CircleTrend

**Combined** kombiniert Serien mit derselben konfigurierten Rohwerteinheit und demselben Einheitenlabel. Unterschiedliche Formate ergeben getrennte Diagramme. **Separate** zeigt ein responsives Raster mit einem Verlauf je Kennzahl, **Series list** einen Verlauf je Zeile. `sharedScale` ermöglicht in den beiden zuletzt genannten Modi eine gemeinsame Skala pro Einheit.

`style` bestimmt Linie, Fläche oder Sparkline. `showX`, `showY`, `showStats` und `showThresholds` ergänzen Zeit- bzw. Grenzwerte, Minimum/Maximum/Durchschnitt und Schwellenwertlinien. `min` und `max` sind feste Grenzen in Rohwerteinheiten; Werte außerhalb der Grenzen werden am Rand dargestellt. Konstante Reihen bekommen im Automatikmodus einen sichtbaren Wertebereich.

**Downsampling:** Die Plotbreite bestimmt die Zahl der Zeit-Buckets (ein Bucket pro vier Pixel, höchstens 800). Je Bucket bleiben der erste und letzte Messpunkt sowie das Minimum und Maximum in zeitlicher Reihenfolge erhalten. `null`, nicht endliche Werte und ein Abstand von mehr als 1,5 bekannten Query-Schritten unterbrechen die Linie. Ohne bekannte Schrittweite sind nur explizite Lücken erkennbar. `connectGaps` kann das Verbinden ausdrücklich erlauben. Die Kennzahlen und die Skalierung verwenden die ursprünglichen Abfragedaten. Bereits durch das Query-Intervall übersehene Spitzen kann der Plot nicht wiederherstellen.

### CircleStat

Ohne `items` erscheint eine Kennzahl pro Serie. Explizite Einträge können dieselbe Query mehrfach mit verschiedenen Berechnungen oder Label-Filtern verwenden. Ein `valueLabel` wie `version` zeigt ausschließlich den Labeltext einer Info-Metrik; ein fehlendes Label ergibt **Unknown**. `header` platziert zum Beispiel den Hoststatus oberhalb der Kennzahlen im Panelinhalt. `group`, `icon`, `progressMax`, `sparkline` und `link` sind optional.

Layouts: `single`, `horizontal`, `vertical`, `grid`, `key-value` und `grouped`. Das Grid berechnet die Spalten automatisch; mit `columns` kann eine Zielzahl angegeben werden, die bei geringer Breite reduziert wird. Eine Sparkline und Berechnungen über mehrere Stichproben benötigen eine Range Query; für einen reinen Zustandswert reicht in der Regel eine Instant Query.

### CircleBars

`sort` bestimmt die Reihenfolge, `top` begrenzt die gezeigten Reihen **pro Einheit**. Bei `scale: auto` ist der größte dargestellte positive Wert die obere Grenze, sofern kein `max` gesetzt ist. Negative Werte erhalten Platz auf der anderen Seite der Nulllinie. Ein echter Nullwert bekommt den Textwert, aber keinen gefüllten Balken. `percent100` und `percent1` verwenden eine feste Skala von 0 bis 100 bzw. von 0 bis 1. Die Prozent-Skala muss zur Einheit der Rohdaten passen. Werte außerhalb der Skala werden im Balken begrenzt; der Text zeigt den formatierten Rohwert.

### CircleTimeline

Ohne eigene Regeln bedeutet `1` **OK**, `0` **Critical**, alles andere **Unknown**. Bei eigenen Schwellenwerten oder Mappings kann `baseState` den Zustand für unbehandelte Werte festlegen. Beispiel WireGuard:

```json
{
  "baseState": "unknown",
  "thresholds": [
    { "value": 0, "state": "ok" },
    { "value": 180, "state": "warning" },
    { "value": 300, "state": "critical" }
  ],
  "showAvailability": true
}
```

Pro sichtbarem Zeitsegment gewinnt unter den erfassten Zuständen die Priorität **Critical → Warning → No data → Unknown → OK**. Ganz unbeobachtete Segmente erscheinen als **No data**; gemischte Segmente mit unbeobachteten Anteilen erhalten eine Schraffur, auch wenn dort ein kritischer Zustand Vorrang hat. Pro Sample wird höchstens ein Query-Schritt als abgedeckt gewertet, zentriert um seinen Zeitstempel und ohne Überschneidungen. `sampleSeconds` erlaubt einen expliziten Schritt, wenn die Datenquelle keinen geeigneten Schritt liefert.

**OK of range** ist der klassifizierte OK-Zeitanteil am gesamten gewählten Zeitfenster. **Coverage** zählt nur die als OK, Warning oder Critical klassifizierte Dauer. Unklassifizierte und fehlende Zeit zählt weder als OK noch als nachgewiesener Ausfall. Ohne klassifizierbare Dauer wird keine Verfügbarkeit behauptet.

### CircleTable

`columns` legt Reihenfolge, Titel und Quelle (`name`, `label`, `value` oder `json`) fest. Für numerische Spalten lassen sich Berechnung, Format und Mappings definieren. `filter: true` aktiviert einen Spaltenfilter, zum Beispiel für Host, Status oder Update-Status. Die Suche arbeitet über sichtbare Anzeigewerte und Labels. Sortiert wird numerisch, wenn beide Rohwerte Zahlen sind; fehlende Werte stehen zuletzt. `sort` speichert die Standardsortierung nach Spalten-ID. `summary` zählt alle Zeilen sowie Zeilen mit `critical` in einer Spalte mit `summary: health` und `warning` in einer Spalte mit `summary: update`.

**Join:** Mit `joinKeys: ["system", "container"]` bilden alle Schlüssel zusammen die Zeilenidentität. Zwei gleichnamige Container auf verschiedenen Hosts bleiben getrennt. Datensätze mit unvollständigem Schlüssel werden einzeln angezeigt und als nicht verbunden gezählt. Wenn eine Spalte auf mehrere Datensätze passt, gewinnt nur ein eindeutig jüngster Datensatz mit vergleichbaren Zeitstempeln. Bei Gleichstand oder nicht vergleichbaren Zeitstempeln erscheint **Unknown**. Ohne Query-Auswahl werden Labelspalten aus widerspruchsfreien Labelwerten der Zeile gebildet. Bei Wertspalten aus mehreren Queries die Quelle über `query` festlegen. `maxSkewSeconds` markiert zeitstempelbehaftete Werte als veraltet, wenn sie zu weit hinter dem jüngsten Datensatz der Zeile liegen.

**JSON:** Perses 0.55.1 kann mit dem offiziellen JSON-Modul `JsonQuery`-Ergebnisse liefern. CircleTable akzeptiert ein Objekt, ein Array aus Objekten oder über `jsonRowsKey` das Feld eines obersten Objekts. Spalten lesen einzelne Strings, endliche Zahlen und Booleans aus obersten Eigenschaften. Verschachtelte Objekte und Arrays sind keine Zellen; bei Bedarf die Struktur im offiziellen Query-Plugin vorab aufbereiten. `jsonTimestampKey` kann Unix-Millisekunden oder ISO-8601-Zeitangaben mit Zeitzone liefern. Momentaufnahmen ohne Zeitstempel werden beim Wechsel zu einem historischen Dashboard-Zeitraum nicht automatisch zu historischen Daten.

**Beszel-Registry-Checks:** `false` bzw. `0` sollte nur dann **Up to date** bedeuten, wenn der Datenlieferant den erfolgreichen Registry-Check zuverlässig bestätigt. Sonst einen neutralen Text wie **No update reported** auf **Unknown** abbilden. Die Beispiele verwenden diese neutrale Zuordnung. Fehlende Updates oder Healthchecks werden nicht durch `0` bzw. einen gesunden Zustand ersetzt.

## Darstellung auf kleinen Panels und Touch-Verhalten

Die folgenden Abmessungen sind Startwerte für den Panelinhalt, einschließlich der Controls eines Panels, aber ohne Perses-Header. Der Platzbedarf wächst mit der Zahl der Serien, Spalten und angezeigten Details.

| Panel | Empfohlene Breite | Empfohlene Höhe |
|---|---:|---:|
| CircleTrend Combined | 280–450 px | 150–230 px |
| CircleTrend Separate / Series list | ab 280 px | 180–320 px für 2–4 Serien |
| CircleStat | 280–450 px | 120–240 px für 3–6 Kennzahlen |
| CircleBars | ab 280 px | 160–240 px für 4–6 Balken |
| CircleTimeline | ab 280 px | 150–250 px für 3–5 Zustandszeilen |
| CircleTable | ab 280 px; Tabelle ab ca. 570 px nutzbarer Inhaltsbreite | 300–430 px für Controls und erste Zeilen |

Panels passen sich an ihre **eigene** Breite an. Lange Labels und Werte umbrechen, Kennzahlen können in die nächste Zeile wechseln. Bei zu geringer Höhe scrollt der Inhalt vertikal innerhalb des Panels; das Dashboard-Grid muss die äußere Höhe nicht anpassen. CirclePanels übernimmt den Light-/Dark-Mode von Perses. Normale Zahlen haben eine neutrale Textfarbe, Zustände werden zusätzlich mit Text oder Symbolen gekennzeichnet.

Diagramme und Balken sind passiv: kein Brush-, Drag- oder Wheel-Zoom, keine Pointer Capture und keine Änderung des globalen Dashboard-Zeitraums durch das Panel. `touch-action: pan-y pinch-zoom` erlaubt vertikales Wischen und Browser-Pinch-Zoom. Links sind native Links und sollen nur durch bewusstes Antippen aktiviert werden. **Das übergeordnete Grid muss die Gesten ebenfalls zulassen.** Das offizielle Perses-0.55.1-Release verwendet Snapgrid 0.10.0; die vom Projekt vorausgesetzte Korrektur des Grid-Verhaltens stammt aus 0.11.0. Das Verhalten in der Zielinstallation muss deshalb separat geprüft werden.

Für den manuellen Abnahmetest das Demo-Dashboard bei **280, 320, 360 und 400 CSS-Pixeln Panelbreite** sowie auf Desktop öffnen. Auf überlaufende Werte und Achsenlabels achten und im Light-/Dark-Mode über Trendfläche, Balken, Statussegmente, Legende und Links wischen. Den Dashboard-Zeitraum vor und nach den Gesten vergleichen und prüfen, dass beim Scrollen kein Link geöffnet wird. Außerdem Panel hinzufügen, Query und Optionen bearbeiten, speichern und das Dashboard neu laden.

## Entwicklung, Prüfungen und Veröffentlichung

Die dokumentierte Entwicklungsumgebung ist **Node.js 24.16.0** ([`.nvmrc`](.nvmrc)), **npm 11.17.0**, **percli 0.55.1** und **CUE 0.17.1** als CI-Version. Der lokale Archivbau war mit CUE 0.18.0 erfolgreich. Mit vorhandenen Werkzeugen aus dem Repository-Stamm ausführen:

```sh
npm ci
./node_modules/.bin/oxlint src
npm run type-check
npm test -- --no-passWithNoTests
cue mod tidy
percli plugin lint
percli plugin build
tar -tzf CirclePanels-0.1.0.tar.gz
```

`npm run build` allein erzeugt die Frontend-Dateien in `dist/`. `percli plugin build` bündelt den offiziellen Build mit Plugin-Manifest und CUE-Schemas in das installierbare Archiv. Bei Fehlern zuerst Node.js, npm, percli und CUE gegen die dokumentierten Versionen prüfen. `cue mod tidy` vor dem Build ausführen, wenn die CUE-Modulabhängigkeiten fehlen oder sich geändert haben. `npm run format:check` steht als lokale Formatierungsprüfung zur Verfügung.

Die [CI-Pipeline](.github/workflows/ci.yml) installiert auf GitHub aus dem Lockfile, führt Lint, Type Check und Vitest aus, validiert die CUE-Schemas und prüft das gebaute Archiv auf fünf registrierte Plugins. Browser- und Touch-Tests sind manuelle Abnahmetests. Bei einem bereits veröffentlichten GitHub Release mit passendem Tag (`v` plus die Version in `package.json`) veröffentlicht die Pipeline Archiv und SHA256-Datei, sobald alle Prüfungen erfolgreich sind.

**Verifizierter Stand:** Der lokale Archivbau war erfolgreich; das Archiv enthält die fünf Federation-Exporte und die zugehörigen CUE-Schemas. Eine lokale Instanz von Perses 0.55.1 akzeptierte das Archiv und alle drei Beispiel-Dashboards. Die 16 Unit-Tests sind angelegt; ihr Ergebnis ist erst mit einem ausgeführten Testlauf bestätigt. Browser-/Touch-Abnahme, produktive Datasources, zusätzliche Perses-Versionen und Screenshots sind noch offen.

## Datenqualität und Grenzen

- Perses zeigt initiales Laden und vollständige Query-Fehler im Panelrahmen. CirclePanels kann bei weiterhin verfügbaren Ergebnissen Teil- oder Altzustände kennzeichnen. Ein Ausfall wird nicht als Nullwert oder gesunder Status behandelt.
- Die Aktualität von Zeitreihen wird am Ende der ausgewählten Zeitspanne beurteilt; die Prometheus-Schrittausrichtung wird berücksichtigt. Standard sind 1,5 bekannte Query-Schritte, alternativ `staleAfterSeconds`. Ohne verlässliche Zeitinformationen ist keine allgemeine Stale-Erkennung möglich. Prometheus-Abfragezeitstempel sind keine Garantie für das Alter des zugrunde liegenden Scrapes. Bei Bedarf das Alter fachlich in PromQL abfragen oder den Beobachtungszeitstempel aus JSON nutzen.
- Historische Zeitreihen zeigen den letzten Messwert **im gewählten Bereich**, keinen als „live“ ausgewiesenen Wert. Weder Downsampling noch Zustandsaggregation kann zwischen zwei Query-Auswertungen übersehene Ereignisse rekonstruieren.
- Die Darstellung verwendet moderne Browserfunktionen wie Container Queries und `Map.groupBy`. Verbindliche browserübergreifende Kompatibilität setzt die manuelle Abnahme voraus.

Projektregeln für neue Panels und Änderungen stehen in [`AGENTS.md`](AGENTS.md). Lizenz: [Apache 2.0](LICENSE).
