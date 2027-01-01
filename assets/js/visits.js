/* Counts visits to this site. Our own count: nothing goes to Google or any ad company.
   Each browser keeps a random number so a returning person counts once. No IP address or location is saved.
   A visit ends after 30 minutes without opening a page. Counts only on the live addresses below. */
(function () {
  'use strict';
  var HOSTS = ['dealandflip.com', 'www.dealandflip.com', 'ekeyrealty.github.io'];
  if (HOSTS.indexOf(location.hostname) < 0 || navigator.webdriver || /bot|crawl|spider|preview|lighthouse/i.test(navigator.userAgent)) return;
  var URL_ = 'https://jlpebcuzzqlisgmzcjyf.supabase.co/rest/v1/rpc/log_visit', KEY = 'sb_publishable_1_tKtmHUxQzKOhV0fTJexA_wqw_-RTF', AUTH = 'sb-jlpebcuzzqlisgmzcjyf-auth-token';
  var IDLE = 30 * 60000, isApp = /(^|\/)(index\.html)?$/.test(location.pathname), lastSent = '';
  function id() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    return [].map.call(b, function (x, i) { return ([4, 6, 8, 10].indexOf(i) >= 0 ? '-' : '') + (x + 256).toString(16).slice(1); }).join('');
  }
  function ids() {
    var v = JSON.parse(localStorage.getItem('dnf:visit') || 'null') || {}, now = Date.now();
    if (!v.p) v.p = id();
    if (!v.v || now - v.t > IDLE) { v.v = id(); v.isNew = true; lastSent = ''; } else v.isNew = false;
    v.t = now; localStorage.setItem('dnf:visit', JSON.stringify({ p: v.p, v: v.v, t: v.t }));
    return v;
  }
  function token() {
    try { var s = JSON.parse(localStorage.getItem(AUTH) || 'null'); s = s && (s.currentSession || s); return s && s.access_token && s.expires_at * 1000 > Date.now() + 5000 ? s.access_token : ''; } catch (e) { return ''; }
  }
  function page(signedIn) {
    if (!isApp) return (location.pathname.split('/').pop() || '').replace(/\.html$/, '').toLowerCase();
    return signedIn ? (location.hash.slice(1).split(/[/?&=]/)[0] || 'all') : 'front-page';
  }
  function log() {
    try {
      var t = token(), v = ids(), p = page(!!t), sig = p + (t ? '+' : '-');
      if (sig === lastSent) return; lastSent = sig;
      var from = ''; try { var h = new URL(document.referrer).hostname; if (HOSTS.indexOf(h) < 0) from = h; } catch (e) {}
      fetch(URL_, { method: 'POST', keepalive: true, headers: { apikey: KEY, Authorization: 'Bearer ' + (t || KEY), 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_visit: v.v, p_visitor: v.p, p_page: p, p_from: from, p_device: matchMedia('(max-width:900px)').matches ? 'phone' : 'computer' }) }).catch(function () {});
    } catch (e) { /* private window: not counted */ }
  }
  log();
  addEventListener('hashchange', log);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) log(); });
  if (isApp && window.FL_DB) window.FL_DB.auth.onAuthStateChange(function (e) { if (e === 'SIGNED_IN') setTimeout(log, 300); });
})();
