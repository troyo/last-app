// Small page script: the sky's time of day, the swapping headline words,
// fade-ins as you scroll, and the "get the app" bar on guide pages.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The pause button on the homepage photo: stops the sky, the smoke and the changing words. Not needed when nothing moves.
  var hold = document.querySelector('.still-btn'), hero = hold && hold.closest('.stage');
  var still = function () { return !!hero && hero.classList.contains('still'); };
  if (hold && !calm) {
    hold.hidden = false;
    hold.addEventListener('click', function () {
      var off = hero.classList.toggle('still');
      hold.setAttribute('aria-label', off ? 'Play the moving picture and words' : 'Pause the moving picture and words');
    });
  }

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
    var play = function () { clearInterval(timer); timer = setInterval(function () { if (!still()) show(at + 1); }, 7000); };
    // The later photos arrive after the page is ready, and the sky only moves on once the next one is there.
    var late = function (done) {
      var pics = Array.prototype.slice.call(stage.querySelectorAll('.ph')).filter(function (p) { return p.querySelector('img[data-src]'); });
      var next = function (k) {
        if (k >= pics.length) return;
        var src = pics[k].querySelector('source'), img = pics[k].querySelector('img');
        var on = function () { img.onload = img.onerror = null; done(k); next(k + 1); };
        img.onload = img.onerror = on;
        if (src && src.dataset.srcset) src.srcset = src.dataset.srcset;
        img.src = img.dataset.src; img.removeAttribute('data-src');
      };
      next(0);
    };
    var ready = function () {
      // Reduced motion: one still morning photo. Otherwise the sky starts moving once dawn has loaded.
      if (calm) late(function (k) { if (k === 1) show(2); });
      else late(function (k) { if (k === 0) setTimeout(function () { if (!still()) show(1); play(); }, 1500); });
    };
    show(0);
    if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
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
      if (still()) return;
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
    }, 4200);
  }

  // Fade sections in as they come on screen.
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !calm) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  // Phones: a small bar with the download button after a little scrolling. It steps aside while the page's own
  // download button, or a calculator's answer, is on screen.
  var stick = document.querySelector('.stick');
  if (stick) {
    var home = document.querySelector('.hero'), busy = [];
    var onScroll = function () { stick.classList.toggle('show', window.scrollY > (home ? home.offsetHeight * 0.9 : 500) && !busy.length); };
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (es) {
        es.forEach(function (e) { busy = busy.filter(function (x) { return x !== e.target; }); if (e.isIntersecting) busy.push(e.target); });
        onScroll();
      }, { rootMargin: '0px 0px -60px 0px' });
      document.querySelectorAll('.closer, footer, .lock, .inline-app, .calc').forEach(function (el) { near.observe(el); });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();

// Click tracking for Google Analytics: every link tap, with App Store taps as their own event.
(function () {
  var send = function (name, data) { if (typeof window.gtag === 'function') window.gtag('event', name, data); };
  // Other scripts say "last-app-track" when something is used. Each kind counts once per page view, and
  // only that it happened: never what was typed into search or a calculator, or which boxes were ticked.
  var told = {};
  document.addEventListener('last-app-track', function (e) {
    var d = e.detail || {}, id = d.name + '|' + (d.once || '');
    if (!d.name || told[id]) return;
    told[id] = true;
    var data = d.data || {}; data.page_path = location.pathname;
    send(d.name, data);
  });
  // Visits sent by an AI assistant (ChatGPT, Claude, Perplexity and so on), counted once per visit as "ai_referral".
  try {
    var from = (document.referrer.match(/^https?:\/\/([^\/]+)/) || [])[1] || '';
    var tagged = (location.search.match(/[?&]utm_source=([^&]+)/) || [])[1] || '';
    var AI = [['chatgpt', /chatgpt\.com|chat\.openai\.com|openai/i], ['perplexity', /perplexity/i], ['claude', /claude\.ai|anthropic/i], ['gemini', /gemini\.google|bard\.google/i],
      ['copilot', /copilot\.microsoft|copilot\.com/i], ['duckduckgo ai', /duck\.ai/i], ['mistral', /mistral\.ai/i], ['meta ai', /meta\.ai/i], ['grok', /grok\.com|x\.ai/i], ['deepseek', /deepseek/i], ['you.com', /(^|\.)you\.com/i]];
    var hit = AI.filter(function (x) { return x[1].test(from) || x[1].test(tagged); })[0];
    if (hit && !sessionStorage.getItem('ai_ref')) {
      sessionStorage.setItem('ai_ref', hit[0]);
      send('ai_referral', { ai_source: hit[0], page_path: location.pathname });
    }
  } catch (e) { /* private mode: skip */ }
  var where = function (a) {
    if (a.closest('.finder')) return 'search';
    if (a.closest('.stick')) return 'sticky bar';
    if (a.closest('footer')) return 'footer';
    if (a.closest('.top')) return 'top bar';
    if (a.closest('.hero')) return 'hero';
    if (a.closest('.closer')) return 'closing banner';
    if (a.closest('.lock, .appcard, .inline-app, .more-in-app')) return 'app prompt';
    return 'page';
  };
  // Desktop: note the first time the scan code pops up on a page (the scan itself is counted on /get/).
  Array.prototype.forEach.call(document.querySelectorAll('.scan'), function (el) {
    var seen = false;
    el.addEventListener('mouseenter', function () {
      if (seen || !el.querySelector('.scan-pop') || getComputedStyle(el.querySelector('.scan-pop')).display === 'none') return;
      seen = true; send('qr_view', { link_area: where(el), page_path: location.pathname });
    });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url = a.href || '';
    var text = (a.getAttribute('aria-label') || a.textContent || (a.querySelector('img') || {}).alt || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    var data = { link_url: url, link_text: text, link_area: where(a), page_path: location.pathname, transport_type: 'beacon' };
    if (/apps\.apple\.com/.test(url)) send('app_store_click', data);
    else if (a.host && a.host !== location.host) { data.outbound = true; send('outbound_click', data); }
    else if (a.getAttribute('data-pdf')) { data.pdf_name = a.getAttribute('data-pdf'); send('pdf_download', data); }
    else send('link_click', data);
  }, true);

  var tell = function (name, once, data) { document.dispatchEvent(new CustomEvent('last-app-track', { detail: { name: name, once: once, data: data } })); };
  // Questions opened and the phone menu. The click comes first, so a closed one is about to open.
  document.addEventListener('click', function (e) {
    var top = e.target.closest && e.target.closest('summary'), box = top && top.parentNode;
    if (!box || box.open) return;
    var words = top.textContent.replace(/\s+/g, ' ').trim().slice(0, 100);
    if (box.matches('.menu')) tell('menu_open');
    else tell('faq_open', words, { faq_question: words });
  }, true);
  // How far down the page people get (Google counts 90% by itself).
  var marks = [25, 50, 75], busy = false;
  window.addEventListener('scroll', function () {
    if (busy || !marks.length) return;
    busy = true;
    setTimeout(function () {
      busy = false;
      var full = document.documentElement.scrollHeight - window.innerHeight;
      while (marks.length && full > 200 && (window.scrollY / full) * 100 >= marks[0]) { var m = marks.shift(); tell('scroll_depth', m, { percent_scrolled: m }); }
    }, 250);
  }, { passive: true });
})();

// Chimney smoke: wispy puffs that rise, curl and drift from the cabin's chimney, on top of the photo.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Where the chimney top sits in each photo, as a share of its width and height.
  var WIDE = [0.7636, 0.43], TALL = [0.6156, 0.6017];
  // A puff is a lumpy cluster of soft dots, so the plume reads as smoke and not as round blobs.
  var sprite = function (rgb, seed) {
    var c = document.createElement('canvas');
    c.width = c.height = 160;
    var g = c.getContext('2d'), rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (var i = 0; i < 11; i++) {
      var ang = rnd() * 6.283, d = rnd() * 34, r = 20 + rnd() * 26, x = 80 + Math.cos(ang) * d, y = 80 + Math.sin(ang) * d;
      var grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(' + rgb + ',' + (0.13 + rnd() * 0.12).toFixed(2) + ')'); grad.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = grad; g.fillRect(0, 0, 160, 160);
    }
    return c;
  };
  var set = function (rgb) { return [sprite(rgb, 7), sprite(rgb, 91), sprite(rgb, 333), sprite(rgb, 1207), sprite(rgb, 5051)]; };
  // Pale smoke shows against trees and dark skies; grey smoke shows against a bright sky.
  var pale = set('232,234,238'), grey = set('150,155,166');

  document.querySelectorAll('.photos').forEach(function (box) {
    var img = box.querySelector('img'), shade = box.querySelector('.shade');
    if (!img) return;
    var cv = document.createElement('canvas');
    cv.className = 'smoke';
    box.insertBefore(cv, shade);
    var ctx = cv.getContext('2d'), W = 0, H = 0, ox = 0, oy = 0, unit = 8, tall = false, parts = [], last = 0, since = 0, clock = 0, seen = true, dpr = 1, warm = false;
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
      unit = rh * (tall ? 0.0075 : 0.012);
      if (!warm) { warm = true; for (var i = 0; i < 150; i++) tick(0.04); }
    };
    var phase = function () { var s = box.closest('[data-phase]'); return s ? s.dataset.phase : ''; };
    // Move the plume forward by dt seconds.
    var tick = function (dt) {
      clock += dt; since += dt;
      // A slow, uneven breeze so the plume leans and straightens.
      var wind = 0.75 + 0.55 * Math.sin(clock * 0.37) + 0.3 * Math.sin(clock * 0.91 + 1.7);
      while (since > 0.1) {
        since -= 0.1;
        parts.push({ x: ox + (Math.random() - 0.5) * unit * 0.5, y: oy, vx: unit * (0.1 + Math.random() * 0.4), vy: -unit * (2.6 + Math.random() * 1.2), r: unit * (0.32 + Math.random() * 0.22), age: 0, life: 4.6 + Math.random() * 2.6, sw: Math.random() * 6.283, rot: Math.random() * 6.283, spin: (Math.random() - 0.5) * 0.7, k: (Math.random() * 5) | 0, w: 0.75 + Math.random() * 0.5 });
      }
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.age += dt;
        if (p.age > p.life) { parts.splice(i, 1); continue; }
        var f = p.age / p.life;
        p.vx += unit * 0.85 * wind * p.w * dt; p.vy *= 1 - 0.26 * dt;
        p.x += (p.vx + Math.sin(p.sw + p.age * 1.6) * unit * 0.7 * f) * dt; p.y += (p.vy + Math.cos(p.sw * 1.3 + p.age * 1.1) * unit * 0.35 * f) * dt;
        p.r += unit * (0.7 + f * 2.3) * dt; p.rot += p.spin * dt;
      }
    };
    var step = function (t) {
      requestAnimationFrame(step);
      if (!seen || !W || box.closest('.still')) { last = t; return; }
      tick(Math.min(60, t - last) / 1000); last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var ph = phase(), bright = tall && (ph === 'morning' || ph === 'day');
      var puffs = bright ? grey : pale, dim = bright ? 0.95 : ph === 'night' ? 0.5 : ph === 'dusk' || ph === 'dawn' ? 0.75 : 1;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], f = p.age / p.life;
        // Thick near the chimney, thinning out as it spreads.
        var a = (f < 0.025 ? f / 0.025 : Math.pow(1 - (f - 0.025) / 0.975, 1.9)) * 0.3 * dim;
        if (a <= 0.003) continue;
        ctx.globalAlpha = a;
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.drawImage(puffs[p.k], -p.r * 1.25, -p.r * 1.25, p.r * 2.5, p.r * 2.5);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    if (img.complete) place(); img.addEventListener('load', place);
    window.addEventListener('resize', place);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box);
    requestAnimationFrame(step);
  });
})();

// Common questions: only one answer open at a time. Opening one closes the last.
// The shared name on the questions does this in newer browsers. This covers older ones.
document.querySelectorAll('.faq, .qa').forEach(function (box) {
  box.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d.tagName !== 'DETAILS' || !d.open) return;
    box.querySelectorAll('details[open]').forEach(function (o) { if (o !== d) o.open = false; });
  }, true);
});

// Escape closes the phone menu and the scan code that pops up over the page.
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  var menu = document.querySelector('.menu[open]');
  if (menu) { menu.open = false; menu.querySelector('summary').focus(); }
  document.querySelectorAll('.scan').forEach(function (el) {
    el.classList.add('hush');
    el.addEventListener('mouseenter', function () { el.classList.remove('hush'); }, { once: true });
    el.addEventListener('focusout', function () { el.classList.remove('hush'); }, { once: true });
  });
});

// Guide pages: mark the part of the page being read in the "On this page" list.
(function () {
  var links = document.querySelectorAll('.toc a');
  if (!links.length || !('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a.parentNode; });
  var mark = function (id) { links.forEach(function (a) { a.parentNode.classList.remove('on'); }); if (byId[id]) byId[id].classList.add('on'); };
  var io = new IntersectionObserver(function (seen) {
    seen.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
  }, { rootMargin: '-10% 0px -70% 0px' });
  Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  mark(Object.keys(byId)[0]);
})();

// Checklists: tap a line to tick it. Ticks are kept on this device for this page.
(function () {
  var items = document.querySelectorAll('ul.check li');
  if (!items.length) return;
  var key = 'ticks:' + location.pathname, saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
  var keep = function () { try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {} };
  items.forEach(function (li, i) {
    // A real checkbox, so screen readers and keyboards treat it as one. The line itself stays a list item, and its links still work.
    var tick = document.createElement('input');
    li.id = li.id || 'tick-' + i;
    tick.type = 'checkbox'; tick.checked = !!saved[i]; tick.setAttribute('aria-labelledby', li.id);
    li.classList.add('tick'); li.classList.toggle('on', tick.checked);
    li.insertBefore(tick, li.firstChild);
    var flip = function () {
      document.dispatchEvent(new CustomEvent('last-app-track', { detail: { name: 'checklist_use' } }));
      var on = tick.checked;
      li.classList.toggle('on', on);
      if (on) saved[i] = 1; else delete saved[i];
      keep();
    };
    tick.addEventListener('change', flip);
    li.addEventListener('click', function (e) { if (e.target !== tick && !e.target.closest('a')) tick.click(); });
  });
})();

// Homepage on phones: a small "Scroll" hint appears after 2 seconds, and goes away once the reader scrolls.
(function () {
  var hero = document.querySelector('.hero.photo'), cue = hero && hero.querySelector('.scroll-cue');
  if (!cue) return;
  var gone = false;
  var hide = function () { if (window.scrollY > 40) { gone = true; hero.classList.remove('cue'); window.removeEventListener('scroll', hide); } };
  window.addEventListener('scroll', hide, { passive: true });
  setTimeout(function () { if (!gone && window.scrollY <= 40) hero.classList.add('cue'); }, 2000);
  cue.addEventListener('click', function () {
    var next = document.querySelector('main');
    if (next) next.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
})();

// Search: a window over the page. The list of guides loads the first time it opens, and what you type stays on your device.
(function () {
  var links = document.querySelectorAll('[data-find]');
  if (!links.length || !window.HTMLDialogElement) return;
  var box, input, out, note, data, pause;
  // Counts that search was used and whether anything matched, once typing stops. Never the words.
  var count = function (found) {
    clearTimeout(pause);
    pause = setTimeout(function () { document.dispatchEvent(new CustomEvent('last-app-track', { detail: { name: 'site_search_use', once: found, data: { found: found } } })); }, 1500);
  };
  var STOP = ' a an the to of in on for my me our your his her and or with without how do does can what when if it is are am was i im to from at no not help need ';
  var esc = function (t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var norm = function (t) { return t.toLowerCase().replace(/[\u2019']/g, ''); };
  var trim = function (w) { return w.length > 4 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; };
  // A typed word counts when a word in the text starts with it, so results show up while you type.
  var has = function (text, w) { return (' ' + text.replace(/[^a-z0-9]+/g, ' ')).indexOf(' ' + w) !== -1; };
  var row = function (x) { return '<a href="' + x[2] + '"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></a>'; };
  var find = function (q) {
    var all = norm(q).split(/[^a-z0-9]+/).filter(Boolean), ws = all.filter(function (w) { return w.length > 1 && STOP.indexOf(' ' + w + ' ') < 0; }).map(trim);
    if (!ws.length) return [];
    return data.items.map(function (x, i) {
      var score = 0, met = 0;
      ws.forEach(function (w) {
        var s = has(x.t, w) ? 10 : has(x.s, w) ? 5 : has(x.k, w) ? 3 : 0;
        if (s < 4) (data.words[w] || []).forEach(function (o) { s = Math.max(s, has(x.t, o) ? 4 : has(x.s, o) ? 2 : 0); });
        if (s) met++; score += s;
      });
      if (all.length > 1 && has(x.t, all.join(' '))) score += 15;
      return { x: x, s: met === ws.length ? score + 20 : score, m: score, i: i };
    }).filter(function (r) { return r.m > 3; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).slice(0, 8).map(function (r) { return r.x; });
  };
  var draw = function () {
    if (!data) return;
    var q = input.value.trim();
    if (!q) { out.innerHTML = '<p>What\u2019s happening?</p>' + data.top.map(row).join(''); note.textContent = ''; return; }
    var hits = find(q);
    if (q.length > 2) count(hits.length ? 'yes' : 'no'); else clearTimeout(pause);
    out.innerHTML = hits.length ? hits.map(row).join('') : '<p>No guide matches that. Try one simple word, like \u201cwater\u201d or \u201cburn\u201d, or start here.</p>' + data.top.map(row).join('') + '<a href="/guides/"><b>See every guide</b></a>';
    note.textContent = hits.length ? hits.length + (hits.length === 1 ? ' guide found' : ' guides found') : 'No guide matches that';
    out.scrollTop = 0;
  };
  var load = function () {
    if (data) return draw();
    fetch('/search.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      d.items.forEach(function (x) { x.t = norm(x[0]); x.s = norm(x[1]); x.k = x[3] || ''; });
      data = d; draw();
    }).catch(function () { out.innerHTML = '<p>Search didn\u2019t load.</p><a href="/guides/"><b>See every guide</b></a>'; });
  };
  var make = function () {
    box = document.createElement('dialog');
    box.className = 'finder'; box.setAttribute('aria-label', 'Search the guides');
    box.innerHTML = '<form role="search">' + document.querySelector('[data-find] svg').outerHTML + '<input type="search" placeholder="Search the guides" aria-label="Search the guides" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="shut">Close</button></form><p class="sr" role="status"></p><div class="finder-out"></div>';
    document.body.appendChild(box);
    input = box.querySelector('input'); out = box.querySelector('.finder-out'); note = box.querySelector('[role=status]');
    input.addEventListener('input', draw);
    box.querySelector('.shut').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var a = out.querySelectorAll('a'); if (!a.length) return;
      // Up from the first result goes back to the search box.
      var at = [].indexOf.call(a, document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
      e.preventDefault(); (at === -1 ? input : a[at < 0 ? a.length - 1 : Math.min(at, a.length - 1)]).focus();
    });
    box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var a = out.querySelectorAll('a'); if (input.value.trim() && a.length) a[0].click(); });
  };
  var open = function (e) {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
    if (e) e.preventDefault();
    if (!box) make();
    if (!box.open) box.showModal();
    input.focus(); input.select(); load();
    if (typeof window.gtag === 'function') window.gtag('event', 'site_search_open', { page_path: location.pathname });
  };
  links.forEach(function (a) { a.addEventListener('click', open); });
  document.addEventListener('keydown', function (e) { if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open(); } });
})();
