# Stardust for Mac

[English](../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **한국어**

Stardust는 《flOw》에서 영감을 받아 천싱한(陈星汉, Jenova Chen) 님께 경의를 표하는 마음으로 만들었습니다. PSP로 《flOw》를 플레이하며 보낸 즐거운 시간이 지금도 기억에 남습니다.

[화면 보호기 다운로드(0.2.0)](https://github.com/karas-0401/Stardust-for-Mac/releases/download/v0.2.0/Stardust-0.2.0.zip) · [릴리스 내역](https://github.com/karas-0401/Stardust-for-Mac/releases) · [웹에서 플레이하기](https://karas.studio/lab/stardust) · [표지 일러스트](../assets/poster.webp)

<p align="center">
  <img src="../assets/ice.gif" width="32%" alt="얼음처럼 푸른 성운에서 황금빛 먹이를 향해 헤엄치는 별가루">
  <img src="../assets/fire.gif" width="32%" alt="불타듯 붉은 성운에서 방향을 틀어 빛나는 생물을 쫓는 별가루">
  <img src="../assets/calm.gif" width="32%" alt="고요한 성운에서 천천히 회전하며 떠다니는 꽃 모양의 생물">
</p>

**Apple Silicon 탑재 Mac · macOS 14 이상 · 오프라인 실행 · 소리 없음 · 비상업적 이용**

## 설치

1. ZIP 파일을 다운로드하고 압축을 푼 뒤 `Stardust for Mac` 폴더를 엽니다. 업데이트하는 경우 먼저 시스템 설정을 종료하고 이전 버전을 백업하세요.
2. `Stardust.saver`를 이중 클릭하고 macOS 안내에 따라 설치합니다.
3. 시스템 설정에서 ‘화면 보호기’를 검색한 다음 Stardust를 선택하고 미리 봅니다.

이 시험판은 로컬에서 임시 서명했으며 Apple의 공증을 받지 않았습니다. macOS에서 설치를 차단하면 시스템 보안 기능을 켜 둔 상태로 아래 안내에 따라 소스에서 직접 빌드할 수 있습니다.

제거하려면 다른 화면 보호기를 선택한 다음 설치 위치인 `~/Library/Screen Savers/` 또는 `/Library/Screen Savers/` 밖으로 `Stardust.saver`를 옮기세요.

## 작동 방식

- 실행할 때마다 일곱 은하 중 하나와 시작 레벨이 무작위로 정해집니다. 가끔 빅뱅 장면으로 시작하며, ‘동작 줄이기’를 켜면 이 장면을 건너뜁니다.
- 주인공은 스스로 먹이를 찾아 성장하고 다음 은하로 이동합니다. 먹이를 먹는 순간 잠시 멈추지만 주변의 별가루는 계속 움직입니다.
- WebGL 2로 장면을 실시간 렌더링합니다. 시뮬레이션은 초당 60단계로 진행되며 목표 프레임률은 30 fps입니다. 인터넷 연결이나 로그인, 별도 조작이 필요 없습니다.
- 같은 화면 보호기 프로세스에서 실행되는 여러 전체 화면은 하나의 시뮬레이션을 공유하며 동일한 프레임을 표시합니다. 16∶9 영상을 중앙에 맞춰 화면을 채우므로 화면 비율이 다르면 가장자리가 잘립니다. 별도 프로세스와 시스템 설정의 미리보기는 각각 독립적으로 실행됩니다.
- 디스플레이가 여러 대일 때는 1920×1080으로 시작합니다. 부하가 지속되면 해상도를 1600×900, 1280×720 순으로 낮추고 부하가 줄면 단계적으로 복원합니다.

## 소스에서 빌드하기

Apple Silicon 탑재 Mac, Xcode 도구 모음, Node.js 24, npm이 필요합니다.

```sh
git clone https://github.com/karas-0401/Stardust-for-Mac.git
cd Stardust-for-Mac
npm ci --ignore-scripts
npm run check
npm run build
```

빌드하면 `out/Stardust.saver`와 `out/Stardust-0.2.0.zip`이 생성됩니다. 화면 보호기가 자동으로 설치되지는 않습니다.

데스크탑에 로그인한 상태에서 `npm test`를 실행하면 다시 빌드한 뒤 ZIP 파일에서 플러그인을 불러옵니다. 로컬 서명, 라이선스 파일, 화면 갱신, 디스플레이 간 동기화, 잠자기 및 깨우기 시뮬레이션, 부하가 높을 때의 해상도 조절을 확인합니다. 테스트 스크린샷은 임시 디렉터리에 저장됩니다. 실제 잠금 화면에서의 동작은 Mac에서 별도로 확인하세요.

[네이티브 뷰](../native/ScreenSaver.m)가 시간 관리와 다중 디스플레이 출력을 담당합니다. [장면 진입점](../src/scene.ts)에서 [생물 시뮬레이션](../src/simulation.ts)과 [렌더링](../src/renderer.ts)을 제어합니다. 일곱 은하에 사는 생물의 형태는 [src/beings](../src/beings)에 정의되어 있습니다.

## 라이선스 및 저작권 표시

Required Notice: Copyright (c) 2026 Karas (https://karas.studio)

소스 코드는 [PolyForm Noncommercial License 1.0.0](../LICENSE)에 따라 공개합니다. 개인적인 사용과 학습, 비상업적 목적의 수정 및 공유를 환영합니다. 상업적 용도로 사용하려면 사전에 [Karas](https://karas.studio)에게 연락해 별도 허가를 받으세요.

수정본을 포함해 이 프로젝트의 전부 또는 일부를 배포할 때는 [NOTICE](../NOTICE)에서 `Required Notice:`로 시작하는 줄과 라이선스 전문 또는 [라이선스 링크](https://polyformproject.org/licenses/noncommercial/1.0.0)를 받는 사람에게 함께 전달하세요. 구체적인 조건은 라이선스 원문을 따릅니다. 이 라이선스는 이 프로젝트에만 적용되며 karas.studio의 다른 작품에는 적용되지 않습니다. 타사 구성 요소에는 각자의 라이선스가 적용됩니다.
