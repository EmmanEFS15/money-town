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

/* ---------- district groups and buildings ---------- */
// Groups are the colour sets: own the building in every district of a group and your branches there pull more buyers
// (+0.1 in the choice model) and buy ingredients 5% cheaper, and rivals' branches there pay you 1.5 times the rent.
const BR_SETP=.1,BR_SETC=.95;
const BR_GRP={cbd:{n:'Business districts',ds:['mkt','bgc','ort'],c:'#e05a5a'},metro:{n:'Metro Manila',ds:['qc','ubelt','moa'],c:'#3f8fe0'},south:{n:'Visayas and Mindanao',ds:['ceb','dvo'],c:'#1a9e9e'}};
const brGrp=d=>Object.keys(BR_GRP).find(g=>BR_GRP[g].ds.includes(d));
const brSetD=(s,d)=>BR_GRP[brGrp(d)].ds.every(x=>brBld(s,x)),brSet=(s,b,d)=>b.id==='me'&&brSetD(s,d);
// Each district has one commercial building. Its price is about five years of a kiosk's and a store's rent there, and it
// grows with the district. Own it and your branches there pay no rent, and rivals' branches there pay their rent to you.
const brBldV=(s,d)=>{const D=BR_DX[d];return Math.round(60*(D.kr+D.sr)*(1+D.g)**s.t/1e5)*1e5};
const brBld=(s,d)=>s.bld?.[d]==='me';
const brBldSum=s=>sum(Object.keys(s.bld||{}).map(d=>brBldV(s,d)));
const brRentIn=s=>sum(BR_D.filter(D=>brBld(s,D.id)).map(D=>(brSetD(s,D.id)?1.5:1)*sum(s.br.slice(1).map(b=>{const u=b.u[D.id];return u?(u.k*D.kr+u.s*D.sr)*3*s.rentM:0}))));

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
   const v=.8*Math.log(Math.max(.5*units,units-.5*(u.nw||0)))+BR_Q[b.q].v*D.inc+(u.s?BR_PROD[s.prod].sb:0)+(b.rep-50)/50*.6+.5*b.mkt/mt-D.sens*Math.log(b.price)+(b.app?.1:0)+(brSet(s,b,D.id)?BR_SETP:0)+Math.log(brShock(s,'pull',b.id,D.id)),e=Math.exp(v);tot+=e;ex.push([b,e,u])}
  const o=out[D.id]={pot,b:{}};
  for(const[b,e,u]of ex){const share=e/tot,dem=pot*share,cap=(BR_CAP.k*(u.k+u.f)+BR_CAP.s*u.s)*(b.wage?1.1:1),sales=Math.min(dem,cap);o.b[b.id]={share,dem,cap,sales,own:(BR_CAP.k*u.k+BR_CAP.s*u.s)*(b.wage?1.1:1)/cap}}}
 return out}

/* ---------- one brand's quarter ---------- */
function brPnL(s,b,M){const P=BR_PROD[s.prod],Q=BR_Q[b.q],pr=P.price*b.price,r={rev:0,cogs:0,rent:0,staff:0,other:0,roy:0,dep:0,d:{},sold:0,pot:0,rsv:0};
 for(const D of BR_D){const u=b.u[D.id],m=M[D.id].b[b.id];r.pot+=M[D.id].pot;if(!u||!m)continue;
  const sold=m.sales*BR_DAYS,rev=sold*m.own*pr,fr=sold*(1-m.own)*pr,staffN=BR_STAFF.k*u.k+BR_STAFF.s*u.s,
   x={rev,sold,share:m.share,cogs:sold*m.own*P.price*P.cogs*Q.c*(b.ai==='sulit'?.9:1)*(brSet(s,b,D.id)?BR_SETC:1)*brShock(s,'cogs',b.id,D.id),rent:b.id==='me'&&brBld(s,D.id)?0:(u.k*D.kr+u.s*D.sr)*3*s.rentM*(b.id!=='me'&&brBld(s,D.id)&&brSetD(s,D.id)?1.5:1),
    staff:staffN*D.w*3*(b.wage?1.2:1)*s.wageM+staffN*(b.wage?.05:.15)*8000,
    other:(u.k*15e3+u.s*6e4)*3*brShock(s,'other',b.id)+rev*(.08+(b.app?.04:0)),roy:fr*.06,dep:u.bk*.05};
  x.net=x.rev-x.cogs-x.rent-x.staff-x.other+x.roy-x.dep;r.d[D.id]=x;r.sold+=sold;if(b.id==='me'&&brBld(s,D.id)){x.rsv=(u.k*D.kr+u.s*D.sr)*3*s.rentM;r.rsv+=x.rsv}
  for(const k of['rev','cogs','rent','staff','other','roy','dep'])r[k]+=x[k]}
 const own=brUnits(b);r.ovh=own?3e4+r.rev*.05:0;r.mkt=b.mkt;r.rin=b.id==='me'?brRentIn(s):0;r.int=b.debt*.025;r.fee=b.feeQ;r.wo=b.woQ;r.pen=b.penQ;
 r.ebitda=r.rev-r.cogs-r.rent-r.staff-r.other+r.roy-r.ovh-r.mkt+r.fee-b.penQ+r.rin;
 r.ebt=r.ebitda-r.dep-r.int-b.woQ;r.tax=Math.max(0,r.ebt-b.nol)*.25;r.ni=r.ebt-r.tax;r.share=r.sold/(r.pot*BR_DAYS||1);return r}

function brValue(s,b){if(b.id==='me'&&s.soldV!=null)return s.soldV/b.own;const h=b.hist.slice(-4),n=h.length,ttm=n?sum(h.map(x=>x.nv??x.ni))*4/n:0,rev=n?sum(h.map(x=>x.rev))*4/n:0,
  h0=b.hist.slice(-8,-4),rev0=h0.length?sum(h0.map(x=>x.rev))*4/h0.length:0,g=rev0>0?rev/rev0-1:0;
 return Math.max(0,b.cash-b.debt+(ttm>0?ttm*(5+clamp(g*5,0,3)):ttm)+.5*brBook(b)+(b.id==='me'?brBldSum(s):0))}
const brMult=b=>{const h=b.hist.slice(-4),h0=b.hist.slice(-8,-4),r=sum(h.map(x=>x.rev))*4/(h.length||1),r0=h0.length?sum(h0.map(x=>x.rev))*4/h0.length:0;return 5+clamp(r0>0?(r/r0-1)*5:0,0,3)};
const brScore=(s,b)=>brValue(s,b)*b.own;
const brTTM=(b,k='ni')=>{const h=b.hist.slice(-4);return h.length?sum(h.map(x=>x[k]))*4/h.length:0};

/* ---------- forecasts: what next quarter would look like after a change, with rivals standing still and no events ---------- */
const brClone=s=>JSON.parse(JSON.stringify({...s,wq:null}));
function brandForecast(s,fn,id='me',steady=1){const c=brClone(s);if(fn)fn(c);if(steady)for(const b of c.br){b.penQ=0;for(const d in b.u)b.u[d].nw=0}const b=c.br.find(x=>x.id===id);return brPnL(c,b,brMarket(c))}
function brGain(s,b,d,k){const base=brandForecast(s,null,b.id).ebt;return brandForecast(s,c=>{const x=c.br.find(y=>y.id===b.id);brAdd(x,d,k)},b.id).ebt-base}

/* ---------- player actions ---------- */
const BR_MAXK={k:4,s:2,f:4};
function brandOpen(s,d,k){const b=brMe(s),c=brCost(d,k),u=b.u[d];if((s.opens||0)>=2)return'You can launch at most 2 branches a quarter: hiring and training a crew takes time.';
 if(u&&u[k]>=BR_MAXK[k])return`At most ${BR_MAXK[k]} ${k==='s'?'stores':'kiosks'} per district.`;if(b.cash<c)return`You need ${peso(c)} in cash.`;b.cash-=c;brAdd(b,d,k);if(s.wq?.w){const v=b.u[d];v.nc=(v.nc||0)+(k==='s'?2.5:1)*s.wq.w/BR_WK}s.opens=(s.opens||0)+1;brDirty(s);return''}
function brClose(s,b,d,k){const u=b.u[d];if(!u||!u[k])return'';if(k==='f'){u.f--;if(!u.k&&!u.s&&!u.f)delete b.u[d];if(b.id==='me')brDirty(s);return''}const D=BR_DX[d],tot=u.k*BR_K+u.s*D.st,part=u.bk*brCost(d,k)/(tot||1);brNwOut(u,k);
 u[k]--;u.bk-=part;b.cash+=part*.2;b.woQ+=part*.8;if(!(b.id==='me'&&brBld(s,d)))b.penQ+=(k==='s'?D.sr:D.kr)*s.rentM;if(!u.k&&!u.s&&!u.f)delete b.u[d];if(b.id==='me')brDirty(s);return''}
const brandClose=(s,d,k)=>brClose(s,brMe(s),d,k);
// The slow start (nw) and its carried part (nc) that leave with one branch, in proportion to its weight.
function brNwOut(u,k){const f=(k==='s'?2.5:1)/(u.k+u.f+2.5*u.s||1),o={nw:(u.nw||0)*f,nc:(u.nc||0)*f};u.nw-=o.nw;u.nc=(u.nc||0)-o.nc;return o}
function brandSet(s,o){const b=brMe(s);if(o.price!=null)b.price=clamp(o.price,.6,1.6);if(o.q)b.q=o.q;if(o.mkt!=null)b.mkt=Math.max(0,o.mkt);if(o.wage!=null)b.wage=o.wage?1:0;brDirty(s)}
const brProfitable=b=>b.hist.length>=2&&b.hist.slice(-2).every(x=>x.ni>0);
const brLimit=b=>Math.max(0,Math.round((.5*brBook(b)+2*Math.max(0,brTTM(b,'ebitda'))-b.debt)/1e5)*1e5);
function brandLoan(s,amt){const b=brMe(s);if(!brProfitable(b))return'The bank wants two profitable quarters in a row first.';if(amt>brLimit(b))return`The bank’s limit for you is ${peso(brLimit(b))}.`;
 b.debt+=amt;b.cash+=amt;b.pay=b.debt/12;brDirty(s);return''}
function brandRepay(s,amt){const b=brMe(s),p=Math.min(amt,b.cash,b.debt);b.cash-=p;b.debt-=p;b.pay=b.debt?Math.min(b.pay,b.debt):0;brDirty(s);return p}
const brFranOk=s=>{const b=brMe(s);return brUnits(b)>=4&&b.rep>=55&&brFr(b)<brUnits(b)&&brProfitable(b)};
function brandFranchise(s,d){const b=brMe(s);if(!brFranOk(s))return'Franchising needs 4 branches of your own, a reputation of 55, two profitable quarters, and no more franchises than own branches.';
 if(b.u[d]&&b.u[d].f>=BR_MAXK.f)return'At most 4 franchises per district.';if(s.fopen)return'One new franchise a quarter: each one needs training and a site check.';brAdd(b,d,'f');if(s.wq?.w){const v=b.u[d];v.nc=(v.nc||0)+s.wq.w/BR_WK}b.feeQ+=3e5;s.fopen=1;brDirty(s);return''}

/* ---------- rivals ---------- */
function brAI(s,b,notes){const R=BR_RIVAL[b.ai],h=b.hist,last=h.at(-1),prev=h.at(-2),sul=b.ai==='sulit';
 b.lossN=last.ni<0?(b.lossN||0)+1:0;
 if(b.lossN>=3){b.lossN=0;let bp=null;for(const[q,p]of[['budget',.85],['std',1],['prem',1.25]]){const v=brandForecast(s,c=>{const x=c.br.find(y=>y.id===b.id);x.q=q;x.price=p},b.id).ebt;if(!bp||v>bp.v)bp={v,q,p}}
  if(bp.q!==b.q){b.q=bp.q;b.price=bp.p;notes.push(`${R.n} repositioned as a ${BR_Q[bp.q].n.toLowerCase()} brand after three losing quarters.`)}}
 if(last.ni<0){b.mkt*=.7;if(sul&&b.price<.85)b.price=Math.min(.85,b.price*1.04);if(!sul&&prev&&prev.ni<0)b.price=Math.max(1.05,b.price*.96)}
 else if(sul&&prev&&last.share<prev.share&&(brMe(s).hist.at(-1)?.pr||brMe(s).price)<b.price-.02&&brUnits(brMe(s))){b.price=Math.max(.75,Math.min(b.price,brMe(s).hist.at(-1)?.pr||brMe(s).price));notes.push(`${R.n} matched your lower prices to keep its customers.`)}
 else if(!sul&&prev&&s.t-(b.camp??-9)>=4&&(brMe(s).hist.at(-1)?.pq??(brMe(s).q==='prem'?1:0))>=.5&&brMe(s).hist.at(-1)?.share>last.share){b.camp=s.t;b.mkt=b.mkt*1.2+1e5;notes.push(`${R.n} answered your premium push with a bigger ad campaign.`)}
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
function brRescue(s,b,notes){let n=0;const sold=[],sm=()=>sold.length?` To cover the shortfall you had to sell the ${sold.join(' and the ')} building${sold.length>1?'s':''}.`:'';
 while(b.cash<0&&n++<20){const lim=brLimit(b);if(lim>=-b.cash){const a=Math.ceil(-b.cash/1e5)*1e5;b.debt+=a;b.cash+=a;b.pay=b.debt/12;return sm()+' The bank covered the shortfall with a loan.'}
  if(b.id==='me'){const d=Object.keys(s.bld||{}).filter(x=>brBld(s,x)).sort((x,y)=>brBldV(s,x)-brBldV(s,y))[0];if(!d)return null;b.cash+=Math.round(brBldV(s,d)*.94);delete s.bld[d];sold.push(BR_DX[d].n);continue}const ds=Object.keys(b.u);if(brUnits(b)<=1){b.debt+=-b.cash;b.cash=0;b.pay=b.debt/12;break}
  const w=ds.sort((x,y)=>(b.hist.at(-1)?.d[x]?.net??0)-(b.hist.at(-1)?.d[y]?.net??0))[0];brClose(s,b,w,b.u[w].s?'s':b.u[w].k?'k':'f');notes.push(`${b.n} ran short of cash and closed a branch in ${BR_DX[w].n}.`)}
 if(b.cash<0){b.debt+=-b.cash;b.cash=0}return sm()}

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
  lesson:'An offer is worth comparing with what the business could be worth if you keep growing it, and with the risk of getting there.'},
 brBidEv('sulit','bidd','rival1'),brBidEv('altura','bidc','rival2')];
const brandEvent=s=>s.ev&&BR_EV.find(e=>e.id===s.ev);
function brandChoose(s,i){const e=brandEvent(s);if(!e)return'';s.ev=null;const o=e.opts(s)[i];if(!o)return'The offer lapsed.';const msg=o.fx(s);brMe(s).rep=clamp(brMe(s).rep,0,100);if(s.over==='sold'){s.stars=brandStars(s)}return msg}

/* ---------- deals with rivals: buildings, branches, bids ---------- */
function brandBuyBld(s,d){if(brBld(s,d))return'You already own this building.';const c=Math.round(brBldV(s,d)*1.04),b=brMe(s);if(b.cash<c)return`You need ${peso(c)}: the price plus about 4% in taxes and fees.`;
 b.cash-=c;s.bld={...s.bld,[d]:'me'};s.deal=1;brDirty(s);return''}
function brandSellBld(s,d){if(!brBld(s,d))return'You do not own this building.';brMe(s).cash+=Math.round(brBldV(s,d)*.94);delete s.bld[d];brDirty(s);return''}
// The book value of one branch of kind k in district d, and moving that branch (with its book value) between brands.
function brBrBook(b,d,k){const u=b.u[d];if(!u)return 0;return u.bk*brCost(d,k)/((u.k*BR_K+u.s*BR_DX[d].st)||1)}
function brMove(s,from,to,d,k){const f=s.br.find(x=>x.id===from),t=s.br.find(x=>x.id===to),u=f.u[d],part=brBrBook(f,d,k),o=brNwOut(u,k);
 u[k]--;u.bk-=part;if(!u.k&&!u.s&&!u.f)delete f.u[d];const v=t.u[d]||(t.u[d]={k:0,s:0,f:0,bk:0,nw:0});v[k]++;v.bk+=part;v.nw=(v.nw||0)+o.nw;v.nc=(v.nc||0)+o.nc;return part}
// What moving a branch does to your profit before tax in a settled quarter, at today's prices (for the deal card).
const brMoveGain=(s,from,to,d,k)=>brandForecast(s,c=>brMove(c,from,to,d,k),'me').ebt-brandForecast(s,null,'me').ebt;
// What a branch earned its owner last quarter (its share of the district's result: a store counts 2.5 kiosks), and its
// price: two years (8 quarters) of that, at least 60% of its book value. Last quarter's result cannot be moved by a quick
// price change today. Boss Dante takes 20% less for a branch that lost money; Ms. Celine asks 30% more.
const brBrNet=(b,d,k)=>{const h=b.hist.at(-1)?.d[d],u=b.u[d];return(h?.net||0)*(k==='s'?2.5:1)/(h?.w||u.k+u.f+2.5*u.s||1)};
const brBrVal=(b,d,k)=>b.hist.at(-1)?.d[d]?Math.max(.6*brBrBook(b,d,k),8*brBrNet(b,d,k)):brBrBook(b,d,k)+BR_PRE[k];
function brAsk(s,rid,d,k){const b=s.br.find(x=>x.id===rid),lost=(b.hist.at(-1)?.d[d]?.net??0)<0;return Math.round(brBrVal(b,d,k)*(b.ai==='altura'?1.3:lost?.8:1)/1e4)*1e4}
// Make an offer for a rival's branch. {ok} when sold, {counter} when they name a price, else a message.
// One offer per branch a quarter; under 60% of the price offends them for two quarters; a counter stands for the quarter.
function brandOffer(s,rid,d,k,amt){const b=s.br.find(x=>x.id===rid),me=brMe(s),R=BR_RIVAL[rid],key=rid+d+k;amt=Math.round(+amt);
 if(!b||!b.u[d]?.[k])return{msg:'There is no branch to buy here.'};if(brUnits(b)<=1)return{msg:`${R.ceo} will not sell ${R.n}’s last branch.`};
 if((me.u[d]?.[k]||0)>=BR_MAXK[k])return{msg:`You already have ${BR_MAXK[k]} ${k==='s'?'stores':'kiosks'} here, the most allowed.`};
 if((s.bmad?.[rid]??-1)>s.t)return{msg:`${R.ceo} will not talk to you until ${brQName(s.bmad[rid])}.`};
 if((s.block?.[key]??-1)>s.t)return{msg:`${R.ceo} just bought this branch from you and will not sell it back until ${brQName(s.block[key])}.`};
 if(!(amt>0))return{msg:'Set an offer first.'};if(amt>me.cash)return{msg:`You need ${peso(amt)} in cash.`};
 const ask=brAsk(s,rid,d,k),ctr=s.bctr&&s.bctr.key===key&&s.bctr.t===s.t?s.bctr.amt:null;
 if(amt>=ask||ctr!=null&&amt>=ctr){me.cash-=amt;b.cash+=amt;brMove(s,rid,'me',d,k);s.deal=1;s.bctr=null;brDirty(s);return{ok:1,msg:`Deal! The ${k==='s'?'store':'kiosk'} in ${BR_DX[d].n} is yours, with its regulars.`}}
 if(s.boff?.[key]===s.t)return{msg:'You already made an offer for this branch this quarter. Try again next quarter.'};s.boff={...s.boff,[key]:s.t};
 if(amt>=ask*.85){s.bctr={key,amt:ask,t:s.t};return{counter:ask,msg:rid==='sulit'?`"${peso(ask)}, friend, and it is yours."`:`"${peso(ask)}. That is my price."`}}
 if(amt<ask*.6){s.bmad={...s.bmad,[rid]:s.t+2};return{msg:rid==='sulit'?'"You insult me, newbie." Boss Dante will not deal with you for two quarters.':'"Please." Ms. Celine will not take your calls for two quarters.'}}
 return{msg:rid==='sulit'?'"Too low, friend."':'"Altura is not a bargain bin."'}}
// Rivals' offers for one of your branches that made money last quarter: Boss Dante wants kiosks and bids 0.85 to 1.05 times
// its value; Ms. Celine prefers stores and bids 1.0 to 1.35 times. Asking 15% more works up to a ceiling you cannot see.
// A rival who buys a branch in your building pays you rent, so value it as if it had paid rent last quarter (the rent your building saved there).
const brBidG=(me,d,k)=>{const h=me.hist.at(-1)?.d[d],u=me.u[d],D=BR_DX[d],all=u.k*D.kr+u.s*D.sr;return brBrNet(me,d,k)-(h?.rsv||0)*(k==='s'?D.sr:D.kr)/(all||1)};
function brBidCands(s,rid){const me=brMe(s),last=me.hist.at(-1),out=[];if(brUnits(me)<2||!last)return out;
 for(const d in me.u){const u=me.u[d],net=(last.d[d]?.net??0)-(last.d[d]?.rsv||0);if(net<=0)continue;const k=(rid==='altura'?['s','k']:['k','s']).find(k=>u[k]&&brBidG(me,d,k)>0);if(k)out.push({d,k,net})}return out}
function brBidPick(s,rid){if(s.bidOf&&s.bidOf.t===s.t&&s.bidOf.r===rid)return s.bidOf;const me=brMe(s);
 let best=null;for(const x of brBidCands(s,rid))if(!best||x.net>best.net)best=x;
 if(!best)return null;const g=brBidG(me,best.d,best.k),v=Math.max(.6*brBrBook(me,best.d,best.k),8*g),f=rid==='sulit'?.85+.2*rnd(s):1+.35*rnd(s);
 return s.bidOf={t:s.t,r:rid,d:best.d,k:best.k,g,v,amt:Math.round(v*f/1e4)*1e4,max:v*(rid==='sulit'?1:1.3)*(1+.15*rnd(s))}}
function brBidEv(rid,id,who){const R=BR_RIVAL[rid];return{id,who,w:.8,cool:6,
 when:s=>s.t>=4&&brBidCands(s,rid).length>0,
 text:s=>{const b=brBidPick(s,rid);if(!b)return'';const w=b.k==='s'?'store':'kiosk';
  return`${rid==='sulit'?`"Let me take your ${w} in ${BR_DX[b.d].n} off your hands, friend."`:`"I would like your ${w} in ${BR_DX[b.d].n}."`} ${R.ceo} offers ${peso(b.amt)}: about ${Math.max(1,Math.round(b.amt/Math.max(1,b.g)))} quarters of the profit it brings you.`},
 opts:s=>{const b=brBidPick(s,rid);if(!b)return[{l:'Decline',good:1,fx:()=>'The offer lapsed.'},{l:'Ignore it',fx:()=>'The offer lapsed.'}];const fair=b.amt>=b.v,up=Math.round(b.amt*1.15/1e4)*1e4;
  const sell=a=>{const me=brMe(s),r=s.br.find(x=>x.id===rid);if(!me.u[b.d]?.[b.k])return'The branch is gone, so the offer lapsed.';brMove(s,'me',rid,b.d,b.k);s.block={...s.block,[rid+b.d+b.k]:s.t+4};me.cash+=a;r.cash-=a;if(r.cash<0){r.debt+=-r.cash;r.cash=0;r.pay=r.debt/12}s.bidOf=null;brDirty(s);return`Sold for ${peso(a)}. ${R.n} now runs that ${b.k==='s'?'store':'kiosk'}.`};
  return[{l:`Sell for ${peso(b.amt)}`,good:fair,fx:()=>sell(b.amt)},{l:`Ask for ${peso(up)}`,fx:()=>up<=b.max?sell(up):`"Then no deal." ${R.ceo} walks away.`},{l:'Decline',good:!fair,fx:()=>'You keep it.'}]},
 lesson:'Value a branch by the profit it brings: about two years of it is a fair price. Selling to a rival also hands them your customers there.'}}

/* ---------- deal numbers, by the quarter ---------- */
// now: cash paid today; back: cash back if you quit at once; q: profit in a settled quarter; lo/hi: first quarter and settled;
// res3: what you would get selling after 3 years. pay: quarters until the profit repays the cash (null past 10 years).
function brDeal(now,back,q,lo,hi,res3){const pay=q>0&&now/q<=40?Math.max(1,Math.ceil(now/q)):null;return{now,typ:q,lo,hi,pay,y3:12*q+res3-now,loss:Math.max(0,now-back)}}
// Open a kiosk or store in d: first quarter (slow start, launch costs) and settled quarter, break-even sales a day for the district.
function bDealOpen(s,d,k){const c=brCost(d,k),pre=BR_PRE[k],me=brMe(s),P=BR_PROD[s.prod],add=x=>brAdd(x.br[0],d,k),g=brGain(s,me,d,k),
  f1=brandForecast(s,add,'me',0).ebt-brandForecast(s,null,'me',0).ebt,x=brandForecast(s,add,'me').d[d],pr=P.price*me.price,vr=.08+(me.app?.04:0),
  mg=x.rev>0?pr*(1-vr)-x.cogs*pr/x.rev:pr*(1-vr),fixed=(x.rent+x.staff+x.dep+x.other-x.rev*vr)/BR_DAYS,dl=brDeal(c+pre,c*.2,g,f1,g,c*.2*.95**12);
 dl.be=mg>0?fixed/mg:Infinity;dl.cust=x.rev/pr/BR_DAYS;dl.unit=P.unit;return dl}
const bDealBranch=(s,rid,d,k,amt)=>{const bk=brBrBook(s.br.find(x=>x.id===rid),d,k),g=brMoveGain(s,rid,'me',d,k);return brDeal(amt,.2*bk,g,g,g,.2*bk*.95**12)};
function bDealBld(s,d){const v=brBldV(s,d),was=s.bld,q0=brandForecast(s,null,'me').ebt;s.bld={...was,[d]:'me'};const q=brandForecast(s,null,'me').ebt;s.bld=was;
 const dl=brDeal(Math.round(v*1.04),v*.94,q-q0,q-q0,q-q0,v*(1+BR_DX[d].g)**12*.94);dl.yld=(q-q0)*4/dl.now;return dl}

/* ---------- the quarter, week by week ---------- */
// 13 weeks. Payday weeks (a 15th or a month's end) are busier, December brings a Christmas rush, the April-May school break
// empties the U-Belt and fills MOA, rain in July-September keeps people in, and every week has a little luck. Each district's
// weeks are scaled to average exactly 1, so a quarter left alone earns exactly what the strategy forecast says.
const BR_WK=13,brDirty=s=>{if(s.wq)s.wq.dirty=1};
function brWeeks(s){const q=s.t%4,y=2027+Math.floor(s.t/4),pd=[];let off=0;for(let i=0;i<3;i++){const n=new Date(Date.UTC(y,q*3+i+1,0)).getUTCDate();pd.push(off+15,off+n);off+=n}
 return[...Array(BR_WK)].map((_,i)=>({w:i+1,pay:pd.some(x=>x>i*7&&x<=i*7+7)?1:0,xmas:q===3&&i>=9?1:0,sch:q===1&&i<9?1:0,rain:q===2&&rnd(s)<.4?1:0}))}
function brWkPat(s,D,wks){const raw=wks.map(x=>(x.pay?1.08:1)*(x.xmas?1.25:1)*(x.sch?(D.id==='ubelt'?.7:D.id==='moa'?1.15:1):1)*(x.rain?(D.id==='ceb'||D.id==='dvo'?.92:.85):1)*Math.exp(.04*rgauss(s))),m=sum(raw)/raw.length;return raw.map(v=>v/m)}
function brandQStart(s){if(s.wq)return s.wq;const wks=brWeeks(s),pat={};for(const D of BR_D)pat[D.id]=brWkPat(s,D,wks);return s.wq={w:0,wks,pat,acc:{},dirty:1}}
const BR_ACC=()=>({rev:0,cogs:0,rent:0,staff:0,other:0,roy:0,dep:0,ovh:0,mkt:0,int:0,rin:0,rsv:0,sold:0,pot:0,tg:0,pr:0,pq:0,d:{},wk:[],wr:[]});
// One week for every brand: sales follow the week's pattern, rent, crew and equipment wear are spread evenly, and cash
// moves now. Fees, launch costs, tax and loan principal settle at quarter end. Returns {w, d:{district: your cash}, net, rep?}.
function brandWeek(s){if(s.over||s.ev)return null;const q=brandQStart(s);if(q.w>=BR_WK)return null;
 if(q.dirty){const M=brMarket(s);q.base={};for(const b of s.br)q.base[b.id]=brPnL(s,b,M);q.dirty=0}
 const i=q.w++,e=1/BR_WK,out={w:q.w,d:{},net:0};
 for(const b of s.br){const r=q.base[b.id],a=q.acc[b.id]||(q.acc[b.id]=BR_ACC());let wn=0,wr=0;a.pot+=r.pot*e;
  for(const d in r.d){const x=r.d[d],f=q.pat[d][i]*e,y=a.d[d]||(a.d[d]={rev:0,cogs:0,rent:0,staff:0,other:0,roy:0,dep:0,sold:0,sh:0}),
    v={rev:x.rev*f,cogs:x.cogs*f,other:x.other*f,roy:x.roy*f,sold:x.sold*f,rent:x.rent*e,staff:x.staff*e,dep:x.dep*e};
   for(const k in v){y[k]+=v[k];a[k]+=v[k]}y.sh+=x.share*e;if(x.rsv)y.rsv=(y.rsv||0)+x.rsv*e;const bu=b.u[d];if(bu){bu.bk-=v.dep;y.w=(y.w||0)+(bu.k+bu.f+2.5*bu.s)*e}wr+=v.rev;const n=v.rev-v.cogs-v.other+v.roy-v.rent-v.staff;wn+=n;if(b.id==='me')out.d[d]=n}
  for(const k of['ovh','mkt','int','rin','rsv'])a[k]=(a[k]||0)+r[k]*e;a.tg=(a.tg||0)+(BR_Q[b.q].r+(b.wage?8:0))*e;a.pr=(a.pr||0)+b.price*e;a.pq=(a.pq||0)+(b.q==='prem'?1:0)*e;wn+=(r.rin-r.ovh-r.mkt-r.int)*e;b.cash+=wn;a.wk[i]=wn;a.wr[i]=wr;if(b.id==='me')out.net=wn}
 if(q.w>=BR_WK)out.rep=brandQEnd(s);return out}
// The whole quarter at once (bots, Skip, and the end of a quarter played week by week).
function brandQuarter(s){if(s.over||s.ev)return null;brandQStart(s);let o;while((o=brandWeek(s))&&!o.rep);return o?.rep||null}
const brQName=t=>`Q${t%4+1} ${2027+Math.floor(t/4)}`;
function brandQEnd(s){const q=s.wq,rep={t:s.t,notes:[],res:{},wks:q.wks};
 for(const b of s.br){const a=q.acc[b.id]||BR_ACC(),r={...a,d:{}};
  for(const d in a.d){const y=a.d[d];r.d[d]={...y,share:y.sh,net:y.rev-y.cogs-y.rent-y.staff-y.other+y.roy-y.dep}}
  r.fee=b.feeQ;r.wo=b.woQ;r.pen=b.penQ;r.ebitda=r.rev-r.cogs-r.rent-r.staff-r.other+r.roy-r.ovh-r.mkt+r.fee-r.pen+r.rin;
  r.ebt=r.ebitda-r.dep-r.int-r.wo;r.tax=Math.max(0,r.ebt-b.nol)*.25;r.ni=r.ebt-r.tax;const bx=r.rin+(r.rsv||0);r.bxn=bx-r.tax+Math.max(0,r.ebt-bx-b.nol)*.25;r.share=r.sold/(r.pot*BR_DAYS||1);rep.res[b.id]=r;
  const princ=Math.min(b.debt,b.pay);b.cash+=r.fee-r.pen-r.tax-princ;b.debt-=princ;if(b.debt<1){b.debt=0;b.pay=0}
  b.nol=r.ebt<0?b.nol-r.ebt:Math.max(0,b.nol-r.ebt);
  b.hist.push({rev:r.rev,ni:r.ni,nv:r.ni+r.pen*.75-r.bxn,pr:r.pr,pq:r.pq,ebt:r.ebt,ebitda:r.ebitda,share:r.share,d:Object.fromEntries(Object.entries(r.d).map(([k,x])=>{const u=b.u[k];return[k,{net:x.net,rev:x.rev,share:x.share,w:x.w||(u?u.k+u.f+2.5*u.s:1),rsv:x.rsv||0}]}))});
  b.feeQ=0;b.woQ=0;b.penQ=0;for(const d in b.u){const u=b.u[d];u.nw=u.nc||0;u.nc=0}
  const tg=50+(q.acc[b.id]?a.tg:BR_Q[b.q].r+(b.wage?8:0))-(brFr(b)>brUnits(b)/2?6:0);b.rep=clamp(b.rep+(tg-b.rep)*.2,0,100)}
 s.wq=null;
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
let BBUSY=0,BPREV={},BM=null;const BPICK={prod:'chicken',fund:'boot',name:''};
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

function bPlay(){const s=S.brand;if(!s.v9){if(s.cdone>=6)s.cdone++;s.v9=1}
 app.innerHTML=`<div class=hud id=bhud></div><div id=coach class=coach hidden></div><div id=bplaces class=tplaces role=group aria-label="Your districts"></div><div id=bworld></div><p class=tdcap>Small map: each district in the colour of the brand that leads it, grey where no one sells yet. Tap it to go there.</p><div class=tact><div id=bday></div><div class=row id=bact></div></div>
<details class=more><summary>All districts and who leads them</summary><div id=blist></div></details>`;
 makeWorld(brandMap(s),{host:$('#bworld'),player:S.look||LOOK0,npcs:bNpcs(s),label:'The metro map: eight districts, your head office and the bank. Walk into a building to go in. Tap a district in the bar above, or on the small map, to go straight there.',onEnter:bEnter,mini:bMini});$('#world').classList.add('inset');
 bSync();
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b||BBUSY)return;const k=b.dataset.k;
  if(k==='coach')COACH?.go(s);if(k==='play')bPlayQuarter();if(k==='strat')bStrat().then(bSync);if(k==='bank')bBank().then(bSync);if(k==='dist')bDist(b.dataset.d).then(bSync);if(k==='props')bProps().then(bSync);if(k==='go')bGo(b.dataset.d);
  if(BM){if(k==='pause'){BM.pause=!BM.pause;bAct()}if(k==='nwk')BM.step=1;if(k==='skip')BM.skip=1}};
 if(s.ev)later(bEvent,700)}
// Minimap colours and fast travel: a district in its leader's colour, grey before anyone sells there.
const bMini=o=>BR_DX[o.id]?bLead(S.brand,o.id)||'#c9c9c9':o.id==='hq'?'#fff8e0':o.id==='bank'?'#ffd84a':null;
function bGo(d){const w=self.WORLD,o=w&&w.map.objs.find(o=>o.id===d);if(o&&o.door&&!w.busy&&!w.inside)w.travel(o.tx+o.door[0],o.ty+o.door[1])}
const bGrpTag=d=>{const G=BR_GRP[brGrp(d)];return`<span class=stag style="--c:${G.c}"><i></i>${G.n}</span>`};
// The bar of your districts: branches, your buildings and this quarter's cash so far. Tap one to go there.
function bPlaces(){const s=S.brand,el=$('#bplaces');if(!el)return;const me=brMe(s),a=s.wq?.w&&s.wq.acc.me,ds=BR_D.filter(D=>bUnits(me.u[D.id])||brBld(s,D.id)),key=ds.map(D=>D.id+bUnits(me.u[D.id])+brBld(s,D.id)).join();
 if(ds.length&&el.dataset.key===key){for(const D of ds){const x=a&&a.d[D.id],v=x?x.rev-x.cogs-x.rent-x.staff-x.other+x.roy:null,e=el.querySelector(`[data-d=${D.id}] small`);if(e)e.textContent=[bUnits(me.u[D.id]),brBld(s,D.id)?'your building':''].filter(Boolean).join(' · ')+(v!=null?' · '+signed(v):'')}return}el.dataset.key=key;
 const fa=el.contains(document.activeElement)&&document.activeElement,fs=fa&&(fa.dataset.d?`[data-d="${fa.dataset.d}"]`:`[data-k="${fa.dataset.k}"]`);
 el.innerHTML=(ds.map(D=>{const x=a&&a.d[D.id],v=x?x.rev-x.cogs-x.rent-x.staff-x.other+x.roy:null;
  return`<button class=chip data-k=go data-d=${D.id} style="--c:${BR_GRP[brGrp(D.id)].c}" aria-label="Go to ${D.n}"><span><i></i>${D.n}</span><small>${[bUnits(me.u[D.id]),brBld(s,D.id)?'your building':''].filter(Boolean).join(' · ')}${v!=null?' · '+signed(v):''}</small></button>`}).join('')||'<span class=small>Your districts show up here. Tap one to go straight there.</span>')
 +'<button class=chip data-k=props><span>All districts</span><small>yours · rivals · buildings</small></button>';if(fs)el.querySelector(fs)?.focus({preventScroll:true})}

/* ---------- the quarter, week by week ---------- */
const bWkMon=(s,t,i)=>PH.MONTHS[(t%4)*3+Math.min(2,Math.floor(i*7/30.4))];
const bWkWhy=x=>x.xmas?'Christmas rush':x.sch?'School break: U-Belt quiet, MOA busy':x.rain?'Rain: fewer walk-ins':x.pay?'Payday week':'Ordinary week';
// A strip of the quarter's 13 weeks: bars are your sales, blue bars rainy weeks, a gold dot a payday week, shaded cells the Christmas rush or school break.
function bStrip(wks,vs,w,note){const mx=Math.max(1,...vs.filter(x=>x!=null));
 return`<div class=tday style="--n:${wks.length}" aria-hidden=true>${wks.map((x,i)=>`<span class="dc${x.xmas||x.sch?' we':''}${x.pay?' pay':''}${vs[i]!=null&&x.rain?' rain':''}${i===w-1?' now':''}"><i style="height:${vs[i]==null?0:Math.max(6,vs[i]/mx*100)}%"></i></span>`).join('')}</div>${note?`<p class=tdcap>${note}</p>`:''}`}
function bDayUI(){const s=S.brand,el=$('#bday');if(!el)return;const q=s.wq,me=brMe(s);
 if(!q?.w){el.innerHTML=`<p class=tdcap><b>${brQName(s.t)}: 13 weeks</b> · ${['paydays every mid-month and month-end','April and May school break: U-Belt quiet, MOA busy','rainy season: some slow weeks','Christmas rush in December'][s.t%4]}</p>`;return}
 const a=q.acc.me,x=q.wks[q.w-1],vs=q.wks.map((_,i)=>i<q.w?a.wr[i]||0:null),net=sum(a.wk.filter(v=>v!=null));
 el.innerHTML=bStrip(q.wks,vs,q.w,`Quarter so far <b class=${tCls(net)}>${signed(net)}</b> · cash <b>${peso(me.cash)}</b> · <b>Week ${q.w} · ${bWkMon(s,s.t,q.w-1)}</b> · ${bWkWhy(x)}`)}
const bRepStrip=rep=>{const vs=rep.res.me.wr,bi=vs.indexOf(Math.max(...vs)),rn=rep.wks.filter(x=>x.rain).length;
 return bStrip(rep.wks,vs,0,`Best week: week ${bi+1} (${bWkWhy(rep.wks[bi]).toLowerCase()}), ${pesoK(vs[bi])} in sales · ${rn} rainy week${rn===1?'':'s'}`)};
function bAct(){const el=$('#bact'),s=S.brand;if(!el||!s)return;const fk=el.contains(document.activeElement)&&document.activeElement.dataset.k;
 el.innerHTML=BM?`<button class=pri data-k=pause aria-pressed=${!!BM.pause}>${BM.pause?'Play':'Pause'}</button><button data-k=nwk ${BM.pause?'':'disabled'}>Next week</button><button data-k=skip>Skip to end</button>`
  :`<button class=pri data-k=play>${s.wq?.w?'Continue the quarter':'Play quarter'}</button><button data-k=strat>Strategy</button><button data-k=bank>Bank</button>`;
 if(fk)(el.querySelector(`[data-k=${fk}]`)||el.querySelector(`[data-k=${fk==='play'?'pause':'play'}]`))?.focus({preventScroll:true});coach(BRAND_STEPS,s)}
// Weeks tick by on their own. Opening a sheet or walking into a building holds the clock; Pause stops it, Next week steps it.
async function bPlayQuarter(){const s=S.brand,w=self.WORLD;if(BBUSY||BM||!s||s.over||!w)return;if(s.ev)return bEvent();
 BM={pause:0,step:0,skip:0};bAct();$('#bworld')?.scrollIntoView({block:'center',behavior:reduced?'auto':'smooth'});let rep=null;
 while(!rep){if(self.WORLD!==w||S.brand!==s){BM=null;bSync();return}
  if(w.busy||w.inside||BM.pause&&!BM.step&&!BM.skip){await tWait(100);continue}
  if(BM.skip){rep=brandQuarter(s);break}
  BM.step=0;const o=brandWeek(s);if(!o)break;bWeekShow(s,w,o);if(o.rep){rep=o.rep;break}
  await tWait(reduced?400:700)}
 BM=null;w.banner=null;w.rain=0;w.rush=1;save();if(!rep)return bSync();
 BBUSY=1;bSync();snd(rep.res.me.ni>=0?'good':'bad');await bReport(rep);if(self.WORLD!==w){BBUSY=0;return}if(s.ev&&!s.over)await bEvent();BBUSY=0;bSync();if(s.over)go({v:'brand'})}
function bWeekShow(s,w,o){const q=s.wq||o.rep,x=q.wks[o.w-1];
 w.rain=x.rain;w.rush=x.xmas||x.pay?3:x.sch?2:1;w.banner=`Q${(s.wq?s.t:o.rep.t)%4+1} WEEK ${o.w}${x.xmas?' XMAS':x.pay?' PAYDAY':x.rain?' RAIN':''}`;
 for(const d in o.d){const b=w.map.objs.find(b=>b.id===d);if(b&&Math.round(o.d[d]))w.pop(b.tx+Math.floor(b.w/2),b.ty,pesoK(o.d[d]),o.d[d]>=0?'#7dff9a':'#ff8a8a')}
 if(x.pay&&Object.keys(o.d).length)snd('coin');save();bHud();bPlaces();bDayUI()}

/* ---------- properties ---------- */
function bProps(tab='mine'){const s=S.brand,me=brMe(s),T={mine:'Mine',all:'Districts',riv:'Rivals',grp:'Groups'};
 const row=(d,mid)=>`<div class=trow><span>${BR_DX[d].n}<small>${bGrpTag(d)}</small></span><span>${mid}</span><button data-k=go data-d=${d}>Go</button></div>`;
 const body=()=>{let h=`<small>Properties</small><h3>${T[tab]}</h3><div class=ptabs>${Object.entries(T).map(([k,n])=>`<button data-k=tab data-v=${k} aria-pressed=${tab===k}>${n}</button>`).join('')}</div>`;
  if(tab==='mine')h+=BR_D.filter(D=>bUnits(me.u[D.id])||brBld(s,D.id)).map(D=>{const x=me.hist.at(-1)?.d[D.id];return row(D.id,`${bUnits(me.u[D.id])||'no branch'}${brBld(s,D.id)?' · your building':''}<small>${x?`last quarter <b class=${tCls(x.net)}>${peso(x.net)}</b>`:'new this quarter'}</small>`)}).join('')||'<p class=small>Nothing yet. Open a kiosk in a busy district to start: see Districts.</p>';
  if(tab==='all')h+='<p class=small>Busiest first, with each brand’s share of buyers last quarter.</p>'+[...BR_D].sort((a,b)=>b.D-a.D).map(D=>row(D.id,`${s.br.map(b=>`<i class=bdot style="background:${b.col}"></i> ${Math.round((b.hist.at(-1)?.d[D.id]?.share||0)*100)}%`).join(' ')}<small>kiosk ${pesoK(brCost(D.id,'k'))} · building ${pesoK(brBldV(s,D.id))}${brBld(s,D.id)?' (yours)':''}</small>`)).join('');
  if(tab==='riv')h+='<p class=small>Buy a rival’s kiosk or store with its customers, or buy the building so the rival pays you rent.</p>'+(s.br.slice(1).flatMap(b=>BR_D.filter(D=>b.u[D.id]&&(b.u[D.id].k||b.u[D.id].s)).map(D=>{const u=b.u[D.id],k=u.s?'s':'k';return row(D.id,`${esc(b.n)}: ${bUnits({k:u.k,s:u.s,f:0})}<small>${brBld(s,D.id)?'pays you rent · ':''}a ${k==='s'?'store':'kiosk'} for about ${pesoK(brAsk(s,b.id,D.id,k))}</small>`)})).join('')||'<p class=small>Your rivals have no branches right now.</p>');
  if(tab==='grp')h+='<p class=small>Own the building in every district of a group: your branches there pull more buyers and pay 5% less for ingredients, and rivals there pay you 1.5 times the rent.</p>'+Object.values(BR_GRP).map(G=>{const n=G.ds.filter(d=>brBld(s,d)).length;
   return`<div class=trow><span><span class=stag style="--c:${G.c}"><i></i>${G.n}</span><small>${G.ds.map(d=>BR_DX[d].n+': '+(brBld(s,d)?'yours':pesoK(brBldV(s,d)))).join(' · ')}</small></span><span><b>${n} of ${G.ds.length}</b>${n===G.ds.length?'<small>Group set!</small>':''}</span><span></span></div>`}).join('');
  return h};
 return tSheet(body,(k,b,rr,close)=>{if(k==='tab'){tab=b.dataset.v;snd('tap');rr()}if(k==='go'){close();bGo(b.dataset.d)}})}
function bEnter(o,w){const f=o.id==='hq'?bStrat:o.id==='bank'?bBank:BR_DX[o.id]?()=>bDist(o.id):null;
 if(f)return f().then(()=>{w.exit();bSync()});w.say('','Closed today.').then(()=>w.exit())}

function bSync(){const s=S.brand,w=self.WORLD;if(!s||!w||!$('#bworld'))return;let ch=0;
 for(const o of w.map.objs)if(BR_DX[o.id]){const c=bLead(s,o.id);if(c!==o.opt.signbg){o.opt={...o.opt,signbg:c};ch=1}}
 if(ch)w.rebuild();bCrowd(s,w);bHud();bList();bPlaces();bDayUI();bAct()}
// The coach's deal goal points at the busiest district where a rival has a kiosk.
const bRivalPick=s=>{let best=null;for(const b of s.br.slice(1))for(const D of BR_D)if(b.u[D.id]?.k&&(!best||D.D>BR_DX[best.d].D))best={id:b.id,d:D.id};return best};
// Buyers walk into each district in its brands' colours: count the shirts to see who is winning there. Rain in Q3.
const bRival=(s,ai)=>s.br.find(b=>b.ai===ai);
const BRAND_STEPS=[
 {t:'Open your first branch',d:()=>'Quezon City has lots of buyers and fair rent. Follow the yellow arrow to QC, or tap the button, and open a kiosk.',done:s=>brUnits(brMe(s))>0||s.t>0,at:()=>'qc',btn:()=>'Go to Quezon City',go:()=>bDist('qc').then(bSync)},
 {t:'Set your strategy',d:()=>'At head office (HQ) choose your price, quality and marketing. The forecast shows next quarter.',done:s=>!!s.hqSeen||s.t>0,at:()=>'hq',btn:()=>'Open strategy',go:()=>bStrat().then(bSync)},
 {t:'Play the quarter',d:()=>'Weeks tick by on the map: shirts in your colour are buying from you. Pause any time, then walk into HQ to change prices or into a district to open a branch.',done:s=>s.t>0,end:1,btn:()=>BM?'':'Play quarter',go:()=>bPlayQuarter()},
 {goal:1,t:'Make a profitable quarter',d:()=>'Price close to your rivals and keep marketing steady while branches find their customers.',done:s=>brMe(s).hist.some(h=>h.ni>0)},
 {goal:1,t:'Open in three districts',d:()=>'More districts means more buyers, but each branch needs time to earn back its setup.',done:s=>Object.values(brMe(s).u).filter(u=>u.k+u.s+u.f).length>=3,prog:s=>[Object.values(brMe(s).u).filter(u=>u.k+u.s+u.f).length,3]},
 {goal:1,t:'Lead a district',d:()=>'Win the most buyers in one district. Its sign turns your colour.',done:s=>BR_D.some(D=>bLead(s,D.id)===brMe(s).col)},
 {goal:1,t:'Make a deal with a rival',d:s=>{const r=bRivalPick(s);return`${r?`${BR_RIVAL[r.id].ceo} has a kiosk in ${BR_DX[r.d].n}. `:''}Buy a rival’s branch with its customers, or buy a district’s building so rivals pay you rent. See deal shows what you gain or lose.`},
  done:s=>!!s.deal,skip:s=>s.t>=12,at:s=>bRivalPick(s)?.d,btn:s=>{const r=bRivalPick(s);return r?`Go to ${BR_DX[r.d].n}`:''},go:s=>{const r=bRivalPick(s);if(r)bDist(r.d).then(bSync)}},
 {goal:1,t:'Grow bigger than Sulit Foods',d:s=>`Your company is worth ${pesoK(brScore(s,brMe(s)))}; Sulit is worth ${pesoK(brScore(s,bRival(s,'sulit')))}.`,done:s=>brScore(s,brMe(s))>brScore(s,bRival(s,'sulit')),prog:s=>[brScore(s,brMe(s)),brScore(s,bRival(s,'sulit'))]},
 {goal:1,t:'Grow bigger than Altura Brands',d:s=>`Your company is worth ${pesoK(brScore(s,brMe(s)))}; Altura is worth ${pesoK(brScore(s,bRival(s,'altura')))}.`,done:s=>brScore(s,brMe(s))>brScore(s,bRival(s,'altura')),prog:s=>[brScore(s,brMe(s)),brScore(s,bRival(s,'altura'))]}];
function bCrowd(s,w){w.crowd(BR_D.map(D=>{const cols=[];for(const b of s.br){const x=b.hist.at(-1)?.d[D.id]?.share||0;for(let i=0;i<Math.round(x*24);i++)cols.push(b.col)}while(cols.length<12)cols.push(['#9aa0ad','#c9c4b8','#7f8796'][cols.length%3]);return{id:D.id,w:D.D/500,cols,mine:bUnits(brMe(s).u[D.id])?1:0,mcol:brMe(s).col}}));if(!BM)w.rain=0}
const bGrow=el=>requestAnimationFrame(()=>requestAnimationFrame(()=>el.querySelectorAll('[data-w]').forEach(i=>{i.style.width=i.dataset.w+'%'})));
function bHud(){const s=S.brand,el=$('#bhud');if(!el)return;const me=brMe(s),last=me.hist.at(-1),v=s.br.map(b=>brScore(s,b)),mx=Math.max(...v,1);
 el.innerHTML=`<div class=stat><small>Quarter ${Math.min(s.t+1,BR_T)} of ${BR_T}</small><b>${brQName(s.t)}</b></div><div class=stat><small>Cash</small><b id=bcash>${peso(me.cash)}</b></div><div class=stat><small>Debt</small><b>${peso(me.debt)}</b></div>
<div class=stat><small>Last quarter’s profit</small><b class="${last?tCls(last.ni):''}">${last?peso(last.ni):'—'}</b></div><div class=stat><small>Reputation</small><b>${Math.round(me.rep)}</b></div>
<div class=bvals role=list aria-label="Value: your stake against each rival">${s.br.map((b,i)=>{const w=v[i]/mx*100,p=BPREV['v'+i]??w;BPREV['v'+i]=w;return`<div role=listitem><small>${i?esc(b.n):`You: ${me.own<1?Math.round(me.own*100)+'% of ':''}${esc(me.n)}`}</small><span><i style="width:${p}%;background:${b.col}" data-w=${w}></i></span><b>${pesoK(v[i])}</b></div>`}).join('')}</div>`;bGrow(el)}
function bList(){const s=S.brand,el=$('#blist');if(!el)return;const me=brMe(s);
 el.innerHTML=`<h3>Districts</h3><p class=small>${s.br.map((b,i)=>`<i class=bdot style="background:${b.col}"></i> ${i?esc(b.n):'You'}`).join(' · ')}. Bars show last quarter’s share of buyers; a full bar is half of them.</p>`+BR_D.map(D=>{const x=me.hist.at(-1)?.d[D.id];
  return`<div class="trow brow"><span>${D.n}<small>${bUnits(me.u[D.id])||'No branch yet'}</small></span><span class=bsh>${s.br.map((b,i)=>{const w=Math.min(100,(b.hist.at(-1)?.d[D.id]?.share||0)*200),p=BPREV[D.id+i]??w;BPREV[D.id+i]=w;return`<i style="width:${p}%;background:${b.col}" data-w=${w}></i>`}).join('')}</span><span class=stp>${x?`<b class=${tCls(x.net)}>${pesoK(x.net)}</b>`:''}<button data-k=dist data-d=${D.id}>Open</button></span></div>`}).join('');bGrow(el)}

function bDist(d){const s=S.brand,D=BR_DX[d],me=brMe(s),P=BR_PROD[s.prod];let msg='',conf='',calc=null,buy=null,offer=null;const lvl=(v,a,b)=>v>=b?'high':v>=a?'medium':'low';
 const head=()=>`<small>District · ${bGrpTag(d)}</small><h3>${D.n}</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}`;
 const QD={per:'quarter',rng:'from the first quarter to settled'};
 // calculator: what opening a kiosk or store here would gain or lose
 const calcV=()=>{const k=calc,dl=bDealOpen(s,d,k),c=brCost(d,k),busy=(s.opens||0)>=2,lim=(me.u[d]?.[k]||0)>=BR_MAXK[k];
  return head()+`<h4>Open a ${k==='s'?'store':'kiosk'} here</h4><p class=small>${peso(c)} to set up and about ${peso(BR_PRE[k])} of launch costs this quarter. It sells slowly at first while people discover it.</p>${tDealCard(dl,{...QD,inc:'Profit in a settled quarter'})}
<div class=foot><button class=pri data-k=open data-v=${k} ${lim||busy||me.cash<c?'disabled':''}>${lim?'At the limit':busy?'2 launches done this quarter':me.cash<c?`You need ${pesoK(c-me.cash)} more`:`Open it · ${pesoK(c)}`}</button><button data-k=back>Back</button></div>`};
 // buying a rival's branch: offer slider and the deal card at that price
 const buyV=()=>{const[rid,k]=buy,b=s.br.find(x=>x.id===rid),R=BR_RIVAL[rid],ask=brAsk(s,rid,d,k),mad=(s.bmad?.[rid]??-1)>s.t,key=rid+d+k,ctr=s.bctr&&s.bctr.key===key&&s.bctr.t===s.t?s.bctr.amt:null,w=k==='s'?'store':'kiosk';if(offer==null)offer=Math.ceil(ask*.85/1e4)*1e4;
  return head()+`<h4>Buy ${esc(b.n)}’s ${w} here</h4><p class=small>${R.ceo} asks about ${peso(ask)}: two years of what it earned last quarter. ${rid==='altura'?'Ms. Celine adds 30%.':'Boss Dante takes 20% less for a branch that lost money.'} Offer within 15% and you will hear a price; offer under 60% and ${R.ceo} will not talk to you for two quarters.</p>
${mad?`<p class=tmsg>${R.ceo} will not deal with you right now.</p><div class=foot><button data-k=back>Back</button></div>`:`<label class=tlab><span>Your offer: <b id=bov>${peso(offer)}</b></span><input type=range min=${Math.round(ask*.5/1e4)*1e4} max=${Math.round(ask*1.1/1e4)*1e4} step=10000 value=${offer} data-k=ov></label><div id=bdeal>${tDealCard(bDealBranch(s,rid,d,k,offer),{...QD,inc:'Added profit a quarter'})}</div><div class=foot><button class=pri data-k=offer ${me.cash<offer?'disabled':''}>Offer ${pesoK(offer)}</button>${ctr?`<button data-k=ctr ${me.cash<ctr?'disabled':''}>Pay their price · ${pesoK(ctr)}</button>`:''}<button data-k=back>Back</button></div>`}`};
 // the district's building: buy it to stop paying rent here and collect rivals' rent
 const bldV=()=>{const G=BR_GRP[brGrp(d)],n=G.ds.filter(x=>brBld(s,x)).length,set=brSetD(s,d);
  if(brBld(s,d)){const rin=sum(s.br.slice(1).map(b=>{const u=b.u[d];return u?(u.k*D.kr+u.s*D.sr)*3*s.rentM:0}))*(set?1.5:1);
   return`<h4>Your building</h4><p>Your branches here pay no rent${rin?`, and rivals pay you <b>${peso(rin)}</b> a quarter${set?' (group set: 1.5 times the rent)':''}`:''}. It is worth about ${peso(brBldV(s,d))}. ${G.n}: you own ${n} of ${G.ds.length} buildings.</p><div class=row><button data-k=sbld>${conf==='sbld'?'Tap again to sell':`Sell the building (${pesoK(brBldV(s,d)*.94)})`}</button></div>`}
  const dl=bDealBld(s,d);return`<h4>Buy the building</h4><p class=small>${peso(dl.now)} with taxes and fees. Your branches here stop paying rent, and rivals’ branches pay their rent to you. ${G.n}: you own ${n} of ${G.ds.length}; own all of them for the group bonus.</p>${tDealCard(dl,{per:'quarter',inc:'Rent saved and earned a quarter',yl:'Rent saved and earned',yn:`Buildings here usually gain about ${Math.round(((1+D.g)**4-1)*100)}% a year.`})}<div class=row><button data-k=bbld ${me.cash<dl.now?'disabled':''}>${me.cash<dl.now?`You need ${pesoK(dl.now-me.cash)} more`:`Buy the building · ${pesoK(dl.now)}`}</button></div>`};
 const body=()=>{if(buy&&!s.br.find(x=>x.id===buy[0]).u[d]?.[buy[1]])buy=null;if(calc)return calcV();if(buy)return buyV();const u=me.u[d]||{k:0,s:0,f:0},pot=brMarket(s)[d].pot,last=me.hist.at(-1)?.d[d],a=s.wq?.w&&s.wq.acc.me?.d[d],av=a?a.rev-a.cogs-a.rent-a.staff-a.other+a.roy:0;
  const opn=k=>{const g=brGain(s,me,d,k);return`<div class=trow><span>Open a ${k==='s'?'store':'kiosk'}<small>${k==='s'?`Seats customers and sells about 3× a kiosk. ${BR_STAFF.s} crew, rent ${peso(D.sr*s.rentM)} a month.`:`${BR_STAFF.k} crew, rent ${peso(D.kr*s.rentM)} a month.`} Once running: <b class="${tCls(g)} nw">${g>=0?'+':''}${peso(g)}</b> a quarter.</small></span><span>${peso(brCost(d,k))}</span><button data-k=calc data-v=${k}>See deal</button></div>`};
  const riv=s.br.slice(1).filter(b=>b.u[d]&&(b.u[d].k||b.u[d].s));
  return head()+`<p>About ${Math.round(pot).toLocaleString('en')} people a day might buy ${P.n.toLowerCase()} here. Income ${lvl(D.inc,1,1.3)}, price sensitivity ${lvl(D.sens,1.5,2.5)}, crew cost ${peso(D.w*s.wageM)} a month each.</p>
<h4>Who is here</h4>${s.br.map(b=>{const sh=b.hist.at(-1)?.d[d]?.share;return`<div class=trow><span><i class=bdot style="background:${b.col}"></i> ${b.id==='me'?'You':esc(b.n)}<small>${BR_Q[b.q].n}, ${peso(P.price*b.price)}</small></span><span>${bUnits(b.u[d])||'none'}</span><b>${sh?(sh*100).toFixed(0)+'% of buyers':''}</b></div>`}).join('')}
${a?`<h4>This quarter so far</h4><div class=trow><span>Sales ${peso(a.rev)}<small>${s.wq.w} of ${BR_WK} weeks, after rent, crew and ingredients</small></span><span></span><b class=${tCls(av)}>${peso(av)}</b></div>`:''}
${last?`<h4>Your result here last quarter</h4><div class=trow><span>Sales ${peso(last.rev)}<small>after rent, crew, ingredients and wear on equipment</small></span><span></span><b class=${tCls(last.net)}>${peso(last.net)}</b></div>`:''}
<h4>Grow</h4>${opn('k')}${opn('s')}
<div class=trow><span>Franchise a kiosk here<small>The franchisee pays for the kiosk. You keep about ₱300,000 of the ₱800,000 package, plus 6% of its sales. Needs 4 branches of your own, reputation 55 and two profitable quarters.</small></span><span>${u.f} now</span><button data-k=fran ${brFranOk(s)&&!s.fopen&&u.f<BR_MAXK.f?'':'disabled'}>Franchise</button></div>
${riv.length?`<h4>Buy from a rival</h4>${riv.map(b=>['k','s'].filter(k=>b.u[d][k]).map(k=>`<div class=trow><span>${esc(b.n)}’s ${k==='s'?'store':'kiosk'}<small>${BR_RIVAL[b.id].ceo} asks about ${peso(brAsk(s,b.id,d,k))}.</small></span><span></span><button data-k=buy data-v=${b.id}:${k}>See deal</button></div>`).join('')).join('')}`:''}
${bldV()}
${u.k||u.s||u.f?`<h4>Shrink</h4><div class=row>${u.k?`<button data-k=shut data-v=k>${conf==='k'?'Tap again to close a kiosk':'Close a kiosk'}</button>`:''}${u.s?`<button data-k=shut data-v=s>${conf==='s'?'Tap again to close a store':'Close a store'}</button>`:''}${u.f?'<button data-k=shut data-v=f>End a franchise</button>':''}</div><p class=small>Closing recovers 20% of the equipment’s value${brBld(s,d)?'':' and costs a month of rent'}.</p>`:''}`};
 return tSheet(body,(k,b,rr)=>{const v=b.dataset.v,was=conf;conf='';
  if(k==='input'){if(b.dataset.k==='ov'&&buy){offer=+b.value;$('#bov').textContent=peso(offer);$('#bdeal').innerHTML=tDealCard(bDealBranch(s,buy[0],d,buy[1],offer),{...QD,inc:'Added profit a quarter'});const o=document.querySelector('.tsh [data-k=offer]');if(o){o.textContent='Offer '+pesoK(offer);o.disabled=me.cash<offer}}return}
  if(k==='ov')return;
  if(k==='calc'){calc=v;msg=''}
  else if(k==='buy'){buy=v.split(':');offer=null;msg=''}
  else if(k==='back'){calc=buy=null;msg=''}
  else if(k==='open'){const m=brandOpen(s,d,v);msg=m||`Opened a ${v==='s'?'store':'kiosk'}. It sells slowly in its first quarter while people discover it.`;if(!m)calc=null;snd(m?'bad':'build')}
  else if(k==='offer'||k==='ctr'){const x=brandOffer(s,buy[0],d,buy[1],k==='ctr'?s.bctr.amt:offer);msg=x.msg;if(x.ok){buy=null;snd('build')}else snd(x.counter?'tap':'bad')}
  else if(k==='bbld'){const m=brandBuyBld(s,d);msg=m||'The building is yours: your branches here stop paying rent, and rivals pay theirs to you.';snd(m?'bad':'build')}
  else if(k==='sbld'){if(was==='sbld'){brandSellBld(s,d);msg='Building sold.';snd('tap')}else conf='sbld'}
  else if(k==='fran'){const m=brandFranchise(s,d);msg=m||'A franchisee signed up. Their kiosk opens this quarter.';snd(m?'bad':'good')}
  else if(k==='shut'){if(v!=='f'&&was!==v){conf=v;return rr()}brandClose(s,d,v);msg=v==='f'?'Franchise ended.':`Closed a ${v==='s'?'store':'kiosk'}.`;snd('tap')}
  save();rr();bHud();bPlaces()})}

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

function bReport(rep){const s=S.brand,r=rep.res.me,me=brMe(s),h=me.hist,sh=h.at(-1).share,sh0=h.at(-2)?.share,row=(a,b,v,c)=>`<div class=trow><span>${a}${b?`<small>${b}</small>`:''}</span><span></span><b class=${c??tCls(v)}>${peso(v)}</b></div>`;
 return tSheet(()=>`<small>${brQName(rep.t)}</small><h3>Quarter report</h3>${rep.wks&&r.wr?.length?bRepStrip(rep):''}<div class=hl><span>Quarter profit</span><b class=${tCls(r.ni)}>${signed(r.ni)}</b><small>Your share of buyers ${(sh*100).toFixed(1)}%${sh0!=null?`, ${sh>=sh0?'up':'down'} from ${(sh0*100).toFixed(1)}%`:''}</small></div>
${row('Revenue',r.sold?`about ${Math.round(r.sold/BR_DAYS).toLocaleString('en')} ${BR_PROD[s.prod].unit} a day`:'no branches open yet',r.rev,'')}${row('Ingredients and packaging','',-r.cogs)}${row('Rent','',-r.rent)}${row('Crew wages and training','',-r.staff)}${row('Supplies, power and fees','',-r.other)}
${r.roy+r.fee?row('Franchise fees and royalties','',r.roy+r.fee):''}${r.rin?row('Rent from rivals in your buildings','',r.rin):''}${r.ovh?row('Head office','',-r.ovh):''}${r.mkt?row('Marketing','',-r.mkt):''}${r.pen?row('Launches and one-off costs','',-r.pen):''}${r.int?row('Interest','',-r.int):''}${r.dep?row('Wear on equipment (depreciation)','',-r.dep):''}${r.wo?row('Closed branches written off','',-r.wo):''}${r.tax?row('Corporate income tax, 25%','',-r.tax):''}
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
