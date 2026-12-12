/* Flippy: FlipList's built-in assistant and 24/7 support.
   A chat button on every page. Questions go to the "flippy" function in Supabase, which holds the AI key and looks up
   leads with the person's own login (so it sees only what they can see on the site). "Talk to a person" saves a request
   for the FlipList team, and shows the support phone number once config.js has one (supportPhone). */
(function () {
  'use strict';
  if (window.Flippy) return;
  var CFG = window.FLIPLIST_CONFIG || {};
  var SB_URL = CFG.supabaseUrl || 'https://jlpebcuzzqlisgmzcjyf.supabase.co';
  var SB_KEY = CFG.supabaseKey || 'sb_publishable_1_tKtmHUxQzKOhV0fTJexA_wqw_-RTF';
  var FN = SB_URL + '/functions/v1/flippy/';
  var AUTH_KEY = 'sb-' + SB_URL.replace(/^https:\/\//, '').split('.')[0] + '-auth-token';
  var inApp = !!document.getElementById('fl-gate');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function supportPhone() { return ((window.FLIPLIST_CONFIG || {}).supportPhone || '').trim(); }
  function supportHours() { return ((window.FLIPLIST_CONFIG || {}).supportHours || '').trim(); }
  function telHref(p) { return 'tel:' + p.replace(/[^\d+]/g, ''); }

  // Small, safe Markdown: paragraphs, **bold**, *italic*, lists, and links to http(s) pages only.
  function md(text) {
    var lines = esc(text).split(/\n/), out = [], list = null;
    function inline(s) {
      return s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    }
    function close() { if (list) { out.push('</' + list + '>'); list = null; } }
    lines.forEach(function (ln) {
      var m;
      if ((m = ln.match(/^\s*[-•*]\s+(.*)/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push('<li>' + inline(m[1]) + '</li>'); }
      else if ((m = ln.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push('<li>' + inline(m[1]) + '</li>'); }
      else if ((m = ln.match(/^\s*#{1,4}\s+(.*)/))) { close(); out.push('<p class="fy-h">' + inline(m[1]) + '</p>'); }
      else if (!ln.trim()) { close(); }
      else { close(); out.push('<p>' + inline(ln) + '</p>'); }
    });
    close();
    return out.join('');
  }

  // The visitor's login, if any: from the app when it's running, otherwise from the saved sign-in in this browser.
  function session() {
    if (window.FL_DB && window.FL_DB.auth) {
      return window.FL_DB.auth.getSession().then(function (r) { return r.data && r.data.session; }).catch(function () { return null; });
    }
    try {
      var raw = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); var s = raw && (raw.currentSession || raw);
      if (s && s.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now() + 30000)) return Promise.resolve(s);
    } catch (e) {}
    return Promise.resolve(null);
  }

  function where() {
    var h = location.hash.replace(/^#/, ''), file = (location.pathname.split('/').pop() || 'index.html');
    var m = h.match(/^lead\/(.+)$/);
    var page = /about/.test(file) ? 'About page' : /learn/.test(file) ? 'Learn page' : (document.getElementById('fl-gate') && !document.getElementById('fl-gate').hidden && getComputedStyle(document.getElementById('fl-gate')).display !== 'none') ? 'Sign-in or account screen' : m ? 'A house page' : ('App: ' + (h || 'all leads'));
    return { page: page, lead_id: m ? decodeURIComponent(m[1]) : null };
  }

  // ---------- state ----------
  var who = 'guest', msgs = [], busy = false, big = localStorage.getItem('flippy:big') === '1';
  function storeKey() { return 'flippy:v1:' + who; }
  function load() { try { msgs = JSON.parse(localStorage.getItem(storeKey()) || '[]').slice(-40); } catch (e) { msgs = []; } }
  function save() { try { localStorage.setItem(storeKey(), JSON.stringify(msgs.slice(-40))); } catch (e) {} }

  // ---------- UI ----------
  var ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#14532D"/><path d="M12 25.5 24 15l12 10.5" fill="none" stroke="#F9F7F2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 24v10.5h16V24" fill="none" stroke="#F9F7F2" stroke-width="3" stroke-linejoin="round"/><circle cx="20.5" cy="28" r="1.8" fill="#F9F7F2"/><circle cx="27.5" cy="28" r="1.8" fill="#F9F7F2"/><path d="M21 31.4c1.8 1.4 4.2 1.4 6 0" fill="none" stroke="#F9F7F2" stroke-width="1.8" stroke-linecap="round"/><circle cx="36.5" cy="12.5" r="4.5" fill="#997C3E" stroke="#F9F7F2" stroke-width="1.6"/></svg>';
  var I = {
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-6 16-3-7-7-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    house: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7M6 10v10h12V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'
  };

  var launch = el('button', 'fy-launch', ICON + '<span>Ask Flippy</span>');
  launch.type = 'button'; launch.setAttribute('aria-haspopup', 'dialog'); launch.setAttribute('aria-controls', 'flippy');
  var panel = el('section', 'fy-panel' + (big ? ' fy-big' : ''));
  panel.id = 'flippy'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Flippy, FlipList assistant'); panel.hidden = true;
  panel.innerHTML =
    '<header class="fy-head">' + ICON +
      '<div class="fy-title"><b>Flippy</b><span><i class="fy-dot"></i>FlipList help · 24/7</span></div>' +
      '<button type="button" class="fy-ic" data-fy="size" title="Change text size" aria-label="Change text size">A<small>A</small></button>' +
      '<button type="button" class="fy-ic" data-fy="close" aria-label="Close Flippy">' + I.x + '</button>' +
    '</header>' +
    '<div class="fy-bar"><button type="button" class="fy-human" data-fy="human">' + I.person + 'Talk to a person</button><button type="button" class="fy-new" data-fy="new">New chat</button></div>' +
    '<div class="fy-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
    '<form class="fy-form" autocomplete="off">' +
      '<label class="fy-sr" for="fy-in">Type your question for Flippy</label>' +
      '<textarea id="fy-in" rows="1" placeholder="Type your question…" maxlength="2000"></textarea>' +
      '<button type="button" class="fy-mic" data-fy="mic" aria-label="Speak your question" hidden>' + I.mic + '</button>' +
      '<button type="submit" class="fy-send" aria-label="Send">' + I.send + '<span>Send</span></button>' +
    '</form>' +
    '<p class="fy-foot">Flippy can make mistakes. Check the notice before you act. Not legal or financial advice.</p>';
  document.body.appendChild(launch); document.body.appendChild(panel);
  var log = panel.querySelector('.fy-log'), input = panel.querySelector('#fy-in'), form = panel.querySelector('.fy-form');

  function scroll() { log.scrollTop = log.scrollHeight; }

  function chips(list) {
    var box = el('div', 'fy-chips');
    list.forEach(function (c) { var b = el('button', 'fy-chip', esc(c)); b.type = 'button'; b.onclick = function () { if (c === 'Talk to a person') showHandoff(''); else ask(c); }; box.appendChild(b); });
    return box;
  }
  function suggestions() {
    var w = where();
    if (w.lead_id) return ['Explain this house in plain English', 'Help me plan my call to this owner', 'What should I check before I make an offer?'];
    if (who === 'guest') return ['What is FlipList?', 'What does "below area value" mean?', 'Which counties do you cover?', 'Talk to a person'];
    return ['Show me the best deals right now', 'Houses with a sale in the next 3 weeks', 'Absentee owners with a phone number', 'How do I call an owner?'];
  }
  function welcome() {
    log.innerHTML = '';
    var hi = who === 'guest'
      ? "Hi, I'm **Flippy**. I can answer questions about FlipList, explain how foreclosures work in Mississippi and Georgia, and help you get started. Sign in and I can search your houses too."
      : "Hi, I'm **Flippy**. Ask me to find houses, explain a lead, plan a call, run the numbers, or show you how anything on FlipList works. I'm here any time.";
    var m = bubble('assistant', hi, true); m.appendChild(chips(suggestions()));
  }
  function bubble(role, text, noSave) {
    var row = el('div', 'fy-msg fy-' + role), body = el('div', 'fy-body', role === 'assistant' ? md(text) : esc(text).replace(/\n/g, '<br>'));
    if (role === 'assistant') row.insertAdjacentHTML('afterbegin', '<span class="fy-av">' + ICON + '</span>');
    row.appendChild(body); log.appendChild(row); scroll();
    if (!noSave) { msgs.push({ role: role, content: text }); save(); }
    return body;
  }
  function speakBtn(body, text) {
    if (!('speechSynthesis' in window) || !text) return;
    var b = el('button', 'fy-say', I.speak + 'Read aloud'); b.type = 'button';
    b.onclick = function () {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); b.lastChild.textContent = 'Read aloud'; return; }
      var u = new SpeechSynthesisUtterance(text.replace(/\*\*|[#*_`]/g, '')); u.lang = 'en-US'; u.rate = .95;
      u.onend = function () { b.lastChild.textContent = 'Read aloud'; };
      b.lastChild.textContent = 'Stop reading'; speechSynthesis.speak(u);
    };
    body.appendChild(b);
  }
  function leadLinks(body, items) {
    var box = el('div', 'fy-leads');
    items.forEach(function (it) {
      var a = el('a', 'fy-lead', I.house + '<span><b>' + esc(it.address) + '</b>' + esc(it.city ? ' · ' + it.city : '') + '</span>');
      a.href = (inApp ? '' : './') + '#lead/' + encodeURIComponent(it.id);
      a.onclick = function () { if (matchMedia('(max-width: 700px)').matches) close(); };
      box.appendChild(a);
    });
    body.appendChild(box);
  }
  function render() {
    if (!msgs.length) { welcome(); return; }
    log.innerHTML = '';
    msgs.forEach(function (m) { var b = bubble(m.role, m.content, true); if (m.role === 'assistant') { if (m.leads) leadLinks(b, m.leads); speakBtn(b, m.content); } });
  }

  // ---------- talking to Flippy ----------
  function ask(text) {
    text = (text || '').trim(); if (!text || busy) return;
    var first = !msgs.length; if (first) log.innerHTML = '';
    bubble('user', text); input.value = ''; grow();
    busy = true; form.classList.add('fy-wait');
    var row = el('div', 'fy-msg fy-assistant'); row.innerHTML = '<span class="fy-av">' + ICON + '</span>';
    var body = el('div', 'fy-body'), status = el('p', 'fy-status', '<i></i><i></i><i></i><span>Thinking…</span>');
    body.appendChild(status); row.appendChild(body); log.appendChild(row); scroll();
    var text2 = '', leads = null, handoff = null, failed = null;
    var w = where();
    session().then(function (s) {
      return fetch(FN + 'chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s ? s.access_token : SB_KEY) },
        body: JSON.stringify({ messages: msgs.slice(-24).map(function (m) { return { role: m.role, content: m.content }; }), page: w.page, lead_id: w.lead_id })
      });
    }).then(function (r) {
      var ct = r.headers.get('Content-Type') || '';
      if (!r.ok || ct.indexOf('ndjson') < 0) return r.json().catch(function () { return {}; }).then(function (j) { failed = j.message || (r.status === 404 ? 'Flippy is being set up. Please try again soon, or tap Talk to a person.' : 'Flippy could not answer just now. Please try again.'); });
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = '';
      function paint() { body.innerHTML = md(text2); scroll(); }
      function pump() {
        return reader.read().then(function (res) {
          if (res.done) return;
          buf += dec.decode(res.value, { stream: true });
          var lines = buf.split('\n'); buf = lines.pop();
          lines.forEach(function (ln) {
            if (!ln.trim()) return; var ev; try { ev = JSON.parse(ln); } catch (e) { return; }
            if (ev.t === 'text') { text2 += ev.d; paint(); }
            else if (ev.t === 'status') { if (text2 && !/\n\n$/.test(text2)) text2 += '\n\n'; body.innerHTML = md(text2); status.lastChild.textContent = ev.d; body.appendChild(status); scroll(); }
            else if (ev.t === 'leads') leads = (leads || []).concat(ev.items).filter(function (x, i, a) { return a.findIndex(function (y) { return y.id === x.id; }) === i; }).slice(0, 8);
            else if (ev.t === 'handoff') handoff = ev;
            else if (ev.t === 'error') failed = ev.d;
          });
          return pump();
        });
      }
      return pump();
    }).catch(function () { failed = 'I could not reach FlipList. Check your internet connection and try again.'; })
      .then(function () {
        busy = false; form.classList.remove('fy-wait');
        text2 = text2.replace(/\n{3,}/g, '\n\n').trim();
        if (!text2 && failed) { body.innerHTML = '<p class="fy-err">' + esc(failed) + '</p>'; var c = chips(['Talk to a person']); body.appendChild(c); msgs.pop(); save(); scroll(); return; }
        if (failed) text2 += '\n\n' + failed;
        body.innerHTML = md(text2 || 'Sorry, I lost my train of thought. Please ask again.');
        msgs.push({ role: 'assistant', content: text2, leads: leads || undefined }); save();
        if (leads) leadLinks(body, leads);
        speakBtn(body, text2);
        if (handoff) showHandoff(handoff.summary || '');
        scroll();
      });
  }

  // ---------- talk to a person ----------
  function showHandoff(summary) {
    var old = log.querySelector('.fy-hand:not(.fy-done)'); if (old) old.remove();
    var phone = supportPhone(), hours = supportHours();
    var card = el('div', 'fy-hand');
    card.innerHTML = '<p class="fy-h">Talk to a person on the FlipList team</p>' +
      (phone ? '<a class="fy-call" href="' + telHref(phone) + '">' + I.person + 'Call ' + esc(phone) + '</a>' + (hours ? '<p class="fy-note">' + esc(hours) + '</p>' : '') + '<p class="fy-or">or leave your details and we\'ll reach out</p>'
             : '<p class="fy-note">Leave your details and someone from the team will get back to you. They\'ll see your chat with Flippy, so you won\'t have to repeat yourself.</p>') +
      '<form class="fy-hf">' +
        '<label>Your name<input name="name" autocomplete="name" maxlength="80"></label>' +
        '<label>Phone<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="40" placeholder="(601) 555-0123"></label>' +
        '<label>Email<input name="email" type="email" autocomplete="email" maxlength="120"></label>' +
        '<label>Best time to reach you<input name="best_time" maxlength="80" placeholder="Weekdays after 3 p.m."></label>' +
        '<label>How can we help?<textarea name="message" rows="3" maxlength="2000"></textarea></label>' +
        '<p class="fy-err" role="status"></p>' +
        '<div class="fy-hacts"><button type="submit" class="fy-primary">Send to the team</button><button type="button" class="fy-ghost" data-cancel>Not now</button></div>' +
      '</form>';
    log.appendChild(card); scroll();
    var f = card.querySelector('form'), err = card.querySelector('.fy-err');
    session().then(function (s) { if (s && s.user && s.user.email && !f.email.value) f.email.value = s.user.email; var nm = s && s.user && s.user.user_metadata && s.user.user_metadata.full_name; if (nm && !f.name.value) f.name.value = nm; });
    card.querySelector('[data-cancel]').onclick = function () { card.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault(); err.textContent = '';
      if (!f.phone.value.trim() && !f.email.value.trim()) { err.textContent = 'Please give a phone number or an email so we can reach you.'; f.phone.focus(); return; }
      var btn = f.querySelector('.fy-primary'); btn.disabled = true; btn.textContent = 'Sending…';
      var data = { name: f.name.value, phone: f.phone.value, email: f.email.value, best_time: f.best_time.value, message: f.message.value, summary: summary, transcript: msgs.slice(-16).map(function (m) { return { role: m.role, content: m.content }; }), page: where().page };
      session().then(function (s) {
        return fetch(FN + 'support', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s ? s.access_token : SB_KEY) }, body: JSON.stringify(data) });
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.message || 'We couldn\'t send that. Please try again.'); }); })
        .then(function () {
          card.classList.add('fy-done');
          card.innerHTML = '<p class="fy-h">Thanks, the team has your message.</p><p class="fy-note">Someone will reach out by ' + (data.phone ? 'phone' : 'email') + '. You can keep asking me questions in the meantime.</p>' + (phone ? '<a class="fy-call" href="' + telHref(phone) + '">' + I.person + 'Call ' + esc(phone) + '</a>' : '');
          msgs.push({ role: 'assistant', content: 'I sent your request to the FlipList team. Someone will reach out by ' + (data.phone ? 'phone' : 'email') + '.' }); save(); scroll();
        })
        .catch(function (x) { btn.disabled = false; btn.textContent = 'Send to the team'; err.textContent = x.message; });
    };
    setTimeout(function () { (f.name.value ? f.phone : f.name).focus(); }, 50);
  }

  // ---------- open, close, input ----------
  var lastFocus = null;
  function open(opts) {
    opts = opts || {};
    session().then(function (s) {
      var id = s && s.user ? s.user.id : 'guest';
      if (id !== who || panel.hidden) { who = id; load(); render(); }
      if (panel.hidden) {
        lastFocus = document.activeElement; panel.hidden = false; launch.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('fy-open');
        if (!reduce) { panel.classList.add('fy-in'); setTimeout(function () { panel.classList.remove('fy-in'); }, 260); }
      }
      if (opts.human) showHandoff(opts.summary || '');
      if (opts.ask) ask(opts.ask); else if (!opts.human) setTimeout(function () { input.focus(); }, 60);
    });
  }
  function close() {
    panel.hidden = true; launch.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('fy-open');
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; }

  launch.onclick = function () { panel.hidden ? open() : close(); };
  form.onsubmit = function (e) { e.preventDefault(); ask(input.value); };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); } });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fy]'); if (!b) return;
    var a = b.dataset.fy;
    if (a === 'close') close();
    else if (a === 'human') showHandoff('');
    else if (a === 'new') { msgs = []; save(); welcome(); input.focus(); }
    else if (a === 'size') { big = !big; panel.classList.toggle('fy-big', big); localStorage.setItem('flippy:big', big ? '1' : '0'); }
  });

  // Speak instead of typing, where the browser supports it.
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    var mic = panel.querySelector('.fy-mic'), rec = null; mic.hidden = false;
    mic.onclick = function () {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true;
      mic.classList.add('fy-live'); mic.setAttribute('aria-label', 'Stop listening');
      rec.onresult = function (ev) { var t = ''; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; input.value = t; grow(); };
      rec.onend = function () { rec = null; mic.classList.remove('fy-live'); mic.setAttribute('aria-label', 'Speak your question'); if (input.value.trim()) ask(input.value); };
      rec.onerror = function () { if (rec) rec.stop(); };
      rec.start();
    };
  }

  // The rest of the site can open Flippy: Flippy.open({ ask: '...' }) or Flippy.open({ human: true }).
  window.Flippy = { open: open, close: close, ask: function (q) { open({ ask: q }); } };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-flippy]'); if (!t) return;
    e.preventDefault(); var v = t.getAttribute('data-flippy');
    open(v === 'human' ? { human: true } : v ? { ask: v } : {});
  });
})();
