[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · **繁體中文** · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**尋找新客戶。** Moneysearch 尋找網站需要改進的企業，並協助您管理每個線索直至簽署協議。它可以在您的電腦上免費運行，無需付費訂閱或 API 金鑰，並且有 30 多個業務類別可供搜尋。

## 它是如何運作的

1. **搜尋.** 在地圖列表上按城市和行業尋找企業。
2. **審查。** 根據速度、行動佈局以及訪客提交查詢的方式，對每個網站進行從 0 到 100 的評分。
3. **管理潛在客戶。** 在 CRM 中追蹤交易階段、互動和提醒。
4. **伸出手來。** 準備一則針對每個潛在客戶的訊息和 PDF 網站審核。

## 特徵

- 每家公司保留一份記錄，並過濾掉診所和學校等公共機構。
- 查看網站分數和移動螢幕截圖。
- 從公司網站收集電子郵件地址和社交資料。
- 查看哪些交易已過期以及下一步該聯絡誰。
- 匯出到 Excel 和 Google 試算表。
- 在手機上將 Moneysearch 作為應用程式開啟。
- 與潛在客戶分享 PDF 網站審核。

<details>
<summary>開始使用</summary>

1. **準備好你的電腦。** 安裝 [Node.js 24](https://nodejs.org/).
2. **安裝依賴項。**

   ```bash
   npm install
   npm run browsers
   ```

   第二條指令下載 Moneysearch 用於查看網站的瀏覽器。運行一次。

3. **啟動Moneysearch。**

   ```bash
   npm start
   ```

4. **打開** [http://localhost:5180](http://localhost:5180)。您無需登入即可從同一台電腦存取它。

### 可選設定

- **快捷方式和圖示。** 跑步 `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` 將 Moneysearch 捷徑新增至桌面和「開始」功能表。
- **從 Windows 開始。** 跑步 `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **從您的手機存取。** 跑步 `tailscale serve --bg 5180`, 然後在Chrome中開啟Tailscale提供的位址並選擇 **安裝應用程式**.
- **AI - 輔助電子郵件。** 安裝 Ollama，讓 Moneysearch 透過螢幕截圖審核網站設計並重寫電子郵件草稿。

看 [文檔/ DEVELOPMENT.md](docs/DEVELOPMENT.md) 了解更多詳情。

</details>
