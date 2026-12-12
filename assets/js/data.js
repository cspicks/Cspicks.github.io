/* data/appliances.json 과 같은 내용의 폴백입니다. JSON을 불러오지 못할 때만 사용됩니다. */
window.APPLIANCE_FALLBACK = {
  "meta": {
    "schemaVersion": 2,
    "updatedAt": "2026-12-12",
    "currency": "KRW",
    "tariff": "주택용 전력(저압/고압), 2023-11-09 시행 단가 · 기후환경 9원 · 연료비조정 2026년 4분기 +5원 · 부가세 10% · 기금 2.7%",
    "source": [
      "한국에너지공단 효율관리기자재 운용규정(기후에너지환경부고시 제2026-137호) 별표1 소비효율등급부여기준",
      "공공데이터포털 한국에너지공단_에너지소비효율등급제도 기기부문 제품정보(15083315)",
      "한국전력공사 전기공급약관 별표1 주택용 전력 요금표"
    ],
    "note": "등급별 소비전력은 등급 기준과 대표 용량·사용패턴으로 계산한 추정값입니다. 실제 제품의 라벨(월간소비전력량)을 확인하세요.",
    "grades": [
      1,
      3,
      5
    ]
  },
  "categories": [
    {
      "id": "refrigerator",
      "name": "냉장고",
      "emoji": "🧊",
      "pattern": "보정유효내용적 400L · 24시간 가동",
      "watts": [
        30,
        44,
        58
      ],
      "hoursPerDay": 24,
      "defaultSeason": "other",
      "monthsPerYear": 12,
      "monthlyKwh": [
        21.6,
        31.7,
        41.8
      ],
      "gradeMetric": "월간소비전력량(Wh) ÷ 보정유효내용적(L)",
      "gradeBasis": "1등급 R≤65 · 3등급 90<R≤170 · 5등급 250<R≤380 (냉동냉장고 500L 미만)",
      "tip": "문 여닫는 횟수와 설치 위치(벽에서 10cm 이상)가 등급만큼 큰 변수입니다.",
      "guide": "guide/refrigerator.html",
      "affiliateKey": "refrigerator",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "other",
        "addedBill": [
          5570,
          8170,
          10780
        ]
      }
    },
    {
      "id": "kimchi",
      "name": "김치냉장고",
      "emoji": "🥬",
      "pattern": "보정유효내용적 300L · 24시간 가동",
      "watts": [
        18,
        26,
        34
      ],
      "hoursPerDay": 24,
      "defaultSeason": "other",
      "monthsPerYear": 12,
      "monthlyKwh": [
        13.0,
        18.7,
        24.5
      ],
      "gradeMetric": "월간소비전력량(Wh) ÷ 보정유효내용적(L)",
      "gradeBasis": "1등급 R<47 · 3등급 57≤R<72 · 5등급 86≤R<100 (300L 미만·3도어 이하)",
      "tip": "뚜껑형보다 스탠드형이, 문이 많을수록 손실이 큽니다.",
      "guide": "guide/refrigerator.html",
      "affiliateKey": "kimchi",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "other",
        "addedBill": [
          3350,
          4820,
          6310
        ]
      }
    },
    {
      "id": "aircon-wall",
      "name": "에어컨 (벽걸이)",
      "emoji": "❄️",
      "pattern": "냉방능력 2.3kW · 하루 4시간 · 7~8월",
      "watts": [
        550,
        660,
        790
      ],
      "hoursPerDay": 4,
      "defaultSeason": "summer",
      "monthsPerYear": 2,
      "monthlyKwh": [
        66.0,
        79.2,
        94.8
      ],
      "gradeMetric": "냉방기간에너지소비효율(CSPF)",
      "gradeBasis": "CSPF가 높을수록 상위 등급 (4kW 미만 최저기준 5.36)",
      "tip": "설정온도 1℃를 올리면 소비전력이 약 5~7% 줄어듭니다.",
      "guide": "guide/aircon.html",
      "affiliateKey": "aircon-wall",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "summer",
        "addedBill": [
          17000,
          20400,
          24430
        ]
      }
    },
    {
      "id": "aircon-stand",
      "name": "에어컨 (스탠드)",
      "emoji": "🌀",
      "pattern": "냉방능력 6.3kW · 하루 4시간 · 7~8월",
      "watts": [
        1300,
        1560,
        1870
      ],
      "hoursPerDay": 4,
      "defaultSeason": "summer",
      "monthsPerYear": 2,
      "monthlyKwh": [
        156.0,
        187.2,
        224.4
      ],
      "gradeMetric": "냉방기간에너지소비효율(CSPF)",
      "gradeBasis": "CSPF가 높을수록 상위 등급 (4~10kW 최저기준 4.90)",
      "tip": "필터 청소만 해도 풍량이 살아나 같은 온도에 전기를 덜 씁니다.",
      "guide": "guide/aircon.html",
      "affiliateKey": "aircon-stand",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "summer",
        "addedBill": [
          52470,
          63760,
          77230
        ]
      }
    },
    {
      "id": "dehumidifier",
      "name": "제습기",
      "emoji": "💧",
      "pattern": "1일 제습량 16L · 하루 6시간 · 6~8월",
      "watts": [
        230,
        290,
        350
      ],
      "hoursPerDay": 6,
      "defaultSeason": "summer",
      "monthsPerYear": 3,
      "monthlyKwh": [
        41.4,
        52.2,
        63.0
      ],
      "gradeMetric": "제습효율(L/kWh)",
      "gradeBasis": "1등급 2.60L/kWh 이상 (2024-07-01 기준) · 최저 1.40L/kWh",
      "tip": "창문을 닫고 문을 열어 두면 제습량보다 전기만 더 듭니다.",
      "guide": "guide/dehumidifier-airpurifier.html",
      "affiliateKey": "dehumidifier",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "summer",
        "addedBill": [
          10670,
          13440,
          16230
        ]
      }
    },
    {
      "id": "airpurifier",
      "name": "공기청정기",
      "emoji": "🌬️",
      "pattern": "표준사용면적 60㎡ · 24시간 가동",
      "watts": [
        26,
        45,
        68
      ],
      "hoursPerDay": 24,
      "defaultSeason": "other",
      "monthsPerYear": 12,
      "monthlyKwh": [
        18.7,
        32.4,
        49.0
      ],
      "gradeMetric": "1㎡당 소비전력(W/㎡)",
      "gradeBasis": "1㎡당 소비전력: 1등급 0.45W/㎡ 이하 · 3등급 1.24W/㎡ 이하 (2025-01-01 기준)",
      "tip": "필터가 막히면 같은 청정도에 더 많은 전력이 듭니다.",
      "guide": "guide/dehumidifier-airpurifier.html",
      "affiliateKey": "airpurifier",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "other",
        "addedBill": [
          4820,
          8350,
          12630
        ]
      }
    },
    {
      "id": "dryer",
      "name": "의류건조기",
      "emoji": "👕",
      "pattern": "표준건조용량 9kg 히트펌프 · 하루 1.5시간",
      "watts": [
        800,
        1080,
        1360
      ],
      "hoursPerDay": 1.5,
      "defaultSeason": "other",
      "monthsPerYear": 12,
      "monthlyKwh": [
        36.0,
        48.6,
        61.2
      ],
      "gradeMetric": "1kg당 소비전력량(Wh/kg^0.8)",
      "gradeBasis": "히트펌프식 1등급이 가장 낮고 히터식이 가장 높음",
      "tip": "탈수 시간을 1단계 올리면 건조 시간이 줄어 총전력이 내려갑니다.",
      "guide": "guide/dryer-washer.html",
      "affiliateKey": "dryer",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "other",
        "addedBill": [
          9280,
          12520,
          23370
        ]
      }
    },
    {
      "id": "washer",
      "name": "세탁기 (드럼)",
      "emoji": "🧺",
      "pattern": "표준세탁용량 9kg · 하루 1시간",
      "watts": [
        450,
        540,
        680
      ],
      "hoursPerDay": 1,
      "defaultSeason": "other",
      "monthsPerYear": 12,
      "monthlyKwh": [
        13.5,
        16.2,
        20.4
      ],
      "gradeMetric": "1kg당 소비전력량(Wh/kg)",
      "gradeBasis": "1kg당 소비전력량이 낮을수록 상위 등급",
      "tip": "찬물 세탁은 온수 세탁보다 세탁 에너지를 70% 이상 줄입니다.",
      "guide": "guide/dryer-washer.html",
      "affiliateKey": "washer",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "other",
        "addedBill": [
          3480,
          4180,
          5250
        ]
      }
    },
    {
      "id": "tv",
      "name": "TV (55형)",
      "emoji": "📺",
      "pattern": "55인치 · 하루 5시간",
      "watts": [
        100,
        115,
        135
      ],
      "hoursPerDay": 5,
      "defaultSeason": "other",
      "monthsPerYear": 12,
      "monthlyKwh": [
        15.0,
        17.2,
        20.2
      ],
      "gradeMetric": "화면면적당 소비전력(W/㎡)",
      "gradeBasis": "화면면적당 소비전력이 낮을수록 상위 등급",
      "tip": "밝기 자동 조절과 대기전력 차단 멀티탭이 효과적입니다.",
      "guide": "guide/energy-labels.html",
      "affiliateKey": "tv",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "other",
        "addedBill": [
          3870,
          4430,
          5200
        ]
      }
    },
    {
      "id": "ricecooker",
      "name": "전기밥솥",
      "emoji": "🍚",
      "pattern": "6인용 · 취사+보온 하루 6시간",
      "watts": [
        75,
        85,
        100
      ],
      "hoursPerDay": 6,
      "defaultSeason": "other",
      "monthsPerYear": 12,
      "monthlyKwh": [
        13.5,
        15.3,
        18.0
      ],
      "gradeMetric": "효율등급 표시 대상 아님",
      "gradeBasis": "대기전력만 관리(보온 시간을 줄이는 것이 가장 큼)",
      "tip": "보온 6시간이면 취사 1회보다 전기를 더 쓸 수 있습니다.",
      "guide": "guide/energy-labels.html",
      "affiliateKey": "ricecooker",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "other",
        "addedBill": [
          3480,
          3940,
          4640
        ]
      }
    },
    {
      "id": "heater",
      "name": "온풍기·히터",
      "emoji": "🔥",
      "pattern": "2kW · 하루 4시간 · 12~2월",
      "watts": [
        2000,
        2000,
        2000
      ],
      "hoursPerDay": 4,
      "defaultSeason": "winter",
      "monthsPerYear": 3,
      "monthlyKwh": [
        240.0,
        240.0,
        240.0
      ],
      "gradeMetric": "효율등급 표시 대상 아님",
      "gradeBasis": "전기히터는 소비전력이 정격 그대로 나옵니다(2kW=2kWh/h)",
      "tip": "전기히터는 1시간에 2kWh, 누진 3단계에서는 시간당 800원이 넘습니다.",
      "guide": "guide/energy-labels.html",
      "affiliateKey": "heater",
      "baseline": {
        "usageKwh": 350.0,
        "voltage": "low",
        "season": "winter",
        "addedBill": [
          88110,
          88110,
          88110
        ]
      }
    }
  ]
};
