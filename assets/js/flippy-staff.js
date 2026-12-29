/* Flippy live chat, staff side. Staff only (the app sets window.FL_ADMIN after the database confirms staff rights;
   row-level security checks again on every read and write).
   A "Live chat" button sits at the bottom left. Switch on "I'm available" and customers who tap Talk to a person in
   Flippy reach you right here: a chime, a browser notification and a count on the button tell you someone is
   waiting. Answer, reply, and end the chat from the same panel. Nothing is emailed. */
(function () {
  'use strict';
  if (window.FlippyStaff) return;
  window.FlippyStaff = true;

  var ON_KEY = 'flippy:agent:on';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function first(n) { return String(n || '').split(' ')[0]; }
  function ago(t) {
    var s = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 1000));
    if (s < 60) return s + ' sec'; if (s < 3600) return Math.floor(s / 60) + ' min'; return Math.floor(s / 3600) + ' hr';
  }
  function clock(t) { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
  function who(c) { return c.name || (c.email ? c.email : 'Visitor (not signed in)'); }

  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-1a8 8 0 0 1 16 0v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="3" y="13" width="4" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="17" y="13" width="4" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19 19c0 1.5-1.5 2.5-4 2.5h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  function boot() {
    if (!window.FL_ADMIN || !window.FL_DB) return setTimeout(boot, 1500);
    window.FL_DB.auth.getUser().then(function (r) { var u = r.data && r.data.user; if (u) start(u); });
  }

  function start(me) {
    var db = window.FL_DB;
    var team = (window.FL_TEAM || []).find(function (t) { return t.id === me.id; });
    var meta = me.user_metadata || {};
    var myName = (team && team.name) || meta.full_name || meta.name || (me.email || 'DealandFlip team').split('@')[0];
    var available = localStorage.getItem(ON_KEY) === '1';
    var chats = [], seen = {}, openId = null, lastMsg = 0, timer = null, beat = null, title = document.title, missing = false;

    var btn = el('button', 'fls-btn', ICON + '<span>Live chat</span><i class="fls-state"></i>');
    btn.type = 'button'; btn.setAttribute('aria-haspopup', 'dialog');
    var panel = el('section', 'fls-panel'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Live chat with customers');
    panel.innerHTML =
      '<header class="fls-head">' + ICON + '<b>Live chat with customers</b><button type="button" class="fls-x" data-ls="close" aria-label="Close">' + X + '</button></header>' +
      '<label class="fls-avail"><input type="checkbox" class="fls-sw"><span class="fls-track"><span></span></span><span class="fls-avtext"><b>I\'m available</b><small></small></span></label>' +
      '<div class="fls-body"></div>';
    document.body.appendChild(btn); document.body.appendChild(panel);
    var body = panel.querySelector('.fls-body'), sw = panel.querySelector('.fls-sw');
    sw.checked = available;

    function chime() {
      try {
        var C = window.AudioContext || window.webkitAudioContext; if (!C) return; var c = new C(), t = c.currentTime;
        [660, 880, 1175].forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.0001, t + i * .18); g.gain.exponentialRampToValueAtTime(0.25, t + i * .18 + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * .18 + .35); o.start(t + i * .18); o.stop(t + i * .18 + .37); });
        setTimeout(function () { c.close(); }, 1200);
      } catch (e) {}
    }
    function notify(text) {
      chime();
      document.title = '(' + waiting().length + ') ' + text + ' · ' + title;
      try { if ('Notification' in window && Notification.permission === 'granted' && (document.hidden || panel.hidden)) { var n = new Notification('DealandFlip live chat', { body: text, tag: 'flippy-live' }); n.onclick = function () { window.focus(); openPanel(); n.close(); }; } } catch (e) {}
    }
    function waiting() { return chats.filter(function (c) { return c.status === 'waiting'; }); }
    function mine() { return chats.filter(function (c) { return c.status === 'active' && c.agent_id === me.id; }); }

    function paintButton() {
      var w = waiting().length, b = btn.querySelector('.fls-n');
      btn.classList.toggle('fls-on', available); btn.classList.toggle('fls-ring', available && w > 0);
      btn.title = available ? 'You are available for live chat' : 'You are not taking live chats';
      if (!w) { if (b) b.remove(); } else { if (!b) { b = el('span', 'fls-n'); btn.appendChild(b); } b.textContent = w; b.setAttribute('aria-label', w + ' waiting'); }
      panel.querySelector('.fls-avtext small').textContent = available
        ? 'Customers can reach you while DealandFlip is open in this browser.'
        : 'Switch on to take live chats from Flippy.';
      if (!w && /^\(\d+\)/.test(document.title)) document.title = title;
    }

    // ---------- availability ----------
    function heartbeat() {
      return db.from('flippy_agents').upsert({ user_id: me.id, name: myName, available: available, last_seen: new Date().toISOString() }).then(function (r) {
        if (r.error) { missing = /does not exist|schema cache/i.test(r.error.message || ''); if (missing) paintList(); }
      });
    }
    function setAvailable(on) {
      available = on; localStorage.setItem(ON_KEY, on ? '1' : '0'); heartbeat(); paintButton(); schedule(0);
      clearInterval(beat); if (on) beat = setInterval(heartbeat, 30000);
      if (on && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (e) {} }
    }
    sw.addEventListener('change', function () { setAvailable(sw.checked); });
    if (available) { heartbeat(); beat = setInterval(heartbeat, 30000); }
    // Closing the tab: say so right away instead of waiting for the minute to run out.
    addEventListener('pagehide', function () { if (available) db.from('flippy_agents').update({ last_seen: new Date(0).toISOString() }).eq('user_id', me.id); });

    // ---------- chats ----------
    function refresh() {
      var since = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
      return db.from('flippy_live_chats').select('id,user_id,name,email,page,summary,transcript,status,agent_id,agent_name,created_at,joined_at,ended_at,ended_by,last_customer_at,last_message_at')
        .or('status.neq.ended,ended_at.gte."' + since + '"').order('created_at', { ascending: false }).limit(40)
        .then(function (r) {
          if (r.error) { missing = /does not exist|schema cache/i.test(r.error.message || ''); paintList(); return; }
          missing = false;
          var fresh = (r.data || []).filter(function (c) { return c.status === 'waiting' && !seen[c.id]; });
          (r.data || []).forEach(function (c) { seen[c.id] = 1; });
          chats = r.data || [];
          if (fresh.length && available) notify(fresh.length > 1 ? fresh.length + ' customers want to chat' : who(fresh[0]) + ' wants to chat');
          paintButton();
          if (openId) return loadMessages(); else paintList();
        });
    }
    function schedule(ms) {
      clearTimeout(timer);
      timer = setTimeout(function () { refresh().then(null, function () {}).then(function () { schedule(!panel.hidden || available || mine().length ? 3000 : 20000); }); }, ms);
    }

    function paintList() {
      if (openId) return;
      if (missing) { body.innerHTML = '<p class="fls-empty">Live chat isn\'t installed yet. It switches on after the Flippy update is merged.</p>'; return; }
      var open = chats.filter(function (c) { return c.status !== 'ended'; }), done = chats.filter(function (c) { return c.status === 'ended'; });
      var html = '';
      if (!open.length) html += '<p class="fls-empty">' + (available ? 'No one is waiting. You\'ll hear a chime when a customer asks for a person.' : 'No one is waiting. Switch on "I\'m available" so customers can reach you.') + '</p>';
      open.forEach(function (c) { html += row(c); });
      if (done.length) html += '<p class="fls-label">Earlier today</p>' + done.map(row).join('');
      body.innerHTML = html;
    }
    function row(c) {
      var st = c.status === 'waiting' ? '<span class="fls-tag fls-wait">Waiting ' + ago(c.created_at) + '</span>'
        : c.status === 'active' ? '<span class="fls-tag fls-act">' + (c.agent_id === me.id ? 'With you' : 'With ' + esc(first(c.agent_name))) + '</span>'
        : '<span class="fls-tag">Ended ' + clock(c.ended_at || c.last_message_at) + '</span>';
      return '<button type="button" class="fls-row' + (c.status === 'waiting' ? ' fls-row-wait' : '') + '" data-ls-open="' + esc(c.id) + '"><span class="fls-av">' + esc(who(c).charAt(0).toUpperCase()) + '</span><span class="fls-rt"><b>' + esc(who(c)) + '</b><small>' + esc(c.summary || (c.page ? 'From: ' + c.page : 'Asked for a person')) + '</small></span>' + st + '</button>';
    }

    function openChat(id) {
      openId = id; lastMsg = 0;
      var c = chats.find(function (x) { return x.id === id; }); if (!c) { openId = null; return paintList(); }
      var t = (c.transcript || []);
      body.innerHTML =
        '<div class="fls-conv">' +
          '<div class="fls-top"><button type="button" class="fls-back" data-ls="back" aria-label="Back to all chats">‹ All chats</button><div class="fls-cust"><b>' + esc(who(c)) + '</b><small>' + esc([c.email && c.name ? c.email : '', c.page, 'started ' + clock(c.created_at)].filter(Boolean).join(' · ')) + '</small></div></div>' +
          (c.summary ? '<p class="fls-sum"><b>Flippy\'s note:</b> ' + esc(c.summary) + '</p>' : '') +
          (t.length ? '<details class="fls-before"><summary>Their chat with Flippy before this (' + t.length + ' messages)</summary>' + t.map(function (m) { var x = String(m.content || '').slice(0, 3000); return '<div class="fls-tm fy-body"><b>' + (m.role === 'user' ? 'Customer' : 'Flippy') + ':</b> ' + (m.role === 'user' ? esc(x) : window.Flippy.format(x)) + '</div>'; }).join('') + '</details>' : '') +
          '<div class="fls-msgs" role="log" aria-live="polite"></div>' +
          '<p class="fls-left" hidden>The customer may have closed the chat.</p>' +
          '<div class="fls-acts"></div>' +
        '</div>';
      paintActs(c);
      return loadMessages();
    }
    function current() { return chats.find(function (x) { return x.id === openId; }); }
    function paintActs(c) {
      var a = body.querySelector('.fls-acts'); if (!a) return;
      if (c.status === 'waiting') a.innerHTML = '<button type="button" class="fls-primary" data-ls="join">Answer this chat</button>';
      else if (c.status === 'active' && c.agent_id === me.id) a.innerHTML = '<form class="fls-reply"><label class="fy-sr" for="fls-in">Reply to the customer</label><textarea id="fls-in" rows="2" maxlength="2000" placeholder="Type your reply…"></textarea><button type="submit" class="fls-primary">Send</button></form><button type="button" class="fls-ghost" data-ls="end">End chat</button>';
      else if (c.status === 'active') a.innerHTML = '<p class="fls-empty">' + esc(first(c.agent_name)) + ' is answering this chat.</p>';
      else a.innerHTML = '<p class="fls-empty">This chat ended' + (c.ended_by === 'customer' ? ' (the customer closed it)' : '') + '.</p>';
      var f = a.querySelector('.fls-reply');
      if (f) {
        var ta = f.querySelector('textarea');
        f.onsubmit = function (e) { e.preventDefault(); reply(ta.value); ta.value = ''; ta.focus(); };
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : f.onsubmit(e); } });
        setTimeout(function () { ta.focus(); }, 30);
      }
    }
    function loadMessages() {
      var c = current(); if (!c) return Promise.resolve();
      var box = body.querySelector('.fls-msgs'); if (!box) return Promise.resolve();
      var lp = body.querySelector('.fls-left'); if (lp) lp.hidden = !(c.status === 'active' && Date.now() - new Date(c.last_customer_at).getTime() > 60000);
      var a = body.querySelector('.fls-acts'); if (a && a.dataset.st !== c.status + (c.agent_id || '')) { a.dataset.st = c.status + (c.agent_id || ''); paintActs(c); }
      return db.from('flippy_live_messages').select('id,sender,author_name,body,created_at').eq('chat_id', c.id).gt('id', lastMsg).order('id').limit(200).then(function (r) {
        if (r.error || openId !== c.id) return;
        (r.data || []).forEach(function (m) {
          lastMsg = Math.max(lastMsg, m.id);
          var cls = m.sender === 'system' ? 'fls-sys' : m.sender === 'customer' ? 'fls-m fls-them' : 'fls-m fls-me';
          var name = m.sender === 'customer' ? who(c) : m.sender === 'agent' ? first(m.author_name) : '';
          box.insertAdjacentHTML('beforeend', m.sender === 'system' ? '<p class="fls-sys">' + esc(m.body) + '</p>' : '<div class="' + cls + '"><small>' + esc(name) + ' · ' + clock(m.created_at) + '</small><p>' + esc(m.body).replace(/\n/g, '<br>') + '</p></div>');
        });
        if ((r.data || []).length) body.scrollTop = body.scrollHeight;
      });
    }

    function join() {
      var c = current(); if (!c) return;
      var b = body.querySelector('[data-ls="join"]'); if (b) { b.disabled = true; b.textContent = 'Answering…'; }
      db.from('flippy_live_chats').update({ status: 'active', agent_id: me.id, agent_name: myName, joined_at: new Date().toISOString() }).eq('id', c.id).eq('status', 'waiting').select('id').then(function (r) {
        if (r.error || !(r.data || []).length) { toast(r.error ? 'That did not work: ' + r.error.message : 'Someone else already answered this chat.'); return refresh(); }
        c.status = 'active'; c.agent_id = me.id; c.agent_name = myName;
        return db.from('flippy_live_messages').insert({ chat_id: c.id, sender: 'system', author_id: me.id, author_name: myName, body: first(myName) + ' from the DealandFlip team joined the chat.' }).then(function () { paintActs(c); body.querySelector('.fls-acts').dataset.st = 'active' + me.id; paintButton(); return loadMessages(); });
      });
    }
    function reply(text) {
      text = (text || '').trim(); var c = current(); if (!text || !c) return;
      db.from('flippy_live_messages').insert({ chat_id: c.id, sender: 'agent', author_id: me.id, author_name: myName, body: text }).then(function (r) {
        if (r.error) toast('Not sent: ' + r.error.message); else loadMessages();
      });
    }
    function end() {
      var c = current(); if (!c) return;
      db.from('flippy_live_chats').update({ status: 'ended', ended_by: 'agent', ended_at: new Date().toISOString() }).eq('id', c.id).then(function (r) {
        if (r.error) return toast('That did not work: ' + r.error.message);
        c.status = 'ended'; c.ended_by = 'agent';
        db.from('flippy_live_messages').insert({ chat_id: c.id, sender: 'system', author_id: me.id, author_name: myName, body: first(myName) + ' ended the chat.' }).then(function () { loadMessages(); paintActs(c); paintButton(); });
      });
    }
    function toast(m) { if (window.toast) window.toast(m); else { var p = el('p', 'fls-empty', esc(m)); body.prepend(p); setTimeout(function () { p.remove(); }, 5000); } }

    // ---------- open, close ----------
    function openPanel() { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('fls-open'); if (/^\(\d+\)/.test(document.title)) document.title = title; schedule(0); }
    function closePanel() { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('fls-open'); btn.focus(); }
    btn.onclick = function () { panel.hidden ? openPanel() : closePanel(); };
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });
    panel.addEventListener('click', function (e) {
      var o = e.target.closest('[data-ls-open]'); if (o) { openChat(o.dataset.lsOpen); return; }
      var b = e.target.closest('[data-ls]'); if (!b) return;
      var a = b.dataset.ls;
      if (a === 'close') closePanel();
      else if (a === 'back') { openId = null; paintList(); }
      else if (a === 'join') join();
      else if (a === 'end') end();
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (available) heartbeat(); schedule(0); } });
    paintButton(); schedule(0);
    window.FlippyStaff = { open: openPanel, setAvailable: setAvailable };
  }

  boot();
})();
