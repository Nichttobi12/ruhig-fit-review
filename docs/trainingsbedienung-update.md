# Direkte Freigaben und flexible Sätze

Tobias sieht auf der Startseite einen Knopf „Registrierungen freigeben“ mit der Zahl wartender Personen. Sichtbarkeit folgt der vom geschützten Social-Endpunkt gelieferten Admin-Rolle; die Freigabe selbst bleibt im Backend durch die bestehende Admin-Prüfung und 50-Plätze-Transaktion geschützt. Normale Profile und die isolierte Demo erhalten keine Verwaltungsfunktion.

Im laufenden Training sind „Satz entfernen“ und „+ Satz“ direkt bei den Satzmarkierungen erreichbar. Entfernt wird nur der letzte noch offene Satz; bestätigte Sätze, Zeitstempel und eine laufende Pause bleiben erhalten. Bei Supersätzen betrifft die Änderung eine vollständige noch offene Runde. Die gespeicherte Vorlage bleibt unverändert. Nach der reduzierten Zahl folgt der normale Übungswechsel.

Bei normalen Übungen lässt sich zwischen Gewicht und Körpergewicht wählen. Körpergewicht bedeutet kein zusätzliches Gewicht, nicht die eingestellte Körpermasse. Die zusätzliche Last bleibt numerisch null und wird durch `loadKind=bodyweight` ausdrücklich gekennzeichnet. Alte Nullwerte normaler Maschinen werden nicht automatisch umgedeutet. EGYM und digitale Kabelzüge behalten ihre Geräteprogramme.

Der Eintrag pro Satz überlebt Speichern, Korrektur, Wiederholung und JSON-Export. Körpergewichts- und Gewichtssätze erhalten getrennte Statistikserien; Körpergewicht zeigt Wiederholungen statt einer flachen 0-kg-Kurve. Der Coach erhöht bei Körpergewicht keine Kilogrammwerte. Ein als Vorlage gespeichertes Training mit gemischten Belastungen behält beide Varianten getrennt.

Validierung: vollständige App-Tests inklusive neun neuer Tests für offene Sätze, Pausenerhalt, Supersatzrunden, Körpergewichtskennzeichnung, Statistiktrennung und Vorlagenspeicherung; zusätzlich Social-Sicherheitsintegration. UI-Prüfung mit vollständig isolierten Testdaten und fiktiver Registrierung, ohne reale Konten freizugeben oder zu verändern.
