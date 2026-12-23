(function(){
const $=s=>document.querySelector(s);
const fmt=n=>n==null||isNaN(n)?'—':(n<0?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const k=n=>n==null||isNaN(n)?'—':(n<0?'−':'')+'$'+(Math.abs(n)>=1e6?(Math.abs(n)/1e6).toFixed(2)+'M':Math.round(Math.abs(n)/1000)+'K');
const store={get(key,d){try{const v=localStorage.getItem('fliplist:'+key);return v?JSON.parse(v):d}catch(e){return d}},set(key,v){try{localStorage.setItem('fliplist:'+key,JSON.stringify(v))}catch(e){}}};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const TODAY=(()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate())})(),dayMs=864e5;
const d=s=>{if(!s)return TODAY;const [y,m,dd]=String(s).slice(0,10).split('-').map(Number);return new Date(y,m-1,dd)};
const daysTo=s=>s?Math.round((d(s)-TODAY)/dayMs):null;
const short=s=>s?d(s).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'TBD';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const LEADS=window.__LEADS,OWNERS=window.__OWNERS;
const OUTCOMES=[['noanswer','No answer'],['hungup','Hung up'],['callback','Call back'],['notinterested','Not interested'],['interested','Interested'],['meeting','Meeting set']];
const outLabel=Object.fromEntries(OUTCOMES);
const COUNTY={MS:'Mississippi',GA:'Georgia'};
const STATES=['MS','GA'];STATES.forEach(s=>LEADS[s]=LEADS[s]||[]);COUNTY.ALL='Mississippi and Georgia';
Object.defineProperty(LEADS,'ALL',{get:()=>STATES.flatMap(s=>LEADS[s]),enumerable:false,configurable:true});
const inSt=(s,st)=>st==='ALL'?STATES.includes(s):s===st;
const ctyName=v=>String(v||'').replace(/^[A-Z]{2}:/,'');
const ctyKey=c=>county==='ALL'?c.st+':'+c.name:c.name;
const ctyHit=(l,v)=>!v||l.cty===v||l.st+':'+l.cty===v;
const cHit=(c,v)=>!!v&&(c.name===v||c.st+':'+c.name===v);
const cSel=()=>filters.cty&&COUNTIES.find(x=>inSt(x.st,county)&&cHit(x,filters.cty));
/* Counties: every county in each state, with coverage status. Hinds and Fulton first. */
const FIRST={MS:'Hinds',GA:'Fulton'};
const STATUS={live:['Live','Leads load automatically from the county'],partial:['Partial','Some notices load automatically; others are added by hand'],manual:['Manual','Leads are added by hand from listings'],not_yet:['Not yet','No free notice source connected yet']};
let COUNTIES=(window.__COUNTIES||[]).slice();
function addShapeCounties(fc){(fc.features||[]).forEach(f=>{const p=f.properties;let c=COUNTIES.find(x=>x.st===p.st&&(x.fips===p.fips||x.name===p.name));if(!c){c={id:p.fips,fips:p.fips,name:p.name,st:p.st,status:null};COUNTIES.push(c)}c.fips=c.fips||p.fips;c.c=p.c;c.shape=f})}
const countiesOf=st=>COUNTIES.filter(c=>inSt(c.st,st)).sort((a,b)=>(b.name===FIRST[b.st])-(a.name===FIRST[a.st])||STATES.indexOf(a.st)-STATES.indexOf(b.st)||a.name.localeCompare(b.name));
const countyOf=l=>COUNTIES.find(c=>c.st===l.st&&c.name===l.cty)||null;
const statusOf=c=>c&&c.status&&STATUS[c.status]?c.status:'not_yet';
const SALE_RULE={GA:'First Tuesday of the month, 10 AM to 4 PM, on the courthouse steps',MS:'Set by each notice, usually at the county courthouse door'};
SALE_RULE.ALL='Georgia sales are the first Tuesday of the month on the courthouse steps. Mississippi sale dates are set by each notice';
const venueOf=l=>isAbsList(l)?null:l.venue||(countyOf(l)||{}).venue||(l.st==='GA'?l.cty+' County Courthouse steps':null);
/* Stages, using PropStream's definitions. A lead shows at its furthest stage only. */
const STAGES={pre:['Pre-Foreclosure','pre','Default document filed (NOD, lis pendens, or notice of sale)'],auction:['Auction','auction','Trustee or sheriff sale notice filed, with a sale date'],reo:['Bank Owned / REO','reo','Lender-owned after a failed auction'],cured:['Cured / Sold','cured','Loan brought current, or sold before the sale'],postponed:['Postponed','auction','Sale date moved; still headed to auction'],cancelled:['Cancelled','cured','Sale cancelled'],sold:['Sold','cured','Sold at or after the sale'],absentee:['Absentee owner','abs','The owner lives somewhere else. No foreclosure sale on file.']};
const LISTED=['pre','auction','postponed','absentee'];
const stageOf=l=>l.stage||(l.sale?'auction':'pre');
// Properties added from the absentee-owner list. They have no foreclosure sale on file, so they show only under "Absentee owners only", with no sale details and no source line.
const isAbsList=l=>stageOf(l)==='absentee';
// Eric asked (Dec 16) to drop pre-foreclosures (behind on the loan, no sale date yet) from the site. Leads stay in the database; the site just doesn't load them.
const notPre=l=>stageOf(l)!=='pre';STATES.forEach(s=>{const keep=LEADS[s].filter(notPre);LEADS[s].splice(0,LEADS[s].length,...keep)});
/* Balance: the lender's figure when public, else the database's estimate from the original loan amount and date.
   Equity and LTV worked out from an estimate are marked ≈ wherever they show. */
const balOf=l=>l.bal!=null?l.bal:l.estBal;
const eqIsEst=l=>l.eq==null&&l.bal==null&&l.estBal!=null,ltvIsEst=l=>l.ltv==null&&l.bal==null&&l.estBal!=null;
const ltvOf=l=>{if(l.ltv!=null)return l.ltv>3?l.ltv/100:l.ltv;const b=balOf(l);return b!=null&&l.val?b/l.val:null};
const eqOf=l=>{if(l.eq!=null)return l.eq;const b=balOf(l);return b!=null&&l.val!=null?l.val-b:null};
const eqPct=l=>{const e=eqOf(l);return e==null||!l.val?null:e/l.val};
const isHighEq=l=>{const p=eqPct(l),t=ltvOf(l),e=eqOf(l);return (p!=null&&p>=.5)||(t!=null&&t<.5)||(e!=null&&e>=100000)};
const isUpside=l=>{const e=eqOf(l);return e!=null&&e<0};
const isAbs=l=>l.absentee===true||l.occ==='Absentee';
const isOOS=l=>l.oos!=null?l.oos:!!(l.mail&&/,\s*([A-Z]{2})\s+\d{5}/.test(l.mail)&&RegExp.$1!==l.st);
/* FEMA flood zone at the map pin, from FEMA's free National Flood Hazard Layer. A job in the fliplist repo saves it for every lead;
   a house page asks FEMA itself when none is saved yet. No FEMA map says so, and a failed lookup stays blank. */
const FLOOD={high:'High risk',moderate:'Moderate risk',low:'Low risk',levee:'Protected by a levee',undetermined:'Not determined by FEMA',unmapped:'No FEMA digital map here'};
const floodTxt=l=>FLOOD[l.flood]?FLOOD[l.flood]+(l.floodZone?` (Zone ${l.floodZone})`:''):null;
const FEMA_ZONES='https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query';
function floodRisk(a){const z=(a.FLD_ZONE||'').trim().toUpperCase(),s=(a.ZONE_SUBTY||'').toUpperCase();
  if((a.SFHA_TF||'').trim().toUpperCase()==='T'||(/^[AV]/.test(z)&&!z.startsWith('AREA')))return 'high';
  if(s.includes('LEVEE'))return 'levee';
  if(z==='B'||(z==='X'&&/\b(0\.2|1) PCT/.test(s)))return 'moderate';
  return z==='X'||z==='C'?'low':'undetermined'}
async function femaZones(lat,lng,meters){
  const p=new URLSearchParams({geometry:lng+','+lat,geometryType:'esriGeometryPoint',inSR:4326,spatialRel:'esriSpatialRelIntersects',outFields:'FLD_ZONE,ZONE_SUBTY,SFHA_TF',returnGeometry:'false',f:'json'});
  if(meters){p.set('distance',meters);p.set('units','esriSRUnit_Meter')}
  const r=await fetch(FEMA_ZONES+'?'+p);if(!r.ok)throw new Error('FEMA map '+r.status);
  const j=await r.json();if(!j.features)throw new Error('FEMA map error');return j.features.map(f=>f.attributes)}
// The zone at the pin, plus whether a high-risk zone starts within 30 m, because a pin can sit on the street.
async function floodLookup(l){
  const order=['high','levee','moderate','undetermined','low'],here=(await femaZones(l.lat,l.lng)).sort((x,y)=>order.indexOf(floodRisk(x))-order.indexOf(floodRisk(y)));
  if(!here.length)return {risk:'unmapped',zone:null,near:null};
  const risk=floodRisk(here[0]);
  return {risk,zone:(here[0].FLD_ZONE||'').trim()||null,near:risk!=='high'&&(await femaZones(l.lat,l.lng,30)).some(x=>floodRisk(x)==='high')}}
const setFlood=(l,f)=>{l.flood=f.risk;l.floodZone=f.zone;l.floodNear=!!f.near};
const femaMap=l=>'https://msc.fema.gov/portal/search?AddressQuery='+encodeURIComponent(l.addr+', '+l.city);
const longDate=s=>!s?'not scheduled yet':d(s).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'});
const asOf=l=>l.asof?new Date(l.asof).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):null;
function badges(l){const s=STAGES[stageOf(l)],b=[`<span class="bdg ${s[1]}" title="${esc(s[2])}">${s[0]}</span>`];
  if(isHighEq(l))b.push('<span class="bdg eq" title="50%+ equity, LTV under 50%, or $100K+ equity">High Equity</span>');
  if(isUpside(l))b.push('<span class="bdg under" title="Loan balance is above the estimated value">Upside-Down</span>');
  if(l.vacant===true&&LISTED.includes(stageOf(l))&&!isAbsList(l))b.push('<span class="bdg zombie" title="Pre-foreclosure and vacant">Zombie Property</span>');
  else if(l.vacant===true)b.push('<span class="bdg vac">Vacant</span>');
  if(isOOS(l))b.push('<span class="bdg abs" title="Owner mailing address is in another state">Out-of-State Owner</span>');
  else if(isAbs(l))b.push('<span class="bdg abs" title="Owner mailing address differs from the property address">Absentee Owner</span>');
  return b.join('')}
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
function house(seed,mode='normal'){if(mode==='before'||mode==='after')return `<div class="stage-ph" style="--ph:url(assets/photos/${mode==='before'?'brick-forest':'brick-porch'}.webp)"></div>`;return `<div class="nophoto" role="img" aria-label="No photo of this house yet"><span>${I.cam}No photo of this house yet</span></div>`}
function houseArt(seed,mode='normal'){
  const r=rng(seed),id='g'+(++uid),pick=a=>a[Math.floor(r()*a.length)];
  const before=mode==='before',after=mode==='after';
  const skies=[['#EBDFC5','#F9F6F0'],['#C7DFD1','#F4F9F6'],['#E6E2DA','#F9F7F3'],['#ACD6BD','#ECF5F0']];
  let sky=pick(skies),body=pick(['#EDE8DE','#E1ECE6','#F2EBDC','#E8EFEB','#F2EFE8']),roof=pick(['#296040','#283B30','#998456','#3B5345','#6C6048']),door=pick(['#DCC695','#296040','#239352','#A87881','#283B30']),lawn='#A9CDB8',lawn2='#8BBA9F',leaf='#239352',leaf2='#29814E',win='#C8E5D4';
  if(before){sky=['#D9D4CF','#ECEBE8'];body='#CBC8C2';roof='#6E6A66';door='#8B7F74';lawn='#C8C29A';lawn2='#AAA291';leaf='#9C9A72';leaf2='#86845F';win='#9FA7A8'}
  const W=400,H=250,yB=200,w=150+r()*70,stories=r()>.55?2:1,h=stories===2?108:74,x0=200-w/2+(r()-.5)*36-(stories===1&&r()>.4?30:0);
  const garage=stories===1&&x0<175;const gable=r()>.45;
  let s=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>`;
  s+=`<rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  {const sx=60+r()*280,sy=40+r()*20,sr=20+r()*10;if(!before)s+=`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#DCC695" opacity=".55"/>`}
  s+=`<path d="M0 ${yB-18} Q 90 ${yB-48} 180 ${yB-22} T 400 ${yB-30} V ${yB} H0Z" fill="${before?'#BDB8B0':'#296040'}" opacity=".13"/>`;
  s+=`<rect y="${yB}" width="${W}" height="${H-yB}" fill="${lawn}"/><rect y="${yB}" width="${W}" height="6" fill="${lawn2}"/>`;
  const dx=x0+w*.5-12;
  s+=`<path d="M${dx-4} ${H} L${dx+4} ${yB} H${dx+28} L${dx+36} ${H}Z" fill="${before?'#B9B2A6':'#E6E2DA'}"/>`;
  if(garage){const gx=x0+w,gw=74;s+=`<rect x="${gx}" y="${yB-56}" width="${gw}" height="56" fill="${body}" stroke="rgba(40,59,48,.08)"/><path d="M${gx-4} ${yB-56} L${gx+gw/2} ${yB-80} L${gx+gw+6} ${yB-56}Z" fill="${roof}"/><rect x="${gx+10}" y="${yB-42}" width="${gw-20}" height="42" fill="${before?'#A9A39B':'#FFFDFB'}" opacity=".9"/>`;for(let i=1;i<4;i++)s+=`<rect x="${gx+10}" y="${yB-42+i*10.5}" width="${gw-20}" height="1.5" fill="rgba(40,59,48,.15)"/>`;s+=`<path d="M${gx+4} ${H} L${gx+10} ${yB} H${gx+gw-10} L${gx+gw+2} ${H}Z" fill="${before?'#B9B2A6':'#E6E2DA'}" opacity=".8"/>`}
  s+=`<rect x="${x0}" y="${yB-h}" width="${w}" height="${h}" fill="${body}"/>`;
  if(r()>.5)s+=`<rect x="${x0+w*.72}" y="${yB-h-60}" width="16" height="40" fill="${roof}" opacity=".85"/>`;
  s+=gable?`<path d="M${x0-14} ${yB-h} L${x0+w/2} ${yB-h-58} L${x0+w+14} ${yB-h}Z" fill="${roof}"/>`:`<path d="M${x0-14} ${yB-h} L${x0+34} ${yB-h-44} L${x0+w-34} ${yB-h-44} L${x0+w+14} ${yB-h}Z" fill="${roof}"/>`;
  s+=`<rect x="${x0-14}" y="${yB-h}" width="${w+28}" height="5" fill="rgba(40,59,48,.18)"/>`;
  const winAt=(x,y,boarded)=>boarded?`<rect x="${x}" y="${y}" width="28" height="24" rx="2" fill="#918B7D"/><rect x="${x-2}" y="${y+6}" width="32" height="4" fill="#767062" transform="rotate(-12 ${x+14} ${y+8})"/><rect x="${x-2}" y="${y+14}" width="32" height="4" fill="#767062" transform="rotate(10 ${x+14} ${y+16})"/>`:`<rect x="${x}" y="${y}" width="28" height="24" rx="2" fill="${win}" stroke="#FFFDFB" stroke-width="3"/><rect x="${x+13}" y="${y}" width="2" height="24" fill="#FFFDFB"/>${after?`<rect x="${x-2}" y="${y+24}" width="32" height="5" rx="2" fill="#DCC695"/>`:''}`;
  s+=winAt(x0+w*.14,yB-58,before&&r()>.3)+winAt(x0+w*.86-28,yB-58,false);
  if(stories===2){s+=winAt(x0+w*.14,yB-100,false)+winAt(x0+w*.5-14,yB-100,before)+winAt(x0+w*.86-28,yB-100,false)}
  s+=`<rect x="${dx}" y="${yB-40}" width="24" height="40" rx="2" fill="${door}"/><circle cx="${dx+19}" cy="${yB-20}" r="1.8" fill="#FFFDFB"/>`;
  const tx=r()>.5?Math.max(18,x0-48):Math.min(W-40,x0+w+(garage?92:30));
  s+=`<rect x="${tx+12}" y="${yB-46}" width="7" height="46" fill="#6E6450"/><circle cx="${tx+16}" cy="${yB-62}" r="26" fill="${leaf}" opacity=".9"/><circle cx="${tx+2}" cy="${yB-48}" r="16" fill="${leaf2}"/><circle cx="${tx+32}" cy="${yB-46}" r="17" fill="${leaf2}" opacity=".95"/>`;
  s+=`<ellipse cx="${x0+18}" cy="${yB+2}" rx="20" ry="9" fill="${leaf2}"/><ellipse cx="${x0+w-18}" cy="${yB+2}" rx="20" ry="9" fill="${leaf2}"/>`;
  if(after){for(let i=0;i<9;i++)s+=`<circle cx="${x0+4+r()*36}" cy="${yB-2+r()*6}" r="2.6" fill="${i%2?'#DCC695':'#EBDFC5'}"/>`;s+=`<rect x="${W-70}" y="${yB-30}" width="4" height="44" fill="#283B30"/><rect x="${W-96}" y="${yB-34}" width="56" height="22" rx="3" fill="#DCC695"/><text x="${W-68}" y="${yB-18}" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="800" font-size="12" fill="#2E2512">SOLD</text>`}
  if(before)s+=`<rect x="${W-80}" y="${yB-24}" width="3" height="36" fill="#6E6A66"/><rect x="${W-100}" y="${yB-30}" width="44" height="18" rx="2" fill="#E5E2DD"/><text x="${W-78}" y="${yB-17}" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="8" fill="#6E6A66">NOTICE</text>`;
  return s+`</svg>`;
}
const media=(src,seed,mode)=>src?(isSv(src)?`<img src="${esc(src)}" alt="${isSat(src)?'Google satellite view of this lot':'Google Street View of this address'}" crossorigin="anonymous"${svOk.has(src)?' class="sv-ok"':''} loading="lazy">`:`<img src="${esc(src)}" alt="" loading="lazy">`):house(seed,mode);

/* ---------- Icons ---------- */
const sv=(p,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I={
 play:sv('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'),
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
 ,gavel:sv('<path d="M14 4l6 6M11.5 6.5l6 6M13 5l-7 7 6 6 7-7"/><path d="M9 15l-6 6"/>'),map:sv('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),pulse:sv('<path d="M3 17l5-5 4 4 8-8"/><path d="M14 8h6v6"/>'),estate:sv('<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>'),
 star:sv('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),team:sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 4.8"/>'),
 bell:sv('<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),more:sv('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',2.4),
 phone:sv('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',2),book:sv('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',2),info:sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',2.2),
 spark:sv('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),mic:sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
 route:sv('<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H17a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h8.5"/>'),seat:sv('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')
};
const VIEWS=[['all','All leads',I.all],['todo','To call',I.todo],['hot','Interested',I.hot],['meeting','Meetings',I.meet]];

/* ---------- Leads ---------- */
let q='';
const PROB={rows:null,err:null,busy:null,shown:60,mainShown:24,q:'',cty:'',stage:'',since:'all',has:''};
let county=window.FL_START_MARKET||'ALL',filters={cty:'',place:'',filed:9999,days:14,spread:1,stage:'',from:'',to:'',equity:false,absentee:false,vacant:false,beds:0,baths:0,fore:true,prob:true,ids:null},area=null,view='all',sortBy='score',layout=store.get('layout2','grid');
const isHot=l=>['interested','meeting'].includes(S(l.id).outcome);
const occTxt=l=>l.occ==='Absentee'?'Absentee owner':l.occ==='Occupied'?'Owner lives there':l.occ||'Occupancy not checked';
const nv=v=>v==null?'—':v;
const bdba=l=>l.bd==null&&l.ba==null?'Beds/baths not listed':`${nv(l.bd)} bd · ${nv(l.ba)} ba`;
const spreadOf=l=>l.bid==null?null:l.val-l.bid-50000;
const priceOf=l=>l.val;
const isHome=l=>!l.ptype||/single|condo|town|multi|mobile/i.test(l.ptype);
const gapOf=l=>l.nbhd==null||priceOf(l)==null?null:l.nbhd-priceOf(l);
const gapPct=l=>gapOf(l)==null?null:gapOf(l)/l.nbhd;
const gapTxt=g=>g==null?'—':g<0?k(-g)+' over':k(g);
const gapLine=l=>{const g=gapOf(l);const src=l.nsrc?`<span class="src">Area value: ${esc(l.nsrc)}${/Zillow/.test(l.nsrc)?'. Data provided by Zillow Group.':''}</span>`:'';return `<p class="gapline${g!=null&&g>0?' good':''}">${g==null?(l.nbhd==null?isAbsList(l)&&!isHome(l)?`This is listed as ${esc(l.ptype.toLowerCase())}, so it isn't compared with area home values.`:'No area value yet for this address.':isAbsList(l)?'No estimated value for this property, so the gap is unknown.':'No value for this house in the county record yet, so the gap is unknown.'):g>0?`<b>${k(g)} below the area value</b> (${Math.round(g/l.nbhd*100)}% under). Based on ${isAbsList(l)?'its estimated value':"the county's appraised value"}.`:`<b>${k(-g)} above the area value.</b> Little room for a flip.`}${src}</p>`};
const daysCls=n=>n==null||n>=20?'go':n>=14?'warn':'stop';
function score(l){const g=gapPct(l);const gs=g==null?.15:Math.max(0,Math.min(1,g/.6));const n=daysTo(l.sale);const ph=Math.max(0,...allPhones(l).map(p=>p[1]))/3;return Math.round(gs*45+Math.min(1,(n??35)/35)*20+ph*15+(isHighEq(l)?10:0)+(isAbs(l)?10:l.occ==='Occupied'?5:0))}
const scoreCol=s=>s>=70?'var(--sea)':s>=50?'var(--coral)':'#C4BFB6';
function inArea(l){if(!area)return true;if(l.lat==null)return false;if(area.type==='circle')return miles(area.c,[l.lat,l.lng])*1609.34<=area.r;
  const p=area.pts,x=l.lng,y=l.lat;let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const yi=p[i][0],xi=p[i][1],yj=p[j][0],xj=p[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside}return inside}
function matches(l,f,st){const age=l.hasFiled===false||!l.filed?null:Math.round((TODAY-d(l.filed))/dayMs),gp=gapOf(l);
  return inSt(l.st,st)&&stageOf(l)!=='pre'&&(isAbsList(l)?!!(f.absentee||f.ids):f.fore!==false)&&(!f.ids||f.ids.includes(l.id))&&LISTED.includes(stageOf(l))&&ctyHit(l,f.cty)&&(!f.place||l.town===f.place||l.zip===f.place)
    &&(f.filed>=9999||(age!=null&&age<=f.filed))&&(!f.days||l.sale==null||daysTo(l.sale)>=f.days)&&(!f.from||(l.sale&&l.sale>=f.from))&&(!f.to||(l.sale&&l.sale<=f.to))
    &&(!f.stage||stageOf(l)===f.stage)&&(!f.beds||(l.bd!=null&&l.bd>=f.beds))&&(!f.baths||(l.ba!=null&&l.ba>=f.baths))&&(!f.equity||isHighEq(l))&&(!f.absentee||isAbs(l))&&(!f.vacant||l.vacant===true)
    &&(f.spread===0||(f.spread===1?(gp==null||gp>0):(gp!=null&&gp>=f.spread)))}
function filtered(){return LEADS[county].filter(l=>matches(l,filters,county)&&inArea(l))}
const inView=l=>view==='all'||(view==='todo'&&!S(l.id).called)||(view==='hot'&&isHot(l))||(view==='meeting'&&S(l.id).outcome==='meeting');
/* Shared team photos — MLS listing photos (Eric's flexmls), hosted by the MLS photo service so the same photo shows on every PC. A photo added on this device still wins for that lead. */
const SHARED_PHOTOS={
 '3132 Woodside Dr':'https://cdn.resize.sparkplatform.com/mu/1024x768/true/20210917114140741417000000-o.jpg',
 '3342 Longwood Dr':'https://cdn.resize.sparkplatform.com/mu/1024x768/true/20230327203527451310000000-o.jpg',
 '648 N Utica St':'https://cdn.resize.sparkplatform.com/mu/1024x768/true/20210917040931319866000000-o.jpg',
 '415 W Hill Dr':'https://cdn.resize.sparkplatform.com/mu/1024x768/true/20210917105459106058000000-o.jpg',
 '5941 Lake Trace Cir':'https://cdn.resize.sparkplatform.com/mu/1024x768/true/20210917110325815243000000-o.jpg',
 '3815 Meadow Ln':'https://cdn.resize.sparkplatform.com/mu/1024x768/true/20210930095719479208000000-o.jpg',
 '1292 Wooddell Dr':'https://cdn.resize.sparkplatform.com/mu/1024x768/true/20210916214247714800000000-o.jpg'};
/* Google Street View: a real street photo of each lead's address, loaded live from Google every time (Google's terms don't allow saving copies).
   Off until config.js has streetViewKey. Google answers "not found" when it has no street photo there, and the card then shows "No photo". */
const SV_KEY=((window.FLIPLIST_CONFIG||{}).streetViewKey||'').trim(),svBad=new Set();
const isSv=src=>typeof src==='string'&&/^https:\/\/maps\.googleapis\.com\/maps\/api\/(streetview|staticmap)/.test(src);
const isSat=src=>typeof src==='string'&&src.startsWith('https://maps.googleapis.com/maps/api/staticmap');
function streetView(l){if(!SV_KEY)return null;
  const where=l.addr&&/^\d/.test(l.addr)?`${l.addr}, ${l.city}`:(l.lat!=null&&l.lng!=null?`${l.lat},${l.lng}`:null);if(!where)return null;
  const u='https://maps.googleapis.com/maps/api/streetview?size=640x400&source=outdoor&return_error_code=true&location='+encodeURIComponent(where)+'&key='+encodeURIComponent(SV_KEY);
  if(!svBad.has(u))return u;
  // No street photo here: show Google's satellite photo of the lot instead (needs "Maps Static API" turned on for the same key).
  const s='https://maps.googleapis.com/maps/api/staticmap?size=640x400&scale=2&zoom=20&maptype=satellite&center='+encodeURIComponent(where)+'&markers='+encodeURIComponent('color:0x997C3E|'+where)+'&key='+encodeURIComponent(SV_KEY);
  return svBad.has(s)?null:s}
function svFail(t){svBad.add(t.getAttribute('src'));
  const box=t.parentElement;t.remove();if(box&&!box.querySelector(':scope>img,:scope>svg,:scope>.nophoto'))box.insertAdjacentHTML('afterbegin',house());
  clearTimeout(svT);svT=setTimeout(()=>{if(!$('#leads-view').hidden)renderLeads();if(current)paintDrawer()},400)}
document.addEventListener('error',e=>{const t=e.target;if(t instanceof HTMLImageElement&&isSv(t.getAttribute('src')))svFail(t)},true);let svT=0;
// Google answers a refused request (daily limit, key problem) with a flat grey "can't load Google Maps" picture, and Chrome shows it
// instead of firing an error. Street View images stay hidden until a small sample proves they aren't that flat grey card.
const svOk=new Set();
function svFlatGrey(img){try{const c=document.createElement('canvas');c.width=16;c.height=10;const g=c.getContext('2d');g.drawImage(img,0,0,16,10);
  const d=g.getImageData(0,0,16,10).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-224)<10&&Math.abs(d[i+1]-224)<10&&Math.abs(d[i+2]-224)<10)n++;return n>=0.8*(d.length/4)}catch(e){return false}}
document.addEventListener('load',e=>{const t=e.target;if(!(t instanceof HTMLImageElement))return;const u=t.getAttribute('src');if(!isSv(u))return;
  if(svFlatGrey(t))return svFail(t);svOk.add(u);t.classList.add('sv-ok')},true);
const sharedPhoto=l=>l.photo||SHARED_PHOTOS[l.addr]||null;
const sharedList=l=>[sharedPhoto(l),streetView(l)].filter(Boolean);
const allPhotos=l=>[...(photos[l.id]||[]),...sharedList(l)];
const cover=l=>{const p=allPhotos(l);return p.length?p[0]:null};

function renderNav(all){
  all=all||filtered();
  const c={all:all.length,todo:all.filter(l=>!S(l.id).called).length,hot:all.filter(isHot).length,meeting:all.filter(l=>S(l.id).outcome==='meeting').length};
  const cur=route(),a=(v,lab,ic,extra='')=>`<a class="nav-btn" href="#${v}" aria-current="${cur===v}">${ic}<span>${lab}</span>${extra}</a>`;
  const EX=[['map','Map areas and drive route',I.map],['pulse','Market pulse',I.pulse]];
  const na=alertItems().length+freshLeads(1).length;const TL=[['lists','Saved lists',I.star,LISTS.length?`<span class="ct">${LISTS.length}</span>`:''],['alerts','Alerts',I.bell,na?`<span class="ct">${na}</span>`:''],['calc','Flip Calculator',I.calc],['portfolio','Flip portfolio',I.star],['team','Team',I.team]];if(window.FL_ADMIN)TL.unshift(['inbox','To check',I.todo,INBOX.length?`<span class="ct">${INBOX.length}</span>`:'']);
  const week=VIEWS.map(([v,lab,ic])=>a(v,lab,ic,`<span class="ct">${c[v]}</span>`)).join('');
  const ex=EX.map(x=>a(...x)).join(''),tl=TL.map(x=>a(...x)).join('');
  // Desktop: a website-style top menu. The main pages sit in the bar; the rest open from "More".
  const tb=(v,lab,extra='')=>`<a class="nav-btn" href="#${v}" aria-current="${cur===v}"><span>${lab}</span>${extra}</a>`;
  const top=[['all','Leads',`<span class="ct">${c.all}</span>`],['todo','To call',`<span class="ct">${c.todo}</span>`],['map','Map'],['calc','Calculator'],['lists','Saved lists'],['alerts','Alerts',na?`<span class="ct">${na}</span>`:'']];
  if(window.FL_ADMIN)top.push(['inbox','To check',INBOX.length?`<span class="ct">${INBOX.length}</span>`:'']);
  const rest=[['hot','Interested',`<span class="ct">${c.hot}</span>`],['meeting','Meetings',`<span class="ct">${c.meeting}</span>`],['pulse','Market pulse'],['portfolio','Flip portfolio'],['team','Team']];
  const moreOn=rest.some(r=>r[0]===cur),wasOpen=!!document.querySelector('#side-all details[open]');
  const sn=(v,lab,ic,extra='')=>`<a class="nav-btn" href="#${v}" aria-current="${cur===v}">${ic||''}<span>${lab}</span>${extra}</a>`,ct=n=>`<span class="ct">${n}</span>`;
  const groups=[['Leads',[['all','All leads',I.all,ct(c.all)],['todo','To call',I.todo,ct(c.todo)],['hot','Interested',I.hot,ct(c.hot)],['meeting','Meetings',I.meet,ct(c.meeting)]].concat(window.FL_ADMIN?[['inbox','To check',I.todo,INBOX.length?ct(INBOX.length):'']]:[])],
    ['Tools',[['map','Map',I.map],['calc','Flip calculator',I.calc],['lists','Saved lists',I.star,LISTS.length?ct(LISTS.length):''],['alerts','Alerts',I.bell,na?ct(na):''],['pulse','Market pulse',I.pulse]]],
    ['More',[['portfolio','Flip portfolio',I.star],['team','Team',I.team]]]];
  $('#side-all').innerHTML=`<div class="sidenav">${groups.map(([g,items])=>`<p class="navlabel">${g}</p>${items.map(x=>sn(...x)).join('')}`).join('')}<p class="navlabel">Help</p><button class="nav-btn" type="button" data-flippy>${I.info}<span>Ask Flippy</span></button><a class="nav-btn" href="how-to.html">${I.play}<span>How-to videos</span></a><a class="nav-btn" href="learn.html">${I.book}<span>Learn the basics</span></a><a class="nav-btn" href="about.html">${I.info}<span>About FlipList</span></a>${window.FL_BILLING&&window.FL_BILLING.has_stripe?`<button class="nav-btn" type="button" data-billing-portal>${I.star}<span>Manage billing</span></button>`:''}</div>`;
  const inMore=!['all','map','calc','alerts'].includes(cur);
  $('#tabs').innerHTML=a('all','Leads',I.all,`<span class="ct">${c.all}</span>`)+a('map','Map',I.map)+a('calc','Calculator',I.calc)+a('alerts','Alerts',I.bell)+`<button class="nav-btn" id="more-btn" aria-current="${inMore}">${I.more}<span>More</span></button>`;
  $('#more').innerHTML=`<span class="grab"></span><p class="navlabel">This week</p>${week}<p class="navlabel">Explore</p>${ex}<p class="navlabel">Tools</p>${tl}<p class="navlabel">Help</p><a class="nav-btn" href="how-to.html">${I.play}<span>How-to videos</span></a>`;
  return c;
}
const counted={};
function countUp(el,to,key,fmtFn=v=>Math.round(v)){const from=counted[key]??0;counted[key]=to;if(reduce||from===to){el.textContent=fmtFn(to);return}const t0=performance.now(),dur=700;(function f(t){const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=fmtFn(from+(to-from)*e);if(p<1)requestAnimationFrame(f)})(t0)}
function emptyMsg(){if(filters.fore===false)return filters.prob?'No probate leads match. Check Foreclosure sales on the right to see houses too.':'Check Foreclosure sales or Probates on the right to see leads.';if(filters.ids)return 'None of your checked houses are on the list right now.';const c=filters.cty&&cSel(),s=c?statusOf(c):null;
  if(c&&s==='not_yet')return `${c.name} County is not covered yet: ${c.note||STATUS.not_yet[1].toLowerCase()}. Pick a Live county, or check back.`;
  if(!LEADS[county].length){const on=countiesOf(county).filter(x=>['live','partial'].includes(statusOf(x))).map(x=>x.name+' County');return on.length?`No ${COUNTY[county]} leads yet. ${on.join(', ')} ${on.length===1?'is':'are'} connected, and new filings show up here as they're found.`:`No ${COUNTY[county]} leads yet. No county here is connected to a notice source yet. Each county's status is shown under the picker.`}
  return 'No leads match these filters. Try a longer filing window, any sale date, or Show all.'}
function renderHeader(all,c){
  $('#syncrow').innerHTML=`<span class="glass-chip"><span class="live"></span>${ALL.filter(l=>!isAbsList(l)).length} real leads: county foreclosure notices and auction listings · Updated ${window.FL_UPDATED||'Tue, Dec 1'}</span><span class="glass-chip" data-tip="<b>County seats</b><br>Only 10 subscribers per county, so the same owners don't get called by everyone.">${I.seat}Your seat: ${SEATS[county][0]} of ${SEATS[county][1]} taken</span>`;
  const called=all.length-c.todo,pct=all.length?called/all.length:0;
  const dates=[...new Set(all.map(l=>l.sale).filter(Boolean))].sort();
  $('#h-county').textContent=(filters.ids?'Your checked houses · ':'')+(area?area.label+' · ':'')+(filters.place?filters.place+', ':'')+(filters.cty?ctyName(filters.cty)+' County, '+(cSel()||{st:county}).st:COUNTY[county])+' · Week of '+(window.FL_WEEK||'Nov 30');
  $('#h-title').innerHTML=c.todo?`<b id="hc">${c.todo}</b> ${c.todo===1?'owner':'owners'} left to call`:'Every owner on this list has been called';
  $('#h-sub').textContent=all.length?`${all.length} ${all.length===1?'lead':'leads'} ${dates.length>1?`with sales from ${short(dates[0])} to ${short(dates[dates.length-1])}`:dates.length?`selling at auction ${short(dates[0])}`:'with no sale date yet'}${filters.days&&dates.length?`, ${dates.length===all.map(l=>l.sale).filter(Boolean).length&&all.every(l=>l.sale)?'each':'dated ones'} at least ${filters.days} days out`:''}${filters.spread?', priced below their area value':''}.${filters.spread===1&&all.some(l=>gapOf(l)==null)?` ${all.filter(l=>gapOf(l)==null).length} still need a house value.`:''}`:emptyMsg();
  const R=17,C=2*Math.PI*R;
  $('#stats').innerHTML=`<div class="stat ring"><svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="${R}" stroke="var(--blush)"/><circle cx="23" cy="23" r="${R}" stroke="var(--sea)" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}" style="transition:stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)"/></svg><div><span class="k">Called</span><div class="v"><span id="sc1">0</span><small> / ${all.length}</small></div></div></div><div class="stat"><span class="k">Interested</span><div class="v" id="sc2">0</div></div><div class="stat"><span class="k">Meetings</span><div class="v" id="sc3">0</div></div>`;
  countUp($('#sc1'),called,'c');countUp($('#sc2'),c.hot,'h');countUp($('#sc3'),c.meeting,'m');
}
const kOr=v=>v==null?'—':k(v);
const venueLine=l=>{const v=venueOf(l);return `<p class="sale-line">${I.gavel}<span>${l.sale?`Sale ${longDate(l.sale)}${l.time?', '+esc(l.time):''} · ${v?esc(v):'Venue stated in the notice'}`:'No sale scheduled yet'+(v?' · '+esc(v):'')}</span></p>`};
const asofLine=l=>`<p class="asof">Data as of ${asOf(l)||'—'} · ${esc(l.srcName||'County record')}</p>`;
function card(l,i){
  // Listing-style card: photo with tags, the big number (how far below the area value), then beds/baths/sq ft, address and sale.
  const st=S(l.id),n=daysTo(l.sale),gp=gapOf(l),sc=score(l),np=allPhotos(l).length,stg=stageOf(l);
  const stageName={pre:'Pre-foreclosure',auction:'Foreclosure sale',postponed:'Sale postponed',cancelled:'Sale cancelled',cured:'Cured or sold',reo:'Bank-owned',sold:'Sold',absentee:'Absentee owner'}[stg]||STAGES[stg][0];
  const spec=[l.bd!=null?l.bd+' bd':null,l.ba!=null?l.ba+' ba':null,l.sf?l.sf.toLocaleString()+' sq ft':null].filter(Boolean);
  return `<article class="card lc${st.called?' called':''}" style="--i:${i}" data-id="${l.id}" tabindex="0" aria-label="${esc(l.addr)}, ${esc(stageName)}, ${isAbsList(l)?'no foreclosure sale on file':n==null?'no sale date yet':'sale in '+n+' days'}, ${gp==null?'value not matched':k(gp)+' below area value'}">
   <div class="ph">${media(cover(l),l.id)}
     <label class="tl lc-pick" data-pick="${l.id}"><input type="checkbox"${isPicked(l.id)?' checked':''} aria-label="Save ${esc(l.addr)} to My picks"><span class="pk-box" aria-hidden="true"></span><span>${isPicked(l.id)?'Saved':'Save'}</span></label>
     <span class="tr"><button class="pill cam" data-upload="${l.id}" aria-label="Add photos of ${esc(l.addr)}">${I.cam}${np?np:'Add'}</button></span>
     <span class="bl lc-days ${daysCls(n)}">${isAbsList(l)?'Out-of-state owner':n==null?'No sale date yet':n+(n===1?' day':' days')+' to sale'}</span>
     <span class="br">${avatarOf(l)}</span>
   </div>
   <div class="cbody">
     <p class="lc-kind">${isAbsList(l)?I.all:I.gavel}${esc(stageName)}${isAbsList(l)&&l.ptype?' · '+esc(l.ptype):''}</p>
     <p class="lc-price">${gp==null?`<b class="none">${isAbsList(l)?(l.val!=null?k(l.val)+' est. value':'No value yet'):'Value not matched yet'}</b>`:gp>0?`<b>${k(gp)}</b><span>below area value</span>`:`<b class="over">${k(-gp)}</b><span>over area value</span>`}<span class="lc-score" data-tip="<b>Deal score ${sc}</b><br>Gap below area value, time left, equity, phone match and owner, rolled into one number.">Score ${sc}</span></p>
     <p class="lc-vals"${l.val!=null&&l.valSrc?` title="This house: ${esc(l.valSrc)}"`:''}><b>Area ${kOr(l.nbhd)}</b> · <b>This house ${kOr(l.val)}</b></p>
     <p class="lc-spec">${spec.length?spec.join('<i>|</i>'):'Beds, baths and size not listed'}</p>
     ${l.flood==='high'?`<p class="lc-flood">${I.warn}High flood risk${l.floodZone?' (Zone '+esc(l.floodZone)+')':''}</p>`:''}
     <h3 class="lc-addr">${esc(l.addr)}, <span>${esc(l.city)}</span></h3>
     <p class="lc-stage"><i class="pp-dot ${stg}"></i><span>${isAbsList(l)?'No foreclosure sale on file'+(l.listPrice!=null?' · Listed for '+k(l.listPrice):''):l.sale?'Sale '+short(l.sale)+(l.time?', '+esc(l.time):''):'No sale date yet'}${l.open!=null?' · Opening bid '+k(l.open):''}</span></p>
     <div class="cfoot"><span class="status ${st.outcome?'s-'+st.outcome:''}">${l.dnc&&!st.outcome?'Do not call':st.outcome?outLabel[st.outcome]:'Not called'}</span>
       ${(n=>`<button class="b3 sm callbtn${n?'':' nonum'}" type="button" data-call="${l.id}" aria-label="${n?`Call the owner, ${n} ${n===1?'number':'numbers'}`:'No phone number yet'}">${I.phone}${n?`Call <span class="cnum">${n}</span>`:'No number yet'}</button>`)(allPhones(l).length)}</div>
   </div></article>`;
}
function row(l){
  const st=S(l.id),n=daysTo(l.sale),sp=spreadOf(l);
  return `<div class="lrow${st.called?' called':''}" tabindex="0" data-id="${l.id}" aria-label="${esc(l.addr)}, sale in ${n} days">
    <button class="check" role="checkbox" aria-checked="${!!st.called}" aria-label="Mark ${esc(l.addr)} as called" data-check="${l.id}"><span>${I.check}</span></button>
    <span class="thumb">${media(cover(l),l.id)}</span>
    <div class="addr"><b>${esc(l.addr)}</b><small>${STAGES[stageOf(l)][0]} · ${esc(l.city)}${isAbsList(l)?'':' · '+short(l.sale)}${venueOf(l)?' · '+esc(venueOf(l)):''}</small></div>
    <span class="pill ${daysCls(n)}">${n==null?'—':n+'d'}</span>
    <div class="num">${fmt(l.nbhd)}<small>Area value</small></div>
    <div class="num">${fmt(priceOf(l))}<small>Est. value</small></div>
    <div class="num lsp" style="color:${gapOf(l)==null?'var(--muted)':gapOf(l)>0?'var(--sea-ink)':'var(--stop)'};font-weight:600">${gapTxt(gapOf(l))}<small>Below area value</small></div>
    <span class="status ${st.outcome?'s-'+st.outcome:''}">${l.dnc&&!st.outcome?'Do not call':st.outcome?outLabel[st.outcome]:'Not called'}</span></div>`;
}
function renderLeads(){
  const all=filtered(),c=renderNav(all);renderHeader(all,c);
  const items=all.filter(inView).filter(l=>!q||(l.addr+' '+l.city+' '+l.cty+' County').toLowerCase().includes(q)).sort((a,b)=>sortBy==='days'?(daysTo(a.sale)??1e9)-(daysTo(b.sale)??1e9):sortBy==='bid'?(a.open??1e12)-(b.open??1e12):sortBy==='filed'?d(b.filed)-d(a.filed):sortBy==='spread'?(gapOf(b)??-1e12)-(gapOf(a)??-1e12):score(b)-score(a));
  $('#view-title').textContent=VIEWS.find(v=>v[0]===view)[1];
  $('#lay-grid').setAttribute('aria-pressed',layout==='grid');$('#lay-list').setAttribute('aria-pressed',layout==='list');
  const pItems=leadProbates();
  let h;
  if(!items.length&&!pItems.length){const msg=q?`No lead on this list matches "${esc(q)}".`:{todo:'You called every owner on this list. A new list lands Monday.',hot:'No interested owners yet. When a call goes well, mark it Interested and it shows up here.',meeting:'No meetings yet. Mark a call as Meeting set to see it here.',all:emptyMsg()}[view];h=`<div class="empty">${I.wave}<p>${msg}</p></div>`}
  else{const ps=pItems.slice(0,PROB.mainShown),more=pItems.length-ps.length;
    h=(layout==='grid'||!items.length?`<div class="gallery mixed">${items.map(card).join('')}${ps.map(probCard).join('')}</div>`:`<div class="list">${items.map(row).join('')}</div>${ps.length?`<div class="gallery mixed" style="margin-top:20px">${ps.map(probCard).join('')}</div>`:''}`)
      +(more>0?`<div class="pr-more"><button type="button" class="b3 ghost" data-more-prob>Show ${Math.min(24,more)} more probate leads</button></div>`:'')}
  $('#leads').innerHTML=h;
  paintFilterBar();
}
$('#lay-grid').addEventListener('click',()=>{layout='grid';store.set('layout2',layout);renderLeads()});
$('#lay-list').addEventListener('click',()=>{layout='list';store.set('layout2',layout);renderLeads()});
$('#q-search').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();$('#q-x').hidden=!e.target.value;renderLeads();suggest(e.target.value)});
/* ---------- Search suggestions: places (county, city, ZIP) and houses, matched letters in bold ---------- */
const FDEF={filed:9999,days:14,spread:1,stage:'',from:'',to:'',equity:false,absentee:false,vacant:false,beds:0,baths:0,fore:true,prob:true,ids:null};
const AC_IC={county:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5l5-2 6 2 5-2v16l-5 2-6-2-5 2z"/><path d="M9 3v16M15 5v16"/></svg>',
  city:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  house:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>'};
AC_IC.zip=AC_IC.city;
let acItems=[],acSel=-1;
const hl=(t,qq)=>{t=String(t||'');const i=qq?t.toLowerCase().indexOf(qq):-1;return i<0?esc(t):esc(t.slice(0,i))+'<b>'+esc(t.slice(i,i+qq.length))+'</b>'+esc(t.slice(i+qq.length))};
const acPool=()=>LEADS.ALL.filter(l=>matches(l,{...FDEF,cty:'',place:''},'ALL'));
function suggest(raw){
  const qq=String(raw||'').trim().toLowerCase(),box=$('#q-ac');
  if(qq.length<2){closeAc();return}
  const pool=acPool(),hit=t=>String(t||'').toLowerCase().includes(qq),starts=t=>String(t||'').toLowerCase().startsWith(qq)?0:1;
  const nIn=fn=>pool.filter(fn).length;
  const cty=COUNTIES.filter(c=>STATES.includes(c.st)&&(hit(c.name)||hit(c.name+' county'))).map(c=>({t:'county',c,n:nIn(l=>l.cty===c.name&&l.st===c.st)})).sort((a,b)=>(b.n>0)-(a.n>0)||starts(a.c.name)-starts(b.c.name)||a.c.name.localeCompare(b.c.name)).slice(0,4);
  const towns=[...new Map(pool.filter(l=>l.town&&hit(l.town)).map(l=>[l.st+'|'+l.town,l])).values()].map(l=>({t:'city',v:l.town,st:l.st,n:nIn(x=>x.town===l.town&&x.st===l.st)})).sort((a,b)=>starts(a.v)-starts(b.v)||b.n-a.n).slice(0,4);
  const zips=[...new Map(pool.filter(l=>l.zip&&String(l.zip).startsWith(qq)).map(l=>[l.zip,l])).values()].map(l=>({t:'zip',v:String(l.zip),st:l.st,town:l.town,n:nIn(x=>x.zip===l.zip)})).slice(0,4);
  const houses=pool.filter(l=>hit(l.addr)).sort((a,b)=>starts(a.addr)-starts(b.addr)).slice(0,5).map(l=>({t:'house',l}));
  const places=[...cty.filter(x=>x.n),...towns,...zips,...cty.filter(x=>!x.n)].slice(0,7);acItems=[...places,...houses];acSel=-1;
  const cnt=n=>n?`${n} ${n===1?'house':'houses'} on the list`:'0 houses right now';
  let i=0;const item=it=>{const id='ac-'+(i++);
    if(it.t==='house'){const l=it.l;return `<button type="button" role="option" class="ac-i house" id="${id}" aria-selected="false"><span class="ic">${AC_IC.house}</span><span class="tx"><span>${hl(l.addr,qq)}</span><small>${esc(l.city)}${l.sale?' · Sale '+esc(short(l.sale)):''}</small></span><span class="ty">House</span></button>`}
    const label=it.t==='county'?hl(it.c.name+' County',qq)+', '+it.c.st:it.t==='city'?hl(it.v,qq)+', '+it.st:hl(it.v,qq)+(it.town?' · '+esc(it.town)+', '+it.st:'');
    return `<button type="button" role="option" class="ac-i" id="${id}" aria-selected="false"><span class="ic">${AC_IC[it.t]}</span><span class="tx"><span>${label}</span><small>${it.n?'🟢 ':'🔴 '}${cnt(it.n)}</small></span><span class="ty">${{county:'County',city:'City',zip:'ZIP'}[it.t]}</span></button>`};
  box.innerHTML=acItems.length?(places.length?`<p class="ac-h">Places</p>${places.map(item).join('')}`:'')+(houses.length?`<p class="ac-h">Houses</p>${houses.map(item).join('')}`:''):`<p class="ac-none">No place or house matches "${esc(raw.trim())}". Check the spelling, or try a ZIP.</p>`;
  box.hidden=false;$('#q-search').setAttribute('aria-expanded','true');$('#q-search').removeAttribute('aria-activedescendant');
}
function closeAc(){const b=$('#q-ac');if(!b)return;b.hidden=true;b.innerHTML='';acItems=[];acSel=-1;$('#q-search').setAttribute('aria-expanded','false');$('#q-search').removeAttribute('aria-activedescendant')}
function markAc(n){const bs=[...document.querySelectorAll('#q-ac .ac-i')];if(!bs.length)return;acSel=(n+bs.length)%bs.length;bs.forEach((b,j)=>b.setAttribute('aria-selected',j===acSel));bs[acSel].scrollIntoView({block:'nearest'});$('#q-search').setAttribute('aria-activedescendant',bs[acSel].id)}
function pickAc(n){const it=acItems[n];if(!it)return;closeAc();
  if(it.t==='house'){openLead(it.l.id);return}
  const st=it.t==='county'?it.c.st:it.st;if(!inSt(st,county))county='ALL';
  area=null;q='';$('#q-search').value='';$('#q-x').hidden=true;
  if(it.t==='county'){filters.cty=ctyKey(it.c);filters.place='';toast(`Showing ${it.c.name} County, ${it.c.st}`)}
  else{filters.cty='';filters.place=it.v;toast(`Showing ${it.v}`)}
  if(typeof lmap!=='undefined'&&lmap)lmap._fitted=false;
  fillPicker();renderLeads();buildDealPick();
  $('#results').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}
$('#q-search').addEventListener('keydown',e=>{const open=!$('#q-ac').hidden;
  if(e.key==='ArrowDown'){e.preventDefault();if(!open)suggest(e.target.value);markAc(acSel+1)}
  else if(e.key==='ArrowUp'&&open){e.preventDefault();markAc(acSel-1)}
  else if(e.key==='Enter'){e.preventDefault();if(open&&acSel>=0)pickAc(acSel);else closeAc()}
  else if(e.key==='Escape'&&open){e.preventDefault();closeAc()}});
$('#q-search').addEventListener('focus',e=>{if(e.target.value.trim().length>=2)suggest(e.target.value)});
$('#q-ac').addEventListener('mousedown',e=>e.preventDefault());
$('#q-ac').addEventListener('click',e=>{const b=e.target.closest('.ac-i');if(b)pickAc([...document.querySelectorAll('#q-ac .ac-i')].indexOf(b))});
document.addEventListener('click',e=>{if(!e.target.closest('.bigsearch'))closeAc()});
$('#q-x').addEventListener('click',()=>{$('#q-search').value='';q='';$('#q-x').hidden=true;closeAc();renderLeads();$('#q-search').focus()});
/* ---------- Right side: Show me (Foreclosures, Probates, Absentee owners). Pre-foreclosures (no sale date yet) are not listed: Eric asked to drop that category. ---------- */
function paintFilterBar(){const base={...filters,absentee:false,fore:true},pool=LEADS[county].filter(l=>matches(l,base,county)&&inArea(l)),ab=LEADS[county].filter(l=>matches(l,{...base,absentee:true},county)&&inArea(l)).length,nfore=pool.length;
  $('#t-fore').checked=filters.fore!==false;$('#t-prob').checked=!!filters.prob;$('#t-abs').checked=!!filters.absentee;
  $('#t-fore-n').textContent=`${nfore} ${nfore===1?'house':'houses'} · auction date set`;$('#t-prob-n').textContent=PROB.rows?`${PROB.rows.length.toLocaleString()} estates · Mississippi`:PROB.err?'Could not load right now':'Estate records · Mississippi';$('#t-abs-n').textContent=`${ab} ${ab===1?'house':'houses'} · owner lives somewhere else`}
[['#t-fore','fore'],['#t-prob','prob'],['#t-abs','absentee']].forEach(([id,k])=>$(id).addEventListener('change',e=>{filters[k]=e.target.checked;if(k==='absentee')fillPicker();if(k==='prob'){PROB.mainShown=24;if(e.target.checked)loadProbate()}renderLeads();buildDealPick()}));
$('#sort').addEventListener('change',e=>{sortBy=e.target.value;renderLeads()});
let uploadFor=null;
$('#leads').addEventListener('click',e=>{
  const u=e.target.closest('[data-upload]');if(u){e.stopPropagation();uploadFor=u.dataset.upload;$('#up-lead').click();return}
  const pk=e.target.closest('[data-pick]');if(pk){e.stopPropagation();if(e.target.matches('input'))togglePick(pk.dataset.pick,e.target.checked);return}
  const cb=e.target.closest('[data-call]');if(cb){e.stopPropagation();openCall(cb.dataset.call);return}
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

const radio=n=>(document.querySelector(`input[name="${n}"]:checked`)||{value:''}).value;
const setRadio=(n,v)=>{const r=document.querySelector(`input[name="${n}"][value="${v}"]`);if(r)r.checked=true};
function readQuery(){county=$('#q-state').value;filters={...filters,cty:$('#q-county').value,place:$('#q-place').value};if(typeof lmap!=='undefined'&&lmap)lmap._fitted=false}
const inPick=l=>!isAbsList(l)||!!filters.absentee;
function fillPicker(){
  $('#q-state').innerHTML=['ALL',...STATES].map(s=>`<option value="${s}">${s==='ALL'?'All States':COUNTY[s]}${(n=>n?` (${n})`:'')(LEADS[s].filter(inPick).length)}</option>`).join('');$('#q-state').value=county;
  const cs=countiesOf(county),cnt=c=>LEADS[county].filter(l=>l.cty===c.name&&l.st===c.st&&inPick(l)).length;
  $('#q-county').innerHTML=`<option value="">All ${cs.length} counties</option>`+[...cs].sort((x,y)=>(cnt(y)>0)-(cnt(x)>0)).map(c=>`<option value="${esc(ctyKey(c))}">${esc(c.name)} County${county==='ALL'?', '+c.st:''} · ${cnt(c)?'🟢 '+cnt(c)+(cnt(c)===1?' house':' houses'):'🔴 0'}</option>`).join('');$('#q-county').value=filters.cty;
  const pool=LEADS[county].filter(l=>ctyHit(l,filters.cty)&&inPick(l)),towns=[...new Set(pool.map(l=>l.town).filter(Boolean))].sort(),zips=[...new Set(pool.map(l=>l.zip).filter(Boolean))].sort();
  $('#q-place').innerHTML=`<option value="">Any city or ZIP</option>`+(towns.length?`<optgroup label="City">${towns.map(t=>`<option>${esc(t)}</option>`).join('')}</optgroup>`:'')+(zips.length?`<optgroup label="ZIP">${zips.map(z=>`<option>${esc(z)}</option>`).join('')}</optgroup>`:'');$('#q-place').value=filters.place;
  paintFilterBar();
  renderStatus();
}
function renderStatus(){if(!$('#cstatus'))return;
  const c=filters.cty&&cSel();
  if(!c){const cs=countiesOf(county),by=s=>cs.filter(x=>statusOf(x)===s).length;$('#cstatus').innerHTML=`<span class="st-chip st-live"><i></i>${by('live')} Live</span><span class="st-chip st-partial"><i></i>${by('partial')} Partial</span><span class="st-chip st-not_yet"><i></i>${by('not_yet')} Not yet</span><span>${esc(SALE_RULE[county])}.</span>`;return}
  const s=statusOf(c);
  $('#cstatus').innerHTML=`<span class="st-chip st-${s}" title="${esc(STATUS[s][1])}"><i></i>${STATUS[s][0]}</span><span>${esc(c.note||STATUS[s][1])}</span>${c.srcName?`<span>Source: ${c.srcUrl?`<a href="${esc(c.srcUrl)}" target="_blank" rel="noopener">${esc(c.srcName)} ↗</a>`:esc(c.srcName)}</span>`:''}${c.asof?`<span>Data as of ${new Date(c.asof).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</span>`:''}<span>Sale: ${esc(c.venue||c.rule||SALE_RULE[c.st])}${c.seat&&!(c.venue||'').includes(c.seat.split(' /')[0])?' ('+esc(c.seat)+')':''}</span>`;
}
$('#q-state').addEventListener('change',()=>{county=$('#q-state').value;filters.cty='';filters.place='';area=null;fillPicker()});
$('#q-county').addEventListener('change',()=>{filters.cty=$('#q-county').value;filters.place='';fillPicker()});
$('#query').addEventListener('submit',e=>{e.preventDefault();applyNow()});
function applyNow(){readQuery();fillPicker();renderLeads();buildDealPick()}
['#q-state','#q-county','#q-place'].forEach(sel=>$(sel).addEventListener('change',applyNow));
$('#q-clear').addEventListener('click',()=>{county=window.FL_START_MARKET||'ALL';filters={...FDEF,cty:'',place:''};area=null;q='';$('#q-search').value='';$('#q-x').hidden=true;closeAc();fillPicker();renderLeads();buildDealPick();$('#q-search').focus()});


/* ---------- Staff: add leads found by hand, update a lead's status ---------- */
const ADMIN=window.FL_ADMIN||null;
let INBOX=[],INBOX_PICK=null;
function loadInbox(){if(!ADMIN||!ADMIN.inbox)return;ADMIN.inbox().then(r=>{INBOX=r||[];renderNav();if(route()==='inbox')renderInbox()}).catch(()=>{})}
function renderInbox(){const box=$('#inbox');if(!box)return;
  if(!INBOX.length){box.innerHTML=`<div class="panel"><p class="hint" style="margin:0">Nothing to check. Notices without a street address show up here.</p></div>`;return}
  box.innerHTML=INBOX.map(n=>{const c=COUNTIES.find(x=>x.id===n.county_id);const sum=(n.raw&&n.raw.ai_summary)||'';
    return `<article class="ib"><h3>${esc(c?c.name+' County, '+c.st:n.county_id)}${n.city?' · '+esc(n.city):''}</h3>
      <p class="meta">${n.sale_on?'Sale '+longDate(n.sale_on):'No sale date'}${n.lender?' · '+esc(n.lender):''}${n.published_on?' · Published '+short(n.published_on):''}</p>
      ${sum?`<p class="sum">${esc(sum)}</p>`:''}
      <div class="row">${n.source_url?`<a class="b3 ghost sm" href="${esc(n.source_url)}" target="_blank" rel="noopener">Open notice</a>`:''}<button class="b3 sea sm" type="button" data-ib-add="${esc(n.id)}">Add as lead</button><button class="b3 ghost sm" type="button" data-ib-dis="${esc(n.id)}">Dismiss</button></div></article>`}).join('')}
document.addEventListener('click',async e=>{const a=e.target.closest('[data-ib-add]'),d=e.target.closest('[data-ib-dis]');if(!a&&!d)return;
  const n=INBOX.find(x=>x.id===(a||d).dataset[a?'ibAdd':'ibDis']);if(!n)return;
  if(a){INBOX_PICK=n.id;openAdd({county_id:n.county_id,city:n.city,zip:n.zip,sale_on:n.sale_on,sale_time:n.sale_time,sale_venue:n.sale_venue,lender:n.lender,notice_type:n.notice_type,source:'NoticeRegistry',source_url:n.source_url,notes:(n.raw&&n.raw.ai_summary)||''});return}
  d.disabled=true;try{await ADMIN.setInbox(n.id,'dismissed');INBOX=INBOX.filter(x=>x.id!==n.id);renderInbox();renderNav();toast('Notice dismissed.')}catch(err){d.disabled=false;toast('Not saved: '+(err.message||err))}});
const realCounties=st=>countiesOf(st).filter(c=>!/^\d+$/.test(c.id));
const AF=[['county_id','County','county',1],['address','Address','text',1,'Starts with the house number'],['city','City'],['zip','ZIP'],['sale_on','Sale date','date'],['sale_time','Sale time','text',0,'Blank uses the county default'],['sale_venue','Sale venue','text',0,'Blank uses the county default'],['opening_bid','Opening Bid','money'],['default_amount','Default Amount','money'],['notice_type','Notice type'],['filed_on','Filed on','date'],['lender','Lender'],['owner_name','Owner name'],['original_loan','Original loan','money'],['original_loan_date','Original loan date','date'],['vacant','Vacant','yn'],['vacant_source','How you know it is vacant'],['arv','ARV','money'],['arv_source','ARV source'],['source','Found on','text',0,'For example Auction.com'],['source_url','Link to the listing or notice','url'],['notes','Notes','area']];
const STAGE_DB={pre:'pre_foreclosure',auction:'auction',postponed:'postponed',cancelled:'cancelled',cured:'cured_sold',reo:'reo',sold:'sold'};
function fieldHtml([key,lab,type='text',req,hint],val,pre){const id=pre+'-'+key,v=val==null?'':String(val);let input;
  if(type==='county')input=`<select id="${id}" name="${key}" required>${STATES.map(s=>`<optgroup label="${COUNTY[s]}">${realCounties(s).map(c=>`<option value="${esc(c.id)}" ${c.id===v?'selected':''}>${esc(c.name)} County, ${s}</option>`).join('')}</optgroup>`).join('')}</select>`;
  else if(type==='yn')input=`<select id="${id}" name="${key}"><option value="" ${v===''?'selected':''}>Not checked</option><option value="true" ${v==='true'?'selected':''}>Yes</option><option value="false" ${v==='false'?'selected':''}>No</option></select>`;
  else if(type==='stage')input=`<select id="${id}" name="${key}">${Object.entries(v==='absentee'?{...STAGE_DB,absentee:'absentee'}:STAGE_DB).map(([a,b])=>`<option value="${b}" ${b===v?'selected':''}>${STAGES[a][0]}</option>`).join('')}</select>`;
  else if(type==='area')input=`<textarea id="${id}" name="${key}" rows="3">${esc(v)}</textarea>`;
  else input=`<input id="${id}" name="${key}" type="${type==='date'?'date':type==='url'?'url':'text'}" ${type==='money'?'inputmode="decimal" data-money="1"':''} ${req?'required':''} value="${esc(v)}" autocomplete="off">`;
  return `<div class="field${type==='area'?' wide':''}"><label for="${id}">${lab}${req?' *':''}</label>${input}${hint?`<small class="hint" style="margin:0">${hint}</small>`:''}</div>`}
const readVal=el=>{const v=el.value.trim();if(el.name==='vacant')return v===''?'':v==='true';if(el.dataset.money)return v===''?'':Number(v.replace(/[^0-9.]/g,''));return v};
function replaceLeads(by,owners){for(const s of STATES)LEADS[s].splice(0,LEADS[s].length,...(by[s]||[]).filter(notPre));ALL.splice(0,ALL.length,...STATES.flatMap(s=>LEADS[s]));Object.assign(OWNERS,owners);fillPicker();go()}
window.FL_REPLACE=replaceLeads;
function upsertLead(l,owner){for(const s of STATES){const i=LEADS[s].findIndex(x=>x.id===l.id);if(i>=0)LEADS[s].splice(i,1)}if(notPre(l))(LEADS[l.st]=LEADS[l.st]||[]).push(l);const j=ALL.findIndex(x=>x.id===l.id);j>=0?ALL.splice(j,1,l):ALL.push(l);OWNERS[l.id]=owner}
function openAdd(pre){if(!pre||pre instanceof Event){pre=null;INBOX_PICK=null}
  const def=(realCounties(county).find(c=>cHit(c,filters.cty))||realCounties(county)[0]||{}).id;
  $('#add-form').innerHTML=`<h3 id="af-title" style="font-size:22px">Add a lead found by hand</h3><p class="hint" style="margin:0">For houses found on auction or notice sites. If the same house is already open in that county, it's merged into that lead instead of added twice.</p>
    <div class="af-grid">${AF.map(f=>fieldHtml(f,pre&&pre[f[0]]!=null?pre[f[0]]:f[0]==='county_id'?def:'','af')).join('')}</div>
    <p class="af-msg" id="af-msg" role="status"></p><div class="checks"><button class="b3 sea" type="submit">Add lead</button><button class="b3 ghost" type="button" id="af-close">Close</button></div>`;
  $('#add-modal').hidden=false;document.body.style.overflow='hidden';$('#af-address').focus()}
function closeAdd(){$('#add-modal').hidden=true;document.body.style.overflow=''}
$('#add-lead').addEventListener('click',openAdd);
$('#add-modal').addEventListener('click',e=>{if(e.target.id==='add-modal'||e.target.closest('#af-close'))closeAdd()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#add-modal').hidden)closeAdd()});
$('#add-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,msg=$('#af-msg'),btn=f.querySelector('button[type=submit]');
  const p={};f.querySelectorAll('[name]').forEach(el=>{const v=readVal(el);if(v!==''&&!(typeof v==='number'&&isNaN(v)))p[el.name]=v});
  if(!/^\d+[A-Za-z]?\s+\S/.test(p.address||'')){msg.className='af-msg bad';msg.textContent='The address must start with the house number, like "1234 Oak St".';$('#af-address').focus();return}
  btn.disabled=true;msg.className='af-msg';msg.textContent='Saving…';
  try{const r=await ADMIN.add(p);msg.textContent=r&&r.message?r.message:({added:'Lead added.',updated:'That house was already open, so it was updated.',already_there:'That house is already on the list.'}[r&&r.status]||'Saved.');
    if(r&&r.id){const {lead,owner}=await ADMIN.fetchOne(r.id);upsertLead(lead,owner);fillPicker();renderLeads()}
    if(r&&r.id&&INBOX_PICK){const pick=INBOX_PICK;INBOX_PICK=null;try{await ADMIN.setInbox(pick,'added',r.id)}catch(_){}INBOX=INBOX.filter(x=>x.id!==pick);renderNav();if(route()==='inbox')renderInbox()}
    if(r&&r.status==='added'){f.querySelectorAll('[name]').forEach(el=>{if(el.name!=='county_id')el.value=''});btn.textContent='Add another';$('#af-address').focus()}}
  catch(err){msg.className='af-msg bad';msg.textContent='Not saved: '+(err.message||err)}finally{btn.disabled=false}});
const UF=[['stage','Stage','stage'],['sale_on','Sale date','date'],['sale_time','Sale time'],['sale_venue','Sale venue'],['opening_bid','Opening Bid','money'],['default_amount','Default Amount','money'],['loan_balance','Loan balance (actual)','money'],['original_loan','Original loan amount','money'],['original_loan_date','Original loan date','date'],['vacant','Vacant','yn'],['vacant_source','How you know it is vacant'],['arv','ARV','money'],['arv_source','ARV source'],['notes','Notes','area']];
const curOf=l=>({stage:l.stageRaw||STAGE_DB[stageOf(l)],sale_on:l.sale||'',sale_time:l.time||'',sale_venue:l.venue||'',opening_bid:l.open??'',default_amount:l.def??'',loan_balance:l.bal??'',original_loan:l.bid??'',original_loan_date:l.loanDate||'',vacant:l.vacant==null?'':l.vacant,vacant_source:l.vacSrc||'',arv:l.arv??'',arv_source:l.arvSrc||'',notes:l.notes||''});
/* Where staff can read the original loan amount off the recorded deed, by hand. Type it into "Original loan amount"
   and "Original loan date" below, and the site estimates the balance, equity and LTV (marked ≈). */
function deedHelp(l){if(isAbsList(l)||(l.bid!=null&&l.loanDate))return '';
  const m=/^DOT (\d+)-(\d+)$/.exec(l.ref||''),link=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  let how='';
  if(l.st==='MS'&&/desoto/i.test(l.cty))how=`Find the deed of trust on ${link('https://landrecords.desotocountyms.gov/AcclaimWeb/search/SearchTypeBookPage','DeSoto land records')}${m?`: search <b>Book ${m[1]}, Page ${m[2]}</b>`:' by the owner\'s name'}. The loan amount is on its first page.`;
  else if(l.st==='GA'&&/fulton/i.test(l.cty))how=`Find the security deed on ${link('https://search.gsccca.org/RealEstate/','GSCCCA')} (needs your GSCCCA login) by the owner's name. The loan amount is on its first page.`;
  else if(l.url)how=`Check the ${link(esc(l.url),'notice')} for the original loan amount and date.`;
  return how?`<p class="hint" style="margin:8px 0 0"><b>Loan amount missing.</b> ${how} Type it below and the balance, equity and LTV fill in as estimates.</p>`:''}
function staffBox(l){const c=curOf(l);return `<div class="d-sec"><details class="staff-box"${l.review?' open':''}><summary>Staff: update this lead${l.review?' · needs review':''}</summary>
  ${l.review?'<p class="hint" style="margin:8px 0 0">Added by hand. Owner, APN and value fill in after the parcel lookup matches it.</p>':''}
  ${deedHelp(l)}
  <form id="su-form" data-id="${l.id}" style="display:grid;gap:12px;margin-top:10px"><div class="af-grid">${UF.map(f=>fieldHtml(f,c[f[0]],'su')).join('')}</div>
  <p class="hint" style="margin:0">Clear a box and save to remove that value.</p><p class="af-msg" id="su-msg" role="status"></p><button class="b3 sea" type="submit">Save changes</button></form></details></div>`}
document.addEventListener('submit',async e=>{if(e.target.id!=='su-form')return;e.preventDefault();const f=e.target,id=f.dataset.id,l=byId(id),c=curOf(l),msg=$('#su-msg'),p={};
  f.querySelectorAll('[name]').forEach(el=>{const v=readVal(el);if(String(v)!==String(c[el.name]))p[el.name]=v});
  if(!Object.keys(p).length){msg.textContent='Nothing changed.';return}
  msg.className='af-msg';msg.textContent='Saving…';
  try{const r=await ADMIN.update(id,p);const {lead,owner}=await ADMIN.fetchOne(id);upsertLead(lead,owner);current=lead;paintDrawer();renderLeads();toast(r&&r.message?r.message:'Lead updated')}
  catch(err){msg.className='af-msg bad';msg.textContent='Not saved: '+(err.message||err)}});

/* ---------- Saved lists + CSV ---------- */
const listsApi=window.FL_LISTS||{load:async()=>store.get('lists',[]),save:async l=>{const a=store.get('lists',[]);if(!l.id){l.id='l'+Date.now();l.created=new Date().toISOString()}const i=a.findIndex(x=>x.id===l.id);i<0?a.unshift(l):a[i]=l;store.set('lists',a);return l},remove:async id=>store.set('lists',store.get('lists',[]).filter(x=>x.id!==id))};
let LISTS=[];
const listFilters=()=>({...filters,state:county,area:area?{type:area.type,pts:area.pts,c:area.c,r:area.r,label:area.label}:null});
function leadsFor(li){if(li.filters&&li.filters.picks)return (li.ids||[]).map(byId).filter(Boolean);const f=li.filters||{},st=f.state||'MS',prev=area;area=f.area||null;const out=(LEADS[st]||[]).filter(l=>matches(l,{days:0,spread:0,filed:9999,...f},st)&&inArea(l));area=prev;return out}
function suggestName(){const parts=[filters.cty?ctyName(filters.cty):COUNTY[county].split(' ·')[0],filters.place,area&&area.label];const ms=[...new Set(filtered().filter(l=>l.sale).map(l=>d(l.sale).toLocaleDateString('en-US',{month:'long'})))];return parts.filter(Boolean).join(', ')+(ms.length===1?` · ${ms[0]} sales`:'')}
$('#save-list').addEventListener('click',()=>{const n=filtered().length;$('#sl-name').value=suggestName();$('#sl-count').textContent=`${n} ${n===1?'lead':'leads'} match right now.`;$('#savebar').hidden=false;$('#sl-name').focus();$('#sl-name').select()});
$('#sl-cancel').addEventListener('click',()=>$('#savebar').hidden=true);
$('#savebar').addEventListener('submit',async e=>{e.preventDefault();const ls=filtered(),li={name:$('#sl-name').value.trim(),filters:{...listFilters(),names:Object.fromEntries(ls.map(l=>[l.id,l.addr]))},ids:ls.map(l=>l.id),seen:ls.map(l=>l.id)};
  try{const s=await listsApi.save(li);LISTS.unshift(s);$('#savebar').hidden=true;renderNav();toast(`Saved “${s.name}”`)}catch(err){toast('Could not save the list: '+(err.message||err))}});
const csvCell=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function exportCsv(ls,name){
  const H=['Address','City','State','ZIP','County','Stage','Notice type','Filed','Sale date','Sale time','Sale venue','Days to sale','Opening bid','Default amount','Est. value','Est. value source','Area value','Below area value','Original loan','Loan balance','Est. balance','Est. balance note','ARV','ARV source','Equity','LTV %','Owner','Owner mailing address','Absentee owner','Vacant','Flood risk','FEMA flood zone','High-risk flood zone nearby','APN','Source','Source link','Data as of'];
  const rows=ls.map(l=>[l.addr,l.town,l.st,l.zip,l.cty,STAGES[stageOf(l)][0],l.ntype,l.hasFiled===false?'':l.filed,l.sale,l.time,venueOf(l),daysTo(l.sale),l.open,l.def,l.val,l.val!=null?l.valSrc:null,l.nbhd,gapOf(l),l.bid,l.bal,l.estBal,l.estBalNote,l.arv,l.arvSrc,eqOf(l),ltvOf(l)==null?'':Math.round(ltvOf(l)*100),OWNERS[l.id],l.mail,isAbs(l)?'Yes':l.absentee===false?'No':'',l.vacant===true?'Yes':l.vacant===false?'No':'',l.flood?FLOOD[l.flood]:'',l.floodZone,l.flood&&l.flood!=='unmapped'?(l.floodNear||l.flood==='high'?'Yes':'No'):'',l.parcel,l.srcName,l.url,l.asof?String(l.asof).slice(0,10):'']);
  const csv=[H,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download=(name||'fliplist').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast(`Exported ${ls.length} ${ls.length===1?'lead':'leads'}`)}
$('#export-csv').addEventListener('click',()=>exportCsv(filtered().filter(inView),suggestName()));
/* ---------- Call: phone list (caller ID) and the call result ---------- */
let callFor=null,callLast=null;
const telOf=p=>'tel:'+String(p).replace(/[^\d+]/g,'');
function openCall(id){const l=byId(id);if(!l)return;callFor=id;callLast=document.activeElement;const st=S(id),ph=allPhones(l),own=OWNERS[id]||'Owner of record';
  $('#cs-body').innerHTML=`<p class="cs-kicker">Call the owner</p><h2 id="cs-title">${esc(own)}</h2><p class="cs-addr">${esc(l.addr)}, ${esc(l.city)}${l.sale?' · Sale '+short(l.sale):''}</p>
   ${l.dnc?`<p class="cs-warn">${I.warn}This number is on a do-not-call list. Check before you dial.</p>`:''}
   <p class="cs-h">Phone numbers</p>
   ${ph.length?`<div class="cs-nums">${ph.map(([p,src,t,by])=>`<a class="cs-num" href="${esc(telOf(p))}" data-dial="${esc(id)}"><span class="ic">${I.phone}</span><span class="tx"><b>${esc(p)}</b><small>${esc(t||'Phone')} · ${src>=3?'matched in 3 sources':src?src+' source'+(src>1?'s':''):'added by hand'}${by?' · added by '+esc(by):''}</small></span><span class="go">Call</span></a>`).join('')}</div>`:`<p class="cs-none">We don't have a phone number for this owner yet. Our team adds numbers as we find them, and you can add one yourself on the house's page.</p>`}
   <label class="cs-h" for="cs-out">How did the call go?</label>
   <select id="cs-out"><option value="">Not called yet</option>${OUTCOMES.map(([v,lab])=>`<option value="${v}"${st.outcome===v?' selected':''}>${lab}</option>`).join('')}</select>
   <div class="cs-acts"><button class="b3" type="button" id="cs-save">Save</button><button class="b3 ghost" type="button" id="cs-page">Open the house's page</button></div>`;
  const sh=$('#callsheet');sh.hidden=false;document.body.classList.add('fp-lock');requestAnimationFrame(()=>sh.classList.add('open'));setTimeout(()=>{const f=sh.querySelector('.cs-num')||$('#cs-out');f&&f.focus()},60)}
function closeCall(){const sh=$('#callsheet');if(sh.hidden)return;sh.classList.remove('open');document.body.classList.remove('fp-lock');setTimeout(()=>{sh.hidden=true},reduce?0:220);callLast&&callLast.focus&&callLast.focus()}
document.addEventListener('click',e=>{const sh=$('#callsheet');if(!sh||sh.hidden)return;
  if(e.target.closest('[data-cs-close]')){closeCall();return}
  if(e.target.closest('#cs-save')){const st=S(callFor),v=$('#cs-out').value;st.outcome=v||null;st.called=!!v;save();closeCall();renderLeads();toast(v?'Saved: '+outLabel[v]:'Marked as not called');return}
  if(e.target.closest('#cs-page')){const id=callFor;closeCall();openLead(id);return}});
document.addEventListener('keydown',e=>{const sh=$('#callsheet');if(!sh||sh.hidden)return;if(e.key==='Escape'){e.preventDefault();closeCall()}
  if(e.key==='Tab'){const f=[...sh.querySelectorAll('a,button,select')];const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});

/* ---------- My picks: the checkbox on each card saves the house to a team list ---------- */
const picksList=()=>LISTS.find(li=>li.filters&&li.filters.picks);
const isPicked=id=>{const li=picksList();return !!(li&&(li.ids||[]).includes(id))};
let pickQ=Promise.resolve();
function togglePick(id,on){const l=byId(id);
  pickQ=pickQ.then(async()=>{let li=picksList();const ids=new Set(li?li.ids||[]:[]);on?ids.add(id):ids.delete(id);
    const names={...((li&&li.filters&&li.filters.names)||{})};if(on&&l)names[id]=l.addr;
    const next={...(li||{name:'My picks'}),filters:{picks:true,state:'ALL',names},ids:[...ids],seen:[...ids]};
    try{const saved=await listsApi.save(next);if(li)Object.assign(li,saved);else LISTS.unshift(saved);toast(on?'Saved to My picks':'Removed from My picks')}
    catch(err){toast('Could not save: '+(err.message||err))}
    renderNav();renderLeads();if(route()==='lists')renderLists()})}
function renderLists(){
  $('#lists').innerHTML=LISTS.length?LISTS.map(li=>{const n=leadsFor(li).length,f=li.filters||{};return `<div class="list-card"><h3>${esc(li.name)}</h3><div class="cnt">${n}<small style="font-size:14px;color:var(--muted);font-weight:600"> ${n===1?'lead':'leads'} now</small></div>
    <p class="hint" style="margin:0">${f.picks?'Houses you checked on the Leads page':esc([f.cty?ctyName(f.cty)+' County':COUNTY[f.state||'MS'],f.place,f.area&&f.area.label,f.stage&&STAGES[f.stage][0],f.equity&&'High Equity',f.absentee&&'Absentee Owner',f.vacant&&'Vacant'].filter(Boolean).join(' · '))}</p>
    <div class="row"><button class="b3 sm" data-lopen="${li.id}">Open</button><button class="b3 ghost sm" data-lcsv="${li.id}">Export CSV</button><button class="b3 ghost sm" data-ldel="${li.id}">Delete</button></div></div>`}).join(''):`<div class="empty">${I.wave}<p>No saved lists yet. Filter the Leads page or draw an area on the map, then choose Save list.</p></div>`;
}
$('#lists').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const li=LISTS.find(x=>x.id===(b.dataset.lopen||b.dataset.lcsv||b.dataset.ldel));if(!li)return;
  if(b.dataset.lopen&&li.filters&&li.filters.picks){county='ALL';filters={...FDEF,cty:'',place:'',ids:[...(li.ids||[])]};area=null;fillPicker();location.hash='all';renderLeads();return}
  if(b.dataset.lopen){const f=li.filters||{};county=f.state||'MS';filters={cty:'',place:'',filed:9999,days:0,spread:0,stage:'',from:'',to:'',equity:false,absentee:false,vacant:false,beds:0,baths:0,...f};delete filters.state;delete filters.area;delete filters.names;area=f.area||null;fillPicker();location.hash='all';renderLeads()}
  else if(b.dataset.lcsv)exportCsv(leadsFor(li),li.name);
  else if(b.dataset.ldel){if(b.dataset.confirm!=='1'){b.dataset.confirm='1';b.textContent='Tap again to delete';return}try{await listsApi.remove(li.id);LISTS=LISTS.filter(x=>x!==li);renderLists();renderNav();toast('List deleted')}catch(err){toast('Could not delete: '+(err.message||err))}}});

/* ---------- Lead drawer ---------- */
/* Property page helpers */
const iso8=v=>{const x=d(v);x.setDate(x.getDate()+1);return x.getFullYear()+String(x.getMonth()+1).padStart(2,'0')+String(x.getDate()).padStart(2,'0')};
function ptable(rows){return `<table class="pp-table"><tbody>${rows.reduce((a,r,i)=>{if(i%2===0)a.push([]);a[a.length-1].push(r);return a},[]).map(pair=>`<tr>${pair.map(([k2,v,blank])=>`<th scope="row">${k2}</th><td${v==null||v===''?' class="blank"':''}>${v==null||v===''?esc(blank||'—'):esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
function flags(l){const out=[];
  if(l.dnc)out.push(['stop','Do not call','Contact the estate instead. See the research notes.']);
  if(isAbs(l))out.push(['info','Absentee owner','The owner\'s mailing address is somewhere else.']);
  else if(l.absentee===false||l.occ==='Occupied')out.push(['warn','Owner lives there','Treat it as occupied. Don\'t disturb the people living there; trespassing is a crime.']);
  if(l.flood==='high')out.push(['warn','High-risk flood area','FEMA maps this location in Zone '+(l.floodZone||'A')+'. Lenders usually require flood insurance here, so get a quote before you '+(isAbsList(l)?'make an offer.':'bid.')]);
  else if(l.floodNear)out.push(['warn','High-risk flood area close by','A FEMA high-risk zone starts within about 100 feet of the map pin. Check the FEMA map for the house itself.']);
  if(l.vacant===true)out.push(['info','Vacant',l.vacSrc?'Source: '+l.vacSrc:isAbsList(l)?'Listed as vacant. Check in person before you count on it.':'Marked vacant by staff.']);
  out.push(['warn','Title and liens not checked',isAbsList(l)?'Run a title search before you make an offer.':'Other liens may survive the sale. Run a title search before you bid.']);
  return `<ul class="pp-flags">${out.map(([t,h,p])=>`<li class="${t}">${t==='stop'||t==='warn'?I.warn:I.ok}<div><b>${esc(h)}</b><span>${esc(p)}</span></div></li>`).join('')}</ul>`}
function floodBox(l,msg){return `<p style="margin:0;font-weight:600">${esc(floodTxt(l)||msg||(l.lat==null?'Not checked: no map location for this house yet':'Checking FEMA\'s map…'))}</p>
  <p class="hint" style="margin:6px 0 0">From FEMA's map at this home's map location, not a survey of the house. <a href="${esc(femaMap(l))}" target="_blank" rel="noopener" style="color:var(--deep);font-weight:700">Check FEMA's official map ↗</a></p>`}
async function loadFlood(l){
  if(l.flood||l.lat==null)return;let msg='';
  try{setFlood(l,await floodLookup(l))}catch(e){msg='Couldn\'t reach FEMA\'s map right now'}
  if(current!==l||!$('#flood-box'))return;$('#flood-box').innerHTML=floodBox(l,msg);$('#flags-box').innerHTML=flags(l)}
function similarTo(l){const same=ALL.filter(x=>x.id!==l.id&&x.st===l.st&&x.cty===l.cty&&isAbsList(x)===isAbsList(l));
  return same.sort((a,b)=>(b.zip===l.zip)-(a.zip===l.zip)||(gapOf(b)||0)-(gapOf(a)||0)).slice(0,8)}
const simCard=x=>`<button class="pp-sim" type="button" data-sim="${x.id}"><span class="ph">${media(cover(x),x.id)}</span><span class="pp-sim-b"><b>${gapOf(x)==null?'Value not matched':gapTxt(gapOf(x))+' below area'}</b><span>${esc(x.addr)}</span><small>${esc(x.city)} · ${bdba(x)}${x.sf?' · '+x.sf.toLocaleString()+' sq ft':''}</small><small>${isAbsList(x)?'Absentee owner':x.sale?'Sale '+short(x.sale):'No sale date yet'}</small></span></button>`;
// Google map of the house. With a Maps Embed API key in config.js (googleEmbedKey) it uses Google's keyed embed; otherwise Google's plain embed link.
const gEmbed=l=>{const q=encodeURIComponent(l.addr+', '+l.city),K=((window.FLIPLIST_CONFIG||{}).googleEmbedKey||"").trim();return K?'https://www.google.com/maps/embed/v1/place?key='+encodeURIComponent(K)+'&q='+q+'&zoom=15':'https://www.google.com/maps?q='+q+'&z=15&output=embed'};

let current=null,gi=0,lastId=null;
// Each house has its own address (#lead/<id>): the back button closes it, and the link can be shared with the team.
let leadFrom='all',leadPushed=false,baseTitle=document.title;
const leadHash=()=>{const m=location.hash.match(/^#lead\/(.+)$/);return m?decodeURIComponent(m[1]):null};
function openLead(id){if(!byId(id))return;if(leadHash()===id){showLead(id);return}if(!leadHash())leadFrom=route();leadPushed=true;location.hash='lead/'+encodeURIComponent(id)}
function showLead(id){current=byId(id);if(!current)return;lastId=id;gi=0;paintDrawer();$('#d-scroll').scrollTop=0;document.title=current.addr+' · FlipList';$('#drawer').classList.add('open');$('#drawer').setAttribute('aria-hidden','false');$('#scrim').classList.add('open');document.body.style.overflow='hidden';setTimeout(()=>{const x=$('#d-close');x&&x.focus()},60)}
/* ---------- Deed of trust (Eric, Dec 16 2026): a PDF copy of the recorded deed of trust per house.
   Staff upload it; anyone who can see the lead can view or download it. Files live in the private
   Supabase Storage bucket "deeds" at <lead id>/deed-of-trust.pdf (bucket and rules: fliplist repo migration). ---------- */
const DEED_FILE='deed-of-trust.pdf';
async function loadDeed(id){
  const box=$('#dot-box');if(!box)return;
  const st=window.FL_DB&&window.FL_DB.storage,still=()=>document.contains(box)&&current&&current.id===id;
  const up=has=>ADMIN?`<label class="b3 ghost sm" style="cursor:pointer">${I.up}${has?'Replace PDF':'Upload PDF'}<input type="file" accept="application/pdf,.pdf" data-deed-up hidden></label>`:'';
  const wire=()=>{const inp=box.querySelector('[data-deed-up]');if(!inp)return;inp.addEventListener('change',async()=>{const f=inp.files[0];if(!f)return;
    if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){toast('Choose a PDF file');return}
    if(f.size>25*1024*1024){toast('That PDF is over 25 MB');return}
    box.innerHTML='<p class="hint" style="margin:0">Uploading…</p>';
    const {error}=await st.from('deeds').upload(`${id}/${DEED_FILE}`,f,{upsert:true,contentType:'application/pdf'});
    if(error){toast('Upload failed: '+error.message)}else toast('Deed of trust saved');loadDeed(id)})};
  if(!st){box.innerHTML='<p class="hint" style="margin:0">No copy on file yet.</p>';return}
  try{
    const {data,error}=await st.from('deeds').list(id,{limit:10});if(error)throw error;if(!still())return;
    const f=(data||[]).find(x=>x.name===DEED_FILE);
    if(!f){box.innerHTML=`<p class="hint" style="margin:0 0 10px">No copy on file yet.${ADMIN?' Upload the recorded deed of trust as a PDF and the whole team can open it.':''}</p>${up(false)}`;wire();return}
    const path=`${id}/${DEED_FILE}`,name=('Deed of trust - '+(current.addr||id)).replace(/[^\w .,#-]/g,'')+'.pdf';
    const [v,dl]=await Promise.all([st.from('deeds').createSignedUrl(path,3600),st.from('deeds').createSignedUrl(path,3600,{download:name})]);
    if(v.error)throw v.error;if(!still())return;
    const when=f.updated_at||f.created_at;
    box.innerHTML=`<div class="checks"><a class="b3 sea sm" href="${esc(v.data.signedUrl)}" target="_blank" rel="noopener">${I.book}View deed of trust ↗</a>${dl.data?`<a class="b3 ghost sm" href="${esc(dl.data.signedUrl)}">${I.down}Download PDF</a>`:''}${up(true)}</div>${when?`<p class="hint" style="margin-top:8px">Added ${esc(short(String(when).slice(0,10)))}.</p>`:''}`;wire();
  }catch(e){if(!still())return;box.innerHTML=/not found|bucket/i.test(e.message||'')?'<p class="hint" style="margin:0">Deed of trust copies aren\'t switched on yet.</p>':'<p class="hint" style="margin:0">Couldn\'t check for a copy right now. Try again in a minute.</p>'}
}
function paintDrawer(){
  const l=current,id=l.id,st=S(id),n=daysTo(l.sale),ph=allPhotos(l),ownN=(photos[id]||[]).length,sc=score(l);
  const todayPos=l.sale?Math.max(0,Math.min(100,(TODAY-d(l.filed))/Math.max(1,d(l.sale)-d(l.filed))*100)):0;
  const endCol={go:'var(--sea)',warn:'var(--coral)',stop:'var(--stop)'}[daysCls(n)];
  const shots=ph.length?ph:[null];gi=Math.min(gi,shots.length-1);
  const cty=countyOf(l),court=cty&&cty.court,ven=venueOf(l);
  const crumbs=[l.st==='MS'?'Mississippi':l.st==='GA'?'Georgia':l.st,l.cty+' County',l.town,l.zip].filter(Boolean);
  const stageName={pre:'Pre-foreclosure',auction:'Foreclosure sale',postponed:'Sale postponed',cancelled:'Sale cancelled',cured:'Cured or sold',reo:'Bank-owned (REO)',sold:'Sold at auction',absentee:'Absentee owner'}[stageOf(l)]||STAGES[stageOf(l)][0];
  const calUrl=l.sale?'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Foreclosure sale: '+l.addr)+'&dates='+l.sale.replace(/-/g,'')+'/'+iso8(l.sale)+'&details='+encodeURIComponent((l.time?'Sale time: '+l.time+'\n':'')+(ven?'Where: '+ven+'\n':'')+(l.url?'Notice: '+l.url:''))+'&location='+encodeURIComponent(ven||''):null;
  const venUrl=ven?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(ven+(cty&&cty.seat?', '+cty.seat:'')+', '+l.st):null;
  const sims=similarTo(l);
  $('#d-scroll').innerHTML=`
  <div class="pp">
   <nav class="pp-crumbs" aria-label="Where this house is"><button class="pp-back" id="d-close" type="button">${I.l}<span>Back to leads</span></button><ol><li>Leads</li>${crumbs.map(c=>`<li>${esc(c)}</li>`).join('')}<li aria-current="page">${esc(l.addr)}</li></ol></nav>
   <header class="pp-head">
     <div><p class="pp-stage"><i class="pp-dot ${stageOf(l)}"></i>${esc(stageName)}</p><h2 id="d-title">${esc(l.addr)}</h2><p class="pp-city">${esc(l.city)} · ${esc(l.cty)} County</p></div>
     <dl class="pp-spec"><div><dt>Beds</dt><dd>${l.bd==null?'—':l.bd}</dd></div><div><dt>Baths</dt><dd>${l.ba==null?'—':l.ba}</dd></div><div><dt>Sq ft</dt><dd>${l.sf?l.sf.toLocaleString():'—'}</dd></div></dl>
   </header>
   <button class="pp-flippy" type="button" data-flippy="Explain this house in plain English: what stands out, what is missing, and what I should do next."><span class="pp-fy-ic" aria-hidden="true">?</span><span><b>Ask Flippy about this house</b><small>Plain-English summary, what's missing, and your next step</small></span></button>
   <div class="pp-grid">
    <div class="pp-main">
   <div class="d-hero">${media(shots[gi],id)}
     ${shots.length>1?`<button class="nav prev" data-g="-1" aria-label="Previous photo">${I.l}</button><button class="nav next" data-g="1" aria-label="Next photo">${I.r}</button>`:''}
     <div class="cap"><p>${esc(l.city)} · ${STAGES[stageOf(l)][0]} · Deal score ${sc}${isAbsList(l)?'':` · Data as of ${asOf(l)||'—'}`}</p></div>
   </div>
   <div class="thumbs">${ph.map((p,i)=>`<button data-gi="${i}" aria-current="${i===gi}" aria-label="Photo ${i+1}">${media(p)}${i>=ownN?'':`<span class="del" data-del="${i}" role="button" aria-label="Remove photo ${i+1}">×</span>`}</button>`).join('')}<button class="add" data-upload="${id}" aria-label="Add photos">${I.cam}Add</button></div>
   <div class="drop" id="drop">${I.up}<span>${ph.length>ownN?'MLS and Google Street View photos show for the whole team. Drop property photos here, or tap <b>Add</b>. Photos you add stay on this device.':'Drop property photos here, or tap <b>Add</b>. Photos you add stay on this device.'}</span></div>

     <section class="pp-sec"><h3>Value insights</h3>
     <div class="dealbox"><div><div class="k">Area value</div><div class="v">${fmt(l.nbhd)}</div></div><div><div class="k">Est. value</div><div class="v">${fmt(l.val)}${l.val!=null&&l.valSrc?`<span class="est">${esc(l.valSrc)}</span>`:""}</div></div><div><div class="k">Below area</div><div class="v">${gapTxt(gapOf(l))}</div></div></div>${gapLine(l)}
     <p class="d-sub">Loan and equity</p>
     ${facts([['Loan balance',l.bal==null?null:fmt(l.bal),'Not in public records'],['Estimated balance',l.estBal==null?null:'≈'+fmt(l.estBal),'Needs the original loan amount and date'],['Equity',eqOf(l)==null?null:(eqIsEst(l)?'≈':'')+fmt(eqOf(l))+(eqPct(l)!=null?` (${Math.round(eqPct(l)*100)}%)`:''),'Needs loan balance'],['LTV',ltvOf(l)==null?null:(ltvIsEst(l)?'≈':'')+Math.round(ltvOf(l)*100)+'%','Needs loan balance'],['Original loan',l.bid==null?null:fmt(l.bid),'Not stated'],['Lender',l.lender,'Not named'],['High Equity',isHighEq(l)?'Yes':eqOf(l)==null&&ltvOf(l)==null?null:'No','Unknown']])}
     ${l.estBal!=null?`<p class="honest"><b>Estimated balance:</b> ${esc(l.estBalNote||'An estimate, not the lender\'s payoff figure.')}</p>`:''}
     <p class="honest">${isAbsList(l)?'The balance here is an estimate, so equity and LTV are estimates too (marked ≈).':'Equity and LTV show only when a source gives the actual loan balance. FlipList never fills them with a guess.'}</p>
     <a class="b3 coral" href="#calc" data-calc="${id}" style="margin-top:12px;width:100%">${I.calc}Run the numbers: rehab, MAO and profit</a></section>
     <section class="pp-sec"><h3>Property details</h3>
     <p class="d-sub" style="margin-top:0">Characteristics</p>
     ${ptable([...(l.ptype?[['Property type',l.ptype]]:[]),['Beds',l.bd,'Not listed'],['Baths',l.ba,'Not listed'],['Square footage',l.sf?l.sf.toLocaleString():null,'Not listed'],...(l.lot?[['Lot size',l.lot.toLocaleString()+' sq ft']]:[]),['Year built',l.yr,'Not listed'],['Parcel number (APN)',l.parcel,'Not matched yet'],['County',l.cty+' County, '+l.st],['Owner occupancy',isAbs(l)?'Absentee owner':l.absentee===false||l.occ==='Occupied'?'Owner lives there':null,'Not checked'],['Vacant',l.vacant===true?'Yes':l.vacant===false?'No':null,'Not checked']])}
     <p class="d-sub">Flood zone</p>
     <div id="flood-box">${floodBox(l)}</div>
     ${l.legal?`<p class="hint" style="margin-top:8px"><b>Legal description:</b> ${esc(l.legal)}</p>`:''}
     <p class="d-sub">Tax and liens</p>
     ${facts([['Tax assessed value',isAbsList(l)?(l.taxVal==null?null:fmt(l.taxVal)):l.val==null?null:fmt(l.val),isAbsList(l)?'Not in the record':'Not matched yet'],['Tax delinquent',null,'Not checked'],['Other liens',null,'Not checked']])}
     <p class="d-sub">Sales history</p>
     ${facts([['Last sale date',l.lastSale?longDate(l.lastSale):null,'Not in our data'],['Last sale price',null,l.st==='GA'?'Not in our data':'Not public in '+l.st]])}
     <div class="checks" style="margin-top:12px"><a class="b3 ghost sm" href="${gmaps(l)}" target="_blank" rel="noopener">${I.route}Google Maps ↗</a>${l.approx?'':`<a class="b3 ghost sm" href="${street(l)}" target="_blank" rel="noopener">${I.cam}Open in Google Street View ↗</a>`}${l.url?`<a class="b3 ghost sm" href="${esc(l.url)}" target="_blank" rel="noopener">${I.todo}${l.src==='listing'?'View the listing':'View the notice'} ↗</a>`:''}</div>
     ${l.approx?'<p class="hint" style="margin-top:8px">New street. The map pin is approximate.</p>':''}
       <div id="flags-box">${flags(l)}</div></section>
     <section class="pp-sec" id="dot-sec"><h3>Deed of trust</h3><div id="dot-box"><p class="hint" style="margin:0">Checking for a copy…</p></div></section>
     <section class="pp-sec"><h3>Owner and contact</h3>
     ${facts([['Owner on title',OWNERS[id]],['Owner mailing address',l.mail,'Not in the record'],['Absentee Owner',isAbs(l)?'Yes':l.absentee===false||l.occ==='Occupied'?'No, lives there':null,'Not checked'],['Out-of-state owner',isOOS(l)?'Yes':l.mail?'No':null,'Not checked'],['Vacant',l.vacant===true?'Yes'+(l.vacSrc?' ('+l.vacSrc+')':''):l.vacant===false?'No'+(l.vacSrc?' ('+l.vacSrc+')':''):null,'Not checked']])}
     ${l.dnc?`<p class="rnote dnc" style="margin:10px 0 0">${I.warn}<b>Do not call this owner.</b> Contact the estate instead. See the research notes below.</p>`:''}
     <p class="d-sub">Phones</p>
     ${allPhones(l).length?allPhones(l).map(([p,src,t,by])=>`<div class="phone-row"><div><span class="mono" style="font-size:17px;font-weight:600">${esc(p)}</span><div class="match"><span class="pips">${[1,2,3].map(i=>`<i class="${i<=src?'on':''}"></i>`).join('')}</span>${src>=3?'Matched in 3 sources':src+' source'+(src>1?'s':'')} · ${esc(t)}${by?' · added by '+esc(by):''}</div></div><button class="b3 ghost sm" data-copy="${esc(p)}">${I.copy}Copy</button></div>`).join(''):`<div class="contact-none"><b>Phone not verified.</b><span class="hint" style="margin:0">FlipList doesn't skip trace. Look the owner up by name and address, then save the number you find here.</span><div class="checks">${LOOKUPS.map(([n,u])=>`<a class="b3 ghost sm" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</div></div>`}
     <details class="script" style="margin-top:10px"><summary>${I.todo}Save a number you found ${I.down}</summary>
       <div style="display:grid;gap:12px;padding-bottom:14px">
         <p class="hint" style="margin:0">Search the owner on two or more free sites. A number that shows up on more than one is most likely right. Check the Do Not Call registry before calling.</p>
         <div style="background:var(--sand);border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><span><b>${esc(OWNERS[l.id])}</b><br><small style="color:var(--muted)">${esc(l.addr)}, ${esc(l.city)}</small></span><button class="b3 ghost sm" type="button" data-copy="${esc(OWNERS[l.id]+', '+l.addr+', '+l.city)}">${I.copy}Copy name and address</button></div>
         <div class="checks">${LOOKUPS.map(([n,u])=>`<a class="b3 ghost sm" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</div>
         <div class="form-grid" style="margin-top:0">
           <div class="field"><label for="ph-num">Number found</label><input id="ph-num" inputmode="tel" autocomplete="off"></div>
           <div class="field"><label for="ph-type">Type</label><select id="ph-type"><option>Mobile</option><option>Landline</option><option>Unknown</option></select></div>
         </div>
         <div class="field"><span style="font-size:13px;font-weight:800;color:var(--muted)">Found it on</span><div class="checks">${LOOKUPS.map(([n],i)=>`<label><input type="checkbox" class="ph-src" value="${n}" ${i===0?'checked':''}>${n}</label>`).join('')}</div></div>
         <div class="field"><span style="font-size:13px;font-weight:800;color:var(--muted)">Added by</span><div class="checks">${TEAM.map((m,i)=>`<label><input type="radio" name="ph-by" value="${m.name}" ${m.id===whoOf(l)?'checked':''}>${avatar(m)}${m.name}</label>`).join('')}</div></div>
         <button class="b3 sea" type="button" data-add-phone>${I.ok}Save number</button>
       </div></details></section>
     <section class="pp-sec"><h3>Comps and ARV</h3>${compsBlock(l)}</section>
     ${isAbsList(l)?(l.notes?`<section class="pp-sec"><h3>Notes</h3><p class="rnote" style="margin:0"><span style="white-space:pre-line;flex:1 1 100%">${esc(l.notes)}</span></p></section>`:''):`<section class="pp-sec"><h3>Source</h3><p class="hint" style="margin:0">${esc(l.srcName||'County record')}${l.ref?` · <span class="mono">${esc(l.ref)}</span>`:''} · Data as of ${asOf(l)||'—'}${l.firstSeen?` · First seen ${short(String(l.firstSeen).slice(0,10))}`:''}${l.statusAt?` · Status updated ${new Date(l.statusAt).toLocaleDateString('en-US',{month:'short',day:'numeric'})}`:''}${l.addedBy?` · Added by ${esc((TEAM.find(m=>m.id===l.addedBy)||{}).name||'staff')}`:''}${l.nsrc?`<br>Area value: ${esc(l.nsrc)}${/Zillow/.test(l.nsrc)?'. Data provided by Zillow Group.':''}`:''}</p>
     ${l.notes?`<p class="rnote${l.dnc?' dnc':''}"><b>Research notes:</b> <span style="white-space:pre-line;flex:1 1 100%">${esc(l.notes)}</span></p>`:''}</section>`}
     ${ADMIN?staffBox(l):''}
    </div>
    <aside class="pp-side">
     <div class="pp-card">
       <p class="pp-kicker">${isAbsList(l)?'Absentee owner':l.sale?'Auction':'No sale scheduled yet'}</p>
       ${l.sale?`<dl class="pp-sale"><div><dt>Date</dt><dd>${longDate(l.sale)}</dd></div><div><dt>Days left</dt><dd>${n} days</dd></div><div><dt>Start time</dt><dd>${l.time?esc(l.time):'<span class="blank">In the notice</span>'}</dd></div><div><dt>Location</dt><dd>${ven?esc(ven):'<span class="blank">In the notice</span>'}</dd></div><div><dt>Opening bid</dt><dd>${l.open==null?'<span class="blank">Not stated</span>':fmt(l.open)}</dd></div></dl>`:isAbsList(l)?`<p class="hint" style="margin:0">No foreclosure sale on file. The owner lives out of state, so reach out about a direct sale.${l.listPrice!=null?` Listed for ${fmt(l.listPrice)}.`:''}</p>`:`<p class="hint" style="margin:0">A sale date appears once a notice of sale is filed.</p>`}
       ${n!=null&&n<14?'<p class="pp-warn">Under two weeks. Probably not enough time to close.</p>':''}
       <div class="pp-actions">
         ${calUrl?`<a class="b3" href="${calUrl}" target="_blank" rel="noopener">${I.clock}Add sale to calendar</a>`:''}
         ${venUrl?`<a class="b3 ghost" href="${venUrl}" target="_blank" rel="noopener">${I.route}Directions to the sale</a>`:''}
         ${l.url?`<a class="b3 ghost" href="${esc(l.url)}" target="_blank" rel="noopener">${I.todo}${l.src==='listing'?'View the listing':'View the notice'}</a>`:''}
         <button class="b3 ${st.called?'':'ghost'} callbtn" data-check="${id}" aria-pressed="${!!st.called}">${st.called?I.ok+'Called':I.todo+'Mark called'}</button>
       </div>
     </div>
     <div class="pp-card">
       <div class="d-sec"><h3>How did the call go?</h3>
     <div class="outcomes">${OUTCOMES.map(([v,lab])=>`<button class="b3 ghost sm" data-out="${v}" aria-pressed="${st.outcome===v}">${lab}</button>`).join('')}</div></div>
       <div class="d-sec"><h3>Call coach<span class="demo">DEMO</span></h3><div id="coach-slot"><p class="hint">Record a quick voice note after the call. AI writes it up and suggests the next step.</p><button class="b3 coral" data-rec style="margin-top:10px;width:100%">${I.mic}Record a voice note</button></div></div>
       <div class="d-sec"><h3><label for="d-note">Notepad</label></h3>
     <textarea class="note" id="d-note" placeholder="Who you talked to, what they said, when to call back…">${esc(st.note||'')}</textarea><p class="saved" id="d-saved">${st.note?'Saved':''}</p></div>
   <details class="script"><summary>Talking points ${I.down}</summary><ol>
     <li><b>Open like a neighbor.</b> "Hi, ${OWNERS[id].startsWith('Estate')?'is this the family of '+OWNERS[id].replace('Estate of ',''):'is this '+OWNERS[id].split(' ')[0]}? My name is ___, I buy homes here in town. ${isAbsList(l)?`I noticed you own a ${isHome(l)?'house':'property'} on ${esc(l.addr.split(' ').slice(1).join(' '))} but live out of state. Have you thought about selling it?`:`I saw your house on ${esc(l.addr.split(' ').slice(1).join(' '))} might be going to auction on ${short(l.sale)}, and I wanted to reach out before then.`}"</li>
     <li><b>Make the offer simple.</b> "Would a cash offer help? I can close in about two weeks${isAbsList(l)?', and you wouldn\'t need to travel':', before the sale date'}."</li>
     <li><b>If they're open:</b> "Could I come by this week and take a look?" Then mark it Meeting set.</li>
     <li><b>If not:</b> thank them, leave your number, and note it below.</li></ol></details>
       <div class="d-sec"><h3>Assigned to</h3><div class="checks">${TEAM.map(m=>`<label><input type="radio" name="who" value="${m.id}" ${whoOf(l)===m.id?'checked':''}>${avatar(m)}${m.name}</label>`).join('')}</div></div>

     </div>
    </aside>
   </div>
   ${isAbsList(l)?'':`<section class="pp-sec pp-wide"><h3>Sale timeline</h3>
     ${!l.sale?`<p class="honest">No sale date yet.${l.filed?` ${l.fl} ${short(l.filed)}.`:''} A sale date appears once a notice of sale is filed.</p>`:`<div class="timeline" aria-label="${l.fl} ${short(l.filed)}, sale ${short(l.sale)}, ${n} days away">
       <span class="rail"></span><span class="past" style="width:${todayPos}%"></span>
       <span class="pt" style="left:0;background:var(--deep)"></span><span class="lbl l" style="left:0">${l.fl} ${short(l.filed)}</span>
       <span class="pt" style="left:${todayPos}%;background:var(--sea)"></span><span class="lbl t" style="left:${Math.min(Math.max(todayPos,8),92)}%">Today</span>
       <span class="pt" style="left:100%;background:${endCol}"></span><span class="lbl r" style="left:100%"><b>Sale ${short(l.sale)}${l.time?', '+l.time:''}</b> · ${n} days</span>
     </div>`}${n!=null&&n<14?'<p style="color:var(--stop);font-size:14px;margin-top:8px">Under two weeks. Probably not enough time to close.</p>':''}
     ${facts([['Stage',STAGES[stageOf(l)][0]],['Notice type',l.ntype,'Not stated'],['Filed',l.hasFiled===false||!l.filed?null:longDate(l.filed),'Not stated'],['Sale date',l.sale?longDate(l.sale)+(l.time?', '+l.time:''):null,'Not scheduled yet'],['Days left',n==null?null:n+' days','No sale date'],['Sale venue',venueOf(l),'In the notice'],['Opening Bid',l.open==null?null:fmt(l.open),'Not stated in the notice'],['Default Amount',l.def==null?null:fmt(l.def),'Not stated in the notice'],['Sale rule',SALE_RULE[l.st]]])}
   </section>`}
   ${sims.length?`<section class="pp-sec pp-wide"><h3>Similar leads nearby</h3><p class="hint" style="margin:0 0 14px">Other ${isAbsList(l)?'absentee-owned properties':"houses on this week's list"} in ${esc(l.cty)} County.</p><div class="pp-sims">${sims.map(simCard).join('')}</div></section>`:''}
   <section class="pp-sec pp-wide"><h3>Map</h3><iframe class="pp-map" title="Google map of ${esc(l.addr)}" src="${gEmbed(l)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe><p class="hint" style="margin-top:8px"><a href="${gmaps(l)}" target="_blank" rel="noopener">Open in Google Maps ↗</a>${venUrl?` · <a href="${venUrl}" target="_blank" rel="noopener">Directions to the sale ↗</a>`:''}</p></section>
  </div>`;
  const dz=$('#drop');
  ['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));
  dz.addEventListener('drop',async e=>{const files=[...e.dataTransfer.files].filter(f=>f.type.startsWith('image/'));if(!files.length)return;const urls=await Promise.all(files.map(f=>shrink(f)));setPhotos(id,[...(photos[id]||[]),...urls]);gi=photos[id].length-urls.length;paintDrawer();renderLeads();toast('Photos added');burst(innerWidth-200,200,30)});
  loadDeed(id);loadFlood(l);
}
function facts(rows){return `<div class="d-facts">${rows.map(([k2,v,blank])=>`<div><div class="k">${k2}</div><div class="v${v==null||v===''?' blank':''}">${v==null||v===''?esc(blank||'—'):esc(v)}</div></div>`).join('')}</div>`}
function compsBlock(l){
  const arv=l.arv!=null?`<p class="honest" style="background:var(--sea-soft)"><b>ARV ${fmt(l.arv)}</b> · Source: ${esc(l.arvSrc||'not given')}. Entered by the team, not computed from comps.</p>`:'';
  return arv+compsCore(l)}
function compsCore(l){
  if(l.st==='MS'||l.st==='TX')return `<p class="honest"><b>Sold comps aren't available here.</b> ${l.st==='MS'?'Mississippi':'Texas'} doesn't make home sale prices public, and MLS sold data needs a broker license. So FlipList shows no ARV rather than a guess. Get comps from a local agent, then enter the ARV in the Flip Calculator.</p>`;
  return `<p class="honest"><b>Sold comps aren't connected yet.</b> Georgia sale prices are public in county deed records. Until FlipList pulls 3 to 5 nearby sales for each lead, there's no ARV here. Enter your own in the Flip Calculator.</p>`}
function closeLead(){if(!leadHash()){hideLead();return}if(leadPushed&&history.length>1){leadPushed=false;history.back()}else location.hash=leadFrom}
function hideLead(){document.title=baseTitle;$('#drawer').classList.remove('open');$('#drawer').setAttribute('aria-hidden','true');$('#scrim').classList.remove('open');document.body.style.overflow='';current=null;if(['all','todo','hot','meeting'].includes(route())){renderLeads();const r=lastId&&document.querySelector(`[data-id="${lastId}"]`);r&&r.focus({preventScroll:true})}else if(route()!=='calc')renderCurrent()}
$('#scrim').addEventListener('click',()=>{if($('#more').classList.contains('open'))closeMore();else closeLead()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#sheet').hidden){closeSheet();return}if($('#more').classList.contains('open')){closeMore();return}if(current)closeLead()}if(current&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&!e.target.matches('textarea,input')){const n=allPhotos(current).length;if(n>1){gi=(gi+(e.key==='ArrowRight'?1:-1)+n)%n;paintDrawer()}}});
let noteT;
$('#d-scroll').addEventListener('input',e=>{if(!current||e.target.id!=='d-note')return;const st=S(current.id);st.note=e.target.value;$('#d-saved').textContent='Saving…';clearTimeout(noteT);noteT=setTimeout(()=>{save();$('#d-saved').textContent='Saved'},400)});
$('#d-scroll').addEventListener('change',e=>{if(current&&e.target.name==='who'){S(current.id).who=e.target.value;save();toast('Assigned to '+member(e.target.value).name)}});
$('#d-scroll').addEventListener('click',e=>{
  if(!current)return;
  if(e.target.closest('[data-ai]')){const l=current,hero=document.querySelector('.d-hero');const sc=document.createElement('span');sc.className='scan';hero.appendChild(sc);$('#ai-slot').innerHTML=`<p class="hint" style="display:flex;gap:8px;align-items:center">${I.spin}Reading photos and pricing each room…</p>`;setTimeout(()=>{sc.remove();if(current!==l)return;$('#ai-slot').innerHTML=aiResult(l);toast('Rehab estimate ready')},reduce?100:1700);return}
  if(e.target.closest('[data-apply-ai]')){const l=current;applyAi(l);hideLead();location.hash='calc';setTimeout(()=>toast('AI estimate added to the calculator'),300);return}
  if(e.target.closest('[data-rec]')){const l=current;$('#coach-slot').innerHTML=`<div style="display:flex;align-items:center;gap:14px"><span class="wavebar">${Array.from({length:18},(_,i)=>`<i style="animation-delay:${(i%6)*.1}s"></i>`).join('')}</span><span class="hint">Listening… (this demo plays a sample note)</span></div>`;setTimeout(()=>{if(current!==l)return;$('#coach-slot').innerHTML=coachResult(l)},reduce?100:2200);return}
  if(e.target.closest('[data-add-phone]')){const num=$('#ph-num').value.trim(),digits=num.replace(/\D/g,'');if(digits.length<10){toast('Enter a 10-digit phone number');$('#ph-num').focus();return}
    const f=digits.slice(-10),pretty=`(${f.slice(0,3)}) ${f.slice(3,6)}-${f.slice(6)}`;const src=[...document.querySelectorAll('.ph-src:checked')].length||1;const by=(document.querySelector('input[name=ph-by]:checked')||{}).value||'';
    const st=S(current.id);st.phones=st.phones||[];const ex=st.phones.find(p=>p.num===pretty);if(ex){ex.src=Math.max(ex.src,src)}else st.phones.push({num:pretty,src,type:$('#ph-type').value,by});save();paintDrawer();toast(src>1?'Saved. Matched on '+src+' sites':'Saved. Check one more site to confirm');return}
  if(e.target.closest('[data-save-coach]')){const st=S(current.id);st.note=((st.note?st.note+'\n\n':'')+'Dec 1 call: About 5 months behind, lender not negotiating. Open to a cash offer if they can stay through the holidays (ask about a leaseback). Call back Fri, Dec 4.');st.outcome='callback';st.called=true;save();paintDrawer();toast('Saved to notepad');return}
  if(e.target.closest('#d-close')){closeLead();return}
  const ck=e.target.closest('[data-check]');if(ck){const s2=S(ck.dataset.check);s2.called=!s2.called;save();paintDrawer();toast(s2.called?'Checked off':'Back on the list');return}
  const sm=e.target.closest('[data-sim]');if(sm){openLead(sm.dataset.sim);return}
  const del=e.target.closest('[data-del]');if(del){e.stopPropagation();const arr=[...(photos[current.id]||[])];arr.splice(+del.dataset.del,1);setPhotos(current.id,arr);gi=0;paintDrawer();renderLeads();toast('Photo removed');return}
  const g=e.target.closest('[data-gi]');if(g){gi=+g.dataset.gi;paintDrawer();return}
  const nv=e.target.closest('[data-g]');if(nv){const n=allPhotos(current).length;gi=(gi+(+nv.dataset.g)+n)%n;paintDrawer();return}
  const u=e.target.closest('[data-upload]');if(u){uploadFor=u.dataset.upload;$('#up-lead').click();return}
  const cl=e.target.closest('[data-calc]');if(cl){calcId=cl.dataset.calc;const id=calcId;hideLead();calcId=id;return}
  const o=e.target.closest('[data-out]');
  if(o){const st=S(current.id);st.outcome=st.outcome===o.dataset.out?null:o.dataset.out;if(st.outcome)st.called=true;save();document.querySelectorAll('[data-out]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.out===st.outcome));toast(st.outcome?'Marked '+outLabel[st.outcome]:'Cleared');if(st.outcome==='meeting'||st.outcome==='interested'){const b=o.getBoundingClientRect();burst(b.left+b.width/2,b.top,st.outcome==='meeting'?80:40)}}
  const c=e.target.closest('[data-copy]');
  if(c){const t=c.dataset.copy;try{navigator.clipboard.writeText(t).then(()=>toast('Copied '+t),()=>toast('Select the number to copy it'))}catch(err){toast('Select the number to copy it')}}
});

/* ---------- Flip Calculator ---------- */
const CATS=[['kitchen','Kitchen',15000],['baths','Bathrooms',9000],['floors','Flooring',7000],['paint','Paint, inside and out',5000],['systems','HVAC, plumbing, electric',6000],['windows','Windows and doors',3000],['roof','Roof',0],['yard','Landscaping and curb appeal',2500],['permits','Permits',1000]];
let calcId=store.get('calcId6','h1');
function defDeal(id){
  const l=byId(id);const v=l&&(l.val||l.nbhd),purchase=l?(l.bid??(v?Math.round(v*.7/1000)*1000:169000)):169000,arv=l&&l.arv!=null?l.arv:v?Math.max(l.val||0,l.nbhd||0):300000;
  const est={},act={};CATS.forEach(([k2,,v])=>est[k2]=v);
  return {purchase,arv,bcp:2,loan:Math.round(purchase*.8),months:5,monthly:650,rate:10,points:2,agent:5,scp:1.5,cont:15,est,act};
}
function deal(){let all=store.get('deals6',{});if(!all[calcId])all[calcId]=defDeal(calcId);return all[calcId]}
function saveDeal(dl){const all=store.get('deals6',{});all[calcId]=dl;store.set('deals6',all)}
function buildDealPick(){
  const opts=LEADS[county].map(l=>`<option value="${l.id}">${esc(l.addr)}</option>`).join('');
  const other=Object.keys(store.get('deals6',{})).filter(id=>byId(id)&&!LEADS[county].includes(byId(id))).map(id=>`<option value="${id}">${esc(byId(id).addr)}</option>`).join('');
  $('#deal-pick').innerHTML=opts+other+`<option value="blank">Blank deal</option>`;
  $('#deal-pick').value=calcId;if($('#deal-pick').value!==calcId){$('#deal-pick').value=LEADS[county].length?LEADS[county][0].id:'blank'}
}
document.addEventListener('change',e=>{if(e.target.id==='c-cont'){const dl=deal();dl.cont=+e.target.value;saveDeal(dl);compute(false)}});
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
  const cont=(dl.cont??15)/100,estBase=CATS.reduce((s,[k2])=>s+(+dl.est[k2]||0),0),estR=Math.round(estBase*(1+cont));
  const projBase=CATS.reduce((s,[k2])=>s+((dl.act[k2]!=null&&dl.act[k2]!=='')?+dl.act[k2]:(+dl.est[k2]||0)),0),projR=Math.round(projBase+estBase*cont);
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
  $('#t-est').textContent=fmt(estBase);$('#t-cont').textContent=fmt(estR-estBase);$('#t-rep').textContent=fmt(estR);$('#c-cont').value=String(dl.cont??15);$('#t-act').textContent=actCount?fmt(actSpent):'–';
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
   `<div class="tile"><span class="k">MAO</span><div class="v">${k(max70)}</div><small>(ARV × 70%) − repairs</small><span class="badge ${okRule?'ok':'bad'}">${okRule?I.ok+'Purchase fits':I.warn+'Over by '+k(dl.purchase-max70)}</span></div>`;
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
let toastT;window.toast=m=>toast(m);function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),1800)}
const cf=$('#confetti'),cx2=cf.getContext('2d');let parts=[],cfRaf=null;
function burst(x,y,n){if(reduce)return;const dpr=Math.min(devicePixelRatio||1,2);cf.width=innerWidth*dpr;cf.height=innerHeight*dpr;cx2.setTransform(dpr,0,0,dpr,0,0);const cols=['#296040','#239352','#DCC695','#EBDFC5','#E6E2DA'];for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,sp=3+Math.random()*7;parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-5,r:3+Math.random()*4,c:cols[i%cols.length],rot:Math.random()*6,vr:(Math.random()-.5)*.4,life:70+Math.random()*30})}if(!cfRaf)cfRaf=requestAnimationFrame(tick)}
function tick(){cx2.clearRect(0,0,innerWidth,innerHeight);parts=parts.filter(p=>p.life>0);parts.forEach(p=>{p.vy+=.28;p.vx*=.98;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;p.life--;cx2.save();cx2.translate(p.x,p.y);cx2.rotate(p.rot);cx2.globalAlpha=Math.min(1,p.life/30);cx2.fillStyle=p.c;cx2.fillRect(-p.r,-p.r/2,p.r*2,p.r);cx2.restore()});cfRaf=parts.length?requestAnimationFrame(tick):null;if(!cfRaf)cx2.clearRect(0,0,innerWidth,innerHeight)}

/* ---------- Shoreline waves ---------- */
const waves=[...document.querySelectorAll('canvas.waves')].map(cv=>({cv,ctx:cv.getContext('2d')}));let tt=0,wRaf=null;
function sizeW(){waves.forEach(({cv,ctx})=>{const r=cv.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(devicePixelRatio||1,2);cv.width=r.width*dpr;cv.height=r.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)})}
function drawW(){waves.forEach(({cv,ctx})=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;ctx.clearRect(0,0,w,h);const layer=(base,amp,len,speed,fill,ph)=>{ctx.beginPath();ctx.moveTo(0,h);for(let x=0;x<=w;x+=6)ctx.lineTo(x,base+Math.sin(x/len+tt*speed+ph)*amp+Math.sin(x/(len*.43)+tt*speed*1.7)*amp*.35);ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=fill;ctx.fill()};layer(h*.28,6,90,.9,'rgba(255,255,255,.28)',0);layer(h*.44,5,70,1.2,'rgba(255,255,255,.9)',1.4);layer(h*.58,4,110,.7,'#EBDFC5',2.2);layer(h*.72,3,140,.5,'#F5F4F2',3.1)})}
function wLoop(){tt+=.016;drawW();wRaf=requestAnimationFrame(wLoop)}
addEventListener('resize',()=>{sizeW();drawW()});
document.addEventListener('visibilitychange',()=>{if(reduce)return;if(document.hidden){cancelAnimationFrame(wRaf);wRaf=null}else if(!wRaf)wLoop()});

/* ---------- Team ---------- */
const TEAM=window.FL_TEAM&&window.FL_TEAM.length?window.FL_TEAM:[{id:'eric',name:'Eric',role:'Owner',col:'#296040'},{id:'mac',name:'Mac',role:'Caller',col:'#BCA064'},{id:'mae',name:'Mae',role:'Caller',col:'#A65393'}];
const member=id=>TEAM.find(t=>t.id===id)||TEAM[0];
const whoOf=l=>S(l.id).who||(window.FL_TEAM?TEAM[0].id:(ALL.indexOf(l)%2?'mae':'mac'));
const avatar=m=>`<span class="av" style="background:${m.col}" title="Assigned to ${m.name}">${m.name[0]}</span>`;
const avatarOf=l=>avatar(member(whoOf(l)));
const SEATS={MS:[1,10],GA:[0,10]};SEATS.ALL=[SEATS.MS[0]+SEATS.GA[0],20];
const ownerFirst=id=>OWNERS[id].startsWith('Estate')?'the family':OWNERS[id].split(' ')[0];
const LOOKUPS=[['TruePeopleSearch','https://www.truepeoplesearch.com/'],['Whitepages','https://www.whitepages.com/']];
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
  const it=aiEstimate(l),tot=it.reduce((s,x)=>s+x[2],0),np=allPhotos(l).length;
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
const START={MS:{name:'Jackson, MS',ll:[32.2988,-90.1848]},GA:{name:'Atlanta, GA',ll:[33.749,-84.388]}};START.ALL={name:'Jackson, MS',ll:[33.0,-87.2]};
function startOf(){const c=filters.cty&&cSel();if(c&&c.court)return {name:c.seat?'County seat: '+c.seat:c.name+' County seat',ll:c.court};if(c&&c.c)return {name:c.name+' County',ll:c.c};return START[county]}
const PLACES=[['Houston',29.795,-95.385,1],['Katy',29.7858,-95.8245],['Spring',30.0799,-95.4172],['Humble',29.9988,-95.2622],['Pasadena',29.6911,-95.2091],['Baytown',29.7355,-94.9774],['Cypress',29.9691,-95.6972],['Tomball',30.0972,-95.6161],['Pearland',29.5636,-95.286],['Sugar Land',29.6197,-95.6349],['Kingwood',30.0499,-95.1844],['League City',29.5075,-95.095],['Conroe',30.3119,-95.4561],['Rosenberg',29.5572,-95.8086],['Fulshear',29.6936,-95.8996],['Manvel',29.4627,-95.3577],['Santa Fe',29.378,-95.1058],['Missouri City',29.6186,-95.5377]];
const MAPC={land:'#F2F0EB',water:'#C1DBCC',river:'#AACFB9',minor:'#FFFFFF',major:'#FFFFFF',majorCase:'#E4E1DA',hwy:'#EBDFC5',hwyCase:'#D2BB8A'};
const PINC=l=>isAbs(l)?'#BCA064':l.occ==='Occupied'||l.absentee===false?'#296040':'#8E8580';
let routeOn=false,lmap=null,pinLayer=null,routeLayer=null,countyLayer=null,courtLayer=null,areaLayer=null,mapData=null,mapLoading=null,shapes=null,shapesLoading=null,drawMode=null;
const miles=(a,b)=>{const R=3958.8,r=Math.PI/180,dLa=(b[0]-a[0])*r,dLo=(b[1]-a[1])*r,x=Math.sin(dLa/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const ROAD=1.3; // straight-line miles to road miles
function routeOrder(pts){const start=startOf().ll;let cur=start,left=[...pts],out=[];while(left.length){left.sort((a,b)=>miles(a.p,cur)-miles(b.p,cur));const n=left.shift();n.leg=miles(cur,n.p)*ROAD;out.push(n);cur=n.p}return {start,out}}
function pinIcon(l,idx,dim){
  const c=PINC(l);
  return L.divIcon({className:'pin-ic',iconSize:[34,44],iconAnchor:[17,42],tooltipAnchor:[0,-36],
    html:`${l.val!=null?`<span class="pin-lab" style="top:-16px">${k(l.val)}</span>`:''}<svg viewBox="-17 -44 34 46" width="34" height="46" style="opacity:${dim?.45:1}" aria-hidden="true"><ellipse cx="0" cy="0" rx="8" ry="3" fill="rgba(40,59,48,.22)"/><path d="M0 -1 C -9 -14 -15 -20 -15 -29 A15 15 0 1 1 15 -29 C 15 -20 9 -14 0 -1Z" fill="${c}" stroke="#fff" stroke-width="2.5"/>${idx>=0?`<text x="0" y="-24" text-anchor="middle" style="font-family:Outfit,sans-serif;font-weight:800;font-size:13px;fill:#fff">${idx+1}</text>`:`<circle cx="0" cy="-29" r="5" fill="#fff"/>`}</svg>`});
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
function loadShapes(){
  if(shapes||shapesLoading)return shapesLoading;
  shapesLoading=fetch('data/counties.json').then(r=>r.ok?r.json():null).then(fc=>{if(!fc)return;shapes=fc;addShapeCounties(fc);fillPicker();if(route()==='map')renderMap()}).catch(()=>{});
  return shapesLoading;
}
const HEAT={count:['Leads',v=>String(v)],val:['Median est. value',v=>k(v)],nbhd:['Median area value',v=>k(v)],days:['Average days to sale',v=>Math.round(v)+' days'],eq:['Median equity',v=>Math.round(v*100)+'%']};
const RAMP=['#E0ECE5','#B2D0BF','#7CB092','#398257','#296040'];
const median=a=>{a=a.filter(v=>v!=null).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:null};
function metricOf(m,ls){if(!ls.length)return null;if(m==='count')return ls.length;if(m==='days'){const ds=ls.map(l=>daysTo(l.sale)).filter(v=>v!=null);return ds.length?ds.reduce((a,b)=>a+b,0)/ds.length:null}if(m==='eq')return median(ls.map(eqPct));return median(ls.map(l=>l[m]))}
function drawCounties(){
  if(!lmap||!countyLayer)return;countyLayer.clearLayers();
  const metric=$('#heat').value,cs=countiesOf(county).filter(c=>c.shape),vals={};
  if(metric)cs.forEach(c=>{vals[c.st+c.name]=metricOf(metric,LEADS[county].filter(l=>l.cty===c.name&&l.st===c.st&&stageOf(l)==='auction'))});
  const nums=Object.values(vals).filter(v=>v!=null),lo=Math.min(...nums),hi=Math.max(...nums);
  const colOf=v=>v==null?null:RAMP[hi===lo?2:Math.min(4,Math.floor((v-lo)/(hi-lo)*5))];
  cs.forEach(c=>{const sel=cHit(c,filters.cty),v=vals[c.st+c.name],fill=metric?colOf(v):null,n=LEADS[county].filter(l=>l.cty===c.name&&l.st===c.st).length;
    const g=L.geoJSON(c.shape,{style:{color:sel?'#296040':'#7D7470',weight:sel?3:1,opacity:sel?1:.55,fillColor:fill||'#296040',fillOpacity:fill?.6:sel?.07:.02}});
    g.bindTooltip(`<b>${esc(c.name)} County, ${c.st}</b>${c.seat?' · seat: '+esc(c.seat):''}<br>${STATUS[statusOf(c)][0]} · ${n} ${n===1?'lead':'leads'}${metric?'<br>'+HEAT[metric][0]+': '+(v==null?'no data':HEAT[metric][1](v)):''}<br><i>Click to ${sel?'show every county':'search this county'}</i>`,{sticky:true,className:'pin-tip'});
    g.on('click',()=>{if(drawMode)return;filters.cty=sel?'':ctyKey(c);filters.place='';area=null;fillPicker();lmap._fitted=false;renderMap();toast(sel?'Showing all of '+COUNTY[county]:`Searching ${c.name} County`)});
    g.addTo(countyLayer)});
  $('#heat-key')&&$('#heat-key').remove();
  if(metric){const el=document.createElement('div');el.id='heat-key';el.className='heat-key';el.innerHTML=nums.length?`<span>${HEAT[metric][0]}</span><span>${HEAT[metric][1](lo)}</span><span class="ramp">${RAMP.map(c=>`<i style="background:${c}"></i>`).join('')}</span><span>${HEAT[metric][1](hi)}</span><span>· Unshaded: no data</span>`:`<span>${HEAT[metric][0]}: no data in ${COUNTY[county]} yet.</span>`;$('#map-legend').after(el)}
}
function drawCourts(){
  if(!courtLayer)return;courtLayer.clearLayers();
  countiesOf(county).filter(c=>c.court&&(filters.cty?cHit(c,filters.cty):false)).forEach(c=>
    L.marker(c.court,{keyboard:false,zIndexOffset:900,icon:L.divIcon({className:'',html:`<span class="court-ic">${I.gavel}</span>`,iconSize:[26,26],iconAnchor:[13,13]})})
     .bindTooltip(`<b>${c.seat?'County seat: '+esc(c.seat):esc(c.name)+' County seat'}</b><br>${esc(c.name)} County, ${c.st}<br><i>Pin marks the town center, not the courthouse door.</i><br>Sale venue: ${esc(c.venue||'County courthouse')}<br>${esc(c.rule||SALE_RULE[c.st])}`,{direction:'top',className:'pin-tip'}).addTo(courtLayer));
}
function drawArea(){if(!areaLayer)return;areaLayer.clearLayers();$('#clear-area').hidden=!area;if(!area)return;
  const st={color:'#BCA064',weight:3,dashArray:'6 6',fillColor:'#DCC695',fillOpacity:.12};
  (area.type==='circle'?L.circle(area.c,{radius:area.r,...st}):L.polygon(area.pts,st)).addTo(areaLayer)}
function setDraw(m){drawMode=m;document.querySelectorAll('[data-draw]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.draw===m));document.body.classList.toggle('drawing',!!m);if(lmap){m?lmap.dragging.disable():lmap.dragging.enable()}if(m)toast({free:'Draw around the area with your finger or mouse',rect:'Drag to draw a rectangle',circle:'Drag out from the center to draw a circle'}[m])}
function finishArea(a){area=a;setDraw(null);renderMap();const n=filtered().length;toast(`${n} ${n===1?'lead':'leads'} inside the ${a.type==='circle'?'circle':'shape'}`)}
function wireDraw(){
  const el=$('#map');let pts=null,tmp=null,start=null;
  const ll=e=>{const r=el.getBoundingClientRect();return lmap.containerPointToLatLng([e.clientX-r.left,e.clientY-r.top])};
  el.addEventListener('pointerdown',e=>{if(!drawMode)return;e.preventDefault();e.stopPropagation();el.setPointerCapture(e.pointerId);start=ll(e);pts=[start];tmp&&tmp.remove();tmp=null},true);
  el.addEventListener('pointermove',e=>{if(!drawMode||!pts)return;e.preventDefault();const p=ll(e);tmp&&tmp.remove();const st={color:'#BCA064',weight:3,dashArray:'6 6',fill:false,interactive:false};
    if(drawMode==='free'){const last=lmap.latLngToContainerPoint(pts[pts.length-1]),cur=lmap.latLngToContainerPoint(p);if(last.distanceTo(cur)>4)pts.push(p);tmp=L.polyline(pts,st).addTo(lmap)}
    else if(drawMode==='rect'){pts=[start,p];tmp=L.rectangle(L.latLngBounds(start,p),st).addTo(lmap)}
    else{pts=[start,p];tmp=L.circle(start,{radius:start.distanceTo(p),...st}).addTo(lmap)}},true);
  el.addEventListener('pointerup',e=>{if(!drawMode||!pts)return;e.preventDefault();tmp&&tmp.remove();tmp=null;const p=pts;pts=null;
    if(drawMode==='free'){if(p.length<3)return;finishArea({type:'poly',pts:p.map(x=>[+x.lat.toFixed(5),+x.lng.toFixed(5)]),label:'Drawn area'})}
    else if(drawMode==='rect'){if(p.length<2)return;const b=L.latLngBounds(p[0],p[1]);finishArea({type:'poly',pts:[b.getNorthWest(),b.getNorthEast(),b.getSouthEast(),b.getSouthWest()].map(x=>[+x.lat.toFixed(5),+x.lng.toFixed(5)]),label:'Rectangle area'})}
    else{if(p.length<2)return;const r=p[0].distanceTo(p[1]);if(r<50)return;finishArea({type:'circle',c:[+p[0].lat.toFixed(5),+p[0].lng.toFixed(5)],r:Math.round(r),label:`${(r/1609.34).toFixed(1)}-mile circle`})}},true);
}
document.querySelector('.maptools').addEventListener('click',e=>{const b=e.target.closest('[data-draw]');if(b){setDraw(drawMode===b.dataset.draw?null:b.dataset.draw);return}if(e.target.closest('#clear-area')){area=null;setDraw(null);lmap&&(lmap._fitted=false);renderMap();toast('Boundary removed')}});
$('#heat').addEventListener('change',()=>drawCounties());
function ensureMap(){
  if(lmap)return;
  if(!window.L){$('#map').innerHTML='<p class="hint" style="padding:24px">The map could not load. Check your connection and reopen this view.</p>';return}
  lmap=L.map('map',{zoomControl:true,attributionControl:true,minZoom:5,maxZoom:18,zoomSnap:.25,preferCanvas:true});
  lmap.attributionControl.setPrefix('').addAttribution('Roads and water © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · Counties: U.S. Census Bureau');
  lmap.setView(START[county].ll,7);
  const places=L.layerGroup().addTo(lmap);
  (window.FL_TILES?[]:PLACES).forEach(([n,a,b,big])=>L.marker([a,b],{interactive:false,keyboard:false,icon:L.divIcon({className:'place'+(big?' big':''),html:n.toUpperCase(),iconSize:null})}).addTo(places));
  countyLayer=L.layerGroup().addTo(lmap);areaLayer=L.layerGroup().addTo(lmap);
  pinLayer=(L.markerClusterGroup?L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:45,spiderfyOnMaxZoom:true,iconCreateFunction:c=>{const n=c.getChildCount(),s=n<10?34:n<50?42:50;return L.divIcon({className:'',html:`<div class="cl-ic" style="width:${s}px;height:${s}px">${n}</div>`,iconSize:[s,s]})}}):L.layerGroup()).addTo(lmap);
  courtLayer=L.layerGroup().addTo(lmap);routeLayer=L.layerGroup().addTo(lmap);
  wireDraw();loadShapes();
  if(window.FL_TILES){const T=window.FL_TILES;L.tileLayer(T.url,{attribution:T.attribution,subdomains:T.subdomains,maxZoom:19,detectRetina:true}).addTo(lmap)}else loadMapData();
}
function renderAreaBox(list){
  const label=area?area.label+(filters.cty?' in '+ctyName(filters.cty)+' County':''):filters.cty?ctyName(filters.cty)+' County, '+(cSel()||{st:county}).st:COUNTY[county];
  $('#area-box').innerHTML=`<h3>${esc(label)}</h3><div class="areabox"><b style="font-family:var(--f-display);font-size:28px;color:var(--navy);line-height:1">${list.length} ${list.length===1?'lead':'leads'}</b><span class="hint" style="margin:0">${area?'Only leads inside the shape count.':'Click a county, or draw an area to narrow the search.'} Your filters from the Leads page apply too.</span><div class="checks"><button class="b3 sm" type="button" id="area-save" ${list.length?'':'disabled'}>Save as list</button><button class="b3 ghost sm" type="button" id="area-csv" ${list.length?'':'disabled'}>Export this map area</button></div></div>`;
}
document.addEventListener('click',e=>{if(e.target.closest('#area-csv'))exportCsv(filtered(),suggestName());if(e.target.closest('#area-save')){location.hash='all';setTimeout(()=>$('#save-list').click(),80)}});
function renderMap(){
  ensureMap();
  const list=filtered(),vac=$('#vac-only').checked,S0=startOf();
  const pts=list.filter(l=>l.lat!=null).map(l=>({l,p:[l.lat,l.lng]}));
  const chosen=pts.filter(x=>!vac||isAbs(x.l));
  const {start,out:allStops}=routeOrder(chosen),out=allStops.slice(0,10),moreStops=allStops.length-out.length;
  if(lmap){
    setTimeout(()=>lmap.invalidateSize(),0);
    pinLayer.clearLayers();routeLayer.clearLayers();drawCounties();drawCourts();drawArea();
    L.marker(start,{keyboard:false,icon:L.divIcon({className:'you',html:`<span class="dot"></span><b>Start · ${esc(S0.name)}</b>`,iconSize:null,iconAnchor:[9,9]})}).addTo(routeLayer);
    if(routeOn&&out.length)L.polyline([start,...out.map(o=>o.p)],{color:'#296040',weight:4,opacity:.85,dashArray:'2 9',lineCap:'round'}).addTo(routeLayer);
    pts.forEach(({l,p})=>{const idx=routeOn?out.findIndex(o=>o.l===l):-1,dim=vac&&!isAbs(l);
      const m=L.marker(p,{icon:pinIcon(l,idx,dim),title:l.addr,alt:l.addr,riseOnHover:true,zIndexOffset:1000});
      m.bindTooltip(`<b>${esc(l.addr)}</b><br>${STAGES[stageOf(l)][0]} · ${esc(l.town||l.city.split(',')[0])}<br>${l.val!=null?'Est. value '+k(l.val)+' · ':''}${gapOf(l)==null?'':gapOf(l)>0?k(gapOf(l))+' below area':'Above area value'}${eqPct(l)!=null?' · Equity '+Math.round(eqPct(l)*100)+'%':''}<br>${l.sale?`Sale ${short(l.sale)}, in ${daysTo(l.sale)} days`:isAbsList(l)?'No foreclosure sale on file':'No sale date yet'}${l.approx?'<br><i>Approximate location</i>':''}`,{direction:'top',className:'pin-tip'});
      m.on('click',()=>openLead(l.id));m.on('keypress',e=>{if(e.originalEvent.key==='Enter')openLead(l.id)});pinLayer.addLayer(m)});
    if(!lmap._fitted){
      const c=filters.cty&&cSel();let b=null;
      if(area)b=area.type==='circle'?L.latLng(area.c).toBounds(area.r*2):L.latLngBounds(area.pts);
      else if(c&&c.shape)b=L.geoJSON(c.shape).getBounds();
      else if(pts.length)b=L.latLngBounds([start,...pts.map(x=>x.p)]);
      else{const ss=countiesOf(county).filter(x=>x.shape);if(ss.length)b=L.geoJSON({type:'FeatureCollection',features:ss.map(x=>x.shape)}).getBounds()}
      lmap.invalidateSize();if(b){lmap.fitBounds(b.pad(.08));lmap._fitted=!!(shapes||pts.length)}else lmap.setView(START[county].ll,7);
    }
    if(routeOn&&out.length)lmap.fitBounds(L.latLngBounds([start,...out.map(o=>o.p)]).pad(.12));
  }
  $('#map-legend').innerHTML=`<span><i style="background:#296040"></i>Owner lives there</span><span><i style="background:#BCA064"></i>Absentee owner</span><span><i style="background:#8E8580"></i>Not checked yet</span><span><i style="background:#283B30;border-radius:3px"></i>County seat (sale venue)</span>${window.FL_TILES?'':`<span><i style="background:${MAPC.hwyCase}"></i>Highway</span>`}`;
  const mi=out.reduce((a,o)=>a+o.leg,0),mins=Math.round(mi/30*60+out.length*8);
  const gdir=out.length?'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin='+start.join(',')+'&destination='+encodeURIComponent(out[Math.min(out.length,10)-1].l.addr+', '+out[Math.min(out.length,10)-1].l.city)+(out.length>1?'&waypoints='+encodeURIComponent(out.slice(0,Math.min(out.length,10)-1).map(o=>o.l.addr+', '+o.l.city).join('|')):''):'';
  $('#route-sum').innerHTML=routeOn&&out.length?`<b style="font-family:var(--f-display);font-size:22px;color:var(--navy)">${out.length} stops · about ${mi.toFixed(0)} mi · ${Math.floor(mins/60)}h ${mins%60}m</b><br>Road miles are estimated. Includes about 8 minutes at each house.${moreStops>0?` Showing the 10 nearest of ${allStops.length} (Google Maps takes 10 stops). Draw a smaller area to plan another drive.`:''}<br><a class="b3 sea sm" style="margin-top:10px" href="${gdir}" target="_blank" rel="noopener">${I.route}Open turn-by-turn in Google Maps ↗</a>`:`${chosen.length} ${vac?'absentee-owner ':''}${chosen.length===1?'home':'homes'} to visit. Tap a pin or a row to open the lead.`;
  const side=routeOn?out.map((o,i)=>[o,i]):[...chosen].sort((a,b)=>score(b.l)-score(a.l)).slice(0,30).map((o,i)=>[o,-1]);
  $('#stops').innerHTML=side.map(([o,i])=>`<div class="stop" data-pin="${o.l.id}" tabindex="0"><span class="n">${i>=0?i+1:'•'}</span><div style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(o.l.addr)}</b><small style="color:var(--muted)">${STAGES[stageOf(o.l)][0]} · ${esc(o.l.town||o.l.city.split(',')[0])} · ${short(o.l.sale)}</small></div><span class="mono" style="font-size:13px;color:var(--muted)">${i>=0?o.leg.toFixed(1)+' mi':kOr(o.l.val)}</span></div>`).join('');
  $('#plan-route').innerHTML=routeOn?`${I.x}Clear route`:`${I.route}Plan my drive`;
  renderAreaBox(list);
}
$('#vac-only').addEventListener('change',renderMap);
$('#plan-route').addEventListener('click',()=>{routeOn=!routeOn;renderMap();if(routeOn)toast('Route ready')});
document.addEventListener('click',e=>{const p=e.target.closest('[data-pin]');if(p&&!e.target.closest('#drawer'))openLead(p.dataset.pin)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-pin]'))openLead(e.target.dataset.pin)});

/* ---------- Market pulse ---------- */
function renderPulse(){
  const zips={};LEADS[county].filter(l=>l.val!=null&&(ctyHit(l,filters.cty))).forEach(l=>{const z=l.city.split(' ').pop(),c=l.city.split(',')[0];(zips[z]=zips[z]||{z,c,vals:[]}).vals.push(l.val)});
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
const PF=[{id:'pf1',addr:'2410 Bramble Cove Dr',city:'Jackson, MS 39211',buy:158000,rehab:46500,sale:289000,days:112,note:'Full kitchen and both baths. Under contract in 9 days.'},{id:'pf2',addr:'915 Sorrel Ridge Ln',city:'Brandon, MS 39047',buy:121000,rehab:38200,sale:229500,days:97,note:'Sat vacant 8 months. New roof, vinyl plank floors, paint.'},{id:'pf3',addr:'3307 Kestrel Park Way',city:'Marietta, GA 30062',buy:204000,rehab:52800,sale:339000,days:141,note:'Opened up the kitchen wall. Got multiple offers.'}];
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
  const cp=$('#accts-panel');if(cp){cp.hidden=!ADMIN;if(ADMIN&&ACCTS===null)loadAccounts();else renderAccounts()}
  const sp=$('#sup-panel');if(sp){sp.hidden=!ADMIN;if(ADMIN)loadSupport()}
  const list=filtered();
  const stats=TEAM.map(m=>{const mine=list.filter(l=>whoOf(l)===m.id);return {m,mine:mine.length,called:mine.filter(l=>S(l.id).called).length,meet:mine.filter(l=>S(l.id).outcome==='meeting').length}});
  $('#team').innerHTML=stats.map(({m,mine,called,meet},i)=>`<div class="member" style="animation:rise .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:${i*70}ms"><div class="top">${avatar(m)}<div><b style="font-family:var(--f-display);font-size:20px">${m.name}</b><p class="hint" style="margin:0">${m.role}</p></div></div>
    <div class="nums"><div><span class="k">Leads</span><div class="v">${mine}</div></div><div><span class="k">Called</span><div class="v">${called}</div></div><div><span class="k">Meetings</span><div class="v">${meet}</div></div></div></div>`).join('');
  const calls=stats.map(s=>({m:s.m,n:BASE_CALLS[s.m.id]+s.called})).sort((a,b)=>b.n-a.n),mx=Math.max(...calls.map(c=>c.n));
  $('#board').innerHTML=calls.map((c,i)=>`<div class="board-row"><span style="display:flex;align-items:center;gap:8px;font-weight:800">${avatar(c.m)}${c.m.name}</span><span class="trk"><i class="barx-anim" style="width:${c.n/mx*100}%;background:${c.m.col};animation-delay:${i*90}ms"></i></span><b class="mono" style="text-align:right">${c.n}</b></div>`).join('');
}
$('#invite').addEventListener('click',()=>toast('Team invites open with the live app'));
window.FL_RENDER_NAV=()=>{try{renderNav()}catch(e){}};
$('#accts-q').addEventListener('input',e=>{acctQ=e.target.value;renderAccounts()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-billing-portal]');if(!b||!window.FL_BILLING_GO)return;e.preventDefault();window.FL_BILLING_GO('portal',b,toast)});

/* ---------- Staff: people who asked Flippy for a person ---------- */
let SUP=null,supAll=false;
function loadSupport(){const db=window.FL_DB;if(!ADMIN||!db)return;db.from('flippy_support').select('*').order('created_at',{ascending:false}).limit(200).then(({data,error})=>{if(error){SUP=[];const b=$('#sup');if(b)b.innerHTML=`<p class="hint" style="margin:0">Requests couldn't load yet${/does not exist|schema cache/i.test(error.message||'')?' (the Flippy update hasn\'t been installed)':''}.</p>`;return}SUP=data||[];renderSupport()})}
function renderSupport(){const box=$('#sup');if(!box||!SUP)return;const open=SUP.filter(r=>r.status!=='done'),rows=supAll?SUP:open;
  $('#sup-sum').textContent=`${open.length} waiting${SUP.length>open.length?' · '+(SUP.length-open.length)+' finished':''}`;
  const when=t=>new Date(t).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  box.innerHTML=rows.length?rows.map(r=>`<div class="sup-item${r.status==='done'?' done':''}"><div class="sup-top"><b>${esc(r.name||'No name given')}</b><span class="sup-meta">${when(r.created_at)}${r.page?' · '+esc(r.page):''}${r.status==='done'&&r.handled_at?' · done '+when(r.handled_at):''}</span></div>
    <div class="sup-reach">${r.phone?`<a href="tel:${esc(String(r.phone).replace(/[^\d+]/g,''))}">Call ${esc(r.phone)}</a>`:''}${r.email?`<a href="mailto:${esc(r.email)}">Email ${esc(r.email)}</a>`:''}</div>
    ${r.best_time?`<p><b>Best time:</b> ${esc(r.best_time)}</p>`:''}${r.message?`<p><b>They wrote:</b> ${esc(r.message)}</p>`:''}${r.summary?`<p class="sup-sumtxt"><b>Flippy's summary:</b> ${esc(r.summary)}</p>`:''}
    ${Array.isArray(r.transcript)&&r.transcript.length?`<details><summary>Show the chat (${r.transcript.length} messages)</summary><div class="sup-chat">${r.transcript.map(m=>`<p><b>${m.role==='user'?esc(r.name||'Customer'):'Flippy'}:</b> ${esc(m.content)}</p>`).join('')}</div></details>`:''}
    <div style="margin-top:10px">${r.status==='done'?`<button class="b3 ghost sm" type="button" data-sup="${r.id}" data-sup-to="open">Reopen</button>`:`<button class="b3 sm" type="button" data-sup="${r.id}" data-sup-to="done">Mark done</button>`}</div></div>`).join(''):`<p class="hint" style="margin:0">${supAll?'No requests yet.':'Nobody is waiting. New requests show up here.'}</p>`}
document.addEventListener('change',e=>{if(e.target.id==='sup-done'){supAll=e.target.checked;renderSupport()}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-sup]');if(!b||!window.FL_DB)return;b.disabled=true;const to=b.dataset.supTo,id=+b.dataset.sup;
  const {data:u}=await window.FL_DB.auth.getUser();const patch=to==='done'?{status:'done',handled_at:new Date().toISOString(),handled_by:u&&u.user?u.user.id:null}:{status:'open',handled_at:null,handled_by:null};
  const {error}=await window.FL_DB.from('flippy_support').update(patch).eq('id',id);if(error){b.disabled=false;toast('That did not work: '+error.message);return}
  Object.assign(SUP.find(r=>r.id===id)||{},patch);renderSupport();toast(to==='done'?'Marked done':'Reopened')});

/* ---------- Staff: Customers (every account; turn access on or off by hand) ---------- */
let ACCTS=null,acctQ='',acctBusy=null;
const ACC_ST=a=>a.is_staff?['Staff','st-live']:(['active','trialing'].includes(a.status)?['Paid · Stripe','st-live']:a.status==='past_due'?['Payment retrying','st-partial']:a.manual?['On · turned on by staff','st-live']:a.has_access?['On','st-live']:['Not on','st-not_yet']);
function loadAccounts(){if(!ADMIN||!ADMIN.accounts)return;ADMIN.accounts().then(r=>{ACCTS=r||[];renderAccounts()}).catch(err=>{ACCTS=[];const b=$('#accts');if(b)b.innerHTML=`<p class="hint" style="margin:0">Customers couldn't load yet${/function|does not exist|404/i.test(err.message||'')?' (the billing update hasn\'t been installed)':''}.</p>`})}
function renderAccounts(){const box=$('#accts');if(!box||!ACCTS)return;
  const q=acctQ.trim().toLowerCase(),rows=ACCTS.filter(a=>!q||((a.name||'')+' '+(a.email||'')).toLowerCase().includes(q));
  const on=ACCTS.filter(a=>a.has_access&&!a.is_staff).length;
  $('#accts-sum').textContent=`${ACCTS.length} ${ACCTS.length===1?'account':'accounts'} · ${on} with access`;
  box.innerHTML=rows.length?`<table class="acct"><thead><tr><th>Name</th><th>Joined</th><th>Access</th><th><span class="sr">Action</span></th></tr></thead><tbody>${rows.map(a=>{const [lab,cls]=ACC_ST(a),stripe=['active','trialing','past_due'].includes(a.status);
    const act=a.is_staff?'':stripe&&!a.manual?`<span class="hint" style="margin:0">Managed in Stripe</span>`:acctBusy===a.id?`<span class="acct-confirm">Turn off access for ${esc(a.name||a.email)}? <button class="b3 sm" type="button" data-acc-off="${esc(a.id)}">Turn off</button><button class="b3 ghost sm" type="button" data-acc-cancel>Keep on</button></span>`:a.manual?`<button class="b3 ghost sm" type="button" data-acc-ask="${esc(a.id)}">Turn off access</button>`:`<button class="b3 sm" type="button" data-acc-on="${esc(a.id)}">Turn on access</button>`;
    return `<tr><td><b>${esc(a.name||'No name given')}</b><br><span class="hint" style="margin:0">${esc(a.email||'')}${a.market&&a.market!=='both'?' · '+esc(a.market==='georgia-ga'?'Georgia':a.market==='mississippi-ms'?'Mississippi':a.market):''}</span></td><td>${a.created_at?short(String(a.created_at).slice(0,10)):'—'}</td><td><span class="st-chip ${cls}"><i></i>${lab}</span>${a.cancel_at_period_end&&a.current_period_end?`<br><span class="hint" style="margin:0">Ends ${short(String(a.current_period_end).slice(0,10))}</span>`:''}</td><td style="text-align:right">${act}</td></tr>`}).join('')}</tbody></table>`:`<p class="hint" style="margin:0">${q?'No account matches that.':'No accounts yet.'}</p>`}
document.addEventListener('click',async e=>{const on=e.target.closest('[data-acc-on]'),ask=e.target.closest('[data-acc-ask]'),off=e.target.closest('[data-acc-off]'),cancel=e.target.closest('[data-acc-cancel]');
  if(ask){acctBusy=ask.dataset.accAsk;renderAccounts();return}
  if(cancel){acctBusy=null;renderAccounts();return}
  if(!on&&!off)return;const id=(on||off).dataset[on?'accOn':'accOff'],a=ACCTS.find(x=>x.id===id);(on||off).disabled=true;
  try{const r=await ADMIN.setAccess(id,!!on);Object.assign(a,r||{},{manual:!!on});if(r&&'has_access' in r)a.has_access=r.has_access;else a.has_access=!!on||['active','trialing','past_due'].includes(a.status);acctBusy=null;renderAccounts();toast(on?`Access turned on for ${a.name||a.email}`:`Access turned off for ${a.name||a.email}`)}
  catch(err){(on||off).disabled=false;toast('That did not work: '+(err.message||err))}});


/* ---------- New since yesterday (top of the Alerts page) and the daily email settings ----------
   New means added to FlipList, not filed: created_at, by calendar day on this device. Same rules as the starting list
   (sale 14 or more days out, not priced above the area value), whatever filters are set on the Leads page. */
const addedMs=l=>l.added?new Date(l.added).getTime():0;
const dayStart=back=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate()-back).getTime()};
const freshOk=l=>{const n=daysTo(l.sale),g=gapOf(l);return LISTED.includes(stageOf(l))&&(l.sale==null||n>=14)&&(g==null||g>0)};
const freshLeads=back=>ALL.filter(l=>addedMs(l)>=dayStart(back)&&freshOk(l)).sort((a,b)=>addedMs(b)-addedMs(a)||score(b)-score(a));
const freshProbates=back=>(PROB.rows||[]).filter(r=>Math.min(...(r.docs||[r]).map(x=>new Date(x.created_at||0).getTime()))>=dayStart(back));
let freshShown=12;
function freshRow(l){const g=gapOf(l),ph=cover(l);return `<div class="feed-item nf-row${ph?'':' plain'}" tabindex="0" role="link" data-fresh="${esc(l.id)}">${ph?`<span class="thumb">${media(ph,l.id)}</span>`:''}<div style="min-width:0"><b>${esc(l.addr)}</b><small>${esc(l.city)} · ${isAbsList(l)?'Absentee owner':l.sale?'Sale '+short(l.sale):'No sale date yet'}</small><small${g==null?'>Value not matched yet':' class="nf-gap">'+k(g)+' below area value'}</small></div></div>`}
function renderFresh(){const box=$('#nf-list');if(!box)return;
  if(!PROB.rows&&!PROB.err)loadProbate();
  const wk=freshLeads(6),since=dayStart(1),today=dayStart(0),nNew=wk.filter(l=>addedMs(l)>=since).length,pr=freshProbates(1).length;
  $('#nf-sum').textContent=nNew?`${nNew.toLocaleString()} ${nNew===1?'house':'houses'} added since yesterday, newest first.`:wk.length?'No new houses since yesterday. These came in earlier this week.':'No new houses this week. New ones show here as soon as they are added.';
  const cut=wk.slice(0,freshShown),groups=[['Today',l=>addedMs(l)>=today],['Yesterday',l=>addedMs(l)>=since&&addedMs(l)<today],['Earlier this week',l=>addedMs(l)<since]];
  box.innerHTML=groups.map(([t,f])=>{const n=wk.filter(f).length,r=cut.filter(f);return r.length?`<h4 class="nf-day">${t}<span>${n.toLocaleString()}</span></h4><div class="nf-grid">${r.map(freshRow).join('')}</div>`:''}).join('')
    +(wk.length>cut.length?`<button class="b3 ghost" type="button" id="nf-more">Show ${Math.min(24,wk.length-cut.length)} more</button>`:'')
    +(pr?`<p class="nf-prob"><b>${pr.toLocaleString()} new probate ${pr===1?'estate':'estates'}</b> since yesterday. <a href="#probate">See probates</a></p>`:'')}
document.addEventListener('click',e=>{const r=e.target.closest('[data-fresh]');if(r){openLead(r.dataset.fresh);return}if(e.target.closest('#nf-more')){freshShown+=24;renderFresh()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-fresh]'))openLead(e.target.dataset.fresh)});
/* The settings show to everyone once config.js has emailAlerts on. Until then only staff see them, for testing. */
const ALERT_CFG=window.FLIPLIST_CONFIG||{},alertsApi=window.FL_ALERTS||null;
const ALERTS_ON=!!ALERT_CFG.emailAlerts,TEXTS_ON=!!ALERT_CFG.textAlerts;let ALERT_SET=null,alertErr=false;
function renderAlertSettings(){const box=$('#al-set');if(!box)return;const show=alertsApi&&(ALERTS_ON||ADMIN);
  box.hidden=!show;$('#nf-wrap').classList.toggle('one',!show);if(!show)return;
  if(!ALERT_SET){box.innerHTML=`<h3>Daily alerts</h3><p class="hint">${alertErr?'Your alert settings could not load. Try again in a minute.':'Loading your settings…'}</p>`;return}
  const a=ALERT_SET,where=(a.counties||[])[0]||'',has=t=>a.lead_types.includes(t);
  const box1=(id,on,t,sub)=>`<label class="rchk"><input type="checkbox" id="${id}" ${on?'checked':''}><span class="bx" aria-hidden="true"></span><span class="tx"><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span></label>`;
  const cs=COUNTIES.filter(c=>STATES.includes(c.st)&&(c.id===where||ALL.some(l=>l.cty===c.name&&l.st===c.st))).sort((x,y)=>x.name.localeCompare(y.name));
  box.innerHTML=`<h3>Daily alerts</h3><p class="hint">One message each morning with what's new. Nothing new means no message.</p>
    ${ALERTS_ON?'':'<p class="nf-test">Only staff see this box. Customers see it once sending is turned on.</p>'}
    <form id="al-form">${box1('al-email',a.email,'Email me',esc(a.address))}
    ${TEXTS_ON?box1('al-sms',a.sms,'Text me','One text a day at most')+`<div class="field" id="al-ph" ${a.sms?'':'hidden'}><label for="al-phone">Mobile number</label><input id="al-phone" type="tel" autocomplete="tel" value="${esc(a.phone||'')}"><small class="hint" style="margin:0">By turning this on you agree to get one automated text a day from FlipList. Message and data rates may apply. Reply STOP to end or HELP for help.</small></div>`:''}
    <fieldset><legend>What to include</legend>${box1('al-fore',has('foreclosure'),'Foreclosure sales')}${box1('al-prob',has('probate'),'Probates')}${ALL.some(isAbsList)?box1('al-abs',has('absentee'),'Absentee owners'):''}</fieldset>
    <div class="field"><label for="al-where">Where</label><select id="al-where"><option value="">Everywhere on my plan</option>${STATES.map(s=>`<option value="${s}" ${where===s?'selected':''}>All of ${COUNTY[s]}</option>`).join('')}${cs.map(c=>`<option value="${esc(c.id)}" ${where===c.id?'selected':''}>${esc(c.name)} County, ${c.st}</option>`).join('')}</select></div>
    <button class="b3" type="submit" style="width:100%">Save my alerts</button><p class="hint" id="al-msg" role="status"></p></form>`}
function loadAlertSettings(){if(!alertsApi||!(ALERTS_ON||ADMIN))return;alertsApi.load().then(r=>{ALERT_SET=r}).catch(()=>{alertErr=true}).then(renderAlertSettings)}
document.addEventListener('change',e=>{if(e.target.id==='al-sms')$('#al-ph').hidden=!e.target.checked});
document.addEventListener('submit',async e=>{if(e.target.id!=='al-form')return;e.preventDefault();
  const on=id=>{const x=$(id);return !!(x&&x.checked)},msg=t=>{$('#al-msg').textContent=t},btn=e.target.querySelector('[type=submit]');
  const types=[['#al-fore','foreclosure'],['#al-prob','probate'],['#al-abs','absentee']].filter(([id])=>on(id)).map(x=>x[1]);
  const want={email:on('#al-email'),sms:TEXTS_ON?on('#al-sms'):ALERT_SET.sms,phone:TEXTS_ON?$('#al-phone').value.trim():ALERT_SET.phone,lead_types:types,counties:$('#al-where').value?[$('#al-where').value]:[]};
  if((want.email||want.sms)&&!types.length){msg('Check at least one kind of lead to include.');return}
  if(TEXTS_ON&&want.sms&&!/^1?\d{10}$/.test(want.phone.replace(/\D/g,''))){msg('Enter a 10-digit mobile number.');$('#al-phone').focus();return}
  btn.disabled=true;try{ALERT_SET=await alertsApi.save(want,ALERT_SET);renderAlertSettings();$('#al-msg').textContent=want.email||want.sms?(ALERTS_ON?'Saved. Your alerts are on.':'Saved. Sending is not turned on yet.'):'Saved. Your alerts are off.'}
  catch(err){btn.disabled=false;msg('Not saved. Check your connection and try again.')}});

/* ---------- Alerts ---------- */
function alertItems(){const out=[];
  for(const li of LISTS){const now=leadsFor(li),ids=new Set(now.map(l=>l.id)),seen=new Set(li.seen||[]),names=(li.filters||{}).names||{};
    now.filter(l=>!seen.has(l.id)).forEach(l=>out.push({kind:'new',l,li,when:l.filed}));
    now.filter(l=>{const n=daysTo(l.sale);return n!=null&&n>=0&&n<=7}).forEach(l=>out.push({kind:'soon',l,li,when:l.sale}));
    (li.ids||[]).filter(id=>!ids.has(id)).forEach(id=>{const l=byId(id);out.push({kind:'gone',l,li,id,name:names[id]||(l&&l.addr)||'A lead',why:l?STAGES[stageOf(l)][0]:'No longer listed for sale'})})}
  return out}
function renderAlerts(){
  renderFresh();if(!document.activeElement||!document.activeElement.closest('#al-form'))renderAlertSettings();
  const items=alertItems(),K={new:['New filing','var(--sea)',I.bell],soon:['Sale within 7 days','var(--coral)',I.clock],gone:['Cured, sold or removed','#6E6A66',I.x]};
  $('#feed-sum').textContent=!LISTS.length?'No saved lists yet, so nothing to watch.':items.length?`${items.length} ${items.length===1?'alert':'alerts'} across ${LISTS.length} saved ${LISTS.length===1?'list':'lists'}.`:'All caught up. Nothing new on your saved lists.';
  $('#feed').innerHTML=items.map((a,i)=>{const [lab,col,ic]=K[a.kind];return `<div class="alert-item" ${a.l&&a.kind!=='gone'?`data-id-alert="${a.l.id}" tabindex="0"`:''} style="animation:rise .45s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:${i*30}ms"><span class="ai" style="background:${col}">${ic}</span><div style="min-width:0"><b>${lab}: ${esc(a.kind==='gone'?a.name:a.l.addr)}</b><small>${esc(a.li.name)}${a.kind==='new'?` · ${STAGES[stageOf(a.l)][0]} · filed ${short(a.l.filed)}`:a.kind==='soon'?` · sale ${longDate(a.l.sale)} · ${venueOf(a.l)?esc(venueOf(a.l)):'venue in the notice'}`:` · ${esc(a.why)}`}</small></div></div>`}).join('');
}
$('#al-seen').addEventListener('click',async()=>{for(const li of LISTS){const now=leadsFor(li);li.seen=now.map(l=>l.id);li.ids=now.map(l=>l.id);li.filters={...li.filters,names:Object.fromEntries(now.map(l=>[l.id,l.addr]))};try{Object.assign(li,await listsApi.save(li))}catch(e){}}renderAlerts();renderNav();toast('Alerts marked as seen')});
$('#feed').addEventListener('click',e=>{const f=e.target.closest('[data-id-alert]');if(f)openLead(f.dataset.idAlert)});
$('#feed').addEventListener('keydown',e=>{const f=e.target.closest('[data-id-alert]');if(f&&e.key==='Enter')openLead(f.dataset.idAlert)});

/* ---------- Probate leads (Mississippi estate records from county chancery clerk land records) ---------- */
const STAGE_CLASS=s=>/^(Early|Notice to creditors)/.test(s)?'early':/^Heirship summons/.test(s)?'heirs':/^Estate named on parcel/.test(s)?'check':/^Sale/.test(s)?'sold':/heirs|heirship|decree/.test(s||'')?'heirs':'check';
// One card per estate or house (Tori, Dec 11: "there are duplications"). The clerk records one row per recorded document, so one estate
// can have many deeds and affidavits (up to 10). Rows are joined when they share, in the same county:
//   the deceased's name (word order and "estate"/"decd" ignored), or a matched street address, or, for rows with no name,
//   the same executor or administrator on the same day. Every document is kept and listed under Record details.
function probGroup(rows){const STOP=new Set(['ESTATE','OF','DECD','DECEASED','THE','EST','EXECUTOR','EXECUTRIX','EXECUTORS','ADMINISTRATOR','ADMINISTRATRIX','ADMINISTRATORS','CO','ET','AL']);
  const nk=v=>{const t=String(v||'').toUpperCase().replace(/[^A-Z0-9 ]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w));return t.length?t.sort().join(' '):''};
  const par=rows.map((_,i)=>i),find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i},seen=new Map();
  rows.forEach((r,i)=>{const keys=[],n=nk(r.deceased);if(n)keys.push('n|'+r.county+'|'+n);
    splitV(r.property_address).forEach(a=>keys.push('a|'+r.county+'|'+a.toUpperCase().replace(/\s+/g,' ')));
    // Same piece of land on the same day (a family filing one heirship affidavit per heir) is one lead.
    const lg=String(r.legal_description||'').toUpperCase().replace(/\s+/g,' ').trim();if(lg&&!/^NO LEGAL/.test(lg))keys.push('l|'+r.county+'|'+lg+'|'+r.recorded_on+(/^S-T-R [\w-]+$/.test(lg)?'|'+nk(r.grantee):'')); // a bare section-township-range is a square mile, so it also needs the same grantee
    if(!n){const x=nk(r.executor||(/EXECUT|ADMINIST/i.test(r.grantor||'')?r.grantor:''));if(x)keys.push('x|'+r.county+'|'+x);
      // A name marked as the deceased inside From / To ("HOLDER MYRTIS MARIE DECEDENT", "SHEPHERD JAMES R JR -DEC- ET AL") counts as the estate name.
      String((r.grantor||'')+';'+(r.grantee||'')).split(';').filter(v=>/\b(DECEDENT|DECEASED|DECD|DEC|ESTATE)\b/i.test(v)).forEach(v=>{const d2=nk(v.replace(/\bDEC\b/ig,' '));if(d2)keys.push('n|'+r.county+'|'+d2)});
      // Same people on both sides of deeds recorded the same day = one estate handing out several pieces of land.
      if(r.grantor&&r.grantee&&!/^THE PUBLIC$/i.test(r.grantee.trim()))keys.push('g|'+r.county+'|'+nk(r.grantor)+'|'+nk(r.grantee)+'|'+r.recorded_on)}
    keys.forEach(k=>{if(seen.has(k))par[find(i)]=find(seen.get(k));else seen.set(k,i)})});
  const g=new Map();rows.forEach((r,i)=>{const k=find(i);if(!g.has(k))g.set(k,[]);g.get(k).push(r)});
  const uniq=a=>[...new Set(a.filter(Boolean))],join=a=>uniq(a).join(' | ');
  return [...g.values()].map(docs=>{docs.sort((a,b)=>String(b.recorded_on||'').localeCompare(String(a.recorded_on||''))||a.id-b.id);
    if(docs.length===1)return docs[0];
    // The card's main record: the one with the best phone and address (same order as the list), newest first on a tie.
    const base=[...docs].sort((a,b)=>probRank(b)-probRank(a))[0],m={...base};
    const withPh=docs.filter(r=>r.lead_phone),withAddr=docs.filter(r=>r.property_address);
    m.property_address=join([base.property_address,...withAddr.map(r=>r.property_address)].flatMap(splitV))||null;
    if(!m.property_address)m.possible_address=join(docs.flatMap(r=>splitV(r.possible_address)))||null;
    if(withPh.length){const best=base.lead_phone?base:withPh[0];
      m.lead_phone=join([best,...withPh].flatMap(r=>splitV(r.lead_phone)));m.lead_contact=join([best,...withPh].flatMap(r=>splitV(r.lead_contact)));
      m.contact_role=join([best,...withPh].flatMap(r=>splitV(r.contact_role)));m.phone_match=join([best,...withPh].flatMap(r=>splitV(r.phone_match)));m.phone_source=join([best,...withPh].flatMap(r=>splitV(r.phone_source)))}
    else{const pp=docs.find(r=>r.possible_phone);if(pp)Object.assign(m,{possible_phone:pp.possible_phone,possible_contact:pp.possible_contact,possible_phone_basis:pp.possible_phone_basis,possible_phone_source:pp.possible_phone_source})}
    {const nm=uniq(docs.map(r=>r.deceased&&tcase(r.deceased)));m.deceased=nm.length>3?nm.slice(0,2).join(' · ')+` · and ${nm.length-2} more`:nm.join(' · ')||null}
    m.recorded_on=docs[0].recorded_on;m.stage=docs[0].stage;m.docs=docs;
    m._q=docs.map(r=>[r.deceased,r.executor,r.grantor,r.grantee,r.legal_description,r.parcel,r.property_address,r.possible_address,r.lead_contact,r.possible_contact].join(' ')).join(' ');
    return m})
  .sort((a,b)=>String(b.recorded_on||'').localeCompare(String(a.recorded_on||''))||a.id-b.id)}
async function loadProbate(){if(PROB.rows||PROB.busy)return PROB.busy;
  PROB.busy=(async()=>{try{const db=window.FL_DB;let out=[];
      if(db){for(let from=0;;from+=1000){const {data,error}=await db.from('probate_records').select('*').order('recorded_on',{ascending:false}).order('id').range(from,from+999);if(error)throw error;out.push(...data);if(data.length<1000)break}}
      else out=window.FL_PROBATE_DEMO||[];
      PROB.raw=out.length;PROB.rows=probGroup(out);PROB.err=null}catch(e){PROB.err=e;PROB.rows=null}
    PROB.busy=null;renderNav();if(SECS[route()]==='leads-view')renderLeads();else paintFilterBar();if(route()==='probate')renderProbate();if(route()==='alerts')renderFresh()})();
  return PROB.busy}
const probCounty=()=>{const c=filters.cty&&cSel();return c&&c.st==='MS'?c.name:''};
const splitV=v=>String(v||'').split(/\s*\|\s*/).map(x=>x.trim()).filter(Boolean);
const tcase=v=>String(v||'').toLowerCase().replace(/(^|[\s,.'\-(])([a-z])/g,(m,p,c)=>p+c.toUpperCase()).replace(/\bIi\b/g,'II').replace(/\bIii\b/g,'III').replace(/\bJr\b/g,'Jr').replace(/\bEt Al\b/g,'et al');
const people=v=>splitV(String(v||'').replace(/;\s*/g,' | ')).map(x=>tcase(x.replace(/,(?=\S)/g,', '))).join(' · ');
const STAGE_SHORT=s=>{s=s||'';return /^Notice to creditors/.test(s)?'Notice to creditors':/^Heirship summons/.test(s)?'Heirship summons':/^Estate named on parcel/.test(s)?'Estate on the tax roll':/^Early/.test(s)?'Will recorded':/^Sale/.test(s)?'Estate sold the house':/heirship/.test(s)?'Heirship affidavit':/decree/.test(s)?'Court decree':/heirs/.test(s)?'Went to the heirs':/affidavit/i.test(s)?'Estate affidavit':'Estate record'};
const hasPhone=r=>!!(r.lead_phone||r.possible_phone),hasAddr=r=>!!(r.property_address||r.possible_address);
// Tori (Dec 11): records with a street address and a phone first, then phone only, then address only. Newest first within each group (rows arrive newest first and sort is stable).
const probRank=r=>{const a=!!r.property_address,p=hasPhone(r);return (a&&p?6:p?4:a?2:0)+(r.lead_phone?1:0)};
function probMatches(r,o){const qq=(o.q||'').trim().toLowerCase();
  if(o.cty&&r.county!==o.cty)return false;if(o.stage&&STAGE_CLASS(r.stage)!==o.stage)return false;
  if(o.has==='phone'&&!hasPhone(r))return false;if(o.has==='verified'&&!r.lead_phone)return false;if(o.has==='addr'&&!r.property_address)return false;
  if(o.since&&o.since!=='all'&&r.recorded_on&&(TODAY-d(r.recorded_on))/dayMs>+o.since)return false;
  if(qq&&![r._q||'',r.deceased,r.executor,r.grantor,r.grantee,r.legal_description,r.parcel,r.county,r.property_address,r.possible_address,r.lead_contact,r.possible_contact].join(' ').toLowerCase().includes(qq))return false;return true}
const pv=(k2,v)=>v?`<div class="pd-f"><dt>${k2}</dt><dd>${esc(v)}</dd></div>`:'';
const srcLinks=v=>{const u=[...new Set(splitV(v).filter(x=>/^https?:\/\//.test(x)))];return u.length?u.map((x,i)=>`<a href="${esc(x)}" target="_blank" rel="noopener">Source${u.length>1?' '+(i+1):''} ↗</a>`).join(' '):''};
function probCard(r){const st=STAGE_CLASS(r.stage),addrs=splitV(r.property_address),poss=splitV(r.possible_address);
  const day=r.recorded_on?d(r.recorded_on).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
  const street=a=>{const i=a.indexOf(',');return i<0?[a,'']:[a.slice(0,i),a.slice(i+1).trim()]};
  let place;
  if(addrs.length){const [s1,c1]=street(addrs[0]);place=`<h3 class="pc-addr">${esc(tcase(s1))}</h3><p class="pc-city">${esc(tcase(c1).replace(/\bMs\b/,'MS'))}${addrs.length>1?` · <b>+${addrs.length-1} more ${addrs.length===2?'house':'houses'}</b>`:''}</p>`}
  else if(poss.length){const [s1,c1]=street(poss[0]);place=`<h3 class="pc-addr">${esc(tcase(s1))}</h3><p class="pc-city">${esc(tcase(c1).replace(/\bMs\b/,'MS'))} · <span class="pc-check">Possible address, check it</span></p>`}
  else place=`<h3 class="pc-addr pc-none">Street address not found yet</h3><p class="pc-city">${esc(r.county)} County, MS</p>`;
  const ph=splitV(r.lead_phone),who=splitV(r.lead_contact),pph=splitV(r.possible_phone),pwho=splitV(r.possible_contact);
  const call=(p,cls='')=>`<a class="pc-tel${cls}" href="${esc(telOf(p))}">${I.phone}<span>${esc(p)}</span></a>`;
  let contact;
  if(ph.length)contact=`<div class="pc-contact ok"><p class="pc-k">Contact</p><p class="pc-who">${esc(who.map(tcase).join(' · ')||'Name not given')}${r.contact_role?`<small>${esc(splitV(r.contact_role).join(' · '))}</small>`:''}</p><div class="pc-tels">${ph.map(p=>call(p)).join('')}</div></div>`;
  else if(pph.length)contact=`<div class="pc-contact maybe"><p class="pc-k">Possible contact · confirm it's them first</p><p class="pc-who">${esc(pwho.map(tcase).join(' · ')||'Name not given')}${/listing|unverified/i.test(splitV(r.possible_phone_basis)[0]||'')?`<small>${esc(splitV(r.possible_phone_basis)[0])}</small>`:''}</p><div class="pc-tels">${pph.map(p=>call(p,' maybe')).join('')}</div></div>`;
  else{const pub=/^\s*THE PUBLIC\s*$/i.test(r.grantee||'');
    const person=r.executor?['Executor or administrator',people(r.executor)]:r.grantee&&!pub?['Property went to',people(r.grantee)]:r.grantor?['Signed by',people(r.grantor)]:null;
    contact=`<div class="pc-contact none"><p class="pc-k">${person?esc(person[0]):'Contact'}</p><p class="pc-who">${person?esc(person[1]):'Not on the record'}</p><p class="pc-nophone">No phone number yet</p></div>`}
  const est=r.deceased?(r.docs&&r.deceased.includes(' · ')?`Estates of ${r.deceased}`:`Estate of ${tcase(r.deceased)}`):'Name of the deceased isn\'t on this record';
  // Google Street View of the matched street address only (not "possible" addresses), loaded live and never saved, like the house cards.
  const sv=addrs.length?(()=>{const [s1,c1]=street(addrs[0]);return /^\d/.test(s1)?streetView({addr:s1,city:c1}):null})():null;
  const photo=addrs.length?`<div class="ph pc-ph">${media(sv)}</div>`:'';
  return `<article class="pc pc-${st}${photo?' pc-has-ph':''}">${photo}
    <p class="lc-kind pc-kind">${I.estate}Probate lead</p>
    <div class="pc-top"><span class="pc-stage"><i></i>${STAGE_SHORT(r.stage)}</span>${day?`<span class="pc-date">${day}</span>`:''}</div>
    ${place}
    <p class="pc-estate${r.deceased?'':' pc-none'}">${esc(est)}</p>
    ${(()=>{const w=String(r.address_match||'').split(/(?<=\.)\s+/).filter(x=>/lower confidence|commercial|coordinate outreach|share one administrator/i.test(x));return w.length?`<p class="pc-flag">${esc(String(r.address_match).trim())}</p>`:''})()}
    ${contact}
    <details class="pc-more"><summary>Record details</summary><dl>
      ${pv('County',r.county+' County, MS')}${pv('Document',r.document_type)}${pv('Recorded stage',r.stage)}
      ${r.executor?pv('Executor or administrator',people(r.executor)):''}${pv('From',people(r.grantor))}${pv('To',people(r.grantee))}
      ${pv('Legal description',r.legal_description)}${pv('Parcel #',r.parcel||r.research_parcel)}
      ${addrs.length>1?pv('All matched addresses',addrs.map(tcase).join(' · ')):''}${poss.length&&addrs.length?pv('Possible address',poss.map(tcase).join(' · ')):''}
      ${pv('How the address was found',[...new Set(splitV(r.address_match))].join(' · '))}${ph.length?pv('How the phone was found',[...new Set(splitV(r.phone_match))].join(' · ')):''}${!ph.length&&pph.length?pv('Why it might be them',splitV(r.possible_phone_basis).join(' · ')):''}
      ${r.docs?'':pv('Book / page',r.book_page)}${pv('Record from',r.source)}${r.note?pv('Note',r.note):''}
      ${r.docs?`<div class="pd-f pc-docs"><dt>${r.docs.length} recorded documents for this estate</dt><dd><ul>${r.docs.map(x=>`<li>${x.recorded_on?esc(d(x.recorded_on).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})):''} · ${esc(x.document_type||'Document')}${x.book_page?' · Book/page '+esc(x.book_page):''}</li>`).join('')}</ul></dd></div>`:''}
    </dl>${(()=>{const l=[srcLinks(r.phone_source),srcLinks(r.possible_phone_source),srcLinks(r.property_source)].filter(Boolean).join(' ');return l?`<p class="pc-links">${l}</p>`:''})()}</details>
  </article>`}
// Probate leads mixed into All leads (Eric, Dec 11): only on the All leads view, when Probates is checked.
// They follow the search box and the Where county (Mississippi only). Map areas and Absentee only don't apply to them, so they hide then.
function leadProbates(){if(view!=='all'||!filters.prob||filters.ids||area||filters.absentee)return[];
  if(!PROB.rows){if(!PROB.err)loadProbate();return[]}
  if(county==='GA')return[];
  const c=filters.cty&&cSel();if(c&&c.st!=='MS')return[];
  const pl=(filters.place||'').toLowerCase();
  return PROB.rows.filter(r=>probMatches(r,{q,cty:c?c.name:'',stage:'',since:'all',has:''})&&(!pl||String(r.property_address||'').toLowerCase().includes(pl))).sort((x,y)=>probRank(y)-probRank(x))}
document.addEventListener('click',e=>{if(e.target.closest('[data-more-prob]')){PROB.mainShown+=24;renderLeads()}});
function renderProbate(){const box=$('#probate');if(!box)return;
  if(!PROB.rows){box.innerHTML=`<p class="pr-load">${PROB.err?'Probate records could not load right now. Try again in a minute.':'Loading probate records…'}</p>`;if(!PROB.err)loadProbate();return}
  const all=PROB.rows,counties=[...new Set(all.map(r=>r.county))].sort();
  const ctl=$('#pr-cty');if(ctl&&ctl.options.length<=1)ctl.innerHTML='<option value="">All counties</option>'+counties.map(c=>`<option value="${esc(c)}">${esc(c)} County (${all.filter(r=>r.county===c).length.toLocaleString()})</option>`).join('');
  const rows=all.filter(r=>probMatches(r,PROB)).sort((x,y)=>probRank(y)-probRank(x));
  const narrowed=PROB.q||PROB.cty||PROB.stage||PROB.has||PROB.since!=='all';
  const nP=all.filter(r=>r.lead_phone).length,nA=all.filter(r=>r.property_address).length;
  $('#pr-sum').innerHTML=`<b>Showing ${Math.min(rows.length,PROB.shown).toLocaleString()} of ${rows.length.toLocaleString()} estates</b>${!narrowed&&(nP||nA)?`<span>${nP} with a phone · ${nA.toLocaleString()} with a street address</span>`:''}${narrowed?` <span>(${all.length.toLocaleString()} in all)</span> <button type="button" class="b3 nw-all sm" id="pr-reset">Show all records</button>`:''}`;
  box.innerHTML=rows.length?`<div class="pr-grid">${rows.slice(0,PROB.shown).map(probCard).join('')}</div>${rows.length>PROB.shown?`<div class="pr-more"><button type="button" class="b3 ghost" id="pr-more">Show ${Math.min(60,rows.length-PROB.shown)} more</button></div>`:''}`:`<div class="empty">${I.wave}<p>No probate record matches. Try another county or clear the search.</p><button type="button" class="b3 nw-all" id="pr-reset2">Show all records</button></div>`}
(()=>{const on=(id,ev,fn)=>{const e=$(id);if(e)e.addEventListener(ev,fn)};
  on('#pr-q','input',e=>{PROB.q=e.target.value;PROB.shown=60;renderProbate()});
  on('#pr-cty','change',e=>{PROB.cty=e.target.value;PROB.shown=60;renderProbate()});
  on('#pr-stage','change',e=>{PROB.stage=e.target.value;PROB.shown=60;renderProbate()});
  on('#pr-since','change',e=>{PROB.since=e.target.value;PROB.shown=60;renderProbate()});
  on('#pr-has','change',e=>{PROB.has=e.target.value;PROB.shown=60;renderProbate()});
  on('#pr-csv','click',()=>{if(!PROB.rows)return;const rows=PROB.rows.filter(r=>probMatches(r,PROB)),H=['Property address','Possible property address','Lead contact','Contact role','Lead phone','Possible contact','Possible phone (confirm identity)','Deceased / estate','County','Stage','Document type','Recorded date','Executor / administrator','Grantor (from)','Grantee (to)','Parcel #','Property / legal description','Book / page','Note','Source'],F=['property_address','possible_address','lead_contact','contact_role','lead_phone','possible_contact','possible_phone','deceased','county','stage','document_type','recorded_on','executor','grantor','grantee','parcel','legal_description','book_page','note','source'];
    const cq=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
    const blob=new Blob([[H.join(','),...rows.map(r=>F.map(f=>cq(r[f])).join(','))].join('\n')],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='flipList-probate-leads.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast(`Exported ${rows.length.toLocaleString()} estates`)});
  document.addEventListener('click',e=>{if(e.target.closest('#pr-more')){PROB.shown+=60;renderProbate();return}
    if(e.target.closest('#pr-reset,#pr-reset2')){PROB.q='';PROB.cty='';PROB.stage='';PROB.has='';PROB.since='all';PROB.shown=60;['#pr-q','#pr-cty','#pr-stage','#pr-has','#pr-since'].forEach(id=>{const x=$(id);if(x)x.value=id==='#pr-since'?'all':''});renderProbate()}});
})();

setTimeout(()=>{if(window.FL_DB)loadProbate()},3000);
/* ---------- More sheet (phone) ---------- */
function closeMore(){$('#more').classList.remove('open');$('#more').setAttribute('aria-hidden','true');if(!current)$('#scrim').classList.remove('open')}
document.addEventListener('click',e=>{const dm=document.querySelector('#side-all details[open]');if(dm&&(!e.target.closest('#side-all details')||e.target.closest('.menu-pop a')))dm.open=false;if(e.target.closest('#more-btn')){$('#more').classList.add('open');$('#more').setAttribute('aria-hidden','false');$('#scrim').classList.add('open')}else if(e.target.closest('#more a'))closeMore()});
document.addEventListener('input',e=>{if(e.target.matches('.ba input[type=range]'))e.target.parentElement.style.setProperty('--cut',e.target.value+'%')});

/* ---------- Banner photos ----------
   data/banner-photos.json is refreshed every week by a GitHub Action (.github/workflows/banner-photos.yml) from Unsplash.
   Photos load straight from Unsplash (hotlinked, as Unsplash's API rules require) and each banner credits and links its photographer.
   A different photo shows on each page, and they change every day. Until the file has photos, the built-in credited photos stay. */
const UTM='utm_source=fliplist&utm_medium=referral',withUtm=u=>u+(u.includes('?')?'&':'?')+UTM;
async function loadBanners(){
  let data;try{const r=await fetch('data/banner-photos.json?d='+new Date().toISOString().slice(0,10),{cache:'no-cache'});if(!r.ok)return;data=await r.json()}catch(e){return}
  const pool=(data&&data.photos||[]).filter(p=>p&&/^https:\/\/images\.unsplash\.com\//.test(p.src)&&p.name&&p.user&&p.page);if(!pool.length)return;
  const day=Math.floor(Date.now()/864e5);
  document.querySelectorAll('.shore').forEach((el,i)=>{const p=pool[(day+i*5)%pool.length];
    el.style.setProperty('--ph',`url("${p.src.replace(/"/g,'%22')}")`);el.style.setProperty('--pp','50% 50%');el.classList.add('has-cr');
    let a=el.querySelector(':scope>.shore-cr');if(!a){a=document.createElement('p');a.className='shore-cr';el.appendChild(a)}
    a.innerHTML=`Photo: <a href="${esc(withUtm(p.user))}" target="_blank" rel="noopener">${esc(p.name)}</a> on <a href="${esc(withUtm('https://unsplash.com/'))}" target="_blank" rel="noopener">Unsplash</a>`});
  const cr=document.querySelector('.photo-credits');if(cr){const seen=new Set([...cr.querySelectorAll('a')].map(a=>a.textContent));
    const add=pool.filter(p=>!seen.has(p.name)&&seen.add(p.name)).map(p=>`<a href="${esc(withUtm(p.user))}" target="_blank" rel="noopener">${esc(p.name)}</a>`);
    const as=[...cr.querySelectorAll('a')],at=as[as.length-2];if(add.length&&at)at.insertAdjacentHTML('afterend',', '+add.join(', '))}
}
loadBanners();

/* ---------- Routing ---------- */
const SECS={inbox:'inbox-view',lists:'lists-view',all:'leads-view',todo:'leads-view',hot:'leads-view',meeting:'leads-view',calc:'calc-view',map:'map-view',pulse:'pulse-view',probate:'probate-view',portfolio:'portfolio-view',team:'team-view',alerts:'alerts-view'};
function route(){const h=location.hash.slice(1);if(h.startsWith('lead/'))return leadFrom;return SECS[h]?h:'all'}
function renderCurrent(){const r=route();({map:renderMap,pulse:renderPulse,probate:renderProbate,portfolio:renderPortfolio,team:renderTeam,lists:renderLists,alerts:renderAlerts,inbox:renderInbox}[r]||(()=>{}))();renderNav()}
let baseShown=null;
function go(){
  const lid=leadHash();
  if(lid){if(!byId(lid)){toast('That house is no longer on the list');location.replace('#'+leadFrom);return}
    if(baseShown!==route())showBase();if(!(current&&current.id===lid&&$('#drawer').classList.contains('open')))showLead(lid);return}
  if(current){hideLead();if(baseShown===route())return}showBase()}
function showBase(){
  const r=route();baseShown=r;if($('#more').classList.contains('open'))closeMore();if(!$('#sheet').hidden)closeSheet();
  Object.values(SECS).forEach(id=>document.getElementById(id).hidden=true);document.getElementById(SECS[r]).hidden=false;
  if(r==='calc'){store.set('calcId6',calcId);buildDealPick();calcId=$('#deal-pick').value;fillCalc(true);renderNav()}
  else if(SECS[r]==='leads-view'){view=r;renderLeads()}
  else renderCurrent();
  sizeW();drawW();window.scrollTo(0,0);
}
addEventListener('hashchange',go);window.FL_APP={state:()=>state,go};
loadAlertSettings();if(ADMIN){$('#add-lead').hidden=false;loadInbox()}fillPicker();loadShapes();listsApi.load().then(ls=>{LISTS=ls||[];renderNav();if(route()==='lists')renderLists();if(route()==='alerts')renderAlerts()}).catch(()=>{});
(async()=>{await idbOpen();await idbLoadAll();go();if(!reduce&&!wRaf)wLoop()})();
go();
})();
