# Persönlicher Trainingsplaner

Der Planer läuft synchron im Browser. Er verwendet kein Sprachmodell, keinen API-Key und keine externen Planungsdienste. Die Demo verwendet denselben Code und schreibt keine Kontodaten.

## Ablauf

- Erststart: geführter Vorschlag, eigene Vorlagen oder freies Training.
- Sieben Schritte: Erfahrung, Ziel, Zeit, Ausstattung, Beschwerden/optionales Körpergewicht, Wünsche, überprüfbarer Entwurf.
- Bestehende Konten finden den Planer unter Einstellungen → Dein Profil.
- Übernehmen fügt neue Vorlagen hinzu. Optionales Ersetzen sichert bisherige Vorlagen; es ist während laufenden Trainings gesperrt.
- Historie wird ausschließlich mit ausdrücklicher Auswahl berücksichtigt. Andernfalls starten verwaltete Pläne ohne übernommene alte Lasten. Bestehende Historie bleibt erhalten.

## Planungsregeln

Kuratiertes Kandidatenverzeichnis mit exakten Katalog-IDs, Geräteanforderungen einschließlich Bank/Rack und konservativ ausgeschlossenen unterstützenden Körperbereichen. Alle Kandidaten besitzen bereits eigene Bildfolgen. Fehlende Bewegungsmuster werden ausgewiesen; es werden keine verfügbaren Geräte erfunden.

Anfänger und Wiedereinsteiger erhalten höchstens drei Krafttage und zunächst bis zu zwei Arbeitssätze. Erfahrene Nutzer können Ganzkörper, Ober-/Unterkörper oder Drücken/Ziehen/Beine wählen. Zeitbudgets reduzieren Sätze und Umfang; Schätzungen enthalten Aufwärmen, Satzpausen und Übergänge. Startlasten werden nicht aus Körpergewicht berechnet.

Akute Beschwerden blockieren einen Entwurf. Sonstige Beschwerden filtern Kandidaten; eingeschränkte Entwürfe benötigen eine ausdrückliche Prüfung. Medizinischer Freitext wird nicht interpretiert. Der Planer erstellt keine Diagnosen oder Reha-Programme.

## Training und Weiterentwicklung

Die Einstiegshilfen umfassen eine überspringbare Einführung, hervorgehobene Ausführungshilfe, nummerierte Anleitungen und die freiwillige Gewichtswahl nach dem ersten Satz. Kalibrierung ändert nur folgende Sollwerte. Bestätigte Sätze und laufende Pausen bleiben unverändert. Körpergewichtsübungen steigern Wiederholungen, ohne Zusatzgewicht zu erfinden.

Der bestehende Coach bereitet die nächsten Gewichte, Wiederholungen und Pausen vor. Eine freiwillige neue Übung setzt drei erfolgreiche vollständige Ausführungen desselben Plans über mindestens sechs Tage, ausreichende Zeit und keine angegebenen Beschwerden voraus. Die jüngsten Einheiten werden verwendet; vergangene Erfolge werden nicht an neueren Problemen vorbei ausgewählt. Kein Satz und keine neue Übung wird automatisch bestätigt.

## Daten und Prüfung

Private Angaben liegen unter `State.guide` und den vorhandenen privaten Messwerten. Die expliziten Freundes-Projektionen exportieren diese Angaben nicht. Bestehende State-Version 1 bleibt kompatibel; der API-State-Handler validiert ohne unbekannte Felder aus dem gespeicherten Original zu entfernen. Keine Backend-/Kontomigration erforderlich.

Tests prüfen Geräte- und Bildzuordnung, Zeitbudgets/Frequenzen, Einschränkungen, Erhalt vorhandener Daten, Privatheit, Kalibrierung, Gewichts-/Wiederholungsübernahme und Fortschrittsvorschläge.

Orientierung: https://acsm.org/resistance-training-guidelines-update-2026/ und https://leedscommunityhealthcare.nhs.uk/our-services-a-z/musculoskeletal-msk/return-to-activity-or-sport-after-injury/
