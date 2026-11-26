[English](README.md) · [العربية](README.ar.md) · **简体中文** · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**寻找新客户。** Moneysearch 查找网站需要改进的企业，并帮助您管理每条线索直至签署协议。它可以在您的计算机上免费运行，无需付费订阅或 API 密钥，并且有 30 多个业务类别可供搜索。

## 它是如何运作的

1. **搜索。** 在地图列表上按城市和行业查找企业。
2. **审查。** 根据速度、移动布局以及访问者提交查询的方式，对每个网站进行从 0 到 100 的评分。
3. **管理潜在客户。** 在 CRM 中跟踪交易阶段、交互和提醒。
4. **伸出手来。** 准备一条针对每个潜在客户的消息和 PDF 网站审核。

## 特征

- 每个公司保留一份记录，并过滤掉诊所和学校等公共机构。
- 查看网站分数和移动屏幕截图。
- 从公司网站收集电子邮件地址和社交资料。
- 查看哪些交易已过期以及下一步该联系谁。
- 导出到 Excel 和 Google 表格。
- 在手机上将 Moneysearch 作为应用程序打开。
- 与潜在客户分享 PDF 网站审核。

<details>
<summary>开始使用</summary>

1. **准备好你的电脑。** 安装 [Node.js 24](https://nodejs.org/).
2. **安装依赖项。**

   ```bash
   npm install
   npm run browsers
   ```

   第二条命令下载 Moneysearch 用于查看网站的浏览器。运行一次。

3. **启动Moneysearch。**

   ```bash
   npm start
   ```

4. **打开** [http://localhost:5180](http://localhost:5180)。您无需登录即可从同一台计算机访问它。

### 可选设置

- **快捷方式和图标。** 跑步 `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` 将 Moneysearch 快捷方式添加到桌面和“开始”菜单。
- **从 Windows 开始。** 跑步 `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **从您的手机访问。** 跑步 `tailscale serve --bg 5180`, 然后在Chrome中打开Tailscale提供的地址并选择 **安装应用程序**.
- **AI - 辅助电子邮件。** 安装 Ollama，让 Moneysearch 通过屏幕截图审核网站设计并重写电子邮件草稿。

看 [文档/ DEVELOPMENT.md](docs/DEVELOPMENT.md) 了解更多详情。

</details>
