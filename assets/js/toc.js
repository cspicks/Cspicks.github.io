/*!
 * toc.js — 모바일 목차 접이식 토글 (900px 이하 기본 접힘)
 *
 * <aside class="toc"><h2>목차</h2><ol>… 마크업을 그대로 두고, <h2> 안에
 * "목차 보기 ▾" 버튼을 만들어 넣는다. 그래서 새 가이드도 기존 목차 마크업만
 * 복사하면 자동으로 적용되고, .toc a 링크 구조는 건드리지 않으므로
 * analytics.js 의 toc_click 추적도 그대로 동작한다.
 *
 * - 데스크톱(901px 이상): 버튼은 기존 "목차" 라벨처럼 보이고 목차는 항상 펼침.
 * - 모바일(900px 이하): 첫 로드에 접힌 상태, 탭하면 부드럽게 펼쳐진다.
 * - JS 가 없으면 아무것도 접히지 않는다(목차 전체가 그대로 보임).
 */
(function () {
  'use strict';

  var MQ = '(max-width: 900px)';
  var doc = document;

  function isMobile() {
    return window.matchMedia ? window.matchMedia(MQ).matches : window.innerWidth <= 900;
  }

  function nextFrame(fn) {
    var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
    raf(fn);
  }

  function init() {
    var toc = doc.querySelector('aside.toc');
    if (!toc) return;

    var list = toc.querySelector('ol');
    var head = toc.querySelector('h2');
    if (!list || !head || head.querySelector('.toc-toggle')) return;

    if (!list.id) list.id = 'toc-list';

    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-toggle';
    btn.setAttribute('aria-controls', list.id);
    btn.innerHTML =
      '<span class="toc-toggle-title">목차</span>' +
      '<span class="toc-toggle-state">' +
        '<span class="toc-toggle-label">보기</span>' +
        '<span class="toc-toggle-arrow" aria-hidden="true">▾</span>' +
      '</span>';

    head.textContent = '';
    head.appendChild(btn);

    var label = btn.querySelector('.toc-toggle-label');
    var opened = false;

    function render() {
      var mobile = isMobile();
      btn.setAttribute('aria-expanded', !mobile || opened ? 'true' : 'false');
      label.textContent = opened ? '접기' : '보기';

      if (mobile) {
        toc.setAttribute('data-collapsed', opened ? 'false' : 'true');
        list.style.maxHeight = opened ? list.scrollHeight + 'px' : '0px';
      } else {
        toc.removeAttribute('data-collapsed');
        list.style.maxHeight = '';
      }
    }

    btn.addEventListener('click', function () {
      if (!isMobile()) return;
      opened = !opened;
      render();
    });

    // 항목을 고르면 애니메이션 없이 바로 접어, 부드러운 스크롤 위치가 밀리지 않게 한다.
    list.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || target.nodeType !== 1 || !target.closest) return;
      if (!target.closest('a') || !opened || !isMobile()) return;
      toc.classList.add('is-instant');
      opened = false;
      render();
      nextFrame(function () { toc.classList.remove('is-instant'); });
    });

    // 폭이 바뀌면 상태를 다시 맞춘다(넓어지면 접힘 없이 전체 노출).
    var mql = window.matchMedia ? window.matchMedia(MQ) : null;
    var onViewport = function () { render(); };
    if (mql) {
      if (mql.addEventListener) mql.addEventListener('change', onViewport);
      else if (mql.addListener) mql.addListener(onViewport);
    } else {
      window.addEventListener('resize', onViewport);
    }

    // 웹폰트가 적용돼 줄 높이가 바뀌면 열린 목차의 높이를 다시 계산한다.
    window.addEventListener('load', function () {
      if (opened && isMobile()) list.style.maxHeight = list.scrollHeight + 'px';
    });

    render();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
