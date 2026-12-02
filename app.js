(function(){
const $=s=>document.querySelector(s);
const fmt=n=>n==null||isNaN(n)?'—':(n<0?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const k=n=>n==null||isNaN(n)?'—':(n<0?'−':'')+'$'+(Math.abs(n)>=1e6?(Math.abs(n)/1e6).toFixed(2)+'M':Math.round(Math.abs(n)/1000)+'K');
const store={get(key,d){try{const v=localStorage.getItem('fliplist:'+key);return v?JSON.parse(v):d}catch(e){return d}},set(key,v){try{localStorage.setItem('fliplist:'+key,JSON.stringify(v))}catch(e){}}};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const TODAY=(()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate())})(),dayMs=864e5;
const d=s=>{const [y,m,dd]=s.split('-').map(Number);return new Date(y,m-1,dd)};
const daysTo=s=>Math.round((d(s)-TODAY)/dayMs);
const short=s=>d(s).toLocaleDateString('en-US',{month:'short',day:'numeric'});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const LEADS=window.__LEADS,OWNERS=window.__OWNERS;
const OUTCOMES=[['noanswer','No answer'],['hungup','Hung up'],['callback','Call back'],['notinterested','Not interested'],['interested','Interested'],['meeting','Meeting set']];
const outLabel=Object.fromEntries(OUTCOMES);
const COUNTY={harris:'Houston metro, TX',ms:'Mississippi',fulton:'Fulton County, GA'};
LEADS.ms=LEADS.ms||[];
const ALL=Object.values(LEADS).flat();
const byId=id=>ALL.find(l=>l.id===id);

let state=window.FL_STATE||store.get('live-state',{});
const S=id=>state[id]||(state[id]={});
const save=()=>{store.set('live-state',state);window.FL_SYNC&&window.FL_SYNC(state)};

/* ---------- Photo store (IndexedDB, per viewer) ---------- */
const photos={};let idb=null;
function idbOpen(){return new Promise(res=>{try{const r=indexedDB.open('fliplist',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>{idb=r.result;res()};r.onerror=()=>res()}catch(e){res()}})}
function idbLoadAll(){return new Promise(res=>{if(!idb)return res();try{const tx=idb.transaction('photos','readonly'),st=tx.objectStore('photos'),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){photos[c.key]=c.value;c.continue()}else res()};rq.onerror=()=>res()}catch(e){res()}})}
function idbPut(key,val){try{if(!idb)return;const tx=idb.transaction('photos','readwrite');val==null?tx.objectStore('photos').delete(key):tx.objectStore('photos').put(val,key)}catch(e){}}
function setPhotos(key,arr){photos[key]=arr;idbPut(key,arr)}
function shrink(file,max=1400){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.84))};im.onerror=rej;im.src=fr.result};fr.onerror=rej;fr.readAsDataURL(file)})}

/* ---------- Illustrated house "photos" (placeholders until real photos are added) ---------- */
let uid=0;
function rng(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function house(seed,mode='normal'){
  const r=rng(seed),id='g'+(++uid),pick=a=>a[Math.floor(r()*a.length)];
  const before=mode==='before',after=mode==='after';
  const skies=[['#FBCBB5','#FDF3EC'],['#BFE7E1','#F3FAF8'],['#EBD9D5','#FBF4F1'],['#9FD8E3','#EAF7F5']];
  let sky=pick(skies),body=pick(['#F3E1D8','#DDF0EB','#FBE3D3','#E6EEF1','#F6EDE4']),roof=pick(['#0E697C','#1F2D44','#B5603A','#2F4F5F','#7A4E3A']),door=pick(['#F9A778','#0E697C','#00B69D','#C0607A','#1F2D44']),lawn='#9ED8C6',lawn2='#7CC9B3',leaf='#00B69D',leaf2='#0E9C86',win='#BFE6EE';
  if(before){sky=['#D9D4CF','#EEEAE6'];body='#CFC6BE';roof='#6E6A66';door='#8B7F74';lawn='#C8C29A';lawn2='#B5AE86';leaf='#9C9A72';leaf2='#86845F';win='#9FA7A8'}
  const W=400,H=250,yB=200,w=150+r()*70,stories=r()>.55?2:1,h=stories===2?108:74,x0=200-w/2+(r()-.5)*36-(stories===1&&r()>.4?30:0);
  const garage=stories===1&&x0<175;const gable=r()>.45;
  let s=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>`;
  s+=`<rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  {const sx=60+r()*280,sy=40+r()*20,sr=20+r()*10;if(!before)s+=`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#F9A778" opacity=".55"/>`}
  s+=`<path d="M0 ${yB-18} Q 90 ${yB-48} 180 ${yB-22} T 400 ${yB-30} V ${yB} H0Z" fill="${before?'#BDB8B0':'#0E697C'}" opacity=".13"/>`;
  s+=`<rect y="${yB}" width="${W}" height="${H-yB}" fill="${lawn}"/><rect y="${yB}" width="${W}" height="6" fill="${lawn2}"/>`;
  const dx=x0+w*.5-12;
  s+=`<path d="M${dx-4} ${H} L${dx+4} ${yB} H${dx+28} L${dx+36} ${H}Z" fill="${before?'#B9B2A6':'#EBD9D5'}"/>`;
  if(garage){const gx=x0+w,gw=74;s+=`<rect x="${gx}" y="${yB-56}" width="${gw}" height="56" fill="${body}" stroke="rgba(31,45,68,.08)"/><path d="M${gx-4} ${yB-56} L${gx+gw/2} ${yB-80} L${gx+gw+6} ${yB-56}Z" fill="${roof}"/><rect x="${gx+10}" y="${yB-42}" width="${gw-20}" height="42" fill="${before?'#A9A39B':'#FFFDFB'}" opacity=".9"/>`;for(let i=1;i<4;i++)s+=`<rect x="${gx+10}" y="${yB-42+i*10.5}" width="${gw-20}" height="1.5" fill="rgba(31,45,68,.15)"/>`;s+=`<path d="M${gx+4} ${H} L${gx+10} ${yB} H${gx+gw-10} L${gx+gw+2} ${H}Z" fill="${before?'#B9B2A6':'#EBD9D5'}" opacity=".8"/>`}
  s+=`<rect x="${x0}" y="${yB-h}" width="${w}" height="${h}" fill="${body}"/>`;
  if(r()>.5)s+=`<rect x="${x0+w*.72}" y="${yB-h-60}" width="16" height="40" fill="${roof}" opacity=".85"/>`;
  s+=gable?`<path d="M${x0-14} ${yB-h} L${x0+w/2} ${yB-h-58} L${x0+w+14} ${yB-h}Z" fill="${roof}"/>`:`<path d="M${x0-14} ${yB-h} L${x0+34} ${yB-h-44} L${x0+w-34} ${yB-h-44} L${x0+w+14} ${yB-h}Z" fill="${roof}"/>`;
  s+=`<rect x="${x0-14}" y="${yB-h}" width="${w+28}" height="5" fill="rgba(31,45,68,.18)"/>`;
  const winAt=(x,y,boarded)=>boarded?`<rect x="${x}" y="${y}" width="28" height="24" rx="2" fill="#9A8574"/><rect x="${x-2}" y="${y+6}" width="32" height="4" fill="#7E6A5A" transform="rotate(-12 ${x+14} ${y+8})"/><rect x="${x-2}" y="${y+14}" width="32" height="4" fill="#7E6A5A" transform="rotate(10 ${x+14} ${y+16})"/>`:`<rect x="${x}" y="${y}" width="28" height="24" rx="2" fill="${win}" stroke="#FFFDFB" stroke-width="3"/><rect x="${x+13}" y="${y}" width="2" height="24" fill="#FFFDFB"/>${after?`<rect x="${x-2}" y="${y+24}" width="32" height="5" rx="2" fill="#F9A778"/>`:''}`;
  s+=winAt(x0+w*.14,yB-58,before&&r()>.3)+winAt(x0+w*.86-28,yB-58,false);
  if(stories===2){s+=winAt(x0+w*.14,yB-100,false)+winAt(x0+w*.5-14,yB-100,before)+winAt(x0+w*.86-28,yB-100,false)}
  s+=`<rect x="${dx}" y="${yB-40}" width="24" height="40" rx="2" fill="${door}"/><circle cx="${dx+19}" cy="${yB-20}" r="1.8" fill="#FFFDFB"/>`;
  const tx=r()>.5?Math.max(18,x0-48):Math.min(W-40,x0+w+(garage?92:30));
  s+=`<rect x="${tx+12}" y="${yB-46}" width="7" height="46" fill="#7A5A44"/><circle cx="${tx+16}" cy="${yB-62}" r="26" fill="${leaf}" opacity=".9"/><circle cx="${tx+2}" cy="${yB-48}" r="16" fill="${leaf2}"/><circle cx="${tx+32}" cy="${yB-46}" r="17" fill="${leaf2}" opacity=".95"/>`;
  s+=`<ellipse cx="${x0+18}" cy="${yB+2}" rx="20" ry="9" fill="${leaf2}"/><ellipse cx="${x0+w-18}" cy="${yB+2}" rx="20" ry="9" fill="${leaf2}"/>`;
  if(after){for(let i=0;i<9;i++)s+=`<circle cx="${x0+4+r()*36}" cy="${yB-2+r()*6}" r="2.6" fill="${i%2?'#F9A778':'#FBCBB5'}"/>`;s+=`<rect x="${W-70}" y="${yB-30}" width="4" height="44" fill="#1F2D44"/><rect x="${W-96}" y="${yB-34}" width="56" height="22" rx="3" fill="#F9A778"/><text x="${W-68}" y="${yB-18}" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="800" font-size="12" fill="#3A1A06">SOLD</text>`}
  if(before)s+=`<rect x="${W-80}" y="${yB-24}" width="3" height="36" fill="#6E6A66"/><rect x="${W-100}" y="${yB-30}" width="44" height="18" rx="2" fill="#E8E2DA"/><text x="${W-78}" y="${yB-17}" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="8" fill="#6E6A66">NOTICE</text>`;
  return s+`</svg>`;
}
const media=(src,seed,mode)=>src?`<img src="${src}" alt="" loading="lazy">`:house(seed,mode);

/* ---------- Icons ---------- */
const sv=(p,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I={
 check:sv('<path d="M5 12l5 5L20 7"/>',3.2),ok:sv('<path d="M5 12l5 5L20 7"/>',2.4),
 spin:'<svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9"/></svg>',
 copy:sv('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>'),down:sv('<path d="M6 9l6 6 6-6"/>',2.2),
 all:sv('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),todo:sv('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
 hot:sv('<path d="M12 21s-7-4.4-9.3-9A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 9.3 6c-2.3 4.6-9.3 9-9.3 9z"/>'),meet:sv('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),
 calc:sv('<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18h.01M12 18h.01"/>'),
 cam:sv('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>'),
 up:sv('<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',2.2),x:sv('<path d="M6 6l12 12M18 6L6 18"/>',2.4),
 l:sv('<path d="M15 6l-6 6 6 6"/>',2.4),r:sv('<path d="M9 6l6 6-6 6"/>',2.4),clock:sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
 wave:sv('<path d="M2 12c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1"/><path d="M2 17c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1"/>'),
 tUp:sv('<path d="M7 14l5-5 5 5"/>',2.6),tDn:sv('<path d="M7 10l5 5 5-5"/>',2.6),warn:sv('<path d="M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6A2 2 0 0 0 22 18L13.7 3.9a2 2 0 0 0-3.4 0z"/>')
 ,map:sv('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),pulse:sv('<path d="M3 17l5-5 4 4 8-8"/><path d="M14 8h6v6"/>'),estate:sv('<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>'),
 star:sv('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),team:sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 4.8"/>'),
 bell:sv('<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),more:sv('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',2.4),
 spark:sv('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),mic:sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
 route:sv('<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H17a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h8.5"/>'),seat:sv('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')
};
const VIEWS=[['all','All leads',I.all],['todo','To call',I.todo],['hot','Interested',I.hot],['meeting','Meetings',I.meet]];

/* ---------- Leads ---------- */
let q='';
let county=window.FL_START_MARKET||'harris',filters={cty:'',filed:9999,days:14,spread:1},view='all',sortBy='score',layout=store.get('layout','grid');
const isHot=l=>['interested','meeting'].includes(S(l.id).outcome);
const occTxt=l=>l.occ==='Absentee'?'Absentee owner':l.occ==='Occupied'?'Owner lives there':l.occ||'Occupancy not checked';
const nv=v=>v==null?'—':v;
const bdba=l=>l.bd==null&&l.ba==null?'Beds/baths not listed':`${nv(l.bd)} bd · ${nv(l.ba)} ba`;
const spreadOf=l=>l.bid==null?null:l.val-l.bid-50000;
const priceOf=l=>l.bid??l.val;
const gapOf=l=>l.nbhd==null||priceOf(l)==null?null:l.nbhd-priceOf(l);
const gapPct=l=>gapOf(l)==null?null:gapOf(l)/l.nbhd;
const gapTxt=g=>g==null?'—':g<0?k(-g)+' over':k(g);
const gapLine=l=>{const g=gapOf(l);const src=l.nsrc?`<span class="src">Area value: ${esc(l.nsrc)}${/Zillow/.test(l.nsrc)?'. Data provided by Zillow Group.':''}</span>`:'';return `<p class="gapline${g!=null&&g>0?' good':''}">${g==null?(l.nbhd==null?'No area value yet for this address.':'No value for this house yet, so the gap is unknown. Compare the auction price with the area value.'):g>0?`<b>${k(g)} below the area value</b> (${Math.round(g/l.nbhd*100)}% under). Based on the ${l.bid!=null?'original loan':'county value'}.`:`<b>${k(-g)} above the area value.</b> Little room for a flip.`}${src}</p>`};
const daysCls=n=>n>=20?'go':n>=14?'warn':'stop';
function score(l){const g=gapPct(l);const gs=g==null?.15:Math.max(0,Math.min(1,g/.6));const n=daysTo(l.sale);const ph=Math.max(0,...allPhones(l).map(p=>p[1]))/3;return Math.round(gs*50+Math.min(1,n/35)*20+ph*20+(l.occ==='Absentee'?10:l.occ==='Occupied'?5:0))}
const scoreCol=s=>s>=70?'var(--sea)':s>=50?'var(--coral)':'#C9B7B1';
function filtered(){return LEADS[county].filter(l=>{const age=Math.round((TODAY-d(l.filed))/dayMs);return (!filters.cty||l.cty===filters.cty)&&age<=filters.filed&&(filters.days===0||daysTo(l.sale)>=filters.days)&&(filters.spread===0||(filters.spread===1?(gapOf(l)==null||gapOf(l)>0):(gapOf(l)!=null&&gapOf(l)>=filters.spread)))})}
const inView=l=>view==='all'||(view==='todo'&&!S(l.id).called)||(view==='hot'&&isHot(l))||(view==='meeting'&&S(l.id).outcome==='meeting');
const cover=l=>{const p=photos[l.id];return p&&p.length?p[0]:null};

function renderNav(all){
  all=all||filtered();
  const c={all:all.length,todo:all.filter(l=>!S(l.id).called).length,hot:all.filter(isHot).length,meeting:all.filter(l=>S(l.id).outcome==='meeting').length};
  const cur=route(),a=(v,lab,ic,extra='')=>`<a class="nav-btn" href="#${v}" aria-current="${cur===v}">${ic}<span>${lab}</span>${extra}</a>`;
  const EX=[['map','Map and drive route',I.map],['pulse','Market pulse',I.pulse],['probate','Probate leads',I.estate,'<span class="new">Add-on</span>']];
  const TL=[['calc','Flip Calculator',I.calc],['portfolio','Flip portfolio',I.star],['team','Team',I.team],['alerts','Alerts',I.bell]];
  const week=VIEWS.map(([v,lab,ic])=>a(v,lab,ic,`<span class="ct">${c[v]}</span>`)).join('');
  const ex=EX.map(x=>a(...x)).join(''),tl=TL.map(x=>a(...x)).join('');
  $('#side-all').innerHTML=`<p class="navlabel">This week</p><div class="navgrp">${week}</div><p class="navlabel" style="margin-top:14px">Explore</p><div class="navgrp">${ex}</div><p class="navlabel" style="margin-top:14px">Tools</p><div class="navgrp">${tl}</div>`;
  const inMore=!['all','map','calc','alerts'].includes(cur);
  $('#tabs').innerHTML=a('all','Leads',I.all,`<span class="ct">${c.all}</span>`)+a('map','Map',I.map)+a('calc','Calculator',I.calc)+a('alerts','Alerts',I.bell)+`<button class="nav-btn" id="more-btn" aria-current="${inMore}">${I.more}<span>More</span></button>`;
  $('#more').innerHTML=`<span class="grab"></span><p class="navlabel">This week</p>${week}<p class="navlabel">Explore</p>${ex}<p class="navlabel">Tools</p>${tl}`;
  return c;
}
const counted={};
function countUp(el,to,key,fmtFn=v=>Math.round(v)){const from=counted[key]??0;counted[key]=to;if(reduce||from===to){el.textContent=fmtFn(to);return}const t0=performance.now(),dur=700;(function f(t){const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=fmtFn(from+(to-from)*e);if(p<1)requestAnimationFrame(f)})(t0)}
function renderHeader(all,c){
  $('#syncrow').innerHTML=`<span class="glass-chip"><span class="live"></span>${ALL.length} real leads: county foreclosure notices and auction listings · Updated ${window.FL_UPDATED||'Tue, Dec 1'}</span><span class="glass-chip" data-tip="<b>County seats</b><br>Only 10 subscribers per county, so the same owners don't get called by everyone.">${I.seat}Your seat: ${SEATS[county][0]} of ${SEATS[county][1]} taken</span>`;
  const called=all.length-c.todo,pct=all.length?called/all.length:0;
  const dates=[...new Set(all.map(l=>l.sale))].sort();
  $('#h-county').textContent=(filters.cty?filters.cty+' County, '+((LEADS[county].find(l=>l.cty===filters.cty)||{}).st||'TX'):COUNTY[county])+' · Week of '+(window.FL_WEEK||'Nov 30');
  $('#h-title').innerHTML=c.todo?`<b id="hc">${c.todo}</b> ${c.todo===1?'owner':'owners'} left to call`:'Every owner on this list has been called';
  $('#h-sub').textContent=all.length?`${all.length} pre-foreclosures ${dates.length>1?`with sales from ${short(dates[0])} to ${short(dates[dates.length-1])}`:`selling at auction ${short(dates[0])}`}, each at least ${filters.days||0} days out${filters.spread?', priced below their area value':''}.${filters.spread===1&&all.some(l=>gapOf(l)==null)?` ${all.filter(l=>gapOf(l)==null).length} still need a house value.`:''}`:'No leads match these filters yet.';
  const R=17,C=2*Math.PI*R;
  $('#stats').innerHTML=`<div class="stat ring"><svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="${R}" stroke="var(--blush)"/><circle cx="23" cy="23" r="${R}" stroke="var(--sea)" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}" style="transition:stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)"/></svg><div><span class="k">Called</span><div class="v"><span id="sc1">0</span><small> / ${all.length}</small></div></div></div><div class="stat"><span class="k">Interested</span><div class="v" id="sc2">0</div></div><div class="stat"><span class="k">Meetings</span><div class="v" id="sc3">0</div></div>`;
  countUp($('#sc1'),called,'c');countUp($('#sc2'),c.hot,'h');countUp($('#sc3'),c.meeting,'m');
}
function card(l,i){
  const st=S(l.id),n=daysTo(l.sale),sp=spreadOf(l),gp=gapOf(l),sc=score(l),max=Math.max(...LEADS[county].map(spreadOf),1),R=20,C=2*Math.PI*R,np=(photos[l.id]||[]).length;
  return `<article class="card${st.called?' called':''}" style="--i:${i}" data-id="${l.id}" tabindex="0" aria-label="${esc(l.addr)}, sale in ${n} days, deal score ${sc}">
   <div class="ph">${media(cover(l),l.id)}
     <span class="tl pill ${daysCls(n)}">${I.clock}${n} days · ${short(l.sale)}</span>
     <span class="tr"><button class="pill cam" data-upload="${l.id}" aria-label="Add photos of ${esc(l.addr)}">${I.cam}${np?np:'Add'}</button></span>
     <span class="bl">${avatarOf(l)}</span><span class="br score" data-tip="<b>Deal score ${sc}</b><br>Spread, time left, phone match and occupancy, rolled into one number."><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="${R}" fill="none" stroke="var(--blush)" stroke-width="5"/><circle cx="24" cy="24" r="${R}" fill="none" stroke="${scoreCol(sc)}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-sc/100)}"/></svg><b>${sc}</b></span>
   </div>
   <div class="cbody">
     <div><h3>${esc(l.addr)}</h3><p class="meta">${l.city} · ${esc(l.cty)} County · ${bdba(l)} · ${l.sf.toLocaleString()} sq ft · ${occTxt(l)}</p></div>
     <div class="trio"><div><div class="k">Area value</div><div class="v">${k(l.nbhd)}</div></div><div><div class="k">${l.bid!=null?'Loan':'This house'}</div><div class="v">${k(priceOf(l))}</div></div><div><div class="k">Below area</div><div class="v" style="color:${gp==null?'var(--muted)':gp>0?'var(--sea-ink)':'var(--stop)'}">${gapTxt(gp)}</div></div></div>
     <div class="spread-track" title="How far below the area value"><i style="width:${Math.min(100,Math.max(0,gapPct(l)||0)/.6*100)}%"></i></div>
     <div class="cfoot"><span class="status ${st.outcome?'s-'+st.outcome:''}">${l.dnc&&!st.outcome?'Do not call':st.outcome?outLabel[st.outcome]:'Not called'}</span>
       <button class="b3 sm callbtn ${st.called?'':'ghost'}" data-check="${l.id}" aria-pressed="${!!st.called}">${st.called?I.ok+'Called':I.todo+'Mark called'}</button></div>
   </div><span class="shine" aria-hidden="true"></span></article>`;
}
function row(l){
  const st=S(l.id),n=daysTo(l.sale),sp=spreadOf(l);
  return `<div class="lrow${st.called?' called':''}" tabindex="0" data-id="${l.id}" aria-label="${esc(l.addr)}, sale in ${n} days">
    <button class="check" role="checkbox" aria-checked="${!!st.called}" aria-label="Mark ${esc(l.addr)} as called" data-check="${l.id}"><span>${I.check}</span></button>
    <span class="thumb">${media(cover(l),l.id)}</span>
    <div class="addr"><b>${esc(l.addr)}</b><small>${l.city} · ${bdba(l)} · ${occTxt(l)}</small></div>
    <span class="pill ${daysCls(n)}">${n}d</span>
    <div class="num">${fmt(l.nbhd)}<small>Area value</small></div>
    <div class="num">${fmt(priceOf(l))}<small>${l.bid!=null?'Loan':'This house'}</small></div>
    <div class="num lsp" style="color:${gapOf(l)==null?'var(--muted)':gapOf(l)>0?'var(--sea-ink)':'var(--stop)'};font-weight:600">${gapTxt(gapOf(l))}<small>Below area value</small></div>
    <span class="status ${st.outcome?'s-'+st.outcome:''}">${l.dnc&&!st.outcome?'Do not call':st.outcome?outLabel[st.outcome]:'Not called'}</span></div>`;
}
function renderLeads(){
  const all=filtered(),c=renderNav(all);renderHeader(all,c);
  const items=all.filter(inView).filter(l=>!q||(l.addr+' '+l.city).toLowerCase().includes(q)).sort((a,b)=>sortBy==='days'?daysTo(a.sale)-daysTo(b.sale):sortBy==='bid'?(a.bid??1e12)-(b.bid??1e12):sortBy==='spread'?(gapOf(b)??-1e12)-(gapOf(a)??-1e12):score(b)-score(a));
  $('#view-title').textContent=VIEWS.find(v=>v[0]===view)[1];
  $('#lay-grid').setAttribute('aria-pressed',layout==='grid');$('#lay-list').setAttribute('aria-pressed',layout==='list');
  let h;
  if(!items.length){const msg=q?`No lead on this week's list matches "${esc(q)}". In the live app you can look up any address in county records.`:{todo:'You called every owner on this list. A new list lands Monday.',hot:'No interested owners yet. When a call goes well, mark it Interested and it shows up here.',meeting:'No meetings yet. Mark a call as Meeting set to see it here.',all:'Nothing matches. Try a longer filing window or show all sale dates.'}[view];h=`<div class="empty">${I.wave}<p>${msg}</p></div>`}
  else h=layout==='grid'?`<div class="gallery">${items.map(card).join('')}</div>`:`<div class="list">${items.map(row).join('')}</div>`;
  $('#leads').innerHTML=h;
}
$('#lay-grid').addEventListener('click',()=>{layout='grid';store.set('layout',layout);renderLeads()});
$('#lay-list').addEventListener('click',()=>{layout='list';store.set('layout',layout);renderLeads()});
$('#q-search').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();renderLeads()});
$('#sort').addEventListener('change',e=>{sortBy=e.target.value;renderLeads()});
let uploadFor=null;
$('#leads').addEventListener('click',e=>{
  const u=e.target.closest('[data-upload]');if(u){e.stopPropagation();uploadFor=u.dataset.upload;$('#up-lead').click();return}
  const c=e.target.closest('[data-check]');
  if(c){e.stopPropagation();const s=S(c.dataset.check);s.called=!s.called;save();renderLeads();toast(s.called?'Checked off':'Back on the list');if(s.called)burst(e.clientX,e.clientY,18);return}
  const r=e.target.closest('[data-id]');if(r)openLead(r.dataset.id);
});
$('#leads').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-id]')){e.preventDefault();openLead(e.target.dataset.id)}});
if(fine&&!reduce){
  $('#leads').addEventListener('pointermove',e=>{const c=e.target.closest('.card');if(!c)return;const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;c.style.transform=`translateY(-6px) rotateX(${(.5-y)*7}deg) rotateY(${(x-.5)*9}deg)`;c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%')});
  $('#leads').addEventListener('pointerout',e=>{const c=e.target.closest('.card');if(c&&!c.contains(e.relatedTarget))c.style.transform=''});
}
$('#up-lead').addEventListener('change',async e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length||!uploadFor)return;
  toast('Adding '+files.length+' photo'+(files.length>1?'s':'')+'…');
  try{const urls=await Promise.all(files.map(f=>shrink(f)));setPhotos(uploadFor,[...(photos[uploadFor]||[]),...urls]);toast('Photos added');burst(innerWidth/2,innerHeight/2,30);
    if(current&&current.id===uploadFor){gi=(photos[uploadFor].length-urls.length);paintDrawer()}renderLeads()}catch(err){toast('That file could not be read as an image')}
});

$('#query').addEventListener('submit',e=>{
  e.preventDefault();
  const qc=$('#q-county').value.split(':');county=qc[0];if(typeof lmap!=='undefined'&&lmap)lmap._fitted=false;filters={cty:qc[1]||'',filed:+$('#q-filed').value,days:+$('#q-days').value,spread:+$('#q-spread').value};
  const steps=['Reading new trustee filings','Pulling opening bids and sale dates','Estimating neighborhood values','Cross-checking owner phone numbers'];
  const L=$('#loading');L.hidden=false;$('#results').hidden=true;
  L.innerHTML=steps.map(s=>`<div>${I.spin}<span>${s}</span></div>`).join('');
  const rowsL=[...L.children];let i=0;
  const t=setInterval(()=>{if(i<rowsL.length){rowsL[i].classList.add('done');rowsL[i].querySelector('svg').outerHTML=I.ok;i++}else{clearInterval(t);L.hidden=true;$('#results').hidden=false;renderLeads();toast('Your list is ready');buildDealPick()}},reduce?60:420);
});

/* ---------- Lead drawer ---------- */
let current=null,gi=0,lastId=null;
function openLead(id){current=byId(id);if(!current)return;lastId=id;gi=0;paintDrawer();$('#drawer').classList.add('open');$('#drawer').setAttribute('aria-hidden','false');$('#scrim').classList.add('open');document.body.style.overflow='hidden';setTimeout(()=>{const x=$('#d-close');x&&x.focus()},60)}
function paintDrawer(){
  const l=current,id=l.id,st=S(id),n=daysTo(l.sale),ph=photos[id]||[],sc=score(l);
  const todayPos=(TODAY-d(l.filed))/(d(l.sale)-d(l.filed))*100;
  const endCol={go:'var(--sea)',warn:'var(--coral)',stop:'var(--stop)'}[daysCls(n)];
  const shots=ph.length?ph:[null];gi=Math.min(gi,shots.length-1);
  $('#d-scroll').innerHTML=`
   <div class="d-hero">${media(shots[gi],id)}
     ${ph.length?'':'<span class="illus pill glass">Illustration · add real photos</span>'}
     ${shots.length>1?`<button class="nav prev" data-g="-1" aria-label="Previous photo">${I.l}</button><button class="nav next" data-g="1" aria-label="Next photo">${I.r}</button>`:''}
     <button class="b3 ghost icon x" id="d-close" aria-label="Close lead">${I.x}</button>
     <div class="cap"><h2 id="d-title">${esc(l.addr)}</h2><p>${l.city} · Owner on file: ${OWNERS[id]} · Deal score ${sc}</p></div>
   </div>
   <div class="thumbs">${ph.map((p,i)=>`<button data-gi="${i}" aria-current="${i===gi}" aria-label="Photo ${i+1}">${media(p)}<span class="del" data-del="${i}" role="button" aria-label="Remove photo ${i+1}">×</span></button>`).join('')}<button class="add" data-upload="${id}" aria-label="Add photos">${I.cam}Add</button></div>
   <div class="drop" id="drop">${I.up}<span>Drop property photos here, or tap <b>Add</b>. Photos stay on this device in this preview.</span></div>
   <div class="d-body">
   <div class="d-sec"><h3>Time left</h3>
     <div class="timeline" aria-label="${l.fl} ${short(l.filed)}, sale ${short(l.sale)}, ${n} days away">
       <span class="rail"></span><span class="past" style="width:${todayPos}%"></span>
       <span class="pt" style="left:0;background:var(--deep)"></span><span class="lbl l" style="left:0">${l.fl} ${short(l.filed)}</span>
       <span class="pt" style="left:${todayPos}%;background:var(--sea)"></span><span class="lbl t" style="left:${Math.min(Math.max(todayPos,8),92)}%">Today</span>
       <span class="pt" style="left:100%;background:${endCol}"></span><span class="lbl r" style="left:100%"><b>Sale ${short(l.sale)}${l.time?', '+l.time:''}</b> · ${n} days</span>
     </div>${n<14?'<p style="color:var(--stop);font-size:14px;margin-top:8px">Under two weeks. Probably not enough time to close.</p>':''}</div>
   <div class="d-sec"><h3>The deal</h3>
     <div class="dealbox"><div><div class="k">Area value</div><div class="v">${fmt(l.nbhd)}</div></div><div><div class="k">This house</div><div class="v">${fmt(l.val)}</div></div><div><div class="k">Original loan</div><div class="v">${fmt(l.bid)}</div></div></div>${gapLine(l)}
     <p style="font-size:13px;color:var(--muted);margin-top:8px">${l.bid==null?(l.src==='clerk'?'The notice does not show the loan amount.':'The listing does not show the loan amount yet.'):'Spread after the loan and a $50K rehab: <b style="color:var(--sea-ink)">'+k(spreadOf(l))+'</b>.'} Foreclosure notices don't list the opening bid. The lender announces it at the sale, often close to what is owed.</p>
     <a class="b3 coral" href="#calc" data-calc="${id}" style="margin-top:12px;width:100%">${I.calc}Run the numbers in the Flip Calculator</a></div>
   <div class="d-sec"><h3>Assigned to</h3><div class="checks">${TEAM.map(m=>`<label><input type="radio" name="who" value="${m.id}" ${whoOf(l)===m.id?'checked':''}>${avatar(m)}${m.name}</label>`).join('')}</div></div>
   <div class="d-sec"><h3>AI rehab estimate<span class="demo">DEMO</span></h3><div id="ai-slot"><p class="hint">Reads the property photos, size and age, then prices each room.</p><button class="b3 sea" data-ai style="margin-top:10px;width:100%">${I.spark}Estimate rehab from photos</button></div></div>
   <div class="d-sec"><h3>Property</h3>
     <div class="facts"><div><div class="k">Beds</div><div class="v">${nv(l.bd)}</div></div><div><div class="k">Baths</div><div class="v">${nv(l.ba)}</div></div><div><div class="k">Sq ft</div><div class="v">${l.sf.toLocaleString()}</div></div>
       <div><div class="k">Built</div><div class="v">${nv(l.yr)}</div></div><div><div class="k">Owner</div><div class="v" style="font-size:14px;font-family:var(--f-body);font-weight:800">${occTxt(l)}</div></div><div><div class="k">Lender</div><div class="v" style="font-size:13px;font-family:var(--f-body);font-weight:800">${esc(l.lender)}</div></div></div>
     <dl class="recs"><div><dt>Owner mailing address</dt><dd>${esc(l.mail||'—')}</dd></div><div><dt>Legal description</dt><dd>${esc(l.legal||'—')}</dd></div><div><dt>Appraisal account</dt><dd class="mono">${esc(l.parcel||'—')}</dd></div>${l.src==='clerk'?`<div><dt>Clerk document</dt><dd class="mono">${esc(l.ref||'—')}</dd></div>`:`<div><dt>Found on</dt><dd>${esc(l.srcName)}</dd></div>`}<div><dt>County</dt><dd>${esc(l.cty)} County, ${l.st||'TX'}</dd></div></dl>
     <div class="checks" style="margin-top:12px"><a class="b3 ghost sm" href="${gmaps(l)}" target="_blank" rel="noopener">${I.route}Google Maps ↗</a>${l.approx?'':`<a class="b3 ghost sm" href="${street(l)}" target="_blank" rel="noopener">${I.cam}Street View ↗</a>`}${l.src==='clerk'?`<a class="b3 ghost sm" href="https://www.cclerk.hctx.net/Applications/WebSearch/FRCL_R.aspx" target="_blank" rel="noopener">${I.todo}Clerk notice search ↗</a>`:`<a class="b3 ghost sm" href="${esc(l.url)}" target="_blank" rel="noopener">${I.todo}${/notice/i.test(l.srcName||'')?'View the notice':'View the listing'} ↗</a>`}</div>
     ${l.notes?`<p class="rnote${l.dnc?' dnc':''}"><b>Research notes:</b> ${esc(l.notes)}</p>`:''}
     ${l.approx?'<p class="hint" style="margin-top:8px">New street. The map pin is approximate.</p>':''}</div>
   <div class="d-sec"><h3>Owner phones</h3>
     ${l.dnc?`<p class="rnote dnc" style="margin:0 0 10px">${I.warn}<b>Do not call this owner.</b> Contact the estate instead. See the research notes above.</p>`:''}
     ${allPhones(l).map(([p,src,t,by])=>`<div class="phone-row"><div><span class="mono" style="font-size:17px;font-weight:600">${esc(p)}</span><div class="match"><span class="pips">${[1,2,3].map(i=>`<i class="${i<=src?'on':''}"></i>`).join('')}</span>${src>=3?'Matched in 3 sources':src+' source'+(src>1?'s':'')} · ${esc(t)}${by?' · added by '+esc(by):''}</div></div><button class="b3 ghost sm" data-copy="${esc(p)}">${I.copy}Copy</button></div>`).join('')}
     <details class="script" style="margin-top:10px"><summary>${I.todo}Find or verify a number ${I.down}</summary>
       <div style="display:grid;gap:12px;padding-bottom:14px">
         <p class="hint" style="margin:0">Search the owner on two or more free sites. A number that shows up on more than one is most likely right.</p>
         <div style="background:var(--sand);border-radius:12px;padding:10px 12px;display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><span><b>${esc(OWNERS[l.id])}</b><br><small style="color:var(--muted)">${esc(l.addr)}, ${esc(l.city)}</small></span><button class="b3 ghost sm" type="button" data-copy="${esc(OWNERS[l.id]+', '+l.addr+', '+l.city)}">${I.copy}Copy name and address</button></div>
         <div class="checks">${LOOKUPS.map(([n,u])=>`<a class="b3 ghost sm" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</div>
         <div class="form-grid" style="margin-top:0">
           <div class="field"><label for="ph-num">Number found</label><input id="ph-num" inputmode="tel" placeholder="(713) 555-0100"></div>
           <div class="field"><label for="ph-type">Type</label><select id="ph-type"><option>Mobile</option><option>Landline</option><option>Unknown</option></select></div>
         </div>
         <div class="field"><span style="font-size:13px;font-weight:800;color:var(--muted)">Found it on</span><div class="checks">${LOOKUPS.map(([n],i)=>`<label><input type="checkbox" class="ph-src" value="${n}" ${i===0?'checked':''}>${n}</label>`).join('')}</div></div>
         <div class="field"><span style="font-size:13px;font-weight:800;color:var(--muted)">Added by</span><div class="checks">${TEAM.map((m,i)=>`<label><input type="radio" name="ph-by" value="${m.name}" ${m.id===whoOf(l)?'checked':''}>${avatar(m)}${m.name}</label>`).join('')}</div></div>
         <button class="b3 sea" type="button" data-add-phone>${I.ok}Save number</button>
       </div></details></div>
   <div class="d-sec"><h3>How did the call go?</h3>
     <div class="outcomes">${OUTCOMES.map(([v,lab])=>`<button class="b3 ghost sm" data-out="${v}" aria-pressed="${st.outcome===v}">${lab}</button>`).join('')}</div></div>
   <div class="d-sec"><h3>Call coach<span class="demo">DEMO</span></h3><div id="coach-slot"><p class="hint">Record a quick voice note after the call. AI writes it up and suggests the next step.</p><button class="b3 coral" data-rec style="margin-top:10px;width:100%">${I.mic}Record a voice note</button></div></div>
   <div class="d-sec"><h3><label for="d-note">Notepad</label></h3>
     <textarea class="note" id="d-note" placeholder="Who you talked to, what they said, when to call back…">${esc(st.note||'')}</textarea><p class="saved" id="d-saved">${st.note?'Saved':''}</p></div>
   <details class="script"><summary>Talking points ${I.down}</summary><ol>
     <li><b>Open like a neighbor.</b> "Hi, ${OWNERS[id].startsWith('Estate')?'is this the family of '+OWNERS[id].replace('Estate of ',''):'is this '+OWNERS[id].split(' ')[0]}? My name is ___, I buy homes here in town. I saw your house on ${esc(l.addr.split(' ').slice(1).join(' '))} might be going to auction on ${short(l.sale)}, and I wanted to reach out before then."</li>
     <li><b>Make the offer simple.</b> "Would a cash offer help? I can close in about two weeks, before the sale date."</li>
     <li><b>If they're open:</b> "Could I come by this week and take a look?" Then mark it Meeting set.</li>
     <li><b>If not:</b> thank them, leave your number, and note it below.</li></ol></details>
   </div>`;
  const dz=$('#drop');
  ['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));
  dz.addEventListener('drop',async e=>{const files=[...e.dataTransfer.files].filter(f=>f.type.startsWith('image/'));if(!files.length)return;const urls=await Promise.all(files.map(f=>shrink(f)));setPhotos(id,[...(photos[id]||[]),...urls]);gi=photos[id].length-urls.length;paintDrawer();renderLeads();toast('Photos added');burst(innerWidth-200,200,30)});
}
function closeLead(){$('#drawer').classList.remove('open');$('#drawer').setAttribute('aria-hidden','true');$('#scrim').classList.remove('open');document.body.style.overflow='';current=null;if(['all','todo','hot','meeting'].includes(route())){renderLeads();const r=lastId&&document.querySelector(`[data-id="${lastId}"]`);r&&r.focus({preventScroll:true})}else if(route()!=='calc')renderCurrent()}
$('#scrim').addEventListener('click',()=>{if($('#more').classList.contains('open'))closeMore();else closeLead()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#sheet').hidden){closeSheet();return}if($('#more').classList.contains('open')){closeMore();return}if(current)closeLead()}if(current&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&!e.target.matches('textarea,input')){const n=(photos[current.id]||[]).length;if(n>1){gi=(gi+(e.key==='ArrowRight'?1:-1)+n)%n;paintDrawer()}}});
let noteT;
$('#d-scroll').addEventListener('input',e=>{if(!current||e.target.id!=='d-note')return;const st=S(current.id);st.note=e.target.value;$('#d-saved').textContent='Saving…';clearTimeout(noteT);noteT=setTimeout(()=>{save();$('#d-saved').textContent='Saved'},400)});
$('#d-scroll').addEventListener('change',e=>{if(current&&e.target.name==='who'){S(current.id).who=e.target.value;save();toast('Assigned to '+member(e.target.value).name)}});
$('#d-scroll').addEventListener('click',e=>{
  if(!current)return;
  if(e.target.closest('[data-ai]')){const l=current,hero=document.querySelector('.d-hero');const sc=document.createElement('span');sc.className='scan';hero.appendChild(sc);$('#ai-slot').innerHTML=`<p class="hint" style="display:flex;gap:8px;align-items:center">${I.spin}Reading photos and pricing each room…</p>`;setTimeout(()=>{sc.remove();if(current!==l)return;$('#ai-slot').innerHTML=aiResult(l);toast('Rehab estimate ready')},reduce?100:1700);return}
  if(e.target.closest('[data-apply-ai]')){const l=current;applyAi(l);closeLead();location.hash='calc';setTimeout(()=>toast('AI estimate added to the calculator'),300);return}
  if(e.target.closest('[data-rec]')){const l=current;$('#coach-slot').innerHTML=`<div style="display:flex;align-items:center;gap:14px"><span class="wavebar">${Array.from({length:18},(_,i)=>`<i style="animation-delay:${(i%6)*.1}s"></i>`).join('')}</span><span class="hint">Listening… (this demo plays a sample note)</span></div>`;setTimeout(()=>{if(current!==l)return;$('#coach-slot').innerHTML=coachResult(l)},reduce?100:2200);return}
  if(e.target.closest('[data-add-phone]')){const num=$('#ph-num').value.trim(),digits=num.replace(/\D/g,'');if(digits.length<10){toast('Enter a 10-digit phone number');$('#ph-num').focus();return}
    const f=digits.slice(-10),pretty=`(${f.slice(0,3)}) ${f.slice(3,6)}-${f.slice(6)}`;const src=[...document.querySelectorAll('.ph-src:checked')].length||1;const by=(document.querySelector('input[name=ph-by]:checked')||{}).value||'';
    const st=S(current.id);st.phones=st.phones||[];const ex=st.phones.find(p=>p.num===pretty);if(ex){ex.src=Math.max(ex.src,src)}else st.phones.push({num:pretty,src,type:$('#ph-type').value,by});save();paintDrawer();toast(src>1?'Saved. Matched on '+src+' sites':'Saved. Check one more site to confirm');return}
  if(e.target.closest('[data-save-coach]')){const st=S(current.id);st.note=((st.note?st.note+'\n\n':'')+'Dec 1 call: About 5 months behind, lender not negotiating. Open to a cash offer if they can stay through the holidays (ask about a leaseback). Call back Fri, Dec 4.');st.outcome='callback';st.called=true;save();paintDrawer();toast('Saved to notepad');return}
  if(e.target.closest('#d-close')){closeLead();return}
  const del=e.target.closest('[data-del]');if(del){e.stopPropagation();const arr=[...(photos[current.id]||[])];arr.splice(+del.dataset.del,1);setPhotos(current.id,arr);gi=0;paintDrawer();renderLeads();toast('Photo removed');return}
  const g=e.target.closest('[data-gi]');if(g){gi=+g.dataset.gi;paintDrawer();return}
  const nv=e.target.closest('[data-g]');if(nv){const n=(photos[current.id]||[]).length;gi=(gi+(+nv.dataset.g)+n)%n;paintDrawer();return}
  const u=e.target.closest('[data-upload]');if(u){uploadFor=u.dataset.upload;$('#up-lead').click();return}
  const cl=e.target.closest('[data-calc]');if(cl){calcId=cl.dataset.calc;const id=calcId;closeLead();calcId=id;return}
  const o=e.target.closest('[data-out]');
  if(o){const st=S(current.id);st.outcome=st.outcome===o.dataset.out?null:o.dataset.out;if(st.outcome)st.called=true;save();document.querySelectorAll('[data-out]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.out===st.outcome));toast(st.outcome?'Marked '+outLabel[st.outcome]:'Cleared');if(st.outcome==='meeting'||st.outcome==='interested'){const b=o.getBoundingClientRect();burst(b.left+b.width/2,b.top,st.outcome==='meeting'?80:40)}}
  const c=e.target.closest('[data-copy]');
  if(c){const t=c.dataset.copy;try{navigator.clipboard.writeText(t).then(()=>toast('Copied '+t),()=>toast('Select the number to copy it'))}catch(err){toast('Select the number to copy it')}}
});

/* ---------- Flip Calculator ---------- */
const CATS=[['kitchen','Kitchen',15000],['baths','Bathrooms',9000],['floors','Flooring',7000],['paint','Paint, inside and out',5000],['systems','HVAC, plumbing, electric',6000],['windows','Windows and doors',3000],['roof','Roof',0],['yard','Landscaping and curb appeal',2500],['permits','Permits',1000],['cont','Contingency',1500]];
let calcId=store.get('calcId6','h1');
function defDeal(id){
  const l=byId(id);const v=l&&(l.val||l.nbhd),purchase=l?(l.bid??(v?Math.round(v*.7/1000)*1000:169000)):169000,arv=v?Math.max(l.val||0,l.nbhd||0):300000;
  const est={},act={};CATS.forEach(([k2,,v])=>est[k2]=v);
  return {purchase,arv,bcp:2,loan:Math.round(purchase*.8),months:5,monthly:650,rate:10,points:2,agent:5,scp:1.5,est,act};
}
function deal(){let all=store.get('deals6',{});if(!all[calcId])all[calcId]=defDeal(calcId);return all[calcId]}
function saveDeal(dl){const all=store.get('deals6',{});all[calcId]=dl;store.set('deals6',all)}
function buildDealPick(){
  const opts=LEADS[county].map(l=>`<option value="${l.id}">${esc(l.addr)}</option>`).join('');
  const other=Object.keys(store.get('deals6',{})).filter(id=>byId(id)&&!LEADS[county].includes(byId(id))).map(id=>`<option value="${id}">${esc(byId(id).addr)}</option>`).join('');
  $('#deal-pick').innerHTML=opts+other+`<option value="blank">Blank deal</option>`;
  $('#deal-pick').value=calcId;if($('#deal-pick').value!==calcId){$('#deal-pick').value=LEADS[county][0].id}
}
$('#deal-pick').addEventListener('change',e=>{calcId=e.target.value;store.set('calcId6',calcId);fillCalc(true)});
const F=['purchase','arv','bcp','loan','months','monthly','rate','points','agent','scp'];
const isMoney=f=>['purchase','arv','loan','monthly'].includes(f);
const parse=v=>{const n=parseFloat(String(v).replace(/[^0-9.]/g,''));return isNaN(n)?0:n};
function fillCalc(animate){
  const dl=deal();
  F.forEach(f=>{$('#c-'+f).value=isMoney(f)?Math.round(dl[f]).toLocaleString('en-US'):dl[f]});
  $('#rehab tbody').innerHTML=CATS.map(([key,lab])=>`<tr><td>${lab}</td><td><input aria-label="${lab} estimate" data-est="${key}" inputmode="numeric" value="${(dl.est[key]||0).toLocaleString('en-US')}"></td><td><input class="act" aria-label="${lab} actual" data-act="${key}" inputmode="numeric" placeholder="–" value="${dl.act[key]!=null&&dl.act[key]!==''?Number(dl.act[key]).toLocaleString('en-US'):''}"></td><td class="var" id="v-${key}"></td></tr>`).join('');
  const l=byId(calcId);
  $('#ba-before').innerHTML=media((photos['before:'+calcId]||[])[0]||(l&&cover(l)),calcId,'before');
  $('#ba-after').innerHTML=media((photos['after:'+calcId]||[])[0],calcId,'after');
  compute(animate);
}
function compute(animate){
  const dl=deal();
  const estR=CATS.reduce((s,[k2])=>s+(+dl.est[k2]||0),0);
  const projR=CATS.reduce((s,[k2])=>s+((dl.act[k2]!=null&&dl.act[k2]!=='')?+dl.act[k2]:(+dl.est[k2]||0)),0);
  const actCount=CATS.filter(([k2])=>dl.act[k2]!=null&&dl.act[k2]!=='').length;
  const actSpent=CATS.reduce((s,[k2])=>s+((dl.act[k2]!=null&&dl.act[k2]!=='')?+dl.act[k2]:0),0);
  const estOfActual=CATS.reduce((s,[k2])=>s+((dl.act[k2]!=null&&dl.act[k2]!=='')?(+dl.est[k2]||0):0),0);
  const buyC=dl.purchase*dl.bcp/100, interest=dl.loan*dl.rate/100/12*dl.months, pts=dl.loan*dl.points/100, hold=dl.monthly*dl.months+interest+pts, sell=dl.arv*(dl.agent+dl.scp)/100;
  const purchaseAll=dl.purchase+buyC;
  const totalProj=purchaseAll+projR+hold+sell, totalEst=purchaseAll+estR+hold+sell;
  const profit=dl.arv-totalProj, profitEst=dl.arv-totalEst;
  const cash=Math.max(1,dl.purchase-dl.loan+buyC+projR+hold);
  const roi=profit/cash*100, margin=dl.arv?profit/dl.arv*100:0, max70=dl.arv*.7-estR;
  // table
  CATS.forEach(([key])=>{const el=$('#v-'+key);const a=dl.act[key];if(a==null||a===''){el.innerHTML='<span style="color:var(--muted)">–</span>';return}const v=+a-(+dl.est[key]||0);el.innerHTML=v===0?'<span style="color:var(--muted)">on budget</span>':`<span class="${v>0?'up':'down'}">${v>0?'+':'−'}${fmt(Math.abs(v)).slice(1)}</span>`});
  $('#t-est').textContent=fmt(estR);$('#t-act').textContent=actCount?fmt(actSpent):'–';
  const dv=actSpent-estOfActual;$('#t-var').innerHTML=actCount?`<span class="${dv>0?'up':'down'}">${dv>0?'+':'−'}${fmt(Math.abs(dv)).slice(1)}</span>`:'';
  // hero
  const big=$('#r-profit');countUp(big,profit,'profit',v=>fmt(v));
  big.style.color=profit<0?'var(--peach)':'#fff';
  const dlt=profit-profitEst;
  $('#r-chips').innerHTML=`<span class="chip">Return on cash <b>${roi.toFixed(0)}%</b></span><span class="chip">Margin <b>${margin.toFixed(1)}%</b></span><span class="chip">${dlt===0?'Matches your estimate':`${dlt<0?'Down':'Up'} <b>${fmt(Math.abs(dlt))}</b> vs estimate`}</span>`;
  const okRule=dl.purchase<=max70;
  $('#r-tiles').innerHTML=
   `<div class="tile"><span class="k">All-in cost</span><div class="v">${k(totalProj)}</div><small>Everything before the sale</small></div>`+
   `<div class="tile"><span class="k">Cash needed</span><div class="v">${k(cash)}</div><small>Down payment, rehab, holding</small></div>`+
   `<div class="tile"><span class="k">70% rule max</span><div class="v">${k(max70)}</div><span class="badge ${okRule?'ok':'bad'}">${okRule?I.ok+'Purchase fits':I.warn+'Over by '+k(dl.purchase-max70)}</span></div>`;
  // waterfall
  drawWater([['Sale price',dl.arv,'total'],['Purchase',purchaseAll,'c1'],['Rehab',projR,'c2'],['Holding & loan',hold,'c3'],['Selling',sell,'c4'],['Profit',profit,'profit']],animate);
  // donut
  drawDonut([['Purchase',purchaseAll,'var(--c1)'],['Rehab',projR,'var(--c2)'],['Holding & loan',hold,'var(--c3)'],['Selling',sell,'var(--c4)']],totalProj);
  // est vs actual
  drawEva(dl,animate,actCount,actSpent,estOfActual);
  lastCalc={dl,purchaseAll,projR,hold,sell,totalProj,profit,roi,margin,cash};
}
function drawWater(items,animate){
  const W=innerWidth<600?380:560,H=250,top=26,bot=210,left=8,right=8,n=items.length,slot=(W-left-right)/n,bw=Math.min(56,slot*.58);
  const max=Math.max(items[0][1],1),y=v=>bot-(v/max)*(bot-top);
  let s='',run=items[0][1];
  [0,.25,.5,.75,1].forEach(f=>{const yy=y(max*f);s+=`<line x1="0" x2="${W}" y1="${yy}" y2="${yy}" stroke="var(--blush)" stroke-width="1" ${f?'stroke-dasharray="2 4"':''}/>`});
  items.forEach(([lab,v,kind],i)=>{
    const cx=left+slot*i+slot/2,x=cx-bw/2;let y1,y2,fill;
    if(kind==='total'){y1=y(v);y2=bot;fill='var(--deep)'}
    else if(kind==='profit'){fill=v>=0?'var(--sea)':'var(--stop)';y1=v>=0?y(v):bot;y2=v>=0?bot:Math.min(H-6,bot+(-v/max)*(bot-top))}
    else{y1=y(run);run-=v;y2=y(run);fill=`var(--${kind})`}
    const hgt=Math.max(2,y2-y1);
    s+=`<g data-tip="<b>${lab}</b><br>${fmt(kind==='total'||kind==='profit'?v:-v)}"><rect x="${cx-slot/2}" y="0" width="${slot}" height="${H}" fill="transparent"/><rect class="${animate?'bar-anim':''}" style="animation-delay:${i*90}ms" x="${x}" y="${y1}" width="${bw}" height="${hgt}" rx="4" fill="${fill}"/></g>`;
    if(i<n-1&&kind!=='profit'){const ny=kind==='total'?y1:y2;s+=`<line x1="${x+bw}" x2="${x+slot}" y1="${ny}" y2="${ny}" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" opacity=".5"/>`}
    s+=`<text class="val" x="${cx}" y="${Math.max(12,y1-7)}" text-anchor="middle">${kind==='total'||kind==='profit'?k(v):'−'+k(v).replace('−','')}</text>`;
    s+=`<text x="${cx}" y="${H-22}" text-anchor="middle">${lab.split(' ')[0]}</text>${lab.includes(' ')?`<text x="${cx}" y="${H-9}" text-anchor="middle">${lab.split(' ').slice(1).join(' ')}</text>`:''}`;
  });
  $('#ch-water').setAttribute('viewBox',`0 0 ${W} ${H}`);$('#ch-water').innerHTML=s;
}
function drawDonut(parts,total){
  const R=70,r=48,cx=85,cy=85;let a=-Math.PI/2,s='';const gap=.025;
  parts.forEach(([lab,v,col])=>{const frac=total?v/total:0;const a2=a+frac*Math.PI*2;if(frac>0.002){const a1g=a+gap/2,a2g=Math.max(a1g,a2-gap/2),large=a2g-a1g>Math.PI?1:0;
    const p=(ang,rad)=>[cx+Math.cos(ang)*rad,cy+Math.sin(ang)*rad];const [x1,y1]=p(a1g,R),[x2,y2]=p(a2g,R),[x3,y3]=p(a2g,r),[x4,y4]=p(a1g,r);
    s+=`<path data-tip="<b>${lab}</b><br>${fmt(v)} · ${(frac*100).toFixed(0)}%" d="M${x1} ${y1} A${R} ${R} 0 ${large} 1 ${x2} ${y2} L${x3} ${y3} A${r} ${r} 0 ${large} 0 ${x4} ${y4}Z" fill="${col}"/>`}a=a2});
  s+=`<text x="${cx}" y="${cy-4}" text-anchor="middle" style="font-size:10px">ALL-IN</text><text class="val" x="${cx}" y="${cy+14}" text-anchor="middle" style="font-family:Outfit,sans-serif;font-size:19px;font-weight:800">${k(total)}</text>`;
  $('#ch-donut').innerHTML=s;
  $('#lg-donut').innerHTML=parts.map(([lab,v,col])=>`<span><span style="display:inline-flex;align-items:center;gap:8px"><i style="background:${col}"></i>${lab}</span><b>${fmt(v)}</b></span>`).join('');
}
function drawEva(dl,animate,actCount,actSpent,estOfActual){
  const rows=CATS.filter(([key])=>(+dl.est[key]||0)>0||(dl.act[key]!=null&&dl.act[key]!==''));
  const W=innerWidth<600?380:560,lab=innerWidth<600?100:150,rh=28,top=6,H=top+rows.length*rh+6;
  const max=Math.max(1,...rows.map(([key])=>Math.max(+dl.est[key]||0,+dl.act[key]||0)));
  const x=v=>lab+(v/max)*(W-lab-64);
  let s='';
  rows.forEach(([key,name],i)=>{const y0=top+i*rh,e=+dl.est[key]||0,has=dl.act[key]!=null&&dl.act[key]!=='',a=has?+dl.act[key]:0;
    const short2={kitchen:'Kitchen',baths:'Bathrooms',floors:'Flooring',paint:'Paint',systems:'HVAC, plumbing',windows:'Windows, doors',roof:'Roof',yard:'Landscaping',permits:'Permits',cont:'Contingency'}[key];
    s+=`<g data-tip="<b>${name}</b><br>Estimate ${fmt(e)}<br>Actual ${has?fmt(a):'not yet'}${has?'<br>'+(a-e>0?'Over by ':'Under by ')+fmt(Math.abs(a-e)):''}"><rect x="0" y="${y0}" width="${W}" height="${rh}" fill="transparent"/>
      <text x="0" y="${y0+17}" style="fill:var(--navy);font-family:'Nunito Sans',sans-serif;font-size:12.5px">${short2}</text>
      <rect class="${animate?'barx-anim':''}" style="animation-delay:${i*50}ms" x="${lab}" y="${y0+5}" width="${Math.max(2,x(e)-lab)}" height="8" rx="4" fill="var(--c1)"/>
      ${has?`<rect class="${animate?'barx-anim':''}" style="animation-delay:${i*50+80}ms" x="${lab}" y="${y0+15}" width="${Math.max(2,x(a)-lab)}" height="8" rx="4" fill="var(--c2)"/>`:`<text x="${x(e)+8}" y="${y0+13}" style="font-size:10px">no actual yet</text>`}
      ${has&&a!==e?`<text class="val" x="${Math.max(x(e),x(a))+8}" y="${y0+17}">${a>e?'+':'−'}${fmt(Math.abs(a-e)).replace('−','')}</text>`:''}</g>`});
  const svg=$('#ch-eva');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=s;
  const dv=actSpent-estOfActual;
  $('#ch-eva-sub').textContent=actCount?`${actCount} of ${CATS.length} items have actuals. Those items are ${dv>0?'over':'under'} budget by ${fmt(Math.abs(dv))}.`:'No actuals yet. Add them as bills come in to track the budget.';
}
document.querySelector('#calc-view').addEventListener('input',e=>{
  const dl=deal(),t=e.target;
  if(t.id&&t.id.startsWith('c-')){const f=t.id.slice(2);dl[f]=parse(t.value)}
  else if(t.dataset.est){dl.est[t.dataset.est]=parse(t.value)}
  else if(t.dataset.act){const v=t.value.trim();dl.act[t.dataset.act]=v===''?'':parse(v)}
  else return;
  saveDeal(dl);compute(false);
});
document.querySelector('#calc-view').addEventListener('focusout',e=>{const t=e.target;if(t.matches('input')&&(t.dataset.est||t.dataset.act||(t.id&&isMoney(t.id.slice(2))))&&t.value.trim()!=='')t.value=parse(t.value).toLocaleString('en-US')});
$('#ba-range').addEventListener('input',e=>$('#ba').style.setProperty('--cut',e.target.value+'%'));
['before','after'].forEach(w=>$('#up-'+w).addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const u=await shrink(f);setPhotos(w+':'+calcId,[u]);fillCalc(false);toast(w==='before'?'Before photo added':'After photo added');if(w==='after')burst(innerWidth*.3,innerHeight*.6,60)}catch(err){toast('That file could not be read as an image')}}));

/* ---------- Tooltip ---------- */
const tip=$('#tip');
document.addEventListener('pointerover',e=>{const t=e.target.closest('[data-tip]');if(!t){tip.classList.remove('show');return}tip.innerHTML=t.dataset.tip;tip.classList.add('show')});
document.addEventListener('pointermove',e=>{if(!tip.classList.contains('show'))return;const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.min(innerWidth-w-8,e.clientX+14)+'px';tip.style.top=Math.max(8,e.clientY-h-12)+'px'});

/* ---------- Toast + confetti ---------- */
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),1800)}
const cf=$('#confetti'),cx2=cf.getContext('2d');let parts=[],cfRaf=null;
function burst(x,y,n){if(reduce)return;const dpr=Math.min(devicePixelRatio||1,2);cf.width=innerWidth*dpr;cf.height=innerHeight*dpr;cx2.setTransform(dpr,0,0,dpr,0,0);const cols=['#0E697C','#00B69D','#F9A778','#FBCBB5','#EBD9D5'];for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,sp=3+Math.random()*7;parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-5,r:3+Math.random()*4,c:cols[i%cols.length],rot:Math.random()*6,vr:(Math.random()-.5)*.4,life:70+Math.random()*30})}if(!cfRaf)cfRaf=requestAnimationFrame(tick)}
function tick(){cx2.clearRect(0,0,innerWidth,innerHeight);parts=parts.filter(p=>p.life>0);parts.forEach(p=>{p.vy+=.28;p.vx*=.98;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;p.life--;cx2.save();cx2.translate(p.x,p.y);cx2.rotate(p.rot);cx2.globalAlpha=Math.min(1,p.life/30);cx2.fillStyle=p.c;cx2.fillRect(-p.r,-p.r/2,p.r*2,p.r);cx2.restore()});cfRaf=parts.length?requestAnimationFrame(tick):null;if(!cfRaf)cx2.clearRect(0,0,innerWidth,innerHeight)}

/* ---------- Shoreline waves ---------- */
const waves=[...document.querySelectorAll('canvas.waves')].map(cv=>({cv,ctx:cv.getContext('2d')}));let tt=0,wRaf=null;
function sizeW(){waves.forEach(({cv,ctx})=>{const r=cv.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(devicePixelRatio||1,2);cv.width=r.width*dpr;cv.height=r.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)})}
function drawW(){waves.forEach(({cv,ctx})=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;ctx.clearRect(0,0,w,h);const layer=(base,amp,len,speed,fill,ph)=>{ctx.beginPath();ctx.moveTo(0,h);for(let x=0;x<=w;x+=6)ctx.lineTo(x,base+Math.sin(x/len+tt*speed+ph)*amp+Math.sin(x/(len*.43)+tt*speed*1.7)*amp*.35);ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=fill;ctx.fill()};layer(h*.28,6,90,.9,'rgba(255,255,255,.28)',0);layer(h*.44,5,70,1.2,'rgba(255,255,255,.9)',1.4);layer(h*.58,4,110,.7,'#FBCBB5',2.2);layer(h*.72,3,140,.5,'#F7F3F0',3.1)})}
function wLoop(){tt+=.016;drawW();wRaf=requestAnimationFrame(wLoop)}
addEventListener('resize',()=>{sizeW();drawW()});
document.addEventListener('visibilitychange',()=>{if(reduce)return;if(document.hidden){cancelAnimationFrame(wRaf);wRaf=null}else if(!wRaf)wLoop()});

/* ---------- Team ---------- */
const TEAM=window.FL_TEAM&&window.FL_TEAM.length?window.FL_TEAM:[{id:'eric',name:'Eric',role:'Owner',col:'#0E697C'},{id:'mac',name:'Mac',role:'Caller',col:'#E07C40'},{id:'mae',name:'Mae',role:'Caller',col:'#A65393'}];
const member=id=>TEAM.find(t=>t.id===id)||TEAM[0];
const whoOf=l=>S(l.id).who||(window.FL_TEAM?TEAM[0].id:(ALL.indexOf(l)%2?'mae':'mac'));
const avatar=m=>`<span class="av" style="background:${m.col}" title="Assigned to ${m.name}">${m.name[0]}</span>`;
const avatarOf=l=>avatar(member(whoOf(l)));
const SEATS={harris:[7,10],ms:[1,10],fulton:[3,10]};
const ownerFirst=id=>OWNERS[id].startsWith('Estate')?'the family':OWNERS[id].split(' ')[0];
const LOOKUPS=[['TruePeopleSearch','https://www.truepeoplesearch.com/'],['FastPeopleSearch','https://www.fastpeoplesearch.com/'],['That\'s Them','https://thatsthem.com/']];
const gmaps=l=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(l.addr+', '+l.city);
const street=l=>'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+l.lat+','+l.lng;
const allPhones=l=>[...l.phones.map(p=>[...p,'']),...(S(l.id).phones||[]).map(p=>[p.num,p.src,p.type,p.by])];
const round100=v=>Math.round(v/100)*100;

/* ---------- AI rehab estimate (demo logic) ---------- */
function aiEstimate(l0){const l={...l0,yr:l0.yr||1995,ba:l0.ba||2};
  const old=l.yr<1990;
  const it=[
   ['kitchen','Kitchen',old?18000:12500,old?'Cabinets and counters look original. Plan a full replacement.':'Refresh: new counters, fixtures, painted cabinets.'],
   ['baths','Bathrooms',Math.round(l.ba)*4800,`${l.ba} baths. New vanities, tile surround and fixtures.`],
   ['floors','Flooring',round100(l.sf*4.2),`${l.sf.toLocaleString()} sq ft of vinyl plank throughout.`],
   ['paint','Paint, inside and out',round100(l.sf*2.4),'Full interior repaint plus exterior trim.'],
   ['systems','HVAC, plumbing, electric',l.yr<1985?9500:4000,l.yr<1985?`Built ${l.yr}. Budget a new HVAC unit.`:'Service the HVAC and fix small plumbing items.'],
   ['windows','Windows and doors',l.yr<1980?5500:1800,l.yr<1980?'Likely single-pane windows. Replace.':'New front door and hardware.'],
   ['roof','Roof',l.yr<1995?9800:0,l.yr<1995?'Roof age unknown. Budget a replacement.':'Roof looks fine in the photos.'],
   ['yard','Landscaping and curb appeal',l.occ==='Absentee'?3800:2200,l.occ==='Absentee'?'Owner lives elsewhere, so the yard may need work.':'Mulch, sod patches and a fresh front.'],
   ['permits','Permits',1200,'City permits for HVAC and electrical work.']];
  const sub=it.reduce((s,x)=>s+x[2],0);it.push(['cont','Contingency',round100(sub*.1),'A 10% cushion for surprises behind the walls.']);
  const r=rng(l.id+'ai');return it.map(x=>[...x,Math.round(72+r()*20)]);
}
function aiResult(l){
  const it=aiEstimate(l),tot=it.reduce((s,x)=>s+x[2],0),np=(photos[l.id]||[]).length;
  return `<div class="ai-box"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-family:var(--f-display);font-size:22px">${fmt(tot)}</b><span class="hint" style="margin:0">${np?`Read ${np} photo${np>1?'s':''}`:'Used the street photo'}, ${l.sf.toLocaleString()} sq ft, built ${nv(l.yr)}</span></div>
   <div style="margin-top:8px">${it.filter(x=>x[2]>0).map(([,lab,v,why,c])=>`<div class="ai-row"><b>${lab}<span class="conf">${c}% sure</span></b><span class="mono">${fmt(v)}</span><small>${why}</small></div>`).join('')}</div>
   <button class="b3 coral" data-apply-ai style="width:100%;margin-top:10px">${I.calc}Use this in the Flip Calculator</button></div>`;
}
function applyAi(l){const all=store.get('deals6',{});const dl=all[l.id]||defDeal(l.id);aiEstimate(l).forEach(([k2,,v])=>dl.est[k2]=v);all[l.id]=dl;store.set('deals6',all);calcId=l.id;store.set('calcId6',calcId)}

/* ---------- Call coach (demo) ---------- */
function coachResult(l){
  const first=ownerFirst(l.id);
  return `<div class="coach-card"><span class="k">What you said</span>
   <blockquote>"Talked to ${first}. They're about five months behind and the lender won't work with them. They'd consider a cash offer if they can stay through the holidays. Wants a call back Friday after talking it over with family."</blockquote>
   <span class="k">Summary</span>
   <ul><li>About 5 months behind. Lender isn't negotiating.</li><li>Open to a cash offer.</li><li>Wants to stay through the holidays. Ask about a short leaseback.</li><li>Call back <b>Fri, Dec 4</b>, before the ${short(l.sale)} sale.</li></ul>
   <span class="k">Coach tip</span><p style="font-size:14.5px">You kept it friendly and simple. Next time, ask for the loan balance early so you can size the offer.</p>
   <button class="b3" data-save-coach style="width:100%">${I.ok}Save to notepad and mark Call back</button></div>`;
}

/* ---------- Deal sheet ---------- */
let lastCalc=null;
function openSheet(){
  if(!lastCalc)return;const c=lastCalc,l=byId(calcId),id=calcId;
  const pic=(photos['after:'+id]||[])[0]||(l&&cover(l));
  const parts=[['Purchase',c.purchaseAll,'var(--c1)'],['Rehab',c.projR,'var(--c2)'],['Holding & loan',c.hold,'var(--c3)'],['Selling',c.sell,'var(--c4)'],['Profit',Math.max(0,c.profit),'var(--sea)']];
  const tot=Math.max(c.dl.arv,c.totalProj);
  $('#sheet').innerHTML=`<div class="sheetdoc">
   <div class="sheet-hero">${media(pic,id,pic?undefined:'after')}<span class="logo"><img src="logo-icon.png" alt="" style="width:26px"><img src="logo-word.png" alt="FlipList" style="height:16px"></span></div>
   <div class="sheet-body">
    <div><span class="k">Deal sheet · Dec 1, 2026</span><h2 style="margin-top:6px">${l?esc(l.addr):'Blank deal'}</h2><p class="hint">${l?`${l.city} · ${bdba(l)} · ${l.sf.toLocaleString()} sq ft · built ${nv(l.yr)}`:''}</p></div>
    <div class="sgrid">
      <div><span class="k">Purchase</span><div class="v">${k(c.dl.purchase)}</div></div><div><span class="k">Rehab</span><div class="v">${k(c.projR)}</div></div>
      <div><span class="k">Sale price</span><div class="v">${k(c.dl.arv)}</div></div><div><span class="k">Net profit</span><div class="v" style="color:${c.profit>0?'var(--sea-ink)':'var(--stop)'}">${k(c.profit)}</div></div>
      <div><span class="k">Return on cash</span><div class="v">${c.roi.toFixed(0)}%</div></div><div><span class="k">Margin</span><div class="v">${c.margin.toFixed(1)}%</div></div>
      <div><span class="k">Timeline</span><div class="v">${c.dl.months} mo</div></div><div><span class="k">Cash needed</span><div class="v">${k(c.cash)}</div></div>
    </div>
    <div><span class="k">Where the sale price goes</span>
      <div style="display:flex;height:18px;border-radius:9px;overflow:hidden;margin-top:8px;gap:2px;background:var(--surface)">${parts.map(([lab,v,col])=>`<i data-tip="<b>${lab}</b><br>${fmt(v)}" style="width:${v/tot*100}%;background:${col}"></i>`).join('')}</div>
      <div class="legend">${parts.map(([lab,v,col])=>`<span><i style="background:${col}"></i>${lab} <b>${k(v)}</b></span>`).join('')}</div></div>
    <p class="hint" style="margin:0">Numbers are estimates prepared with FlipList from county records. Verify before you bid.</p>
   </div>
   <div class="sheet-actions"><span class="hint" style="margin-right:auto;align-self:center">Share links arrive with the live app.</span><button class="b3 ghost" data-close-sheet>Close</button><button class="b3" data-copy-sheet>${I.copy}Copy summary</button></div></div>`;
  $('#sheet').hidden=false;document.body.style.overflow='hidden';setTimeout(()=>{const b=$('[data-copy-sheet]');b&&b.focus()},50);
}
function closeSheet(){$('#sheet').hidden=true;document.body.style.overflow=''}
$('#sheet').addEventListener('click',e=>{
  if(e.target===$('#sheet')||e.target.closest('[data-close-sheet]')){closeSheet();return}
  if(e.target.closest('[data-copy-sheet]')){const c=lastCalc,l=byId(calcId);const txt=`${l?l.addr+', '+l.city:'Deal'}\nPurchase ${fmt(c.dl.purchase)} · Rehab ${fmt(c.projR)} · Sale ${fmt(c.dl.arv)}\nNet profit ${fmt(c.profit)} · Return on cash ${c.roi.toFixed(0)}% · ${c.dl.months} months\nMade with FlipList`;try{navigator.clipboard.writeText(txt).then(()=>toast('Deal summary copied'),()=>toast('Copy is blocked here'))}catch(err){toast('Copy is blocked here')}}
});
$('#make-sheet').addEventListener('click',openSheet);

/* ---------- Map + drive route (real street map: OpenStreetMap roads drawn on canvas with Leaflet) ---------- */
const START={harris:{name:'Downtown Houston',ll:[29.7604,-95.3698]},ms:{name:'Hernando, MS',ll:[34.824,-89.9937]},fulton:{name:'Downtown Atlanta',ll:[33.749,-84.388]}};
const PLACES=[['Houston',29.795,-95.385,1],['Katy',29.7858,-95.8245],['Spring',30.0799,-95.4172],['Humble',29.9988,-95.2622],['Pasadena',29.6911,-95.2091],['Baytown',29.7355,-94.9774],['Cypress',29.9691,-95.6972],['Tomball',30.0972,-95.6161],['Pearland',29.5636,-95.286],['Sugar Land',29.6197,-95.6349],['Kingwood',30.0499,-95.1844],['League City',29.5075,-95.095],['Conroe',30.3119,-95.4561],['Rosenberg',29.5572,-95.8086],['Fulshear',29.6936,-95.8996],['Manvel',29.4627,-95.3577],['Santa Fe',29.378,-95.1058],['Missouri City',29.6186,-95.5377]];
const MAPC={land:'#F4EEE9',water:'#B9E3E3',river:'#9FD3DA',minor:'#FFFFFF',major:'#FFFFFF',majorCase:'#E9DCD5',hwy:'#FBCBB5',hwyCase:'#F09A6C'};
const PINC=l=>l.occ==='Absentee'?'#E07C40':l.occ==='Occupied'?'#0E697C':'#8E8580';
let routeOn=false,lmap=null,pinLayer=null,routeLayer=null,mapData=null,mapLoading=null;
const miles=(a,b)=>{const R=3958.8,r=Math.PI/180,dLa=(b[0]-a[0])*r,dLo=(b[1]-a[1])*r,x=Math.sin(dLa/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const ROAD=1.3; // straight-line miles to road miles
function routeOrder(pts){const start=START[county].ll;let cur=start,left=[...pts],out=[];while(left.length){left.sort((a,b)=>miles(a.p,cur)-miles(b.p,cur));const n=left.shift();n.leg=miles(cur,n.p)*ROAD;out.push(n);cur=n.p}return {start,out}}
function pinIcon(l,idx,dim){
  const c=PINC(l);
  return L.divIcon({className:'pin-ic',iconSize:[34,44],iconAnchor:[17,42],tooltipAnchor:[0,-36],
    html:`<svg viewBox="-17 -44 34 46" width="34" height="46" style="opacity:${dim?.45:1}" aria-hidden="true"><ellipse cx="0" cy="0" rx="8" ry="3" fill="rgba(31,45,68,.22)"/><path d="M0 -1 C -9 -14 -15 -20 -15 -29 A15 15 0 1 1 15 -29 C 15 -20 9 -14 0 -1Z" fill="${c}" stroke="#fff" stroke-width="2.5"/>${idx>=0?`<text x="0" y="-24" text-anchor="middle" style="font-family:Outfit,sans-serif;font-weight:800;font-size:13px;fill:#fff">${idx+1}</text>`:`<circle cx="0" cy="-29" r="5" fill="#fff"/>`}</svg>`});
}
function loadMapData(){
  if(mapData||mapLoading)return mapLoading;
  mapLoading=fetch('houston-map.json').then(r=>r.ok?r.json():null).then(d=>{mapData=d;drawBase()}).catch(()=>{mapData=null});
  return mapLoading;
}
function drawBase(){
  if(!lmap||!mapData)return;
  const cv=L.canvas({padding:.5}),ll=line=>line.map(([x,y])=>[y,x]);
  const add=(key,opt)=>{const rows=mapData.layers[key]||[];if(!rows.length)return;
    if(key==='water')L.polygon(rows.map(ll),{renderer:cv,stroke:false,fillColor:MAPC.water,fillOpacity:1,interactive:false}).addTo(lmap);
    else L.polyline(rows.map(ll),Object.assign({renderer:cv,interactive:false,lineCap:'round',lineJoin:'round'},opt)).addTo(lmap)};
  add('water');add('river',{color:MAPC.river,weight:1.6});
  add('minor',{color:MAPC.minor,weight:1.4});
  add('major',{color:MAPC.majorCase,weight:4});add('major',{color:MAPC.major,weight:2.4});
  add('hwy',{color:MAPC.hwyCase,weight:5.5});add('hwy',{color:MAPC.hwy,weight:3.5});
  const lab=L.layerGroup();
  (mapData.labels||[]).forEach(([t,x,y])=>{const b=mapData.bbox;if(y<b[0]+.03||y>b[2]-.03||x<b[1]+.03||x>b[3]-.03)return;
    L.marker([y,x],{interactive:false,keyboard:false,icon:L.divIcon({className:'shield',html:esc(t.replace(/^(I|US|TX|FM|SH|BS) /,'$1-')),iconSize:null})}).addTo(lab)});
  const showLab=()=>{if(lmap.getZoom()>=11)lab.addTo(lmap);else lab.remove()};lmap.on('zoomend',showLab);showLab();
  pinLayer&&pinLayer.bringToFront&&pinLayer.eachLayer(m=>m.setZIndexOffset(1000));
}
function ensureMap(){
  if(lmap)return;
  if(!window.L){$('#map').innerHTML='<p class="hint" style="padding:24px">The map could not load. Check your connection and reopen this view.</p>';return}
  lmap=L.map('map',{zoomControl:true,attributionControl:true,minZoom:8,maxZoom:17,zoomSnap:.25,preferCanvas:true,maxBounds:window.FL_TILES?undefined:[[28.9,-96.6],[30.8,-94.3]]});
  lmap.attributionControl.setPrefix('').addAttribution('Roads and water © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors');
  lmap.setView([29.83,-95.4],9.5);
  const places=L.layerGroup().addTo(lmap);
  (window.FL_TILES?[]:PLACES).forEach(([n,a,b,big])=>L.marker([a,b],{interactive:false,keyboard:false,icon:L.divIcon({className:'place'+(big?' big':''),html:n.toUpperCase(),iconSize:null})}).addTo(places));
  pinLayer=L.layerGroup().addTo(lmap);routeLayer=L.layerGroup().addTo(lmap);
  if(window.FL_TILES){const T=window.FL_TILES;L.tileLayer(T.url,{attribution:T.attribution,subdomains:T.subdomains,maxZoom:19,detectRetina:true}).addTo(lmap)}else loadMapData();
}
function renderMap(){
  ensureMap();
  const list=filtered(),vac=$('#vac-only').checked;
  const pts=list.filter(l=>l.lat!=null).map(l=>({l,p:[l.lat,l.lng]}));
  const chosen=pts.filter(x=>!vac||x.l.occ==='Absentee');
  const {start,out:allStops}=routeOrder(chosen),out=allStops.slice(0,10),moreStops=allStops.length-out.length;
  if(lmap){
    setTimeout(()=>lmap.invalidateSize(),0);
    pinLayer.clearLayers();routeLayer.clearLayers();
    L.marker(start,{keyboard:false,icon:L.divIcon({className:'you',html:`<span class="dot"></span><b>Start · ${START[county].name}</b>`,iconSize:null,iconAnchor:[9,9]})}).addTo(routeLayer);
    if(routeOn&&out.length)L.polyline([start,...out.map(o=>o.p)],{color:'#0E697C',weight:4,opacity:.85,dashArray:'2 9',lineCap:'round'}).addTo(routeLayer);
    pts.forEach(({l,p})=>{const idx=routeOn?out.findIndex(o=>o.l===l):-1,dim=vac&&l.occ!=='Absentee';
      const m=L.marker(p,{icon:pinIcon(l,idx,dim),title:l.addr,alt:l.addr,riseOnHover:true,zIndexOffset:1000}).addTo(pinLayer);
      m.bindTooltip(`<b>${esc(l.addr)}</b><br>${esc(l.city.split(',')[0])} · ${occTxt(l)}<br>${gapOf(l)==null?esc(l.cty)+' County':gapOf(l)>0?k(gapOf(l))+' below area':'Above area value'} · sale in ${daysTo(l.sale)} days${l.approx?'<br><i>Approximate location</i>':''}`,{direction:'top',className:'pin-tip'});
      m.on('click',()=>openLead(l.id));m.on('keypress',e=>{if(e.originalEvent.key==='Enter')openLead(l.id)})});
    if(!lmap._fitted&&pts.length){lmap.fitBounds(L.latLngBounds([start,...pts.map(x=>x.p)]).pad(.12));lmap._fitted=true}
    if(routeOn&&out.length)lmap.fitBounds(L.latLngBounds([start,...out.map(o=>o.p)]).pad(.12));
  }
  $('#map-legend').innerHTML=`<span><i style="background:#0E697C"></i>Owner lives there</span><span><i style="background:#E07C40"></i>Absentee owner</span><span><i style="background:#8E8580"></i>Not checked yet</span><span><i style="background:${MAPC.hwyCase}"></i>Highway</span>`;
  const mi=out.reduce((a,o)=>a+o.leg,0),mins=Math.round(mi/30*60+out.length*8);
  const gdir=out.length?'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin='+START[county].ll.join(',')+'&destination='+encodeURIComponent(out[Math.min(out.length,10)-1].l.addr+', '+out[Math.min(out.length,10)-1].l.city)+(out.length>1?'&waypoints='+encodeURIComponent(out.slice(0,Math.min(out.length,10)-1).map(o=>o.l.addr+', '+o.l.city).join('|')):''):'';
  $('#route-sum').innerHTML=routeOn&&out.length?`<b style="font-family:var(--f-display);font-size:22px;color:var(--navy)">${out.length} stops · about ${mi.toFixed(0)} mi · ${Math.floor(mins/60)}h ${mins%60}m</b><br>Road miles are estimated. Includes about 8 minutes at each house.${moreStops>0?` Showing the 10 nearest of ${allStops.length} (Google Maps takes 10 stops). Pick one county above to plan another area.`:''}<br><a class="b3 sea sm" style="margin-top:10px" href="${gdir}" target="_blank" rel="noopener">${I.route}Open turn-by-turn in Google Maps ↗</a>${out.length>10?'<br><small>Google Maps takes the first 10 stops.</small>':''}`:`${chosen.length} ${vac?'absentee-owner ':''}home${chosen.length===1?'':'s'} on this week's list. Tap a pin to open the lead.`;
  $('#stops').innerHTML=routeOn?out.map((o,i)=>`<div class="stop" data-pin="${o.l.id}"><span class="n">${i+1}</span><div style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(o.l.addr)}</b><small style="color:var(--muted)">${o.l.city.split(',')[0]} · ${occTxt(o.l)}</small></div><span class="mono" style="font-size:13px;color:var(--muted)">${o.leg.toFixed(1)} mi</span></div>`).join(''):'';
  $('#plan-route').innerHTML=routeOn?`${I.x}Clear route`:`${I.route}Plan my drive`;
}
$('#vac-only').addEventListener('change',renderMap);
$('#plan-route').addEventListener('click',()=>{routeOn=!routeOn;renderMap();if(routeOn)toast('Route ready')});
document.addEventListener('click',e=>{const p=e.target.closest('[data-pin]');if(p&&!e.target.closest('#drawer'))openLead(p.dataset.pin)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-pin]'))openLead(e.target.dataset.pin)});

/* ---------- Market pulse ---------- */
function renderPulse(){
  const zips={};LEADS[county].filter(l=>l.val!=null&&(!filters.cty||l.cty===filters.cty)).forEach(l=>{const z=l.city.split(' ').pop(),c=l.city.split(',')[0];(zips[z]=zips[z]||{z,c,vals:[]}).vals.push(l.val)});
  const rows=Object.values(zips).map(o=>{const r=rng(o.z+'pulse');const med=Math.round(o.vals.reduce((a,b)=>a+b,0)/o.vals.length*(.95+r()*.1)/1000)*1000;const chg=+((r()-.35)*9).toFixed(1);const dom=Math.round(18+r()*42);
    const pts=[];let v=100;for(let i=0;i<12;i++){v+=(r()-.5)*2.2+chg/12;pts.push(v)}return {...o,med,chg,dom,pts}}).sort((a,b)=>b.chg-a.chg);
  const up=rows[0],slow=[...rows].sort((a,b)=>b.dom-a.dom)[0];
  $('#pulse-note').innerHTML=`<span class="k">This week's note</span><p><b>${up.c} (${up.z})</b> is the strongest area on your list, with prices up ${up.chg}% over 90 days. Homes in <b>${slow.c} (${slow.z})</b> are taking about ${slow.dom} days to sell, so price flips there a little lower and plan for longer holding costs.</p>`;
  $('#pulse').innerHTML=rows.map((o,i)=>{const W=240,H=56,mn=Math.min(...o.pts),mx=Math.max(...o.pts),x=j=>j/(o.pts.length-1)*(W-8)+4,y=v=>H-6-(v-mn)/(mx-mn||1)*(H-14);const line=o.pts.map((v,j)=>`${j?'L':'M'}${x(j).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');const upc=o.chg>=0;const col=upc?'var(--sea-ink)':'var(--stop)',fill=upc?'var(--sea-soft)':'var(--stop-soft)';
    return `<div class="zip" style="animation:rise .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:${i*60}ms"><div style="display:flex;justify-content:space-between;align-items:start;gap:8px"><div><h3>${o.c}</h3><span class="meta">ZIP ${o.z} · ${o.vals.length} lead${o.vals.length>1?'s':''} this week</span></div><span class="chg ${upc?'u':'d'}">${upc?I.tUp:I.tDn}${Math.abs(o.chg)}%</span></div>
     <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="12-week price trend" data-tip="<b>${o.c}</b><br>12-week median price trend"><path d="${line} L${x(o.pts.length-1)} ${H} L${x(0)} ${H}Z" fill="${fill}"/><path d="${line}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${x(o.pts.length-1)}" cy="${y(o.pts[o.pts.length-1])}" r="3.5" fill="${col}"/></svg>
     <div class="row"><span><span class="k">Median sale</span><br><b class="mono">${k(o.med)}</b></span><span><span class="k">90-day change</span><br><b class="mono">${o.chg>0?'+':''}${o.chg}%</b></span><span><span class="k">Days to sell</span><br><b class="mono">${o.dom}</b></span></div></div>`}).join('');
}

/* ---------- Portfolio ---------- */
const PF=[{id:'pf1',addr:'2410 Bramble Cove Dr',city:'Houston, TX 77084',buy:158000,rehab:46500,sale:289000,days:112,note:'Full kitchen and both baths. Under contract in 9 days.'},{id:'pf2',addr:'915 Sorrel Ridge Ln',city:'Spring, TX 77373',buy:121000,rehab:38200,sale:229500,days:97,note:'Sat vacant 8 months. New roof, vinyl plank floors, paint.'},{id:'pf3',addr:'3307 Kestrel Park Way',city:'Katy, TX 77449',buy:204000,rehab:52800,sale:339000,days:141,note:'Opened up the kitchen wall. Got multiple offers.'}];
function renderPortfolio(){
  const rows=PF.map(p=>{const other=Math.round(p.sale*.08+6500);const profit=p.sale-p.buy-p.rehab-other;return {...p,other,profit,roi:profit/(p.buy+p.rehab+other)*100}});
  const tp=rows.reduce((a,b)=>a+b.profit,0),ad=Math.round(rows.reduce((a,b)=>a+b.days,0)/rows.length),ar=rows.reduce((a,b)=>a+b.roi,0)/rows.length;
  $('#pf-totals').innerHTML=`<div class="tile"><span class="k">Flips done</span><div class="v">${rows.length}</div></div><div class="tile"><span class="k">Total profit</span><div class="v" style="color:var(--sea-ink)">${k(tp)}</div></div><div class="tile"><span class="k">Avg days</span><div class="v">${ad}</div></div><div class="tile"><span class="k">Avg return</span><div class="v">${ar.toFixed(0)}%</div></div>`;
  $('#pf').innerHTML=rows.map((p,i)=>`<article class="pf" style="animation:rise .55s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:${i*80}ms">
    <div class="ba" style="--cut:50%"><div class="layer before">${media((photos['before:'+p.id]||[])[0],p.id,'before')}</div><div class="layer after">${media((photos['after:'+p.id]||[])[0],p.id,'after')}</div><span class="tag l">Before</span><span class="tag r">After</span><span class="handle"></span><input type="range" min="0" max="100" value="50" aria-label="Compare before and after for ${esc(p.addr)}"></div>
    <div class="body"><div style="display:flex;justify-content:space-between;gap:10px;align-items:start"><div style="min-width:0"><h3 style="font-size:19px">${esc(p.addr)}</h3><p class="hint" style="margin:2px 0 0">${p.city}</p></div><span class="pill go">${I.clock}${p.days} days</span></div>
    <div class="trio"><div><div class="k">Bought</div><div class="v">${k(p.buy)}</div></div><div><div class="k">Sold</div><div class="v">${k(p.sale)}</div></div><div><div class="k">Profit</div><div class="v" style="color:var(--sea-ink)">+${k(p.profit)}</div></div></div>
    <p style="font-size:14.5px;color:var(--muted)">${p.note} Rehab ${fmt(p.rehab)}. Return ${p.roi.toFixed(0)}%.</p></div></article>`).join('');
}

/* ---------- Team ---------- */
const BASE_CALLS={eric:6,mac:23,mae:17};
function renderTeam(){
  const list=filtered();
  const stats=TEAM.map(m=>{const mine=list.filter(l=>whoOf(l)===m.id);return {m,mine:mine.length,called:mine.filter(l=>S(l.id).called).length,meet:mine.filter(l=>S(l.id).outcome==='meeting').length}});
  $('#team').innerHTML=stats.map(({m,mine,called,meet},i)=>`<div class="member" style="animation:rise .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:${i*70}ms"><div class="top">${avatar(m)}<div><b style="font-family:var(--f-display);font-size:20px">${m.name}</b><p class="hint" style="margin:0">${m.role}</p></div></div>
    <div class="nums"><div><span class="k">Leads</span><div class="v">${mine}</div></div><div><span class="k">Called</span><div class="v">${called}</div></div><div><span class="k">Meetings</span><div class="v">${meet}</div></div></div></div>`).join('');
  const calls=stats.map(s=>({m:s.m,n:BASE_CALLS[s.m.id]+s.called})).sort((a,b)=>b.n-a.n),mx=Math.max(...calls.map(c=>c.n));
  $('#board').innerHTML=calls.map((c,i)=>`<div class="board-row"><span style="display:flex;align-items:center;gap:8px;font-weight:800">${avatar(c.m)}${c.m.name}</span><span class="trk"><i class="barx-anim" style="width:${c.n/mx*100}%;background:${c.m.col};animation-delay:${i*90}ms"></i></span><b class="mono" style="text-align:right">${c.n}</b></div>`).join('');
}
$('#invite').addEventListener('click',()=>toast('Team invites open with the live app'));

/* ---------- Alerts ---------- */
let alerts=store.get('alerts',{counties:['harris'],maxBid:250000,minSpread:50000,minDays:14,vacantOnly:false,sms:true,push:true,email:false,phone:''});
function alertMatches(){return ALL.filter(l=>alerts.counties.includes(LEADS.harris.includes(l)?'harris':'fulton')&&l.bid<=alerts.maxBid&&(l.val-l.bid)>=alerts.minSpread&&daysTo(l.sale)>=alerts.minDays&&(!alerts.vacantOnly||l.occ==='Absentee')).sort((a,b)=>d(b.filed)-d(a.filed))}
function renderAlerts(fillForm){
  if(fillForm){$('#al-harris').checked=alerts.counties.includes('harris');$('#al-fulton').checked=alerts.counties.includes('fulton');$('#al-bid').value=alerts.maxBid.toLocaleString('en-US');$('#al-spread').value=alerts.minSpread;$('#al-days').value=alerts.minDays;$('#al-vac').checked=alerts.vacantOnly;$('#al-sms').checked=alerts.sms;$('#al-push').checked=alerts.push;$('#al-email').checked=alerts.email;$('#al-phone').value=alerts.phone}
  const m=alertMatches(),ch=[alerts.sms&&'text',alerts.push&&'push',alerts.email&&'email'].filter(Boolean);
  $('#feed-sum').textContent=m.length?`${m.length} lead${m.length>1?'s':''} matched your buy box in the last two weeks.`:'Nothing matched yet. Try widening your buy box.';
  $('#feed').innerHTML=m.map((l,i)=>`<div class="feed-item" data-id-alert="${l.id}" tabindex="0" style="animation:rise .45s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:${i*40}ms"><span class="thumb">${media(cover(l),l.id)}</span><div style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">New lead: ${esc(l.addr)}</b><small>${l.city.split(',')[0]} · ${k(l.val-l.bid)} spread · sale in ${daysTo(l.sale)} days</small><small>${short(l.filed)}, 6:0${i%10} AM${ch.length?' · Sent by '+ch.join(', '):' · Alerts are off'}</small></div></div>`).join('');
}
$('#alerts-view').addEventListener('input',e=>{
  if(!e.target.closest('#alert-form'))return;
  alerts={counties:[$('#al-harris').checked&&'harris',$('#al-fulton').checked&&'fulton'].filter(Boolean),maxBid:parse($('#al-bid').value)||0,minSpread:+$('#al-spread').value,minDays:+$('#al-days').value,vacantOnly:$('#al-vac').checked,sms:$('#al-sms').checked,push:$('#al-push').checked,email:$('#al-email').checked,phone:$('#al-phone').value};
  renderAlerts(false);
});
$('#alert-form').addEventListener('submit',e=>{e.preventDefault();store.set('alerts',alerts);toast('Alerts saved');const b=e.submitter?e.submitter.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0};burst(b.left+b.width/2,b.top,50)});
$('#feed').addEventListener('click',e=>{const f=e.target.closest('[data-id-alert]');if(f)openLead(f.dataset.idAlert)});
$('#feed').addEventListener('keydown',e=>{const f=e.target.closest('[data-id-alert]');if(f&&e.key==='Enter')openLead(f.dataset.idAlert)});

/* ---------- Probate add-on ---------- */
const PROBATE=[{id:'p1',addr:'5108 Heron Bend Dr',city:'Houston, TX 77096',estate:'Estate of L. Moreno',filed:'2026-11-16',val:268000,bd:3,ba:2,sf:1690,occ:'Vacant'},{id:'p2',addr:'1225 Glenmarsh Ct',city:'Pasadena, TX 77503',estate:'Estate of W. Hartley',filed:'2026-11-19',val:204000,bd:3,ba:1.5,sf:1380,occ:'Vacant'},{id:'p3',addr:'7741 Old Mill Crossing',city:'Spring, TX 77379',estate:'Estate of G. Abernathy',filed:'2026-11-23',val:331000,bd:4,ba:2.5,sf:2410,occ:'Unknown'},{id:'p4',addr:'360 Dovetail Ln',city:'Humble, TX 77338',estate:'Estate of R. Okafor',filed:'2026-11-25',val:236000,bd:3,ba:2,sf:1560,occ:'Occupied'}];
function renderProbate(){
  const on=store.get('probateWait',false);
  $('#probate').innerHTML=PROBATE.map((p,i)=>`<article class="card" style="--i:${i};cursor:default"><div class="ph">${house(p.id)}<span class="ribbon">Add-on</span><span class="tl pill glass">Case filed ${short(p.filed)}</span></div>
    <div class="cbody"><div><h3>${esc(p.addr)}</h3><p class="meta">${p.city} · ${p.bd} bd · ${p.ba} ba · ${p.sf.toLocaleString()} sq ft · ${p.occ}</p></div>
    <div class="trio"><div><div class="k">Estate</div><div class="v" style="font-family:var(--f-body);font-size:14px;font-weight:800">${p.estate}</div></div><div><div class="k">Est. value</div><div class="v">${k(p.val)}</div></div><div><div class="k">Heir contact</div><div class="v" style="filter:blur(4px);user-select:none" aria-label="Hidden until the add-on launches">(713) 555-01</div></div></div></div></article>`).join('');
  $('#probate-cta').innerHTML=on?`${I.ok}You're on the list`:`${I.bell}Notify me when probate launches`;
}
$('#probate-cta').addEventListener('click',e=>{const on=!store.get('probateWait',false);store.set('probateWait',on);renderProbate();if(on){toast("You're on the list");const b=e.currentTarget.getBoundingClientRect();burst(b.left+b.width/2,b.top,40)}});

/* ---------- More sheet (phone) ---------- */
function closeMore(){$('#more').classList.remove('open');$('#more').setAttribute('aria-hidden','true');if(!current)$('#scrim').classList.remove('open')}
document.addEventListener('click',e=>{if(e.target.closest('#more-btn')){$('#more').classList.add('open');$('#more').setAttribute('aria-hidden','false');$('#scrim').classList.add('open')}else if(e.target.closest('#more a'))closeMore()});
document.addEventListener('input',e=>{if(e.target.matches('.ba input[type=range]'))e.target.parentElement.style.setProperty('--cut',e.target.value+'%')});

/* ---------- Routing ---------- */
const SECS={all:'leads-view',todo:'leads-view',hot:'leads-view',meeting:'leads-view',calc:'calc-view',map:'map-view',pulse:'pulse-view',probate:'probate-view',portfolio:'portfolio-view',team:'team-view',alerts:'alerts-view'};
function route(){const h=location.hash.slice(1);return SECS[h]?h:'all'}
function renderCurrent(){const r=route();({map:renderMap,pulse:renderPulse,probate:renderProbate,portfolio:renderPortfolio,team:renderTeam,alerts:()=>renderAlerts(true)}[r]||(()=>{}))();renderNav()}
function go(){
  const r=route();if(current)closeLead();if($('#more').classList.contains('open'))closeMore();if(!$('#sheet').hidden)closeSheet();
  Object.values(SECS).forEach(id=>document.getElementById(id).hidden=true);document.getElementById(SECS[r]).hidden=false;
  if(r==='calc'){store.set('calcId6',calcId);buildDealPick();calcId=$('#deal-pick').value;fillCalc(true);renderNav()}
  else if(SECS[r]==='leads-view'){view=r;renderLeads()}
  else renderCurrent();
  sizeW();drawW();window.scrollTo(0,0);
}
addEventListener('hashchange',go);window.FL_APP={state:()=>state,go};
(async()=>{await idbOpen();await idbLoadAll();go();if(!reduce&&!wRaf)wLoop()})();
go();
})();
