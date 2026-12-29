/* Flippy: DealandFlip's built-in assistant and 24/7 support.
   A chat button on every page. Questions go to the "flippy" function in Supabase, which holds the AI key and looks up
   leads with the person's own login (so it sees only what they can see on the site). "Talk to a person" opens a live
   chat with someone on the DealandFlip team, right in this panel, when a staff member is online (they answer from the
   Live chat button on the site). When no one is online it says so and offers a form to leave a message, plus the
   support phone number once config.js has one (supportPhone). */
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

  // ---------- how Flippy's answers look ----------
  // Flippy writes Markdown, and every AI model has its own habits. md() turns all of it into tidy HTML: headings, bold, lists inside lists,
  // checklists, quotes, links and tables, so raw symbols (|, **, ###, ---) never reach the screen. Text is escaped before any tag is added,
  // and only http(s) links open.
  var ITEM = /^( *)([-*+•–]|\d{1,3}[.)])\s+(.*)$/, RULE = /^\s*(?:(?:[-_*—]\s*){3,}|={3,})$/, ROW = /^\s*\|.*\|\s*$/;
  var DELIM = /^\s*\|?\s*:?[-–—]+:?\s*(?:\|\s*:?[-–—]+:?\s*)*\|?\s*$/, HR = '<hr class="fy-hr">';
  // A web address: no spaces, quotes or angle brackets, and round brackets only in pairs.
  var WEB = '(https?://(?:C|\\(C*\\))+)'.replace(/C/g, '(?:(?!&(?:quot|#39|lt|gt);)[^\\s()\\u0001\\u0002])');
  var LINK = new RegExp('!?\\[([^\\[\\]]+)\\]\\(' + WEB + '(?:\\s[^)]*)?\\)', 'g'), ANGLED = new RegExp('&lt;' + WEB + '&gt;', 'g'), BARE = new RegExp('(^|[\\s(\\u0002]|&quot;|&#39;)' + WEB, 'g');
  var MATH = { times: '×', cdot: '×', div: '÷', approx: '≈', le: '≤', leq: '≤', ge: '≥', geq: '≥', to: '→', rightarrow: '→' };

  function md(text) { return blocks(tidy(text).split('\n')); }

  // Evens out what models put around the words: odd spaces (they make "18 days" look like "18days"), stray HTML, citation marks, math code.
  function tidy(text) {
    return String(text == null ? '' : text).replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(/\t/g, '    ')
      .replace(/[\u0000-\u0008\u000b-\u001f\u200b\u2060\ufeff]/g, '').replace(/&nbsp;|[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, ' ').replace(/\u2011/g, '-')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .replace(/<br\s*\/?>/gi, '\u0002').replace(/^( *)\u0002+/gm, '$1').replace(/\u0002+ *$/gm, '')
      .replace(/<\/?(?:b|strong)>/gi, '**').replace(/<\/?(?:i|em)>/gi, '*')
      .replace(/<\/?(?:p|div|span|u|sub|sup|small|center|font|mark|details|summary)(?:\s[^<>]*)?>/gi, '').replace(/【[^】\n]*】/g, '')
      .replace(/\\(?:text|textbf|mathrm|mathbf)\{([^{}]*)\}/g, '$1').replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 ÷ $2').replace(/\{,\}/g, ',')
      .replace(/\\([a-z]+)/g, function (m, w) { return MATH.hasOwnProperty(w) ? MATH[w] : m; }).replace(/\$\$([^$]*(?:\$[^$]+)*?)\$\$/g, '$1').replace(/^\s*\\[\[\]]\s*$/gm, '').replace(/\\\[ +(.+?) +\\\]/g, '$1');
  }

  // Bold, italics and links inside one line. Finished pieces are set aside in "kept", so later steps can't change them. Links go first, and an
  // address never takes in a set-aside piece: what lands inside href="" is always plain escaped text.
  function inline(raw) {
    var kept = [];
    function keep(html) { return '\u0001' + (kept.push(html) - 1) + '\u0001'; }
    function back(s) { return s.replace(/\u0001(\d+)\u0001/g, function (m, n) { return back(kept[+n]); }); }
    function link(url, label) {
      url = url.replace(/\\/g, '');
      if (!label) { label = url.replace(/&amp;/g, '&').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); label = esc(label.length > 40 ? label.slice(0, 38) + '…' : label); }
      return keep('<a href="' + url + '" target="_blank" rel="noopener">' + label + '</a>');
    }
    function marks(s) {
      return s.replace(/\\([^A-Za-z0-9\s])/g, function (m, c) { return c < ' ' ? c : keep(c); }).replace(/(`+)\s*([^`]+?)\s*\1/g, function (m, t, c) { return keep(c); }).replace(/_{3,}/g, function (m) { return keep(m); })
        .replace(/([\d%)]) \* (?=\S)|(\S) \* (?=[\d$(])/g, function (m, a, b) { return (a || b) + ' × '; })
        .replace(/\*\*\*\s*([^\s*](?:.*?\S)?)\s*\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*\s*([^\s*](?:.*?\S)?)\s*\*\*/g, '<b>$1</b>')
        .replace(/(^|[^\w])__([^\s_](?:.*?\S)?)__(?!\w)/g, '$1<b>$2</b>')
        .replace(/(^|[^\w*])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![\w*])/g, '$1<i>$2</i>').replace(/(^|[^\w])_([^\s_](?:[^_]*?[^\s_])?)_(?!\w)/g, '$1<i>$2</i>')
        .replace(/~~(\S(?:.*?\S)?)~~/g, '<s>$1</s>').replace(/\*\*+|`+/g, '');
    }
    var s = esc(raw.trim().replace(/^#{1,6}\s+/, ''))
      .replace(LINK, function (m, t, u) { return link(u, marks(t)); }).replace(/!?\[([^\[\]]+)\]\((?:[^\s()]|\([^\s()]*\))*\)/g, '$1')
      .replace(ANGLED, function (m, u) { return link(u); })
      .replace(BARE, function (m, a, u) { var end = u.match(/(?:&amp;|[.,;:!?*_~\\])*$/)[0]; u = u.slice(0, u.length - end.length); return a + (/\/\/./.test(u) ? link(u) : u) + end; });
    return back(marks(s)).replace(/\u0002/g, '<br>');
  }

  // Does this line begin something other than plain text (a list, heading, quote, table or divider)?
  function special(ln) { return /^\s*(#{1,6}\s|>|```|\|)/.test(ln) || ITEM.test(ln) || RULE.test(ln); }
  function indent(ln) { return ln.match(/^ */)[0].length; }

  function blocks(lines) {
    var out = [], para = [], i = 0, j, m, t;
    function flush() {
      if (!para.length) return;
      var title = para.length === 1 && /^\s*\*\*[^*]+\*\*:?\s*$/.test(para[0]);
      out.push('<p' + (title ? ' class="fy-h"' : '') + '>' + para.map(inline).join('<br>') + '</p>'); para = [];
    }
    while (i < lines.length) {
      var ln = lines[i];
      if (!ln.trim()) { flush(); i++; }
      else if ((m = ln.match(/^\s*```+ *([a-z]*)\s*$/))) {
        flush(); for (j = i + 1; j < lines.length && !/^\s*```+\s*$/.test(lines[j]);) j++;
        t = blocks(lines.slice(i + 1, j)); out.push(/^(markdown|md)$/.test(m[1]) ? t : '<div class="fy-q">' + t + '</div>'); i = j + 1;
      }
      else if ((t = tableAt(lines, i))) { flush(); out.push(t.html); i = t.next; }
      else if (ROW.test(ln)) { para.push(cells(ln).filter(Boolean).join(' · ')); i++; }
      else if (RULE.test(ln)) { flush(); if (out.length && out[out.length - 1] !== HR) out.push(HR); i++; }
      else if ((m = ln.match(/^\s*#{1,6}\s+(.*?)[\s#]*$/))) { flush(); out.push('<p class="fy-h">' + inline(m[1]) + '</p>'); i++; }
      else if (/^\s*>/.test(ln)) {
        flush(); for (j = i; j < lines.length && /^\s*>/.test(lines[j]);) j++;
        out.push('<div class="fy-q">' + blocks(lines.slice(i, j).map(function (x) { return x.replace(/^\s*> ?/, ''); })) + '</div>'); i = j;
      }
      else if (ITEM.test(ln)) { flush(); t = list(lines, i); out.push(t.html); i = t.next; }
      else { para.push(ln); i++; }
    }
    flush(); if (out[out.length - 1] === HR) out.pop();
    return out.join('');
  }

  // One list. Whatever sits under an item (more text, a list, a quote) stays inside that item, so the numbers keep counting 1, 2, 3.
  function list(lines, i) {
    var first = lines[i].match(ITEM), base = first[1].length, num = /\d/.test(first[2]), items = [], cur = null, loose = false, j, k;
    function same(ln) { var m = (ln || '').match(ITEM); return m && !RULE.test(ln) && m[1].length <= base + 1 && /\d/.test(m[2]) === num ? m : null; }
    function goesOn(k) { while (k < lines.length && lines[k].trim() && !special(lines[k])) k++; while (k < lines.length && !lines[k].trim()) k++; return !!same(lines[k]); }
    for (j = i; j < lines.length; j++) {
      var ln = lines[j], m = same(ln);
      if (m) { cur = { lead: m[3], rest: [] }; items.push(cur); }
      else if (!ln.trim()) {
        for (k = j; k < lines.length && !lines[k].trim();) k++;
        if (k < lines.length && (indent(lines[k]) > base + 1 || same(lines[k]))) cur.rest.push(''); else break;
      }
      else if (indent(ln) > base + 1) cur.rest.push(ln);
      else if (num && lines[j - 1].trim() && ITEM.test(ln) && !RULE.test(ln)) cur.rest.push(ln);      // bullets right under a numbered line belong to it
      else if (!special(ln) && (loose || goesOn(j))) { loose = true; cur.rest.push(ln); }                // so does plain text between two items
      else break;
    }
    var html = items.map(function (it) {
      var pad = Math.min.apply(null, it.rest.filter(function (x) { return x.trim(); }).map(indent)), rest = it.rest.map(function (x) { return x.slice(pad); }), lead = [it.lead];
      while (rest.length && rest[0].trim() && !special(rest[0])) lead.push(rest.shift());
      var box = it.lead.match(/^\[([ xX])\]\s+/); if (box) lead[0] = it.lead.slice(box[0].length);
      return '<li' + (box ? ' class="fy-todo' + (box[1] === ' ' ? '' : ' fy-ticked') + '"' : '') + '>' + lead.map(inline).join('<br>') + blocks(rest) + '</li>';
    }).join('');
    var start = parseInt(first[2], 10);
    return { html: num ? '<ol' + (start > 1 ? ' start="' + start + '"' : '') + '>' + html + '</ol>' : '<ul>' + html + '</ul>', next: j };
  }

  function cells(ln) { return ln.trim().replace(/\\\|/g, '\u0003').replace(/^\||\|$/g, '').split('|').map(function (c) { return c.replace(/\u0003/g, '|').trim(); }); }
  function tableAt(lines, i) {
    var next = lines[i + 1] || '', ruled = next.indexOf('|') >= 0 && DELIM.test(next), rows = [], j;
    if (lines[i].indexOf('|') < 0 || !(ruled || (ROW.test(lines[i]) && ROW.test(next)))) return null;
    for (j = i + 1; j < lines.length; j++) {
      if (!lines[j].trim() && ROW.test(lines[j + 1] || '') && !DELIM.test(lines[j + 2] || '')) continue;
      if (lines[j].indexOf('|') < 0) break;
      if (!DELIM.test(lines[j])) rows.push(cells(lines[j]));
    }
    return { html: table(cells(lines[i]), rows, ruled ? cells(next) : []), next: j };
  }
  // A small table stays a table. A wide one can't fit this narrow window, so each row becomes a card: the name on top, then "label  value" lines.
  function table(head, rows, rule) {
    function bare(c) { return c.replace(/[*_`\\]/g, '').trim(); }
    var n = head.length, NUM = /^[-+~≈(]*\$?[\d,.]+\)?\s?[%kKmM]?$/;
    if (!rows.length) return '<p>' + head.filter(Boolean).map(inline).join(' · ') + '</p>';
    rows = rows.map(function (r) { r = r.length > n ? r.slice(0, n - 1).concat(r.slice(n - 1).filter(Boolean).join(' · ')) : r; while (r.length < n) r.push(''); return r; });
    var counted = n > 1 && /^(#|no\.?|rank)?$/i.test(bare(head[0])) && rows.every(function (r) { return /^\d{1,3}\.?$/.test(bare(r[0])); }), name = counted ? 1 : 0;
    var titled = rows.some(function (r) { return /[a-z]{2}/i.test(bare(r[name])); });
    var chars = head.reduce(function (sum, h, c) { return sum + 2 + Math.min(40, Math.max.apply(null, rows.map(function (r) { return bare(r[c]).length; }).concat(bare(h).length))); }, 0);
    var right = head.map(function (h, c) { return c > name && (/^[^:].*:$/.test(rule[c] || '') || rows.every(function (r) { return !/\w/.test(r[c]) || NUM.test(bare(r[c])); })); });
    function cls(c) { return right[c] ? ' class="fy-r"' : ''; }
    return '<div class="fy-tw' + (n - name > 2 ? '' : ' fy-two') + '"><table class="fy-t' + (n - name > 2 && chars > 42 ? ' fy-wide' : '') + '"><thead><tr>' + head.map(function (h, c) { return '<th' + cls(c) + '>' + inline(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr>' + r.map(function (c, k) {
          var v = /^[-–—]*$/.test(bare(c)) ? '–' : inline(c);
          if (counted && !k) return '<td class="fy-tn">' + parseInt(bare(c), 10) + '</td>';
          if (titled && k === name) return '<td class="fy-tt">' + v + '</td>';
          return '<td' + cls(k) + '><span class="fy-k">' + inline(head[k]) + '</span><span class="fy-v">' + v + '</span></td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  // While an answer is still arriving: hold back a marker or link that's only half typed, and a table until its first row is complete.
  function settled(text) {
    var ls = text.split('\n'), last = ls.pop(), k = ls.length;
    if (!/^\s*(\||[-#*_=>`~\d.)]*\s*$)/.test(last)) return text.replace(/\[([^\[\]\n]*)(?:\]\([^)\n]*|\]?)$/, '$1');
    while (k && /^\s*\|/.test(ls[k - 1])) k--;
    if (ls.length - k < 3) ls.length = k;
    return ls.join('\n');
  }
  // What "Read aloud" says: the same answer as sentences, so a table is read as "Owner: ..." and not as symbols.
  function spoken(text) {
    var d = el('div', '', md(text));
    d.querySelectorAll('thead').forEach(function (x) { x.remove(); });
    d.querySelectorAll('.fy-k').forEach(function (x) { if (x.textContent) x.append(': '); });
    d.querySelectorAll('ol').forEach(function (x) { [].forEach.call(x.children, function (li, k) { li.prepend(x.start + k + '. '); }); });
    d.querySelectorAll('br').forEach(function (x) { x.replaceWith('. '); });
    d.querySelectorAll('p,li,td').forEach(function (x) { x.append('. '); });
    return d.textContent.replace(/([.!?:;,])(?:\s*\.)+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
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
  var live = null, liveTimer = null, unread = 0;   // live = { chat, token, after, status, agent, nudged }
  function storeKey() { return 'flippy:v1:' + who; }
  function load() { try { msgs = JSON.parse(localStorage.getItem(storeKey()) || '[]').slice(-60); } catch (e) { msgs = []; } }
  function save() { try { localStorage.setItem(storeKey(), JSON.stringify(msgs.slice(-60))); } catch (e) {} }
  function liveKey() { return 'flippy:live:' + who; }
  function loadLive() { try { live = JSON.parse(localStorage.getItem(liveKey()) || 'null'); } catch (e) { live = null; } }
  function saveLive() { try { live ? localStorage.setItem(liveKey(), JSON.stringify(live)) : localStorage.removeItem(liveKey()); } catch (e) {} }
  function post(route, data) {
    return session().then(function (s) {
      return fetch(FN + route, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s ? s.access_token : SB_KEY) }, body: JSON.stringify(data || {}) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }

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

  var launch = el('button', 'fy-launch', ICON + '<span class="fy-lbl">Ask Flippy</span>');
  launch.type = 'button'; launch.setAttribute('aria-haspopup', 'dialog'); launch.setAttribute('aria-controls', 'flippy');
  var panel = el('section', 'fy-panel' + (big ? ' fy-big' : ''));
  panel.id = 'flippy'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Flippy, DealandFlip assistant'); panel.hidden = true;
  panel.innerHTML =
    '<header class="fy-head">' + ICON +
      '<div class="fy-title"><b>Flippy</b><span><i class="fy-dot"></i><em class="fy-sub">DealandFlip help · 24/7</em></span></div>' +
      '<button type="button" class="fy-ic" data-fy="size" title="Change text size" aria-label="Change text size">A<small>A</small></button>' +
      '<button type="button" class="fy-ic" data-fy="close" aria-label="Close Flippy">' + I.x + '</button>' +
    '</header>' +
    '<div class="fy-bar"><button type="button" class="fy-human" data-fy="human">' + I.person + '<span>Talk to a person</span><small class="fy-on" hidden>Online now</small></button><button type="button" class="fy-new" data-fy="new">New chat</button><button type="button" class="fy-endlive" data-fy="endlive" hidden>End live chat</button></div>' +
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
    list.forEach(function (c) { var b = el('button', 'fy-chip', esc(c)); b.type = 'button'; b.onclick = function () { if (c === 'Talk to a person') startLive(''); else ask(c); }; box.appendChild(b); });
    return box;
  }
  function suggestions() {
    var w = where();
    if (w.lead_id) return ['Explain this house in plain English', 'Help me plan my call to this owner', 'What should I check before I make an offer?'];
    if (who === 'guest') return ['What is DealandFlip?', 'What does "below area value" mean?', 'Which counties do you cover?', 'Talk to a person'];
    return ['Show me the best deals right now', 'Houses with a sale in the next 3 weeks', 'Absentee owners with a phone number', 'How do I call an owner?'];
  }
  function welcome() {
    log.innerHTML = '';
    var hi = who === 'guest'
      ? "Hi, I'm **Flippy**. I can answer questions about DealandFlip, explain how foreclosures work in Mississippi and Georgia, and help you get started. Sign in and I can search your houses too."
      : "Hi, I'm **Flippy**. Ask me to find houses, explain a lead, plan a call, run the numbers, or show you how anything on DealandFlip works. I'm here any time.";
    var m = bubble('assistant', hi, true); m.appendChild(chips(suggestions()));
  }
  function bubble(role, text, noSave, name) {
    if (role === 'system') {
      var note = el('p', 'fy-sys', esc(text)); log.appendChild(note); scroll();
      if (!noSave) { msgs.push({ role: role, content: text }); save(); }
      return note;
    }
    var row = el('div', 'fy-msg fy-' + role), body = el('div', 'fy-body', role === 'assistant' ? md(text) : esc(text).replace(/\n/g, '<br>'));
    if (role === 'assistant') row.insertAdjacentHTML('afterbegin', '<span class="fy-av">' + ICON + '</span>');
    if (role === 'agent') { row.insertAdjacentHTML('afterbegin', '<span class="fy-av fy-av-p">' + esc((name || 'T').charAt(0).toUpperCase()) + '</span>'); body.insertAdjacentHTML('afterbegin', '<span class="fy-who">' + esc(name || 'DealandFlip team') + ' · DealandFlip team</span>'); }
    row.appendChild(body); log.appendChild(row); scroll();
    if (!noSave) { msgs.push(name ? { role: role, content: text, name: name } : { role: role, content: text }); save(); }
    return body;
  }
  function speakBtn(body, text) {
    if (!('speechSynthesis' in window) || !text) return;
    var b = el('button', 'fy-say', I.speak + 'Read aloud'); b.type = 'button';
    b.onclick = function () {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); b.lastChild.textContent = 'Read aloud'; return; }
      var u = new SpeechSynthesisUtterance(spoken(text)); u.lang = 'en-US'; u.rate = .95;
      u.onend = function () { b.lastChild.textContent = 'Read aloud'; };
      b.lastChild.textContent = 'Stop reading'; speechSynthesis.speak(u);
    };
    body.appendChild(b);
  }
  function leadLinks(body, items) {
    var box = el('div', 'fy-leads', '<p class="fy-lh">Tap a house for the full details</p>');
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
    msgs.forEach(function (m) { var b = bubble(m.role, m.content, true, m.name); if (m.role === 'assistant') { if (m.leads) leadLinks(b, m.leads); speakBtn(b, m.content); } });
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
        body: JSON.stringify({ messages: aiTurns(24), page: w.page, lead_id: w.lead_id })
      });
    }).then(function (r) {
      var ct = r.headers.get('Content-Type') || '';
      if (!r.ok || ct.indexOf('ndjson') < 0) return r.json().catch(function () { return {}; }).then(function (j) { failed = j.message || (r.status === 404 ? 'Flippy is being set up. Please try again soon, or tap Talk to a person.' : 'Flippy could not answer just now. Please try again.'); });
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = '';
      function paint() { body.innerHTML = md(settled(text2)); scroll(); }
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
    }).catch(function () { failed = 'I could not reach DealandFlip. Check your internet connection and try again.'; })
      .then(function () {
        busy = false; form.classList.remove('fy-wait');
        text2 = text2.replace(/\n{3,}/g, '\n\n').trim();
        if (!text2 && failed) { body.innerHTML = '<p class="fy-err">' + esc(failed) + '</p>'; var c = chips(['Talk to a person']); body.appendChild(c); msgs.pop(); save(); scroll(); return; }
        if (failed) text2 += '\n\n' + failed;
        body.innerHTML = md(text2 || 'Sorry, I lost my train of thought. Please ask again.');
        msgs.push({ role: 'assistant', content: text2, leads: leads || undefined }); save();
        if (leads) leadLinks(body, leads);
        speakBtn(body, text2);
        if (handoff) startLive(handoff.summary || '');
        scroll();
      });
  }

  // ---------- talk to a person ----------
  function aiTurns(n) { return msgs.filter(function (m) { return m.role === 'user' || m.role === 'assistant'; }).slice(-n).map(function (m) { return { role: m.role, content: m.content }; }); }

  // No one online (or the person prefers it): a form that saves a request on the team's page. Nothing is emailed.
  function showForm(summary, intro) {
    var old = log.querySelector('.fy-hand:not(.fy-done)'); if (old) old.remove();
    var phone = supportPhone(), hours = supportHours();
    var card = el('div', 'fy-hand');
    card.innerHTML = '<p class="fy-h">Leave a message for the DealandFlip team</p>' +
      (intro ? '<p class="fy-note">' + esc(intro) + '</p>' : '') +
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
      var data = { name: f.name.value, phone: f.phone.value, email: f.email.value, best_time: f.best_time.value, message: f.message.value, summary: summary, transcript: aiTurns(16), page: where().page };
      session().then(function (s) {
        return fetch(FN + 'support', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s ? s.access_token : SB_KEY) }, body: JSON.stringify(data) });
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.message || 'We couldn\'t send that. Please try again.'); }); })
        .then(function () {
          card.classList.add('fy-done');
          card.innerHTML = '<p class="fy-h">Thanks, the team has your message.</p><p class="fy-note">Someone will reach out by ' + (data.phone ? 'phone' : 'email') + '. You can keep asking me questions in the meantime.</p>' + (phone ? '<a class="fy-call" href="' + telHref(phone) + '">' + I.person + 'Call ' + esc(phone) + '</a>' : '');
          msgs.push({ role: 'assistant', content: 'I sent your request to the DealandFlip team. Someone will reach out by ' + (data.phone ? 'phone' : 'email') + '.' }); save(); scroll();
        })
        .catch(function (x) { btn.disabled = false; btn.textContent = 'Send to the team'; err.textContent = x.message; });
    };
    setTimeout(function () { (f.name.value ? f.phone : f.name).focus(); }, 50);
  }


  // ---------- live chat with a person ----------
  function chime() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return; var c = new C(), t = c.currentTime;
      [880, 1175].forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.0001, t + i * .16); g.gain.exponentialRampToValueAtTime(0.18, t + i * .16 + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * .16 + .3); o.start(t + i * .16); o.stop(t + i * .16 + .32); });
      setTimeout(function () { c.close(); }, 900);
    } catch (e) {}
  }
  function badge(n) {
    unread = n; var b = launch.querySelector('.fy-badge');
    if (!n) { if (b) b.remove(); return; }
    if (!b) { b = el('span', 'fy-badge'); launch.appendChild(b); }
    b.textContent = n > 9 ? '9+' : String(n); b.setAttribute('aria-label', n + ' new message' + (n > 1 ? 's' : '') + ' from the DealandFlip team');
  }
  function liveUI() {
    var on = !!live, sub = panel.querySelector('.fy-sub');
    panel.classList.toggle('fy-live-on', on);
    panel.querySelector('.fy-human').hidden = on; panel.querySelector('.fy-new').hidden = on; panel.querySelector('.fy-endlive').hidden = !on;
    launch.querySelector('.fy-lbl').textContent = on ? 'Live chat' : 'Ask Flippy';
    if (!on) { sub.textContent = 'DealandFlip help · 24/7'; input.placeholder = 'Type your question…'; return; }
    if (live.status === 'active') { sub.textContent = 'Live chat with ' + (live.agent || 'the DealandFlip team'); input.placeholder = 'Message ' + (live.agent || 'the team') + '…'; }
    else { sub.textContent = 'Live chat · waiting for the team'; input.placeholder = 'Type a message to the team…'; }
  }
  function teamOnline() {
    if (live) return;
    post('live-status').then(function (j) { var t = panel.querySelector('.fy-on'); if (t) t.hidden = !(j && j.online); }).catch(function () {});
  }

  function startLive(summary) {
    if (live) { input.focus(); return; }
    var old = log.querySelector('.fy-hand:not(.fy-done)'); if (old) old.remove();
    var card = el('div', 'fy-hand fy-connecting', '<p class="fy-status"><i></i><i></i><i></i><span>Checking who\'s online on the DealandFlip team…</span></p>');
    log.appendChild(card); scroll();
    post('live-start', { summary: summary, transcript: aiTurns(16), page: where().page }).then(function (j) {
      card.remove();
      if (j.ok && j.chat) {
        live = { chat: j.chat, token: j.token, after: 0, status: 'waiting', agent: null, nudged: false, at: Date.now() };
        saveLive(); liveUI();
        if (!msgs.length) log.innerHTML = ''; else log.querySelectorAll('.fy-chips').forEach(function (c) { c.remove(); });
        bubble('system', 'You\'re in a live chat with the DealandFlip team. Someone will answer here shortly. They can see your chat with Flippy, so you don\'t have to repeat yourself.');
        poll(); input.focus();
      } else if (j.online === false) {
        offline('No one from the DealandFlip team is online right now.', summary);
      } else {
        offline(j.message || 'We couldn\'t start a live chat just now.', summary);
      }
    }).catch(function () { card.remove(); offline('We couldn\'t reach DealandFlip. Check your internet connection and try again.', summary); });
  }
  function offline(why, summary) {
    var phone = supportPhone();
    var card = el('div', 'fy-hand');
    card.innerHTML = '<p class="fy-h">' + esc(why) + '</p><p class="fy-note">Leave a message and someone will get back to you, or keep asking me in the meantime.</p>' +
      (phone ? '<a class="fy-call" href="' + telHref(phone) + '">' + I.person + 'Call ' + esc(phone) + '</a>' : '') +
      '<div class="fy-hacts"><button type="button" class="fy-primary" data-msg>Leave a message</button><button type="button" class="fy-ghost" data-retry>Try again</button><button type="button" class="fy-ghost" data-cancel>Keep chatting with Flippy</button></div>';
    log.appendChild(card); scroll();
    card.querySelector('[data-msg]').onclick = function () { card.remove(); showForm(summary); };
    card.querySelector('[data-retry]').onclick = function () { card.remove(); startLive(summary); };
    card.querySelector('[data-cancel]').onclick = function () { card.remove(); input.focus(); };
  }
  function sendLive(text) {
    text = (text || '').trim(); if (!text || !live) return;
    var body = bubble('user', text); input.value = ''; grow();
    var cur = live;
    post('live-send', { chat: cur.chat, token: cur.token, body: text }).then(function (j) {
      if (j.ok) return;
      body.parentNode.classList.add('fy-failed');
      body.insertAdjacentHTML('beforeend', '<small class="fy-unsent">' + esc(j.message || 'Not sent. Please try again.') + '</small>');
      if (j.error === 'ended' || j.error === 'chat') endLocal('This chat has ended. You\'re back with Flippy.');
    }).catch(function () { body.insertAdjacentHTML('beforeend', '<small class="fy-unsent">Not sent. Check your connection and try again.</small>'); });
  }
  function poll() {
    clearTimeout(liveTimer); if (!live) return;
    var cur = live;
    post('live-poll', { chat: cur.chat, token: cur.token, after: cur.after }).then(function (j) {
      if (live !== cur) return;
      var fresh = 0;
      (j.messages || []).forEach(function (m) {
        cur.after = Math.max(cur.after, m.id);
        if (m.sender === 'customer') return;                    // already shown when it was typed
        if (m.sender === 'system' && (/^Chat started/.test(m.body) || / ended the chat\.$/.test(m.body))) return;
        if (m.sender === 'agent') { bubble('agent', m.body, false, (m.author_name || '').split(' ')[0]); fresh++; }
        else bubble('system', m.body);
      });
      if (j.agent) cur.agent = j.agent;
      if (j.status && j.status !== cur.status) { var was = cur.status; cur.status = j.status; if (was === 'waiting' && j.status === 'active') { fresh++; } }
      if (fresh) { if (panel.hidden || document.hidden) { chime(); badge(unread + fresh); } }
      if (cur.status === 'ended') { endLocal('The live chat has ended. You\'re back with Flippy. Tap Talk to a person any time.', true); return; }
      if (cur.status === 'waiting' && !cur.nudged && (j.online === false || (j.waited || 0) > 180)) { cur.nudged = true; nudge(j.online === false); }
      saveLive(); liveUI();
    }).catch(function () {}).then(function () {
      if (live === cur) liveTimer = setTimeout(poll, panel.hidden || document.hidden ? 8000 : 2000);
    });
  }
  function nudge(gone) {
    var card = el('div', 'fy-hand');
    card.innerHTML = '<p class="fy-h">' + (gone ? 'The team just went offline.' : 'Everyone is busy at the moment.') + '</p><p class="fy-note">You can keep waiting here, or leave a message and someone will get back to you.</p>' +
      '<div class="fy-hacts"><button type="button" class="fy-primary" data-msg>Leave a message</button><button type="button" class="fy-ghost" data-wait>Keep waiting</button></div>';
    log.appendChild(card); scroll();
    card.querySelector('[data-wait]').onclick = function () { card.remove(); input.focus(); };
    card.querySelector('[data-msg]').onclick = function () { card.remove(); endLive(true); showForm('', 'No problem. Leave your details and someone from the team will get back to you.'); };
  }
  function endLocal(note, fromTeam) {
    clearTimeout(liveTimer); live = null; saveLive(); liveUI(); teamOnline();
    if (note) bubble('system', note);
    if (fromTeam && (panel.hidden || document.hidden)) { chime(); badge(unread + 1); }
  }
  function endLive(quiet) {
    if (!live) return; var cur = live;
    post('live-end', { chat: cur.chat, token: cur.token }).catch(function () {});
    endLocal(quiet ? '' : 'You ended the live chat. You\'re back with Flippy.');
  }
  // Picks up a live chat that was open before the page changed or reloaded.
  function resume() { loadLive(); liveUI(); if (live) poll(); }

  // ---------- open, close, input ----------
  var lastFocus = null;
  function open(opts) {
    opts = opts || {};
    session().then(function (s) {
      var id = s && s.user ? s.user.id : 'guest';
      if (id !== who || panel.hidden) { var changed = id !== who; who = id; load(); render(); if (changed) { clearTimeout(liveTimer); resume(); } }
      badge(0); if (live) poll(); else teamOnline();
      if (panel.hidden) {
        lastFocus = document.activeElement; panel.hidden = false; launch.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('fy-open');
        if (!reduce) { panel.classList.add('fy-in'); setTimeout(function () { panel.classList.remove('fy-in'); }, 260); }
      }
      if (opts.human) startLive(opts.summary || '');
      if (opts.ask && !live) ask(opts.ask); else if (!opts.human) setTimeout(function () { input.focus(); }, 60);
    });
  }
  function close() {
    panel.hidden = true; launch.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('fy-open');
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; }

  launch.onclick = function () { panel.hidden ? open() : close(); };
  form.onsubmit = function (e) { e.preventDefault(); live ? sendLive(input.value) : ask(input.value); };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); live ? sendLive(input.value) : ask(input.value); } });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fy]'); if (!b) return;
    var a = b.dataset.fy;
    if (a === 'close') close();
    else if (a === 'human') startLive('');
    else if (a === 'endlive') endLive();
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
      rec.onend = function () { rec = null; mic.classList.remove('fy-live'); mic.setAttribute('aria-label', 'Speak your question'); if (input.value.trim()) { live ? sendLive(input.value) : ask(input.value); } };
      rec.onerror = function () { if (rec) rec.stop(); };
      rec.start();
    };
  }

  // The rest of the site can open Flippy: Flippy.open({ ask: '...' }) or Flippy.open({ human: true }). Flippy.format(text) turns one of
  // Flippy's answers into HTML that's safe to show (the staff live chat uses it).
  window.Flippy = { open: open, close: close, ask: function (q) { open({ ask: q }); }, format: md };
  // A live chat keeps going when the person moves to another page: check for one as soon as the page loads.
  session().then(function (s) { who = s && s.user ? s.user.id : 'guest'; resume(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && live) poll(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-flippy]'); if (!t) return;
    e.preventDefault(); var v = t.getAttribute('data-flippy');
    open(v === 'human' ? { human: true } : v ? { ask: v } : {});
  });
})();
