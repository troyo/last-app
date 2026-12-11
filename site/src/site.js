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

  // "Is your family prepared for ____?"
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
