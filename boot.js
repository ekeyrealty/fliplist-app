/* FlipList website start-up: sign in, load this week's leads and the team's call notes, then start the app. */
(function () {
  const cfg = window.FLIPLIST_CONFIG;
  const db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, detectSessionInUrl: true } });
  window.FL_DB = db;
  const gate = document.getElementById('fl-gate');
  const COLORS = ['#14532D', '#85692F', '#7A404B', '#2F5F7A', '#4F5D52', '#6E5626'];
  const OCC = { 'Owner-occupied': 'Occupied', 'Absentee owner': 'Absentee' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const md = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  function show(html) { gate.hidden = false; gate.querySelector('.fl-card').innerHTML = html; }

  const TABS = mode => `<div class="fl-tabs" role="tablist" aria-label="Sign in or create an account">
      <button type="button" role="tab" id="fl-t-in" aria-selected="${mode === 'in'}" aria-controls="fl-panel" tabindex="${mode === 'in' ? 0 : -1}">Sign in</button>
      <button type="button" role="tab" id="fl-t-up" aria-selected="${mode === 'up'}" aria-controls="fl-panel" tabindex="${mode === 'up' ? 0 : -1}">Create account</button></div>`;
  const LINKS = `<div class="fl-links"><a class="about-link" href="about.html">What is FlipList? About us →</a><a class="about-link" href="learn.html">New to this? Learn the basics →</a><a class="about-link" href="how-to.html">Watch the how-to videos →</a></div>`;
  // Sale-day board on the signed-out landing page: upcoming sale days by county, from the public totals-only
  // function sale_day_board (date, county, state, kind, count; no addresses or owners). Hidden if it can't load.
  const BOARD = { rows: null, kinds: { sale: true, pre: true }, timer: null, max: 6 };
  try { Object.assign(BOARD.kinds, JSON.parse(localStorage.getItem('fliplist:board-kinds') || '{}')); } catch (e) { /* private window */ }
  const ctToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const dayDiff = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
  const fmtUTC = (d, o) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o));
  const plural = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  async function loadBoard() {
    const { data, error } = await db.rpc('sale_day_board', { p_days: 45 });
    if (error || !Array.isArray(data)) { if (BOARD.rows == null) { BOARD.rows = []; BOARD.off = true; } }
    else { BOARD.rows = data; BOARD.off = false; }
    renderBoard();
  }
  function boardEl() {
    let el = document.getElementById('fl-board');
    if (!el) {
      el = document.createElement('section'); el.id = 'fl-board'; el.setAttribute('aria-labelledby', 'sb-title');
      gate.insertBefore(el, gate.querySelector('.fl-card'));
      el.addEventListener('change', e => {
        const k = e.target && e.target.dataset.kind; if (!k) return;
        BOARD.kinds[k] = e.target.checked;
        try { localStorage.setItem('fliplist:board-kinds', JSON.stringify(BOARD.kinds)); } catch (err) { /* private window */ }
        renderBoard(true);
      });
      el.addEventListener('click', e => { if (e.target.closest('.sb-all')) allUpcoming(); });
    }
    return el;
  }
  function renderBoard(keepFocus) {
    if (BOARD.rows == null) return;
    if (BOARD.off) { const el = document.getElementById('fl-board'); if (el) el.remove(); gate.classList.remove('has-board'); return; }
    const el = boardEl(); gate.classList.add('has-board');
    const focusKind = keepFocus && document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.kind : null;
    const K = BOARD.kinds, today = ctToday(), days = new Map();
    let undated = 0; const undatedCounties = new Set();
    for (const r of BOARD.rows) {
      if (!K[r.kind]) continue;
      if (!r.sale_on) { undated += r.properties; undatedCounties.add(r.county + r.state); continue; }
      const key = r.sale_on + '|' + r.county + '|' + r.state;
      const d = days.get(key) || { date: r.sale_on, county: r.county, state: r.state, sale: 0, pre: 0 };
      d[r.kind === 'pre' ? 'pre' : 'sale'] += r.properties; days.set(key, d);
    }
    const list = [...days.values()].sort((a, b) => a.date.localeCompare(b.date) || (b.sale + b.pre) - (a.sale + a.pre) || a.county.localeCompare(b.county));
    BOARD.max = innerWidth <= 860 ? 3 : innerHeight >= 1000 ? 6 : innerHeight >= 840 ? 5 : innerHeight >= 740 ? 4 : 3;
    const shown = list.slice(0, BOARD.max);
    const kindTxt = d => d.sale && d.pre ? `${plural(d.sale, 'foreclosure sale', 'foreclosure sales')}, ${plural(d.pre, 'pre-foreclosure', 'pre-foreclosures')}` : d.sale ? 'foreclosure sale' : 'pre-foreclosure';
    const when = d => { const n = dayDiff(d.date, today); return n <= 0 ? ['now', 'Today'] : n === 1 ? ['soon', 'Tomorrow'] : n <= 6 ? ['soon', `In ${n} days`] : ['', fmtUTC(d.date, { month: 'short', day: 'numeric' })]; };
    const rows = shown.map(d => {
      const [cls, lab] = when(d), n = d.sale + d.pre;
      return `<li><span class="sb-tile" aria-hidden="true"><b>${fmtUTC(d.date, { weekday: 'short' })}</b><strong>${fmtUTC(d.date, { day: 'numeric' })}</strong><i>${fmtUTC(d.date, { month: 'short' })}</i></span>
        <span class="sb-where"><p>${esc(d.county)}, ${esc(d.state)}</p><small>${plural(n, 'house', 'houses')} · ${kindTxt(d)}</small><span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Sale day ${fmtUTC(d.date, { weekday: 'long', month: 'long', day: 'numeric' })}</span></span>
        <span class="sb-when ${cls}">${lab}</span></li>`;
    }).join('');
    const more = list.length - shown.length, moreHouses = list.slice(BOARD.max).reduce((a, d) => a + d.sale + d.pre, 0);
    const foot = [];
    if (more > 0) foot.push(`<b>${more.toLocaleString()} more on the calendar</b> (${plural(moreHouses, 'house', 'houses')}) in the next 45 days.`);
    if (K.pre && undated) foot.push(`Plus <b>${plural(undated, 'pre-foreclosure', 'pre-foreclosures')}</b> with no sale date yet, in ${plural(undatedCounties.size, 'county', 'counties')}.`);
    foot.push('Houses priced below their area value, Mississippi and Georgia.');
    const none = !K.sale && !K.pre ? 'Check Pre-foreclosures or Foreclosure sales to see sale days.' : 'No sale days on the calendar in the next 45 days yet. New notices come in every day.';
    el.innerHTML = `<div class="sb-head"><h2 id="sb-title">Sale-day board</h2><button type="button" class="sb-all">All upcoming <span aria-hidden="true">→</span></button></div>
      <fieldset class="sb-kinds"><legend>Show on the board</legend>
        <label><input type="checkbox" data-kind="pre"${K.pre ? ' checked' : ''}><span>Pre-foreclosures</span></label>
        <label><input type="checkbox" data-kind="sale"${K.sale ? ' checked' : ''}><span>Foreclosure sales</span></label></fieldset>
      ${rows ? `<ol>${rows}</ol>` : `<p class="sb-empty">${none}</p>`}
      <p class="sb-foot">${foot.join(' ')}</p>`;
    if (focusKind) { const f = el.querySelector(`input[data-kind="${focusKind}"]`); if (f) f.focus(); }
  }
  function startBoard() {
    if (BOARD.timer) return;
    loadBoard();
    BOARD.timer = setInterval(() => { if (!gate.hidden && !document.hidden) loadBoard(); }, 300000);
  }
  // "All upcoming" leads to the payment wall: Subscribe when signed in, otherwise a free account first (Stripe needs one).
  async function allUpcoming() {
    const { data } = await db.auth.getSession();
    const sub = document.getElementById('fl-sub');
    if (data.session && sub) { sub.scrollIntoView({ block: 'center', behavior: 'smooth' }); sub.click(); return; }
    if (data.session) return;
    history.replaceState(null, '', '#signup');
    signUpForm();
    const panel = document.getElementById('fl-panel');
    if (panel) panel.insertAdjacentHTML('afterbegin', '<p class="fl-board-note">To see every sale day and house, create your free account, then choose Subscribe. It takes about a minute.</p>');
    const name = document.getElementById('fl-name'); if (name) name.focus();
  }

  function wireTabs() {
    const tabs = [...document.querySelectorAll('.fl-tabs [role=tab]')];
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { if (t.getAttribute('aria-selected') === 'true') return; history.replaceState(null, '', t.id === 'fl-t-up' ? '#signup' : location.pathname); (t.id === 'fl-t-up' ? signUpForm : signInForm)(); document.getElementById(t.id).focus(); });
      t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tabs[(i + 1) % 2].click(); } });
    });
  }

  function signInForm(msg) {
    show(`<img src="logo-icon.png" alt="" class="fl-logo">${TABS('in')}<div id="fl-panel" role="tabpanel" aria-labelledby="fl-t-in"><h1>Sign in to FlipList</h1>
      <form id="fl-form"><label for="fl-email">Email</label>
      <input id="fl-email" type="email" autocomplete="email" required placeholder="you@example.com">
      <label for="fl-pass">Password</label>
      <input id="fl-pass" type="password" autocomplete="current-password" placeholder="Your password">
      <button class="b3" type="submit">Sign in</button>
      <button class="b3 ghost" type="button" id="fl-link">Email me a sign-in link instead</button></form>
      <p class="fl-msg" role="status">${msg || ''}</p>
      <p class="fl-switch">New to FlipList? <button type="button" class="fl-tlink" id="fl-go-up">Create an account</button></p></div>
      ${LINKS}`);
    wireTabs();
    document.getElementById('fl-go-up').onclick = () => document.getElementById('fl-t-up').click();
    const say = t => { document.querySelector('.fl-msg').textContent = t; };
    const form = document.getElementById('fl-form');
    const emailOf = () => document.getElementById('fl-email').value.trim();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const password = document.getElementById('fl-pass').value;
      if (!password) { say('Enter your password, or use the email link below.'); return; }
      const btn = form.querySelector('button[type=submit]'); btn.disabled = true; say('Signing in…');
      const { error } = await db.auth.signInWithPassword({ email: emailOf(), password });
      btn.disabled = false;
      if (error) say(/confirm/i.test(error.message) ? 'Please confirm your email first. Check your inbox for the link we sent.' : /invalid/i.test(error.message) ? 'That email and password don\'t match. Try again, or use the email link.' : 'That did not work: ' + error.message);
    });
    document.getElementById('fl-link').addEventListener('click', async e => {
      const email = emailOf();
      if (!form.querySelector('#fl-email').reportValidity()) return;
      e.target.disabled = true;
      const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
      e.target.disabled = false;
      say(error ? (/not found|signups not allowed/i.test(error.message) ? 'We couldn\'t find an account with that email. Create one with the tab above.' : 'That did not work: ' + error.message)
        : `Check ${email} for the sign-in link. You can close this tab; the link opens FlipList.`);
    });
  }

  function signUpForm() {
    show(`<img src="logo-icon.png" alt="" class="fl-logo">${TABS('up')}<div id="fl-panel" role="tabpanel" aria-labelledby="fl-t-up"><h1>Create your account</h1>
      <form id="fl-up" novalidate><label for="fl-name">Your name</label>
      <input id="fl-name" autocomplete="name" required maxlength="80" placeholder="First and last name">
      <label for="fl-uemail">Email</label>
      <input id="fl-uemail" type="email" autocomplete="email" required placeholder="you@example.com">
      <label for="fl-upass">Password</label>
      <div class="fl-pw"><input id="fl-upass" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters" aria-describedby="fl-pw-hint"><button type="button" class="fl-show" aria-pressed="false" aria-controls="fl-upass">Show</button></div>
      <p class="fl-hint" id="fl-pw-hint">At least 8 characters.</p>
      <fieldset class="fl-mkt"><legend>Where do you buy or sell?</legend>
        <label><input type="radio" name="fl-mkt" value="both" checked><span>Both</span></label>
        <label><input type="radio" name="fl-mkt" value="mississippi-ms"><span>Mississippi</span></label>
        <label><input type="radio" name="fl-mkt" value="georgia-ga"><span>Georgia</span></label></fieldset>
      <button class="b3" type="submit">Create account</button></form>
      <p class="fl-msg" role="status"></p>
      <p class="fl-fine">Creating an account is free. You'll see this week's leads once your subscription is on.</p>
      <p class="fl-switch">Already have an account? <button type="button" class="fl-tlink" id="fl-go-in">Sign in</button></p></div>
      ${LINKS}`);
    wireTabs();
    document.getElementById('fl-go-in').onclick = () => document.getElementById('fl-t-in').click();
    const pw = document.getElementById('fl-upass'), sh = document.querySelector('.fl-show');
    sh.onclick = () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; sh.textContent = on ? 'Hide' : 'Show'; sh.setAttribute('aria-pressed', on); };
    const say = t => { document.querySelector('.fl-msg').textContent = t; };
    const form = document.getElementById('fl-up');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = document.getElementById('fl-name').value.trim(), email = document.getElementById('fl-uemail').value.trim(), password = pw.value;
      if (!name) { say('Please enter your name.'); document.getElementById('fl-name').focus(); return; }
      if (!document.getElementById('fl-uemail').checkValidity() || !email) { say('Please enter a valid email address.'); document.getElementById('fl-uemail').focus(); return; }
      if (password.length < 8) { say('Your password needs at least 8 characters.'); pw.focus(); return; }
      const market = (form.querySelector('input[name=fl-mkt]:checked') || {}).value || 'both';
      const btn = form.querySelector('button[type=submit]'); btn.disabled = true; say('Creating your account…');
      const { data, error } = await db.auth.signUp({ email, password, options: { data: { full_name: name, market }, emailRedirectTo: location.origin + location.pathname } });
      btn.disabled = false;
      if (error) {
        say(/already registered|already exists/i.test(error.message) ? 'There\'s already an account with that email. Use the Sign in tab.'
          : /signups? not allowed|disabled/i.test(error.message) ? 'New accounts aren\'t open yet. Please check back soon.'
          : /password/i.test(error.message) ? 'Please choose a stronger password: ' + error.message
          : 'That did not work: ' + error.message);
        return;
      }
      if (data && data.session) return; // signed in right away; the auth listener starts the app
      if (data && data.user && Array.isArray(data.user.identities) && !data.user.identities.length) { say('There\'s already an account with that email. Use the Sign in tab.'); return; }
      show(`<img src="logo-icon.png" alt="" class="fl-logo"><h1>Check your email</h1>
        <p>We sent a link to <b>${esc(email)}</b>. Open it to confirm your account, and FlipList will open signed in.</p>
        <p class="fl-fine">No email after a few minutes? Check your spam folder.</p>
        <button class="b3 ghost" type="button" id="fl-back">Back to sign in</button>${LINKS}`);
      document.getElementById('fl-back').onclick = () => { history.replaceState(null, '', location.pathname); signInForm(); };
    });
  }

  function changePassword() {
    const was = gate.hidden;
    show(`<img src="logo-icon.png" alt="" class="fl-logo"><h1>Change your password</h1>
      <form id="fl-pw"><label for="fl-new">New password</label>
      <input id="fl-new" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters">
      <button class="b3" type="submit">Save password</button>
      <button class="b3 ghost" type="button" id="fl-cancel">Back to FlipList</button></form>
      <p class="fl-msg" role="status"></p>`);
    document.getElementById('fl-cancel').onclick = () => { gate.hidden = was; };
    document.getElementById('fl-pw').addEventListener('submit', async e => {
      e.preventDefault();
      const { error } = await db.auth.updateUser({ password: document.getElementById('fl-new').value });
      document.querySelector('.fl-msg').textContent = error ? 'That did not work: ' + error.message : 'Saved. Use the new password next time you sign in.';
    });
  }

  // Stripe checkout and customer portal, run by the "billing" Edge Function (secret keys never reach the browser).
  async function billing(route) {
    const { data } = await db.auth.getSession();
    const token = data.session && data.session.access_token;
    if (!token) return { error: 'signin', message: 'Please sign in again.' };
    try {
      const r = await fetch(cfg.supabaseUrl + '/functions/v1/billing/' + route, { method: 'POST', headers: { Authorization: 'Bearer ' + token, apikey: cfg.supabaseKey } });
      const j = await r.json().catch(() => ({}));
      if (r.status === 404 && !j.error) return { error: 'not_open', message: 'Online payments are not open yet.' };
      return j;
    } catch (e) { return { error: 'network', message: 'Could not reach the payment page. Check your connection and try again.' }; }
  }
  async function goBilling(route, btn, say) {
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Opening Stripe…';
    const j = await billing(route);
    if (j.url) { location.href = j.url; return; }
    btn.disabled = false; btn.textContent = label;
    say(j.error === 'not_open' ? 'Online payments are not open yet. If you\'re on a FlipList team, ask your team owner to turn on your access.' : (j.message || 'Something went wrong. Please try again.'));
  }
  window.FL_BILLING_GO = goBilling;
  const billingFlag = new URLSearchParams(location.search).get('billing');
  const dropFlag = () => { const u = new URL(location.href); u.searchParams.delete('billing'); history.replaceState(null, '', u.pathname + u.search + u.hash); };

  function noAccess(email) {
    const paid = billingFlag === 'success';
    show(`<img src="logo-icon.png" alt="" class="fl-logo"><h1>${paid ? 'Thank you!' : 'Your account is ready'}</h1>
      <p>You're signed in as <b>${esc(email)}</b>.</p>
      <ol class="fl-next"><li class="done"><b>Account created</b><span>Welcome to FlipList.</span></li>
        <li class="${paid ? 'wait' : ''}"><b>Subscription</b><span>${paid ? 'Payment received. Turning on your access, this takes a few seconds…' : 'One simple monthly price. No hidden fees and no contract. Cancel any time from your account.'}</span></li>
        <li><b>This week's leads</b><span>Houses below their area value, at least two weeks before the sale.</span></li></ol>
      <p class="fl-msg" role="status">${billingFlag === 'cancel' ? 'Checkout was canceled. You have not been charged.' : ''}</p>
      ${paid ? '' : '<button class="b3" id="fl-sub" type="button">Subscribe</button>'}
      <a class="b3 ghost" href="learn.html">Read the guides</a>
      <button class="fl-tlink" id="fl-out" type="button">Sign out</button>
      <p class="fl-fine">On a FlipList team? Ask your team owner to turn on your access, then reload this page.</p>`);
    const say = t => { document.querySelector('.fl-msg').textContent = t; };
    document.getElementById('fl-out').onclick = () => db.auth.signOut().then(() => location.reload());
    const sub = document.getElementById('fl-sub');
    if (sub) sub.onclick = () => goBilling('checkout', sub, say);
    if (billingFlag === 'cancel') dropFlag();
    if (paid) {
      // Stripe tells the database a moment after checkout; check a few times, then open the list.
      let tries = 0;
      const poll = async () => {
        tries++;
        const { data } = await db.rpc('my_workspace');
        if (data && data.has_access) { dropFlag(); location.reload(); return; }
        if (tries < 20) setTimeout(poll, 3000);
        else say('Your payment went through, but access isn\'t on yet. Reload this page in a minute. If it still isn\'t on, contact us and we\'ll fix it.');
      };
      setTimeout(poll, 2000);
    }
  }

  async function all(query) {
    const out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await query().range(from, from + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) return out;
    }
  }

  // States the app knows, in picker order. Leads are grouped by the county's state.
  const STATES = ['MS', 'GA'];
  const shortName = c => (c.name || c.id).replace(/ County$/i, '');
  const STAGE = { preforeclosure: 'pre', pre_foreclosure: 'pre', auction: 'auction', postponed: 'postponed', cancelled: 'cancelled', cured_sold: 'cured', reo: 'reo', sold: 'sold', absentee: 'absentee' };

  function toLead(r, counties) {
    const clerk = (r.source || '').startsWith('Harris County Clerk');
    const n = v => v == null ? null : Number(v);
    const c = counties[r.county_id] || { id: r.county_id, state: 'TX' };
    const st = c.state || 'TX';
    return {
      id: r.id, addr: r.address, city: `${r.city || ''}, ${st} ${r.zip || ''}`.trim(), town: r.city || '', zip: r.zip || '',
      cty: shortName(c), st, fips: c.fips || null,
      bd: n(r.beds), ba: n(r.baths), sf: r.sqft || 0, yr: r.year_built, occ: OCC[r.occupancy] || null,
      filed: r.filed_on || r.week_of || r.first_seen_on || String(r.created_at || '').slice(0, 10) || null, hasFiled: !!r.filed_on, fl: r.filed_on ? 'Filed' : 'Added', sale: r.sale_on, time: r.sale_time,
      // Stage from the feed; otherwise a notice of sale with a sale date means the lead is at Auction.
      stage: STAGE[r.stage] || (r.sale_on ? 'auction' : 'pre'),
      ntype: r.notice_type || null, venue: r.sale_venue || null,
      bid: n(r.original_loan), open: n(r.opening_bid), def: n(r.default_amount),
      bal: n(r.loan_balance), eq: n(r.est_equity), ltv: n(r.ltv),
      val: n(r.est_value), valSrc: r.est_value_source || null, nbhd: n(r.neighborhood_value),
      vacant: r.vacant == null ? null : !!r.vacant, absentee: r.absentee == null ? null : !!r.absentee, oos: r.out_of_state_owner == null ? null : !!r.out_of_state_owner,
      lender: r.lender || null,
      phones: (r.lead_phones || []).map(p => [p.phone, p.source_count, `${p.line_type ? (p.line_type === 'voip' ? 'VoIP' : p.line_type[0].toUpperCase() + p.line_type.slice(1)) : 'Phone'} · ${(p.sources || []).join(' + ')}${p.verified_at ? '' : ' · not verified'}`]),
      ref: r.source_ref, src: clerk ? 'clerk' : /listing/i.test(r.source || '') ? 'listing' : 'notice',
      srcName: (r.source || '').replace(' auction listing', ' listing'), url: r.source_url || r.notice_url,
      asof: r.data_as_of || r.created_at,
      parcel: r.apn || r.parcel_id, legal: r.legal_desc, mail: r.owner_mailing, lat: r.lat, lng: r.lng, approx: r.lat == null,
      notes: r.notes, dnc: !!r.do_not_call, nsrc: r.neighborhood_source,
      estBal: n(r.est_balance), estBalNote: r.est_balance_note || null, arv: n(r.arv), arvSrc: r.arv_source || null, vacSrc: r.vacant_source || null,
      added: r.created_at || null, firstSeen: r.first_seen_on || null, statusAt: r.status_updated_at || null, addedBy: r.added_by || null, review: r.match_status === 'needs_review',
      flood: r.flood_risk || null, floodZone: r.flood_zone || null, floodNear: !!r.flood_high_nearby, stageRaw: r.stage || null, loanDate: r.original_loan_date || null, photo: r.photo_url || null,
      ptype: r.property_type || null, lot: r.lot_sqft || null, lastSale: r.last_sale_on || null, taxVal: n(r.assessed_value), listPrice: n(r.list_price)
    };
  }

  function toCounty(c) {
    const n = v => v == null ? null : Number(v);
    return { id: c.id, fips: c.fips || null, name: shortName(c), st: c.state, status: c.status || null, note: c.status_note || null,
      srcName: c.source_name || null, srcUrl: c.source_url || null, asof: c.data_as_of || null,
      venue: c.sale_venue || null, rule: c.sale_rule || null, seat: c.county_seat || null,
      court: c.courthouse_lat != null && c.courthouse_lng != null ? [n(c.courthouse_lat), n(c.courthouse_lng)] : null };
  }

  // Saved lists are shared with the team.
  function listsApi(teamId, userId) {
    const row = l => ({ id: l.id, name: l.name, filters: l.filters, shape: l.shape || null, lead_ids: l.ids || [], seen_ids: l.seen || [] });
    const back = r => ({ id: r.id, name: r.name, filters: r.filters || {}, shape: r.shape, ids: r.lead_ids || [], seen: r.seen_ids || [], created: r.created_at });
    return {
      async load() {
        const { data, error } = await db.from('saved_lists').select('*').eq('team_id', teamId).order('created_at', { ascending: false });
        if (error) { console.warn('Could not load saved lists', error); return []; }
        return data.map(back);
      },
      async save(l) {
        const r = { ...row(l), team_id: teamId, created_by: userId, updated_at: new Date().toISOString() };
        if (!r.id) delete r.id;
        const { data, error } = await db.from('saved_lists').upsert(r).select().single();
        if (error) throw error;
        return back(data);
      },
      async remove(id) { const { error } = await db.from('saved_lists').delete().eq('id', id); if (error) throw error; }
    };
  }

  // Daily alerts: each person's own settings. Off until they turn them on.
  function alertsApi(user) {
    const back = r => ({ email: !!(r && r.email), sms: !!(r && r.sms && r.sms_consent_at), phone: (r && r.phone) || '', counties: (r && r.counties) || [],
      lead_types: (r && r.lead_types) || ['foreclosure', 'probate'], consent: (r && r.sms_consent_at) || null, address: user.email });
    return {
      async load() {
        const { data, error } = await db.from('alerts').select('*').eq('user_id', user.id).maybeSingle();
        if (error) throw error;
        return back(data);
      },
      async save(want, had) {
        // Keep the date the person agreed to texts. A new number needs a new yes.
        const agreed = !want.sms ? null : had.sms && had.phone === want.phone && had.consent ? had.consent : new Date().toISOString();
        const row = { user_id: user.id, email: want.email, sms: want.sms, phone: want.phone || null, counties: want.counties, lead_types: want.lead_types,
          sms_consent_at: agreed, updated_at: new Date().toISOString() };
        const { data, error } = await db.from('alerts').upsert(row, { onConflict: 'user_id' }).select().single();
        if (error) throw error;
        return back(data);
      }
    };
  }

  // Call notes are shared with the team: called, outcome, note and who it's assigned to.
  const pushed = {};
  const pick = s => JSON.stringify({ c: !!s.called, o: s.outcome || null, n: s.note || null, w: s.who || null });
  const EMPTY = pick({});
  let syncT = null;
  function startSync(teamId) {
    window.FL_SYNC = state => {
      clearTimeout(syncT);
      syncT = setTimeout(async () => {
        const rows = [];
        for (const [id, s] of Object.entries(state)) {
          if (!/^[0-9a-f-]{36}$/.test(id) || (pushed[id] ?? EMPTY) === pick(s)) continue;
          rows.push({ lead_id: id, team_id: teamId, called: !!s.called, outcome: s.outcome || null, note: s.note || null,
                      assigned_to: s.who || null, updated_at: new Date().toISOString() });
        }
        if (!rows.length) return;
        const { error } = await db.from('lead_activity').upsert(rows, { onConflict: 'lead_id,team_id' });
        if (error) console.warn('Could not save call notes', error);
        else rows.forEach(r => { pushed[r.lead_id] = pick(window.FL_APP.state()[r.lead_id] || {}); });
      }, 500);
    };
  }

  function applyActivity(rows, state) {
    let changed = false;
    for (const a of rows) {
      const s = state[a.lead_id] || (state[a.lead_id] = {});
      if (pushed[a.lead_id] === pick(s) || pushed[a.lead_id] === undefined) {
        const before = pick(s);
        s.called = a.called; s.outcome = a.outcome; s.note = a.note; s.who = a.assigned_to || undefined;
        pushed[a.lead_id] = pick(s);
        if (pick(s) !== before) changed = true;
      }
    }
    return changed;
  }

  let started = false;
  async function start(session) {
    if (started) return; started = true;
    show('<p class="fl-msg">Loading this week\'s leads…</p>');
    const { data: ws, error: wsErr } = await db.rpc('my_workspace');
    if (wsErr) { show(`<p class="fl-msg">Could not load your account: ${esc(wsErr.message)}</p>`); return; }
    if (!ws.has_access) { noAccess(session.user.email); startBoard(); return; }

    const today = new Date(); const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const monday = new Date(t0); monday.setDate(t0.getDate() - ((t0.getDay() + 6) % 7));
    const nextMon = new Date(monday); nextMon.setDate(monday.getDate() + 7);
    // Leads with a sale from today on, or no sale date yet. Fetched again on a timer so new leads and changed dates show up.
    const fetchLeads = () => {
      const d = new Date(); const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      return all(() => db.from('leads').select('*,lead_phones(phone,line_type,source_count,sources,verified_at)').or('sale_on.gte.' + iso(day) + ',sale_on.is.null').order('sale_on', { nullsFirst: false }).order('address'));
    };
    const [{ data: cs }, leads, acts] = await Promise.all([
      db.from('counties').select('*').order('state').order('name'),
      fetchLeads(),
      all(() => db.from('lead_activity').select('lead_id,called,outcome,note,assigned_to').eq('team_id', ws.team_id))
    ]);
    const counties = Object.fromEntries((cs || []).map(c => [c.id, c]));
    const group = rows => {
      const byState = Object.fromEntries(STATES.map(k => [k, []]));
      for (const r of rows) {
        const st = (counties[r.county_id] || {}).state;
        if (!STATES.includes(st)) continue; // Mississippi and Georgia only
        byState[st].push(toLead(r, counties));
      }
      return byState;
    };
    const owners = rows => Object.fromEntries(rows.map(r => [r.id, r.owner_name || 'Owner of record']));
    let leadsSeen = JSON.stringify(leads);
    window.__LEADS = group(leads);
    window.__COUNTIES = (cs || []).filter(c => STATES.includes(c.state)).map(toCounty);
    window.FL_START_MARKET = 'ALL';
    window.FL_LISTS = listsApi(ws.team_id, session.user.id);
    window.FL_ALERTS = alertsApi(session.user);
    if (ws.is_staff) {
      // Staff can add leads found by hand and update a lead's status. The database checks staff rights again.
      const rpc = async (fn, args) => { const { data, error } = await db.rpc(fn, args); if (error) throw error; return data; };
      window.FL_ADMIN = {
        add: p => rpc('staff_add_lead', { p }),
        update: (id, p) => rpc('staff_update_lead', { p_id: id, p }),
        // Notices that came in without a street address (lot and subdivision only), for staff to look up.
        async inbox() {
          const { data, error } = await db.from('notice_inbox').select('id,county_id,source_url,notice_type,address,city,zip,sale_on,sale_time,sale_venue,lender,published_on,raw,status').eq('status', 'new').order('sale_on', { nullsFirst: false });
          if (error) throw error;
          return data || [];
        },
        async setInbox(id, status, leadId) {
          const row = { status, reviewed_by: session.user.id, reviewed_at: new Date().toISOString() };
          if (leadId) row.lead_id = leadId;
          const { error } = await db.from('notice_inbox').update(row).eq('id', id);
          if (error) throw error;
        },
        // Every account, for the Customers panel. Turning access on here is for people who paid another way, testers and friends.
        accounts: () => rpc('staff_list_accounts'),
        setAccess: (user, on, note) => rpc('staff_set_access', { p_user: user, p_on: on, p_note: note || null }),
        async fetchOne(id) {
          const { data, error } = await db.from('leads').select('*,lead_phones(phone,line_type,source_count,sources,verified_at)').eq('id', id).single();
          if (error) throw error;
          return { lead: toLead(data, counties), owner: data.owner_name || 'Owner of record' };
        }
      };
    }
    if (billingFlag === 'success') { dropFlag(); setTimeout(() => window.toast && window.toast('Payment received. Welcome to FlipList!'), 1500); }
    db.rpc('my_billing').then(({ data }) => { window.FL_BILLING = data || {}; if (window.FL_RENDER_NAV) window.FL_RENDER_NAV(); }).catch(() => {});
    window.__OWNERS = owners(leads);
    window.FL_TEAM = (ws.members || []).map((m, i) => ({ id: m.id, name: m.name, role: m.role === 'owner' ? 'Owner' : 'Caller', col: COLORS[i % COLORS.length] }));
    window.FL_WEEK = md(monday);
    window.FL_UPDATED = today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    window.FL_TILES = cfg.tiles;
    let local = {};
    try { local = JSON.parse(localStorage.getItem('fliplist:live-state') || '{}'); } catch (e) { /* private window */ }
    const state = {};
    for (const [id, s] of Object.entries(local)) if (s && s.phones) state[id] = { phones: s.phones };  // phones you added stay on this device
    applyActivity(acts, state);
    window.FL_STATE = state;
    startSync(ws.team_id);

    document.querySelectorAll('.next b').forEach(b => b.textContent = nextMon.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    document.querySelectorAll('.sample').forEach(b => { b.textContent = 'Live'; b.title = 'Leads load from the FlipList database'; });
    const acct = document.createElement('button');
    acct.className = 'fl-acct'; acct.type = 'button'; acct.textContent = 'Sign out';
    acct.title = 'Signed in as ' + session.user.email;
    acct.onclick = () => db.auth.signOut().then(() => location.reload());
    document.querySelector('.side')?.appendChild(acct);
    const pw = document.createElement('button');
    pw.className = 'fl-acct'; pw.type = 'button'; pw.textContent = 'Change password';
    pw.onclick = changePassword;
    document.querySelector('.side')?.appendChild(pw);

    const s = document.createElement('script'); s.src = 'app.js?v=' + (window.FLIPLIST_VERSION || '1');
    s.onload = () => {
      gate.hidden = true;
      // Pick up teammates' notes when you come back to the tab, and every two minutes.
      const refresh = async () => {
        const { data } = await db.from('lead_activity').select('lead_id,called,outcome,note,assigned_to').eq('team_id', ws.team_id);
        if (data && applyActivity(data, window.FL_APP.state())) window.FL_APP.go();
      };
      addEventListener('focus', refresh); setInterval(refresh, 120000);
      // New leads, filled-in values and changed sale dates: check every three minutes and when you come back to the tab.
      let busy = false;
      const reloadLeads = async () => {
        if (busy || document.hidden || !window.FL_REPLACE) return;
        busy = true;
        try {
          const rows = await fetchLeads();
          const seen = JSON.stringify(rows);
          if (seen !== leadsSeen) { leadsSeen = seen; window.FL_REPLACE(group(rows), owners(rows)); }
        } catch (e) { console.warn('Could not refresh leads', e); }
        busy = false;
      };
      addEventListener('focus', reloadLeads); setInterval(reloadLeads, 180000);
    };
    document.body.appendChild(s);
  }

  db.auth.getSession().then(({ data }) => { if (data.session) start(data.session); else { if (location.hash === '#signup') signUpForm(); else signInForm(); startBoard(); } });
  db.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' && session) start(session); });
})();
