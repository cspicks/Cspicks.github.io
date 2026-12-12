/*!
 * tariff.js — 한국전력 주택용 전기요금 계산 엔진 (순수 함수, DOM 의존 없음)
 *
 * 기준
 *  - 기본요금·전력량요금: 전기공급약관 별표1 「주택용 전력」 (2023-11-09 시행 단가, 이후 동결)
 *  - 기후환경요금 9.0원/kWh, 연료비조정요금 2026년 4분기 +5.0원/kWh
 *  - 부가가치세 10%, 전력산업기반기금 2.7% (2025-07-01 시행), 10원 미만 절사
 *  - 하계(7~8월)·동계(12~2월) 월 1,000kWh 초과분은 슈퍼유저 요금
 *  - 복지할인(대가족·3자녀·출산가구 30% 월 16,000원 한도 등)은 전기요금계에서 차감
 */
(function (global) {
  'use strict';

  var VERSION = '2026.4Q';

  var TARIFF = {
    low: {
      name: '주택용 저압',
      base: [910, 1600, 7300],
      energy: [120.0, 214.6, 307.3],
      superuser: 736.2
    },
    high: {
      name: '주택용 고압',
      base: [730, 1260, 6060],
      energy: [105.0, 174.0, 242.3],
      superuser: 601.3
    }
  };

  // 누진 구간 상한: [1단계 상한, 2단계 상한]
  var TIERS = {
    other: [200, 400],
    summer: [300, 450],
    winter: [200, 400]
  };

  var SEASON_NAME = {
    other: '기타계절 (1~6월·9~11월)',
    summer: '하계 (7~8월)',
    winter: '동계 (12~2월)'
  };

  var RATES = {
    climateFee: 9.0,   // 원/kWh
    fuelAdj: 5.0,      // 원/kWh, 2026년 4분기 고시
    vat: 0.10,
    fund: 0.027,       // 2025-07-01부터 3.2% → 2.7%
    superuserFrom: 1000,
    minCharge: 1000    // 월간 최저요금(주택용)
  };

  var DISCOUNTS = {
    none: { label: '해당 없음', type: 'none', desc: '' },
    family3: {
      label: '3자녀 이상 가구',
      type: 'rate', rate: 0.30, cap: 16000,
      desc: '자녀·손자녀 3인 이상, 전기요금계의 30% (월 16,000원 한도)'
    },
    bigfamily: {
      label: '대가족 (5인 이상)',
      type: 'rate', rate: 0.30, cap: 16000,
      desc: '주민등록상 가구원 5인 이상, 전기요금계의 30% (월 16,000원 한도)'
    },
    birth: {
      label: '출산가구 (영아 3년 미만)',
      type: 'rate', rate: 0.30, cap: 16000,
      desc: '출생일로부터 3년 미만 영아 포함, 전기요금계의 30% (월 16,000원 한도)'
    },
    basic_livelihood: {
      label: '기초생활수급 (생계·의료)',
      type: 'fixed', cap: 16000, summerCap: 20000,
      desc: '월 16,000원 한도, 여름철(6~8월) 20,000원'
    },
    basic_housing: {
      label: '기초생활수급 (주거·교육)',
      type: 'fixed', cap: 10000, summerCap: 12000,
      desc: '월 10,000원 한도, 여름철 12,000원'
    },
    near_poor: {
      label: '차상위계층',
      type: 'fixed', cap: 8000, summerCap: 10000,
      desc: '월 8,000원 한도, 여름철 10,000원'
    },
    disabled: {
      label: '장애인·국가유공자',
      type: 'fixed', cap: 16000, summerCap: 20000,
      desc: '월 16,000원 한도, 여름철 20,000원'
    }
  };

  function floor10(x) {
    return Math.floor(x / 10) * 10;
  }

  function tierOf(usage, season) {
    var t = TIERS[season] || TIERS.other;
    if (usage <= t[0]) return 1;
    if (usage <= t[1]) return 2;
    return 3;
  }

  /**
   * @param {number} usage 월 사용량(kWh)
   * @param {{voltage?:string, season?:string, discount?:string}} [opts]
   */
  function calcBill(usage, opts) {
    opts = opts || {};
    var voltage = TARIFF[opts.voltage] ? opts.voltage : 'low';
    var season = TIERS[opts.season] ? opts.season : 'other';
    var discountKey = DISCOUNTS[opts.discount] ? opts.discount : 'none';
    var t = TARIFF[voltage];
    var limits = TIERS[season];
    var kwh = Math.max(0, Number(usage) || 0);

    var tier = tierOf(kwh, season);
    var base = t.base[tier - 1];

    // 구간별 전력량요금
    var segments = [];
    var bounds = [limits[0], limits[1], Infinity];
    var prev = 0;
    for (var i = 0; i < 3; i++) {
      var width = bounds[i] - prev;
      var qty = Math.min(kwh - prev > 0 ? kwh - prev : 0, width);
      if (qty > 0) {
        segments.push({
          tier: i + 1,
          from: prev,
          to: prev + qty,
          qty: qty,
          rate: t.energy[i],
          amount: qty * t.energy[i]
        });
      }
      prev = bounds[i];
      if (kwh <= prev) break;
    }

    // 슈퍼유저 (하계·동계 1,000kWh 초과분)
    var superuserKwh = 0;
    if ((season === 'summer' || season === 'winter') && kwh > RATES.superuserFrom) {
      superuserKwh = kwh - RATES.superuserFrom;
      var remain = superuserKwh;
      for (var j = segments.length - 1; j >= 0 && remain > 0; j--) {
        if (segments[j].tier === 3) {
          var take = Math.min(segments[j].qty, remain);
          segments[j].qty -= take;
          segments[j].to -= take;
          segments[j].amount = segments[j].qty * segments[j].rate;
          remain -= take;
        }
      }
      segments = segments.filter(function (s) { return s.qty > 0; });
      segments.push({
        tier: 'super',
        from: RATES.superuserFrom,
        to: kwh,
        qty: superuserKwh,
        rate: t.superuser,
        amount: superuserKwh * t.superuser
      });
    }

    var energy = segments.reduce(function (sum, s) { return sum + s.amount; }, 0);
    var climate = kwh * RATES.climateFee;
    var fuel = kwh * RATES.fuelAdj;
    var gross = base + energy + climate + fuel;

    var rule = DISCOUNTS[discountKey];
    var discountAmount = 0;
    if (rule.type === 'rate') {
      discountAmount = Math.min(gross * rule.rate, rule.cap);
    } else if (rule.type === 'fixed') {
      var cap = (season === 'summer' && rule.summerCap) ? rule.summerCap : rule.cap;
      discountAmount = Math.min(gross, cap);
    }

    var net = Math.max(0, gross - discountAmount);
    var vat = net * RATES.vat;
    var fund = floor10(net * RATES.fund);
    var total = floor10(net + vat + fund);
    // 월간 최저요금 1,000원(주택용). 복지할인으로 전액 감면된 경우에는 적용하지 않는다.
    if (kwh > 0 && discountAmount === 0 && total < RATES.minCharge) total = RATES.minCharge;

    return {
      usage: kwh,
      season: season,
      seasonName: SEASON_NAME[season],
      voltage: voltage,
      tier: tier,
      base: base,
      segments: segments,
      energy: energy,
      climate: climate,
      fuel: fuel,
      gross: gross,
      discountKey: discountKey,
      discountLabel: rule.label,
      discountAmount: discountAmount,
      net: net,
      vat: vat,
      fund: fund,
      total: total,
      unit: kwh > 0 ? total / kwh : 0,
      superuserKwh: superuserKwh
    };
  }

  /** 다음 누진 경계까지 남은 사용량과 1kWh 초과 시 증가액 */
  function nextTier(usage, opts) {
    opts = opts || {};
    var season = TIERS[opts.season] ? opts.season : 'other';
    var limits = TIERS[season];
    var kwh = Math.max(0, Number(usage) || 0);
    var target = null;
    if (kwh < limits[0]) target = limits[0];
    else if (kwh < limits[1]) target = limits[1];
    if (target === null) return null;
    var atLimit = calcBill(target, opts);
    var over = calcBill(target + 1, opts);
    return {
      boundary: target,
      remain: target - kwh,
      nextTier: tierOf(target + 1, season),
      bump: over.total - atLimit.total,
      baseJump: over.base - atLimit.base
    };
  }

  /** 가전 사용량(kWh/월) = 정격소비전력(W) × 하루 사용시간 × 30 ÷ 1000 */
  function applianceKwh(watts, hoursPerDay) {
    var w = Math.max(0, Number(watts) || 0);
    var h = Math.max(0, Number(hoursPerDay) || 0);
    return (w * h * 30) / 1000;
  }

  /** 가전 추가 사용이 청구액에 미치는 영향 (누진·부가세·기금 반영) */
  function marginal(usage, extraKwh, opts) {
    var before = calcBill(usage, opts);
    var after = calcBill(Number(usage) + Number(extraKwh), opts);
    return {
      before: before,
      after: after,
      added: after.total - before.total,
      addedKwh: Number(extraKwh),
      tierBefore: before.tier,
      tierAfter: after.tier
    };
  }

  function formatWon(n) {
    var v = Math.round(Number(n) || 0);
    return v.toLocaleString('ko-KR');
  }

  function seasonOfMonth(month) {
    var m = Number(month);
    if (m === 7 || m === 8) return 'summer';
    if (m === 12 || m === 1 || m === 2) return 'winter';
    return 'other';
  }

  global.KepcoTariff = {
    VERSION: VERSION,
    TARIFF: TARIFF,
    TIERS: TIERS,
    RATES: RATES,
    DISCOUNTS: DISCOUNTS,
    SEASON_NAME: SEASON_NAME,
    calcBill: calcBill,
    nextTier: nextTier,
    applianceKwh: applianceKwh,
    marginal: marginal,
    tierOf: tierOf,
    seasonOfMonth: seasonOfMonth,
    formatWon: formatWon,
    floor10: floor10
  };
})(typeof window !== 'undefined' ? window : this);
