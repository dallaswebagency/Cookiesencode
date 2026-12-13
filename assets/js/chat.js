/* Cookies Encode chat assistant: a guided chat that collects an enquiry and emails it.
   Email delivery uses FormSubmit (https://formsubmit.co). The first submission sends an
   activation email to INBOX; click the link in it once and every enquiry after that arrives. */
(function () {
  'use strict';
  var INBOX = 'nakul@dallaswebagency.us';
  var ENDPOINT = 'https://formsubmit.co/ajax/' + INBOX;
  var BOOK = (document.querySelector('a[href*="book-a-call/"]') || {}).href || 'book-a-call/';

  var steps = [
    { key: 'service', bot: "Hi, I'm Emma, the AI assistant at Cookies Encode. What would you like help with today?",
      options: ['AI agents & chatbots', 'Automations', 'AI product or MVP', 'Custom software or app', 'Website or Shopify', 'SEO & ads', 'Not sure yet'] },
    { key: 'problem', bot: "Got it. In a sentence or two, what's the problem you'd like to solve?", input: 'text', placeholder: 'e.g. We miss calls after hours and lose leads' },
    { key: 'who', bot: 'Thanks. Which best describes you?', options: ['Business', 'Startup or SaaS', 'Agency', 'Something else'] },
    { key: 'timeline', bot: 'How soon would you like to start?', options: ['As soon as possible', 'Within a month', 'In 1 to 3 months', 'Just exploring'] },
    { key: 'budget', bot: 'Roughly what monthly budget do you have in mind?', options: ['Under $1,000', '$1,000 to $2,500', '$2,500 to $5,000', '$5,000+', 'Not sure yet'] },
    { key: 'name', bot: 'Nearly done. What is your name?', input: 'text', placeholder: 'Your name', required: true },
    { key: 'email', bot: 'And the best email to reach you?', input: 'email', placeholder: 'you@company.com', required: true },
    { key: 'company', bot: 'Company name or website? (optional)', input: 'text', placeholder: 'Company or website', skip: true }
  ];
  var labels = { service: 'Interested in', problem: 'Problem to solve', who: 'Type', timeline: 'Timeline', budget: 'Monthly budget', name: 'Name', email: 'Email', company: 'Company / website' };
  var data = {}, i = 0, started = false;

  var root = document.createElement('div');
  root.className = 'cb';
  root.innerHTML =
    '<button class="cb__launch" type="button" aria-expanded="false" aria-controls="cb-panel">' +
      '<span class="cb__dot"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4V5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 10h8M8 13h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
      '<span class="cb__label">Chat with Emma</span></button>' +
    '<section class="cb__panel" id="cb-panel" role="dialog" aria-label="Chat with Cookies Encode" hidden>' +
      '<header class="cb__head"><span class="cb__avatar"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#DCC8A2"/><path d="M9 33c1-7 5-10 11-10s10 3 11 10a19 19 0 0 1-22 0z" fill="#10141F"/><path d="M11 21c-1-8 3-13 9-13s10 5 9 13c-1 3-2 5-3 6l-1-8c-2-1-6-2-10-4-1 3-2 5-3 6l-1 6c-1-1-1-3 0-6z" fill="#5A3E2B"/><circle cx="20" cy="18" r="6.5" fill="#F1D9C4"/><path d="M13.5 17c1-5 4-7 7-7s5 2 6 6c-3-1-6-3-8-5-1 3-3 5-5 6z" fill="#5A3E2B"/></svg></span><div><b>Emma</b><small><i></i>AI assistant at Cookies Encode</small></div>' +
      '<button class="cb__close" type="button" aria-label="Close chat">&times;</button></header>' +
      '<div class="cb__log" aria-live="polite"></div>' +
      '<div class="cb__foot"></div>' +
    '</section>';
  document.body.appendChild(root);

  var launch = root.querySelector('.cb__launch'), panel = root.querySelector('.cb__panel'),
      log = root.querySelector('.cb__log'), foot = root.querySelector('.cb__foot');

  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function say(text, who, html) {
    var m = document.createElement('div');
    m.className = 'cb__msg cb__msg--' + (who || 'bot');
    if (html) m.innerHTML = text; else m.textContent = text;
    log.appendChild(m); scroll(); return m;
  }
  function typing(then) {
    var t = say('<span></span><span></span><span></span>', 'bot', true);
    t.classList.add('cb__typing');
    setTimeout(function () { t.remove(); then(); }, 650);
  }
  function clearFoot() { foot.innerHTML = ''; }

  function ask() {
    var s = steps[i];
    if (!s) return submit();
    typing(function () {
      say(s.bot);
      clearFoot();
      if (s.options) {
        var wrap = document.createElement('div'); wrap.className = 'cb__opts';
        s.options.forEach(function (o) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'cb__opt'; b.textContent = o;
          b.onclick = function () { answer(o); };
          wrap.appendChild(b);
        });
        foot.appendChild(wrap);
      } else {
        var f = document.createElement('form'); f.className = 'cb__form'; f.noValidate = true;
        f.innerHTML = '<input class="cb__input" type="' + s.input + '" placeholder="' + esc(s.placeholder || '') + '" aria-label="' + esc(s.bot) + '"' +
          (s.input === 'email' ? ' autocomplete="email"' : s.key === 'name' ? ' autocomplete="name"' : '') + '>' +
          (s.skip ? '<button class="cb__skip" type="button">Skip</button>' : '') +
          '<button class="cb__send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2-7-8-1z" fill="currentColor"/></svg></button>';
        var input = f.querySelector('input');
        f.onsubmit = function (e) {
          e.preventDefault();
          var v = input.value.trim();
          if (!v && (s.required || !s.skip)) { input.focus(); input.classList.add('is-bad'); return; }
          if (s.input === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { input.classList.add('is-bad'); say("That email doesn't look quite right. Could you check it?"); return; }
          answer(v);
        };
        if (s.skip) f.querySelector('.cb__skip').onclick = function () { answer(''); };
        foot.appendChild(f);
        setTimeout(function () { input.focus(); }, 50);
      }
    });
  }

  function answer(v) {
    var s = steps[i];
    data[s.key] = v;
    if (v) say(v, 'me'); else say('Skipped', 'me');
    i++; clearFoot(); ask();
  }

  function review() {
    typing(function () {
      var rows = Object.keys(labels).filter(function (k) { return data[k]; })
        .map(function (k) { return '<li><span>' + labels[k] + '</span>' + esc(data[k]) + '</li>'; }).join('');
      say('Thanks, ' + esc(data.name.split(' ')[0]) + '! Here is what I\'ll send to our team:<ul class="cb__sum">' + rows + '</ul>', 'bot', true);
      clearFoot();
      var wrap = document.createElement('div'); wrap.className = 'cb__opts cb__opts--end';
      var send = document.createElement('button'); send.type = 'button'; send.className = 'cb__opt cb__opt--go'; send.textContent = 'Send my enquiry';
      var redo = document.createElement('button'); redo.type = 'button'; redo.className = 'cb__opt'; redo.textContent = 'Start over';
      send.onclick = submit; redo.onclick = restart;
      wrap.appendChild(send); wrap.appendChild(redo); foot.appendChild(wrap);
    });
  }

  function submit() {
    clearFoot();
    var t = say('<span></span><span></span><span></span>', 'bot', true); t.classList.add('cb__typing');
    var body = {
      _subject: 'New website chat enquiry: ' + (data.service || '') + ' (' + data.name + ')',
      _template: 'table', _captcha: 'false', _replyto: data.email, _honey: '',
      email: data.email,
      _autoresponse: 'Hi ' + data.name.split(' ')[0] + ', thank you for reaching out to Cookies Encode (formerly Dallas Web Agency). We have received your enquiry about ' + (data.service || 'your project') + ' and our team will get back to you within a few hours. If you would like to talk sooner, you can book a free 30-minute call here: ' + BOOK + '. Talk soon, the Cookies Encode team.',
      page: location.href
    };
    Object.keys(labels).forEach(function (k) { body[labels[k]] = data[k] || '-'; });
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error('send failed'); return r.json(); })
      .then(function () {
        t.remove();
        say('Thank you, ' + esc(data.name.split(' ')[0]) + '! Your enquiry has been sent. Our team will reach out to you within a few hours.', 'bot', true);
        say('We\'ve also emailed a confirmation to ' + esc(data.email) + '. Want to talk sooner? <a href="' + BOOK + '">Book a free 30-minute call</a>.', 'bot', true);
        done();
      })
      .catch(function () {
        t.remove();
        var lines = Object.keys(labels).map(function (k) { return labels[k] + ': ' + (data[k] || '-'); }).join('\n');
        var mail = 'mailto:' + INBOX + '?subject=' + encodeURIComponent('Website enquiry from ' + data.name) + '&body=' + encodeURIComponent(lines);
        say('Sorry, that didn\'t go through. You can <a href="' + mail + '">send it by email instead</a> or <a href="' + BOOK + '">book a call</a>.', 'bot', true);
        done();
      });
  }
  function done() {
    var wrap = document.createElement('div'); wrap.className = 'cb__opts cb__opts--end';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cb__opt'; b.textContent = 'Start a new chat';
    b.onclick = restart; wrap.appendChild(b); foot.appendChild(wrap);
  }
  function restart() { data = {}; i = 0; log.innerHTML = ''; clearFoot(); ask(); }

  function open() {
    panel.hidden = false; root.classList.add('is-open'); launch.setAttribute('aria-expanded', 'true');
    var rv = document.getElementById('rv'); if (rv) rv.classList.add('is-behind');
    if (!started) { started = true; ask(); }
  }
  function close() {
    panel.hidden = true; root.classList.remove('is-open'); launch.setAttribute('aria-expanded', 'false');
    var rv = document.getElementById('rv'); if (rv) rv.classList.remove('is-behind');
    launch.focus();
  }
  launch.onclick = function () { panel.hidden ? open() : close(); };
  root.querySelector('.cb__close').onclick = close;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
  document.querySelectorAll('[data-open-chat]').forEach(function (el) { el.addEventListener('click', function (e) { e.preventDefault(); open(); }); });
})();
