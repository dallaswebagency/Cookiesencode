/* Cookies Encode plan cart.
   "Add to my plan" buttons fill a small cart. Visitors review it in a side drawer and send it as an enquiry.
   Delivery: the Google Apps Script web app below sends a branded email to the team and a thank-you email
   to the visitor. If APPS_URL is empty or the request fails, FormSubmit delivers the enquiry instead. */
(function () {
  var APPS_URL = '';
  var INBOX = 'nc@cookiesencode.us';
  var FALLBACK = 'https://formsubmit.co/ajax/' + INBOX;
  var KEY = 'ce-plan-v1';

  var ITEMS = {
    starter: { name: 'AI Starter', note: '25 team hours a month', price: 999, kind: 'monthly', group: 'plan' },
    partner: { name: 'AI Partner', note: '70 team hours a month', price: 2499, kind: 'monthly', group: 'plan' },
    team:    { name: 'AI Team', note: '150 team hours a month', price: 4999, kind: 'monthly', group: 'plan' },
    custom:  { name: 'Custom plan', note: 'From $9,000 a month, quoted after a call', price: 0, kind: 'quote', group: 'plan' },
    sprint:  { name: 'AI Discovery Sprint', note: 'Two weeks to a ranked AI roadmap', price: 990, kind: 'once' }
  };
  var SUGGEST = ['sprint'];

  var buttons = document.querySelectorAll('[data-add]');
  if (!buttons.length) return;

  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (k) { return ITEMS[k]; }); } catch (e) {}
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} };
  var money = function (n) { return '$' + n.toLocaleString('en-US'); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ---------- UI ---------- */
  var bar = document.createElement('div');
  bar.className = 'pc-bar'; bar.hidden = true;
  bar.innerHTML = '<span class="pc-bar__ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="20" r="1.3" fill="currentColor"/><circle cx="17" cy="20" r="1.3" fill="currentColor"/></svg><i class="pc-bar__n">0</i></span><span class="pc-bar__sum"></span><button type="button" class="pc-bar__go">Review my plan</button>';
  document.body.appendChild(bar);

  var toast = document.createElement('div');
  toast.className = 'pc-toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);

  var dr = document.createElement('div');
  dr.className = 'pc-drawer'; dr.hidden = true;
  dr.innerHTML =
    '<div class="pc-drawer__scrim" data-close></div>' +
    '<aside class="pc-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="pc-title">' +
      '<header class="pc-drawer__head"><div><span>Build your plan</span><h2 id="pc-title">Your plan</h2></div><button type="button" class="pc-x" data-close aria-label="Close">&times;</button></header>' +
      '<div class="pc-drawer__body">' +
        '<div class="pc-list"></div>' +
        '<div class="pc-totals"></div>' +
        '<div class="pc-sug"></div>' +
        '<form class="pc-form" novalidate>' +
          '<h3>Send us your plan</h3><p class="pc-form__lead">Add your details and Nakul will reply within one business day with next steps and a time to talk.</p>' +
          '<label>Your name<input name="name" autocomplete="name" required></label>' +
          '<label>Work email<input name="email" type="email" autocomplete="email" required></label>' +
          '<div class="pc-row"><label>Company<input name="company" autocomplete="organization"></label><label><span>Phone <small>(optional)</small></span><input name="phone" type="tel" autocomplete="tel"></label></div>' +
          '<label><span>Website <small>(optional)</small></span><input name="website" inputmode="url" placeholder="yourcompany.com"></label>' +
          '<label>What would you like to get done first?<textarea name="message" rows="3" placeholder="A sentence or two is plenty."></textarea></label>' +
          '<input class="pc-hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<p class="pc-err" hidden>Please add your name and a valid email.</p>' +
          '<button type="submit" class="btn btn--gold pc-send">Send my plan</button>' +
          '<p class="pc-fine">No payment now. We confirm scope and start date on a call first.</p>' +
        '</form>' +
      '</div>' +
    '</aside>';
  document.body.appendChild(dr);

  var list = dr.querySelector('.pc-list'), totals = dr.querySelector('.pc-totals'), sug = dr.querySelector('.pc-sug');
  var form = dr.querySelector('.pc-form'), lastFocus = null, born = Date.now(), touched = false;

  function sums() {
    var m = 0, o = 0, q = false;
    cart.forEach(function (k) { var it = ITEMS[k]; if (it.kind === 'monthly') m += it.price; else if (it.kind === 'once') o += it.price; else q = true; });
    return { m: m, o: o, q: q };
  }
  function priceLabel(it) { return it.kind === 'monthly' ? money(it.price) + '/month' : it.kind === 'once' ? money(it.price) + ' one-time' : 'Quote'; }

  function render() {
    var s = sums();
    buttons.forEach(function (b) {
      var on = cart.indexOf(b.dataset.add) > -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-added', on);
      var l = b.querySelector('.pc-l'); if (l) l.textContent = on ? 'Added to plan' : (b.dataset.label || 'Add to my plan');
    });
    bar.hidden = !cart.length; document.documentElement.classList.toggle('pc-on', !!cart.length);
    bar.querySelector('.pc-bar__n').textContent = cart.length;
    var parts = [];
    if (s.m) parts.push(money(s.m) + '/month');
    if (s.o) parts.push(money(s.o) + ' one-time');
    if (s.q) parts.push('custom quote');
    bar.querySelector('.pc-bar__sum').innerHTML = '<b>' + cart.length + ' item' + (cart.length === 1 ? '' : 's') + '</b> ' + parts.join(' + ');

    list.innerHTML = cart.length ? cart.map(function (k) {
      var it = ITEMS[k];
      return '<div class="pc-item"><div><b>' + esc(it.name) + '</b><small>' + esc(it.note) + '</small></div><span>' + priceLabel(it) + '</span><button type="button" class="pc-rm" data-rm="' + k + '" aria-label="Remove ' + esc(it.name) + '">&times;</button></div>';
    }).join('') : '<p class="pc-empty">Your plan is empty. Add a monthly plan or the Discovery Sprint to get started.</p>';

    totals.innerHTML = cart.length ?
      '<div><span>Monthly total</span><b>' + (s.q && !s.m ? 'Quoted' : money(s.m) + '/month') + '</b></div>' +
      '<div><span>One-time total</span><b>' + money(s.o) + '</b></div>' +
      '<div class="pc-first"><span>First payment</span><b>' + (s.q ? 'Confirmed on a call' : money(s.m + s.o)) + '</b></div>' +
      '<p>Prices in USD. AI tools, hosting and ad spend are billed at cost. Plans have a three-month minimum, then run month to month.</p>' : '';
    totals.hidden = !cart.length;

    var avail = SUGGEST.filter(function (k) { return cart.indexOf(k) < 0; });
    var plans = ['starter', 'partner', 'team'].filter(function (k) { return cart.indexOf(k) < 0 && !cart.some(function (c) { return ITEMS[c].group === 'plan'; }); });
    avail = avail.concat(plans);
    sug.innerHTML = avail.length ? '<span>Add to your plan</span><div>' + avail.map(function (k) { return '<button type="button" data-sug="' + k + '">+ ' + esc(ITEMS[k].name) + ' <small>' + priceLabel(ITEMS[k]) + '</small></button>'; }).join('') + '</div>' : '';
    sug.hidden = !avail.length;
    save();
  }

  function say(t) { toast.textContent = t; toast.classList.add('is-on'); clearTimeout(say.t); say.t = setTimeout(function () { toast.classList.remove('is-on'); }, 2200); }

  function add(k) {
    var it = ITEMS[k]; if (!it) return;
    if (cart.indexOf(k) > -1) { cart = cart.filter(function (c) { return c !== k; }); render(); say(it.name + ' removed from your plan.'); return; }
    var swapped = '';
    if (it.group) cart = cart.filter(function (c) { if (ITEMS[c].group === it.group) { swapped = ITEMS[c].name; return false; } return true; });
    cart.push(k); render();
    say(swapped ? 'Switched from ' + swapped + ' to ' + it.name + '.' : it.name + ' added to your plan.');
  }

  function open() {
    lastFocus = document.activeElement; dr.hidden = false; document.documentElement.classList.add('pc-lock');
    requestAnimationFrame(function () { dr.classList.add('is-open'); });
    setTimeout(function () { (dr.querySelector('.pc-x')).focus(); }, 50);
  }
  function close() {
    dr.classList.remove('is-open'); document.documentElement.classList.remove('pc-lock');
    setTimeout(function () { dr.hidden = true; }, 300);
    if (lastFocus) lastFocus.focus();
  }

  buttons.forEach(function (b) {
    var l = b.querySelector('.pc-l'); if (l) b.dataset.label = l.textContent;
    b.addEventListener('click', function () { add(b.dataset.add); });
  });
  bar.querySelector('.pc-bar__go').addEventListener('click', open);
  dr.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) return close();
    var rm = e.target.closest('[data-rm]'); if (rm) { cart = cart.filter(function (c) { return c !== rm.dataset.rm; }); render(); if (!cart.length) close(); return; }
    var sg = e.target.closest('[data-sug]'); if (sg) add(sg.dataset.sug);
  });
  document.addEventListener('keydown', function (e) {
    if (dr.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      var f = dr.querySelectorAll('button, input, textarea, [href]'); var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  ['keydown', 'pointerdown', 'touchstart'].forEach(function (ev) { form.addEventListener(ev, function () { touched = true; }, { passive: true }); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = form.querySelector('.pc-err'), ok = true;
    ['name', 'email'].forEach(function (n) {
      var i = form.elements[n], bad = !i.value.trim() || (n === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value.trim()));
      i.setAttribute('aria-invalid', bad ? 'true' : 'false'); if (bad) ok = false;
    });
    if (!cart.length) { ok = false; err.textContent = 'Add at least one plan before sending.'; }
    else err.textContent = 'Please add your name and a valid email.';
    err.hidden = ok; if (!ok) return;
    var bot = form.elements._honey.value || !touched || Date.now() - born < 4000;
    var btn = form.querySelector('.pc-send'); btn.disabled = true; btn.textContent = 'Sending...';
    var s = sums();
    var lines = cart.map(function (k) { var it = ITEMS[k]; return it.name + ' (' + it.note + '): ' + priceLabel(it); });
    var data = {
      name: form.elements.name.value.trim(), email: form.elements.email.value.trim(),
      company: form.elements.company.value.trim(), phone: form.elements.phone.value.trim(),
      website: form.elements.website.value.trim(), message: form.elements.message.value.trim(),
      items: JSON.stringify(cart.map(function (k) { var it = ITEMS[k]; return { id: k, name: it.name, note: it.note, price: priceLabel(it) }; })),
      plan: lines.join('\n'),
      monthly: s.q && !s.m ? 'Quoted' : money(s.m) + '/month', onetime: money(s.o),
      first: s.q ? 'Confirmed on a call' : money(s.m + s.o),
      page: location.href
    };
    var done = function () {
      cart = []; save();
      location.href = (document.querySelector('.nav__logo') || { href: '/' }).href.replace(/\/?$/, '/') + 'thank-you/?plan=1';
    };
    if (bot) return done();
    var viaForm = function () {
      var fd = new FormData();
      fd.append('Name', data.name); fd.append('email', data.email); fd.append('Company', data.company);
      fd.append('Phone', data.phone); fd.append('Website', data.website); fd.append('Message', data.message);
      fd.append('Plan', data.plan); fd.append('Monthly total', data.monthly); fd.append('One-time total', data.onetime); fd.append('First payment', data.first);
      fd.append('_subject', 'New plan request from ' + data.name + ' | Cookies Encode pricing page');
      fd.append('_template', 'table'); fd.append('_captcha', 'false');
      fd.append('_autoresponse', 'Hi ' + data.name.split(' ')[0] + ',\n\nThanks for sending your plan to Cookies Encode. Here is what you picked:\n\n' + data.plan + '\n\nFirst payment: ' + data.first + '\n\nNakul will reply within one business day to confirm scope and a time to talk.\n\nCookies Encode\n' + INBOX);
      return fetch(FALLBACK, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
    };
    var send = APPS_URL
      ? fetch(APPS_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data) }).catch(viaForm)
      : viaForm();
    send.then(done, done);
  });

  if (/[?&]review=1/.test(location.search) && cart.length) open();
  render();
})();
