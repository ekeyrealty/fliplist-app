// Injected into the page while recording: title cards, captions, a big visible pointer and a "Sample data" badge.
(function(){
  const css=`
  #vt-cur{position:fixed;left:0;top:0;width:34px;height:34px;margin:-6px 0 0 -6px;z-index:2147483646;pointer-events:none;transition:transform .9s cubic-bezier(.45,0,.2,1);filter:drop-shadow(0 3px 6px rgba(0,0,0,.35))}
  #vt-cur .rip{position:absolute;left:-14px;top:-14px;width:60px;height:60px;border-radius:50%;border:4px solid #997C3E;opacity:0;transform:scale(.3)}
  #vt-cur.click .rip{animation:vtrip .6s ease-out}
  @keyframes vtrip{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.3)}}
  #vt-cap{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);max-width:960px;width:max-content;z-index:2147483645;pointer-events:none;
    background:rgba(20,83,45,.96);color:#F9F7F2;font:600 25px/1.3 Nunito,system-ui,sans-serif;padding:16px 30px;border-radius:16px;border-bottom:5px solid #997C3E;box-shadow:0 10px 30px rgba(0,0,0,.3);opacity:0;transition:opacity .4s,transform .4s;text-align:center}
  #vt-cap.on{opacity:1;transform:translate(-50%,0)}
  #vt-cap.top{bottom:auto;top:58px}
  #vt-cap .n{display:inline-block;background:#997C3E;color:#fff;border-radius:999px;min-width:38px;height:38px;line-height:38px;margin-right:12px;font-weight:800;font-size:22px;vertical-align:2px}
  #vt-badge{position:fixed;right:14px;top:12px;z-index:2147483645;pointer-events:none;background:#7A404B;color:#F9F7F2;font:700 15px Nunito,system-ui,sans-serif;letter-spacing:.04em;padding:7px 14px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,.25)}
  .vt-hl{outline:5px solid #997C3E !important;outline-offset:4px !important;border-radius:10px;box-shadow:0 0 0 12px rgba(153,124,62,.25) !important;transition:outline .2s}
  #vt-card{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;justify-content:center;padding:0 110px;color:#F9F7F2;
    background:radial-gradient(1200px 600px at 85% 110%,rgba(122,64,75,.9),transparent 60%),linear-gradient(135deg,#14532D 0%,#0f3f22 55%,#2a3a25 100%);transition:opacity .6s}
  #vt-card.off{opacity:0}
  #vt-card .k{font:700 20px Nunito,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#CCC3B2}
  #vt-card h1{font:600 76px/1.05 Oswald,Impact,sans-serif;text-transform:uppercase;margin:18px 0 22px;color:#fff}
  #vt-card p{font:400 30px/1.4 Nunito,system-ui,sans-serif;max-width:900px;color:#F9F7F2;margin:0}
  #vt-card .bar{width:150px;height:8px;border-radius:4px;background:linear-gradient(90deg,#997C3E,#CCC3B2);margin-top:34px}
  #vt-card .logo{position:absolute;left:110px;top:60px;display:flex;align-items:center;gap:14px;font:600 30px Oswald,sans-serif;color:#fff}
  #vt-card .logo img{height:46px}
  #vt-card .ft{position:absolute;left:110px;bottom:50px;font:600 19px Nunito,sans-serif;color:#CCC3B2}
  .fy-launch{display:none !important}
  `;
  const add=()=>{if(document.getElementById('vt-style'))return;const s=document.createElement('style');s.id='vt-style';s.textContent=css;document.head.appendChild(s);
    const c=document.createElement('div');c.id='vt-cur';c.innerHTML='<span class="rip"></span><svg width="34" height="34" viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.4 3.9 7.6-2.9 1.5-3.9-7.6L4.8 19z" fill="#fff" stroke="#14532D" stroke-width="1.6" stroke-linejoin="round"/></svg>';document.body.appendChild(c);
    const cap=document.createElement('div');cap.id='vt-cap';document.body.appendChild(cap);
    const b=document.createElement('div');b.id='vt-badge';b.textContent='Sample data for this video';document.body.appendChild(b)};
  window.VT={
    add,
    card(kicker,title,sub,foot){add();let d=document.getElementById('vt-card');if(!d){d=document.createElement('div');d.id='vt-card';document.body.appendChild(d)}
      d.className='';d.innerHTML=`<div class="logo"><img src="logo-icon.png" alt="">DealandFlip</div><div class="k">${kicker}</div><h1>${title}</h1><p>${sub||''}</p><div class="bar"></div><div class="ft">${foot||'Sample data only. No real owners or addresses are shown.'}</div>`},
    hideCard(){const d=document.getElementById('vt-card');if(d){d.classList.add('off');setTimeout(()=>d.remove(),700)}},
    cap(t,n){add();const c=document.getElementById('vt-cap');if(!t){c.classList.remove('on');return}c.innerHTML=(n?`<span class="n">${n}</span>`:'')+t;c.classList.add('on')},
    move(x,y){add();document.getElementById('vt-cap').classList.toggle('top',y>innerHeight*0.6);document.getElementById('vt-cur').style.transform=`translate(${x}px,${y}px)`},
    click(){const c=document.getElementById('vt-cur');c.classList.remove('click');void c.offsetWidth;c.classList.add('click')},
    hl(sel,on){document.querySelectorAll('.vt-hl').forEach(e=>e.classList.remove('vt-hl'));if(on&&sel)sel.classList.add('vt-hl')}
  };
  if(document.body)add();else document.addEventListener('DOMContentLoaded',add);
})();
