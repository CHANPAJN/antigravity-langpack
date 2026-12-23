<div align="center">

# antigravity-langpack

<p>
  <b>✨ 한 번 설치하면 클라이언트가 업데이트되어도 번역이 풀리지 않습니다.</b><br />
  <b>Stable</b>은 물론 수시로 자동 업데이트되는 <b>Insiders</b>에서도 재패치 없이 한국어 UI가 그대로 유지됩니다 — <code>app.asar</code> 무개조 · macOS 공식 서명 유지.
</p>

**Google Antigravity**, **Antigravity IDE** 및 **공식 VS Code 확장(`Google.google-antigravity`)** 순수 텍스트 네이티브 한글화·다국어 언어팩(**15개 오프라인 사전 × 각 5,529개 항목**). IDE 호스트 언어팩 자동 동기화와 기본 언어팩이 지원하지 않는 **우측 Agent 패널 · Antigravity Settings · 마켓플레이스 · 슬래시 명령어 설명 · Swarm 보드 · 컨텍스트 메뉴 · 인라인 버튼** 실시간 번역을 동시에 처리합니다.

<p>
  <a href="../README.md">English</a> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <b>한국어</b> ·
  <a href="./README.ru.md">Русский</a>
</p>

<p>
  <a href="#아키텍처-및-프라이버시"><img src="./assets/badge-updates.svg" alt="앱 업데이트 후에도 번역 유지" /></a>
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-antigravity.svg?v=2.4x" alt="Antigravity 2.4X · IDE · VS Code" />
  <img src="./assets/badge-vscode.svg" alt="VS Code 공식 확장 지원" />
  <a href="#install-history"><img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-clones.svg?v=10834" alt="누적 고유 클론 수" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

<img src="./demo.gif" width="840" alt="antigravity-langpack Appearance Switcher" />

</div>

## 화면 미리보기 (워크스페이스 · 마켓플레이스 전체 한글화 · 15개 언어)

<p align="center">
  <img src="./assets/bento-ko.png" width="880" alt="한국어 워크스페이스 및 마켓플레이스 미리보기" />
</p>

<p align="center">
  <img src="./assets/locales-gallery.png" width="880" alt="15개 오프라인 언어팩 미리보기" />
</p>

## 설치

관리자 권한(`sudo`)이 필요하지 않습니다. 시스템에 `Node.js >= 22.13`이 없는 경우 공식 `SHASUMS256.txt` 검증을 거친 포터블 런타임을 `.runtime/` 폴더에 자동 구성합니다.

```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.sh | sh -s -- --lang ko
```

```powershell
# Windows (PowerShell)
$env:AGY_LANG='ko'; irm https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.ps1 | iex
```

**AI 프롬프트 한 줄 설치** ([AI_INSTALL.md](../AI_INSTALL.md))

```text
https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md 문서를 읽고 Antigravity 한국어 패치(ko)를 설치해 줘.
```

<details>
<summary><b>선택 사항 (Windows): 한 번에 세팅하기 (다국어 UI + 외부 프로세스 무침투 HUD 모니터)</b></summary>

Windows에서 컨텍스트 점유율, 캐시 적중률, 7일 토큰 사용 내역까지 함께 확인하고 싶다면 아래 통합 프롬프트를 복사해 에이전트에게 전달하세요:

```text
Antigravity 한국어 패치와 외부 HUD 모니터를 한 번에 설치해 줘:
1) https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md 문서를 읽고 한국어 언어팩(ko) 설치 및 활성화
2) https://github.com/CHANPAJN/antigravity-hud/blob/main/AI_INSTALL.md 문서를 읽고 src/ 폴더의 평문 C# 소스를 점검한 뒤 Windows 내장 csc.exe 로 Antigravity HUD 로컬 컴파일 및 실행
```

</details>

**소스 코드 클론 설치**

```bash
git clone https://github.com/CHANPAJN/antigravity-langpack.git
cd antigravity-langpack
node cli.mjs install --lang ko
```

## 사용법 및 CLI

**`설정 (Settings) → 모양 (Appearance)`** 에서 재시작 없이 **「표시 언어」** 를 즉시 전환할 수 있으며, 아래의 **「AI 사고 및 답변 언어 동기화」** 스위치(기본 꺼짐)로 에이전트 응답 언어를 함께 맞출 수 있습니다.

```bash
node cli.mjs status          # 데몬 상태 및 포트 확인
node cli.mjs lang ko         # 언어 즉시 전환 (en 입력 시 원본 영어 복원)
node cli.mjs stop            # 백그라운드 서비스 및 자동 시작 일시 중지 (설정 유지)
node cli.mjs start           # 백그라운드 서비스 다시 시작
node cli.mjs relaunch off    # 콜드 스타트 자동 재실행 끄기 (on 으로 다시 켜기)
node cli.mjs ai-lang on      # AI 사고·응답 언어 동기화 켜기 (off 로 끄기)
node cli.mjs sync-ai         # 읽기 전용 샌드박스 기반 신규 문구 증분 번역
node cli.mjs uninstall       # 제거 및 원본 영어 UI 즉시 복원 (~/.antigravity-langpack/install.sh --uninstall 지원)
```

## 아키텍처 및 프라이버시

- **클라이언트 자동 업데이트에도 풀리지 않는 번역 (재패치 불필요)**: 설치 폴더의 `app.asar`를 직접 수정하는 기존 패치는 클라이언트가 업데이트될 때마다 영어로 초기화되고 macOS 코드 서명 오류를 유발합니다. 본 도구는 사용자 폴더(`~/.antigravity-langpack`)에서 완전히 독립 실행되어 창이 열릴 때 사전을 동적으로 마운트하므로, 앱이 업데이트되어도 한국어 UI가 그대로 유지됩니다(신규 버전에 추가된 문구는 `node cli.mjs sync-ai`로 증분 번역 가능).
- **무침투 이벤트 구동**: `127.0.0.1` 단일 영구 CDP WebSocket 이벤트 스트림(유휴 CPU 약 `0.0%`)으로 동작하며 설치 파일이나 `app.asar`를 수정하지 않습니다.
- **DOM 격리 및 `WeakMap` 복원**: 코드 에디터, 터미널, 채팅 본문을 건드리지 않으며 `WeakMap` 매핑으로 창 재시작 없이 즉시 언어를 전환합니다.
- **기본 비활성화 원칙**: 백그라운드 수집, 자동 AI 번역, AI 언어 규칙 동기화는 모두 기본값 `false`이며 강제 종료(`SIGKILL` / `-Force`)를 절대 사용하지 않습니다.

## 함께 쓰기 좋은 경량 도구 (필요 시 개별 설치)

공식 클라이언트는 업데이트 주기가 빠르며 대화 분기(Fork)와 단계 패널 등 기본 기능을 빠르게 확충하고 있습니다. 언어 계층과 모니터링 계층을 물리적으로 분리해 요청 후킹이나 계정 자격 증명 접근을 원천 배제하고, 클라이언트 업데이트 시 흰 화면이나 먹통 현상을 방지합니다.

| 도구 | 역할 및 설계 경계 |
| :--- | :--- |
| **[antigravity-hud](https://github.com/CHANPAJN/antigravity-hud)** | Windows 네이티브 약 `236KB` 작업 표시줄·창 자석 부착형 플로팅 캡슐(내장 `csc.exe` 로컬 빌드). CDP 디버그 포트조차 건드리지 않고 오프라인 로그 읽기만으로 컨텍스트 비율, 캐시 적중률, 7일 장부 및 슬래시 명령어를 표시해 클라이언트 업데이트에 영향을 받지 않습니다. |
| **[chrome-live-for-antigravity](https://github.com/CHANPAJN/chrome-live-for-antigravity)** | 무의존성 순정 Chrome 로그인 세션 브리지 및 `0-Token` 인라인 실시간 화면 MCP 플러그인. |

## 누적 클론 추이

<a id="install-history"></a>
<p align="center">
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/clone-history.svg?v=10834" width="880" alt="누적 고유 Git 클론 추이" />
</p>

## 라이선스

[MIT License](../LICENSE) 라이선스를 따릅니다.
