// Small page script: the sky's time of day, the swapping headline words,
// fade-ins as you scroll, and the "get the app" bar on guide pages.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Stars: scattered once per sky.
  document.querySelectorAll('.stars').forEach(function (box) {
    var n = Math.min(90, Math.round(window.innerWidth / 14));
    var html = '';
    for (var i = 0; i < n; i++) {
      var big = i % 9 === 0;
      html += '<b' + (big ? ' class="big"' : '') + ' style="left:' + (Math.random() * 100).toFixed(2) + '%;top:' +
        (Math.random() * 100).toFixed(2) + '%;animation-delay:-' + (Math.random() * 4).toFixed(2) + 's"></b>';
    }
    box.innerHTML = html;
  });

  // Time of day: night, dawn, morning, day, dusk, and round again.
  var stage = document.querySelector('.stage[data-cycle]');
  if (stage) {
    var phases = ['night', 'dawn', 'morning', 'day', 'dusk'];
    var at = 0, timer = null;
    var show = function (i) {
      at = (i + phases.length) % phases.length;
      stage.dataset.phase = phases[at];
    };
    var play = function () { clearInterval(timer); timer = setInterval(function () { show(at + 1); }, 7000); };
    if (calm) show(2);
    else { show(0); setTimeout(function () { show(1); play(); }, 2600); }
  }

  // "Are you prepared for ____?"
  var swap = document.querySelector('.swap');
  // Long endings shrink a little so the line never wraps or jumps.
  var fit = function () {
    var line = swap.parentNode;
    line.style.fontSize = '';
    var room = line.parentNode.clientWidth;
    if (line.scrollWidth > room - 6) line.style.fontSize = Math.floor((room / line.scrollWidth) * 96) + '%';
  };
  if (swap) { fit(); window.addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(fit); }
  if (swap && !calm) {
    var words = JSON.parse(swap.dataset.words);
    var w = 0;
    setInterval(function () {
      swap.classList.add('out');
      setTimeout(function () {
        w = (w + 1) % words.length;
        swap.textContent = words[w];
        fit();
        swap.classList.remove('out');
        swap.classList.add('pre');
        void swap.offsetWidth;
        swap.classList.remove('pre');
      }, 340);
    }, 2600);
  }

  // Fade sections in as they come on screen.
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !calm) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  // Guide pages on phones: a small bar with the download button after a little scrolling.
  var stick = document.querySelector('.stick');
  if (stick) {
    var onScroll = function () { stick.classList.toggle('show', window.scrollY > 500); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();

// Click tracking for Google Analytics: every link tap, with App Store taps as their own event.
(function () {
  var send = function (name, data) { if (typeof window.gtag === 'function') window.gtag('event', name, data); };
  var where = function (a) {
    if (a.closest('.stick')) return 'sticky bar';
    if (a.closest('footer')) return 'footer';
    if (a.closest('.top')) return 'top bar';
    if (a.closest('.hero')) return 'hero';
    if (a.closest('.closer')) return 'closing banner';
    if (a.closest('.lock, .appcard, .inline-app, .more-in-app')) return 'app prompt';
    return 'page';
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url = a.href || '';
    var text = (a.getAttribute('aria-label') || a.textContent || (a.querySelector('img') || {}).alt || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    var data = { link_url: url, link_text: text, link_area: where(a), page_path: location.pathname, transport_type: 'beacon' };
    if (/apps\.apple\.com/.test(url)) send('app_store_click', data);
    else if (a.host && a.host !== location.host) { data.outbound = true; send('outbound_click', data); }
    else send('link_click', data);
  }, true);
})();

// Chimney smoke: soft puffs that rise and drift from the cabin's chimney, on top of the photo.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Where the chimney top sits in each photo, as a share of its width and height.
  var WIDE = [0.7636, 0.43], TALL = [0.6156, 0.6017];
  var sprite = function (rgb) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var g = c.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(' + rgb + ',0.75)'); grad.addColorStop(0.5, 'rgba(' + rgb + ',0.28)'); grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    return c;
  };
  // Pale smoke shows against trees and dark skies; grey smoke shows against a bright sky.
  var pale = sprite('226,229,234'), grey = sprite('120,126,138');

  document.querySelectorAll('.photos').forEach(function (box) {
    var img = box.querySelector('img'), shade = box.querySelector('.shade');
    if (!img) return;
    var cv = document.createElement('canvas');
    cv.className = 'smoke';
    box.insertBefore(cv, shade);
    var ctx = cv.getContext('2d'), W = 0, H = 0, ox = 0, oy = 0, unit = 8, tall = false, parts = [], last = 0, since = 0, seen = true, dpr = 1;
    var place = function () {
      var r = box.getBoundingClientRect(), nw = img.naturalWidth, nh = img.naturalHeight;
      if (!nw || !r.width) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
      var k = Math.max(W / nw, H / nh), rw = nw * k, rh = nh * k;
      var pos = getComputedStyle(img).objectPosition.split(' '), px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1]) / 100;
      if (isNaN(px)) px = 0.5; if (isNaN(py)) py = 0.5;
      tall = nh > nw; var at = tall ? TALL : WIDE;
      ox = (W - rw) * px + rw * at[0]; oy = (H - rh) * py + rh * at[1];
      unit = rh * (nh > nw ? 0.0075 : 0.012);
    };
    var phase = function () { var s = box.closest('[data-phase]'); return s ? s.dataset.phase : ''; };
    var step = function (t) {
      requestAnimationFrame(step);
      if (!seen || !W) { last = t; return; }
      var dt = Math.min(60, t - last) / 1000; last = t; since += dt;
      while (since > 0.2) {
        since -= 0.2;
        parts.push({ x: ox + (Math.random() - 0.5) * unit * 0.6, y: oy, vx: unit * (0.5 + Math.random() * 0.9), vy: -unit * (2.1 + Math.random() * 1.1), r: unit * (0.8 + Math.random() * 0.5), a: 0, age: 0, life: 4.2 + Math.random() * 2.2, sw: Math.random() * 6.28 });
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var ph = phase(), bright = tall && (ph === 'morning' || ph === 'day');
      var puff = bright ? grey : pale, dim = bright ? 1.5 : ph === 'night' ? 0.5 : ph === 'dusk' || ph === 'dawn' ? 0.7 : 1;
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.age += dt;
        if (p.age > p.life) { parts.splice(i, 1); continue; }
        var f = p.age / p.life;
        p.vx += unit * 0.5 * dt; p.vy *= 1 - 0.22 * dt;
        p.x += (p.vx + Math.sin(p.sw + p.age * 1.3) * unit * 0.5) * dt; p.y += p.vy * dt;
        p.r += unit * (1.5 + f * 1.4) * dt;
        var a = (f < 0.12 ? f / 0.12 : 1 - (f - 0.12) / 0.88) * 0.22 * dim;
        ctx.globalAlpha = Math.max(0, a);
        ctx.drawImage(puff, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    };
    if (img.complete) place(); img.addEventListener('load', place);
    window.addEventListener('resize', place);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box);
    requestAnimationFrame(step);
  });
})();
