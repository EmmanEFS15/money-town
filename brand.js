/* Money Town: Brand Battle. Logic first (pure, no DOM), then UI. One turn is a quarter; 20 quarters, 2027 to 2031. */
const BR_PROD={
 tea:{n:'Milk tea',lv:'Hard',price:110,cogs:.35,dm:1.25,sb:.2,unit:'cups',d:'₱110 a cup, 35% cost of goods. A fad: demand climbs fast, peaks around 2028, then cools.'},
 coffee:{n:'Coffee',lv:'Medium',price:150,cogs:.30,dm:.8,sb:.35,unit:'cups',d:'₱150 a cup, 30% cost of goods. Demand grows every year, but the beans are imported, so a weak peso raises costs.'},
 chicken:{n:'Fried chicken',lv:'Easier',price:130,cogs:.55,dm:1.7,sb:.7,unit:'meals',d:'₱130 a meal, 55% cost of goods. Steady demand and thin margins, plus a bird-flu risk.'}};
const BR_FUND={boot:{n:'Bootstrapped',cash:1e6,own:1,d:'₱1M of your own savings. You keep 100% of the company.'},
 inv:{n:'With an investor',cash:6e6,own:.8,d:'Your ₱1M plus ₱5M from an angel investor, who takes 20% of the company.'}};
// D: people a day who might buy this kind of product; inc: income level; sens: price sensitivity; kr/sr: monthly kiosk/store rent; st: store setup; w: monthly cost of one worker
const BR_D=[
 {id:'mkt',n:'Makati CBD',s:'MAKATI',D:1500,inc:1.4,sens:1.2,kr:8e4,sr:3e5,st:3.5e6,w:23500,g:.006},
 {id:'bgc',n:'BGC',s:'BGC',D:1300,inc:1.5,sens:1.0,kr:75e3,sr:28e4,st:3.5e6,w:23500,g:.012},
 {id:'ort',n:'Ortigas',s:'ORTIGAS',D:1300,inc:1.15,sens:1.6,kr:6e4,sr:22e4,st:3e6,w:23500,g:.008},
 {id:'qc',n:'Quezon City',s:'QC',D:1700,inc:1,sens:2,kr:5e4,sr:18e4,st:2.8e6,w:23500,g:.008},
 {id:'ubelt',n:'Manila U-Belt',s:'U-BELT',D:1900,inc:.7,sens:3,kr:4e4,sr:15e4,st:2.5e6,w:23500,g:.005},
 {id:'moa',n:'Pasay / MOA',s:'MOA',D:1500,inc:1.1,sens:1.7,kr:7e4,sr:25e4,st:3.2e6,w:23500,g:.008},
 {id:'ceb',n:'Cebu IT Park',s:'CEBU',D:1100,inc:1,sens:2,kr:45e3,sr:16e4,st:2.6e6,w:16800,g:.014},
 {id:'dvo',n:'Davao',s:'DAVAO',D:1000,inc:.9,sens:2.2,kr:4e4,sr:15e4,st:2.5e6,w:16500,g:.014}];
const BR_NAME={tea:'Tsaa Tayo',coffee:'Kape Natin',chicken:'Manok Mo'};
const BR_DX=Object.fromEntries(BR_D.map(d=>[d.id,d]));
const BR_Q={budget:{n:'Budget',v:-.25,c:.85,r:-10},std:{n:'Standard',v:0,c:1,r:0},prem:{n:'Premium',v:.25,c:1.25,r:12}};
const BR_K=450000,BR_DAYS=91,BR_U0=2.75,BR_T=20,BR_CAP={k:250,s:800},BR_STAFF={k:3,s:10};
const BR_RIVAL={sulit:{n:'Sulit Foods',ceo:'Boss Dante',col:'#e0a21b'},altura:{n:'Altura Brands',ceo:'Ms. Celine',col:'#7a4fc0'}};

const brNew=(id,n,o)=>({id,n,cash:o.cash,debt:0,pay:0,price:o.price||1,q:o.q||'std',mkt:o.mkt||0,wage:0,rep:o.rep??50,u:{},nol:0,hist:[],own:o.own??1,ai:o.ai||null,col:o.col,feeQ:0,woQ:0,penQ:0,dl:{}});
function brandNew(prod,fund,seed,name){const F=BR_FUND[fund],s={mode:'brand',prod,fund,seed:seed|0,t:0,fx:[],rentM:1,wageM:1,used:[],evLast:{},ev:null,over:null,log:[],vh:[]};
 const me=brNew('me',name||BR_NAME[prod],{cash:F.cash,own:F.own,col:'#2f9e6a'}),
  su=brNew('sulit',BR_RIVAL.sulit.n,{cash:8e5,price:.85,q:'budget',mkt:8e4,ai:'sulit',col:BR_RIVAL.sulit.col,rep:45}),
  al=brNew('altura',BR_RIVAL.altura.n,{cash:3e6,price:prod==='chicken'?1.15:1.3,q:prod==='chicken'?'std':'prem',mkt:2e5,ai:'altura',col:BR_RIVAL.altura.col,rep:62});
 for(const[d,n]of[['qc',prod==='chicken'?2:1],['ubelt',1],['moa',1]])for(let i=0;i<n;i++)brAdd(su,d,'k');
 if(prod==='tea'){brAdd(al,'mkt','k');brAdd(al,'bgc','k')}else if(prod==='chicken'){brAdd(al,'moa','s');brAdd(al,'qc','k')}else brAdd(al,'mkt','s');for(const b of[su,al]){b.penQ=0;for(const d in b.u)b.u[d].nw=0}
 s.br=[me,su,al];s.start=F.cash*F.own;
 for(let i=0;i<4;i++){const M=brMarket(s);for(const b of[su,al]){const r=brPnL(s,b,M);b.hist.push({rev:r.rev,ni:r.ni,nv:r.ni,ebt:r.ebt,ebitda:r.ebitda,share:r.share,d:Object.fromEntries(Object.entries(r.d).map(([k,x])=>[k,{net:x.net,rev:x.rev,share:x.share}]))})}}
s.vh.push(s.br.map(b=>brValue(s,b)*b.own));return s}
const brMe=s=>s.br[0];
const brCost=(d,k)=>k==='s'?BR_DX[d].st:BR_K;
const BR_PRE={k:6e4,s:3e5,f:0};
function brAdd(b,d,k){const u=b.u[d]||(b.u[d]={k:0,s:0,f:0,bk:0,nw:0});u[k]++;u.nw=(u.nw||0)+(k==='s'?2.5:1);if(k!=='f'){u.bk+=brCost(d,k);b.penQ+=BR_PRE[k]}}
const brUnits=(b,f=0)=>sum(Object.values(b.u).map(u=>u.k+u.s+(f?u.f:0)));
const brFr=b=>sum(Object.values(b.u).map(u=>u.f));
const brBook=b=>sum(Object.values(b.u).map(u=>u.bk));
function brShock(s,k,bid,did){let m=1;for(const f of s.fx)if(f.k===k&&(!f.b||f.b===bid)&&(!f.d||f.d===did))m*=f.m;return m}
function brProdMult(s){const t=s.t;return s.prod==='tea'?.95+.4*Math.exp(-(((t-6)/5)**2)):s.prod==='coffee'?1.012**t:1}

/* ---------- the market: a logit choice in each district, with an outside option, capped by capacity ---------- */
function brMarket(s){const out={},pm=brProdMult(s)*BR_PROD[s.prod].dm,mt=sum(s.br.map(b=>b.mkt))+1e6;
 for(const D of BR_D){const pot=D.D*(1+D.g)**s.t*pm*brShock(s,'demand',null,D.id),ex=[];let tot=Math.exp(BR_U0);
  for(const b of s.br){const u=b.u[D.id];if(!u)continue;const units=u.k+u.f+2.5*u.s;if(units<=0)continue;
   const v=.8*Math.log(units-.5*(u.nw||0))+BR_Q[b.q].v*D.inc+(u.s?BR_PROD[s.prod].sb:0)+(b.rep-50)/50*.6+.5*b.mkt/mt-D.sens*Math.log(b.price)+(b.app?.1:0)+Math.log(brShock(s,'pull',b.id,D.id)),e=Math.exp(v);tot+=e;ex.push([b,e,u])}
  const o=out[D.id]={pot,b:{}};
  for(const[b,e,u]of ex){const share=e/tot,dem=pot*share,cap=(BR_CAP.k*(u.k+u.f)+BR_CAP.s*u.s)*(b.wage?1.1:1),sales=Math.min(dem,cap);o.b[b.id]={share,dem,cap,sales,own:(BR_CAP.k*u.k+BR_CAP.s*u.s)*(b.wage?1.1:1)/cap}}}
 return out}

/* ---------- one brand's quarter ---------- */
function brPnL(s,b,M){const P=BR_PROD[s.prod],Q=BR_Q[b.q],pr=P.price*b.price,r={rev:0,cogs:0,rent:0,staff:0,other:0,roy:0,dep:0,d:{},sold:0,pot:0};
 for(const D of BR_D){const u=b.u[D.id],m=M[D.id].b[b.id];r.pot+=M[D.id].pot;if(!u||!m)continue;
  const sold=m.sales*BR_DAYS,rev=sold*m.own*pr,fr=sold*(1-m.own)*pr,staffN=BR_STAFF.k*u.k+BR_STAFF.s*u.s,
   x={rev,sold,share:m.share,cogs:sold*m.own*P.price*P.cogs*Q.c*(b.ai==='sulit'?.9:1)*brShock(s,'cogs',b.id,D.id),rent:(u.k*D.kr+u.s*D.sr)*3*s.rentM,
    staff:staffN*D.w*3*(b.wage?1.2:1)*s.wageM+staffN*(b.wage?.05:.15)*8000,
    other:(u.k*15e3+u.s*6e4)*3*brShock(s,'other',b.id)+rev*(.08+(b.app?.04:0)),roy:fr*.06,dep:u.bk*.05};
  x.net=x.rev-x.cogs-x.rent-x.staff-x.other+x.roy-x.dep;r.d[D.id]=x;r.sold+=sold;
  for(const k of['rev','cogs','rent','staff','other','roy','dep'])r[k]+=x[k]}
 const own=brUnits(b);r.ovh=own?3e4+r.rev*.05:0;r.mkt=b.mkt;r.int=b.debt*.025;r.fee=b.feeQ;r.wo=b.woQ;r.pen=b.penQ;
 r.ebitda=r.rev-r.cogs-r.rent-r.staff-r.other+r.roy-r.ovh-r.mkt+r.fee-b.penQ;
 r.ebt=r.ebitda-r.dep-r.int-b.woQ;r.tax=Math.max(0,r.ebt-b.nol)*.25;r.ni=r.ebt-r.tax;r.share=r.sold/(r.pot*BR_DAYS||1);return r}

function brValue(s,b){if(b.id==='me'&&s.soldV!=null)return s.soldV/b.own;const h=b.hist.slice(-4),n=h.length,ttm=n?sum(h.map(x=>x.nv??x.ni))*4/n:0,rev=n?sum(h.map(x=>x.rev))*4/n:0,
  h0=b.hist.slice(-8,-4),rev0=h0.length?sum(h0.map(x=>x.rev))*4/h0.length:0,g=rev0>0?rev/rev0-1:0;
 return Math.max(0,b.cash-b.debt+(ttm>0?ttm*(5+clamp(g*5,0,3)):ttm)+.5*brBook(b))}
const brMult=b=>{const h=b.hist.slice(-4),h0=b.hist.slice(-8,-4),r=sum(h.map(x=>x.rev))*4/(h.length||1),r0=h0.length?sum(h0.map(x=>x.rev))*4/h0.length:0;return 5+clamp(r0>0?(r/r0-1)*5:0,0,3)};
const brScore=(s,b)=>brValue(s,b)*b.own;
const brTTM=(b,k='ni')=>{const h=b.hist.slice(-4);return h.length?sum(h.map(x=>x[k]))*4/h.length:0};

/* ---------- forecasts: what next quarter would look like after a change, with rivals standing still and no events ---------- */
const brClone=s=>JSON.parse(JSON.stringify(s));
function brandForecast(s,fn,id='me',steady=1){const c=brClone(s);if(fn)fn(c);if(steady)for(const b of c.br){b.penQ=0;for(const d in b.u)b.u[d].nw=0}const b=c.br.find(x=>x.id===id);return brPnL(c,b,brMarket(c))}
function brGain(s,b,d,k){const base=brandForecast(s,null,b.id).ebt;return brandForecast(s,c=>{const x=c.br.find(y=>y.id===b.id);brAdd(x,d,k)},b.id).ebt-base}

/* ---------- player actions ---------- */
const BR_MAXK={k:4,s:2,f:4};
function brandOpen(s,d,k){const b=brMe(s),c=brCost(d,k),u=b.u[d];if((s.opens||0)>=2)return'You can launch at most 2 branches a quarter: hiring and training a crew takes time.';
 if(u&&u[k]>=BR_MAXK[k])return`At most ${BR_MAXK[k]} ${k==='s'?'stores':'kiosks'} per district.`;if(b.cash<c)return`You need ${peso(c)} in cash.`;b.cash-=c;brAdd(b,d,k);s.opens=(s.opens||0)+1;return''}
function brClose(s,b,d,k){const u=b.u[d];if(!u||!u[k])return'';if(k==='f'){u.f--;return''}const D=BR_DX[d],tot=u.k*BR_K+u.s*D.st,part=u.bk*brCost(d,k)/(tot||1);
 u[k]--;u.bk-=part;b.cash+=part*.2;b.woQ+=part*.8;b.penQ+=(k==='s'?D.sr:D.kr)*s.rentM;if(!u.k&&!u.s&&!u.f)delete b.u[d];return''}
const brandClose=(s,d,k)=>brClose(s,brMe(s),d,k);
function brandSet(s,o){const b=brMe(s);if(o.price!=null)b.price=clamp(o.price,.6,1.6);if(o.q)b.q=o.q;if(o.mkt!=null)b.mkt=Math.max(0,o.mkt);if(o.wage!=null)b.wage=o.wage?1:0}
const brProfitable=b=>b.hist.length>=2&&b.hist.slice(-2).every(x=>x.ni>0);
const brLimit=b=>Math.max(0,Math.round((.5*brBook(b)+2*Math.max(0,brTTM(b,'ebitda'))-b.debt)/1e5)*1e5);
function brandLoan(s,amt){const b=brMe(s);if(!brProfitable(b))return'The bank wants two profitable quarters in a row first.';if(amt>brLimit(b))return`The bank’s limit for you is ${peso(brLimit(b))}.`;
 b.debt+=amt;b.cash+=amt;b.pay=b.debt/12;return''}
function brandRepay(s,amt){const b=brMe(s),p=Math.min(amt,b.cash,b.debt);b.cash-=p;b.debt-=p;b.pay=b.debt?Math.min(b.pay,b.debt):0;return p}
const brFranOk=s=>{const b=brMe(s);return brUnits(b)>=4&&b.rep>=55&&brFr(b)<brUnits(b)&&brProfitable(b)};
function brandFranchise(s,d){const b=brMe(s);if(!brFranOk(s))return'Franchising needs 4 branches of your own, a reputation of 55, two profitable quarters, and no more franchises than own branches.';
 if(b.u[d]&&b.u[d].f>=BR_MAXK.f)return'At most 4 franchises per district.';if(s.fopen)return'One new franchise a quarter: each one needs training and a site check.';brAdd(b,d,'f');b.feeQ+=3e5;s.fopen=1;return''}

/* ---------- rivals ---------- */
function brAI(s,b,notes){const R=BR_RIVAL[b.ai],h=b.hist,last=h.at(-1),prev=h.at(-2),sul=b.ai==='sulit';
 b.lossN=last.ni<0?(b.lossN||0)+1:0;
 if(b.lossN>=3){b.lossN=0;let bp=null;for(const[q,p]of[['budget',.85],['std',1],['prem',1.25]]){const v=brandForecast(s,c=>{const x=c.br.find(y=>y.id===b.id);x.q=q;x.price=p},b.id).ebt;if(!bp||v>bp.v)bp={v,q,p}}
  if(bp.q!==b.q){b.q=bp.q;b.price=bp.p;notes.push(`${R.n} repositioned as a ${BR_Q[bp.q].n.toLowerCase()} brand after three losing quarters.`)}}
 if(last.ni<0){b.mkt*=.7;if(sul&&b.price<.85)b.price=Math.min(.85,b.price*1.04);if(!sul&&prev&&prev.ni<0)b.price=Math.max(1.05,b.price*.96)}
 else if(sul&&prev&&last.share<prev.share&&brMe(s).price<b.price-.02&&brUnits(brMe(s))){b.price=Math.max(.75,brMe(s).price);notes.push(`${R.n} matched your lower prices to keep its customers.`)}
 else if(!sul&&prev&&s.t-(b.camp??-9)>=4&&brMe(s).q==='prem'&&brMe(s).hist.at(-1)?.share>last.share){b.camp=s.t;b.mkt=b.mkt*1.2+1e5;notes.push(`${R.n} answered your premium push with a bigger ad campaign.`)}
 else if(prev&&last.share<prev.share*.93){if(sul){b.price=Math.max(.75,b.price*.95);b.mkt=b.mkt*1.3+5e4;notes.push(`${R.n} cut prices 5% and spent more on ads after losing customers.`)}
  else{b.mkt*=1.25;notes.push(`${R.n} raised its ad spending to win back customers.`)}}
 else b.mkt=Math.max(b.mkt*.9,(sul?.04:.09)*last.rev,sul?5e4:3e5);
 b.mkt=Math.min(b.mkt,Math.max(2e5,(sul?.1:.16)*last.rev));
 // close a unit that lost money two quarters running
 for(const d in b.u){const x=last.d[d];b.dl[d]=x&&x.net<0?(b.dl[d]||0)+1:0;if(b.dl[d]>=2&&brUnits(b)>1){const k=b.u[d].s?'s':'k';brClose(s,b,d,k);b.dl[d]=0;notes.push(`${R.n} closed a ${k==='s'?'store':'kiosk'} in ${BR_DX[d].n}.`);break}}
 // expand where a branch pays back within two years
 const buf=sul?8e5:2e6;let best=null;if(s.t%2)return;
 for(const D of BR_D)for(const k of sul?['k']:['k','s']){if(!sul&&b.q==='prem'&&D.inc<1)continue;const u=b.u[D.id];if(u&&u[k]>=BR_MAXK[k])continue;const c=brCost(D.id,k);if(b.cash<c+buf)continue;
  const g=brGain(s,b,D.id,k);if(g*6>c&&(!best||g/c>best.r))best={d:D.id,k,r:g/c}}
 if(best){b.cash-=brCost(best.d,best.k);brAdd(b,best.d,best.k);notes.push(`${R.n} opened a ${best.k==='s'?'store':'kiosk'} in ${BR_DX[best.d].n}.`)}}
function brRescue(s,b,notes){let n=0;while(b.cash<0&&n++<20){const lim=brLimit(b);if(lim>=-b.cash){const a=Math.ceil(-b.cash/1e5)*1e5;b.debt+=a;b.cash+=a;b.pay=b.debt/12;return' The bank covered the shortfall with a loan.'}
  if(b.id==='me')return null;const ds=Object.keys(b.u);if(brUnits(b)<=1){b.debt+=-b.cash;b.cash=0;b.pay=b.debt/12;break}
  const w=ds.sort((x,y)=>(b.hist.at(-1)?.d[x]?.net??0)-(b.hist.at(-1)?.d[y]?.net??0))[0];brClose(s,b,w,b.u[w].s?'s':b.u[w].k?'k':'f');notes.push(`${b.n} ran short of cash and closed a branch in ${BR_DX[w].n}.`)}
 if(b.cash<0){b.debt+=-b.cash;b.cash=0}return''}

/* ---------- events ---------- */
const BR_ITEM={tea:'tapioca pearls and sugar',coffee:'coffee beans',chicken:'chicken and cooking oil'};
const brFx=(s,k,m,q,o={})=>s.fx.push({k,m,q,...o});
const brBig=s=>{const b=brMe(s),M=brMarket(s);let best=null;for(const d in b.u){const x=M[d].b.me;if(x&&b.u[d].k+b.u[d].s&&(!best||x.sales>best[1]))best=[d,x.sales]}return best&&best[0]};
const BR_EV=[
 {id:'cost',who:'supplier',w:1.2,cool:6,text:s=>`Suppliers say ${BR_ITEM[s.prod]} will cost 15% more for the next two quarters, for every brand.`,
  opts:s=>[{l:'Absorb it',fx:s=>{brFx(s,'cogs',1.15,2);return'Margins shrink for two quarters, but customers notice nothing.'}},
   {l:'Raise prices 5%',fx:s=>{brFx(s,'cogs',1.15,2);brMe(s).price*=1.05;return'Prices go up 5%. Price-sensitive districts like the U-Belt will feel it.'}},
   {l:'Switch to a cheaper, lower-grade supplier',fx:s=>{brFx(s,'cogs',1.15,2,{b:'sulit'});brFx(s,'cogs',1.15,2,{b:'altura'});brFx(s,'cogs',1.03,2,{b:'me'});brMe(s).rep-=6;return'Costs barely rise, but regulars notice the taste. Reputation drops.'}}],
  lesson:'Cost shocks hit every brand. Healthy margins are the buffer that lets you absorb one without panic.'},
 {id:'peso',who:'supplier',w:2,cool:8,when:s=>s.prod==='coffee',text:s=>`The peso weakens to ₱62 per dollar. Imported beans will cost 20% more for three quarters.`,
  opts:s=>[{l:'Lock in a forward contract now (₱150,000)',fx:s=>{brMe(s).penQ+=15e4;brFx(s,'cogs',1.05,3,{b:'me'});brFx(s,'cogs',1.2,3,{b:'sulit'});brFx(s,'cogs',1.2,3,{b:'altura'});return'You paid to lock the exchange rate. Costs rise only 5%.'}},
   {l:'Absorb it',fx:s=>{brFx(s,'cogs',1.2,3);return'Bean costs jump 20% for three quarters, for every brand.'}}],
  lesson:'Importers carry currency risk. Hedging costs a little up front to avoid a big surprise later.'},
 {id:'rent',who:'mall',w:1,cool:8,when:s=>brUnits(brMe(s))>0,text:s=>`Mall leasing: "Rents go up 10% next quarter for all tenants."`,
  opts:s=>[{l:'Accept',fx:s=>{s.rentM*=1.1;return'Everyone pays 10% more rent, rivals too.'}},
   {l:'Negotiate as a group with other tenants',fx:s=>{if(rnd(s)<.5){s.rentM*=1.05;return'The tenants held firm together. Rents rise only 5%.'}s.rentM*=1.1;return'The mall refused. Rents rise 10%.'}}],
  lesson:'Rent is a fixed cost: you pay it whether you sell 10 or 1,000. Every rent increase raises the sales you need to break even.'},
 {id:'wage',who:'gov',w:.8,cool:12,text:s=>`The regional wage board raises the minimum wage by 5%.`,
  opts:s=>[{l:'Absorb it',fx:s=>{s.wageM*=1.05;return'Staff costs rise 5% for every brand.'}},
   {l:'Pass it on: prices up 3%',fx:s=>{s.wageM*=1.05;brMe(s).price*=1.03;return'Staff costs rise 5%. You raised prices 3% to cover it.'}}],
  lesson:'Wages rise over time. A business that only works at today’s minimum wage is fragile.'},
 {id:'oil',who:'phone',w:.8,cool:8,text:s=>`Oil prices spike. Delivery, electricity and packaging cost 20% more for two quarters.`,
  opts:s=>[{l:'Absorb it',fx:s=>{brFx(s,'other',1.2,2);return'Operating costs rise for every brand for two quarters.'}},
   {l:'Cut store hours to save power',fx:s=>{brFx(s,'other',1.08,2);brFx(s,'pull',.93,2,{b:'me'});return'Costs rise less, but shorter hours lose some customers.'}}],
  lesson:'Energy shocks hit the whole economy. Watch your fixed costs when they come.'},
 {id:'flu',who:'phone',w:2,cool:10,when:s=>s.prod==='chicken',text:s=>`Bird flu is detected in Central Luzon. Shoppers avoid chicken and prices for safe supply jump.`,
  opts:s=>[{l:'Run a food-safety campaign (₱300,000)',fx:s=>{brMe(s).penQ+=3e5;brFx(s,'demand',.8,1);brFx(s,'pull',1.15,1,{b:'me'});brFx(s,'cogs',1.15,1);return'Demand dips for everyone, but your campaign keeps your regulars.'}},
   {l:'Wait it out',fx:s=>{brFx(s,'demand',.75,1);brFx(s,'cogs',1.15,1);return'Demand drops for a quarter and costs rise.'}}],
  lesson:'Some risks hit a whole product category. Spreading across districts does not help; cash reserves do.'},
 {id:'typhoon',who:'nature',w:1,cool:6,when:s=>brUnits(brMe(s))>0,text:s=>`A typhoon floods ${BR_DX[brBig(s)].n}. Branches there close for three weeks.`,
  opts:s=>[{l:'Pay your staff during the closure',fx:s=>{const d=brBig(s);brFx(s,'demand',.75,1,{d});brMe(s).penQ+=brMe(s).u[d].k*3*8000+brMe(s).u[d].s*10*8000;brMe(s).rep+=4;return'Your crew stayed loyal and word got around. Reputation up.'}},
   {l:'Unpaid leave',fx:s=>{brFx(s,'demand',.75,1,{d:brBig(s)});brMe(s).rep-=4;return'You saved cash, but some crew quit and the story spread.'}}],
  lesson:'How you treat staff in a crisis becomes part of your brand.'},
 {id:'viral',who:'vlogger',w:1,cool:8,when:s=>brUnits(brMe(s))>0,text:s=>`A food vlogger’s video about your ${BR_PROD[s.prod].n.toLowerCase()} hits 2 million views.`,
  opts:s=>[{l:'Ride the wave with a promo (₱250,000)',fx:s=>{brMe(s).penQ+=25e4;brMe(s).rep+=10;brFx(s,'pull',1.2,1,{b:'me'});return'Lines out the door for a quarter. Reputation up.'}},
   {l:'Enjoy the free attention',fx:s=>{brMe(s).rep+=4;return'A small bump in reputation.'}}],
  lesson:'Free attention fades fast. Brands that convert it into regulars get the lasting benefit.'},
 {id:'safety',who:'customer',w:1,cool:8,when:s=>brUnits(brMe(s))>0,text:s=>`A customer posts that they got sick after eating at your ${BR_DX[brBig(s)].n} branch. It is spreading.`,
  opts:s=>[{l:'Close it for a deep clean and apologise publicly',fx:s=>{brFx(s,'demand',.67,1,{d:brBig(s)});brMe(s).rep-=2;return'You lost a month of sales there, but people respected the response.'}},
   {l:'Deny it',fx:s=>{if(rnd(s)<.6){brMe(s).rep-=15;brFx(s,'pull',.8,2,{b:'me'});return'A second post with photos appeared. Reputation crashes.'}return'It blew over this time.'}}],
  lesson:'Food safety is trust. A fast, honest response usually costs less than a cover-up.'},
 {id:'breach',who:'franchisee',w:2,cool:4,when:s=>brFr(brMe(s))>0,text:s=>`A franchisee is cutting corners: smaller cups, stale stock, rude crew. Complaints are coming in.`,
  opts:s=>[{l:'Terminate the franchise',fx:s=>{const b=brMe(s),d=Object.keys(b.u).find(d=>b.u[d].f);brClose(s,b,d,'f');b.rep+=2;return'You lost a franchise and its royalties, but the brand is protected.'}},
   {l:'Give a warning',fx:s=>{brMe(s).rep-=6;return'They promised to fix it. Customers are not so sure. Reputation down.'}}],
  lesson:'Franchising grows a brand with other people’s money, but you lose direct control of quality.'},
 {id:'cut',who:'rival1',w:1.2,cool:6,when:s=>Object.keys(brMe(s).u).some(d=>s.br[1].u[d]),text:s=>`"Price war, friend. Sulit is cutting prices 10% in every mall you are in."`,
  opts:s=>[{l:'Match the cut',fx:s=>{brMe(s).price*=.92;s.br[1].price=Math.max(.7,s.br[1].price*.9);return'Both of you earn less per cup now.'}},
   {l:'Hold your price and spend ₱200,000 on marketing',fx:s=>{s.br[1].price=Math.max(.7,s.br[1].price*.9);brMe(s).penQ+=2e5;brFx(s,'pull',1.12,2,{b:'me'});return'You defend with your brand instead of your margin.'}},
   {l:'Ignore him',fx:s=>{s.br[1].price=Math.max(.7,s.br[1].price*.9);return'Sulit is cheaper now. Price-sensitive districts will shift.'}}],
  lesson:'A price war rarely has a winner. Compete on what the discounter cannot copy: quality, service and location.'},
 {id:'poach',who:'rival2',w:1,cool:8,when:s=>brUnits(brMe(s))>=2,text:s=>`"I am offering your best crew 25% more to join Altura. Nothing personal, it is business."`,
  opts:s=>[{l:'Counter: pay 20% above minimum from now on',fx:s=>{brMe(s).wage=1;return'Your crew stays. Wages are higher, turnover and service better.'}},
   {l:'Let them go',fx:s=>{brMe(s).rep-=5;s.br[2].rep+=3;return'Training new crew takes time. Service slips for a while.'}}],
  lesson:'Your people are your service. Underpaying often costs more in turnover and training.'},
 {id:'app',who:'app',w:1,once:1,when:s=>brUnits(brMe(s))>=2&&!brMe(s).app,text:s=>`A delivery app offers to list you: more customers, but it takes a 20% commission on those orders (about 4% of all sales).`,
  opts:s=>[{l:'Join the app',fx:s=>{brMe(s).app=1;return'You are on the app. More orders, slightly thinner margins.'}},{l:'Decline',fx:s=>'You stay walk-in only.'}],
  lesson:'Platforms bring reach for a fee. Check the commission against your margin before you sign.'},
 {id:'buyout',who:'investor',w:1.5,once:1,when:s=>s.t>=12&&s.t<=18&&brScore(s,brMe(s))>2*s.start,text:s=>`A food group offers to buy your whole company for ${pesoK(brValue(s,brMe(s))*1.25)}, 25% above its value today. Your share would be ${pesoK(brScore(s,brMe(s))*1.25)}.`,
  opts:s=>[{l:'Sell the company',fx:s=>{s.soldV=brScore(s,brMe(s))*1.25;s.over='sold';return`You sold. Your share: ${pesoK(s.soldV)}.`}},
   {l:'Decline and keep building',fx:s=>'You keep control. The offer is gone.'}],
  lesson:'An offer is worth comparing with what the business could be worth if you keep growing it, and with the risk of getting there.'}];
const brandEvent=s=>s.ev&&BR_EV.find(e=>e.id===s.ev);
function brandChoose(s,i){const e=brandEvent(s);if(!e)return'';s.ev=null;const o=e.opts(s)[i];if(!o)return'The offer lapsed.';const msg=o.fx(s);brMe(s).rep=clamp(brMe(s).rep,0,100);if(s.over==='sold'){s.stars=brandStars(s)}return msg}

/* ---------- the quarter ---------- */
const brQName=t=>`Q${t%4+1} ${2027+Math.floor(t/4)}`;
function brandQuarter(s){if(s.over||s.ev)return null;const M=brMarket(s),rep={t:s.t,notes:[],res:{}};
 for(const b of s.br){const r=brPnL(s,b,M);rep.res[b.id]=r;const princ=Math.min(b.debt,b.pay);
  b.cash+=r.ni+r.dep+b.woQ-princ;b.debt-=princ;if(b.debt<1){b.debt=0;b.pay=0}
  for(const d in b.u)b.u[d].bk*=.95;b.nol=r.ebt<0?b.nol-r.ebt:Math.max(0,b.nol-r.ebt);
  b.hist.push({rev:r.rev,ni:r.ni,nv:r.ni+r.pen*.75,ebt:r.ebt,ebitda:r.ebitda,share:r.share,d:Object.fromEntries(Object.entries(r.d).map(([k,x])=>[k,{net:x.net,rev:x.rev,share:x.share}]))});
  b.feeQ=0;b.woQ=0;b.penQ=0;for(const d in b.u)b.u[d].nw=0;
  const tg=50+BR_Q[b.q].r+(b.wage?8:0)-(brFr(b)>brUnits(b)/2?6:0);b.rep=clamp(b.rep+(tg-b.rep)*.2,0,100)}
 for(const b of s.br.slice(1)){brAI(s,b,rep.notes);const m=brRescue(s,b,rep.notes);if(m===null)break}
 const me=brMe(s);if(me.cash<0){const m=brRescue(s,me,rep.notes);if(m===null){s.over='bankrupt';rep.notes.push('Cash ran out and the bank would not lend more.')}else rep.notes.push(m.trim())}
 s.fx=s.fx.filter(f=>--f.q>0);s.t++;s.opens=0;s.fopen=0;s.vh.push(s.br.map(b=>brScore(s,b)));
 if(!s.over&&s.t>=BR_T)s.over='end';
 if(!s.over&&s.t>=1&&rnd(s)<.45){const e=pickEvent(s,BR_EV);if(e){s.ev=e.id;s.evLast[e.id]=s.t;if(e.once)s.used.push(e.id)}}
 if(s.over)s.stars=brandStars(s);s.log.push(rep);if(s.log.length>4)s.log.shift();return rep}
function brandStars(s){if(s.over==='bankrupt')return 0;const v=brScore(s,brMe(s)),r=s.br.slice(1).map(b=>brValue(s,b)),beat=r.filter(x=>v>x).length;
 return v>=1.2*Math.max(...r)?3:beat===2?2:beat===1||v>=3*s.start?1:0}

/* ---------- UI ---------- */
const B_WHO={supplier:'Supplier',mall:'Mall leasing office',gov:'Wage board',phone:'News alert',nature:'PAGASA',vlogger:'Food vlogger',customer:'Customer post',franchisee:'Area manager',rival1:'Boss Dante, Sulit Foods',rival2:'Ms. Celine, Altura Brands',app:'Delivery app rep',investor:'Food group CEO'};
const B_LOOK={rival1:{skin:'#c68642',hair:'#1d1b2e',style:'cap',hat:'#c0392b',shirt:'#ffd84a',pants:'#5a3a22'},rival2:{skin:'#f1c9a0',hair:'#2b1d14',style:'long',shirt:'#7a4fc0',pants:'#2a2433'}};
const B_MKT=[0,1e5,25e4,5e5,1e6,2e6];
let BBUSY=0,BPREV={};const BPICK={prod:'chicken',fund:'boot',name:''};
const bLead=(s,d)=>{let best,v=.001;for(const b of s.br){const x=b.hist.at(-1)?.d[d]?.share||0;if(x>v){v=x;best=b.col}}return best};
const bUnits=u=>u?[[u.k,'kiosk'],[u.s,'store'],[u.f,'franchise']].filter(x=>x[0]).map(([n,w])=>`${n} ${w}${n>1?'s':''}`).join(' · '):'';
function brandMap(s){const W=36,H=26,g=Array.from({length:H},()=>Array(W).fill('.')),F=(x,y,w,h,c)=>{for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++)g[b][a]=c};
 F(0,0,W,1,'T');F(0,H-1,W,1,'h');F(0,0,1,H,'T');F(W-1,0,1,H,'T');
 F(1,6,W-2,1,'-');F(16,1,2,16,'-');F(0,11,W,1,'=');F(0,12,W,2,'#');F(0,14,W,1,'=');
 F(1,17,W-2,1,':');F(1,18,W-2,2,'~');F(1,20,W-2,1,':');F(16,17,2,7,'-');F(1,24,W-2,1,'-');
 for(const[x,y]of[[5,11],[12,11],[22,11],[29,11],[5,14],[12,14],[22,14],[29,14]])g[y][x]='l';
 for(const[x,y]of[[31,2],[33,4],[31,8],[34,9],[3,16],[24,16]])g[y][x]='T';
 for(const[x,y]of[[2,21],[12,22],[20,21],[33,21],[31,23]])g[y][x]='C';
 for(const[x,y]of[[14,8],[28,8],[7,15],[19,16],[10,22],[22,23]])g[y][x]='f';
 const sg=d=>({sign:BR_DX[d].s,signbg:s&&bLead(s,d)});
 return{rows:g.map(r=>r.join('')),objs:[{id:'mkt',kind:'tower',tx:2,ty:1,opt:sg('mkt')},{id:'bgc',kind:'tower',tx:7,ty:1,opt:sg('bgc')},{id:'ort',kind:'tower',tx:12,ty:1,opt:sg('ort')},
  {id:'hq',kind:'house',tx:19,ty:3,opt:{sign:'HQ',roof:'#2f9e6a'}},{id:'bank',kind:'bank',tx:25,ty:2,opt:{sign:'BANK'}},
  {id:'qc',kind:'hall',tx:2,ty:8,opt:sg('qc')},{id:'ubelt',kind:'boarding',tx:9,ty:8,opt:sg('ubelt')},{id:'moa',kind:'mall',tx:20,ty:7,opt:sg('moa')},
  {id:'ceb',kind:'hall',tx:4,ty:21,opt:sg('ceb')},{id:'dvo',kind:'hall',tx:24,ty:21,opt:sg('dvo')}],
  spawn:[21,6],cars:[{row:12,dir:1,col:'#d9d9e0',route:'EDSA',speed:36},{row:12,dir:-1,col:'#e05a7a',route:'AYALA',speed:30}]}}
const bNpcs=s=>{const pc=b=>((b.hist.at(-1)?.share||0)*100).toFixed(1)+'%';return[
 {id:'dante',name:'Boss Dante, Sulit Foods',x:10,y:15,wander:2,look:B_LOOK.rival1,talk:[s.t?`Sulit served ${pc(s.br[1])} of all buyers last quarter. Beat that, newbie.`:'Sulit is already in QC, the U-Belt and MOA. Welcome to the jungle.','Students and office workers count every peso. Cheaper wins, friend.']},
 {id:'celine',name:'Ms. Celine, Altura Brands',x:26,y:15,wander:2,look:B_LOOK.rival2,talk:[s.t?`Altura served ${pc(s.br[2])} of all buyers last quarter, at premium prices.`:'Altura is in Makati already. People there pay for quality.','Discounts cheapen a brand. We spend on marketing so people know our name.']},
 {id:'joy',name:'Ate Joy, market researcher',x:13,y:8,wander:1,look:{skin:'#e0ac69',hair:'#3b2416',style:'bun',shirt:'#4c8dff',pants:'#2a2433'},talk:['The U-Belt and QC are busy but price-sensitive. Makati and BGC have money, and high rents.','Cebu and Davao grow fastest, and wages there are lower than in Metro Manila.','A kiosk is cheap to open. A store costs millions but sells about three times more, and people come in to sit.']},
 {id:'ben',name:'Tito Ben, franchise consultant',x:30,y:22,wander:2,look:{skin:'#8d5524',hair:'#b9b9b9',style:'short',shirt:'#3fae5a',pants:'#3a3f58'},talk:['After four branches of your own, a good reputation and two profitable quarters, others can open kiosks under your name.','Each franchise pays you up front and 6% of its sales. But one bad franchisee can hurt your whole brand.']}]};

function brandView(){const s=S.brand;if(s&&s.over&&!s.ack)return bEndScreen();if(s&&!s.over&&V.play)return bPlay();bSetup()}

function bSetup(){const s=S.brand,ms=S.ms.brand||{},live=s&&!s.over;
 app.innerHTML=`<div class=bar><h2>Brand Battle</h2><span class=gold>★ ${sum(Object.values(ms))} / 9</span></div>
<p class=brief>Build a food brand across Metro Manila, Cebu and Davao from 2027 to 2031, one quarter at a time, against two rivals: Sulit Foods, the discounter, and Altura Brands, the premium chain. Choose where to open kiosks and stores; set price, quality, marketing and wages; borrow and franchise. After 20 quarters your stake is compared with each rival’s company value: ★★★ for 1.2× the bigger rival, ★★ for beating both, ★ for beating one or tripling your money.</p>
${live?`<div class=res><p><b>Brand in progress:</b> ${esc(s.br[0].n)}, ${brQName(s.t)}, your stake ${pesoK(brScore(s,s.br[0]))}.</p><div class=row><button class=pri data-k=cont>Continue</button></div></div>`:''}
<h3>1. Product</h3><div class=cards>${Object.entries(BR_PROD).map(([k,P])=>`<button class=gcard data-k=prod data-v=${k} aria-pressed=${BPICK.prod===k}><b>${P.n}</b><span>${P.d}</span><small>Difficulty: ${P.lv}</small><span class=gold>${stars(ms[k]||0)}</span></button>`).join('')}</div>
<h3>2. Funding</h3><div class=cards>${Object.entries(BR_FUND).map(([k,F])=>`<button class=gcard data-k=fund data-v=${k} aria-pressed=${BPICK.fund===k}><b>${F.n}</b><span>${F.d}</span></button>`).join('')}</div>
<h3>3. Name your brand</h3><label class=tlab><span>Brand name</span><input id=bname maxlength=16 autocomplete=off placeholder="${esc(BR_NAME[BPICK.prod])}" value="${esc(BPICK.name)}"></label>
<button class="pri go" data-k=new>Open for business<small>${BR_PROD[BPICK.prod].n} · ${BR_FUND[BPICK.fund].n}${live?' · replaces the brand in progress':''}</small></button>`;
 $('#bname').oninput=e=>{BPICK.name=e.target.value};
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='prod'||k==='fund'){BPICK[k]=b.dataset.v;snd('tap');bSetup()}
  if(k==='cont')go({v:'brand',play:1});
  if(k==='new'){if(live&&!b.dataset.sure){b.dataset.sure=1;b.querySelector('small').textContent='Tap again to replace the brand in progress';snd('tap');return}S.brand=brandNew(BPICK.prod,BPICK.fund,Date.now()%2147483647,BPICK.name.trim().slice(0,16)||undefined);BPREV={};save();go({v:'brand',play:1})}}}

function bPlay(){const s=S.brand;
 app.innerHTML=`<div class=hud id=bhud></div><div id=coach class=coach hidden></div><div id=bworld></div><div class="row tact"><button class=pri data-k=end>End quarter</button><button data-k=strat>Strategy</button><button data-k=bank>Bank</button><button data-k=setup>Change brand</button></div>
<details class=more><summary>All districts and who leads them</summary><div id=blist></div></details>`;
 makeWorld(brandMap(s),{host:$('#bworld'),player:S.look||LOOK0,npcs:bNpcs(s),label:'The metro map: eight districts, your head office and the bank. Walk into a building to go in.',onEnter:bEnter});$('#world').classList.add('inset');
 bSync();
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b||BBUSY)return;const k=b.dataset.k;
  if(k==='coach')COACH?.go(s);if(k==='end')bEnd();if(k==='strat')bStrat().then(bSync);if(k==='bank')bBank().then(bSync);if(k==='dist')bDist(b.dataset.d).then(bSync);if(k==='setup')go({v:'brand'})};
 if(s.ev)later(bEvent,700)}
function bEnter(o,w){const f=o.id==='hq'?bStrat:o.id==='bank'?bBank:BR_DX[o.id]?()=>bDist(o.id):null;
 if(f)return f().then(()=>{w.exit();bSync()});w.say('','Closed today.').then(()=>w.exit())}

function bSync(){const s=S.brand,w=self.WORLD;if(!s||!w||!$('#bworld'))return;let ch=0;
 for(const o of w.map.objs)if(BR_DX[o.id]){const c=bLead(s,o.id);if(c!==o.opt.signbg){o.opt={...o.opt,signbg:c};ch=1}}
 if(ch)w.rebuild();bCrowd(s,w);bHud();bList();coach(BRAND_STEPS,s)}
// Buyers walk into each district in its brands' colours: count the shirts to see who is winning there. Rain in Q3.
const bRival=(s,ai)=>s.br.find(b=>b.ai===ai);
const BRAND_STEPS=[
 {t:'Open your first branch',d:()=>'Quezon City has lots of buyers and fair rent. Follow the yellow arrow to QC, or tap the button, and open a kiosk.',done:s=>brUnits(brMe(s))>0||s.t>0,at:()=>'qc',btn:()=>'Go to Quezon City',go:()=>bDist('qc').then(bSync)},
 {t:'Set your strategy',d:()=>'At head office (HQ) choose your price, quality and marketing. The forecast shows next quarter.',done:s=>!!s.hqSeen||s.t>0,at:()=>'hq',btn:()=>'Open strategy',go:()=>bStrat().then(bSync)},
 {t:'End the quarter',d:()=>'Watch the buyers: shirts in your colour are buying from you.',done:s=>s.t>0,end:1,btn:()=>'End quarter',go:()=>bEnd()},
 {goal:1,t:'Make a profitable quarter',d:()=>'Price close to your rivals and keep marketing steady while branches find their customers.',done:s=>brMe(s).hist.some(h=>h.ni>0)},
 {goal:1,t:'Open in three districts',d:()=>'More districts means more buyers, but each branch needs time to earn back its setup.',done:s=>Object.values(brMe(s).u).filter(u=>u.k+u.s+u.f).length>=3,prog:s=>[Object.values(brMe(s).u).filter(u=>u.k+u.s+u.f).length,3]},
 {goal:1,t:'Lead a district',d:()=>'Win the most buyers in one district. Its sign turns your colour.',done:s=>BR_D.some(D=>bLead(s,D.id)===brMe(s).col)},
 {goal:1,t:'Grow bigger than Sulit Foods',d:s=>`Your company is worth ${pesoK(brScore(s,brMe(s)))}; Sulit is worth ${pesoK(brScore(s,bRival(s,'sulit')))}.`,done:s=>brScore(s,brMe(s))>brScore(s,bRival(s,'sulit')),prog:s=>[brScore(s,brMe(s)),brScore(s,bRival(s,'sulit'))]},
 {goal:1,t:'Grow bigger than Altura Brands',d:s=>`Your company is worth ${pesoK(brScore(s,brMe(s)))}; Altura is worth ${pesoK(brScore(s,bRival(s,'altura')))}.`,done:s=>brScore(s,brMe(s))>brScore(s,bRival(s,'altura')),prog:s=>[brScore(s,brMe(s)),brScore(s,bRival(s,'altura'))]}];
function bCrowd(s,w){w.crowd(BR_D.map(D=>{const cols=[];for(const b of s.br){const x=b.hist.at(-1)?.d[D.id]?.share||0;for(let i=0;i<Math.round(x*24);i++)cols.push(b.col)}while(cols.length<12)cols.push(['#9aa0ad','#c9c4b8','#7f8796'][cols.length%3]);return{id:D.id,w:D.D/500,cols,mine:bUnits(brMe(s).u[D.id])?1:0,mcol:brMe(s).col}}));w.rain=s.t%4===2}
const bGrow=el=>requestAnimationFrame(()=>requestAnimationFrame(()=>el.querySelectorAll('[data-w]').forEach(i=>{i.style.width=i.dataset.w+'%'})));
function bHud(){const s=S.brand,el=$('#bhud');if(!el)return;const me=brMe(s),last=me.hist.at(-1),v=s.br.map(b=>brScore(s,b)),mx=Math.max(...v,1);
 el.innerHTML=`<div class=stat><small>Quarter ${Math.min(s.t+1,BR_T)} of ${BR_T}</small><b>${brQName(s.t)}</b></div><div class=stat><small>Cash</small><b id=bcash>${peso(me.cash)}</b></div><div class=stat><small>Debt</small><b>${peso(me.debt)}</b></div>
<div class=stat><small>Last quarter’s profit</small><b class="${last?tCls(last.ni):''}">${last?peso(last.ni):'—'}</b></div><div class=stat><small>Reputation</small><b>${Math.round(me.rep)}</b></div>
<div class=bvals role=list aria-label="Value: your stake against each rival">${s.br.map((b,i)=>{const w=v[i]/mx*100,p=BPREV['v'+i]??w;BPREV['v'+i]=w;return`<div role=listitem><small>${i?esc(b.n):`You: ${me.own<1?Math.round(me.own*100)+'% of ':''}${esc(me.n)}`}</small><span><i style="width:${p}%;background:${b.col}" data-w=${w}></i></span><b>${pesoK(v[i])}</b></div>`}).join('')}</div>`;bGrow(el)}
function bList(){const s=S.brand,el=$('#blist');if(!el)return;const me=brMe(s);
 el.innerHTML=`<h3>Districts</h3><p class=small>${s.br.map((b,i)=>`<i class=bdot style="background:${b.col}"></i> ${i?esc(b.n):'You'}`).join(' · ')}. Bars show last quarter’s share of buyers; a full bar is half of them.</p>`+BR_D.map(D=>{const x=me.hist.at(-1)?.d[D.id];
  return`<div class="trow brow"><span>${D.n}<small>${bUnits(me.u[D.id])||'No branch yet'}</small></span><span class=bsh>${s.br.map((b,i)=>{const w=Math.min(100,(b.hist.at(-1)?.d[D.id]?.share||0)*200),p=BPREV[D.id+i]??w;BPREV[D.id+i]=w;return`<i style="width:${p}%;background:${b.col}" data-w=${w}></i>`}).join('')}</span><span class=stp>${x?`<b class=${tCls(x.net)}>${pesoK(x.net)}</b>`:''}<button data-k=dist data-d=${D.id}>Open</button></span></div>`}).join('');bGrow(el)}

function bDist(d){const s=S.brand,D=BR_DX[d],me=brMe(s),P=BR_PROD[s.prod];let msg='',conf='';const lvl=(v,a,b)=>v>=b?'high':v>=a?'medium':'low';
 const body=()=>{const u=me.u[d]||{k:0,s:0,f:0},pot=brMarket(s)[d].pot,last=me.hist.at(-1)?.d[d];
  const opn=k=>{const c=brCost(d,k),g=brGain(s,me,d,k),lim=u[k]>=BR_MAXK[k],busy=(s.opens||0)>=2,poor=me.cash<c;
   return`<div class=trow><span>Open a ${k==='s'?'store':'kiosk'}<small>${k==='s'?`Seats customers and sells about 3× a kiosk. ${BR_STAFF.s} crew, rent ${peso(D.sr*s.rentM)} a month.`:`${BR_STAFF.k} crew, rent ${peso(D.kr*s.rentM)} a month.`} Forecast once running: <b class="${tCls(g)} nw">${g>=0?'+':''}${peso(g)}</b> a quarter${g>0?`, paying back in about ${Math.ceil((c+BR_PRE[k])/g)} quarters`:''}.</small></span><span>${peso(c)}</span><button data-k=open data-v=${k} ${lim||busy||poor?'disabled':''}>${lim?'At the limit':busy?'2 launches done':poor?'Not enough cash':'Open'}</button></div>`};
  return`<small>District</small><h3>${D.n}</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}
<p>About ${Math.round(pot).toLocaleString('en')} people a day might buy ${P.n.toLowerCase()} here. Income ${lvl(D.inc,1,1.3)}, price sensitivity ${lvl(D.sens,1.5,2.5)}, crew cost ${peso(D.w*s.wageM)} a month each.</p>
<h4>Who is here</h4>${s.br.map(b=>{const sh=b.hist.at(-1)?.d[d]?.share;return`<div class=trow><span><i class=bdot style="background:${b.col}"></i> ${b.id==='me'?'You':esc(b.n)}<small>${BR_Q[b.q].n}, ${peso(P.price*b.price)}</small></span><span>${bUnits(b.u[d])||'none'}</span><b>${sh?(sh*100).toFixed(0)+'% of buyers':''}</b></div>`}).join('')}
${last?`<h4>Your result here last quarter</h4><div class=trow><span>Sales ${peso(last.rev)}<small>after rent, crew, ingredients and wear on equipment</small></span><span></span><b class=${tCls(last.net)}>${peso(last.net)}</b></div>`:''}
<h4>Grow</h4>${opn('k')}${opn('s')}
<div class=trow><span>Franchise a kiosk here<small>The franchisee pays for the kiosk. You keep about ₱300,000 of the ₱800,000 package, plus 6% of its sales. Needs 4 branches of your own, reputation 55 and two profitable quarters.</small></span><span>${u.f} now</span><button data-k=fran ${brFranOk(s)&&!s.fopen&&u.f<BR_MAXK.f?'':'disabled'}>Franchise</button></div>
${u.k||u.s||u.f?`<h4>Shrink</h4><div class=row>${u.k?`<button data-k=shut data-v=k>${conf==='k'?'Tap again to close a kiosk':'Close a kiosk'}</button>`:''}${u.s?`<button data-k=shut data-v=s>${conf==='s'?'Tap again to close a store':'Close a store'}</button>`:''}${u.f?'<button data-k=shut data-v=f>End a franchise</button>':''}</div><p class=small>Closing recovers 20% of the equipment’s value and costs a month of rent.</p>`:''}`};
 return tSheet(body,(k,b,rr)=>{const v=b.dataset.v;
  if(k==='open'){const m=brandOpen(s,d,v);msg=m||`Opened a ${v==='s'?'store':'kiosk'}. It sells slowly in its first quarter while people discover it.`;snd(m?'bad':'good')}
  if(k==='fran'){const m=brandFranchise(s,d);msg=m||'A franchisee signed up. Their kiosk opens this quarter.';snd(m?'bad':'good')}
  if(k==='shut'){if(v!=='f'&&conf!==v){conf=v;return rr()}conf='';brandClose(s,d,v);msg=v==='f'?'Franchise ended.':`Closed a ${v==='s'?'store':'kiosk'}.`;snd('tap')}
  save();rr();bHud()})}

function bStrat(){const s=S.brand;s.hqSeen=1;const me=brMe(s),P=BR_PROD[s.prod],each=P.unit==='meals'?'meal':'cup';
 const fc=()=>{if(!brUnits(me))return'<p class=small>Open a kiosk or store first. The forecast needs at least one branch.</p>';const f=brandForecast(s,null,'me',0),l=me.hist.at(-1);return`<div class=trow><span>Revenue</span><span>${l?peso(l.rev):'—'}</span><b>${peso(f.rev)}</b></div><div class=trow><span>Profit before tax</span><span>${l?peso(l.ebt):'—'}</span><b class=${tCls(f.ebt)}>${peso(f.ebt)}</b></div><div class=trow><span>Share of all buyers</span><span>${l?(l.share*100).toFixed(1)+'%':'—'}</span><b>${(f.share*100).toFixed(1)}%</b></div>`};
 const body=()=>`<small>Head office</small><h3>Strategy</h3>
<label class=tlab><span>Price: <b id=bpv>${peso(P.price*me.price)}</b> a ${each} (<span id=bpp>${Math.round(me.price*100)}</span>% of the usual ${peso(P.price)})</span><input type=range min=60 max=160 step=5 value=${Math.round(me.price*100)} data-k=price></label>
<div class=lopt><span>Quality</span><span class=stp>${Object.entries(BR_Q).map(([k,Q])=>`<button data-k=q data-v=${k} aria-pressed=${me.q===k}>${Q.n}: ingredients ×${Q.c}</button>`).join('')}</span></div>
<div class=lopt><span>Marketing each quarter</span><span class=stp>${B_MKT.map(m=>`<button data-k=mkt data-v=${m} aria-pressed=${Math.round(me.mkt)===m}>${m?pesoK(m):'None'}</button>`).join('')}</span></div>
<div class=lopt><span>Crew wages</span><span class=stp><button data-k=wage data-v=0 aria-pressed=${!me.wage}>Minimum wage</button><button data-k=wage data-v=1 aria-pressed=${!!me.wage}>20% above minimum: better service, fewer quit</button></span></div>
<h4>Forecast</h4><div class=trow><span></span><span><small>Last quarter</small></span><b><small>Next quarter</small></b></div><div id=bfc>${fc()}</div>
<p class=small>The forecast includes this quarter’s launches and assumes rivals stand still and nothing unexpected happens. Marketing works by share of voice: what counts is your spending compared with your rivals’.</p>`;
 return tSheet(body,(k,b,rr)=>{if(k==='input'){brandSet(s,{price:+b.value/100});$('#bpv').textContent=peso(P.price*me.price);$('#bpp').textContent=Math.round(me.price*100);$('#bfc').innerHTML=fc();save();return}
  if(k==='q')brandSet(s,{q:b.dataset.v});if(k==='mkt')brandSet(s,{mkt:+b.dataset.v});if(k==='wage')brandSet(s,{wage:+b.dataset.v});snd('tap');save();rr();bHud()})}

function bBank(){const s=S.brand,me=brMe(s);let msg='';
 const body=()=>{const ok=brProfitable(me),lim=brLimit(me);return`<small>Bank</small><h3>Loans</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}
<div class=trow><span>Cash</span><span></span><b>${peso(me.cash)}</b></div><div class=trow><span>Debt<small>10% a year, repaid over 12 quarters</small></span><span>${me.debt?`pays ${peso(Math.min(me.pay,me.debt))} a quarter`:''}</span><b>${peso(me.debt)}</b></div>
<p>${ok?`The bank will lend you up to <b>${peso(lim)}</b> more, based on your branches and earnings.`:'The bank lends only after two profitable quarters in a row.'}</p>
<div class=row>${[5e5,1e6,2e6,5e6].map(a=>`<button data-k=loan data-v=${a} ${ok&&a<=lim?'':'disabled'}>Borrow ${pesoK(a)}</button>`).join('')}</div>
${me.debt?`<div class=row><button data-k=repay data-v=500000 ${me.cash<1?'disabled':''}>Repay ₱500k</button><button data-k=repay data-v=all ${me.cash<1?'disabled':''}>Repay all you can</button></div>`:''}
<p class=small>Borrow when a branch earns more than the loan costs. If cash runs out, the bank covers the gap only up to your limit; past that, you are bankrupt.</p>`};
 return tSheet(body,(k,b,rr)=>{if(k==='loan')msg=brandLoan(s,+b.dataset.v)||'Approved. The cash is in your account.';if(k==='repay')msg=`Repaid ${peso(brandRepay(s,b.dataset.v==='all'?Infinity:+b.dataset.v))}.`;snd('tap');save();rr();bHud()})}

async function bEnd(){const s=S.brand,w=self.WORLD;if(BBUSY||!s||s.over)return;if(s.ev)return bEvent();BBUSY=1;const c0=brMe(s).cash,q0=s.t,u0=s.br.map(b=>Object.fromEntries(BR_D.map(D=>[D.id,brUnits({u:{x:b.u[D.id]||{k:0,s:0,f:0}}},1)])));
 const rep=brandQuarter(s);save();bSync();const r=rep&&rep.res.me;
 if(r&&w){await playTurn(w,{cash:'#bcash',c0,c1:brMe(s).cash,banner:k=>`Q${q0%4+1} WEEK ${1+Math.floor(k*12)}`,pops:Object.keys(r.d).map(d=>{const o=w.map.objs.find(o=>o.id===d);return o&&{x:o.tx+Math.floor(o.w/2),y:o.ty,text:pesoK(r.d[d].net),col:r.d[d].net>=0?'#7dff9a':'#ff8a8a',snd:r.d[d].net>0?'coin':''}}).filter(Boolean).concat(s.br.slice(1).flatMap((b,i)=>BR_D.map(D=>{const n=brUnits({u:{x:b.u[D.id]||{k:0,s:0,f:0}}},1)-u0[i+1][D.id],o=w.map.objs.find(o=>o.id===D.id);return n&&o?{x:o.tx+Math.floor(o.w/2),y:o.ty+1,text:`${b.n.split(' ')[0]} ${n>0?'+':''}${n}`,col:b.ai==='sulit'?'#ffd84a':'#dcc6ff',snd:n>0?'alert':''}:null}).filter(Boolean)))});if(self.WORLD!==w)return;snd(r.ni>=0?'good':'bad')}
 if(rep)await bReport(rep);if(self.WORLD!==w)return;if(s.ev&&!s.over)await bEvent();BBUSY=0;if(s.over)go({v:'brand'})}
function bReport(rep){const s=S.brand,r=rep.res.me,me=brMe(s),h=me.hist,sh=h.at(-1).share,sh0=h.at(-2)?.share,row=(a,b,v,c)=>`<div class=trow><span>${a}${b?`<small>${b}</small>`:''}</span><span></span><b class=${c??tCls(v)}>${peso(v)}</b></div>`;
 return tSheet(()=>`<small>${brQName(rep.t)}</small><h3>Quarter report</h3><div class=hl><span>Quarter profit</span><b class=${tCls(r.ni)}>${signed(r.ni)}</b><small>Your share of buyers ${(sh*100).toFixed(1)}%${sh0!=null?`, ${sh>=sh0?'up':'down'} from ${(sh0*100).toFixed(1)}%`:''}</small></div>
${row('Revenue',r.sold?`about ${Math.round(r.sold/BR_DAYS).toLocaleString('en')} ${BR_PROD[s.prod].unit} a day`:'no branches open yet',r.rev,'')}${row('Ingredients and packaging','',-r.cogs)}${row('Rent','',-r.rent)}${row('Crew wages and training','',-r.staff)}${row('Supplies, power and fees','',-r.other)}
${r.roy+r.fee?row('Franchise fees and royalties','',r.roy+r.fee):''}${r.ovh?row('Head office','',-r.ovh):''}${r.mkt?row('Marketing','',-r.mkt):''}${r.pen?row('Launches and one-off costs','',-r.pen):''}${r.int?row('Interest','',-r.int):''}${r.dep?row('Wear on equipment (depreciation)','',-r.dep):''}${r.wo?row('Closed branches written off','',-r.wo):''}${r.tax?row('Corporate income tax, 25%','',-r.tax):''}
<div class="trow tot"><span>Net profit</span><span></span><b class=${tCls(r.ni)}>${peso(r.ni)}</b></div>
<p>Your share of all buyers: <b>${(sh*100).toFixed(1)}%</b>${sh0!=null?`, ${sh>=sh0?'up':'down'} from ${(sh0*100).toFixed(1)}%`:''}.</p>
${rep.notes.length?`<h4>Rivals and the bank</h4><ul class=notes>${rep.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:'<p class=small>Your rivals held steady this quarter.</p>'}`)}
async function bEvent(){const s=S.brand,w=self.WORLD,e=brandEvent(s);if(!e||!w)return;BBUSY=1;const who=B_WHO[e.who]||'Someone',sp=['nature','phone','customer'].includes(e.who)?null:tSpot(w);
 if(sp){w.addNpc({id:'ev',name:who,x:sp[0],y:sp[1],look:B_LOOK[e.who]||tEvLook(e.who)});await w.approach('ev')}
 const os=e.opts(s),ord=os.map((_,i)=>i).sort(()=>Math.random()-.5),k=await w.say(who,e.text(s),ord.map(i=>os[i].l));const msg=brandChoose(s,ord[k]);w.removeNpc('ev');save();bSync();
 await w.say('',`${msg} ${e.lesson?'Lesson: '+e.lesson:''}`.trim());BBUSY=0;if(s.over)go({v:'brand'})}

function bChart(s){const h=s.vh,n=h.length;if(n<2)return'';const hi=Math.max(1,...h.flat()),W=600,H=210,X=i=>24+i*(W-48)/(n-1),Y=v=>H-20-v/hi*(H-44);
 return`<svg viewBox="0 0 ${W} ${H}" class=tch role=img aria-label="Value of your stake and of each rival, quarter by quarter"><line x1=24 x2=${W-24} y1=${Y(0)} y2=${Y(0)} class=tz />${s.br.map((b,j)=>`<polyline points="${h.map((v,i)=>X(i).toFixed(1)+','+Y(v[j]).toFixed(1)).join(' ')}" fill=none stroke="${b.col}" stroke-width=${j?2.5:4} stroke-linejoin=round />`).join('')}</svg>
<p class=small>${s.br.map((b,j)=>`<i class=bdot style="background:${b.col}"></i> ${j?esc(b.n):'You'}`).join(' · ')}: value each quarter.</p>`}
function bEndScreen(){const s=S.brand,me=brMe(s),st=s.stars||0;
 if(!s.rec){s.rec=1;S.ms.brand=S.ms.brand||{};if(st>(S.ms.brand[s.prod]||0))S.ms.brand[s.prod]=st;save();hdr()}
 const v=brScore(s,me),r=s.br.slice(1).map(b=>brValue(s,b)),mx=Math.max(v,...r,1),beat=r.filter(x=>v>x).length;
 const head=s.over==='sold'?`You sold ${esc(me.n)}`:s.over==='bankrupt'?`${esc(me.n)} went bankrupt`:`Five years of ${esc(me.n)}`;
 const msg=s.over==='bankrupt'?'Cash ran out and the bank would not lend more. Keep a cash buffer for slow quarters and shocks, and close branches that keep losing money.'
  :`Your stake is worth ${pesoK(v)}, ${beat===2?'more than both rivals':beat===1?'more than one rival':'less than both rivals'}${v>=3*s.start?`, and ${(v/s.start).toFixed(1)}× the ${pesoK(s.start)} you started with`:''}. ${st===3?'You beat the bigger rival by 20% or more.':st===2?'★★★ needs 1.2× the bigger rival.':st===1?'★★ needs more than both rivals.':'★ needs more than one rival, or 3× your money.'} Value counts cash, minus debt, plus a year of profit times ${brMult(me).toFixed(1)}, plus half the value of your equipment.`;
 app.innerHTML=`<div class="res${st?' win':''}"><small>${BR_PROD[s.prod].n} · ${BR_FUND[s.fund].n}</small><div class=big>${st?popStars(st):'No stars this time'}</div><h2>${head}</h2><p>${msg}</p>
<div class=bvals>${[['You',v,me.col],...s.br.slice(1).map((b,i)=>[b.n,r[i],b.col])].map(([n,x,c])=>`<div><small>${esc(n)}</small><span><i style="width:${x/mx*100}%;background:${c}"></i></span><b>${pesoK(x)}</b></div>`).join('')}</div>${bChart(s)}
<div class=row><button class=pri data-k=again>Play again</button><button data-a=hub>Back to town</button></div></div>`;
 if(st){burst();starSnd(st)}else snd('bad');
 app.onclick=e=>{if(e.target.closest('[data-k=again]')){s.ack=1;save();go({v:'brand'})}}}
