[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · **Español** · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Encuentra nuevos clientes.** Moneysearch encuentra empresas con sitios web que necesitan mejoras y le ayuda a gestionar cada cliente potencial hasta llegar a un acuerdo firmado. Se ejecuta en su computadora de forma gratuita, sin necesidad de suscripciones pagas ni claves API y con más de 30 categorías comerciales listas para buscar.

## como funciona

1. **Buscar.** Encuentre empresas en listados de mapas por ciudad e industria.
2. **Revisar.** Califique cada sitio web de 0 a 100 según la velocidad, el diseño móvil y cómo los visitantes pueden enviar consultas.
3. **Gestionar clientes potenciales.** Realice un seguimiento de las etapas del trato, las interacciones y los recordatorios en el CRM.
4. **Extiende la mano.** Prepare un mensaje y una auditoría del sitio web PDF adaptada a cada prospecto.

## Características

- Mantenga un registro único por empresa y filtre instituciones públicas como clínicas y escuelas.
- Revise puntuaciones de sitios web y capturas de pantalla de dispositivos móviles.
- Recopile direcciones de correo electrónico y perfiles sociales de los sitios web de la empresa.
- Vea qué ofertas están vencidas y a quién contactar a continuación.
- Exportar a Excel y Google Sheets.
- Abra Moneysearch como una aplicación en su teléfono.
- Comparta una auditoría del sitio web PDF con un cliente potencial.

<details>
<summary>empezar</summary>

1. **Prepara tu computadora.** Instalar [Node.js 24](https://nodejs.org/).
2. **Instalar las dependencias.**

   ```bash
   npm install
   npm run browsers
   ```

   El segundo comando descarga el navegador que utiliza Moneysearch para revisar sitios web. Ejecútelo una vez.

3. **Inicie Moneysearch.**

   ```bash
   npm start
   ```

4. **Abierto** [http://localhost:5180](http://localhost:5180). Puedes acceder a él desde la misma computadora sin iniciar sesión.

### Configuración opcional

- **Acceso directo e icono.** Correr `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` para agregar un acceso directo Moneysearch al escritorio y al menú Inicio.
- **Comience con Windows.** Correr `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Accede desde tu teléfono.** Correr `tailscale serve --bg 5180`, luego abra la dirección que proporciona Tailscale en Chrome y elija **Instalar aplicación**.
- **AI -correos electrónicos asistidos.** Instale Ollama para permitir que Moneysearch revise diseños de sitios web a partir de capturas de pantalla y reescriba borradores de correos electrónicos.

Ver [documentos/ DEVELOPMENT.md](docs/DEVELOPMENT.md) para más detalles.

</details>
