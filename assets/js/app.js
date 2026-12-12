/*!
 * app.js — 메인 화면 상호작용 (계산기 · 가전 시뮬레이터)
 * 의존: tariff.js, data.js(폴백), affiliate.js
 */
(function (global) {
  'use strict';

  var K = global.KepcoTariff;
  if (!K) return;

  var doc = global.document;
  var $ = function (id) { return doc.getElementById(id); };
  var won = K.formatWon;

  var state = {
    usage: 350,
    voltage: 'low',
    season: 'other',
    discount: 'none',
    sim: { id: 'refrigerator', grade: 3, watts: 44, hours: 24, months: 12, name: '냉장고' }
  };

  var appliances = []; // data/appliances.json categories

  /* ---------------- 유틸 ---------------- */

  function num(v, fallback) {
    var n = Number(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : fallback;
  }

  function el(tag, className, text) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function setText(id, text) {
    var node = $(id);
    if (node) node.textContent = text;
  }

  function setClass(id, className) {
    var node = $(id);
    if (node) node.className = className;
  }

  /* ---------------- 계산기 ---------------- */

  function readForm() {
    var usageInput = $('usage');
    if (usageInput) {
      var raw = String(usageInput.value).trim();
      state.usage = raw === '' ? 0 : Math.min(3000, Math.max(0, num(raw, 0)));
    }
    var seasonRadio = doc.querySelector('input[name="season"]:checked');
    if (seasonRadio) state.season = seasonRadio.value;
    var voltRadio = doc.querySelector('input[name="voltage"]:checked');
    if (voltRadio) state.voltage = voltRadio.value;
    var discountSelect = $('discount');
    if (discountSelect) state.discount = discountSelect.value;
  }

  function opts() {
    return { voltage: state.voltage, season: state.season, discount: state.discount };
  }

  function renderBill() {
    var r = K.calcBill(state.usage, opts());

    setText('result-total', won(r.total));
    setText('result-unit', '1kWh당 ' + won(Math.round(r.unit)) + '원');
    var tierNode = $('result-tier');
    if (tierNode) {
      tierNode.textContent = r.tier + '단계' + (r.superuserKwh > 0 ? ' + 슈퍼유저' : '');
      tierNode.className = 'tier-pill t' + r.tier;
    }
    setText('result-season', K.SEASON_NAME[r.season]);

    // 내역
    var rows = $('bill-rows');
    if (rows) {
      rows.textContent = '';
      addRow(rows, '기본요금', r.tier + '단계 · 1개월', won(r.base) + '원');
      r.segments.forEach(function (s) {
        var label = s.tier === 'super' ? '슈퍼유저' : s.tier + '단계';
        addRow(
          rows,
          label + ' 전력량요금',
          fmtKwh(s.qty) + 'kWh × ' + s.rate.toFixed(1) + '원',
          won(Math.round(s.amount)) + '원'
        );
      });
      addRow(rows, '기후환경요금', fmtKwh(r.usage) + 'kWh × 9.0원', won(Math.round(r.climate)) + '원');
      addRow(rows, '연료비조정요금', fmtKwh(r.usage) + 'kWh × 5.0원', won(Math.round(r.fuel)) + '원');
      addRow(rows, '전기요금계', '기본 + 전력량 + 기후환경 + 연료비', won(Math.round(r.gross)) + '원', 'is-sum');

      if (r.discountAmount > 0) {
        addRow(rows, '복지할인', r.discountLabel, '−' + won(r.discountAmount) + '원', 'is-discount');
      }
      addRow(rows, '부가가치세', '10%', won(Math.round(r.vat)) + '원', 'is-tax');
      addRow(rows, '전력산업기반기금', '2.7% · 10원 미만 절사', won(r.fund) + '원', 'is-tax');
      addRow(rows, '청구금액', '10원 미만 절사', won(r.total) + '원', 'is-sum');
    }

    // 다음 누진 안내
    var hint = $('tier-hint');
    if (hint) {
      var next = K.nextTier(state.usage, opts());
      var text;
      if (next && next.remain <= 150) {
        text = '지금 ' + fmtKwh(state.usage) + 'kWh입니다. ' + fmtKwh(next.boundary) +
          'kWh까지 ' + fmtKwh(next.remain) + 'kWh 남았습니다. 1kWh만 넘겨도 기본요금이 ' +
          won(next.baseJump) + '원 올라 청구액이 약 ' + won(next.bump) + '원 늘어납니다.';
        hint.className = 'tier-hint';
      } else if (next) {
        text = '다음 누진 경계는 ' + fmtKwh(next.boundary) + 'kWh입니다. ' +
          fmtKwh(next.remain) + 'kWh를 더 쓰면 기본요금이 ' + won(next.baseJump) + '원 오르고 청구액은 약 ' +
          won(next.bump) + '원 늘어납니다.';
        hint.className = 'tier-hint good';
      } else if ((state.season === 'summer' || state.season === 'winter') && state.usage < 1000) {
        text = '이미 3단계 구간입니다. 1,000kWh를 넘으면 초과분에 슈퍼유저 요금 ' +
          (state.voltage === 'low' ? '736.2' : '601.3') + '원/kWh이 적용됩니다.';
        hint.className = 'tier-hint';
      } else {
        text = '이미 3단계 구간입니다. 기타계절에는 1,000kWh를 넘어도 3단계 단가(307.3원)가 그대로 적용됩니다.';
        hint.className = 'tier-hint good';
      }
      hint.textContent = text;
    }

    // 비교 박스
    var otherSeason = state.season === 'summer' ? 'other' : 'summer';
    var high = K.calcBill(state.usage, { voltage: state.voltage === 'low' ? 'high' : 'low', season: state.season, discount: state.discount });
    var alt = K.calcBill(state.usage, { voltage: state.voltage, season: otherSeason, discount: state.discount });
    setText('cmp-high', won(high.total) + '원');
    setText('cmp-high-label', (state.voltage === 'low' ? '고압(아파트)' : '저압(단독·빌라)') + '이면');
    setText('cmp-summer', won(alt.total) + '원');
    setText('cmp-summer-label', K.SEASON_NAME[otherSeason] + '이면');

    var range = $('usage-range');
    if (range) {
      var max = Number(range.max) || 1000;
      range.value = String(Math.min(state.usage, max));
      range.setAttribute('aria-valuetext', fmtKwh(state.usage) + '킬로와트시');
    }
    var number = $('usage');
    if (number && doc.activeElement !== number) number.value = String(state.usage);
  }

  function addRow(container, label, note, value, extraClass) {
    var row = el('div', 'bill-row' + (extraClass ? ' ' + extraClass : ''));
    var dt = el('dt', null, label);
    if (note) dt.appendChild(el('span', 'note', note));
    var dd = el('dd', null, value);
    row.appendChild(dt);
    row.appendChild(dd);
    container.appendChild(row);
  }

  function fmtKwh(v) {
    var n = Math.round(Number(v) * 10) / 10;
    return n.toLocaleString('ko-KR');
  }

  /* ---------------- 시뮬레이터 ---------------- */

  function findAppliance(id) {
    for (var i = 0; i < appliances.length; i++) {
      if (appliances[i].id === id) return appliances[i];
    }
    return null;
  }

  function gradeIndex(grade) {
    return grade === 1 ? 0 : grade === 3 ? 1 : 2;
  }

  function populateAppliances() {
    var select = $('sim-appliance');
    if (!select || !appliances.length) return;
    select.textContent = '';
    appliances.forEach(function (c) {
      var opt = doc.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name + ' — ' + c.pattern;
      select.appendChild(opt);
    });
    select.value = state.sim.id;
  }

  function applyApplianceDefaults(id) {
    var cat = findAppliance(id);
    if (!cat) return;
    state.sim.id = cat.id;
    state.sim.name = cat.name;
    state.sim.hours = cat.hoursPerDay;
    state.sim.months = cat.monthsPerYear;
    state.sim.watts = cat.watts[gradeIndex(state.sim.grade)] || cat.watts[0];

    var watts = $('sim-watts');
    if (watts) watts.value = String(state.sim.watts);
    var hours = $('sim-hours');
    if (hours) hours.value = String(state.sim.hours);
    var hoursRange = $('sim-hours-range');
    if (hoursRange) hoursRange.value = String(state.sim.hours);
    setText('sim-pattern', cat.pattern);
    setText('sim-metric', cat.gradeMetric + ' · ' + cat.gradeBasis);
  }

  function renderSim() {
    var cat = findAppliance(state.sim.id);
    if (!cat) return;
    var base = appliances.length ? cat : null;
    var watts = state.sim.watts;
    var hours = state.sim.hours;
    var months = state.sim.months;

    var kwh = K.applianceKwh(watts, hours);
    var res = K.marginal(state.usage, kwh, opts());

    // 1등급 기준
    var w1raw = base ? base.watts[0] : watts;
    var kwh1 = K.applianceKwh(w1raw, hours);
    var res1 = K.marginal(state.usage, kwh1, opts());
    var saveMonth = res.added - res1.added;
    var saveYear = saveMonth * months;

    setText('sim-kwh', fmtKwh(kwh) + ' kWh');
    setText('sim-added', '+' + won(res.added) + '원');
    setText('sim-save-month', (saveMonth > 0 ? won(saveMonth) : '0') + '원');
    setText('sim-save-year', (saveYear > 0 ? won(saveYear) : '0') + '원');

    var note = '누진 ' + res.tierBefore + '단계 → ' + res.tierAfter + '단계';
    if (res.tierAfter > res.tierBefore) note += ' (구간 상승)';
    setText('sim-tier', note);

    setText('sim-basis',
      '계산 조건: 월 ' + fmtKwh(state.usage) + 'kWh · ' + (state.voltage === 'low' ? '주택용 저압' : '주택용 고압') +
      ' · ' + K.SEASON_NAME[state.season] + (state.discount !== 'none' ? ' · 복지할인 적용' : ''));
    setText('sim-compare', '1등급(' + w1raw + 'W)이면 월 ' + fmtKwh(kwh1) + 'kWh · +' + won(res1.added) + '원, 연간 ' + months + '개월 기준으로 ' + won(saveYear) + '원 차이입니다.');

    // 등급 라디오 상태 동기화
    var radios = doc.querySelectorAll('input[name="sim-grade"]');
    for (var i = 0; i < radios.length; i++) {
      radios[i].checked = String(radios[i].value) === String(state.sim.grade);
    }
  }

  /* ---------------- 초기화 ---------------- */

  function bind() {
    var form = $('bill-form');
    if (form) {
      form.addEventListener('input', function (event) {
        var target = event.target;
        if (!target) return;
        if (target.id === 'usage') {
          readForm();
          renderBill();
          renderSim();
        } else if (target.name === 'season' || target.name === 'voltage') {
          readForm();
          renderBill();
          renderSim();
        }
      });
      form.addEventListener('change', function (event) {
        var target = event.target;
        if (!target) return;
        if (target.id === 'usage' || target.id === 'discount' ||
            target.name === 'season' || target.name === 'voltage') {
          readForm();
          renderBill();
          renderSim();
          if (target.id === 'discount') updateDiscountHelp();
        }
      });
      form.addEventListener('submit', function (event) { event.preventDefault(); });
    }

    var range = $('usage-range');
    if (range) {
      range.addEventListener('input', function () {
        state.usage = Math.max(0, num(range.value, 0));
        renderBill();
        renderSim();
      });
    }

    var quick = doc.querySelectorAll('[data-kwh]');
    for (var i = 0; i < quick.length; i++) {
      quick[i].addEventListener('click', function (event) {
        var btn = event.currentTarget;
        state.usage = Math.max(0, num(btn.getAttribute('data-kwh'), 350));
        renderBill();
        renderSim();
      });
    }

    var applianceSelect = $('sim-appliance');
    if (applianceSelect) {
      applianceSelect.addEventListener('change', function () {
        applyApplianceDefaults(applianceSelect.value);
        renderSim();
      });
    }

    var gradeRadios = doc.querySelectorAll('input[name="sim-grade"]');
    for (var j = 0; j < gradeRadios.length; j++) {
      gradeRadios[j].addEventListener('change', function (event) {
        var cat = findAppliance(state.sim.id);
        state.sim.grade = Number(event.target.value) || 1;
        if (cat) {
          state.sim.watts = cat.watts[gradeIndex(state.sim.grade)] || cat.watts[0];
          var watts = $('sim-watts');
          if (watts) watts.value = String(state.sim.watts);
        }
        renderSim();
      });
    }

    var simWatts = $('sim-watts');
    if (simWatts) {
      simWatts.addEventListener('input', function () {
        state.sim.watts = Math.max(0, num(simWatts.value, 0));
        renderSim();
      });
    }

    var simHours = $('sim-hours');
    if (simHours) {
      simHours.addEventListener('input', function () {
        state.sim.hours = Math.min(24, Math.max(0, num(simHours.value, 0)));
        var r = $('sim-hours-range');
        if (r) r.value = String(state.sim.hours);
        renderSim();
      });
    }

    var simHoursRange = $('sim-hours-range');
    if (simHoursRange) {
      simHoursRange.addEventListener('input', function () {
        state.sim.hours = Math.max(0, num(simHoursRange.value, 0));
        var h = $('sim-hours');
        if (h) h.value = String(state.sim.hours);
        renderSim();
      });
    }
  }

  function updateDiscountHelp() {
    var rule = K.DISCOUNTS[state.discount] || K.DISCOUNTS.none;
    setText('discount-help', rule.desc || '복지할인을 받지 않는 일반 가구입니다.');
  }

  function initDiscountOptions() {
    var select = $('discount');
    if (!select || select.options.length > 1) return;
    var keys = ['none', 'family3', 'bigfamily', 'birth', 'basic_livelihood', 'basic_housing', 'near_poor', 'disabled'];
    select.textContent = '';
    keys.forEach(function (key) {
      var rule = K.DISCOUNTS[key];
      if (!rule) return;
      var opt = doc.createElement('option');
      opt.value = key;
      opt.textContent = rule.label;
      select.appendChild(opt);
    });
    select.value = 'none';
  }

  function setSeasonByMonth() {
    var month = new Date().getMonth() + 1;
    var season = K.seasonOfMonth(month);
    var radio = doc.getElementById('season-' + season);
    if (radio) radio.checked = true;
    state.season = season;
  }

  function useApplianceData(data) {
    if (!data || !data.categories || !data.categories.length) return false;
    appliances = data.categories;
    populateAppliances();
    applyApplianceDefaults(state.sim.id);
    renderSim();
    return true;
  }

  function init() {
    initDiscountOptions();
    setSeasonByMonth();
    readForm();
    bind();
    renderBill();
    updateDiscountHelp();

    if (global.APPLIANCE_FALLBACK) useApplianceData(global.APPLIANCE_FALLBACK);

    if (typeof fetch === 'function') {
      fetch('data/appliances.json', { cache: 'no-cache' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (data && data.categories && data.categories.length) useApplianceData(data);
        })
        .catch(function () { /* 폴백 유지 */ });
    }
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : this);
