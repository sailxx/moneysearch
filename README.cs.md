[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · **Čeština** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Najděte nové klienty.** Moneysearch najde firmy s webovými stránkami, které potřebují vylepšení, a pomůže vám řídit každého potenciálního zákazníka až k podepsané smlouvě. Běží na vašem počítači zdarma, bez nutnosti placených předplatných nebo klíčů API a více než 30 obchodních kategorií připravených k vyhledávání.

## Jak to funguje

1. **Vyhledávání.** Najděte firmy na mapových výpisech podle města a odvětví.
2. **Recenze.** Ohodnoťte každý web od 0 do 100 na základě rychlosti, mobilního rozložení a způsobu, jakým mohou návštěvníci zadávat dotazy.
3. **Správa potenciálních zákazníků.** Sledujte fáze dohod, interakce a připomenutí v CRM.
4. **Natáhnout ruku.** Připravte zprávu a audit webu PDF šitý na míru každému potenciálnímu zákazníkovi.

## Vlastnosti

- Udržujte jeden záznam pro každou společnost a odfiltrujte veřejné instituce, jako jsou kliniky a školy.
- Prohlédněte si skóre webových stránek a mobilní snímky obrazovky.
- Sbírejte e-mailové adresy a sociální profily z webových stránek společnosti.
- Podívejte se, které nabídky jsou po splatnosti a koho kontaktovat příště.
- Export do Excelu a Tabulek Google.
- Otevřete Moneysearch jako aplikaci v telefonu.
- Sdílejte audit webu PDF s potenciálním klientem.

<details>
<summary>Začněte</summary>

1. **Připravte si počítač.** Instalovat [Node.js 24](https://nodejs.org/).
2. **Nainstalujte závislosti.**

   ```bash
   npm install
   npm run browsers
   ```

   Druhý příkaz stáhne prohlížeč, který Moneysearch používá k prohlížení webových stránek. Spusťte to jednou.

3. **Spusťte Moneysearch.**

   ```bash
   npm start
   ```

4. **OTEVŘENO** [http://localhost:5180](http://localhost:5180). Můžete k němu přistupovat ze stejného počítače bez přihlášení.

### Volitelné nastavení

- **Zástupce a ikona.** Běh `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` pro přidání zástupce Moneysearch na plochu a do nabídky Start.
- **Začněte s Windows.** Běh `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Přístup z telefonu.** Běh `tailscale serve --bg 5180`, poté otevřete adresu, kterou Tailscale poskytuje v Chrome, a vyberte **Nainstalujte aplikaci**.
- **AI – asistované e-maily.** Nainstalujte si Ollama a nechte Moneysearch kontrolovat návrhy webových stránek ze snímků obrazovky a přepisovat koncepty e-mailů.

Vidět [dokumenty/ DEVELOPMENT.md](docs/DEVELOPMENT.md) pro více podrobností.

</details>
