// Records one tutorial video: node rec.js <name> (a file in videos/). Writes raw/<name>.webm and raw/<name>.trim (seconds to cut from the start).
// The site runs against mock-supabase.js, so only made-up sample data appears. See README.md.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SITE=path.resolve(__dirname,'../..'),NM=path.join(__dirname,'node_modules');
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json','.svg':'image/svg+xml'};
const W=1120,H=630;
async function main(name){
  const script=require('./videos/'+name);
  const b=await chromium.launch();
  const dir=path.join(__dirname,'raw',name);fs.rmSync(dir,{recursive:true,force:true});
  const ctx=await b.newContext({viewport:{width:W,height:H},recordVideo:{dir,size:{width:W,height:H}},acceptDownloads:true});
  await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='site.test'){let p=decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(SITE,p);
      if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
      let body=fs.readFileSync(f);
      if(p==='/app.js')body=body.toString().replace('real leads: county foreclosure notices and auction listings','sample leads for this video');
      return r.fulfill({body,contentType:types[path.extname(f)]||'application/octet-stream'})}
    if(/supabase-js/.test(u.pathname))return r.fulfill({path:path.join(__dirname,'mock-supabase.js'),contentType:'application/javascript'});
    if(/leaflet\.markercluster\.js$/.test(u.pathname))return r.fulfill({path:path.join(NM,'leaflet.markercluster/dist/leaflet.markercluster.js')});
    if(/leaflet\.js$/.test(u.pathname))return r.fulfill({path:path.join(NM,'leaflet/dist/leaflet.js')});
    if(/fonts\.(googleapis|gstatic)\.com/.test(u.hostname))return r.continue();
    return r.fulfill({status:404,body:''});
  });
  await ctx.addInitScript({path:path.join(__dirname,'overlay.js')});
  const p=await ctx.newPage();const t0=Date.now();
  p.on('pageerror',e=>console.log('ERR',e.message));
  const sleep=ms=>p.waitForTimeout(ms);
  let n=0;const lines=[];
  // Narration: voice/<name>/NN.mp3 (from ElevenLabs) is used when voice/<name>/lines.json has the same text for that line.
  // Without it, the wait is a slow speaking-time estimate, so silent and narrated takes line up.
  const vdir=path.join(__dirname,'voice',name);let vtext=[];try{vtext=JSON.parse(fs.readFileSync(path.join(vdir,'lines.json'),'utf8'))}catch(e){}
  const {execFileSync}=require('child_process');
  const speechMs=(i,t)=>{const f=path.join(vdir,String(i).padStart(2,'0')+'.mp3');
    if(vtext[i]===t&&fs.existsSync(f))return Math.round(parseFloat(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).toString())*1000)+450;
    return t.split(/\s+/).length*400+700};
  const speak=async(t,min)=>{const i=lines.length;lines.push({i,text:t,at:(Date.now()-t0)/1000});await sleep(Math.max(min||0,speechMs(i,t)))};
  const h={p,sleep,
    async card(k,t,s,f){await p.evaluate(([k,t,s,f])=>VT.card(k,t,s,f),[k,t,s,f])},
    async hideCard(){await p.evaluate(()=>VT.hideCard());await sleep(700)},
    // Show a caption and speak it; waits until the line has been spoken (at least ms).
    async cap(t,ms=0,num=true){await p.evaluate(([t,nn])=>VT.cap(t,nn),[t,num&&t?++n:null]);if(t)await speak(t.replace(/<[^>]+>/g,''),ms);else if(ms)await sleep(ms)},
    async say(t,ms=0){await h.cap(t,ms,false)},
    async point(loc,{hl=true,wait=900}={}){await loc.scrollIntoViewIfNeeded();const bb=await loc.boundingBox();
      await p.evaluate(([x,y])=>VT.move(x,y),[bb.x+bb.width/2,bb.y+bb.height/2]);await sleep(wait);
      if(hl)await loc.evaluate(e=>VT.hl(e,true));return bb},
    async unhl(){await p.evaluate(()=>VT.hl(null,false))},
    async click(loc,{wait=700,hl=true}={}){await h.point(loc,{hl});await sleep(350);await p.evaluate(()=>VT.click());await sleep(250);await h.unhl();await loc.click();await sleep(wait)},
    async type(loc,text){await h.point(loc,{hl:true,wait:700});await loc.click();await loc.pressSequentially(text,{delay:110});await sleep(500);await h.unhl()},
    async select(loc,label){await h.point(loc);await sleep(400);await p.evaluate(()=>VT.click());await h.unhl();await loc.selectOption({label});await sleep(900)},
    async scrollTo(loc,block='center'){await loc.evaluate((e,b)=>e.scrollIntoView({behavior:'smooth',block:b}),block);await sleep(1100)},
    async scrollBy(y,sel){await p.evaluate(([y,sel])=>{const el=sel?document.querySelector(sel):null;(el||window).scrollBy({top:y,behavior:'smooth'})},[y,sel||null]);await sleep(1200)}
  };
  let shown=null;
  await p.goto('https://site.test/'+(script.start||''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.VT&&document.body);
  await h.card(...script.title);
  await p.waitForLoadState('networkidle').catch(()=>{});
  await p.evaluate(()=>document.fonts.ready);await sleep(300);shown=Date.now();
  await sleep(600);await speak(script.title[1]+'.',3600);
  await h.hideCard();
  try{await script.run(h)}catch(e){console.log('RUN FAILED',e.message.split('\n')[0]);await p.screenshot({path:path.join(__dirname,'raw',name+'-failed.png')})}
  await h.cap(null,0);await sleep(400);
  await h.card(...script.end);await sleep(300);await speak(script.end[1]+'. '+script.end[2],3600);await sleep(500);
  const v=p.video();await ctx.close();await b.close();
  const src=await v.path();const out=path.join(__dirname,'raw',name+'.webm');fs.renameSync(src,out);
  fs.writeFileSync(path.join(__dirname,'raw',name+'.lines.json'),JSON.stringify(lines,null,1));
  fs.writeFileSync(path.join(__dirname,'raw',name+'.trim'),String(((shown-t0)/1000+0.15).toFixed(2)));
  console.log('done',name,((Date.now()-t0)/1000).toFixed(1)+'s');
}
main(process.argv[2]).catch(e=>{console.error(e);process.exit(1)});
