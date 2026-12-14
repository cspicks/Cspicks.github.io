/*!
 * analytics.js — 전기요금 계산소 GA4 맞춤 이벤트
 *
 * 측정 ID: G-9DDC4B0N15
 * gtag.js 기본 스니펫은 각 HTML의 <head>에 들어 있고, 이 파일은 그 뒤에서 defer로 실행된다.
 * GA4 기본 제공 이벤트(page_view, scroll, click 등)는 향상된 측정이 처리하므로,
 * 여기서는 이 사이트에만 필요한 4개 이벤트만 보낸다.
 *
 *   1순위(수익)  affiliate_click, calculator_use
 *   2순위(유익도) guide_read_depth, toc_click, related_guide_click
 *
 * 파일을 새 페이지에 붙일 때는 <head>에 gtag 스니펫을 넣고
 * 이 파일 경로만 페이지 깊이에 맞춰 적으면 된다(루트: assets/js/analytics.js, 가이드: ../assets/js/analytics.js).
 */
(function () {
  'use strict';

  var MEASUREMENT_ID = 'G-9DDC4B0N15';
  var INPUT_DEBOUNCE_MS = 1500; // 입력 이벤트 폭발 방지: 마지막 입력 후 1.5초
  var CLICK_DEDUPE_MS = 400;    // 같은 버튼 연타·중복 클릭 방지

  var doc = document;

  /* ---------------- 공통 ---------------- */

  function pagePath() {
    return window.location.pathname || '/';
  }

  function send(name, params) {
    var payload = params || {};
    payload.page_path = pagePath();
    payload.page_title = doc.title;
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, payload);
    } else if (window.dataLayer && window.dataLayer.push) {
      var item = { event: name };
      for (var k in payload) {
        if (Object.prototype.hasOwnProperty.call(payload, k)) item[k] = payload[k];
      }
      window.dataLayer.push(item);
    }
  }

  function closest(node, selector) {
    while (node && node !== doc) {
      if (node.nodeType === 1 && node.matches && node.matches(selector)) return node;
      node = node.parentNode;
    }
    return null;
  }

  function digits(value) {
    var n = Number(String(value == null ? '' : value).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : null;
  }

  var lastSent = {};

  function dedupe(key) {
    var now = Date.now();
    if (lastSent[key] && now - lastSent[key] < CLICK_DEDUPE_MS) return false;
    lastSent[key] = now;
    return true;
  }

  /* ---------------- 계산기 상태 읽기 ---------------- */

  function currentKwh() {
    var el = doc.getElementById('usage');
    return el ? digits(el.value) : null;
  }

  function radioValue(name) {
    var r = doc.querySelector('input[name="' + name + '"]:checked');
    return r ? r.value : '';
  }

  function selectValue(id) {
    var el = doc.getElementById(id);
    return el ? el.value : '';
  }

  function calcContext() {
    return {
      kwh_value: currentKwh(),
      season_type: radioValue('season'),
      voltage_type: radioValue('voltage'),
      discount_type: selectValue('discount')
    };
  }

  function hasCalculator() {
    return !!(doc.getElementById('usage') || doc.querySelector('.chip[data-kwh]'));
  }

  /* ---------------- 1순위: 제휴 링크 클릭 ---------------- */

  var AFF_SELECTOR = [
    '[data-affiliate]',
    'a.btn-affiliate',
    '.btn-affiliate',
    'a[href*="coupang.com"]',
    'a[href*="partners.coupang"]'
  ].join(',');

  function affiliateInfo(anchor) {
    var key = anchor.getAttribute('data-affiliate');
    if (!key) {
      var card = closest(anchor, '[id^="card-"]');
      if (card && card.id) key = card.id.replace(/^card-/, '');
    }
    var section = closest(anchor, 'section[id], section');
    return {
      item_key: key || 'unknown',
      link_text: (anchor.textContent || '').trim().slice(0, 60),
      link_url: anchor.getAttribute('href') || '',
      section_id: section && section.id ? section.id : ''
    };
  }

  /* ---------------- 2순위: 가이드 읽기 깊이 ---------------- */

  function initGuideDepth() {
    if (!/^\/guide\//.test(pagePath())) return;

    var marks = [50, 90];
    var sent = {};

    function scrollPercent() {
      var root = doc.documentElement;
      var body = doc.body;
      var scrollHeight = Math.max(
        root ? root.scrollHeight : 0,
        body ? body.scrollHeight : 0
      );
      var viewHeight = window.innerHeight || (root ? root.clientHeight : 0);
      var max = scrollHeight - viewHeight;
      if (max <= 0) return 100;
      var y = window.pageYOffset || (root ? root.scrollTop : 0) || 0;
      return Math.min(100, Math.max(0, (y / max) * 100));
    }

    function check() {
      var percent = scrollPercent();
      for (var i = 0; i < marks.length; i++) {
        var mark = marks[i];
        if (!sent[mark] && percent >= mark) {
          sent[mark] = true;
          send('guide_read_depth', { percent: mark });
        }
      }
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
      raf(function () {
        ticking = false;
        check();
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('load', check);
    setTimeout(check, 1200);
    check();
  }

  /* ---------------- 이벤트 위임 ---------------- */

  var inputTimers = {};

  function debounced(actionType, paramsFn) {
    if (inputTimers[actionType]) clearTimeout(inputTimers[actionType]);
    inputTimers[actionType] = setTimeout(function () {
      inputTimers[actionType] = null;
      var params = calcContext();
      params.action_type = actionType;
      if (paramsFn) {
        var extra = paramsFn();
        for (var k in extra) {
          if (Object.prototype.hasOwnProperty.call(extra, k)) params[k] = extra[k];
        }
      }
      send('calculator_use', params);
    }, INPUT_DEBOUNCE_MS);
  }

  function onDocClick(event) {
    // 1) 제휴 링크 클릭 (수익 1순위)
    var aff = closest(event.target, AFF_SELECTOR);
    if (aff) {
      var info = affiliateInfo(aff);
      if (dedupe('aff:' + info.item_key + ':' + info.link_text)) {
        send('affiliate_click', info);
      }
    }

    // 2) 계산기 프리셋(chip) 클릭 (수익 1순위) — 버튼이라 <a>가 아니다
    var chip = closest(event.target, '[data-kwh]');
    if (chip) {
      var chipKwh = digits(chip.getAttribute('data-kwh'));
      if (dedupe('chip:' + chipKwh)) {
        var presetParams = calcContext();
        presetParams.action_type = 'preset_click';
        presetParams.kwh_value = chipKwh;
        presetParams.preset_kwh = chipKwh;
        send('calculator_use', presetParams);
      }
    }

    var anchor = closest(event.target, 'a');
    if (!anchor) return;

    // 3) 목차 클릭 (유익도)
    if (closest(anchor, '.toc')) {
      var href = anchor.getAttribute('href') || '';
      if (href.charAt(0) === '#') {
        send('toc_click', { target_id: href.slice(1), link_text: (anchor.textContent || '').trim().slice(0, 60) });
      }
      return;
    }

    // 4) 본문 하단 관련 글 클릭 (유익도)
    if (closest(anchor, '.related')) {
      var target = anchor.getAttribute('href') || '';
      var targetPath = target;
      try {
        targetPath = new URL(target, window.location.origin).pathname;
      } catch (e) { /* 상대경로 그대로 사용 */ }
      send('related_guide_click', {
        target_path: targetPath,
        from_path: pagePath(),
        link_text: (anchor.textContent || '').trim().slice(0, 60)
      });
    }
  }

  function onChange(event) {
    var el = event.target;
    if (!el || el.nodeType !== 1) return;

    if (el.name === 'season') {
      var s = calcContext();
      s.action_type = 'season_change';
      send('calculator_use', s);
      return;
    }
    if (el.name === 'voltage') {
      var v = calcContext();
      v.action_type = 'voltage_change';
      send('calculator_use', v);
      return;
    }
    if (el.id === 'discount') {
      var d = calcContext();
      d.action_type = 'discount_change';
      send('calculator_use', d);
      return;
    }
    if (el.id === 'sim-appliance') {
      var a = calcContext();
      a.action_type = 'appliance_change';
      a.item_key = el.value;
      send('calculator_use', a);
      return;
    }
    if (el.name === 'sim-grade') {
      var g = calcContext();
      g.action_type = 'grade_change';
      g.grade_value = el.value;
      send('calculator_use', g);
      return;
    }
    if (el.id === 'sim-watts' || el.id === 'sim-hours' || el.id === 'sim-hours-range') {
      debounced('sim_input');
    }
  }

  function onInput(event) {
    var el = event.target;
    if (!el || el.nodeType !== 1) return;
    if (el.id === 'usage' || el.id === 'usage-range') {
      debounced('kwh_input');
    }
  }

  /* ---------------- 시작 ---------------- */

  function start() {
    doc.addEventListener('click', onDocClick, true);
    doc.addEventListener('change', onChange, true);
    doc.addEventListener('input', onInput, true);
    initGuideDepth();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  // 디버깅·검증용
  window.CspicksAnalytics = {
    measurementId: MEASUREMENT_ID,
    send: send,
    hasCalculator: hasCalculator
  };
})();
