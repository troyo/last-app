// Calculators on /tools/. Plain JavaScript. The numbers people type stay on the page;
// Google Analytics only hears which calculator was used (site.js sends it).
(function () {
  var forms = document.querySelectorAll('.calc');
  if (!forms.length) return;
  var $ = function (id) { return document.getElementById(id); };
  var n = function (id, lo, hi) { var v = parseFloat($(id).value); if (isNaN(v)) v = lo; return Math.max(lo, Math.min(hi, v)); };
  var items = function (el, rows) { el.innerHTML = rows.map(function (r) { return '<li>' + r + '</li>'; }).join(''); };
  var fmt = function (v) { return v.toLocaleString('en-US'); };
  var up = function (v, step) { return Math.ceil(v / step - 1e-9) * step; };
  var plural = function (v, w) { return fmt(v) + ' ' + w + (v === 1 ? '' : 's'); };

  var run = {
    water: function () {
      var people = Math.round(n('w-people', 1, 50)), days = n('w-days', 1, 365), hot = n('w-hot', 0, 1);
      var each = hot ? 1.5 : 1, gal = Math.ceil(people * days * each);
      $('w-gal').textContent = fmt(gal);
      $('w-detail').textContent = 'That is ' + each + ' gallon' + (each === 1 ? '' : 's') + ' per person per day for ' + plural(people, 'person').replace('persons', 'people') + ' for ' + plural(days, 'day') + '.';
      var rows = ['About ' + plural(Math.ceil(gal / 3.17), 'case') + ' of bottled water (24 half-liter bottles each)', 'Or ' + plural(Math.ceil(gal / 5), 'jug') + ' of 5 gallons', 'Add more for pets and washing'];
      if (days > 30) rows.push('That is a lot to store. Keep at least ' + fmt(Math.ceil(people * 30 * each)) + ' gallons, plus a filter or plain bleach and a source you can refill from.');
      items($('w-list'), rows);
    },
    waterdays: function () {
      var have = n('d-gal', 1, 9999), people = Math.round(n('d-people', 1, 50)), hot = n('d-hot', 0, 1);
      var each = hot ? 1.5 : 1, days = Math.floor(have / (people * each));
      $('d-days').textContent = days < 1 ? 'Less than 1' : fmt(days);
      $('d-unit').textContent = days === 1 || days < 1 ? 'day' : 'days';
      $('d-detail').textContent = fmt(have) + ' gallon' + (have === 1 ? '' : 's') + ' for ' + plural(people, 'person').replace('persons', 'people') + ' at ' + each + ' gallon' + (each === 1 ? '' : 's') + ' each per day.' + (days < 3 ? ' That is under the 3 days everyone should have. Fill more containers now if the taps still run.' : '');
    },
    food: function () {
      var adults = Math.round(n('f-adults', 0, 50)), kids = Math.round(n('f-kids', 0, 50)), days = n('f-days', 1, 365);
      var eq = adults + kids / 2, f = (eq * days) / 365;
      var grains = up(400 * f, 1), beans = up(60 * f, 1), sugar = up(60 * f, 1), oil = up(10 * f, 0.5), salt = up(8 * f, 0.5), milk = up(16 * f, 0.5);
      $('f-lb').textContent = fmt(grains + beans + sugar + salt + milk);
      var q = function (v) { return fmt(v) + (v === 1 ? ' quart' : ' quarts'); };
      // Rough food energy: grains 1,650 kcal/lb, beans 1,550, sugar 1,750, powdered milk 1,600, oil 7,700 per quart.
      var kcal = Math.round((grains * 1650 + beans * 1550 + sugar * 1750 + milk * 1600 + oil * 7700) / Math.max(0.5, eq) / days / 100) * 100;
      $('f-detail').textContent = 'For ' + plural(adults, 'adult') + (kids ? ' and ' + plural(kids, 'young child').replace('childs', 'children') : '') + ' for ' + plural(days, 'day') + ', plus ' + q(oil) + ' of cooking oil. That is about ' + fmt(kcal) + ' calories per adult per day.';
      var rows = ['<b>' + fmt(grains) + ' lb</b> of grains: rice, oats, pasta, flour', '<b>' + fmt(beans) + ' lb</b> of dried beans and lentils', '<b>' + fmt(sugar) + ' lb</b> of sugar or honey', '<b>' + q(oil) + '</b> of cooking oil or other fats', '<b>' + fmt(salt) + ' lb</b> of salt', '<b>' + fmt(milk) + ' lb</b> of powdered milk', 'Plus canned meat, fish, fruit and vegetables for variety, and multivitamins'];
      if (days <= 30) rows.push('Short emergency? These staples need water and a way to cook. For the first days, also keep food you can eat cold: canned meals, peanut butter, crackers, dried fruit.');
      items($('f-list'), rows);
    },
    mre: function () {
      // About 1,250 calories an MRE, 12 to a case, about 22 lb a case (Defense Logistics Agency).
      var people = Math.round(n('m-people', 1, 50)), days = n('m-days', 1, 365), each = n('m-each', 2, 3);
      var total = people * days * each, boxes = Math.ceil(total / 12);
      $('m-n').textContent = fmt(total);
      $('m-detail').textContent = 'That is ' + plural(boxes, 'case') + ' of 12, at ' + each + ' MREs per person per day.';
      var rows = ['About ' + fmt(each * 1250) + ' calories per person per day', 'Weighs about ' + fmt(Math.round(total * 22 / 12)) + ' pounds', 'Also store ' + plural(people * days, 'gallon') + ' of water, 1 gallon per person per day', 'Children under 7 need about half as much'];
      if (days > 21) rows.push('MREs should not be your only food for more than 21 days. Mix in canned food and staples.');
      items($('m-list'), rows);
    },
    gen: function () {
      // Running watts of everything ticked, plus the one biggest extra starting push (EWEB sizing sheet).
      var on = Array.prototype.filter.call(document.querySelectorAll('[data-calc="gen"] input'), function (el) { return el.checked; });
      var most = 0, sum = 0, wired = false;
      on.forEach(function (el) { sum += +el.dataset.run; most = Math.max(most, +el.dataset.start); if (el.dataset.wired) wired = true; });
      var start = sum + most;
      $('g-start').textContent = on.length ? fmt(up(start, 100)) : '0';
      $('g-detail').textContent = on.length ? 'And at least ' + fmt(up(sum, 100)) + ' running watts.' : 'Tick at least one thing above.';
      if (!on.length) { items($('g-list'), []); return; }
      var rows = ['With 20 percent to spare: ' + fmt(up(start * 1.2, 100)) + ' starting and ' + fmt(up(sum * 1.2, 100)) + ' running watts'];
      if (!most) rows.push('Nothing here has a big motor, so a battery power station could run it for a while, indoors');
      if (start > 9000) rows.push('That is more than most portable generators give. Take turns, drop something, or ask about a home standby generator');
      if (wired) rows.push('Something you ticked is usually wired into the house, so you need an electrician to fit a transfer switch');
      rows.push('These are typical numbers. Check the labels on your own things');
      items($('g-list'), rows);
    },
    fridge: function () {
      var h = n('r-hours', 0, 500), shut = n('r-door', 0, 1), lim = n('r-full', 24, 48);
      var card = function (ok, title, text) { return '<p class="verdict ' + (ok ? 'ok' : 'bad') + '">' + title + '</p><p>' + text + '</p>'; };
      var fr;
      if (h < 4 && shut) fr = card(true, 'Fridge: still safe', 'About ' + plural(Math.round((4 - h) * 10) / 10, 'hour') + ' left. Keep the door shut. Before 4 hours are up, move meat, fish, milk, eggs and leftovers into a cooler with ice.');
      else if (h < 4) fr = card(false, 'Fridge: check now', 'An opened fridge warms up faster than 4 hours. Move meat, fish, milk, eggs and leftovers onto ice now. Throw out any that no longer feel cold.');
      else fr = card(false, 'Fridge: throw out the risky food', 'After 4 hours, throw out meat, fish, milk, soft cheese, eggs and leftovers unless they were on ice. Hard cheese, butter, whole fruit and vegetables, jam, ketchup and mustard are fine.');
      $('r-fridge').innerHTML = fr;
      $('r-freezer').innerHTML = h < lim
        ? card(true, 'Freezer: still safe', 'About ' + plural(Math.round(lim - h), 'hour') + ' left if the door stays shut. Do not open it to check.')
        : card(false, 'Freezer: check each item', 'Food that still has ice crystals or feels fridge-cold can be cooked or frozen again. Throw out anything that has thawed and been warm for more than 2 hours.');
    },
  };
  Array.prototype.forEach.call(forms, function (form) {
    var go = run[form.dataset.calc];
    if (!go) return;
    form.addEventListener('input', go);
    form.addEventListener('change', go);
    var used = function () { document.dispatchEvent(new CustomEvent('last-app-track', { detail: { name: 'calculator_use', once: form.dataset.calc, data: { calculator: form.dataset.calc } } })); };
    form.addEventListener('input', used);
    form.addEventListener('change', used);
    go();
  });
})();
