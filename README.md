# 전기요금 계산소 — cspicks.github.io

한국전력 주택용 누진제 전기요금 계산기와 가전 에너지소비효율 비교 사이트입니다.
빌드 도구 없이 동작하는 순수 HTML/CSS/JS라서 GitHub Pages에 그대로 올리면 됩니다.

- 배포 주소(예정): https://cspicks.github.io/
- 계산 기준: 2026년 4분기 전기요금표 (기본요금·전력량요금은 2023-11-09 시행 단가)
- 외부 라이브러리·CDN·폰트 요청 없음. 모든 계산은 브라우저에서만 수행.

## 폴더 구조

```
index.html                         메인(계산기·시뮬레이터·비교 카드·요금표·FAQ)
guide/refrigerator.html            냉장고 1등급 vs 3등급
guide/aircon.html                  에어컨 전기요금(26도·인버터·제습)
guide/dryer-washer.html            건조기·세탁기
guide/dehumidifier-airpurifier.html 제습기·공기청정기
guide/energy-labels.html           효율등급 라벨 읽는 법
about.html · privacy.html · terms.html · 404.html
assets/css/style.css               전체 스타일(반응형, 다크모드 없음)
assets/js/tariff.js                요금 계산 엔진(순수 함수, DOM 무관)
assets/js/app.js                   계산기·시뮬레이터 UI
assets/js/affiliate.js             쿠팡파트너스 링크 적용
assets/js/data.js                  appliances.json 폴백(오프라인용)
data/appliances.json               가전 등급 기준·대표 소비전력(API 갱신 대상)
data/products.json                 제휴 링크 목록
scripts/fetch_energy_api.py        공공데이터포털 API로 appliances.json 갱신
sitemap.xml · robots.txt · favicon.svg · .nojekyll
```

## 배포

```bash
cd sites/cspicks.github.io
git init                       # cspicks.github.io 저장소를 처음 올릴 때
git add .
git commit -m "전기요금 계산기 사이트"
git branch -M main
git remote add origin git@github.com:cspicks/cspicks.github.io.git
git push -u origin main
```

GitHub 저장소 Settings → Pages → Source를 `Deploy from a branch` / `main` / `/ (root)`로 두면
1~2분 뒤 https://cspicks.github.io/ 에서 열립니다. `.nojekyll`이 있어 Jekyll 처리를 건너뜁니다.

## 자주 바꾸는 것

### 1) 쿠팡파트너스 링크

`data/products.json`의 `items.<키>.partnerUrl`에 `https://link.coupang.com/a/XXXX` 형태의
단축 링크를 붙여넣으면 코드 수정 없이 모든 버튼에 반영됩니다. 비워 두면 쿠팡 검색 URL로 연결됩니다.
`meta.partnerTag`에 추적 태그를 넣으면 검색 URL 뒤에 `&tag=`로 붙습니다.

### 2) 애드센스

`index.html` 등 각 페이지 `<head>`의 주석 처리된 블록에서
`ca-pub-XXXXXXXXXXXXXXXX`을 실제 게시자 ID로 바꾸고 주석을 풀면 됩니다.
광고 단위는 `class="ad-slot"` 컨테이너 안에 넣으세요. 컨테이너마다 최소 높이가 잡혀 있어
광고가 늦게 로드돼도 레이아웃이 밀리지 않습니다. 슬롯 위치:

- 메인: 히어로 아래(leaderboard), 비교 카드 위(rectangle), FAQ 위(inline)
- 가이드: 본문 인트로 아래, 하단 추천 섹션

`ads.txt`는 게시자 ID가 확정된 뒤 `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`
한 줄로 추가하면 됩니다.

### 3) 요금표가 바뀔 때

`assets/js/tariff.js`의 `TARIFF`, `TIERS`, `RATES` 세 상수만 고치면 계산기·시뮬레이터·안내 문구가
모두 함께 바뀝니다. 요금 개정 시 `about.html`의 갱신 이력과 각 페이지 하단 기준일도 같이 고쳐 주세요.

```js
var RATES = { climateFee: 9.0, fuelAdj: 5.0, vat: 0.10, fund: 0.027, superuserFrom: 1000, minCharge: 1000 };
```

### 4) 공공데이터 API로 제품 데이터 갱신

```bash
export DATA_GO_KR_SERVICE_KEY="발급받은 키"
python3 scripts/fetch_energy_api.py --dry-run    # 먼저 확인
python3 scripts/fetch_energy_api.py              # data/appliances.json 갱신
python3 scripts/fetch_energy_api.py --test       # 파서 자체 점검(키 불필요)
```

키 발급: https://www.data.go.kr/data/15083315/fileData.do (한국에너지공단_에너지소비효율등급제도 기기부문 제품정보)
갱신 결과는 `data/appliances.json`의 `products` 배열과 `meta.apiSync`에 남고, 사이트는 이 JSON을
먼저 읽고 실패하면 `assets/js/data.js`의 폴백을 씁니다. 매일 자동 갱신을 원하면 서버 cron이나
GitHub Actions에서 위 명령을 돌리고 커밋하면 됩니다(액션에는 저장소 시크릿으로 키를 넣으세요).

## 검증

이 저장소를 만들 때 확인한 항목입니다.

- 계산 엔진: 공개된 청구액 예시 12건(100~1,200kWh, 하계·동계·슈퍼유저 포함)과 전부 일치
- JS 엔진 ↔ 파이썬 참조 구현: 840개 조합(사용량 28 × 계절 3 × 계약 2 × 할인 5) 완전 일치
- DOM 스모크 테스트: 초기 렌더, 입력·슬라이더·칩, 복지할인, 계절 전환, 가전·등급·시간 변경, 제휴 링크
- 정적 검증: 10개 페이지 태그 균형, 내부 링크·앵커, label/for, JSON-LD 파싱, sitemap 일치
- 가이드 본문 분량: 1,561~2,474자(한글 기준, 1,500자 이상)

## 주의

- 계산 결과는 참고용입니다. 검침일·TV수신료·연체료·자동이체 할인·필수사용량 공제는 반영하지 않습니다.
- 한국전력공사·한국에너지공단과 제휴 관계가 없는 개인 정보 사이트입니다.
- 이 사이트는 쿠팡파트너스 활동의 일환으로 수수료를 받을 수 있습니다.
