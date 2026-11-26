[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · **한국어** · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**새로운 고객을 찾으세요.** Moneysearch는 개선이 필요한 웹사이트가 있는 비즈니스를 찾고 서명된 계약을 통해 각 리드를 관리하는 데 도움을 줍니다. 유료 구독이나 API 키가 필요하지 않고 컴퓨터에서 무료로 실행되며 30개 이상의 비즈니스 카테고리를 검색할 수 있습니다.

## 작동 원리

1. **찾다.** 도시 및 업종별로 지도 목록에서 업체를 찾아보세요.
2. **검토.** 속도, 모바일 레이아웃, 방문자가 문의를 제출하는 방법을 기준으로 각 웹사이트에 0에서 100까지 점수를 매깁니다.
3. **리드를 관리하세요.** CRM에서 거래 단계, 상호 작용 및 알림을 추적하세요.
4. **손을 뻗으세요.** 각 잠재 고객에 맞는 메시지와 PDF 웹사이트 감사를 준비하세요.

## 특징

- 기업별로 단일 기록을 유지하고 진료소, 학교 등 공공기관은 걸러냅니다.
- 웹사이트 점수와 모바일 스크린샷을 검토하세요.
- 회사 웹사이트에서 이메일 주소와 소셜 프로필을 수집하세요.
- 기한이 지난 거래와 다음에 연락할 사람을 확인하세요.
- Excel 및 Google 스프레드시트로 내보냅니다.
- 휴대폰에서 Moneysearch를 앱으로 엽니다.
- 잠재 고객과 PDF 웹사이트 감사를 공유하세요.

<details>
<summary>시작하기</summary>

1. **컴퓨터를 준비하세요.** 설치하다 [Node.js 24](https://nodejs.org/).
2. **종속성을 설치합니다.**

   ```bash
   npm install
   npm run browsers
   ```

   두 번째 명령은 Moneysearch가 웹 사이트를 검토하는 데 사용하는 브라우저를 다운로드합니다. 한 번 실행해 보세요.

3. **Moneysearch를 시작합니다.**

   ```bash
   npm start
   ```

4. **열려 있는** [http://localhost:5180](http://localhost:5180). 로그인하지 않고도 동일한 컴퓨터에서 액세스할 수 있습니다.

### 선택적 설정

- **바로가기와 아이콘입니다.** 달리다 `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` 데스크탑과 시작 메뉴에 Moneysearch 바로가기를 추가합니다.
- **Windows로 시작하세요.** 달리다 `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **휴대전화에서 액세스하세요.** 달리다 `tailscale serve --bg 5180`, 그런 다음 Chrome에서 Tailscale가 제공하는 주소를 열고 선택하십시오. **앱 설치**.
- **AI -지원 이메일.** Moneysearch가 스크린샷에서 웹사이트 디자인을 검토하고 이메일 초안을 다시 작성할 수 있도록 하려면 Ollama를 설치하세요.

보다 [문서/DEVELOPMENT.md](docs/DEVELOPMENT.md) 자세한 내용은

</details>
