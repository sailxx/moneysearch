[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · **Română** · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Găsiți clienți noi.** Moneysearch găsește companii cu site-uri web care au nevoie de îmbunătățiri și vă ajută să gestionați fiecare client potențial până la un acord semnat. Funcționează pe computerul dvs. gratuit, fără abonamente plătite sau chei API necesare și mai mult de 30 de categorii de afaceri gata de căutare.

## Cum funcționează

1. **Căutare.** Găsiți companii pe hărți în funcție de oraș și industrie.
2. **Recenzie.** Notați fiecare site web de la 0 la 100 în funcție de viteza, aspectul mobil și modul în care vizitatorii pot trimite întrebări.
3. **Gestionați clienții potențiali.** Urmăriți etapele ofertei, interacțiunile și mementourile în CRM .
4. **Întinde mâna.** Pregătiți un mesaj și un audit al site-ului web PDF adaptat fiecărui prospect.

## Caracteristici

- Păstrați o singură înregistrare pentru fiecare companie și filtrați instituțiile publice, cum ar fi clinicile și școlile.
- Examinați scorurile site-urilor web și capturile de ecran pentru dispozitive mobile.
- Colectați adrese de e-mail și profiluri sociale de pe site-urile web ale companiei.
- Vedeți ce oferte sunt restante și pe cine să contactați în continuare.
- Exportați în Excel și Foi de calcul Google.
- Deschideți Moneysearch ca aplicație pe telefon.
- Partajați un audit al site-ului web PDF cu un potențial client.

<details>
<summary>Începeți</summary>

1. **Pregătiți-vă computerul.** Instala [Node.js 24](https://nodejs.org/).
2. **Instalați dependențele.**

   ```bash
   npm install
   npm run browsers
   ```

   A doua comandă descarcă browserul pe care Moneysearch îl folosește pentru a revizui site-urile web. Rulați-l o dată.

3. **Porniți Moneysearch.**

   ```bash
   npm start
   ```

4. **Deschide** [http://localhost:5180](http://localhost:5180). Îl puteți accesa de pe același computer fără a vă conecta.

### Configurare opțională

- **Comandă rapidă și pictogramă.** Fugi `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` pentru a adăuga o comandă rapidă Moneysearch pe desktop și în meniul Start.
- **Începeți cu Windows.** Fugi `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Acces de pe telefon.** Fugi `tailscale serve --bg 5180`, apoi deschideți adresa pe care Tailscale o oferă în Chrome și alegeți **Instalați aplicația**.
- **AI -e-mailuri asistate.** Instalați Ollama pentru a-l permite lui Moneysearch să revizuiască design-urile site-ului web din capturi de ecran și să rescrie schițele de e-mail.

Vedea [documente/ DEVELOPMENT.md](docs/DEVELOPMENT.md) pentru mai multe detalii.

</details>
