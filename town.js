/* Money Town: Town Tycoon. Logic first (pure, no DOM), then the UI at the bottom. */

/* ---------- places ---------- */
const TOWN_PLACES={
 manila:{n:'Metro Manila barangay',d:'Dense and busy, with offices, a hospital and a big palengke. High rent and wages, high spending.',wage:755,target:150000,rent:[6000,35000],buy:[3e6,12e6],k:1,res:900,pm:1,cm:1,living:10000,typh:1},
 prov:{n:'Province town',d:'Rice fields, a town hall and a school. Cheap land and wages, but people spend less.',wage:560,target:70000,rent:[2000,12000],buy:[8e5,4e6],k:.66,res:760,pm:.85,cm:.8,living:7000,typh:1},
 beach:{n:'Beach town',d:'Tourists pack the beach in summer and December, then vanish in the rainy months. Typhoons hit harder.',wage:540,target:75000,rent:[4000,22000],buy:[2e6,8e6],k:.55,res:480,pm:1.05,cm:.95,living:8000,typh:1.7}};
const TOWN_STARTS={
 save:{n:'Your savings',d:'₱150,000 you saved from years of work abroad.',cash:150000},
 inherit:{n:'An inheritance',d:'₱500,000 from Lola. The whole family is watching, so the goal is 30% higher.',cash:500000,tm:1.3},
 loan:{n:'Borrowed start',d:'₱50,000 of your own plus a ₱100,000 microfinance loan at 2.5% a month, paid over 2 years.',cash:50000,loan:100000}};

/* ---------- streets: the four corners of the map, like the colour sets on a Monopoly board ---------- */
// Own the land of every lot on a street and your shops there get 15% more customers, and tenants pay 1.5 times the rent.
const T_STREET={WN:{n:'Rizal St.',c:'#e05a5a'},EN:{n:'Mabini St.',c:'#f0a020'},WS:{n:'Bonifacio St.',c:'#3f8fe0'},ES:{n:'Luna St.',c:'#1a9e9e'}};
const tStreet=l=>(l.tx<16?'W':'E')+(l.ty<11?'N':'S');
const tLandMine=l=>l.own==='me'&&l.ten==='own'||l.land==='me';
const tSetMine=(s,lot)=>{const k=tStreet(lot);return s.lots.every(l=>tStreet(l)!==k||tLandMine(l))};
const tRentR=(s,l)=>Math.round((l.rr||l.rent)*(tSetMine(s,l)?1.5:1));
const tDirty=s=>{if(s.mo)s.mo.dirty=1};

/* ---------- businesses (Manila figures; province prices ×0.85) ---------- */
// C = customers a day per passer-by of each traffic type, at the usual price. e = how fast demand drops as the price rises.
const BIZ={
 sari:{n:'Sari-sari store',kind:'sari',setup:80000,ref:40,mg:.18,e:4,st:1,cap:260,util:1500,unit:'customers',ms:{11:1.25},
  C:{res:.2,sch:.04,mkt:.03,term:.04,off:.02,hosp:.02,tour:.03},lev:{n:'Pautang (sell on credit)',d:'20% more customers, but 8% of credit sales are never paid back.',cost:0}},
 carinderia:{n:'Carinderia',kind:'carinderia',setup:150000,ref:90,mg:.35,e:2.5,st:2,min:2,cap:65,util:6000,unit:'customers',ms:{11:1.25},
  C:{res:.04,sch:.06,mkt:.1,term:.1,off:.08,hosp:.07,tour:.05},lev:{n:'Rice supplier contract',d:'₱2,000 a month locks your rice price, so rice spikes don’t hurt.',cost:2000,lock:1}},
 milktea:{n:'Milk tea kiosk',kind:'milktea',setup:180000,frSetup:350000,ref:95,mg:.5,e:1.6,st:2,min:2,cap:70,util:4000,unit:'cups',ms:{11:1.25},
  C:{res:.012,sch:.05,mkt:.02,term:.025,off:.04,hosp:.02,tour:.025},lev:{n:'Social media promo',d:'₱8,000 a month for 25% more customers.',cost:8000,mul:1.25}},
 laundry:{n:'Laundry shop',kind:'laundry',setup:450000,ref:180,mg:.55,e:1.6,st:1,cap:45,util:5000,unit:'loads',ms:{6:1.15,7:1.15,8:1.15},
  C:{res:.025,sch:.01,mkt:.002,term:.002,off:.005,hosp:.005,tour:.006},lev:{n:'Pickup and delivery',d:'₱8,000 a month for a rider: 30% more loads.',cost:8000,mul:1.3}},
 water:{n:'Water refilling station',kind:'water',setup:350000,ref:30,mg:.5,e:1.5,st:1,cap:220,util:9500,unit:'gallons',ms:{2:1.25,3:1.25,4:1.25},rain:1,
  C:{res:.14,sch:.01,mkt:.02,term:.01,off:.02,hosp:.03,tour:.02},lev:{n:'Free delivery',d:'₱10,000 a month for a tricycle and driver: 35% more gallons.',cost:10000,mul:1.35}},
 boarding:{n:'Boarding house',kind:'boarding',setup:1200000,ref:3500,mg:.9,e:2,st:0,rooms:8,mo:1,util:3000,own:1,unit:'rooms filled',per:'per room a month',
  occ:{b:.3,sch:.0005,off:.0004,hosp:.0005,tour:.0003},lev:{n:'Wifi and CCTV',d:'₱2,500 a month; tenants pay for safety and signal: 15% higher occupancy.',cost:2500,mul:1.15}},
 panaderya:{n:'Panaderya',kind:'panaderya',setup:250000,ref:50,mg:.4,e:2.5,st:2,min:2,cap:110,util:9000,unit:'customers',ms:{11:1.2},
  C:{res:.12,sch:.03,mkt:.05,term:.06,off:.03,hosp:.03,tour:.02},lev:{n:'Delivery boys',d:'₱9,000 a month for two boys on bikes bringing pandesal to homes: 30% more customers.',cost:9000,mul:1.3}},
 lechon:{n:'Lechon manok stall',kind:'lechon',setup:200000,ref:200,mg:.3,e:2,st:2,min:1,cap:45,util:6000,unit:'customers',ms:{11:1.4},we:1.3,pay:.3,
  C:{res:.025,sch:.005,mkt:.03,term:.03,off:.02,hosp:.02,tour:.02},lev:{n:'Pre-orders on Facebook',d:'₱3,000 a month for ads and a phone line: 20% more customers.',cost:3000,mul:1.2}},
 bigasan:{n:'Bigasan',kind:'bigasan',setup:300000,ref:220,mg:.12,e:4,st:1,cap:120,util:1500,unit:'customers',
  C:{res:.05,sch:0,mkt:.04,term:.02,off:.005,hosp:.005,tour:.005},lev:{n:'Bodega',d:'₱3,000 a month for a storeroom so you buy by the truckload: rice costs you 4% less.',cost:3000,cm:.96}},
 botika:{n:'Botika',kind:'botika',setup:500000,ref:250,mg:.25,e:1.2,st:2,min:2,wm:1.3,cap:70,util:5000,unit:'customers',ms:{6:1.15,7:1.2,8:1.2,9:1.15},rain:1,
  C:{res:.018,sch:.005,mkt:.01,term:.01,off:.01,hosp:.055,tour:.005},lev:{n:'Generics corner',d:'₱2,000 a month to stock cheaper generic medicines: 20% more customers.',cost:2000,mul:1.2}},
 barber:{n:'Barbershop and salon',kind:'barber',setup:160000,ref:120,mg:.85,e:1.8,st:2,min:1,cap:14,util:4000,unit:'customers',ms:{5:1.2,11:1.3},we:1.2,
  C:{res:.015,sch:.015,mkt:.005,term:.005,off:.015,hosp:.003,tour:.005},lev:{n:'Nail and spa corner',d:'₱6,000 a month for a manicurista: 30% more customers.',cost:6000,mul:1.3}},
 printing:{n:'Computer and printing shop',kind:'printing',setup:250000,ref:35,mg:.6,e:2,st:1,cap:120,util:6000,unit:'jobs',
  C:{res:.01,sch:.15,mkt:.005,term:.005,off:.06,hosp:.005,tour:.005},lev:{n:'Photo and rush printing',d:'₱4,000 a month for a photo printer: 25% more jobs.',cost:4000,mul:1.25}},
 carwash:{n:'Car wash',kind:'carwash',setup:220000,ref:150,mg:.75,e:2,st:2,min:2,cap:18,util:7000,unit:'cars',ms:{2:1.15,3:1.15,4:1.15,6:.7,7:.65,8:.65,9:.75},rain:.3,we:1.4,
  C:{res:.008,sch:0,mkt:.008,term:.03,off:.025,hosp:.005,tour:.015},lev:{n:'Wax and interior detailing',d:'₱5,000 a month for supplies and training: 25% more cars.',cost:5000,mul:1.25}},
 vulcanizing:{n:'Vulcanizing shop',kind:'vulcanizing',setup:120000,ref:120,mg:.5,e:1.5,st:1,cap:20,util:3000,unit:'vehicles',rain:1.2,
  C:{res:.005,sch:0,mkt:.005,term:.03,off:.005,hosp:0,tour:.008},lev:{n:'Spare parts counter',d:'₱5,000 a month for tires, tubes and oil on hand: 30% more vehicles.',cost:5000,mul:1.3}},
 gym:{n:'Gym',kind:'gym',setup:400000,ref:1200,mg:.9,e:1.8,st:1,cap:70,mo:1,util:12000,unit:'members',per:'per member a month',ms:{0:1.35,1:1.15,11:.85},
  C:{res:.04,sch:.01,mkt:0,term:0,off:.05,hosp:.01,tour:0},lev:{n:'Zumba nights',d:'₱5,000 a month for an instructor: 25% more members.',cost:5000,mul:1.25}},
 cottages:{n:'Beach cottages',kind:'cottages',setup:900000,ref:1200,mg:.7,e:2,st:1,rooms:6,util:4000,own:1,unit:'cottages rented',per:'per cottage a night',we:1.5,pay:0,rain:.7,sea:1,
  occ:{b:.02,tour:.0004},lev:{n:'Island-hopping boat',d:'₱12,000 a month for a boat and boatman: 25% more guests.',cost:12000,mul:1.25}},
 ukay:{n:'Ukay-ukay',kind:'ukay',setup:60000,ref:120,mg:.55,e:2.2,st:1,cap:80,util:1500,unit:'customers',ms:{11:1.3},we:1.3,pay:.3,
  C:{res:.006,sch:.01,mkt:.02,term:.015,off:.005,hosp:0,tour:.01},lev:{n:'Live selling',d:'₱2,000 a month for a phone, ring light and data: 30% more customers.',cost:2000,mul:1.3}}};
const BIZ_IDS=Object.keys(BIZ);
const TWAGE=(s,st)=>st*s.wage*26*1.14; // 26 working days plus employer SSS, PhilHealth and Pag-IBIG
const tSetup=(s,b,fr)=>Math.round((fr?BIZ[b].frSetup:BIZ[b].setup)*TOWN_PLACES[s.place].cm/1000)*1000;
const tRef=(s,b)=>Math.round(BIZ[b].ref*TOWN_PLACES[s.place].pm*s.refMul*tFx(s,'ref',b));
// A shop that follows a price spike (fx 'ref') keeps the factor in rp; its price goes back down when the spike ends.
const tFollow=(s,l)=>{const f=tFx(s,'ref',l.shop.b);if(f!==1){l.shop.p=Math.round(l.shop.p*f);l.shop.rp=f;l.shop.fp=l.shop.p}};
// A shop follows a price spike while it keeps the price the spike gave it (fp). A price set by hand stays when the spike ends.
const tFol=sh=>!!sh.rp&&(sh.fp==null||sh.p===sh.fp);

/* ---------- maps ---------- */
// 36×26 tiles. A highway crosses the middle (rows 11–14); a footpath runs down columns 16–17.
function townMap(place){const W=36,H=26,g=Array.from({length:H},()=>Array(W).fill('.')),F=(x,y,w,h,c)=>{for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++)if(g[b]&&g[b][a]!=null)g[b][a]=c};
 const beach=place==='beach',prov=place==='prov';
 F(0,0,W,1,beach?'C':'T');F(0,H-1,W,1,'h');F(0,0,1,H,'T');F(W-1,0,1,H,beach?'~':'T');
 F(1,5,W-2,1,'-');F(1,10,W-2,1,'-');F(1,20,W-2,1,'-');F(1,24,W-2,1,'-');F(16,1,2,H-2,'-');
 F(0,11,W,1,'=');F(0,12,W,2,'#');F(0,14,W,1,'=');
 if(beach){F(29,1,5,10,':');F(29,15,5,10,':');F(33,1,2,10,'~');F(33,15,2,10,'~');F(29,11,6,4,'=');F(29,12,6,2,'#')}
 if(prov){F(30,1,5,4,'"');F(30,15,5,4,'"')}
 for(const[x,y]of[[5,11],[12,11],[22,11],[28,11],[5,14],[12,14],[22,14],[28,14]])g[y][x]='l';
 for(const[x,y]of[[15,3],[24,9],[9,19],[15,22],[34,9]])if(g[y][x]==='.')g[y][x]=beach?'C':'T';
 for(const[x,y]of[[7,9],[14,4],[23,18],[3,24],[28,24],[33,10]])if(g[y][x]==='.')g[y][x]='f';
 const O=[{id:'mkt',kind:'palengke',tx:1,ty:2,src:['mkt',1600,11]},{id:'sch',kind:'school',tx:19,ty:1,src:['sch',1400,11]},{id:'chu',kind:'church',tx:1,ty:15,src:['res',250,8]},
  {id:'term',kind:'terminal',tx:24,ty:15,src:['term',1400,10]},{id:'bank',kind:'bank',tx:24,ty:20,opt:{sign:'BANK'}},{id:'home',kind:'house',tx:19,ty:21,opt:{sign:'HOME',roof:'#c0503a'}}];
 const H1=(tx,ty,k='house')=>({id:'h'+tx+'_'+ty,kind:k,tx,ty,src:['res',k==='nipa'?220:300,7]});
 if(place==='manila')O.push({id:'hosp',kind:'hospital',tx:30,ty:1,src:['hosp',1300,11]},{id:'off',kind:'tower',tx:6,ty:15,src:['off',1500,11]},H1(1,6),H1(24,6),H1(1,21));
 if(prov)O.push({id:'hall',kind:'hall',tx:6,ty:15,src:['off',600,9]},H1(1,6,'nipa'),H1(24,6),H1(1,21,'nipa'));
 if(beach)O.push({id:'r1',kind:'nipa',tx:30,ty:1,src:['tour',1500,13]},{id:'r2',kind:'nipa',tx:30,ty:16,src:['tour',1500,13]},{id:'r3',kind:'nipa',tx:30,ty:6,src:['tour',900,10]},H1(1,6),H1(1,21,'nipa'));
 const LOTS=place==='manila'?[[8,2],[26,2],[6,6],[11,6],[19,6],[29,6],[11,15],[19,15],[11,21],[30,21],[12,2],[30,15],[6,21]]
  :prov?[[8,2],[25,2],[10,6],[19,6],[29,6],[11,15],[19,15],[11,21],[30,21],[12,2],[30,15],[5,6],[6,21]]
  :[[8,2],[25,2],[10,6],[19,6],[25,6],[11,15],[19,15],[11,21],[29,21],[12,2],[6,15],[6,21]];
 const flood=place==='manila'?[6,7]:prov?[1,8]:[4,8,9];
 LOTS.forEach(([tx,ty],i)=>O.push({id:'L'+(i+1),kind:'lot',tx,ty,lot:1,flood:flood.includes(i)}));
 return{rows:g.map(r=>r.join('')),objs:O,spawn:[21,24],cars:[{row:12,dir:1,col:'#d9d9e0',route:'BAYAN',speed:36},{row:12,dir:-1,col:'#ffd84a',route:'PALENGKE',speed:30}]}}

// Foot traffic at a lot: every source adds its strength, fading with distance. Crossing the highway cuts it by 40%.
function lotTraffic(map,o,k,base=0){const T={res:base,sch:0,mkt:0,term:0,off:0,hosp:0,tour:0},cx=o.tx+2,cy=o.ty+1.5;
 for(const q of map.objs)if(q.src){const[t,str,R]=q.src,B=PX_SIZE(q.kind),qx=q.tx+B[0]/2,qy=q.ty+B[1]/2,d=Math.hypot(cx-qx,cy-qy),side=(cy<12)!==(qy<12);
  T[t]+=str*(t==='tour'?1:k)*Math.max(0,1-d/R)*(side?.6:1)}
 for(const t in T)T[t]=Math.round(T[t]);return T}
const PX_SIZE=k=>{const B=typeof PX!=='undefined'&&PX.BLD[k];return B?[B.w,B.h]:[4,3]};
const tTot=T=>T.res+T.sch*1.1+T.mkt*1.2+T.term*1.1+T.off*1.2+T.hosp+T.tour*1.2;

/* ---------- a new run ---------- */
function townNew(place,start,seed){const P=TOWN_PLACES[place],S=TOWN_STARTS[start],map=townMap(place);
 const s={mode:'town',place,start,seed:seed>>>0||1,t:0,m:0,cash:S.cash,debts:[],used:[],evLast:{},h:60,wage:P.wage,refMul:1,utilMul:1,fx:[],flags:{},
  gy:0,cy:0,ny:0,gp:0,cp:0,np:0,q:{g:0,c:0,n:0,x:0},hist:[],over:'',win:0,stars:0,ev:null,notes:[],rnote:[]};
 const tots=[];s.lots=map.objs.filter(o=>o.lot).map(o=>{const T=lotTraffic(map,o,P.k,P.res),tt=tTot(T);tots.push(tt);return{id:o.id,tx:o.tx,ty:o.ty,T,tt,flood:o.flood,own:'',ten:'',shop:null}});
 const lo=Math.min(...tots),hi=Math.max(...tots);
 s.lots.forEach(l=>{const f=((l.tt-lo)/(hi-lo||1))**1.2;l.rent=Math.round((P.rent[0]+(P.rent[1]-P.rent[0])*f)*(l.flood?.8:1)/500)*500;l.val=Math.round((P.buy[0]+(P.buy[1]-P.buy[0])*f)*(l.flood?.8:1)/10000)*10000});
 if(S.loan)addLoan(s,'micro',S.loan,{term:24});
 // rivals start with one shop each
 townRivalOpen(s,'berto',1);townRivalOpen(s,'lucille',1);s.rnote=[];
 return s}

/* ---------- demand and profit ---------- */
const tFad=s=>.6+.55*Math.exp(-s.t/30);
function tSeason(s,b,k){const m=s.m;let v=1;
 if(k==='sch')v=m===3||m===4?.25:m===5?1.3:1;
 if(k==='tour')v=m>=2&&m<=4?1.6:m===11?1.5:m>=6&&m<=8?.45:1;
 return v}
const tBizSeason=(s,b)=>BIZ[b].ms?.[s.m]??1;
const tFx=(s,k,b,id)=>s.fx.filter(f=>f.k===k&&s.t<f.until&&(!f.b||f.b===b)&&(!f.lot||f.lot===id)).reduce((a,f)=>a*f.v,1);
const tAttr=(s,sh)=>(1+.12*(sh.lvl-1))*(sh.p/tRef(s,sh.b))**-3;
const tDist=(a,b)=>Math.hypot(a.tx-b.tx,a.ty-b.ty);
// Share of nearby same-type customers: shops within 9 tiles split demand by price and quality
let TVAL=0;
function tShare(s,lot,sh){const me=tAttr(s,sh);let o=0;for(const l of s.lots)if(l!==lot&&l.shop&&l.shop.b===sh.b){const d=tDist(l,lot);if(d<9)o+=(1-d/10)*tAttr(s,TVAL&&l.own==='me'?{...l.shop,p:tRef(s,l.shop.b)}:l.shop)}return me/(me+o)}
// One month for one shop. Pass a hypothetical shop to forecast.
function tCalc(s,lot,sh,noise=1){const nd=tNDays(s),B=BIZ[sh.b],ref=tRef(s,sh.b),x=sh.p/ref,fp=clamp(1-B.e*(x-1),0,2),share=tShare(s,lot,sh);
 let pot=0;if(B.C)for(const k in B.C)pot+=lot.T[k]*tSeason(s,sh.b,k)*B.C[k];
 const lev=sh.lev?(B.lev.mul||(sh.b==='sari'?1.2:1)):1,fr=sh.fr?1.4:1,fad=sh.b==='milktea'?tFad(s):1,ev=tFx(s,'dem',sh.b,lot.id)*(lot.own==='me'&&tSetMine(s,lot)?1.15:1);
 const lv=1+.4*(sh.lvl-1);let dem,cap,cust,rev,units;
 if(B.rooms){const rooms=B.rooms+B.rooms/2*(sh.lvl-1),O=B.occ;let o=O.b;for(const k in O)if(k!=='b')o+=lot.T[k]*O[k]*(B.sea?tSeason(s,sh.b,k):1);const occ=clamp(o*fp*share*lev*tBizSeason(s,sh.b)*ev*noise,0,1);
  dem=rooms*occ;cap=rooms;cust=dem}
 else{dem=pot*fp*share*lev*fr*fad*tBizSeason(s,sh.b)*ev*noise;cap=sh.b==='laundry'?Math.min(sh.staff*B.cap,30*sh.lvl):sh.staff*B.cap*lv;cust=Math.min(dem,cap)}
 rev=cust*sh.p*(B.mo?1:nd);
 const cm=(sh.lev&&B.lev.lock?1:tFx(s,'cost',sh.b,lot.id))*(sh.lev&&B.lev.cm||1);
 const cogs=B.mo?rev*(1-B.mg):cust*nd*ref*(1-B.mg)*cm;
 const other=(sh.b==='sari'&&sh.lev?rev*.35*.08:0)+(sh.fr?rev*.05:0),wages=TWAGE(s,Math.max(0,sh.staff-(lot.own==='me'&&(TVAL||s.me===lot.id||!s.me)?1:0)))*(B.wm||1)*(s.m===11?2:1),util=B.util*TOWN_PLACES[s.place].pm*s.utilMul*tFx(s,'util',sh.b,lot.id)+(sh.lev?B.lev.cost:0),rent=lot.ten==='rent'?(lot.land==='me'&&lot.own!=='me'?tRentR(s,lot):lot.rent):0;
 const net=rev-cogs-other-wages-util-rent;
 return{dem,cap,cust,lost:Math.max(0,dem-cap),rev,cogs,other,wages,util,rent,net,share,uc:ref*(1-B.mg)*cm,or:(sh.b==='sari'&&sh.lev?.35*.08:0)+(sh.fr?.05:0)}}
// Forecast a business on a lot this month (o.m: a given calendar month; o.year: the average month across the seasons) at a given price and staff,
// as if it were yours (o.mine for a rival's shop; o.ten:'own' on land you would buy). No luck, no new events.
function townForecast(s,id,b,o={}){const lot=s.lots.find(l=>l.id===id),B=BIZ[b],sh={b,p:o.p,staff:o.staff??B.st,lev:o.lev??0,lvl:o.lvl??1,fr:o.fr??0},
 save=lot.shop,ten=lot.ten,own=lot.own,land=lot.land,fx=s.fx,sp=[];if(o.year||o.m!=null){s.fx=fx.filter(f=>f.until>s.t+12);if(o.rp&&o.p!=null&&tFx(s,'ref',b)===1)sh.p=Math.round(o.p/o.rp);for(const x of s.lots)if(x.shop&&tFol(x.shop)&&tFx(s,'ref',x.shop.b)===1){sp.push([x.shop,x.shop.p]);x.shop.p=Math.round(x.shop.p/x.shop.rp)}}sh.p??=tRef(s,b);lot.shop=null;if(!own||own==='me'||o.mine){lot.own='me';lot.ten=o.ten||(o.mine?(land==='me'?'own':'rent'):ten||'rent');lot.land=''}let r;const m0=s.m;
 if(o.year){const acc={};for(let m=0;m<12;m++){s.m=m;const x=tCalc(s,lot,sh);for(const k in x)acc[k]=(acc[k]||0)+x[k]/12}r=acc}else{if(o.m!=null)s.m=o.m;r=tCalc(s,lot,sh)}s.m=m0;s.fx=fx;for(const[x,p]of sp)x.p=p;lot.shop=save;lot.ten=ten;lot.own=own;lot.land=land;return r}

/* ---------- player actions: each returns '' on success or a reason it can't be done ---------- */
const tLot=(s,id)=>s.lots.find(l=>l.id===id);
function townRent(s,id){const l=tLot(s,id);if(l.own)return'That lot is taken.';const c=l.rent*2;if(s.cash<c)return`You need ${peso(c)}: one month advance and one month deposit.`;s.cash-=c;l.own='me';l.ten='rent';l.dep=l.rent;return''}
function townBuy(s,id){const l=tLot(s,id);if(l.own&&l.own!=='me')return'That lot is taken.';if(l.ten==='own')return'You already own it.';const c=Math.round(l.val*1.04);
 if(s.cash<c)return`You need ${peso(c)}: the price plus about 4% in transfer taxes and fees.`;s.cash-=c;if(l.ten==='rent'){s.cash+=l.dep||0;l.dep=0}l.own='me';l.ten='own';tDirty(s);return''}
function townBuild(s,id,b,fr){const l=tLot(s,id),B=BIZ[b];if(l.own!=='me')return'Rent or buy the lot first.';if(l.shop)return'There is already a shop here.';if(B.own&&l.ten!=='own')return'This business needs land you own: buy the lot first.';
 const c=tSetup(s,b,fr);if(s.cash<c)return`You need ${peso(c)} to set it up.`;s.cash-=c;if(!s.me&&B.st)s.me=id;l.shop={b,p:tRef(s,b),staff:B.st,lev:0,lvl:1,fr:fr?1:0,inv:c,age:0,net:0};if(tFx(s,'ref',b)!==1){l.shop.rp=tFx(s,'ref',b);l.shop.fp=l.shop.p}tDirty(s);return''}
function townSet(s,id,k,v){const sh=tLot(s,id).shop;if(!sh)return'No shop.';if(k==='p')sh.p=Math.round(v);if(k==='staff')sh.staff=clamp(Math.round(v),BIZ[sh.b].min||(BIZ[sh.b].st?1:0),8);if(k==='me')s.me=v?id:'';if(k==='lev')sh.lev=v?1:0;tDirty(s);return''}
function townUpgrade(s,id){const sh=tLot(s,id).shop;if(!sh)return'No shop.';if(sh.lvl>=3)return'Already fully upgraded.';const c=Math.round(tSetup(s,sh.b)*.6);if(s.cash<c)return`You need ${peso(c)}.`;s.cash-=c;sh.lvl++;sh.inv+=c;tDirty(s);return''}
function townSell(s,id){const l=tLot(s,id);if(!l.shop)return'No shop.';if(s.me===id)s.me=(tMine(s).find(x=>x.id!==id&&BIZ[x.shop.b].st)||{id:''}).id;tSettle(s,id);s.cash+=Math.round(l.shop.inv*.4);l.shop=null;tDirty(s);return''}
function townRelease(s,id){const l=tLot(s,id);if(l.own!=='me')return'Not your lot.';if(l.shop)return'Sell or close the shop first.';if(l.ten==='own')s.cash+=Math.round(l.val*.94);else s.cash+=l.dep||0;l.own='';l.ten='';l.dep=0;tDirty(s);return''}
const townLand=s=>sum(s.lots.filter(tLandMine).map(l=>l.val));
function townLimit(s,k){const bal=sum(s.debts.filter(d=>d.k===k).map(d=>d.bal));return Math.max(0,Math.floor((k==='micro'?150000:k==='fivesix'?50000:townLand(s)*.6)-bal))}
function townBorrow(s,k,amt){amt=Math.round(amt);if(amt<=0)return'Pick an amount.';if(amt>townLimit(s,k))return k==='sme'?'The bank lends up to 60% of the land you own.':'That is over the limit.';addLoan(s,k,amt);return''}

/* ---------- rivals ---------- */
const RIVALS={berto:{n:'Ka Berto',d:'cautious, runs sari-sari stores and carinderias',col:'#7a5c3a',biz:['sari','carinderia'],max:3,p:1,lvl:1},
 lucille:{n:'Madam Lucille',d:'aggressive, takes prime lots and undercuts prices',col:'#b0306a',biz:['milktea','laundry','water','carinderia'],max:4,p:.92,lvl:2}};
function townRivalOpen(s,r,force,only){const R=RIVALS[r],free=s.lots.filter(l=>!l.own&&(!only||l.id===only));if(!free.length)return;
 const shop=b=>({b,p:Math.round(tRef(s,b)*R.p),staff:BIZ[b].st+(r==='lucille'?1:0),lev:0,lvl:R.lvl,fr:0}),
  open=(l,sh)=>{l.own=r;l.ten='rent';l.shop={...sh,inv:tSetup(s,sh.b),age:0,net:0,bad:0};if(tFx(s,'ref',sh.b)!==1){l.shop.rp=tFx(s,'ref',sh.b);l.shop.fp=l.shop.p}s.rnote.push(`${R.n} opened a ${BIZ[sh.b].n.toLowerCase()} on ${lotName(l)}.`)},
  mine=r==='lucille'&&!force?s.lots.filter(l=>l.own==='me'&&l.shop&&l.shop.net>40000&&!BIZ[l.shop.b].own).sort((a,b)=>b.shop.net-a.shop.net)[0]:null,
  pick=copy=>{let best=null;for(const l of free)for(const b of R.biz){if(copy&&(b!==mine.shop.b||tDist(l,mine)>9))continue;
   const sh=shop(b);l.own=r;l.ten='rent';const f=tCalc(s,l,sh);l.own=l.ten='';const sc=r==='berto'?f.net/l.rent:f.net;if(f.net>0&&(!best||sc>best.sc))best={l,sh,sc}}return best};
 // Lucille follows through on the lot she asked about last month, if you have not taken it
 if(r==='lucille'&&s.lucPlan&&!only){const pl=s.lucPlan;s.lucPlan=null;const L=free.find(l=>l.id===pl.id);if(L)return open(L,shop(pl.b))}
 // she copies your most profitable shop: first she asks about a free lot near it, which gives you a month to react
 if(mine){const c=pick(1);if(c){s.lucPlan={id:c.l.id,b:c.sh.b};s.rnote.push(`${R.n} is asking about ${lotName(c.l)}, near your ${BIZ[mine.shop.b].n.toLowerCase()}. She may open a copy there next month.`);return}}
 // with a strong shop of yours she cannot copy, she still grows, but more slowly
 const best=pick(0)||(only&&{l:free[0],sh:shop(R.biz[0])});if(best&&(!mine||rnd(s)<.4))open(best.l,best.sh)}
const lotName=l=>'Lot '+l.id.slice(1);
function townRivals(s){for(const l of s.lots)if(l.shop&&RIVALS[l.own]){const sh=l.shop;if(sh.net<0)sh.bad=(sh.bad||0)+1;else sh.bad=0;
  if(sh.bad>=4){s.rnote.push(`${RIVALS[l.own].n} closed the ${BIZ[sh.b].n.toLowerCase()} on ${lotName(l)}.`);if(l.land==='me'){s.rnote.push(`The land on ${lotName(l)} is yours to use again.`);Object.assign(l,{own:'me',ten:'own',land:'',rr:0,lr:''})}else{l.own='';l.ten=''}l.shop=null}else if(l.own==='lucille'&&sh.p>tRef(s,sh.b)*.85&&sh.bad){const f=tFol(sh);sh.p=Math.round(sh.p*.96);if(f)sh.fp=sh.p}}
 const cnt=r=>s.lots.filter(l=>l.own===r).length;
 if(cnt('berto')<RIVALS.berto.max&&rnd(s)<.07)townRivalOpen(s,'berto');
 if(s.lucPlan||s.t>=4&&cnt('lucille')<RIVALS.lucille.max&&rnd(s)<.09)townRivalOpen(s,'lucille')}

/* ---------- deals with rivals ---------- */
// What a shop is worth: two years of the average monthly profit it would make for you, at least half of what it cost to set up.
const tShopO=sh=>({p:sh.p,staff:sh.staff,lev:sh.lev,lvl:sh.lvl,fr:sh.fr,mine:1,rp:tFol(sh)?sh.rp:0});
// Valued the same whichever shop you work at, and with your own nearby shops at their usual prices.
const tShopVal=(s,l)=>{TVAL=1;try{return Math.max(l.shop.inv*.5,24*townForecast(s,l.id,l.shop.b,{...tShopO(l.shop),year:1}).net)}finally{TVAL=0}};
// A rival's asking price: Ka Berto takes less for a shop that is losing money; Madam Lucille wants 30% more.
const tAsk=(s,l)=>Math.round(tShopVal(s,l)*(l.own==='lucille'?1.3:l.shop.bad?.75:1)/1000)*1000;
// Make an offer for a rival's shop. Returns {ok} when sold, {counter} when they name a price, else just a message.
// One offer per shop a month; an offer under 60% of their price offends them for three months. A counter stands for the month.
function townOffer(s,id,amt){const l=tLot(s,id),r=l&&l.own,Rv=RIVALS[r];amt=Math.round(amt);if(!Rv||!l.shop)return{msg:'There is nothing to buy here.'};
 if((s.mad?.[r]??-1)>s.t)return{msg:`${Rv.n} will not talk to you until ${PH.MONTHS[(s.m+(s.mad[r]-s.t))%12]}.`};
 if(l.shop.lock>s.t)return{msg:`${Rv.n} just bought this shop from you and will not sell it back until ${PH.MONTHS[(s.m+(l.shop.lock-s.t))%12]}.`};
 if(amt>s.cash)return{msg:`You need ${peso(amt)} in cash.`};const ask=tAsk(s,l),ctr=s.ctr&&s.ctr.id===id&&s.ctr.t===s.t?s.ctr.amt:null;
 if(amt>=ask||ctr!=null&&amt>=ctr){townTake(s,l,amt);s.ctr=null;return{ok:1,msg:`Deal! The ${BIZ[l.shop.b].n.toLowerCase()} on ${lotName(l)} is yours.`}}
 if(s.offT?.[id]===s.t)return{msg:'You already made an offer for this shop this month. Try again next month.'};s.offT={...s.offT,[id]:s.t};
 if(amt>=ask*.85){s.ctr={id,amt:ask,t:s.t};return{counter:ask,msg:r==='berto'?`"Make it ${peso(ask)} and we shake hands."`:`"${peso(ask)}. Not a peso less."`}}
 if(amt<ask*.6){s.mad={...s.mad,[r]:s.t+3};return{msg:r==='berto'?'"That is an insult to my family." Ka Berto will not deal with you for three months.':'"Are you joking?" Madam Lucille will not deal with you for three months.'}}
 return{msg:r==='berto'?'"Too low. This shop feeds my family."':'"No. My shops are worth more than that."'}}
// You take over the shop and the lease (or the land, if you already own it).
function townTake(s,l,amt){s.cash-=amt;s.deal=1;const r=l.own;l.own='me';if(l.land==='me'){l.ten='own';l.land='';l.rr=0;l.lr=''}else{l.ten='rent';l.dep=0}
 const sh=l.shop;delete sh.bad;delete sh.lock;sh.net=0;if(!s.me&&BIZ[sh.b].st)s.me=l.id;s.rnote.push(`You bought ${RIVALS[r].n}'s ${BIZ[sh.b].n.toLowerCase()} on ${lotName(l)}.`);tDirty(s)}
// Buy the land under a rival's shop: they pay you rent from the next month. In January, leases renew as you set them.
function townBuyLand(s,id){const l=tLot(s,id);if(!RIVALS[l.own])return'There is no tenant here.';if(l.land==='me')return'You already own this land.';if(l.ten==='own')return`${RIVALS[l.own].n} owns this land and will not sell it.`;const c=Math.round(l.val*1.04);
 if(s.cash<c)return`You need ${peso(c)}: the price plus about 4% in transfer taxes and fees.`;s.cash-=c;s.deal=1;l.land='me';l.rr=l.rent;l.lr='';tDirty(s);return''}
function townSellLand(s,id){const l=tLot(s,id);if(l.land!=='me')return'You do not own this land.';s.cash+=Math.round(l.val*.94);l.land='';l.rr=0;l.lr='';tDirty(s);return''}
function townLease(s,id,v){const l=tLot(s,id);if(l.land!=='me')return'You do not own this land.';l.lr=v==='raise'||v==='evict'?v:'';return''}
// Rivals' offers for your best shop (or empty land you own). Ka Berto bids low; Madam Lucille pays up to get what she wants.
// A bid stands only while its lot is as it was: the same shop (and land) of yours, or your land still empty.
const tBidOk=(s,b)=>{const l=b&&tLot(s,b.id);return!!l&&l.own==='me'&&(b.land?l.ten==='own'&&!l.shop:!!l.shop&&(l.ten==='own')===!!b.lv)};
function tBidPick(s,r){if(s.flags.bid&&s.flags.bid.t===s.t&&s.flags.bid.r===r)return tBidOk(s,s.flags.bid)?s.flags.bid:null;
 const land=s.lots.filter(l=>l.own==='me'&&l.ten==='own'&&!l.shop),sh=tMine(s).filter(l=>!BIZ[l.shop.b].own&&l.shop.net>0).sort((a,b)=>b.shop.net-a.shop.net);
 const k=r==='berto'?.85+.2*rnd(s):1+.35*rnd(s);let b=null;
 if(land.length&&(!sh.length||rnd(s)<.35)){const l=land[0];b={t:s.t,r,id:l.id,land:1,amt:Math.round(l.val*(k+.15)/1000)*1000,val:l.val}}
 else if(sh.length){const l=sh[0],v=tShopVal(s,l),lv=l.ten==='own'?l.val:0;b={t:s.t,r,id:l.id,amt:Math.round((v*k+lv)/1000)*1000,val:v,lv,max:v*(r==='berto'?1:1.3)*(1+.15*rnd(s))+lv}}
 return s.flags.bid=b}
function tBidEv(r,id,t){return{id,t,who:r,w:.7,when:s=>s.t>=6&&(tMine(s).some(l=>!BIZ[l.shop.b].own&&l.shop.net>0)||s.lots.some(l=>l.own==='me'&&l.ten==='own'&&!l.shop)),
 text:s=>{const b=tBidPick(s,r),l=b&&tLot(s,b.id),n=RIVALS[r].n;if(!l)return`${n} changed ${r==='berto'?'his':'her'} mind about buying.`;
  return b.land?`${n} wants your empty land on ${lotName(l)} and offers ${peso(b.amt)}. It is worth about ${peso(l.val)}.`:`${n} offers ${peso(b.amt)} for your ${BIZ[l.shop.b].n.toLowerCase()} on ${lotName(l)}${b.lv?`, land included. Less the land’s ${peso(b.lv)}, that is`:'. That is'} ${Math.round((b.amt-(b.lv||0))/Math.max(1,b.val/24))} months of its usual profit.`},
 opts:s=>{const b=tBidPick(s,r),l=b&&tLot(s,b.id),fair=b&&(b.land?b.amt>=b.val*1.05:b.amt>=b.val+(b.lv||0));if(!l)return[{l:'Decline',good:1,fx:()=>'The offer lapsed.'},{l:'Ignore',fx:()=>'The offer lapsed.'}];
  const sell=a=>{if(tBidPick(s,r)!==b)return'The offer lapsed.';s.cash+=a;if(b.land){Object.assign(l,{own:'',ten:'',land:''});townRivalOpen(s,r,1,l.id);l.ten='own';tDirty(s);return`Sold the land for ${peso(a)}. ${RIVALS[r].n} is opening a ${BIZ[l.shop.b].n.toLowerCase()} there.`}
   tSettle(s,l.id);if(s.me===l.id)s.me=(tMine(s).find(x=>x.id!==l.id&&BIZ[x.shop.b].st)||{id:''}).id;l.shop.bad=0;l.shop.lock=s.t+12;
   if(l.ten==='own'){l.own=r;l.ten='own';l.land='';l.rr=0;l.lr='';tDirty(s);return`Sold for ${peso(a)}, land included. ${RIVALS[r].n} owns the lot now.`}
   s.cash+=l.dep||0;l.dep=0;l.own=r;l.ten='rent';tDirty(s);return`Sold for ${peso(a)}. ${RIVALS[r].n} takes over the shop and the lease.`};
  const o=[{l:`Sell for ${peso(b.amt)}`,good:fair,fx:()=>sell(b.amt)}];
  if(!b.land)o.push({l:`Ask for ${peso(Math.round(b.amt*1.15/1000)*1000)}`,fx:()=>b.amt*1.15<=b.max?sell(Math.round(b.amt*1.15/1000)*1000):`"Then no deal." ${RIVALS[r].n} walks away.`});
  o.push({l:'Decline',good:!fair,fx:()=>'You keep it.'});return o},
 lesson:'Value a shop by its profit: about two years of profit is a fair price. Land is worth what it would sell for, and it usually gains value.'}}
// A shop that closes or changes hands mid-month pays the wages and utilities it owes so far, and keeps its own line in the month report.
function tSettle(s,id){const mo=s.mo,a=mo&&mo.acc[id];if(!a)return;const x=a.wq+a.uq;a.wages+=a.wq;a.util+=a.uq;a.wq=a.uq=0;s.cash-=x;mo.net-=x;if(mo.d)a.v[mo.d-1]=(a.v[mo.d-1]||0)-Math.round(x);mo.acc[id+'~'+Object.keys(mo.acc).length]=a;delete mo.acc[id]}

/* ---------- deal calculator ---------- */
// now: cash paid today; back: cash you get back if you quit at once; res3: what you would get selling after 3 years; mon(m): profit in calendar month m.
// pay: months until the profit alone repays the cash (null past 10 years). y3: 3 years of profit plus res3, minus the cash.
function tDeal(s,now,back,mon,res3=back){const ms=[...Array(12)].map((_,i)=>mon((s.m+i)%12)),y=sum(ms);let c=-now,pay=null;for(let i=0;i<120&&pay==null;i++){c+=ms[i%12];if(c>=0)pay=i+1}
 return{now,typ:y/12,lo:Math.min(...ms),hi:Math.max(...ms),pay,y3:3*y+res3-now,loss:Math.max(0,now-back)}}
const T_LAND3=.94*1.05**3;
// Build business b on lot id (renting it first if it is free, or buying it with o.buy). o: price, staff, lever, franchise.
function tDealBuild(s,id,b,o={}){const l=tLot(s,id),c=tSetup(s,b,o.fr),free=!l.own,buy=o.buy||l.ten==='own',lc=free?(o.buy?Math.round(l.val*1.04):l.rent*2):0,f=townForecast(s,id,b,{...o,ten:buy?'own':undefined});
 const d=tDeal(s,c+lc,c*.4+(free?(o.buy?l.val*.94:l.rent):0),m=>townForecast(s,id,b,{...o,m,ten:buy?'own':undefined}).net,c*.4+(free?(o.buy?l.val*T_LAND3:l.rent):0)),mg=(o.p??tRef(s,b))-f.uc-(o.p??tRef(s,b))*f.or;
 d.cust=f.cust;d.unit=BIZ[b].unit;d.be=BIZ[b].mo?null:mg>0?(f.wages+f.util+f.rent)/30/mg:Infinity;d.f=f;return d}
// Buy a rival's shop for amt, keeping its price and staff.
function tDealShop(s,id,amt){const l=tLot(s,id),sh=l.shop,o=tShopO(sh);return tDeal(s,amt,sh.inv*.4,m=>townForecast(s,id,sh.b,{...o,m}).net)}
// Buy the land under a rival's shop and collect its rent.
function tDealLand(s,id){const l=tLot(s,id),was=l.land;l.land='me';l.rr=l.rr||l.rent;const r=tRentR(s,l);l.land=was;const d=tDeal(s,Math.round(l.val*1.04),l.val*.94,()=>r,l.val*T_LAND3);d.yld=r*12/l.val;return d}

/* ---------- events ---------- */
const tMine=(s,b)=>s.lots.filter(l=>l.own==='me'&&l.shop&&(!b||l.shop.b===b));
const T_FOOD=['carinderia','milktea','panaderya','lechon'];
const TOWN_EV=[
 {id:'ttyph',t:'Typhoon signal no. 3',who:'nature',w:1.4,when:s=>s.m>=6&&s.m<=10&&tMine(s).length,
  text:s=>{const f=tMine(s).filter(l=>l.flood);return`A typhoon shuts the town for five days.${f.length?` Floodwater got into your shop on ${f.map(lotName).join(' and ')}: repairs cost ${peso(f.length*40000)}.`:' Your shops were spared from flooding.'}`},
  opts:s=>{const f=tMine(s).filter(l=>l.flood),c=f.length*40000,closed=()=>s.fx.push({k:'dem',v:.83,until:s.t+1},{k:'dem',b:'cottages',v:.6,until:s.t+1});return f.length?[
   {l:`Repair right away (${peso(c)})`,good:1,fx:s=>{closed();return'Your shops reopened within the week.'+spend(s,c)}},
   {l:'Patch it cheaply and wait',fx:s=>{closed();f.forEach(l=>s.fx.push({k:'dem',lot:l.id,v:.5,until:s.t+3}));return'Customers avoid the musty shop: half the business for 3 months.'}}]
   :[{l:'Reopen when the rain stops',good:1,fx:s=>{closed();return'Five lost days, but no damage.'}}]},
  lesson:'Flood-prone lots are cheaper for a reason. Keep a typhoon fund and insure what you can.'},
 {id:'brownout',t:'Brownout week',who:'neighbor',w:.7,when:s=>tMine(s).length&&!s.flags.gen,
  text:s=>'Rotating brownouts hit for a week. Ice melts, the freezer warms up, and customers go elsewhere.',
  opts:s=>[{l:`Buy a generator (${peso(25000)})`,good:1,fx:s=>{s.flags.gen=1;return'The lights stay on. Future brownouts won’t hurt.'+spend(s,25000)}},
   {l:'Ride it out',fx:s=>{s.fx.push({k:'dem',v:.85,until:s.t+1});return'You lose about 15% of this month’s business.'}}],
  lesson:'Weigh a one-time cost against repeated losses. Equipment that protects sales often pays for itself.'},
 {id:'rice',t:'Rice prices jump',who:'vendor',w:1,when:s=>tMine(s,'carinderia').length||tMine(s,'bigasan').length,
  text:s=>'A poor harvest and import delays push rice prices up 25% for the next four months.'+(tMine(s,'carinderia').length?' Rice is about a third of a carinderia’s food cost.':'')+(tMine(s,'bigasan').length?' Your bigasan pays 25% more a sack, and every rice store in town is raising its prices.':''),
  opts:s=>{const up=()=>s.fx.push({k:'cost',b:'carinderia',v:1.08,until:s.t+4},{k:'ref',b:'bigasan',v:1.25,until:s.t+4}),cr=tMine(s,'carinderia').length,bg=tMine(s,'bigasan').length,
   pass=m=>s.lots.filter(l=>l.shop?.b==='bigasan'&&(m||l.own!=='me')).forEach(l=>tFollow(s,l)),cm=()=>cr?tMine(s,'carinderia').some(l=>l.shop.lev)?' Your rice contract protects the carinderia.':' Your carinderia’s food cost rises about 8% for four months.':'';
   return[{l:bg?(cr?'Raise rice prices 25% until it passes, keep meal prices':'Raise rice prices 25% until it passes'):'Absorb it for now',good:1,fx:s=>{up();pass(1);return(bg?'Your rice sells at the market price, and goes back down when the spike ends.':'')+cm()}},
    ...(cr?[{l:'Raise carinderia prices by ₱10'+(bg?' and rice 25%':''),fx:s=>{up();pass(1);tMine(s,'carinderia').forEach(l=>l.shop.p+=10);return'Diners are price-sensitive: some walk to the next carinderia. Check the forecast in the shop.'}}]:[]),
    ...(bg?[{l:'Keep rice at the old price to win customers',fx:s=>{up();pass(0);return'Shoppers line up for your cheap rice, but every sack now sells below what it cost you.'+cm()}}]:[])]},
  lesson:'A short cost spike is often cheaper to absorb than to pass on when customers can easily go elsewhere. But when a cost jump is bigger than your whole margin, as with rice at a bigasan, you must pass it on. Bring prices back down when costs fall.'},
 {id:'flour',t:'Flour prices go up',who:'vendor',w:.8,when:s=>tMine(s,'panaderya').length,
  text:s=>'Imported wheat costs more, and flour goes up 20% for four months. Flour is about half of what a pandesal costs you to make.',
  opts:s=>[{l:'Keep the size and the price',good:1,fx:s=>{s.fx.push({k:'cost',b:'panaderya',v:1.1,until:s.t+4});return'Your margin is thinner for a while, and your suki stay happy.'}},
   {l:'Make the pandesal a little smaller',fx:s=>{s.fx.push({k:'dem',b:'panaderya',v:.9,until:s.t+4});return'Your cost stays the same, but regulars notice the smaller bread and some go to another bakery.'}}],
  lesson:'Shrinking the product is a price rise in disguise, and customers notice. Be open about price changes instead.'},
 {id:'dengue',t:'Dengue cases rise',who:'gov',w:1,when:s=>s.m>=6&&s.m<=9&&tMine(s,'botika').length,
  text:s=>'The rainy season brings a dengue outbreak. The health office asks pharmacies to keep paracetamol and oral rehydration salts in stock.',
  opts:s=>[{l:`Stock up early (${peso(8000)})`,good:1,fx:s=>{s.fx.push({k:'dem',b:'botika',v:1.3,until:s.t+2});return'Your shelves stay full while others run out: 30% more customers for two months.'+spend(s,8000)}},
   {l:'Order as usual',fx:s=>{s.fx.push({k:'dem',b:'botika',v:1.1,until:s.t+2});return'You run out of paracetamol in the second week and send people elsewhere.'}}],
  lesson:'Plan stock for the season. Running out on the busiest days loses both the sale and the customer’s trust.'},
 {id:'sugar',t:'Sugar shortage',who:'vendor',w:.8,when:s=>tMine(s,'milktea').length,
  text:s=>'A sugar shortage doubles the price of sugar for three months, raising your cost per cup about 6%.',
  opts:s=>[{l:'Keep prices',good:1,fx:s=>{s.fx.push({k:'cost',b:'milktea',v:1.06,until:s.t+3});return'Slightly thinner margins for a while.'}},{l:'Add ₱5 to every cup',fx:s=>{s.fx.push({k:'cost',b:'milktea',v:1.06,until:s.t+3});tMine(s,'milktea').forEach(l=>l.shop.p+=5);return'A few customers switch to the shop down the street. Check the forecast.'}}],
  lesson:'Before passing a cost on, compare the extra margin with the customers you would lose. Small, short spikes are usually best absorbed.'},
 {id:'power',t:'Electricity rates go up',who:'vendor',w:.6,
  text:s=>'The power distributor raises rates 10% for good.',
  opts:s=>[{l:'Adjust the budget',good:1,fx:s=>{s.utilMul*=1.1;return'Utilities now cost 10% more in every shop.'}}],
  lesson:'Costs creep up every year. Review your prices at least once a year.'},
 {id:'wagehike',t:'Minimum wage hike',who:'gov',w:3,cool:11,when:s=>s.m>=6&&s.m<=8,
  text:s=>{const d=Math.round(s.wage*.05);return`The regional wage board raises the minimum wage by ${peso(d)} a day. Prices around town are creeping up too.`},
  opts:s=>[{l:'Update the payroll',good:1,fx:s=>{s.wage+=Math.round(s.wage*.05);s.refMul*=1.03;return'Wages are up 5%. Usual prices in town rose about 3%; check your prices.'}}],
  lesson:'Wages and prices rise over time. A shop whose prices never change slowly loses its margin.'},
 {id:'tfiesta',t:'Town fiesta',who:'captain',w:3,cool:11,when:s=>s.m===4,
  text:s=>'The town fiesta is this month: processions, a perya and crowds from nearby towns.',
  opts:s=>[{l:`Sponsor a booth and banners (${peso(10000)})`,fx:s=>{s.fx.push({k:'dem',v:1.45,until:s.t+1});return'Big crowds and your name everywhere.'+spend(s,10000)}},
   {l:'Just enjoy it',good:1,fx:s=>{s.fx.push({k:'dem',v:1.3,until:s.t+1});return'The crowds come anyway.'}}],
  lesson:'Plan stock and staff for big days. More customers only help if you can serve them.'},
 {id:'mall',t:'A mall opens on the highway',who:'captain',w:1,once:1,when:s=>s.t>=30,
  text:s=>'A new mall opens with a food court and milk tea chains. More people move into the area, too.',
  opts:s=>[{l:'Adapt',good:1,fx:s=>{s.fx.push({k:'dem',b:'milktea',v:.85,until:999},{k:'dem',b:'carinderia',v:.9,until:999},{k:'dem',b:'ukay',v:.85,until:999},{k:'dem',b:'botika',v:.9,until:999},{k:'dem',b:'laundry',v:1.1,until:999},{k:'dem',b:'water',v:1.1,until:999},{k:'dem',b:'bigasan',v:1.1,until:999},{k:'dem',b:'gym',v:1.1,until:999});return'Carinderias, milk tea shops, ukay-ukay stalls and botikas lose some customers to the mall; laundry, water, rice and gyms gain from the new residents.'}}],
  lesson:'Markets change. Businesses that serve daily needs are harder for a mall to replace.'},
 {id:'school2',t:'School adds a senior high wing',who:'captain',w:1,once:1,when:s=>s.t>=18,
  text:s=>'The school opens a senior high building. Hundreds more students arrive next month.',
  opts:s=>[{l:'Good news',good:1,fx:s=>{s.lots.forEach(l=>l.T.sch=Math.round(l.T.sch*1.25));return'Student traffic rises 25% around town.'}}],
  lesson:'Watch what is being built nearby. New schools, offices and hospitals change where customers walk.'},
 {id:'inspect',t:'Health inspection',who:'gov',w:1,when:s=>T_FOOD.some(b=>tMine(s,b).length),
  text:s=>'A sanitary inspector finds problems in your food shop: no hand-washing sink and an expired health certificate.',
  opts:s=>{const L=T_FOOD.flatMap(b=>tMine(s,b));return[
   {l:`Fix everything (${peso(15000)})`,good:1,fx:s=>'You pass the re-inspection.'+spend(s,15000)},
   {l:`Slip the inspector ${peso(5000)}`,fx:s=>{const m=spend(s,5000);if(rnd(s)<.5){L.forEach(l=>s.fx.push({k:'dem',lot:l.id,v:0,until:s.t+1}));return'The inspector reports the bribe. Your food shops are closed for a month and you pay a fine.'+m+spend(s,50000)}return'He pockets the money. The problems are still there.'+m}},
   {l:'Ignore it',fx:s=>{L.forEach(l=>s.fx.push({k:'dem',lot:l.id,v:.5,until:s.t+1}));return'Your food shops are closed for two weeks.'}}]},
  lesson:'Following the rules costs less than a closure. Offering a bribe is a crime and can shut you down.'},
 {id:'theft',t:'Cash missing from the till',who:'staff',w:1,when:s=>tMine(s).some(l=>l.shop.staff)&&!s.flags.cctv,
  text:s=>'The till comes up short almost every day. Someone is taking cash.',
  opts:s=>[{l:`Install CCTV and a POS app (${peso(15000)})`,good:1,fx:s=>{s.flags.cctv=1;return'The losses stop.'+spend(s,15000)}},
   {l:'Let it go',fx:s=>{s.fx.push({k:'dem',v:.95,until:s.t+6});return'About 5% of sales keep disappearing for months.'}}],
  lesson:'Simple controls, like CCTV and recording every sale, protect your profit.'},
 {id:'suki',t:'Suki can’t pay',who:'neighbor',w:1,when:s=>tMine(s,'sari').some(l=>l.shop.lev),
  text:s=>`Three regular customers owe you ${peso(9000)} in pautang and say they can’t pay.`,
  opts:s=>[{l:'Write it off and keep selling on credit',fx:s=>'You keep the customers, minus the ₱9,000.'+spend(s,9000)},
   {l:'Stop selling on credit',good:1,fx:s=>{tMine(s,'sari').forEach(l=>l.shop.lev=0);return'Some customers drift away, but no more unpaid lists.'+spend(s,9000)}}],
  lesson:'Credit sales bring customers but also bad debts. Lend only to people with a record of paying.'},
 {id:'cousin',t:'Your cousin needs a job',who:'tita',w:.8,when:s=>tMine(s).length,
  text:s=>'Your tita asks you to hire her son. He has no experience and wants a full wage.',
  opts:s=>{const l=tMine(s)[0];return[{l:'Hire him at one of your shops',fx:s=>{if(l&&l.shop)l.shop.staff++;return`He joins ${lotName(l)}. Your payroll grows by one.`}},
   {l:'Help him find training elsewhere',good:1,fx:s=>'Your tita is disappointed, but your shops stay lean.'}]},
  lesson:'Hire for what the shop needs. Each extra worker should bring in more than their wage.'},
 {id:'robbery',t:'Robbery at night',who:'police',w:.6,when:s=>tMine(s).length&&!s.flags.grill,
  text:s=>`Thieves broke into a shop at night and took the cash box and stock: ${peso(20000)}.`,
  opts:s=>[{l:`Add grills and a padlock (${peso(8000)})`,good:1,fx:s=>{s.flags.grill=1;return'No more break-ins.'+spend(s,28000)}},{l:'Just restock',fx:s=>'You restock and hope it doesn’t happen again.'+spend(s,20000)}],
  lesson:'Small security costs are cheaper than repeated losses. Don’t keep big cash in the shop overnight.'},
 tBidEv('lucille','buyout','An offer from Madam Lucille'),tBidEv('berto','bbid','An offer from Ka Berto')];
const TOWN_SHARED=['utang','mlm','double','phish','lender','raffle','lotto'];
const townPool=()=>TOWN_EV.concat(SHARED_EV.filter(e=>TOWN_SHARED.includes(e.id)));
const townEvent=s=>s.ev&&townPool().find(e=>e.id===s.ev);
function townChoose(s,i){const e=townEvent(s);if(!e)return'';const o=e.opts(s)[i];s.ev=null;if(!o)return'The offer lapsed.';const msg=o.fx(s);if(s.cash<0)townRescue(s);return msg}

/* ---------- the month ---------- */
function townRescue(s){if(s.cash>=0)return'';const need=-s.cash,lim=townLimit(s,'micro');if(lim>=need){addLoan(s,'micro',Math.ceil(need/1000)*1000);return' You were short, so a microfinance loan covered it.'}const f=townLimit(s,'fivesix');if(f>=s.cash*-1){addLoan(s,'fivesix',Math.ceil(-s.cash/1000)*1000);return' You were short and the microfinance limit was used up, so a 5-6 lender covered it at 20% for two months.'}s.over='bankrupt';return' You ran out of cash and no one would lend you more.'}
/* ---------- the month, day by day ---------- */
// Real weekdays. Paydays (the 15th and the last day, and the day after each) bring a rush; the days before them are slow.
// Weekends bring families, shoppers and tourists but empty the offices and schools. Rain keeps walk-in customers home.
// Each shop's pattern averages to its usual day over the month, so a month earns what the forecast says, give or take luck.
const tYr=s=>PH.year0+Math.floor(s.t/12);
const tNDays=s=>new Date(Date.UTC(tYr(s),s.m+1,0)).getUTCDate();
const T_WE={res:1.12,sch:.6,mkt:1.18,term:.88,off:.65,hosp:.95,tour:1.25};
const tPayF=(d,n,P=.15)=>d===15||d===16||d===n||d===1?1+P:d>=11&&d<15||d>=n-4&&d<n?1-P/3:1;
const tRainP=s=>s.m>=6&&s.m<=9?.45:.08;
function tPattern(s,lot,b,days,pr){const B=BIZ[b];if(B.mo)return days.map(()=>1);const C=B.C||B.occ,w={};let pot=0;for(const k in C)if(k!=='b'){w[k]=lot.T[k]*tSeason(s,b,k)*C[k];pot+=w[k]}
 const raw=days.map(x=>{const we=x.dow===0||x.dow===6;let f=0;for(const k in w)f+=w[k]*(we?T_WE[k]:1);return(pot?f/pot:1)*(we?B.we||1:1)*tPayF(x.d,days.length,B.pay)}),m=sum(raw)/raw.length,rd=B.rain??.85,er=1-(1-rd)*pr;
 return raw.map((v,i)=>v/m*(days[i].rain?rd:1)/er)}
// Start the month: roll the weather, January permits and taxes, and leases on your land (raised or ended as you set them).
function townMonthStart(s){if(s.mo)return s.mo;const n=tNDays(s),pr=tRainP(s),mo=s.mo={n,d:0,pr,days:[],mn:{},acc:{},net:0,rentIn:0,empty:[],notes:[],dirty:1};
 for(let d=1;d<=n;d++)mo.days.push({d,dow:new Date(Date.UTC(tYr(s),s.m,d)).getUTCDay(),rain:rnd(s)<pr?1:0});
 if(s.m===0&&s.t>0){const k=tMine(s).length,pm=k*3000+s.gp*.005,rpt=sum(s.lots.filter(tLandMine).map(l=>l.val))*.005;if(pm+rpt>0){s.cash-=pm+rpt;mo.notes.push(`January: mayor’s permits ${peso(pm)}${rpt?` and real property tax ${peso(rpt)}`:''}.`)}
  for(const l of s.lots)if(l.land==='me'&&RIVALS[l.own]){const n=RIVALS[l.own].n;
   if(l.lr==='raise'){l.rr=Math.round((l.rr||l.rent)*1.15/100)*100;mo.notes.push(`${n} renewed the lease on ${lotName(l)} at ${peso(tRentR(s,l))} a month.`)}
   else if(l.lr==='evict'){mo.notes.push(`You did not renew ${n}'s lease, so the ${BIZ[l.shop.b].n.toLowerCase()} on ${lotName(l)} closed. The land is yours to use.`);Object.assign(l,{shop:null,own:'me',ten:'own',land:'',rr:0})}
   l.lr=''}}
 return mo}
// One day. Rent goes out and comes in on day 1, wages on the 15th and the last day, utilities on the last day.
// Returns {d, shops:[{id,cust,v}], net} and, on the last day, rep: the month report.
function townDay(s){if(s.over||s.ev)return null;const mo=townMonthStart(s);if(mo.d>=mo.n)return null;const d=++mo.d,out={d,shops:[],net:0};
 if(mo.dirty){mo.base={};mo.pat={};for(const l of tMine(s)){mo.mn[l.id]??=Math.exp(.07*rgauss(s)-.00245);mo.base[l.id]=tCalc(s,l,l.shop,mo.mn[l.id]);mo.pat[l.id]=tPattern(s,l,l.shop.b,mo.days,mo.pr)}mo.dirty=0}
 const A=id=>mo.acc[id]||(mo.acc[id]={id,b:tLot(s,id).shop?.b,rev:0,cogs:0,other:0,wages:0,util:0,rent:0,lost:0,open:0,wq:0,uq:0,c:[],v:[]}),pay=(v,id)=>{s.cash+=v;mo.net+=v;out.net+=v;if(id){const a=A(id);a.v[d-1]=(a.v[d-1]||0)+Math.round(v)}};
 if(d===1)for(const l of s.lots){if(l.own==='me'&&l.ten==='rent'){pay(-l.rent,l.shop?l.id:null);if(l.shop)A(l.id).rent+=l.rent;else mo.empty.push(l.id)}
  if(l.land==='me'&&RIVALS[l.own]){const r=tRentR(s,l);pay(r);mo.rentIn+=r}}
 for(const l of tMine(s)){const r=mo.base[l.id];if(!r)continue;const sh=l.shop,a=A(l.id);let cust,rev,cogs,other=0;
  if(BIZ[sh.b].mo){cust=r.cust;rev=r.rev/mo.n;cogs=r.cogs/mo.n}
  else{const dem=r.dem*mo.pat[l.id][d-1]*Math.exp(.08*rgauss(s)-.0032);cust=Math.min(dem,r.cap);rev=cust*sh.p;cogs=cust*r.uc;other=rev*r.or;a.lost+=Math.max(0,dem-r.cap)}
  a.rev+=rev;a.cogs+=cogs;a.other+=other;a.open++;a.wq+=r.wages/mo.n;a.uq+=r.util/mo.n;a.c[d-1]=Math.round(cust*10)/10;pay(rev-cogs-other,l.id);out.shops.push({id:l.id,cust,v:rev-cogs-other});
  if(d===15||d===mo.n){const w=a.wq;a.wq=0;a.wages+=w;pay(-w,l.id)}
  if(d===mo.n){const u=a.uq;a.uq=0;a.util+=u;pay(-u,l.id)}}
 if(d===mo.n)out.rep=townMonthEnd(s);return out}
// The whole month at once (bots, Run 3 months, and the end of a month played day by day).
function townMonth(s){if(s.over||s.ev)return null;townMonthStart(s);let o;while((o=townDay(s))&&!o.rep);return o?.rep||null}
function townMonthEnd(s){const P=TOWN_PLACES[s.place],mo=s.mo,rep={t:s.t,m:s.m,shops:[],notes:mo.notes.slice(),rv:[],days:mo.days,rentIn:mo.rentIn};s.rnote=[];
 for(const[k,a]of Object.entries(mo.acc)){const l=tLot(s,a.id),net=a.rev-a.cogs-a.other-a.wages-a.util-a.rent,cust=a.open?sum(a.c.filter(x=>x!=null))/a.open:0;
   if(k===a.id&&l.own==='me'&&l.shop){Object.assign(l.shop,{net,cust});l.shop.age++}s.gy+=a.rev;s.cy+=a.cogs;s.ny+=net;s.q.g+=a.rev;s.q.c+=a.cogs;s.q.n+=net;s.q.x+=a.rent+a.util;
   rep.shops.push({id:a.id,b:a.b,rev:a.rev,cogs:a.cogs,other:a.other,wages:a.wages,util:a.util,rent:a.rent,net,cust,lost:a.open?a.lost/a.open:0,c:a.c,v:a.v})}
 for(const l of s.lots)if(l.shop&&l.own!=='me'){const r=tCalc(s,l,l.shop,Math.exp(.07*rgauss(s)-.00245));l.shop.net=r.net;l.shop.cust=r.cust;l.shop.age++}
 if(mo.rentIn){s.gy+=mo.rentIn;s.ny+=mo.rentIn;s.q.g+=mo.rentIn;s.q.n+=mo.rentIn;rep.notes.push(`Rent from your tenants: ${peso(mo.rentIn)}.`)}
 for(const id of mo.empty){const l=tLot(s,id);rep.notes.push(`${lotName(l)} was empty but still cost ${peso(l.rent)} rent.`)}
 s.cash-=P.living;rep.living=P.living;
 if(s.m%3===2){const x=townTax(s.q.g*4,s.q.c*4,s.q.n*4,s.q.x*4,tAssets(s)),tax=Math.round(x.tax/4);if(tax>0){s.cash-=tax;rep.notes.push(`Quarterly BIR tax: ${peso(tax)} (${x.how}).`)}rep.tax=tax;s.q={g:0,c:0,n:0,x:0}}
 const dm=debtMonth(s);rep.debt=dm;if(dm.missed)rep.notes.push(`You missed ${dm.missed} loan payment${dm.missed>1?'s':''}; late fees were added.`);
 for(const l of s.lots)l.val=Math.round(l.val*(1+(.05+.04*rgauss(s))/12));
 if(s.m===11&&s.lots.some(l=>l.land==='me'&&RIVALS[l.own]))rep.notes.push('Leases on your land renew in January. Open a lot to raise the rent or end the lease.');
 townRivals(s);rep.rv=s.rnote.slice();
 const res=townRescue(s);if(res)rep.notes.push(res.trim());
 s.hist.push({t:s.t,net:Math.round(mo.net),cash:Math.round(s.cash),debt:Math.round(debtSum(s)),land:townLand(s)});rep.net=mo.net;s.mo=null;
 const h3=s.hist.slice(-12);if(!s.over&&h3.length===12&&sum(h3.map(h=>h.net))/12>=townTarget(s)){s.win=s.t+1;const y=Math.ceil(s.win/12);s.stars=y<=4?3:y<=7?2:1;s.over='win'}
 if(s.m===11){s.gp=s.gy;s.cp=s.cy;s.np=s.ny;s.gy=s.cy=s.ny=0}
 s.t++;s.m=(s.m+1)%12;s.fx=s.fx.filter(f=>f.until>s.t);
 for(const l of s.lots)if(l.shop?.rp&&tFx(s,'ref',l.shop.b)===1){const sh=l.shop,f=tFol(sh);if(f)sh.p=Math.round(sh.p/sh.rp);delete sh.rp;delete sh.fp;if(l.own==='me')rep.notes.push(f?`Rice prices are back to normal, so your bigasan on ${lotName(l)} goes back to ${peso(sh.p)}.`:`Rice prices are back to normal: the usual price is ${peso(tRef(s,sh.b))} again. Your bigasan on ${lotName(l)} stays at the ${peso(sh.p)} you set.`)}
 if(!s.over&&s.t>=120)s.over='time';
 if(!s.over&&rnd(s)<.33){const e=pickEvent(s,townPool().map(e=>e.id==='ttyph'?{...e,w:e.w*P.typh}:e));if(e&&e.text(s)){s.ev=e.id;s.evLast[e.id]=s.t;if(e.once)s.used.push(e.id)}}
 return rep}
const townStars=s=>s.stars||0;
const townTarget=s=>TOWN_PLACES[s.place].target*(TOWN_STARTS[s.start].tm||1);
// BIR tax for a sole proprietor, on yearly figures (paid quarterly). Up to ₱3M of sales your accountant picks the cheaper of 8% of sales over ₱250k, or graduated tax on profit plus 3% percentage tax. Above ₱3M: graduated tax plus VAT on value added (12/112 of sales minus purchases).
function townTax(g,c,n,x=0,as=Infinity){if(g<=0)return{tax:0,how:''};const gr=taxAnnual(Math.max(0,n));if(g<=3e6){const a=Math.max(0,g-250000)*.08,b=gr+.03*g,m=as<=3e6?.03*g:Infinity;return m<a&&m<b?{tax:m,how:'registered as a BMBE: no income tax, only 3% percentage tax on sales'}:a<=b?{tax:a,how:'8% of sales above ₱250,000 a year'}:{tax:b,how:'graduated tax on profit plus 3% percentage tax'}}return{tax:gr+Math.max(0,g-c-x)*12/112,how:'graduated tax on profit plus VAT, since sales are above ₱3M a year'}}
// Tax due at the end of this quarter, from the quarter so far
const townTaxEst=s=>{const k=3/Math.max(1,s.m%3),q=s.q;return s.m%3?Math.round(townTax(q.g*k*4,q.c*k*4,q.n*k*4,q.x*k*4,tAssets(s)).tax/4):0};
const tAssets=s=>sum(s.lots.filter(l=>l.own==='me'&&l.shop).map(l=>l.shop.inv||0));
const townAvg=s=>{const h=s.hist.slice(-12);return h.length?sum(h.map(x=>x.net))/h.length:0};

/* ---------- UI ---------- */
/* ---------- UI (everything below touches the DOM) ---------- */
const T_SRC={res:'homes',sch:'the school',mkt:'the palengke',term:'the terminal',off:'offices',hosp:'the hospital',tour:'tourists'};
const T_WHO={berto:'Ka Berto',tita:'Tita Baby',friend:'Your barkada',neighbor:'Kapitbahay',vendor:'Supplier',captain:'Kapitan Ramon',gov:'Munisipyo clerk',phone:'Text message',nature:'PAGASA radio',lender:'Lender',agent:'Sales agent',lucille:'Madam Lucille',staff:'Your staff',police:'Tanod',doctor:'Doctor',coworker:'Old co-worker'};
const T_NPCS=[
 {id:'kap',name:'Kapitan Ramon',x:15,y:10,wander:2,look:{skin:'#c68642',hair:'#1d1b2e',style:'short',shirt:'#f4f1e8',pants:'#3a3f58'},talk:['Welcome to the barangay! Walk into an empty lot to see its rent and what would sell there.','Go home to end the month. The bank is next door if you need a loan.']},
 {id:'berto',name:'Ka Berto',x:8,y:20,wander:2,look:{skin:'#8d5524',hair:'#b9b9b9',style:'cap',hat:'#7a5c3a',shirt:'#e8d8b0',pants:'#4a3a2a'},talk:['I run small shops and keep my costs low. Slow and steady, iho.','Open right next to the same kind of shop and you split the customers. Think about it.']},
 {id:'lucille',name:'Madam Lucille',x:26,y:10,wander:2,look:{skin:'#f1c9a0',hair:'#3b2416',style:'long',shirt:'#b0306a',pants:'#2a2433'},talk:['If your shop does well, I may open one just like it nearby. Business is business.','Low prices win customers. Can you afford to match mine?']}];
const T_FLAV={palengke:['Palengke','Hundreds of shoppers pass every day. Carinderias and sari-sari stores near the market get a share.'],school:['School','Students buy snacks and milk tea after class. Sales dip in April and May, when school is out.'],
 church:['Church','Sunday crowds, and a few shoppers on weekdays.'],terminal:['Jeepney terminal','Commuters grab food and drinks while they wait. Good for carinderias.'],hospital:['Hospital','Staff and visitors need food and water at all hours.'],
 tower:['Office tower','Office workers buy lunch and milk tea on weekdays.'],hall:['Town hall','Government workers eat lunch nearby. Business permits are renewed here every January.']};
let TBUSY=0,TM=null;const TPICK={place:'prov',start:'save'},TPV={};
const tStars=l=>{const a=S.town.lots.map(x=>x.tt),lo=Math.min(...a),hi=Math.max(...a),n=1+Math.round(4*(l.tt-lo)/(hi-lo||1));return'★'.repeat(n)+'☆'.repeat(5-n)};
const tNear=l=>Object.entries(l.T).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,2).map(e=>T_SRC[e[0]]).join(' and ');
const tLook=(s,l)=>{if(!l.shop)return['lot',l.own==='me'?{sign:l.ten==='own'?'OWNED':'YOURS',signbg:'#ffd84a',flood:l.flood}:{sign:'LOT '+l.id.slice(1),flood:l.flood}];const R=RIVALS[l.own];return[BIZ[l.shop.b].kind,R?{roof:R.col,signbg:R.col}:{roof:'#2f9e57',signbg:'#2f9e57'}]};
// Shoppers on the map follow each shop's customers. At your shops a few say what they think of the price or the queue.
function tCrowd(s,w){const L=[];for(const l of s.lots)if(l.shop){const sh=l.shop,me=l.own==='me',f=townForecast(s,l.id,sh.b,{p:sh.p,staff:sh.staff,lev:sh.lev,lvl:sh.lvl,fr:sh.fr}),ref=tRef(s,sh.b),say=[];
  if(me){say.push(sh.p>ref*1.12?'TOO PRICEY!':sh.p<ref*.9?'SO CHEAP!':'SULIT!');if(f.lost>1)say.push('LONG LINE!','LONG LINE!')}
  L.push({id:l.id,w:BIZ[sh.b].mo?.6:clamp(f.cust/35,.4,5),mine:me,say})}
 for(const o of w.map.objs)if(['palengke','school','mall','hospital'].includes(o.kind))L.push({id:o.id,w:.8});
 w.crowd(L);w.rain=s.m>=6&&s.m<=9}
// The coach's best lot: the busiest spot where you can afford the rent plus the shop that would earn most there.
let TREC={};
const tRec=s=>{const k=s.t+':'+s.lots.filter(l=>l.own).length+':'+Math.round(s.cash/1e4);if(TREC.k===k)return tLot(s,TREC.id);let best=null,bv=-1e12;
 for(const l of s.lots)if(!l.own)for(const b of BIZ_IDS){if(BIZ[b].own||l.rent*2+tSetup(s,b)>s.cash)continue;const v=townForecast(s,l.id,b,{year:1}).net;if(v>bv){bv=v;best=l}}
 best=best||s.lots.filter(l=>!l.own).sort((a,b)=>a.rent-b.rent)[0];TREC={k,id:best?.id};return best};
const tEmpty=s=>s.lots.find(l=>l.own==='me'&&!l.shop);
const TOWN_STEPS=[
 {t:'Rent a lot',d:s=>tRec(s)?`${lotName(tRec(s))} is the best spot you can afford. Follow the yellow arrow, or tap the button to see it.`:'Every lot is taken.',done:s=>s.lots.some(l=>l.own==='me'),at:s=>tRec(s)?.id,btn:s=>tRec(s)?'See '+lotName(tRec(s)):'',go:s=>tLotSheet(tRec(s).id)},
 {t:'Build a shop',d:()=>'Tap See deal on the biggest green profit you can afford. It shows what you would gain or lose before you build.',done:s=>tMine(s).length>0,at:s=>tEmpty(s)?.id,btn:s=>tEmpty(s)?'Build on '+lotName(tEmpty(s)):'',go:s=>tLotSheet(tEmpty(s).id)},
 {t:'Play the month',d:()=>'Watch it day by day: paydays bring a rush and rain keeps people home. Pause any time to change a price.',done:s=>s.hist.length>0,at:()=>'home',end:1,btn:()=>TM?'':'Play month',go:()=>tPlayMonth()},
 {goal:1,t:'Earn ₱30,000 in one month',d:()=>'Listen to your shoppers: TOO PRICEY! means lower the price, LONG LINE! means add staff. Walk into your shop to change it.',done:s=>s.hist.some(h=>h.net>=3e4),prog:s=>[Math.max(0,...s.hist.map(h=>h.net)),3e4]},
 {goal:1,t:'Run two shops',d:()=>'Do not open next to a shop of the same kind: you would split its customers.',done:s=>tMine(s).length>=2,prog:s=>[tMine(s).length,2],at:s=>tEmpty(s)?.id||tRec(s)?.id,btn:s=>tEmpty(s)?'Build on '+lotName(tEmpty(s)):tRec(s)?'See '+lotName(tRec(s)):'',go:s=>tLotSheet((tEmpty(s)||tRec(s)).id)},
 {goal:1,t:'Make a deal with a rival',d:()=>'Buy the land under a rival’s shop so they pay you rent, or buy the shop itself. Open a rival’s shop to see the numbers.',done:s=>!!s.deal,skip:s=>s.hist.length>=3&&townAvg(s)>=townTarget(s)/2,at:s=>tRivalPick(s)?.id,btn:s=>tRivalPick(s)?'See '+lotName(tRivalPick(s)):'',go:s=>tLotSheet(tRivalPick(s).id)},
 {goal:1,t:'Reach half your target',d:s=>`Get your average monthly profit to ${peso(townTarget(s)/2)}.`,done:s=>s.hist.length>=3&&townAvg(s)>=townTarget(s)/2,prog:s=>[Math.max(0,townAvg(s)),townTarget(s)/2]},
 {goal:1,t:'Hit your target',d:s=>`Average ${peso(townTarget(s))} profit a month over 12 months to win.`,done:s=>!!s.over,prog:s=>[Math.max(0,townAvg(s)),townTarget(s)]}];
const tRivalPick=s=>s.lots.filter(l=>RIVALS[l.own]&&l.shop&&l.land!=='me').sort((a,b)=>a.val-b.val)[0];
const tCls=v=>(v=Math.round(v))>0?'tup':v<0?'tdn':'';
function tPreview(p){if(TPV[p])return TPV[p];const m=PX.map(townMap(p)),c=PX.cv(m.W*16,m.H*16),g=c.getContext('2d');
 for(let y=0;y<m.H;y++)for(let x=0;x<m.W;x++)PX.tile(g,m.tiles[y*m.W+x],x*16,y*16,PX.hash(x,y));
 for(const o of m.objs)g.drawImage(PX.bimg(o.kind,{...o.opt,door:o.door},o.w,o.h).c,o.tx*16,o.ty*16);
 for(let y=0;y<m.H;y++)for(let x=0;x<m.W;x++){const n=m.tiles[y*m.W+x];if(n==='tree'||n==='coco'||n==='lamp')PX.over(g,n,x*16,y*16+16,PX.hash(x,y))}
 c.className='tpv';c.setAttribute('aria-hidden','true');return TPV[p]=c}

function townView(){const s=S.town;if(s&&s.over&&!s.ack)return tEndScreen();if(s&&!s.over&&V.play)return tPlay();tSetupView()}

function tSetupView(){const s=S.town,ms=S.ms.town||{},live=s&&!s.over;
 app.innerHTML=`<div class=bar><h2>Town Tycoon</h2><span class=gold>★ ${sum(Object.values(ms))} / 9</span></div>
<p class=brief>Rent lots, open shops, set prices and staff, and outlast two rival owners. You win when your shops’ average profit over the last 12 months reaches the target. Get there within 4 years for ★★★, 7 years for ★★, 10 years for ★.</p>
${live?`<div class=res><p><b>Town in progress:</b> ${TOWN_PLACES[s.place].n}, year ${Math.floor(s.t/12)+1}, cash ${peso(s.cash)}.</p><div class=row><button class=pri data-k=cont>Continue</button></div></div>`:''}
<h3>1. Pick a place</h3><div class=cards>${Object.entries(TOWN_PLACES).map(([k,P])=>`<button class=gcard data-k=place data-v=${k} aria-pressed=${TPICK.place===k}><span class=tpw data-p=${k}></span><b>${P.n}</b><span>${P.d}</span><small>Target ${peso(P.target)} a month · minimum wage ₱${P.wage} a day</small><span class=gold>${stars(ms[k]||0)}</span></button>`).join('')}</div>
<h3>2. Pick how you start</h3><div class=cards>${Object.entries(TOWN_STARTS).map(([k,T])=>`<button class=gcard data-k=start data-v=${k} aria-pressed=${TPICK.start===k}><b>${T.n}</b><span>${T.d}</span></button>`).join('')}</div>
<button class="pri go" data-k=new>Open for business<small>Target ${peso(TOWN_PLACES[TPICK.place].target*(TOWN_STARTS[TPICK.start].tm||1))} average profit a month${live?' · replaces the town in progress':''}</small></button>`;
 app.querySelectorAll('.tpw').forEach(e=>e.append(tPreview(e.dataset.p)));
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='place'||k==='start'){TPICK[k]=b.dataset.v;snd('tap');tSetupView()}
  if(k==='cont')go({v:'town',play:1});
  if(k==='new'){if(live&&!b.dataset.sure){b.dataset.sure=1;b.querySelector('small').textContent='Tap again to replace the town in progress';snd('tap');return}S.town=townNew(TPICK.place,TPICK.start,Date.now()%2147483647);save();go({v:'town',play:1})}}}

function tPlay(){const s=S.town;if(!s.v8){if(s.cdone>=5)s.cdone++;s.v8=1}
 app.innerHTML=`<div class=hud id=thud></div><div id=coach class=coach hidden></div><div id=tplaces class=tplaces role=group aria-label="Your places"></div><div id=tworld></div><p class=tdcap>Small map: green is yours, pink Madam Lucille, brown Ka Berto, grey for sale. Tap it to go there.</p><div class=tact><div id=tday></div><div class=row id=tact></div></div>`;
 const def=townMap(s.place);for(const o of def.objs)if(o.lot){o.w=4;o.h=3;o.door=[1,2];[o.kind,o.opt]=tLook(s,tLot(s,o.id))}
 makeWorld(def,{host:$('#tworld'),player:S.look||LOOK0,npcs:T_NPCS,label:'Your barangay. Walk into a lot or shop to manage it. Tap a place in the bar above, or on the small map, to go straight there.',onEnter:tEnter,mini:tMini});$('#world').classList.add('inset');
 tHud();tPlaces();tDayUI();tAct();tCrowd(s,self.WORLD);
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b||TBUSY)return;const k=b.dataset.k;
  if(k==='coach')COACH?.go(s);if(k==='play')tPlayMonth();if(k==='end3')tEnd(3);if(k==='bank')tBank();if(k==='props')tProps();if(k==='go')tGo(b.dataset.id);if(k==='setup')go({v:'town'});
  if(TM){if(k==='pause'){TM.pause=!TM.pause;tAct()}if(k==='nday')TM.step=1;if(k==='skip')TM.skip=1}};
 if(s.ev)later(tEvent,700)}

function tEnter(o,w){const out=()=>w.exit();
 if(o.lot)return tLotSheet(o.id).then(out);
 if(o.id==='bank')return tBank().then(out);
 if(o.id==='home')return tHome().then(n=>{out();if(!n)return;if(TM)TM.skip=1;else if(n===1)tPlayMonth();else tEnd(n)});
 const f=o.src&&o.src[0]==='tour'?['Beach resort','Tourists pack the resorts from March to May and in December, then vanish in the rainy months.']:T_FLAV[o.kind]||['Neighbors','Families here buy daily needs nearby: rice, eggs, water, and a load of laundry every week.'];
 w.say(f[0],f[1]).then(out)}

function tSync(){const s=S.town,w=self.WORLD;if(!s||!w||!$('#tworld'))return;let ch=0;
 for(const o of w.map.objs)if(o.lot){const[k,op]=tLook(s,tLot(s,o.id));if(o.kind!==k||JSON.stringify(o.opt)!==JSON.stringify(op)){o.kind=k;o.opt=op;ch=1}}
 if(ch)w.rebuild();tCrowd(s,w);tHud();tPlaces();tDayUI();tAct()}

function tHud(){const s=S.town,el=$('#thud');if(!el)return;const avg=townAvg(s),tg=townTarget(s),y=Math.floor(s.t/12)+1,n=Math.min(12,s.hist.length),d=s.mo?.d;
 el.innerHTML=`<div class=stat><small>Date</small><b>${PH.MONTHS[s.m]}${d?' '+d:''}, year ${y}</b></div><div class=stat><small>Cash</small><b id=tcash>${peso(s.cash)}</b></div><div class=stat><small>Debt</small><b>${peso(debtSum(s))}</b></div>
<div class=meter><small>Win this year for <b class=gold>${y<=4?'★★★':y<=7?'★★':'★'}</b> · average profit${n?`, last ${n} month${n>1?'s':''}`:''}: ${peso(avg)} of ${peso(tg)}</small><span><i style="width:${clamp(avg/tg,0,1)*100}%"></i></span></div>`}

/* ---------- finding your way: places bar, minimap, fast travel ---------- */
const tSt=l=>T_STREET[tStreet(l)];
const tTag=l=>`<span class=stag style="--c:${tSt(l).c}"><i></i>${tSt(l).n}</span>`;
const tMini=o=>{if(!o.lot)return o.id==='home'?'#fff8e0':o.id==='bank'?'#ffd84a':null;const l=tLot(S.town,o.id);return l.own==='me'?'#3fae5a':RIVALS[l.own]?RIVALS[l.own].col:'#c9c9c9'};
function tGo(id){const w=self.WORLD,l=tLot(S.town,id);if(w&&l&&!w.busy&&!w.inside)w.travel(l.tx+1,l.ty+2)}
function tPlaces(){const s=S.town,el=$('#tplaces');if(!el)return;const mo=s.mo,fa=el.contains(document.activeElement)&&document.activeElement,fs=fa&&(fa.dataset.id?`[data-id="${fa.dataset.id}"]`:`[data-k="${fa.dataset.k}"]`);
 el.innerHTML=(s.lots.filter(l=>l.own==='me'||l.land==='me').map(l=>{const sh=l.own==='me'&&l.shop,a=mo?.d&&mo.acc[l.id],v=a?sum(a.v.filter(Boolean)):null,n=l.own==='me'?(sh?BIZ[sh.b].n:l.ten==='own'?'Your land':'Rented lot'):RIVALS[l.own].n.split(' ').at(-1)+' rents';
  return`<button class=chip data-k=go data-id=${l.id} style="--c:${tSt(l).c}" aria-label="Go to ${n}, ${lotName(l)}, ${tSt(l).n}"><span><i></i>${n}</span><small>${tSt(l).n}${l.own!=='me'?' · '+pesoK(tRentR(s,l))+' a month':v!=null?' · '+signed(v):''}</small></button>`}).join('')||'<span class=small>Your places show up here. Tap one to go straight there.</span>')
 +'<button class=chip data-k=props><span>All properties</span><small>mine · for sale · rivals</small></button>';if(fs)el.querySelector(fs)?.focus({preventScroll:true})}

/* ---------- the month, day by day ---------- */
const T_DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],tWait=ms=>new Promise(f=>setTimeout(f,ms));
// A strip of the month's days: bars are customers, blue bars rainy days, a gold dot a payday, shaded cells weekends.
function tStrip(days,cs,d,note){const n=days.length,mx=Math.max(1,...cs.filter(x=>x!=null));
 return`<div class=tday style="--n:${n}" aria-hidden=true>${days.map((x,i)=>`<span class="dc${x.dow===0||x.dow===6?' we':''}${tPayF(x.d,n)>1?' pay':''}${cs[i]!=null&&x.rain?' rain':''}${i===d-1?' now':''}"><i style="height:${cs[i]==null?0:Math.max(6,cs[i]/mx*100)}%"></i></span>`).join('')}</div>${note?`<p class=tdcap>${note}</p>`:''}`}
function tDayUI(){const s=S.town,el=$('#tday');if(!el)return;const mo=s.mo;
 if(!mo?.d){const n=tNDays(s);el.innerHTML=`<p class=tdcap><b>${PH.MONTHS[s.m]} ${tYr(s)}: ${n} days</b> · paydays the 15th and the ${n}${n===31?'st':'th'}${tRainP(s)>.2?' · rainy season':''}</p>`;return}
 const x=mo.days[mo.d-1],cs=mo.days.map((_,i)=>i<mo.d?sum(Object.values(mo.acc).filter(a=>!BIZ[a.b]?.mo).map(a=>a.c[i]||0)):null);
 el.innerHTML=tStrip(mo.days,cs,mo.d,`<b>${T_DOW[x.dow]} ${PH.MONTHS[s.m]} ${x.d}</b> · ${x.rain?'Rain: fewer walk-ins':tPayF(x.d,mo.n)>1?'Payday rush':x.dow===0||x.dow===6?'Weekend':'Ordinary day'} · month so far <b class=${tCls(mo.net)}>${signed(mo.net)}</b> · cash <b>${peso(s.cash)}</b>`)}
const tRepStrip=r=>{const ws=r.shops.filter(x=>!BIZ[x.b]?.mo);if(!ws.length)return'';const cs=r.days.map((_,i)=>sum(ws.map(x=>x.c?.[i]||0))),bi=cs.indexOf(Math.max(...cs)),b=r.days[bi],rn=r.days.filter(x=>x.rain).length;
 return tStrip(r.days,cs,0,`Busiest day: ${T_DOW[b.dow]} the ${b.d}${tPayF(b.d,r.days.length)>1?' (payday)':''}, ${Math.round(cs[bi])} customers · ${rn} rainy day${rn===1?'':'s'}`)};
function tAct(){const el=$('#tact'),s=S.town;if(!el||!s)return;const fk=el.contains(document.activeElement)&&document.activeElement.dataset.k;
 el.innerHTML=TM?`<button class=pri data-k=pause aria-pressed=${!!TM.pause}>${TM.pause?'Play':'Pause'}</button><button data-k=nday ${TM.pause?'':'disabled'}>Next day</button><button data-k=skip>Skip to end</button>`
  :`<button class=pri data-k=play>${s.mo?.d?'Continue the month':'Play month'}</button><button data-k=end3>Run 3 months</button><button data-k=bank>Bank</button>`;
 if(fk)(el.querySelector(`[data-k=${fk}]`)||el.querySelector(`[data-k=${fk==='play'?'pause':'play'}]`))?.focus({preventScroll:true});coach(TOWN_STEPS,s)}
// Days tick by on their own. Opening a sheet or walking into a shop holds the clock; Pause stops it, Next day steps it.
async function tPlayMonth(){const s=S.town,w=self.WORLD;if(TBUSY||TM||!s||s.over||!w)return;if(s.ev)return tEvent();
 TM={pause:0,step:0,skip:0};tAct();$('#tworld')?.scrollIntoView({block:'center',behavior:reduced?'auto':'smooth'});let rep=null;
 while(!rep){if(self.WORLD!==w||S.town!==s){TM=null;return}
  if(TM.skip){rep=townMonth(s);break}
  if(TM.pause&&!TM.step||w.busy||w.inside){await tWait(100);continue}
  TM.step=0;const o=townDay(s);if(!o)break;tDayShow(s,w,o);if(o.rep){rep=o.rep;break}
  await tWait(reduced?220:360)}
 TM=null;w.banner=null;w.rain=0;w.rush=1;save();if(!rep)return tSync();
 TBUSY=1;tSync();snd(rep.net>=0?'good':'bad');await tReport([rep]);if(self.WORLD!==w){TBUSY=0;return}if(s.ev&&!s.over)await tEvent();TBUSY=0;tAct();if(s.over)go({v:'town'})}
function tDayShow(s,w,o){const ds=s.mo?s.mo.days:o.rep.days,x=ds[o.d-1],pay=tPayF(o.d,ds.length)>1,we=x.dow===0||x.dow===6;
 w.rain=x.rain;w.rush=pay?3:we?2:1;w.banner=`${MON3(s.mo?s.m:o.rep.m)} ${o.d} ${T_DOW[x.dow].toUpperCase()}${pay?' PAYDAY':x.rain?' RAIN':''}`;
 for(const y of o.shops){const l=tLot(s,y.id);if(Math.round(y.v))w.pop(l.tx+2,l.ty,pesoK(y.v),y.v>=0?'#7dff9a':'#ff8a8a')}
 if(pay&&o.shops.length)snd('coin');save();tHud();tPlaces();tDayUI()}

/* ---------- properties and deals ---------- */
function tProps(tab='mine'){const s=S.town,T={mine:'Mine',sale:'For sale',riv:'Rivals',st:'Streets'};
 const row=(l,mid)=>`<div class=trow><span>${l.shop?BIZ[l.shop.b].n:'Empty lot'}<small>${lotName(l)} · ${tTag(l)}</small></span><span>${mid}</span><button data-k=go data-id=${l.id}>Go</button></div>`;
 const body=()=>{let h=`<small>Properties</small><h3>${T[tab]}</h3><div class=ptabs>${Object.entries(T).map(([k,n])=>`<button data-k=tab data-v=${k} aria-pressed=${tab===k}>${n}</button>`).join('')}</div>`;
  if(tab==='mine')h+=s.lots.filter(l=>l.own==='me'||l.land==='me').map(l=>row(l,l.own==='me'?(l.shop?(l.shop.age?`last month <b class=${tCls(l.shop.net)}>${peso(l.shop.net)}</b>`:'just opened'):l.ten==='own'?'your land, empty':'rented, empty'):`${RIVALS[l.own].n} rents it<small>pays you ${peso(tRentR(s,l))} a month</small>`)).join('')||'<p class=small>Nothing yet. Rent an empty lot to start: see For sale.</p>';
  if(tab==='sale')h+='<p class=small>Empty lots, busiest first. Rivals’ shops and the land under them are for sale too: see Rivals.</p>'+(s.lots.filter(l=>!l.own).sort((a,b)=>b.tt-a.tt).map(l=>row(l,`${tStars(l)}<small>rent ${pesoK(l.rent)} · buy ${pesoK(l.val*1.04)}</small>`)).join('')||'<p class=small>Every lot is taken.</p>');
  if(tab==='riv')h+='<p class=small>Buy a rival’s shop, or the land under it so they pay you rent.</p>'+(s.lots.filter(l=>RIVALS[l.own]&&l.shop).map(l=>row(l,`${RIVALS[l.own].n}<small>${l.land==='me'?'your tenant · ':''}asks about ${pesoK(tAsk(s,l))}</small>`)).join('')||'<p class=small>No rival shops right now.</p>');
  if(tab==='st')h+='<p class=small>Own the land of every lot on a street: your shops there get 15% more customers and tenants pay 1.5 times the rent.</p>'+Object.entries(T_STREET).map(([k,St])=>{const L=s.lots.filter(l=>tStreet(l)===k),n=L.filter(tLandMine).length;
   return`<div class=trow><span><span class=stag style="--c:${St.c}"><i></i>${St.n}</span><small>${L.map(l=>lotName(l)+': '+(tLandMine(l)?'your land':l.own==='me'?'you rent it':RIVALS[l.own]?RIVALS[l.own].n:'for sale')).join(' · ')}</small></span><span><b>${n} of ${L.length}</b>${n===L.length?'<small>Street set!</small>':''}</span><span></span></div>`}).join('');
  return h};
 return tSheet(body,(k,b,rr,close)=>{if(k==='tab'){tab=b.dataset.v;snd('tap');rr()}if(k==='go'){close();tGo(b.dataset.id)}})}
// The deal card: a verdict, then what you pay now, earn in a typical month, have after 3 years, and lose if you quit at once.
// o: inc (label for the typical result), per ('quarter' for Brand Battle; default month), rng (label for lo to hi), yl/yn (yield label and note).
// What a shop's customers look like: rooms filled, members, or customers a day.
const tUse=(b,f)=>{const B=BIZ[b];return B.rooms?`${f.cust.toFixed(1)} of ${f.cap} ${B.unit}${B.mo?'':' a night'}`:B.mo?`${Math.round(f.cust)} ${B.unit}`:`${Math.round(f.cust)} ${B.unit} a day`};
const tDealCard=(d,o={})=>{const P=o.per||'month',v=d.typ<=0?['Loses money','tdn',o.per?'At these numbers it costs more than it brings in.':'At this price and staff it costs more than it brings in.']:d.y3<0?['Risky','tdn','Three years of profit would not cover what you put in.']:d.pay&&d.pay<=(o.per?6:18)?['Good deal','tup',`Pays for itself in ${d.pay} ${P}${d.pay>1?'s':''}.`]:['Slow but positive','',d.pay?`Pays for itself in ${d.pay} ${P}s.`:'Earns slowly; most of the value is in what you could sell it for.'];
 return`<div class=deal><div class=wide><b class="vd ${v[1]}">${v[0]}</b><small>${v[2]}</small></div>
<div><small>Cash needed now</small><b>${peso(d.now)}</b></div>
<div><small>${o.inc||`Profit in a typical ${P}`}</small><b class=${tCls(d.typ)}>${signed(d.typ)}</b>${Math.round(d.lo)!==Math.round(d.hi)?`<small>${pesoK(d.lo)} to ${pesoK(d.hi)} ${o.rng||'by season'}</small>`:''}</div>
<div><small>After 3 years, if you then sell</small><b class=${tCls(d.y3)}>${signed(d.y3)}</b></div>
<div><small>Lost if you quit right away</small><b class=${d.loss>0?'tdn':''}>${peso(-d.loss)}</b></div>
${d.be!=null?`<div class=wide><small>Break-even</small><b>${isFinite(d.be)?`${Math.ceil(d.be)} ${d.unit} a day`:'Never at this price'}</b><small>You can expect about ${Math.round(d.cust)} a day here.</small></div>`:''}
${d.yld!=null?`<div class=wide><small>${o.yl||'Rent earns'}</small><b>${(d.yld*100).toFixed(1)}% of the price a year</b><small>${o.yn||'Land also usually gains about 5% a year.'}</small></div>`:''}</div>`};

// A sheet over the page. body() returns its HTML; on(key, element, rerender, close) handles taps and slider input.
function tSheet(body,on){return new Promise(res=>{const w=self.WORLD;if(w)w.busy++;const op=document.activeElement,osel=op?.dataset?.k?`[data-k="${op.dataset.k}"]${op.dataset.id?`[data-id="${op.dataset.id}"]`:''}`:null;const o=document.createElement('div');o.className='ov';o.innerHTML='<div class="evc tsh" role=dialog aria-modal=true tabindex=-1></div>';const c=o.firstChild;
 const rr=()=>{const f=document.activeElement,sel=f&&c.contains(f)&&f.dataset?.k?`[data-k="${f.dataset.k}"]${f.dataset.v!=null?`[data-v="${f.dataset.v}"]`:''}`:null;c.innerHTML=body()+'<div class=row><button data-k=close>Done</button></div>';const ft=c.querySelector('.foot');if(ft){c.lastChild.prepend(...ft.childNodes);ft.remove()}const m=c.querySelector('.tmsg');if(m){m.setAttribute('role','status');c.lastChild.prepend(m)}c.setAttribute('aria-label',c.querySelector('h3')?.textContent||'Details');const t=sel&&c.querySelector(sel);if(t&&!t.disabled)t.focus({preventScroll:true})};
 rr();document.body.append(o);c.querySelector('[data-k=close]').focus({preventScroll:true});
 const close=v=>{o.remove();removeEventListener('keydown',kd);if(w)w.busy--;tSync();if(op?.isConnected)op.focus({preventScroll:true});else if(osel)app.querySelector(osel)?.focus({preventScroll:true});res(v)},kd=e=>{if(e.key==='Escape')return close();
  if(e.key==='Tab'){const f=[...c.querySelectorAll('button:not([disabled]),input,select,textarea')];if(!f.length)return;const a=f[0],z=f.at(-1),cur=document.activeElement;if(e.shiftKey&&(cur===a||!c.contains(cur))){e.preventDefault();z.focus()}else if(!e.shiftKey&&(cur===z||!c.contains(cur))){e.preventDefault();a.focus()}}};addEventListener('keydown',kd);
 o.addEventListener('click',e=>{if(e.target===o)return close();const b=e.target.closest('[data-k]');if(!b||b.disabled)return;if(b.dataset.k==='close')return close();on&&on(b.dataset.k,b,rr,close)});
 o.addEventListener('input',e=>on&&on('input',e.target,rr,close))})}

function tLotSheet(id){const s=S.town,l=tLot(s,id);let msg='',conf='',calc=null,offer=null;
 const head=()=>`<small>${tTag(l)} · ${lotName(l)} · foot traffic ${tStars(l)}${l.flood?' · floods in typhoons':''}</small><h3>${l.shop?BIZ[l.shop.b].n:l.own==='me'?(l.ten==='own'?'Your land':'Your rented lot'):'Empty lot'}</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}<p class=small>Most passers-by come from ${tNear(l)}.</p>`;
 const fcRow=(b,fr)=>{const B=BIZ[b],f=townForecast(s,id,b,{fr,year:1}),c=tSetup(s,b,fr),need=c+(l.own?0:B.own?l.val*1.04:l.rent*2)-s.cash;
  return`<div class=trow><span>${B.n}${fr?' (franchise)':''}<small>setup ${peso(c)}${f.net>0?` · pays back in about ${Math.ceil(c/f.net)} months`:''}${B.own&&l.ten!=='own'?' · needs land you own':''}${need>0?` · <b class=tdn>you need ${pesoK(need)} more</b>`:''}</small></span><span><b class=${tCls(f.net)}>${peso(f.net)}</b><small>${tUse(b,f)}</small></span><button data-k="c:${b}:${fr?1:0}">See deal</button></div>`};
 const rows=()=>BIZ_IDS.map(b=>[b,townForecast(s,id,b,{year:1}).net]).sort((a,b)=>b[1]-a[1]).map(x=>fcRow(x[0])).join('');
 const cDeal=()=>tDealBuild(s,id,calc.b,{p:calc.p,staff:calc.staff,fr:calc.fr,buy:!l.own&&calc.buy,rp:calc.p===tRef(s,calc.b)?tFx(s,'ref',calc.b):0});
 const calcV=()=>{const c=calc,B=BIZ[c.b],free=!l.own,ref=tRef(s,c.b),d=cDeal(),no=B.own&&!(free?c.buy:l.ten==='own');
  return head()+`<h4>${B.n}${c.fr?' (franchise)':''}: what you would gain or lose</h4>
<label class=tlab><span>Price ${B.per||'each'}: <b id=tcp>${peso(c.p)}</b> <small>usual ${peso(ref)}</small></span><input type=range min=${Math.round(ref*.6)} max=${Math.round(ref*1.6)} step=${ref>=1000?50:1} value=${c.p} data-k=cp></label>
${B.st?`<div class=trow><span>Staff<small>${peso(s.wage*(B.wm||1))} a day each, plus SSS, PhilHealth and Pag-IBIG</small></span><span class=stp><button data-k=cs- aria-label="Fewer staff">−</button><b>${c.staff}</b><button data-k=cs+ aria-label="More staff">+</button></span><span></span></div>`:''}
${free?`<div class=trow><span>${c.buy?'Buy the lot':'Rent the lot'}<small>${c.buy?`${peso(l.val*1.04)} with taxes and fees. No rent, and land usually gains value.`:`${peso(l.rent)} a month. You pay 2 months now: advance and deposit.`}</small></span><span></span><button data-k=cbuy>${c.buy?'Rent instead':'Buy instead'}</button></div>`:''}
<div id=tdeal>${tDealCard(d)}</div>
<div class=foot><button class=pri data-k=cgo ${s.cash<d.now||no?'disabled':''}>${free?(c.buy?'Buy and build':'Rent and build'):'Build'} · ${pesoK(d.now)}</button><button data-k=cback>Back</button></div>
${no?`<p class=small>${B.n} needs land you own: buy the lot instead.</p>`:s.cash<d.now?`<p class=small>You have ${peso(s.cash)}. The bank can lend you the rest.</p>`:''}`};
 const fc=()=>{const sh=l.shop,B=BIZ[sh.b],o={p:sh.p,staff:sh.staff,lev:sh.lev,lvl:sh.lvl,fr:sh.fr,rp:tFol(sh)?sh.rp:0},f=townForecast(s,id,sh.b,o),y=townForecast(s,id,sh.b,{...o,year:1});
  return`<div class=trow><span>This month<small>${B.mo||B.rooms?tUse(sh.b,f):`${Math.round(f.cust)} ${B.unit} a day${f.lost>1?`, ${Math.round(f.lost)} turned away: add staff`:''}`}</small></span><span></span><b class=${tCls(f.net)}>${peso(f.net)}</b></div><div class=trow><span>Average month over a year<small>seasons included</small></span><span></span><b class=${tCls(y.net)}>${peso(y.net)}</b></div>`};
 const manage=()=>{const sh=l.shop,B=BIZ[sh.b],ref=tRef(s,sh.b),up=sh.lvl<3?Math.round(tSetup(s,sh.b)*.6):0,a=s.mo?.d&&s.mo.acc[id];
  return`<p>Level ${sh.lvl}${sh.fr?' franchise':''} · ${sh.age?`last month ${peso(sh.net)} profit`:'just opened'}${a?` · this month so far ${signed(sum(a.v.filter(Boolean)))}`:''}</p>${s.mo?.d?'<p class=small>The month is under way: changes start tomorrow.</p>':''}
<label class=tlab><span>Price ${B.per||'each'}: <b id=tpv>${peso(sh.p)}</b> <small>usual ${peso(ref)}</small></span><input type=range min=${Math.round(ref*.6)} max=${Math.round(ref*1.6)} step=${ref>=1000?50:1} value=${sh.p} data-k=price></label>
<div id=tfc>${fc()}</div>
${B.st?`<div class=trow><span>Staff<small>${peso(s.wage*(B.wm||1))} a day each plus SSS, PhilHealth and Pag-IBIG; double in December for the 13th month</small></span><span class=stp><button data-k=st- aria-label="Fewer staff">−</button><b>${sh.staff}</b><button data-k=st+ aria-label="More staff">+</button></span><span></span></div>
<div class=trow><span>You work here<small>You run one shop yourself, so it pays one less wage.</small></span><span></span><button data-k=me aria-pressed=${s.me===id} ${s.me===id?'disabled':''}>${s.me===id?'You work here':'Work here'}</button></div>`:''}
<div class=trow><span>${B.lev.n}<small>${B.lev.d}</small></span><span></span><button data-k=lev aria-pressed=${!!sh.lev}>${sh.lev?'On':'Off'}</button></div>
<div class=row>${up?`<button data-k=up ${s.cash<up?'disabled':''}>Upgrade to level ${sh.lvl+1} (${pesoK(up)})</button>`:''}${l.ten==='rent'?`<button data-k=buy ${s.cash<l.val*1.04?'disabled':''}>Buy the land (${pesoK(l.val*1.04)})</button>`:''}<button data-k=sell>${conf==='sell'?'Tap again to shut it down':`Shut down the shop (get ${pesoK(sh.inv*.4)} back)`}</button></div>
${l.ten==='rent'?`<p class=small>Buying the land saves ${peso(l.rent)} rent a month, about ${(l.rent*12/l.val*100).toFixed(1)}% of its price a year, and land usually gains about 5% a year.</p>`:''}`};
 const landV=()=>{const R=RIVALS[l.own];
  if(l.land==='me')return`<h4>You own this land</h4><p>${R.n} pays you <b>${peso(tRentR(s,l))}</b> a month${tSetMine(s,l)?' (street set: 1.5 times the rent)':''}. Leases renew each January.</p><div class=row>${[['','Renew as is'],['raise','Raise rent 15%'],['evict','Do not renew']].map(([v,n])=>`<button data-k=lr data-v="${v}" aria-pressed=${(l.lr||'')===v}>${n}</button>`).join('')}</div><p class=small>${l.lr==='evict'?`In January the ${BIZ[l.shop.b].n.toLowerCase()} closes and the lot is yours to build on.`:l.lr==='raise'?'A higher rent can push a weak shop to close; then the lot comes back to you.':'Raising the rent earns more but can push a weak shop to close.'}</p><div class=row><button data-k=sland>${conf==='sland'?'Tap again to sell':`Sell the land (${pesoK(l.val*.94)})`}</button></div>`;
  if(l.ten==='own')return`<p class=small>${R.n} owns the land here too, so it is not for sale.</p>`;const d=tDealLand(s,id);return`<h4>Buy the land under it</h4><p class=small>Pay ${peso(d.now)} with taxes and fees, and ${R.n} pays you rent of ${peso(Math.round(d.typ))} a month from the 1st.</p>${tDealCard(d,{inc:'Rent each month'})}<div class=row><button data-k=bland ${s.cash<d.now?'disabled':''}>Buy the land · ${pesoK(d.now)}</button></div>`};
 const rivalV=()=>{const R=RIVALS[l.own],sh=l.shop,ask=tAsk(s,l),mad=(s.mad?.[l.own]??-1)>s.t,ctr=s.ctr&&s.ctr.id===id&&s.ctr.t===s.t?s.ctr.amt:null;if(offer==null)offer=Math.round(ask*.85/1000)*1000;
  return head()+`<p>${R.n} runs this ${BIZ[sh.b].n.toLowerCase()} at ${peso(sh.p)} ${BIZ[sh.b].per||'each'} (usual ${peso(tRef(s,sh.b))}). ${R.n.split(' ')[1]} is ${R.d}.</p>
<h4>Buy the shop</h4><p class=small>${R.n} asks about ${peso(ask)}. ${l.own==='berto'?'Ka Berto takes less when his shop is struggling.':'Madam Lucille wants 30% more than it is worth.'} Offer within 15% and you will hear a price; offer under 60% and ${R.n.split(' ')[1]} will not talk to you for 3 months.</p>
${mad?`<p class=tmsg>${R.n} will not deal with you right now.</p>`:`<label class=tlab><span>Your offer: <b id=tov>${peso(offer)}</b></span><input type=range min=${Math.round(ask*.5/1000)*1000} max=${Math.round(ask*1.1/1000)*1000} step=1000 value=${offer} data-k=ov></label><div id=tdeal>${tDealCard(tDealShop(s,id,offer))}</div><div class=foot><button class=pri data-k=offer ${s.cash<offer?'disabled':''}>Offer ${pesoK(offer)}</button>${ctr?`<button data-k=ctr ${s.cash<ctr?'disabled':''}>Pay their price · ${pesoK(ctr)}</button>`:''}</div>`}
${landV()}<p class=small>Shops of the same kind within 9 tiles split the customers. A cheaper or bigger shop takes a larger share.</p>`};
 const body=()=>{if(calc)return calcV();if(RIVALS[l.own])return rivalV();
  if(!l.own)return head()+`<p>Rent <b>${peso(l.rent)}</b> a month (2 months up front) or buy for <b>${peso(l.val)}</b> plus about 4% in taxes and fees. Tap See deal to check what a business here would gain or lose.</p><h4>An average month here, at the usual price, after rent. Best first</h4>${rows()}${fcRow('milktea',1)}<div class=row><button data-k=rent ${s.cash<l.rent*2?'disabled':''}>Just rent it · ${pesoK(l.rent*2)}</button><button data-k=buy ${s.cash<l.val*1.04?'disabled':''}>Just buy it · ${pesoK(l.val*1.04)}</button></div>`;
  if(!l.shop)return head()+`<p>Cash ${peso(s.cash)}. Tap See deal on a business to check what you would gain or lose, then build. Best first:</p>${rows()}${fcRow('milktea',1)}<p class=small>A franchise costs more but its brand brings 40% more customers, minus a 5% royalty on sales.</p><div class=row>${l.ten==='rent'?`<button data-k=buy ${s.cash<l.val*1.04?'disabled':''}>Buy this lot (${pesoK(l.val*1.04)})</button>`:''}<button data-k=rel>${conf==='rel'?'Tap again to confirm':l.ten==='own'?`Sell the land (${pesoK(l.val*.94)})`:'Give up the lot (deposit back)'}</button></div>`;
  return head()+manage()};
 return tSheet(body,(k,b,rr)=>{let r='';const was=conf;conf='';
  if(k==='input'){const v=+b.value,dk=b.dataset.k;
   if(dk==='price'&&l.shop){townSet(s,id,'p',v);$('#tpv').textContent=peso(l.shop.p);$('#tfc').innerHTML=fc();save()}
   if(dk==='cp'&&calc){calc.p=v;$('#tcp').textContent=peso(v);$('#tdeal').innerHTML=tDealCard(cDeal())}
   if(dk==='ov'&&offer!=null){offer=v;$('#tov').textContent=peso(v);$('#tdeal').innerHTML=tDealCard(tDealShop(s,id,v));const o=document.querySelector('.tsh [data-k=offer]');if(o){o.textContent='Offer '+pesoK(v);o.disabled=s.cash<v}}
   return}
  if(k==='price'||k==='cp'||k==='ov')return;
  if(k.startsWith('c:')){const[,bz,fr]=k.split(':'),B=BIZ[bz];calc={b:bz,fr:+fr,p:tRef(s,bz),staff:B.st,buy:!!B.own}}
  else if(k==='cs-'||k==='cs+'){const B=BIZ[calc.b];calc.staff=clamp(calc.staff+(k==='cs+'?1:-1),B.min||(B.st?1:0),8)}
  else if(k==='cbuy')calc.buy=!calc.buy;
  else if(k==='cback')calc=null;
  else if(k==='cgo'){const c=calc;if(!l.own)r=c.buy?townBuy(s,id):townRent(s,id);if(!r){r=townBuild(s,id,c.b,!!c.fr);if(!r){townSet(s,id,'p',c.p);if(BIZ[c.b].st)townSet(s,id,'staff',c.staff);r=`Your ${BIZ[c.b].n.toLowerCase()} is open! It starts selling ${s.mo?.d?'tomorrow':'when the month starts'}.`;calc=null;snd('build')}}}
  else if(k==='rent')r=townRent(s,id)||'Rented. Now pick a business to build.';
  else if(k==='buy')r=townBuy(s,id)||'You own this land now: no more rent.';
  else if(k==='rel'){if(was==='rel')r=townRelease(s,id)||'Done.';else conf='rel'}
  else if(k==='st-'||k==='st+')townSet(s,id,'staff',l.shop.staff+(k==='st+'?1:-1));
  else if(k==='lev')townSet(s,id,'lev',!l.shop.lev);
  else if(k==='me')townSet(s,id,'me',1);
  else if(k==='up')r=townUpgrade(s,id)||`Level ${l.shop.lvl}: room for more customers. Add staff if people are turned away.`;
  else if(k==='sell'){if(was==='sell')r=townSell(s,id)||'Shop closed.';else conf='sell'}
  else if(k==='offer'||k==='ctr'){const x=townOffer(s,id,k==='ctr'?s.ctr.amt:offer);r=x.msg;if(x.ok){offer=null;snd('build')}}
  else if(k==='bland')r=townBuyLand(s,id)||`You own the land now. ${RIVALS[l.own].n} pays you rent from the 1st of next month.`;
  else if(k==='sland'){if(was==='sland')r=townSellLand(s,id)||'Land sold.';else conf='sland'}
  else if(k==='lr'){townLease(s,id,b.dataset.v);r=b.dataset.v==='raise'?'In January the rent goes up 15%.':b.dataset.v==='evict'?'In January the lease ends and the shop must close.':'The lease renews as it is.'}
  msg=r;save();snd('tap');rr();tSync()})}

function tBank(){const s=S.town;let msg='';
 const body=()=>`<small>Bank and lenders</small><h3>Loans</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}<p>Cash ${peso(s.cash)} · debt ${peso(debtSum(s))}</p>
${s.debts.length?s.debts.map(d=>`<div class=trow><span>${esc(d.n)}<small>${(d.mo*100).toFixed(1)}% a month${d.left?` · ${d.left} payments left`:''}</small></span><span>${peso(d.bal)}<small>pays ${peso(minDue(d))} a month</small></span><span class=stp><button data-k="p:${d.id}:10000" ${s.cash<1?'disabled':''}>Pay ₱10k</button><button data-k="p:${d.id}:all" ${s.cash<1?'disabled':''}>Pay all</button></span></div>`).join(''):'<p class=small>No debts.</p>'}
<h4>Borrow</h4>${['micro','fivesix','sme'].map(k=>{const L=LOANS[k],m=townLimit(s,k);return`<div class=trow><span>${L.n}<small>${k==='micro'?'2.5% a month, paid over 12 months.':L.d}</small></span><span>up to ${peso(m)}</span><span class=stp>${[20000,50000,100000,500000].filter(a=>a<=m).map(a=>`<button data-k="b:${k}:${a}">${pesoK(a)}</button>`).join('')||'<small>Not available</small>'}</span></div>`}).join('')}
<p class=small>Loan payments come out at the end of each month. A missed payment adds a late fee.</p>`;
 return tSheet(body,(k,b,rr)=>{const[a,x,y]=k.split(':');
  if(a==='p'){const d=s.debts.find(d=>d.id===+x);if(d)msg=`Paid ${peso(payDebt(s,d,y==='all'?d.bal:+y))}.`}
  if(a==='b')msg=townBorrow(s,x,+y)||`Borrowed ${peso(+y)}.`;
  save();snd('tap');rr()})}

function tHome(){const s=S.town,P=TOWN_PLACES[s.place];
 return tSheet(()=>`<small>Home</small><h3>Home</h3><p>Living costs are ${peso(P.living)} a month. Loan payments ${peso(sum(s.debts.map(minDue)))}.${s.m%3===2?` Quarterly tax is due this month: about ${peso(townTaxEst(s))}.`:''}</p><div class=row>${TM?'<button class=pri data-k=one>Skip to month end</button>':'<button class=pri data-k=one>Play the month</button><button data-k=three>Run 3 months</button>'}</div>`,(k,b,rr,close)=>close(k==='one'?1:3))}

async function tEnd(n){const s=S.town,w=self.WORLD;if(TBUSY||TM||!s||s.over)return;if(s.ev)return tEvent();TBUSY=1;const reps=[],c0=s.cash,own0=Object.fromEntries(s.lots.map(l=>[l.id,l.shop&&RIVALS[l.own]?l.own:'']));
 for(let i=0;i<n;i++){const r=townMonth(s);if(!r)break;reps.push(r);if(s.ev||s.over)break}
 save();tSync();const r=reps.at(-1);
 if(r&&w){await playTurn(w,{cash:'#tcash',c0,c1:s.cash,banner:k=>reps.length>1?MON3(reps[Math.min(reps.length-1,Math.floor(k*reps.length))].m):`${MON3(r.m)} DAY ${1+Math.floor(k*29)}`,pops:r.shops.map(x=>{const l=tLot(s,x.id);return{x:l.tx+2,y:l.ty,text:pesoK(x.net),col:x.net>=0?'#7dff9a':'#ff8a8a',snd:x.net>0?'coin':''}}).concat(s.lots.flatMap(l=>{const o=l.shop&&RIVALS[l.own]?l.own:'',w=own0[l.id];return o===w?[]:[{x:l.tx+2,y:l.ty+1,text:o?RIVALS[o].n.split(' ').at(-1)+' OPENS':RIVALS[w].n.split(' ').at(-1)+' CLOSES',col:o?'#ffb3b3':'#d7d7ff',snd:o?'alert':''}]}))});if(self.WORLD!==w)return}snd(r&&r.net>=0?'good':'bad');if(r)await tReport(reps);if(self.WORLD!==w)return;if(s.ev&&!s.over)await tEvent();TBUSY=0;if(s.over)go({v:'town'})}

function tReport(reps){const s=S.town,r=reps.at(-1),row=(a,b,v,c)=>`<div class=trow><span>${a}${b?`<small>${b}</small>`:''}</span><span></span><b class=${c||tCls(v)}>${peso(v)}</b></div>`;
 return tSheet(()=>`<small>${PH.MONTHS[r.m]}, year ${Math.floor(r.t/12)+1}</small><h3>Month report</h3>${reps.length===1&&r.days?tRepStrip(r):''}${r.shops.length?(()=>{const b=[...r.shops].sort((a,c)=>c.net-a.net)[0],p=s.hist.at(-2);return`<div class=hl><span>Your shops earned</span><b class=${tCls(r.net)}>${signed(r.net)}</b><small>${p?`${r.net>=p.net?'Up':'Down'} ${peso(Math.abs(r.net-p.net))} from the month before. `:''}Best: ${BIZ[b.b].n}, ${lotName(tLot(s,b.id))}, ${peso(b.net)}</small></div>`})():`<div class=hl><span>No shops yet</span><b>${peso(0)}</b><small>Rent a lot and build a shop to start earning.</small></div>`}${reps.length>1?`<p class=small>${reps.map(x=>`${PH.MONTHS[x.m]} ${pesoK(x.net)}`).join(' · ')}</p>`:''}
<h4>Your shops</h4>${r.shops.map(x=>`<div class=trow><span>${BIZ[x.b].n}<small>${lotName(tLot(s,x.id))} · sales ${peso(x.rev)}, costs ${peso(x.rev-x.net)}</small></span><span>${BIZ[x.b].mo||BIZ[x.b].rooms?tUse(x.b,{cust:x.cust,cap:BIZ[x.b].rooms}).replace(/ of \S+/,''):`${Math.round(x.cust)} a day`}<small>${x.lost>1?`${Math.round(x.lost)} turned away`:''}</small></span><b class=${tCls(x.net)}>${peso(x.net)}</b></div>`).join('')||'<p class=small>No shops yet.</p>'}
${r.rentIn?row('Rent from your tenants','',r.rentIn):''}${row(r.rentIn?'Shops, lots and rent, total':'Shops and lots, total','',r.net)}${row('Living costs','',-r.living)}${r.tax?row('BIR tax','paid each quarter',-r.tax):''}${r.debt.paid?row('Loan payments',`interest ${peso(r.debt.interest)}`,-r.debt.paid):''}
${r.notes.length?`<h4>Notes</h4><ul class=notes>${r.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}${r.rv.length?`<h4>Rivals</h4><ul class=notes>${r.rv.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}
<p><b>Cash now ${peso(s.cash)}</b></p>`)}

const tSpot=w=>{const p=w.p,m=w.map;for(let r=4;r<9;r++)for(let dx=-r;dx<=r;dx++)for(const dy of[r-Math.abs(dx),Math.abs(dx)-r]){const x=p.x+dx,y=p.y+dy;if(w.free(x,y)&&PX.path(m.solid,m.W,m.H,[x,y],[p.x,p.y]))return[x,y]}return null};
const tEvLook=who=>{const h=[...who].reduce((a,c)=>a+c.charCodeAt(0),0);return{skin:['#c68642','#8d5524','#e0ac69','#f1c9a0'][h%4],hair:['#2b1d14','#1d1b2e','#b9b9b9'][h%3],style:['short','long','bun','cap'][h%4],hat:'#3fae5a',shirt:['#4c8dff','#3fae5a','#ff9f1c','#c94f7c','#8c5a8a'][h%5],pants:'#3a3f58'}};
async function tEvent(){const s=S.town,w=self.WORLD,e=townEvent(s);if(!e||!w)return;TBUSY=1;const who=T_WHO[e.who]||'Someone',sp=['nature','phone'].includes(e.who)?null:tSpot(w);
 if(sp){w.addNpc({id:'ev',name:who,x:sp[0],y:sp[1],look:e.who==='lucille'?T_NPCS[2].look:tEvLook(e.who)});await w.approach('ev')}
 const os=e.opts(s),ord=os.map((_,i)=>i).sort(()=>Math.random()-.5),k=await w.say(who,e.text(s),ord.map(i=>os[i].l));const msg=townChoose(s,ord[k]);w.removeNpc('ev');save();tSync();
 await w.say('',`${msg} ${e.lesson?'Lesson: '+e.lesson:''}`.trim());TBUSY=0;if(s.over)go({v:'town'})}

function tChart(s){const h=s.hist,n=h.length;if(n<2)return'';const tg=townTarget(s),avg=h.map((_,i)=>{const a=h.slice(Math.max(0,i-11),i+1);return sum(a.map(x=>x.net))/a.length}),
 v=h.map(x=>x.net).concat(avg,[tg,0]),hi=Math.max(...v),lo=Math.min(...v),W=600,H=210,X=i=>24+i*(W-48)/(n-1),Y=x=>H-20-(x-lo)/(hi-lo||1)*(H-44);
 return`<svg viewBox="0 0 ${W} ${H}" class=tch role=img aria-label="Monthly profit and its 12-month average against the target"><line x1=24 x2=${W-24} y1=${Y(0)} y2=${Y(0)} class=tz /><line x1=24 x2=${W-24} y1=${Y(tg)} y2=${Y(tg)} class=ttg /><text x=${W-26} y=${Y(tg)-7} text-anchor=end class=ttx>Target ${pesoK(tg)}</text><polyline points="${h.map((x,i)=>X(i).toFixed(1)+','+Y(x.net).toFixed(1)).join(' ')}" class=tl1 /><polyline points="${avg.map((x,i)=>X(i).toFixed(1)+','+Y(x).toFixed(1)).join(' ')}" class=tl2 /></svg><p class=small>Thin line: profit each month. Thick line: the 12-month average.</p>`}

function tEndScreen(){const s=S.town,P=TOWN_PLACES[s.place],tg=townTarget(s),win=s.over==='win',best=Math.max(0,...s.hist.map((_,i)=>i>=11?sum(s.hist.slice(i-11,i+1).map(x=>x.net))/12:-Infinity));
 if(!s.rec){s.rec=1;S.ms.town=S.ms.town||{};if(s.stars>(S.ms.town[s.place]||0))S.ms.town[s.place]=s.stars;save();hdr()}
 const msg=win?`Your shops averaged ${peso(townAvg(s))} a month over the last 12 months, above the ${peso(tg)} target, in ${(s.win/12).toFixed(1)} years. ★★★ needs 4 years or less, ★★ needs 7.`
  :s.over==='bankrupt'?'Cash ran out and no lender would cover the gap. Keep a buffer for rent, wages, living costs and the quarterly tax, and borrow only for shops that earn more than the loan costs.'
  :`Ten years passed. Your best 12-month average was ${peso(best)} a month, against a target of ${peso(tg)}.`;
 app.innerHTML=`<div class="res${win?' win':''}"><small>${P.n} · ${TOWN_STARTS[s.start].n}</small><div class=big>${win?popStars(s.stars):'No stars this time'}</div><h2>${win?'You hit the target!':s.over==='bankrupt'?'Bankrupt':'Time is up'}</h2><p>${msg}</p>${tChart(s)}<div class=row><button class=pri data-k=again>Play again</button><button data-a=hub>Back to town</button></div></div>`;
 if(win){burst();starSnd(s.stars)}else snd('bad');
 app.onclick=e=>{if(e.target.closest('[data-k=again]')){s.ack=1;save();go({v:'town'})}}}
