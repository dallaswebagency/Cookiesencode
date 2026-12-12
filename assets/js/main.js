/* CookiesEncode site scripts: header, mobile nav, reveal on scroll */
(function () {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav__toggle');

  // Header background on scroll
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = header.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }

  // Mobile: tap a dropdown parent to expand its links
  document.querySelectorAll('.nav__item > button.nav__link').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!header.classList.contains('is-open')) return;
      const item = btn.parentElement;
      const expanded = item.classList.toggle('is-expanded');
      btn.setAttribute('aria-expanded', expanded);
    });
  });

  // Close menu on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('is-open')) {
      header.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  });

  // Reveal on scroll
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add('is-in'));
  }

  // Booking calendar: weekdays from today for the next 60 days are selectable
  document.querySelectorAll('.cal').forEach((cal) => {
    const grid = cal.querySelector('.cal__grid');
    const title = cal.querySelector('.cal__title');
    const picked = cal.querySelector('.cal__picked');
    const go = cal.querySelector('.cal__go');
    const prev = cal.querySelector('[data-dir="-1"]');
    const next = cal.querySelector('[data-dir="1"]');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const last = new Date(today); last.setDate(last.getDate() + 60);
    let view = new Date(today.getFullYear(), today.getMonth(), 1);
    let chosen = null;
    const fmt = (d, o) => d.toLocaleDateString(undefined, o);
    const render = () => {
      title.textContent = fmt(view, { month: 'long', year: 'numeric' });
      grid.innerHTML = '';
      const lead = (view.getDay() + 6) % 7;
      for (let i = 0; i < lead; i++) grid.appendChild(document.createElement('span'));
      const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const date = new Date(view.getFullYear(), view.getMonth(), d);
        const wd = date.getDay();
        const ok = date >= today && date <= last && wd !== 0 && wd !== 6;
        const el = document.createElement(ok ? 'button' : 'span');
        el.textContent = d;
        if (ok) {
          el.type = 'button';
          el.setAttribute('aria-label', fmt(date, { weekday: 'long', month: 'long', day: 'numeric' }));
          el.setAttribute('aria-pressed', chosen && +chosen === +date ? 'true' : 'false');
          if (+date === +today) el.classList.add('is-today');
          el.addEventListener('click', () => {
            chosen = date; render();
            picked.textContent = fmt(date, { weekday: 'long', month: 'long', day: 'numeric' }) + ' selected';
            go.innerHTML = 'See times for ' + fmt(date, { month: 'short', day: 'numeric' }) + ' <svg><use href="#i-arrow"/></svg>';
          });
        }
        grid.appendChild(el);
      }
      prev.disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
      next.disabled = new Date(view.getFullYear(), view.getMonth() + 1, 1) > last;
    };
    [prev, next].forEach((b) => b.addEventListener('click', () => {
      view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.dir, 1); render();
    }));
    render();
  });


  // Hero rotating words: types and deletes each phrase
  document.querySelectorAll('.rotator').forEach((r) => {
    const words = r.dataset.words.split('|'); const out = r.querySelector('.rotator__text');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0, n = words[0].length, del = true;
    const tick = () => {
      const w = words[i];
      if (del) { n--; out.textContent = w.slice(0, n); if (n <= 0) { del = false; i = (i + 1) % words.length; } return setTimeout(tick, 32); }
      n++; out.textContent = words[i].slice(0, n);
      if (n >= words[i].length) { del = true; return setTimeout(tick, 2200); }
      setTimeout(tick, 60);
    };
    setTimeout(tick, 2600);
  });

  // Case study filters
  document.querySelectorAll('[data-filter]').forEach((b, _, all) => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    all.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    document.querySelectorAll('.case[data-cat]').forEach((c) => {
      c.hidden = !(f === 'all' || c.dataset.cat === f || c.dataset.cat === 'all');
    });
  }));

  // Lead magnet forms: posts to data-endpoint (set to your email tool) then shows the thank-you state
  document.querySelectorAll('form[data-lead]').forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = form.querySelector('.lead-form__error');
    let ok = true;
    form.querySelectorAll('[required]').forEach((i) => {
      const bad = !i.value.trim() || (i.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value));
      i.setAttribute('aria-invalid', bad ? 'true' : 'false'); if (bad) ok = false;
    });
    err.hidden = ok; if (!ok) return;
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    const url = form.dataset.endpoint;
    if (url) {
      try { await fetch(url, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }); } catch (_) {}
    }
    form.querySelector('.lead-form__done').hidden = false;
  }));


  // Trustpilot review pop-up: real reviews, rotates, pauses on hover, can be closed for the session
  (function () {
    const box = document.getElementById('rv'), src = document.getElementById('rv-data');
    if (!box || !src) return;
    let off = false; try { off = sessionStorage.getItem('rv-off') === '1'; } catch (e) {}
    if (off) return;
    const list = JSON.parse(src.textContent);
    const M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const C = { US: 'United States', AU: 'Australia', GB: 'United Kingdom', ES: 'Spain', BW: 'Botswana' };
    const t = box.querySelector('.rv__text'), n = box.querySelector('.rv__name'), m = box.querySelector('.rv__meta'), a = box.querySelector('.rv__avatar');
    let i = Math.floor(Math.random() * list.length), timer, paused = false, left = 7000, started;
    const show = () => {
      const r = list[i % list.length]; i++;
      const [y, mo] = r.d.split('-');
      t.textContent = '\u201C' + r.t + '\u201D'; n.textContent = r.n;
      m.textContent = (C[r.c] || r.c) + ' \u00B7 ' + M[+mo - 1] + ' ' + y + ' \u00B7 on Trustpilot';
      a.textContent = r.n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
      box.classList.remove('is-run'); void box.offsetWidth; box.classList.add('is-run');
      left = 7000; started = Date.now(); timer = setTimeout(show, left);
    };
    box.addEventListener('mouseenter', () => { paused = true; clearTimeout(timer); left -= Date.now() - started; });
    box.addEventListener('mouseleave', () => { if (!paused) return; paused = false; started = Date.now(); timer = setTimeout(show, Math.max(left, 800)); });
    box.querySelector('.rv__close').addEventListener('click', () => {
      clearTimeout(timer); box.classList.remove('is-in'); setTimeout(() => (box.hidden = true), 400);
      try { sessionStorage.setItem('rv-off', '1'); } catch (e) {}
    });
    const start = () => { box.hidden = false; requestAnimationFrame(() => box.classList.add('is-in')); show(); };
    if (matchMedia('(max-width: 680px)').matches) {
      const onScroll = () => { if (scrollY > innerHeight * 1.2) { removeEventListener('scroll', onScroll); setTimeout(start, 800); } };
      addEventListener('scroll', onScroll, { passive: true });
    } else setTimeout(start, 6000);
  })();

  // Footer year
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
