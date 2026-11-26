[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · **日本語** · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**新しい顧客を見つけます。** Moneysearch は、改善が必要な Web サイトを持つ企業を見つけて、署名された契約に至るまでの各リードの管理を支援します。コンピュータ上で無料で実行でき、有料サブスクリプションや API キーは不要で、30 以上のビジネス カテゴリを検索できます。

## 仕組み

1. **検索。** 都市別および業種別の地図リストでお店を見つけます。
2. **レビュー。** 速度、モバイル レイアウト、訪問者が問い合わせを送信する方法に基づいて、各 Web サイトを 0 から 100 でスコア付けします。
3. **リードを管理します。** CRM で取引の段階、やり取り、リマインダーを追跡します。
4. **手を差し伸べてください。** 各見込み顧客に合わせたメッセージと PDF Web サイト監査を準備します。

## 特徴

- 企業ごとに単一の記録を保持し、診療所や学校などの公的機関を除外します。
- Web サイトのスコアとモバイルのスクリーンショットを確認します。
- 企業の Web サイトから電子メール アドレスとソーシャル プロフィールを収集します。
- どの取引が期限を過ぎているのか、次に誰に連絡すればよいのかを確認します。
- Excel と Google スプレッドシートにエクスポートします。
- 携帯電話で Moneysearch をアプリとして開きます。
- PDF の Web サイト監査を見込み顧客と共有します。

<details>
<summary>始めましょう</summary>

1. **コンピューターを準備します。** インストール [Node.js 24](https://nodejs.org/).
2. **依存関係をインストールします。**

   ```bash
   npm install
   npm run browsers
   ```

   2 番目のコマンドは、Moneysearch が Web サイトを確認するために使用するブラウザをダウンロードします。一度実行してください。

3. **Moneysearchを起動します。**

   ```bash
   npm start
   ```

4. **開ける** [http://localhost:5180](http://localhost:5180)。同じコンピュータからサインインせずにアクセスできます。

### オプションのセットアップ

- **ショートカットとアイコン。** 走る `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` Moneysearch ショートカットをデスクトップとスタート メニューに追加します。
- **まずはWindowsから。** 走る `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **携帯電話からアクセスしてください。** 走る `tailscale serve --bg 5180`, 次に、Chrome で Tailscale が提供するアドレスを開き、選択します **アプリをインストールする**.
- **AI - アシストメール。** Ollama をインストールすると、Moneysearch でスクリーンショットから Web サイトのデザインを確認し、メールの下書きを書き直すことができます。

見る [ドキュメント/ DEVELOPMENT.md](docs/DEVELOPMENT.md) 詳細については。

</details>
