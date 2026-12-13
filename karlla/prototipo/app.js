(function () {
  'use strict';

  var K_PATH = 'M0 -0.3 H30 V35 L65 -0.3 H100 L55 50 L100 100.3 H65 L30 65.3 V100.3 H0 Z';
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
  var viewH = 0;
  var viewW = 0;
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

  function measure() {
    viewW = document.documentElement.clientWidth || window.innerWidth;
    viewH = document.documentElement.clientHeight || window.innerHeight;
    rowH = viewH / cfg.rows;
  }

  function build() {
    cfg = mq.matches ? LAYOUTS.mobile : LAYOUTS.desktop;
    startRow = cfg.rows - 3;
    endRow = 2;
    steps = startRow - endRow;

    var cols = cfg.cols;
    var rows = cfg.rows;
    var grid = rows + 3;

    measure();

    wallEl.innerHTML =
      '<svg viewBox="0 0 ' + cols + ' ' + grid + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' + kTile('wallPat') + '</defs>' +
      '<rect width="' + cols + '" height="' + grid + '" fill="url(#wallPat)" />' +
      '</svg>';

    corridorEl.style.left = (cfg.corridorStart / cols) * 100 + '%';
    corridorEl.style.width = (CORRIDOR_COLS / cols) * 100 + '%';

    corridorEl.innerHTML =
      '<div id="corridor-bg"></div>' +
      '<div id="floor" class="layer"></div>' +
      '<div id="upper" class="layer"></div>' +
      '<div id="row-b" class="layer"></div>' +
      '<div id="row-a" class="layer"></div>' +
      '<div id="karlla" class="layer"></div>';

    els.bg = document.getElementById('corridor-bg');
    els.floor = document.getElementById('floor');
    els.upper = document.getElementById('upper');
    els.b = document.getElementById('row-b');
    els.a = document.getElementById('row-a');
    els.karlla = document.getElementById('karlla');

    els.upper.innerHTML =
      '<svg viewBox="0 0 6 ' + grid + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' + kTile('upPat') + '</defs>' +
      '<rect width="6" height="' + grid + '" fill="url(#upPat)" />' +
      '</svg>';

    els.floor.innerHTML =
      '<svg viewBox="0 0 6 5" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' + kTile('floorPat') + '</defs>' +
      '<rect width="6" height="5" fill="url(#floorPat)" />' +
      '</svg>';

    els.b.innerHTML = rowMarkup('rowBPat');
    els.a.innerHTML = rowMarkup('rowAPat');
    els.karlla.innerHTML = karllaMarkup();

    update();
  }

  function update() {
    var rows = cfg.rows;
    var doc = document.documentElement;
    var scrollMax = Math.max(1, doc.scrollHeight - viewH);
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
    var gridH = (rows + 3) * rowH;

    // Fileiras inteiras acima do par de transição: 0 .. R - 3
    var visibleRows = Math.max(0, R - 2);
    wallEl.style.height = gridH + 'px';
    els.upper.style.height = gridH + 'px';
    els.upper.style.clipPath = 'inset(0 0 ' + Math.round((rows + 3 - visibleRows) * rowH) + 'px 0)';

    // Cortes verticais arredondados: sem linha escura de subpixel
    var cut = Math.round(t * 0.5 * rowH);

    // Fileira B (2 acima): cortada na base em t * 50% (+0.5px de emenda sobre A)
    els.b.style.height = rowH + 0.5 + 'px';
    els.b.style.top = Math.round((R - 2) * rowH) + 'px';
    els.b.style.clipPath = 'inset(0 0 ' + cut + 'px 0)';

    // Fileira A (1 acima): base colada no topo de Karlla, cortada no topo em t * 50%
    els.a.style.height = rowH + 'px';
    els.a.style.top = Math.round((R - t - 1) * rowH) + 'px';
    els.a.style.clipPath = 'inset(' + cut + 'px 0 0 0)';

    // Karlla
    els.karlla.style.height = rowH + 'px';
    els.karlla.style.top = Math.round(karllaRow * rowH) + 'px';

    // Vão vazio até as 2 fileiras fixas do fundo
    els.bg.style.height = (rows - 2) * rowH + 'px';

    // 5 fileiras fixas: 2 da moldura inferior + 3 de sangria para 100lvh
    els.floor.style.top = Math.round((rows - 2) * rowH) + 'px';
    els.floor.style.height = 5 * rowH + 'px';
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

  // Recalcula rowH só quando a largura/breakpoint muda (sem pulo ao recolher barras)
  function onResize() {
    var w = document.documentElement.clientWidth || window.innerWidth;
    if (w !== viewW || !mq.matches) measure();
    requestUpdate();
  }

  window.addEventListener('resize', onResize, { passive: true });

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
