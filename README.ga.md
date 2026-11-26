[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · **Gaeilge** · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Aimsigh cliaint nua.** Aimsíonn Moneysearch do ghnólachtaí a bhfuil suíomhanna gréasáin acu ar gá iad a fheabhsú agus cabhraíonn sé leat gach treoir a bhainistiú go dtí comhaontú sínithe. Ritheann sé ar do ríomhaire saor in aisce, gan aon síntiúis íoctha nó eochracha API ag teastáil agus níos mó ná 30 catagóir gnó réidh le cuardach.

## Conas a oibríonn sé

1. **Cuardach.** Aimsigh gnólachtaí ar liostaí léarscáileanna de réir cathrach agus tionscail.
2. **Léirmheas.** Scóráil gach suíomh Gréasáin ó 0 go 100 bunaithe ar luas, leagan amach soghluaiste, agus conas is féidir le cuairteoirí fiosrúcháin a chur isteach.
3. **Bainistigh treoraí.** Rianaigh céimeanna déileáil, idirghníomhaíochtaí, agus meabhrúcháin sa CRM .
4. **Déan amach.** Ullmhaigh teachtaireacht agus iniúchadh ar shuíomh Gréasáin PDF in oiriúint do gach ionchas.

## Gnéithe

- Coinnigh taifead amháin in aghaidh na cuideachta agus scagadh amach institiúidí poiblí ar nós clinicí agus scoileanna.
- Athbhreithnigh scóir an tsuímh Ghréasáin agus screenshots soghluaiste.
- Bailigh seoltaí ríomhphoist agus próifílí sóisialta ó láithreáin ghréasáin na gcuideachtaí.
- Féach cé na margaí atá thar téarma agus cé leis ar cheart teagmháil a dhéanamh leo ina dhiaidh sin.
- Easpórtáil go Excel agus Google Sheets.
- Oscail Moneysearch mar aip ar do ghuthán.
- Roinn iniúchadh láithreán gréasáin PDF le cliant ionchasach.

<details>
<summary>Cuir tús leis</summary>

1. **Ullmhaigh do ríomhaire.** Suiteáil [Node.js 24](https://nodejs.org/).
2. **Suiteáil na spleáchais.**

   ```bash
   npm install
   npm run browsers
   ```

   Íoslódálann an dara ordú an brabhsálaí a úsáideann Moneysearch chun láithreáin ghréasáin a athbhreithniú. Rith sé uair amháin.

3. **Tosaigh Moneysearch .**

   ```bash
   npm start
   ```

4. **Oscail** [http://localhost:5180](http://localhost:5180). Is féidir leat é a rochtain ón ríomhaire céanna gan síniú isteach.

### Socrú roghnach

- **aicearra agus deilbhín.** Rith `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` chun aicearra Moneysearch a chur leis an deasc agus roghchlár Tosaigh.
- **Tosaigh le Windows .** Rith `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Rochtain ó do ghuthán.** Rith `tailscale serve --bg 5180`, ansin oscail an seoladh a sholáthraíonn Tailscale i Chrome agus roghnaigh **Suiteáil app**.
- **AI -ríomhphoist le cúnamh.** Suiteáil Ollama chun ligean do Moneysearch dearadh láithreáin ghréasáin a athbhreithniú ó scáileáin scáileáin agus dréachtaí ríomhphoist a athscríobh.

Féach [doiciméid/ DEVELOPMENT.md](docs/DEVELOPMENT.md) le haghaidh tuilleadh sonraí.

</details>
