/*!
 * affiliate.js — 쿠팡파트너스 링크 관리
 *
 * 링크 교체 방법(코드 수정 없이):
 *   1) data/products.json 의 items.<키>.partnerUrl 에 쿠팡파트너스 단축 링크를 붙여넣는다.
 *   2) partnerUrl 이 비어 있으면 쿠팡 검색 URL로 자동 대체된다.
 *   3) meta.partnerTag 에 파트너스 추적 태그가 있으면 검색 URL 뒤에 &tag= 로 붙는다.
 */
(function (global) {
  'use strict';

  var CONFIG = {
    partnerTag: '',                       // 예: 'AF1234567'
    searchBase: 'https://www.coupang.com/np/search?q=',
    trigger: '[data-affiliate]'
  };

  // data/products.json 을 불러오지 못했을 때 쓰는 기본값
  var PRODUCTS = {
    refrigerator: { label: '냉장고 1등급 최저가 보기', keyword: '냉장고 1등급', partnerUrl: '' },
    kimchi: { label: '김치냉장고 1등급 보기', keyword: '김치냉장고 1등급', partnerUrl: '' },
    'aircon-wall': { label: '벽걸이 에어컨 1등급 보기', keyword: '벽걸이에어컨 1등급', partnerUrl: '' },
    'aircon-stand': { label: '스탠드 에어컨 1등급 보기', keyword: '스탠드에어컨 1등급', partnerUrl: '' },
    dehumidifier: { label: '제습기 1등급 보기', keyword: '제습기 1등급', partnerUrl: '' },
    airpurifier: { label: '공기청정기 1등급 보기', keyword: '공기청정기 1등급', partnerUrl: '' },
    dryer: { label: '히트펌프 건조기 보기', keyword: '히트펌프 건조기', partnerUrl: '' },
    washer: { label: '드럼세탁기 1등급 보기', keyword: '드럼세탁기 1등급', partnerUrl: '' },
    tv: { label: 'TV 1등급 보기', keyword: 'TV 1등급', partnerUrl: '' },
    ricecooker: { label: '전기밥솥 보기', keyword: '전기밥솥', partnerUrl: '' },
    'ricecooker-ih': { label: 'IH 압력밥솥 보기', keyword: 'IH 압력밥솥 6인용', partnerUrl: '' },
    heater: { label: '온풍기 보기', keyword: '온풍기', partnerUrl: '' },
    induction: { label: '3구 인덕션 보기', keyword: '3구 인덕션', partnerUrl: '' },
    gasrange: { label: '3구 가스레인지 보기', keyword: '가스레인지 3구', partnerUrl: '' },
    dishwasher: { label: '12인용 식기세척기 보기', keyword: '12인용 식기세척기', partnerUrl: '' },
    'electric-mat': { label: '전기장판·온수매트 보기', keyword: '전기장판 1인용', partnerUrl: '' },
    'energy-meter': { label: '전력측정기·스마트플러그 보기', keyword: '전력측정기 스마트플러그', partnerUrl: '' },
    'water-purifier': { label: '냉온정수기·정수기 보기', keyword: '냉온정수기', partnerUrl: '' },
    'gaming-pc': { label: '게이밍 PC 보기', keyword: '게이밍PC', partnerUrl: '' },
    monitor: { label: '27인치 모니터 보기', keyword: '27인치 모니터', partnerUrl: '' },
    'power-strip': { label: '개별 스위치 멀티탭 보기', keyword: '개별 스위치 멀티탭', partnerUrl: '' }
  };

  function buildUrl(item) {
    if (!item) return '#';
    if (item.partnerUrl) return item.partnerUrl;
    if (!item.keyword) return '#';
    var url = CONFIG.searchBase + encodeURIComponent(item.keyword);
    if (CONFIG.partnerTag) url += '&tag=' + encodeURIComponent(CONFIG.partnerTag);
    return url;
  }

  function apply(root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll(CONFIG.trigger);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var key = el.getAttribute('data-affiliate');
      var item = PRODUCTS[key];
      if (!item) continue;
      el.setAttribute('href', buildUrl(item));
      el.setAttribute('rel', 'sponsored nofollow noopener');
      el.setAttribute('target', '_blank');
      if (item.label && el.hasAttribute('data-affiliate-label')) el.textContent = item.label;
    }
  }

  function load() {
    if (typeof fetch !== 'function') return;
    fetch('data/products.json', { cache: 'no-cache' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.items) return;
        Object.keys(data.items).forEach(function (key) {
          PRODUCTS[key] = data.items[key];
        });
        if (data.meta && data.meta.partnerTag) CONFIG.partnerTag = data.meta.partnerTag;
        apply();
      })
      .catch(function () { /* 폴백 유지 */ });
  }

  global.Affiliate = {
    CONFIG: CONFIG,
    PRODUCTS: PRODUCTS,
    link: function (key) { return buildUrl(PRODUCTS[key]); },
    apply: apply,
    load: load
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { apply(); load(); });
  } else {
    apply();
    load();
  }
})(typeof window !== 'undefined' ? window : this);
