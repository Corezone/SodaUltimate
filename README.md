# SodaStream Card

Eine Lovelace-Karte für Home Assistant, die alles rund um den Wassersprudler auf einen Blick zeigt:

- **CO₂-Zylinder** als Grafik mit Füllstand und aufsteigenden Bläschen (petrol, unter 30 % orange, unter 10 % rot)
- **Liter heute** groß, dazu Füllungen und Liter der Woche
- Ø Liter pro Tag, **voraussichtliches Leer-Datum** des Zylinders, Tage seit dem Wechsel, Liter gesamt
- **Letzte Füllung** – in den ersten 5 Minuten pulsiert das Symbol („Gerade gesprudelt“)
- Farbbalken für **Größe (S/M/L)** und **Kohlensäure (ohne/wenig/mittel/stark)**
- Knopf **„Zylinder getauscht“** mit Sicherheitsfrage

Die Karte passt sich hellen und dunklen Themes an.

## Installation über HACS

1. HACS → Frontend → Menü (⋮) → **Benutzerdefinierte Repositories**
2. `https://github.com/Corezone/sodastream-card` als Typ **Dashboard** hinzufügen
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

## Woher kommen die Werte?

Die Karte zeigt nur an – gezählt wird woanders. Im Original erkennt ein Node-RED-Flow jede Füllung über eine
Shelly-Steckdose am Gerät (Wasserpumpe ≈ 15 W pro 250-ml-Portion, Kohlensäure-Ventil danach 5–6 W) und
erhöht die Zähler. Jede andere Quelle (Automation, Knopf, Integration) funktioniert genauso.

## Lizenz

MIT
