# SodaStream Card

Eine Lovelace-Karte für Home Assistant, die alles rund um den **SodaStream Ultimate** auf einen Blick zeigt:

- **CO₂-Zylinder** als Grafik mit Füllstand und aufsteigenden Bläschen (petrol, unter 30 % orange, unter 10 % rot)
- **Liter heute** groß, dazu Füllungen und Liter der Woche
- Ø Liter pro Tag, **voraussichtliches Leer-Datum** des Zylinders, Tage seit dem Wechsel, Liter gesamt
- **Letzte Füllung** – in den ersten 5 Minuten pulsiert das Symbol („Gerade gesprudelt“)
- Farbbalken für **Größe (S/M/L)** und **Kohlensäure (ohne/wenig/mittel/stark)**
- Knopf **„Zylinder getauscht“** mit Sicherheitsfrage

Nicht enthalten: Geschmack (zu granular für die Messung, siehe unten).

Die Karte passt sich hellen und dunklen Themes an.

## Voraussetzungen

- **SodaStream Ultimate** (Knöpfe S 250 ml / M 500 ml / L 750 ml, Kohlensäure ohne / wenig / mittel / stark).
  Der Ultimate hat keine eigene Schnittstelle – erkannt wird alles über den Stromverbrauch.
- **Shelly-Steckdose mit Leistungsmessung** (z. B. Shelly Plug S / Plus Plug S / Plug S Gen3), eingebunden in Home Assistant
  über die Shelly-Integration. Der SodaStream hängt an dieser Steckdose.
- **Node-RED** (Home-Assistant-App) mit `node-red-contrib-home-assistant-websocket` für die Erkennung – der fertige Flow liegt in
  [`nodered/sodastream-flow.json`](nodered/sodastream-flow.json).
- Die **Helfer** aus der Tabelle unten (Zähler, Datum/Zeit, Text, Knopf) und drei Sensoren für Liter (siehe „Einrichtung“).

> Andere SodaStream-Modelle oder Steckdosen funktionieren nur, wenn man die Grenzwerte im Flow an eigene Messungen anpasst.

## Installation über HACS

1. HACS → Frontend → Menü (⋮) → **Benutzerdefinierte Repositories**
2. `https://github.com/Corezone/SodaUltimate` als Typ **Dashboard** hinzufügen
3. „SodaStream Card“ installieren und den Browser neu laden

## Verwendung

```yaml
type: custom:sodastream-card
```

Die Karte liest die Werte aus Home-Assistant-Entitäten. Ohne Optionen werden diese Namen verwendet – jede lässt sich überschreiben:

| Option | Standard | Bedeutung |
|---|---|---|
| `zylinder` | `sensor.sodastream_zylinder` | Füllstand des CO₂-Zylinders in % |
| `seit_wechsel` | `counter.sodastream_seit_zylinderwechsel` | Portionen mit Kohlensäure seit dem Wechsel |
| `portionen_max` | `240` | Portionen pro Zylinder (für die Leer-Prognose) |
| `wechsel_am` | `input_datetime.sodastream_zylinder_getauscht_am` | Datum des letzten Wechsels |
| `wechsel_knopf` | `input_button.sodastream_zylinder_getauscht` | Knopf „Zylinder getauscht“ |
| `heute` | `sensor.sodastream_liter_heute` | Liter heute |
| `fuellungen_heute` | `sensor.sodastream_fullungen_heute` | Füllungen heute |
| `woche` | `sensor.sodastream_liter_woche` | Liter diese Woche |
| `gesamt` | `sensor.sodastream_liter_gesamt` | Liter gesamt |
| `letzte` | `input_text.sodastream_letzter_vorgang` | Text der letzten Füllung |
| `letzte_zeit` | `input_datetime.sodastream_letzte_fullung` | Zeitpunkt der letzten Füllung |
| `s` / `m` / `l` | `counter.sodastream_s_250_ml` … | Zähler je Größe |
| `ohne` / `wenig` / `mittel` / `stark` | `counter.sodastream_ohne_kohlensaure` … | Zähler je Kohlensäure-Stufe |
| `dashboard` | `/dashboard-sodastream/sodastream` | Ziel beim Antippen des Kopfs |

Beispiel mit eigenen Entitäten:

```yaml
type: custom:sodastream-card
zylinder: sensor.mein_co2_zylinder
portionen_max: 200
dashboard: /lovelace/kueche
```

## Einrichtung der Erkennung (Shelly + Node-RED)

Die Karte zeigt nur an – gezählt wird vom Node-RED-Flow. So sieht ein SodaStream Ultimate an der Shelly-Steckdose aus
(Messwert ca. alle 6 s):

| Phase | Leistung | Bedeutung |
|---|---|---|
| Ruhe | 0 – 0,6 W | Standby |
| Wasserpumpe | ≈ 15 W | ein kurzer Ausschlag je **250-ml-Portion** → S = 1, M = 2, L = 3 |
| direkt danach | 5 – 6 W | **Kohlensäure**-Ventil (ohne Kohlensäure nur 2,6 – 3,9 W) |
| Nachlauf | ≈ 3 W, dann ≈ 1,5 W | ca. 10 Minuten, danach Ruhe – wird ignoriert |

Eine Füllung gilt als beendet, wenn 40 s lang keine Pumpe mehr läuft. Die Stufe wenig / mittel / stark ergibt sich aus Höhe und
Dauer des Kohlensäure-Werts. *wenig* ist gut erkennbar, *mittel* und *stark* liegen nahe beieinander.

Im 6-s-Raster wird die Kohlensäure-Spitze oft verpasst – auch eine *starke* Füllung zeigt dann nur 3 – 4,7 W und sähe aus wie
„ohne Kohlensäure“. Ohne klare Spitze (unter 4,8 W) zählt der Flow die Füllung deshalb als **Standardstufe** aus dem Helfer
`input_select.sodastream_standardstufe` (Optionen `ohne Kohlensäure`, `wenig`, `mittel`, `stark`; fehlt der Helfer: *stark*).
Am besten die Stufe einstellen, die man meistens sprudelt. Der Helfer wird über den Home-Assistant-Server in Node-RED gelesen
(„Expose to global context“ muss aktiv sein, Standard).

> **Geschmack ist nicht abbildbar.** Die Geschmackspumpe des Ultimate (Stufe 1–4 und Boost) ist für die Steckdosen-Messung zu
> granular: Sie erzeugt nur einen kurzen Ausschlag von 4–5 W, der im 6-s-Raster der Steckdose mal getroffen wird und mal nicht,
> nicht mit der Stufe steigt und genau im Bereich von „wenig Kohlensäure“ liegt. Geschmack, Geschmacksstufe und Kartuschen-Füllstand
> werden deshalb nicht erfasst. Mit Geschmack kann die Kohlensäure-Stufe eine zu hoch ausfallen – Größe, Liter und CO₂-Verbrauch
> stimmen trotzdem.

1. **Helfer anlegen** (Einstellungen → Geräte & Dienste → Helfer):
   Zähler `sodastream_gesamt`, `sodastream_portionen`, `sodastream_s_250_ml`, `sodastream_m_500_ml`, `sodastream_l_750_ml`,
   `sodastream_ohne_kohlensaure`, `sodastream_low`, `sodastream_middle`, `sodastream_high`, `sodastream_seit_zylinderwechsel`,
   Text `sodastream_letzter_vorgang`, Datum/Zeit `sodastream_letzte_fullung` und `sodastream_zylinder_getauscht_am`,
   Knopf `sodastream_zylinder_getauscht`, Auswahl `sodastream_standardstufe` (siehe oben).
2. **Sensoren** (Template- und Verbrauchszähler-Helfer):
   - `sensor.sodastream_liter_gesamt` (Template): `{{ states('counter.sodastream_portionen') | int(0) * 0.25 }}`, Einheit L, Zustandsklasse *total_increasing*
   - `sensor.sodastream_zylinder` (Template, %): `{{ (([240 - states('counter.sodastream_seit_zylinderwechsel') | int(0), 0] | max) / 240 * 100) | round(0) }}`
   - Verbrauchszähler auf `sensor.sodastream_liter_gesamt`: `sodastream_liter_heute` (täglich) und `sodastream_liter_woche` (wöchentlich)
   - Template `sodastream_fullungen_gesamt` = `{{ states('counter.sodastream_gesamt') | int(0) }}` (total_increasing) und
     Verbrauchszähler `sodastream_fullungen_heute` (täglich) darauf
3. **Automation „Zylinder getauscht“**: beim Druck auf `input_button.sodastream_zylinder_getauscht`
   `counter.reset` auf `counter.sodastream_seit_zylinderwechsel` und `input_datetime.set_datetime` mit jetzt.
4. **Flow importieren**: Node-RED → Menü → Importieren → `nodered/sodastream-flow.json`.
   Im Node **Leistung** den Leistungssensor der Shelly-Steckdose eintragen und bei beiden Home-Assistant-Nodes den Server wählen.

Ein 60-l-CO₂-Zylinder reicht für etwa 240 Portionen à 250 ml mit Kohlensäure. Füllungen ohne Kohlensäure zählen nicht zum
Zylinder.

## Lizenz

MIT
