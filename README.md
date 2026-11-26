**English** · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Find new clients.** Moneysearch finds businesses with websites that need improvement and helps you manage each lead through to a signed agreement. It runs on your computer for free, with no paid subscriptions or API keys required and more than 30 business categories ready to search.

## How it works

1. **Search.** Find businesses on map listings by city and industry.
2. **Review.** Score each website from 0 to 100 based on speed, mobile layout, and how visitors can submit inquiries.
3. **Manage leads.** Track deal stages, interactions, and reminders in the CRM.
4. **Reach out.** Prepare a message and a PDF website audit tailored to each prospect.

## Features

- Keep a single record per company and filter out public institutions such as clinics and schools.
- Review website scores and mobile screenshots.
- Collect email addresses and social profiles from company websites.
- See which deals are overdue and whom to contact next.
- Export to Excel and Google Sheets.
- Open Moneysearch as an app on your phone.
- Share a PDF website audit with a prospective client.

<details>
<summary>Get started</summary>

1. **Prepare your computer.** Install [Node.js 24](https://nodejs.org/).
2. **Install the dependencies.**

   ```bash
   npm install
   npm run browsers
   ```

   The second command downloads the browser Moneysearch uses to review websites. Run it once.

3. **Start Moneysearch.**

   ```bash
   npm start
   ```

4. **Open** [http://localhost:5180](http://localhost:5180). You can access it from the same computer without signing in.

### Optional setup

- **Shortcut and icon.** Run `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` to add a Moneysearch shortcut to the desktop and Start menu.
- **Start with Windows.** Run `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Access from your phone.** Run `tailscale serve --bg 5180`, then open the address Tailscale provides in Chrome and choose **Install app**.
- **AI-assisted emails.** Install Ollama to let Moneysearch review website designs from screenshots and rewrite email drafts.

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for more details.

</details>
