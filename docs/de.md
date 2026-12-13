# WaterFurnace

WaterFurnace-Erdwärmepumpen: Modus, Temperaturen, Leistung und Status in Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **WaterFurnace** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail und Passwort Ihres WaterFurnace-Symphony-Kontos ein (Website oder App). Optional ändern Sie das Aktualisierungsintervall (60 bis 3600 Sekunden, Standard 300). Speichern Sie und klicken Sie auf **Verbindung testen**: Die Integration meldet, wie viele Wärmepumpen sie gefunden hat.

Die Integration liest die WaterFurnace-Cloud, eine Internetverbindung ist daher nötig. Sie ist schreibgeschützt: Die Einstellungen Ihres Geräts werden nie verändert.

## Verwendung

Öffnen Sie den Tab zur Geräteerkennung: Pro Wärmepumpe Ihres Kontos wird ein Gerät angeboten. Es liefert Raumtemperatur und -feuchte, Heiz- und Kühlsollwerte, Temperaturen von eintretendem Wasser, austretendem Wasser und Abluft, fünf Leistungswerte (gesamt, Verdichter, Lüfter, Zusatzheizung, Solepumpe) und den Betriebsmodus als Text. Temperaturen kommen in °F an, Gladys rechnet sie in Ihre Einheit um.

## Szenen und Dashboards

- **Auslöser „Betriebsmodus geändert“**: wird ausgelöst, wenn eine Wärmepumpe den Modus wechselt. Variablen: Name der Wärmepumpe, neuer Modus, vorheriger Modus.
- **Auslöser „Wärmepumpe offline“**: wird einmal ausgelöst, wenn eine Wärmepumpe der Cloud nicht mehr antwortet. Variable: Name der Wärmepumpe.
- **Aktion „Wärmepumpe aktualisieren“**: liest die Cloud sofort. Ausgaben: Gerät online, Betriebsmodus.
- **Widget „Wärmepumpe“**: Raumtemperatur, Leistung, Modus, Verbindung und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-waterfurnace/issues).
