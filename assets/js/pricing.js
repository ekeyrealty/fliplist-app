/* Pricing page: plans, live county spots, sample leads and checkout.
   Prices, wording and limits come from the database (public.pricing_board), so nothing here has to change when they do.
   Until pricing is opened there, visitors see counties and samples only, and staff who are signed in see a preview. */
(function () {
  const cfg = window.FLIPLIST_CONFIG, $ = s => document.querySelector(s);
  const db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, detectSessionInUrl: false } });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const usd = n => '$' + Number(n).toLocaleString('en-US');
  const price = cents => usd(cents % 100 ? (cents / 100).toFixed(2) : cents / 100);
  const count = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  const KEEP = 'fliplist:plan-choice', MAX = 10;
  let board = null, samples = [], session = null, mine = {}, showAll = false;
  const pick = { founding: [''], exclusive: [''] };   // counties chosen on each plan card

  const store = {
    save(plan) { try { localStorage.setItem(KEEP, JSON.stringify({ plan, counties: pick[plan] || [] })); } catch (e) { /* private window */ } },
    load() { try { return JSON.parse(localStorage.getItem(KEEP) || 'null'); } catch (e) { return null; } },
    clear() { try { localStorage.removeItem(KEEP); } catch (e) { /* private window */ } }
  };
  function say(t, bad) { const m = $('#pr-msg'); m.hidden = !t; m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
  const cname = c => `${c.name}, ${c.state}`;
  const has = c => [c.foreclosures && count(c.foreclosures, 'foreclosure', 'foreclosures'), c.probates && count(c.probates, 'probate record', 'probate records')].filter(Boolean).join(' and ');
  const trialDays = () => (mine.trial_used ? 0 : board.trial_days);

  function options(plan, i) {
    const others = pick[plan].filter((_, j) => j !== i);
    return `<option value="">Choose a county</option>` + board.counties.map(c => {
      const open = plan === 'exclusive' ? c.left === c.spots : c.left > 0;
      const why = open ? (plan === 'exclusive' ? '' : ` (${c.left} of ${c.spots} spots left)`) : plan === 'exclusive' ? ' (already has a customer)' : ' (full)';
      return `<option value="${esc(c.id)}"${pick[plan][i] === c.id ? ' selected' : ''}${open && !others.includes(c.id) ? '' : ' disabled'}>${esc(cname(c))}${why}</option>`;
    }).join('');
  }
  const totalOf = p => p.price_cents + (p.key === 'founding' ? (pick.founding.length - 1) * board.extra_county_cents : 0);

  function planCard(p) {
    const t = trialDays(), days = board.head_start_days, cts = pick[p.key];
    const fields = cts ? cts.map((_, i) => `<label class="fld">${i ? `County ${i + 1}` : p.key === 'exclusive' ? 'The county you want to yourself' : 'Your county'}<select data-plan="${p.key}" data-i="${i}">${options(p.key, i)}</select></label>`).join('') : '';
    const more = p.key !== 'founding' ? '' :
      (cts.length < MAX ? `<button class="addc" type="button" data-add>Add another county for ${price(board.extra_county_cents)} a month</button>` : '') +
      (cts.length > 1 ? `<button class="addc" type="button" data-drop>Remove county ${cts.length}</button>` : '');
    const wait = p.key !== 'founding' && days ? `<p class="wait">In a county where another customer holds a spot, new leads reach you ${count(days, 'day', 'days')} after they do.</p>` : '';
    return `<article class="plan" aria-labelledby="pl-${p.key}"><h3 id="pl-${p.key}">${esc(p.name)}</h3>
      <p class="cost">${price(p.price_cents)}<small>a month</small></p><p>${esc(p.summary)}</p>
      <ul>${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>${wait}
      <div class="buy">${fields}${more}
        <button class="btn" type="button" data-buy="${p.key}">${t ? `Start ${t}-day free trial` : 'Subscribe'}</button>
        <p class="after">${t ? `Free for ${t} days, then ` : ''}${price(totalOf(p))} a month until you cancel.${t ? ' We ask for a card now and charge it when the trial ends. Cancel before then and you pay nothing.' : ' Cancel any time.'}</p></div></article>`;
  }
  function renderPlans() { $('#pr-plans').innerHTML = (board.plans || []).map(planCard).join(''); }

  function renderCounties() {
    const q = $('#c-q').value.trim().toLowerCase(), st = $('#c-st').value;
    const rows = board.counties.filter(c => (!st || c.state === st) && c.name.toLowerCase().includes(q))
      .sort((a, b) => (b.foreclosures + b.probates) - (a.foreclosures + a.probates) || a.name.localeCompare(b.name));
    const shown = showAll || q ? rows : rows.slice(0, 12);
    $('#c-list').innerHTML = shown.map(c => `<li><div class="nm"><b>${esc(cname(c))}</b><span>${has(c)}</span></div>${c.left == null ? '' :
      `<span class="left ${c.left === 0 ? 'none' : c.left < c.spots ? 'few' : ''}">${c.left === 0 ? 'No spots left' : `${c.left} of ${c.spots} spots left`}</span>`}</li>`).join('')
      || '<li>We don\'t have leads in a county with that name right now.</li>';
    const m = $('#c-more'); m.hidden = shown.length === rows.length; m.textContent = `Show all ${rows.length} counties`;
  }

  function sampleCard(s, c) {
    const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
    if (s.type === 'probate') return `<article class="prob"><p class="label">Probate</p><h3>Estate in ${esc(cname(c))}</h3><dl>${row('Stage', esc(s.stage))}${row('Recorded', esc(s.recorded_month))}${row('Property address', 'On file')}${row('Contact phone', s.phone ? 'On file' : 'Not found yet')}</dl></article>`;
    return `<article><p class="label">Foreclosure</p><h3>House in ${esc(s.city || c.name)}, ${esc(c.state)} ${esc(s.zip || '')}</h3><dl>${row('Sale', esc(s.sale_month))}${row('Area value', usd(s.area))}${row('This house', usd(s.house))}${row('Below area', usd(s.area - s.house))}${row('Bedrooms', s.beds)}${row('Square feet', s.sqft && Number(s.sqft).toLocaleString())}${row('Owner phone', s.phone ? 'On file' : 'Not found yet')}</dl></article>`;
  }
  function renderSamples() {
    const c = board.counties.find(x => x.id === $('#s-c').value), rows = c ? samples.filter(s => s.county_id === c.id) : [];
    $('#s-list').innerHTML = rows.map(s => sampleCard(s, c)).join('');
    $('#s-z').hidden = !rows.some(s => s.zillow);
  }

  function renderText() {
    const t = board.trial_days, d = board.head_start_days, open = board.plans && board.plans.length;
    if (!open) { $('#pr-lead').textContent = 'Our plans are coming soon. For now, see which counties have leads and look at a few samples.'; return; }
    const n = (board.counties[0] || {}).spots || 3;
    $('#pr-title').textContent = `Only ${n} investors per county get new leads first`;
    $('#pr-sub').textContent = 'Foreclosure and probate leads in Mississippi and Georgia, with the phone number when we have it and what to say when you call.';
    $('#pr-lead').textContent = (trialDays() ? `Try any plan free for ${t} days. ` : '') + 'No setup fee and no contract.';
    $('#pr-clead').textContent = `These are the counties with leads right now. Each one has ${n} spots, and the number left updates as people join and leave.`;
    if (board.preview) say('Staff preview. Visitors can\'t see these prices or spots until pricing is opened.');
    const faq = [
      ['What is a county spot?', `Each county has ${n} spots. A Founding customer takes one spot in each county they pick. An Exclusive customer takes all ${n} spots in one county. People on a free trial hold a spot too.`],
      ['Do Pro customers take a spot?', `No. Pro opens every county without taking a spot. ${d ? `Where another customer holds a spot, that customer gets new leads right away and Pro gets them ${count(d, 'day', 'days')} later.` : 'Pro customers see new leads at the same time as everyone else.'}`],
      ['When am I charged?', `${t ? `Your card is charged when the ${t}-day free trial ends, and then once a month. The free trial is for new customers, one per account.` : 'When you subscribe, and then once a month.'}`],
      ['How do I cancel?', 'Open DealandFlip and click Manage billing in the menu. If you cancel, you keep access until the end of the time you\'ve paid for, and then your county spot opens up for someone else.'],
      ['Why can\'t I pick Exclusive in some counties?', `Exclusive takes all ${n} spots, so it's only for sale in a county where nobody holds one yet.`]
    ];
    $('#pr-faq').innerHTML = faq.map(([q, a]) => `<details class="faq-i"><summary><span>${esc(q)}</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>${esc(a)}</p></div></details>`).join('');
    $('#questions').hidden = false;
  }

  async function buy(plan, btn) {
    const counties = (pick[plan] || []).filter(Boolean);
    if (pick[plan] && counties.length !== pick[plan].length) {
      say('Choose your county first.', true); const s = document.querySelector(`select[data-plan="${plan}"][data-i="${pick[plan].indexOf('')}"]`); if (s) s.focus(); return;
    }
    store.save(plan);
    if (!session) { location.href = './#signup'; return; }   // the sign-in page sends them back here to finish
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Opening Stripe…'; say('');
    let j;
    try {
      const { data } = await db.auth.getSession();
      const r = await fetch(cfg.supabaseUrl + '/functions/v1/billing/checkout', { method: 'POST',
        headers: { Authorization: 'Bearer ' + (data.session || session).access_token, apikey: cfg.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, counties }) });
      j = await r.json();
    } catch (e) { j = { message: 'Could not reach the payment page. Check your connection and try again.' }; }
    if (j.url) { store.clear(); location.href = j.url; return; }
    btn.disabled = false; btn.textContent = label;
    say(j.message || 'Something went wrong. Please try again.', true);
    $('#pr-msg').scrollIntoView({ block: 'center' });
    if (j.county) { await loadBoard(); renderPlans(); renderCounties(); }
  }

  async function loadBoard() {
    const { data, error } = await db.rpc('pricing_board');
    if (error || !data) throw error || new Error('empty');
    board = data;
    // Forget a chosen county that has filled up since.
    for (const k of Object.keys(pick)) pick[k] = pick[k].map(id => { const c = board.counties.find(x => x.id === id); return c && (k === 'exclusive' ? c.left === c.spots : c.left > 0) ? id : ''; });
  }

  async function start() {
    session = (await db.auth.getSession()).data.session;
    try {
      const [, s, b] = await Promise.all([loadBoard(), db.rpc('sample_leads'), session ? db.rpc('my_billing') : { data: {} }]);
      samples = s.data || []; mine = b.data || {};
    } catch (e) { $('#pr-lead').textContent = 'This page could not load. Please reload it, or try again in a minute.'; return; }
    const kept = store.load();
    if (kept && pick[kept.plan] && Array.isArray(kept.counties) && kept.counties.length) { pick[kept.plan] = kept.counties.slice(0, MAX); await loadBoard(); }
    renderText(); renderPlans(); renderCounties();
    const withS = board.counties.filter(c => samples.some(x => x.county_id === c.id));
    if (withS.length) { $('#s-c').innerHTML = withS.map(c => `<option value="${esc(c.id)}">${esc(cname(c))}</option>`).join('');
      const n = c => samples.filter(x => x.county_id === c.id).length; $('#s-c').value = withS.reduce((a, c) => (n(c) > n(a) ? c : a)).id; renderSamples(); }
    else $('#samples').hidden = true;
    if (new URLSearchParams(location.search).get('billing') === 'cancel') { say('Checkout was canceled. You have not been charged.'); history.replaceState(null, '', location.pathname); }
    else if (session && kept && board.plans) { say('Your choice is saved below. Press the button on your plan to finish.'); $('#plans').scrollIntoView(); }
  }

  document.addEventListener('change', e => {
    const s = e.target.closest('select[data-plan]');
    if (s) { pick[s.dataset.plan][+s.dataset.i] = s.value; say(''); renderPlans(); const n = document.querySelector(`select[data-plan="${s.dataset.plan}"][data-i="${s.dataset.i}"]`); if (n) n.focus(); return; }
    if (e.target.id === 's-c') renderSamples();
    if (e.target.id === 'c-st') renderCounties();
  });
  $('#c-q').addEventListener('input', renderCounties);
  $('#c-more').addEventListener('click', () => { showAll = true; renderCounties(); });
  $('#pr-plans').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.buy) buy(b.dataset.buy, b);
    else if ('add' in b.dataset) { pick.founding.push(''); renderPlans(); document.querySelector(`select[data-plan="founding"][data-i="${pick.founding.length - 1}"]`).focus(); }
    else if ('drop' in b.dataset) { pick.founding.pop(); renderPlans(); }
  });
  addEventListener('scroll', () => $('#hdr').classList.toggle('slim', scrollY > 40), { passive: true });
  // Keep the spots honest while the page is open.
  setInterval(async () => { if (document.hidden || !board || (document.activeElement && document.activeElement.tagName === 'SELECT')) return; try { await loadBoard(); renderPlans(); renderCounties(); } catch (e) { /* try again next time */ } }, 120000);
  start();
})();
