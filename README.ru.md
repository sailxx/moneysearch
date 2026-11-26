[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · **Русский** · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

<p align="center"><img src="assets/readme/hero.svg" width="100%" alt="Moneysearch — находит бизнесы с плохим сайтом и ведёт каждого до договора"></p>

<p align="center"><img src="assets/readme/steps.svg" width="100%" alt="Поиск, проверка, CRM, письмо"></p>

<p align="center"><img src="assets/readme/features.svg" width="100%" alt="Возможности: без дублей, оценка сайта, контакты, сделки, таблицы, PDF-аудит"></p>

<p align="center"><img src="assets/readme/facts.svg" width="100%" alt="Бесплатно, на твоём компьютере, 30+ ниш"></p>

<details>
<summary><img src="assets/readme/run.svg" width="100%" alt="Запуск"></summary>

<br>

**1️⃣ Подготовь компьютер**
Нужен [Node.js 24](https://nodejs.org/) — больше ничего ставить не надо.

**2️⃣ Установи**
```bash
npm install
npm run browsers
```
Вторая команда один раз скачивает браузер, которым сервис проверяет сайты.

**3️⃣ Запусти**
```bash
npm start
```

**4️⃣ Открой** 🌐 http://localhost:5180
С этого же компьютера вход не нужен.

<br>

**✨ По желанию**

- 🖥 **Ярлык и иконка** — `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1`: ярлык «Moneysearch» на рабочем столе и в «Пуске».
- 🔁 **Запуск вместе с Windows** — `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- 📱 **С телефона** — через Tailscale: `tailscale serve --bg 5180`, затем открыть выданный адрес в Chrome и выбрать «Установить приложение».
- 🤖 **Умные письма** — поставь Ollama, и сервис оценит дизайн сайтов по скриншотам и перепишет тексты.

Подробнее — в [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

</details>
