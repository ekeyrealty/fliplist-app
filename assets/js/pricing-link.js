/* Adds a "Pricing" link to the public pages, but only once pricing is open (billing_settings.pricing_open in the database). */
(function () {
  var nav = document.querySelector('.hdr nav'), foot = document.querySelector('.ftr nav');
  if (!nav || !window.fetch) return;
  var here = /pricing\.html$/.test(location.pathname);
  fetch('https://jlpebcuzzqlisgmzcjyf.supabase.co/rest/v1/rpc/pricing_board', {
    method: 'POST', body: '{}',
    headers: { apikey: 'sb_publishable_1_tKtmHUxQzKOhV0fTJexA_wqw_-RTF', 'Content-Type': 'application/json' }
  }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
    if (!b || !b.open) return;
    [nav, foot].forEach(function (n) {
      if (!n || (n === nav && here)) return;
      var a = document.createElement('a'); a.href = 'pricing.html'; a.textContent = 'Pricing';
      n.insertBefore(a, n.querySelector('.btn') || n.lastElementChild);
    });
  }).catch(function () {});
})();
