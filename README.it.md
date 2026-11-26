[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · **Italiano** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Trova nuovi clienti.** Moneysearch trova aziende con siti Web che necessitano di miglioramenti e ti aiuta a gestire ogni lead fino a un accordo firmato. Funziona sul tuo computer gratuitamente, senza abbonamenti a pagamento o chiavi API richieste e più di 30 categorie di attività pronte per la ricerca.

## Come funziona

1. **Ricerca.** Trova le attività commerciali negli elenchi della mappa per città e settore.
2. **Revisione.** Assegna un punteggio a ciascun sito web da 0 a 100 in base alla velocità, al layout mobile e al modo in cui i visitatori possono inviare richieste.
3. **Gestisci i lead.** Tieni traccia delle fasi delle trattative, delle interazioni e dei promemoria nello CRM.
4. **Allunga la mano.** Prepara un messaggio e un audit del sito web PDF su misura per ciascun potenziale cliente.

## Caratteristiche

- Conserva un unico record per azienda e filtra le istituzioni pubbliche come cliniche e scuole.
- Controlla i punteggi dei siti web e gli screenshot dei dispositivi mobili.
- Raccogli indirizzi email e profili social dai siti web aziendali.
- Scopri quali offerte sono scadute e chi contattare successivamente.
- Esporta in Excel e Fogli Google.
- Apri Moneysearch come app sul tuo telefono.
- Condividi un audit del sito web PDF con un potenziale cliente.

<details>
<summary>Inizia</summary>

1. **Prepara il tuo computer.** Installare [Node.js 24](https://nodejs.org/).
2. **Installa le dipendenze.**

   ```bash
   npm install
   npm run browsers
   ```

   Il secondo comando scarica il browser utilizzato da Moneysearch per rivedere i siti Web. Eseguilo una volta.

3. **Avvia Moneysearch .**

   ```bash
   npm start
   ```

4. **Aprire** [http://localhost:5180](http://localhost:5180). Puoi accedervi dallo stesso computer senza effettuare l'accesso.

### Configurazione opzionale

- **Collegamento e icona.** Correre `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` per aggiungere un collegamento Moneysearch al desktop e al menu Start.
- **Inizia con Windows.** Correre `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Accedi dal tuo telefono.** Correre `tailscale serve --bg 5180`, quindi apri l'indirizzo fornito da Tailscale in Chrome e scegli **Installa l'app**.
- **E-mail assistite da AI.** Installa Ollama per consentire a Moneysearch di rivedere i progetti di siti Web dagli screenshot e riscrivere le bozze delle e-mail.

Vedere [documenti/DEVELOPMENT.md](docs/DEVELOPMENT.md) per maggiori dettagli

</details>
