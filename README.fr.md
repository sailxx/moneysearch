[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · **Français** · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Trouvez de nouveaux clients.** Moneysearch trouve les entreprises dont les sites Web ont besoin d'être améliorés et vous aide à gérer chaque prospect jusqu'à un accord signé. Il fonctionne gratuitement sur votre ordinateur, sans abonnement payant ni clé API requise et avec plus de 30 catégories d'entreprises prêtes à être recherchées.

## Comment ça marche

1. **Recherche.** Trouvez des entreprises sur une carte par ville et par secteur.
2. **Revoir.** Notez chaque site Web de 0 à 100 en fonction de sa vitesse, de sa présentation mobile et de la manière dont les visiteurs peuvent soumettre leurs demandes.
3. **Gérer les prospects.** Suivez les étapes des transactions, les interactions et les rappels dans le CRM.
4. **Contactez-nous.** Préparez un message et un audit de site PDF adaptés à chaque prospect.

## Caractéristiques

- Conservez un seul enregistrement par entreprise et filtrez les institutions publiques telles que les cliniques et les écoles.
- Consultez les scores du site Web et les captures d’écran mobiles.
- Collectez des adresses e-mail et des profils sociaux sur les sites Web des entreprises.
- Découvrez quelles offres sont en retard et qui contacter ensuite.
- Exportez vers Excel et Google Sheets.
- Ouvrez le Moneysearch en tant qu'application sur votre téléphone.
- Partagez un audit de site Web PDF avec un client potentiel.

<details>
<summary>Commencer</summary>

1. **Préparez votre ordinateur.** Installer [Node.js 24](https://nodejs.org/).
2. **Installez les dépendances.**

   ```bash
   npm install
   npm run browsers
   ```

   La deuxième commande télécharge le navigateur que Moneysearch utilise pour consulter les sites Web. Exécutez-le une fois.

3. **Démarrez Moneysearch .**

   ```bash
   npm start
   ```

4. **Ouvrir** [http://localhost:5180](http://localhost:5180). Vous pouvez y accéder depuis le même ordinateur sans vous connecter.

### Configuration facultative

- **Raccourci et icône.** Courir `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` pour ajouter un raccourci Moneysearch au bureau et au menu Démarrer.
- **Commencez par Windows .** Courir `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Accès depuis votre téléphone.** Courir `tailscale serve --bg 5180`, puis ouvrez l'adresse fournie par Tailscale dans Chrome et choisissez **Installer l'application**.
- **AI -e-mails assistés.** Installez Ollama pour permettre à Moneysearch de réviser les conceptions de sites Web à partir de captures d'écran et de réécrire les brouillons d'e-mails.

Voir [documents/ DEVELOPMENT.md](docs/DEVELOPMENT.md) pour plus de détails.

</details>
