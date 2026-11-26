[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Polski** · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Znajdź nowych klientów.** Moneysearch wyszukuje firmy posiadające strony internetowe, które wymagają ulepszenia i pomaga zarządzać każdym potencjalnym klientem aż do podpisania umowy. Działa na Twoim komputerze bezpłatnie, nie wymaga płatnych subskrypcji ani kluczy API, a ponad 30 kategorii biznesowych jest gotowych do przeszukiwania.

## Jak to działa

1. **Szukaj.** Znajdź firmy na mapach według miast i branży.
2. **Recenzja.** Oceń każdą witrynę w skali od 0 do 100 na podstawie szybkości, układu mobilnego i sposobu, w jaki odwiedzający mogą przesyłać zapytania.
3. **Zarządzaj potencjalnymi klientami.** Śledź etapy transakcji, interakcje i przypomnienia w CRM.
4. **Wychodzić komuś czemuś naprzeciw.** Przygotuj wiadomość i audyt strony internetowej PDF dostosowany do każdego potencjalnego klienta.

## Cechy

- Prowadź pojedynczy rekord dla każdej firmy i odfiltruj instytucje publiczne, takie jak kliniki i szkoły.
- Przejrzyj wyniki witryn i zrzuty ekranu urządzeń mobilnych.
- Zbieraj adresy e-mail i profile społecznościowe ze stron firmowych.
- Zobacz, które oferty są przeterminowane i z kim należy się dalej kontaktować.
- Eksportuj do Excela i Arkuszy Google.
- Otwórz Moneysearch jako aplikację na swoim telefonie.
- Udostępnij audyt strony internetowej PDF potencjalnemu klientowi.

<details>
<summary>Zacznij</summary>

1. **Przygotuj komputer.** Zainstalować [Node.js 24](https://nodejs.org/).
2. **Zainstaluj zależności.**

   ```bash
   npm install
   npm run browsers
   ```

   Drugie polecenie pobiera przeglądarkę używaną przez Moneysearch do przeglądania stron internetowych. Uruchom to raz.

3. **Uruchom Moneysearch .**

   ```bash
   npm start
   ```

4. **Otwarte** [http://localhost:5180](http://localhost:5180). Dostęp do niego można uzyskać z tego samego komputera, bez konieczności logowania się.

### Opcjonalna konfiguracja

- **Skrót i ikona.** Uruchomić `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` aby dodać skrót Moneysearch do pulpitu i menu Start.
- **Zacznij od Windows .** Uruchomić `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Dostęp z telefonu.** Uruchomić `tailscale serve --bg 5180`, następnie otwórz adres podany przez Tailscale w Chrome i wybierz **Zainstaluj aplikację**.
- **AI – e-maile wspomagane.** Zainstaluj Ollama, aby umożliwić Moneysearch przeglądanie projektów stron internetowych na podstawie zrzutów ekranu i przepisywanie wersji roboczych wiadomości e-mail.

Widzieć [dokumentacja/DEVELOPMENT.md](docs/DEVELOPMENT.md) aby uzyskać więcej szczegółów.

</details>
