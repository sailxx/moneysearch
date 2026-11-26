[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · **Deutsch** · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Finden Sie neue Kunden.** Moneysearch findet Unternehmen mit Websites, die verbessert werden müssen, und hilft Ihnen bei der Verwaltung jedes Leads bis hin zur Unterzeichnung einer Vereinbarung. Es läuft kostenlos auf Ihrem Computer, es sind keine kostenpflichtigen Abonnements oder API-Schlüssel erforderlich und es stehen mehr als 30 Unternehmenskategorien zur Suche bereit.

## Wie es funktioniert

1. **Suchen.** Finden Sie Unternehmen auf der Karte mit Einträgen nach Stadt und Branche.
2. **Rezension.** Bewerten Sie jede Website mit 0 bis 100 Punkten, basierend auf Geschwindigkeit, mobilem Layout und der Art und Weise, wie Besucher Anfragen stellen können.
3. **Leads verwalten.** Verfolgen Sie Vertragsphasen, Interaktionen und Erinnerungen im CRM.
4. **Greifen Sie zu.** Bereiten Sie eine auf jeden Interessenten zugeschnittene Nachricht und ein PDF-Website-Audit vor.

## Merkmale

- Führen Sie einen einzigen Datensatz pro Unternehmen und filtern Sie öffentliche Einrichtungen wie Kliniken und Schulen heraus.
- Überprüfen Sie Website-Ergebnisse und mobile Screenshots.
- Sammeln Sie E-Mail-Adressen und soziale Profile von Unternehmenswebsites.
- Sehen Sie, welche Deals überfällig sind und an wen Sie sich als Nächstes wenden können.
- Export nach Excel und Google Sheets.
- Öffnen Sie Moneysearch als App auf Ihrem Telefon.
- Teilen Sie ein PDF-Website-Audit mit einem potenziellen Kunden.

<details>
<summary>Fangen Sie an</summary>

1. **Bereiten Sie Ihren Computer vor.** Installieren [Node.js 24](https://nodejs.org/).
2. **Installieren Sie die Abhängigkeiten.**

   ```bash
   npm install
   npm run browsers
   ```

   Der zweite Befehl lädt den Browser herunter, den Moneysearch zum Überprüfen von Websites verwendet. Führen Sie es einmal aus.

3. **Starten Sie Moneysearch.**

   ```bash
   npm start
   ```

4. **Offen** [http://localhost:5180](http://localhost:5180). Sie können vom selben Computer aus darauf zugreifen, ohne sich anzumelden.

### Optionale Einrichtung

- **Verknüpfung und Symbol.** Laufen `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` um eine Moneysearch-Verknüpfung zum Desktop und Startmenü hinzuzufügen.
- **Beginnen Sie mit Windows .** Laufen `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Zugriff von Ihrem Telefon aus.** Laufen `tailscale serve --bg 5180`, Öffnen Sie dann die von Tailscale bereitgestellte Adresse in Chrome und wählen Sie **App installieren**.
- **AI -unterstützte E-Mails.** Installieren Sie Ollama, damit Moneysearch Website-Designs anhand von Screenshots überprüfen und E-Mail-Entwürfe neu schreiben kann.

Sehen [Dokumente/DEVELOPMENT.md](docs/DEVELOPMENT.md) für weitere Details.

</details>
