/* Demo-only stand-in for supabase-js, used ONLY to record tutorial videos. Every lead, owner and phone here is made up. */
(function(){
  const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
  const counties=[
    {id:'hinds-ms',name:'Hinds County',state:'MS',fips:'28049',status:'live',county_seat:'Jackson',sale_venue:'Hinds County Courthouse, front steps',sale_rule:'Trustee sale, legal hours',courthouse_lat:32.2988,courthouse_lng:-90.1848},
    {id:'desoto-ms',name:'DeSoto County',state:'MS',fips:'28033',status:'live',county_seat:'Hernando',sale_venue:'DeSoto County Courthouse, Hernando',sale_rule:'Trustee sale, legal hours',courthouse_lat:34.8240,courthouse_lng:-89.9937},
    {id:'madison-ms',name:'Madison County',state:'MS',fips:'28089',status:'partial',county_seat:'Canton',courthouse_lat:32.6126,courthouse_lng:-90.0368},
    {id:'fulton-ga',name:'Fulton County',state:'GA',fips:'13121',status:'live',county_seat:'Atlanta',sale_venue:'Fulton County Courthouse, 136 Pryor St',sale_rule:'First Tuesday, 10 AM to 4 PM',courthouse_lat:33.7490,courthouse_lng:-84.3880},
    {id:'cobb-ga',name:'Cobb County',state:'GA',fips:'13067',status:'partial',county_seat:'Marietta',courthouse_lat:33.9526,courthouse_lng:-84.5499}
  ];
  let i=0;
  const L=(county_id,address,city,zip,lat,lng,o)=>Object.assign({id:'00000000-0000-4000-8000-'+String(++i).padStart(12,'0'),county_id,address,city,zip,lat,lng,
    source:'Sample notice',source_ref:'DEMO '+i,match_status:'matched',created_at:day(-6),first_seen_on:day(-6),data_as_of:day(-1),
    neighborhood_source:'county appraisal',est_value_source:'County appraisal (sample)',lead_phones:[]},o);
  const P=(n,t,src,ok,ac)=>({phone:'('+(ac||'601')+') 555-01'+String(n).padStart(2,'0'),line_type:t,source_count:src.length,sources:src,verified_at:ok?day(-2):null});
  const leads=[
    L('hinds-ms','1418 Sample Oak Dr','Jackson','39211',32.37,-90.13,{owner_name:'Pat Example',beds:3,baths:2,sqft:1640,year_built:1978,occupancy:'Owner-occupied',stage:'auction',sale_on:day(18),sale_time:'11:00 AM',notice_type:'Substitute trustee notice of sale',original_loan:142000,opening_bid:118500,est_value:121000,neighborhood_value:176000,lender:'Sample Bank',lead_phones:[P(1,'mobile',['Source A','Source B'],true),P(2,'landline',['Source A'],false)]}),
    L('hinds-ms','722 Demo Magnolia Ln','Clinton','39056',32.34,-90.32,{owner_name:'Jordan Sample',beds:4,baths:2,sqft:2100,year_built:1994,occupancy:'Absentee owner',absentee:true,stage:'auction',sale_on:day(23),sale_time:'12:00 PM',original_loan:188000,opening_bid:160000,est_value:154000,neighborhood_value:215000,lead_phones:[P(3,'mobile',['Source A','Source B'],true)]}),
    L('hinds-ms','309 Practice Pine St','Byram','39272',32.18,-90.24,{owner_name:'Casey Placeholder',beds:3,baths:1.5,sqft:1320,year_built:1969,occupancy:'Owner-occupied',stage:'pre_foreclosure',original_loan:96000,est_value:88000,neighborhood_value:122000,lead_phones:[P(4,'landline',['Source A'],false)]}),
    L('desoto-ms','5150 Tutorial Creek Cv','Southaven','38671',34.96,-89.99,{owner_name:'Morgan Fictional',beds:3,baths:2,sqft:1810,year_built:2003,occupancy:'Owner-occupied',stage:'auction',sale_on:day(16),sale_time:'11:30 AM',original_loan:171000,opening_bid:150200,est_value:162000,neighborhood_value:205000,lead_phones:[P(5,'mobile',['Source A','Source B'],true),P(6,'voip',['Source B'],false)]}),
    L('desoto-ms','88 Example Ridge Rd','Olive Branch','38654',34.95,-89.83,{owner_name:'Riley Demo',beds:4,baths:3,sqft:2480,year_built:2011,occupancy:'Owner-occupied',stage:'auction',sale_on:day(30),sale_time:'1:00 PM',original_loan:236000,opening_bid:221000,est_value:228000,neighborhood_value:268000,lead_phones:[P(7,'mobile',['Source A'],true)]}),
    L('desoto-ms','2706 Sample Cedar Way','Horn Lake','38637',34.95,-90.03,{owner_name:'Taylor Sample',beds:3,baths:2,sqft:1500,year_built:1999,occupancy:'Absentee owner',absentee:true,vacant:true,stage:'postponed',sale_on:day(27),original_loan:128000,opening_bid:109000,est_value:112000,neighborhood_value:151000}),
    L('madison-ms','41 Demo Heron Pt','Canton','39046',32.61,-90.03,{owner_name:'Avery Example',beds:3,baths:2,sqft:1700,year_built:1988,occupancy:'Owner-occupied',stage:'auction',sale_on:day(21),sale_time:'11:00 AM',original_loan:150000,opening_bid:131000,est_value:139000,neighborhood_value:182000,lead_phones:[P(8,'mobile',['Source A','Source B'],true)]}),
    L('fulton-ga','960 Example Peach Ct SW','Atlanta','30311',33.72,-84.47,{owner_name:'Quinn Sample',beds:3,baths:2,sqft:1560,year_built:1956,occupancy:'Owner-occupied',stage:'auction',sale_on:day(22),sale_time:'10:00 AM',original_loan:198000,opening_bid:176000,est_value:181000,neighborhood_value:262000,lead_phones:[P(9,'mobile',['Source A','Source B'],true,'404'),P(10,'landline',['Source A'],false,'404')]}),
    L('fulton-ga','3311 Tutorial Dogwood Dr','East Point','30344',33.68,-84.45,{owner_name:'Drew Placeholder',beds:4,baths:2.5,sqft:2240,year_built:1972,occupancy:'Absentee owner',absentee:true,out_of_state_owner:true,stage:'auction',sale_on:day(22),sale_time:'10:00 AM',original_loan:205000,opening_bid:190500,est_value:199000,neighborhood_value:241000,lead_phones:[P(11,'mobile',['Source A'],true,'404')]}),
    L('fulton-ga','17 Sample Hickory Pl','College Park','30337',33.65,-84.45,{owner_name:'Sam Fictional',beds:2,baths:1,sqft:1080,year_built:1948,occupancy:'Owner-occupied',stage:'pre_foreclosure',original_loan:88000,est_value:97000,neighborhood_value:139000,lead_phones:[P(12,'landline',['Source A','Source B'],true,'404')]}),
    L('cobb-ga','612 Demo Laurel Trl','Marietta','30060',33.93,-84.53,{owner_name:'Jamie Example',beds:3,baths:2,sqft:1690,year_built:1983,occupancy:'Owner-occupied',stage:'auction',sale_on:day(22),sale_time:'10:00 AM',original_loan:176000,opening_bid:158000,est_value:166000,neighborhood_value:214000,lead_phones:[P(13,'mobile',['Source A','Source B'],true,'770')]})
  ];
  const tables={counties,leads,lead_activity:[],saved_lists:[],probate_records:[]};
  window.__DEMO_TABLES=tables;
  // Video 6 only: a new filing arrives, the way the site's automatic refresh would pick it up.
  window.__DEMO_ADD_LEAD=()=>{tables.leads.push(L('desoto-ms','430 Sample Willow Bnd','Southaven','38671',34.97,-89.98,{owner_name:'Lee Example',beds:3,baths:2,sqft:1720,year_built:2001,occupancy:'Owner-occupied',stage:'auction',sale_on:day(24),sale_time:'11:30 AM',original_loan:165000,opening_bid:149000,est_value:151000,neighborhood_value:205000,created_at:day(0),first_seen_on:day(0),filed_on:day(0),lead_phones:[P(14,'mobile',['Source A','Source B'],true,'662')]}));dispatchEvent(new Event('focus'))};
  function Q(t){this.t=t;this.op='select';this.row=null}
  ['select','eq','neq','or','order','range','in','gte','lte','is','limit','not','filter','match','ilike','like'].forEach(m=>Q.prototype[m]=function(){return this});
  Q.prototype.single=function(){this.one=true;return this};
  Q.prototype.maybeSingle=Q.prototype.single;
  Q.prototype.upsert=function(r){this.op='upsert';this.row=r;return this};
  Q.prototype.insert=function(r){this.op='upsert';this.row=r;return this};
  Q.prototype.update=function(r){this.op='update';return this};
  Q.prototype.delete=function(){this.op='delete';return this};
  Q.prototype.then=function(res,rej){
    let data=tables[this.t]||[];
    if(this.op==='upsert'){const rows=[].concat(this.row).map(r=>Object.assign({id:r.id||('list-'+Math.random().toString(36).slice(2)),created_at:new Date().toISOString()},r));
      if(this.t==='saved_lists')rows.forEach(r=>{tables.saved_lists=tables.saved_lists.filter(x=>x.id!==r.id);tables.saved_lists.unshift(r)});
      data=this.one?rows[0]:rows}
    else if(this.op!=='select')data=null;
    else if(this.one)data=data[0]||null;
    return Promise.resolve({data,error:null}).then(res,rej)};
  const session={access_token:'demo',user:{id:'demo-user',email:'you@example.com'}};
  const listeners=[];
  let signedIn=!/signedout/.test(location.search);
  window.supabase={createClient(){return{
    auth:{getSession:async()=>({data:{session:signedIn?session:null}}),onAuthStateChange(cb){listeners.push(cb);return{data:{subscription:{unsubscribe(){}}}}},
      signInWithPassword:async()=>{signedIn=true;setTimeout(()=>listeners.forEach(cb=>cb('SIGNED_IN',session)),300);return{data:{session},error:null}},
      signInWithOtp:async()=>({error:null}),signUp:async()=>({data:{},error:null}),signOut:async()=>({error:null}),updateUser:async()=>({data:{},error:null}),getUser:async()=>({data:{user:session.user}})},
    from:t=>new Q(t),
    rpc:async fn=>fn==='my_workspace'?{data:{has_access:true,team_id:'demo-team',is_staff:false,members:[{id:'demo-user',name:'You',role:'owner'},{id:'m2',name:'Teammate',role:'member'}]},error:null}:{data:fn==='my_billing'?{}:null,error:null},
    channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},
    functions:{invoke:async()=>({data:null,error:{message:'demo'}})}
  }}};
})();
