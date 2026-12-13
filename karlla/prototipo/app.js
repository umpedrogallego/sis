(function () {
  'use strict';

  var K_PATH = 'M0 0 H30 V35 L65 0 H100 L55 50 L100 100 H65 L30 65 V100 H0 Z';
  var A_PATH = 'M8 42 Q12 24 46 24 H62 Q100 24 100 50 V100 H72 V91 Q60 100 34 100 Q0 100 0 76 Q0 52 38 52 H72 V48 Q72 40 52 40 Q38 40 34 45 Z M30 76 Q30 85 48 85 Q72 85 72 72 V65 H46 Q30 65 30 76 Z';
  var R_PATH = 'M8 26 H36 V39 Q48 24 76 24 H96 V48 H72 Q38 48 38 66 V100 H8 Z';
  var L_PATH = 'M12 0 H62 V82 H90 V100 H10 V82 H34 V18 H12 Z';

  var CORRIDOR_COLS = 6;

  var LAYOUTS = {
    desktop: { cols: 24, rows: 13, corridorStart: 14 },
    mobile: { cols: 13, rows: 18, corridorStart: 4 }
  };

  var mq = window.matchMedia('(max-width: 640px)');

  var stage = document.getElementById('stage');
  var wallEl = document.getElementById('wall');
  var corridorEl = document.getElementById('corridor');

  var cfg = null;
  var startRow = 0;
  var endRow = 2;
  var steps = 0;
  var rowH = 0;
  var els = {};

  var ticking = false;

  function kTile(id) {
    return '<pattern id="' + id + '" width="1" height="1" patternUnits="userSpaceOnUse">' +
      '<path d="' + K_PATH + '" transform="scale(0.01)" />' +
      '</pattern>';
  }

  function rowMarkup(id) {
    return '<svg viewBox="0 0 6 1" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' + kTile(id) + '</defs>' +
      '<rect width="6" height="1" fill="url(#' + id + ')" />' +
      '</svg>';
  }

  function karllaMarkup() {
    return '<svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' +
      '<path id="gk" d="' + K_PATH + '" />' +
      '<path id="ga" d="' + A_PATH + '" fill-rule="evenodd" />' +
      '<path id="gr" d="' + R_PATH + '" />' +
      '<path id="gl" d="' + L_PATH + '" />' +
      '</defs>' +
      '<use href="#gk" x="0" />' +
      '<use href="#ga" x="100" />' +
      '<use href="#gr" x="200" />' +
      '<use href="#gl" x="300" />' +
      '<use href="#gl" x="400" />' +
      '<use href="#ga" x="500" />' +
      '</svg>';
  }

  function build() {
    cfg = mq.matches ? LAYOUTS.mobile : LAYOUTS.desktop;
    startRow = cfg.rows - 3;
    endRow = 2;
    steps = startRow - endRow;

    var cols = cfg.cols;
    var rows = cfg.rows;

    wallEl.innerHTML =
      '<svg viewBox="0 0 ' + cols + ' ' + rows + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' + kTile('wallPat') + '</defs>' +
      '<rect width="' + cols + '" height="' + rows + '" fill="url(#wallPat)" />' +
      '</svg>';

    corridorEl.style.left = (cfg.corridorStart / cols) * 100 + '%';
    corridorEl.style.width = (CORRIDOR_COLS / cols) * 100 + '%';

    corridorEl.innerHTML =
      '<div id="corridor-bg"></div>' +
      '<div id="upper" class="layer"></div>' +
      '<div id="row-b" class="layer"></div>' +
      '<div id="row-a" class="layer"></div>' +
      '<div id="karlla" class="layer"></div>';

    els.bg = document.getElementById('corridor-bg');
    els.upper = document.getElementById('upper');
    els.b = document.getElementById('row-b');
    els.a = document.getElementById('row-a');
    els.karlla = document.getElementById('karlla');

    els.upper.innerHTML =
      '<svg viewBox="0 0 6 ' + rows + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' + kTile('upPat') + '</defs>' +
      '<rect width="6" height="' + rows + '" fill="url(#upPat)" />' +
      '</svg>';

    els.b.innerHTML = rowMarkup('rowBPat');
    els.a.innerHTML = rowMarkup('rowAPat');
    els.karlla.innerHTML = karllaMarkup();

    update();
  }

  function update() {
    var rows = cfg.rows;
    rowH = (stage.clientHeight || window.innerHeight) / rows;

    var doc = document.documentElement;
    var scrollMax = Math.max(1, doc.scrollHeight - window.innerHeight);
    var y = window.scrollY || window.pageYOffset || 0;
    if (y < 0) y = 0;
    if (y > scrollMax) y = scrollMax;

    var u = y / rowH;
    if (u < 0) u = 0;

    var R;
    var t;

    if (u >= steps) {
      u = steps;
      R = endRow;
      t = 0;
    } else {
      var f = Math.floor(u);
      R = startRow - f;
      t = u - f;
    }

    var karllaRow = startRow - u;

    // Fileiras inteiras acima do par de transição: 0 .. R - 3
    var visibleRows = Math.max(0, R - 2);
    els.upper.style.height = rows * rowH + 'px';
    els.upper.style.clipPath = 'inset(0 0 ' + ((1 - visibleRows / rows) * 100) + '% 0)';

    // Fileira B (2 acima): cortada na base em t * 50%
    els.b.style.height = rowH + 'px';
    els.b.style.top = (R - 2) * rowH + 'px';
    els.b.style.clipPath = 'inset(0 0 ' + (t * 50) + '% 0)';

    // Fileira A (1 acima): base colada no topo de Karlla, cortada no topo em t * 50%
    els.a.style.height = rowH + 'px';
    els.a.style.top = (R - t - 1) * rowH + 'px';
    els.a.style.clipPath = 'inset(' + (t * 50) + '% 0 0 0)';

    // Karlla
    els.karlla.style.height = rowH + 'px';
    els.karlla.style.top = karllaRow * rowH + 'px';

    // Vão vazio até as 2 fileiras fixas do fundo
    els.bg.style.height = (rows - 2) * rowH + 'px';
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      update();
    });
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', requestUpdate, { passive: true });
  }

  function onLayoutChange() {
    build();
    requestUpdate();
  }

  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onLayoutChange);
  } else if (typeof mq.addListener === 'function') {
    mq.addListener(onLayoutChange);
  }

  build();
})();
