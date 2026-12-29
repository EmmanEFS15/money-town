/* Money Town: Chicken Shop, the fourth mode (v10).
   Engine (this part): pure ck* functions over a plain-JSON state s. They never touch S, save, toasts, sounds or the DOM,
   and their randomness comes only from rnd(s)/rpick(s,a) in ph.js, so saves replay exactly and check.js can run them in Node.
   Top-level code only defines things. Spec: docs/2026-12-26-chicken-shop-design.md. Engine map for the view: v10map/map-engine.md. */

/* ---------- tables (spec sections 2 to 4). Values the spec calls tuning values live in CK_STARTS, CK_TYPES, CK_SLOT, CK_DAYW, CK_MK, CK_PROMO, CK_EVENTS (p) and CK_T. ---------- */
const CK_DAY=660; // open 10:00 to 21:00; one ckTick = one game minute
const CK_STARTS={
 court:{n:'Mall food-court stall',place:'manila',setup:285000,cash:60000,staff:2,prep:350,frz:800,chl:400,tables:0,seats:0,shared:1,q:8,fryers:1,cookers:1,
  rent:45000,pct:.08,royalty:0,fund:0,util:350,living:10000,rating:3.5,rain:.9,wage:755,st:['fry','till'],
  base:{st:150,of:196,fa:138},app:35,rival:{n:"Tita Lorna's Fried Chicken",who:'Tita Lorna',p:85,r:3.7}},
 road:{n:'Roadside shop near a school',place:'prov',setup:360000,cash:50000,staff:2,prep:300,frz:800,chl:400,tables:3,seats:12,shared:0,q:10,fryers:1,cookers:1,
  rent:18000,pct:0,royalty:0,fund:0,util:300,living:7000,rating:3.5,rain:.7,wage:560,st:['fry','till'],
  base:{st:221,of:156,fa:78},app:26,rival:{n:'Manok ni Mang Tonyo',who:'Mang Tonyo',p:79,r:3.6}},
 fran:{n:'Franchise outlet',place:'manila',setup:470000,cash:80000,staff:4,prep:600,frz:1200,chl:600,tables:6,seats:24,shared:0,q:10,fryers:2,cookers:2,
  rent:35000,pct:0,royalty:.05,fund:.02,util:450,living:10000,rating:4,rain:.9,wage:755,st:['fry','bread','till','serve'],fran:'Crunchy Juan',
  base:{st:197,of:282,fa:211},app:56,rival:{n:'Pakpak Express',who:'Ms. Dela Paz',p:92,r:4}}};
const CK_MENU={one:{n:'1-piece meal',p:89},two:{n:'2-piece meal',p:159},bucket:{n:'6-piece bucket',p:429},rice:{n:'Extra rice',p:20},
 fries:{n:'Fries',p:55},slaw:{n:'Coleslaw',p:35},soda:{n:'Soft drink',p:35},tea:{n:'Iced tea',p:25}};
// Recipe choices: c = cost (pesos a piece, a cup or a meal), t = taste points, sp = breading speed, cr = crumbs into the oil.
// The marinade's c is paid through spices and the breading's through flour (breading mix) bought into the dry store: a piece uses c ÷ (cheap unit price) of it.
const CK_RECIPE={
 mar:{basic:{n:'Basic (salt, pepper)',c:1,t:0},garlic:{n:'Garlicky Pinoy (garlic, calamansi, patis)',c:2.5,t:8},spicy:{n:'Spicy (labuyo, paprika)',c:2,t:5}},
 bread:{thin:{n:'Thin flour',c:1.5,t:0,sp:1,cr:1},double:{n:'Double-dip',c:3,t:5,sp:1/1.5,cr:1.5},corn:{n:'Cornstarch crisp',c:4,t:10,sp:1,cr:1.4}},
 gravy:{light:{n:'Light',c:1,t:0},rich:{n:'Rich (50% more a cup)',c:1.5,t:5}},
 unl:{0:{n:'One cup per meal'},1:{n:'Unlimited gravy'}},
 rice:{plain:{n:'Plain',c:0,t:0},garlic:{n:'Garlic rice (+₱2 a cup)',c:2,t:4}},
 ketchup:{free:{n:'Free'},paid:{n:'₱10'}},hot:{free:{n:'Free'},paid:{n:'₱10'}},mayo:{free:{n:'Free'},paid:{n:'₱10'}}};
const CK_FRAN_FIXED=['mar','bread','gravy','rice'];
// Stock: unit = units per pack, p = pack price from [cheap, steady, emergency], life = shelf life in days (others keep past day 90), cat = report cost line
const CK_STOCK={
 chicken:{n:'Chicken',u:'pieces',life:21,cat:'chicken'},
 rice:{n:'Rice',u:'cups',unit:375,pack:'25 kg sack',p:[1250,1300,1500],cat:'sides'},
 gravy:{n:'Gravy mix',u:'cups',unit:40,pack:'1 kg gravy mix',p:[110,120,150],cat:'sides'},
 fries:{n:'Frozen fries',u:'servings',unit:20,pack:'2 kg bag',p:[430,450,560],cat:'sides'},
 slaw:{n:'Coleslaw',u:'cups',unit:20,pack:'tub of 20 cups',p:[180,200,260],life:3,cat:'sides'},
 soda:{n:'Soft drinks',u:'bottles',unit:24,pack:'case of 24',p:[360,380,480],cat:'drinks'},
 tea:{n:'Iced tea',u:'cups',unit:50,pack:'powder for 50 cups',p:[200,220,280],cat:'drinks'},
 pack:{n:'Packaging',u:'sets',unit:100,pack:'100 sets (boxes, cups, utensils, bags)',p:[600,650,800],cat:'pack'},
 flour:{n:'Flour and breading mix',u:'kg',unit:25,pack:'25 kg sack',p:[1500,1600,1900],life:60,cat:'recipe'},
 spice:{n:'Spices',u:'kg',unit:1,pack:'1 kg pack',p:[250,270,320],life:45,cat:'recipe'},
 oil:{n:'Cooking oil',u:'tins',unit:1,pack:'17 L tin',p:[1850,1900,2200],cat:'oil'},
 lpg:{n:'LPG',u:'tanks',unit:1,pack:'11 kg tank',p:[1150,1200,1400],cat:'lpg'}};
const CK_SRC=[{k:'cheap',n:'Wholesale market',lead:1,min:1,terms:0},{k:'steady',n:'Food distributor',lead:2,min:2,terms:15},{k:'super',n:'Supermarket',lead:0,min:1,terms:0}];
const CK_CHICK={market:{k:'market',n:'Market dealer',price:28,lead:1,min:1,terms:0,unit:1},farm:{k:'farm',n:'Farm distributor',price:31,lead:2,min:100,terms:15,unit:1,bulk:900,bp:28},
 comm:{k:'comm',n:'Commissary',price:33,lead:1,min:1,terms:15,unit:1},super:{k:'super',n:'Supermarket',price:38,lead:0,min:1,terms:0,unit:1}};
// Customers. main: [item, chance]; ex: [item, chance, each]; bud: pesos (a person for families); pat: minutes; eat: chance to eat in; like: taste points
const CK_TYPES={
 st:{n:'Student',party:[1,1],main:[['one',.8],['two',.2]],ex:[['rice',.3],['tea',.4],['fries',.15]],bud:150,pat:12,eat:.5,dine:15,like:{spicy:8,unl:6}},
 of:{n:'Office worker',party:[1,1],main:[['one',.5],['two',.5]],ex:[['soda',.5],['rice',.3],['slaw',.15]],bud:200,pat:12,eat:.6,dine:15,like:{garlic:6}},
 fa:{n:'Family',party:[3,5],main:[['bucket',.7],['two',.3,1]],ex:[['rice',1,1],['fries',.5],['soda',.6,1],['slaw',.3]],bud:180,pat:20,eat:.75,dine:25,like:{garlic:6,spicy:-6,unl:4}},
 rd:{n:'Delivery rider',party:[1,1],main:[['one',.5],['two',.5]],ex:[['soda',.5],['rice',.3],['slaw',.15]],pat:10,like:{garlic:6}}};
// Arrival weight in each half hour from 10:00 (22 slots), normalised so a type's day sums to 1
const CK_SLOT={
 st:[.47,.47,.61,1.1,1.3,1.23,.96,.68,.61,.68,1.38,1.52,1.52,1.3,.89,.68,.68,.68,.61,.53,.47,.4],
 of:[.46,.53,.67,1.51,1.93,1.79,1.23,.6,.46,.46,.6,.67,.67,.6,.6,.67,1.09,1.23,.95,.67,.46,.39],
 fa:[.39,.39,.46,.74,.95,.95,.81,.53,.46,.46,.67,.74,.74,.67,.74,.88,1.51,1.79,1.79,1.37,.81,.53]};
const CK_W=(()=>{const W={};for(const k in CK_SLOT){const a=CK_SLOT[k],tot=a.reduce((x,y)=>x+y,0)*30;W[k]=a.map(v=>v/tot)}W.all=W.st.map((v,i)=>(v+W.of[i]+W.fa[i])/3);return W})();
const CK_DAYW={st:{wk:1,we:.35},of:{wk:1,we:.35},fa:{wk:.7,we:1.7}}; // weekday / weekend weight for each type
const CK_RUSH=[['lunch',90,210],['merienda',300,420],['dinner',480,600]];
const CK_SHIFT={open:{n:'Opening, 10:00 to 18:00',a:0,b:480,h:8},close:{n:'Closing, 13:00 to 21:00',a:180,b:660,h:8},all:{n:'Whole day, 10:00 to 21:00',a:0,b:660,h:11},off:{n:'Day off',a:0,b:0,h:0}};
const CK_ST={till:'Till',bread:'Breading',fry:'Fryer',serve:'Serving and tables',clean:'Cleaning'};
const CK_NEAR={till:['serve','bread','fry','clean'],serve:['till','clean','bread','fry'],bread:['fry','till','serve','clean'],fry:['bread','till','serve','clean'],clean:['serve','till','bread','fry']};
const CK_NAMES=['Ana','Ben','Carlo','Dina','Elmer','Fe','Gino','Hazel','Iris','Jun','Kris','Lito','Mila','Nonoy','Olive','Paolo','Queenie','Rey','Sheila','Toto','Vince','Weng','Yna','Zaldy','Bea','Cora','Dodong','Ely','Joy','Marlon','Rowena','Jessa'];
// Marketing: pull = extra share of each type at full strength; it builds over a few days and fades when stopped
// (lever balance 12-29, see map-engine.md section 10: flyers ₱200 a day and pull .3, page posts .03, loyalty pull .1/.1/.05 with CK_T.loyal)
const CK_MK={tarp:{n:'Tarpaulin sign',once:1500,pull:{st:.05,of:.05,fa:.05}},fly:{n:'Flyers',day:200,pull:{school:{st:.3},office:{of:.3}}},
 post:{n:'Page posts',day:0,pull:{st:.03,of:.03,fa:.03}},ads:{n:'Boosted ads',pull:.2},loyal:{n:'Loyalty stamp card',pull:{st:.1,of:.1,fa:.05}}};
const CK_PROMO={tue2:{n:'2-piece Tuesday (20% off 2-piece meals on Tuesdays, 1:30 to 3 pm)',at:[210,300],pull:{st:.7,of:.7,fa:.7}},student:{n:'Student discount (10% off for students)',pull:{st:.35}},
 tea:{n:'Free iced tea with a meal at merienda',pull:{st:.12,of:.06}}};
const CK_APPS={a:{n:'Busog Go',comm:.2,share:.4},b:{n:'Tikim Express',comm:.3,share:.6}};
const CK_UP={fryer:{n:'Second fryer',cost:45000,only:'road'},frz:{n:'Bigger freezer (+200 pieces)',cost:25000},chl:{n:'Bigger chiller (+100 pieces)',cost:18000},tables:{n:'2 more tables',cost:8000,only:'road'}};
// Events: p = daily odds (some depend on the state, see ckOdds)
const CK_EVENTS=[{id:'bird',n:'Bird-flu scare',p:.01},{id:'oil',n:'Oil price hike',p:.015},{id:'typhoon',n:'Typhoon day',p:.03},{id:'power',n:'Power interruption',p:.04},
 {id:'sick',n:'Sick day',p:.03},{id:'exam',n:'Exam week',p:.02},{id:'fiesta',n:'Fiesta or mall sale weekend',p:.15},{id:'viral',n:'Viral review',p:.02},
 {id:'pests',n:'Pests',p:.2},{id:'inspect',n:'Sanitary inspection',p:1/30},{id:'war',n:"Rival's promo war",p:1/21}];
const CK_FAULT={clean:'dirty shop',oil:'dark oil',storage:'pests in the stockroom',certs:'staff without a health certificate'};
const CK_SAY={wait:'Ang haba ng pila!',crisp:'Ang lutong!',nogravy:'Walang gravy?!',pricey:'Ang mahal naman!',dirty:'Ang dumi ng mesa.',cold:'Malamig na ang manok.',
 out:'Ubos na pala!',walk:'Ang tagal, alis na ako!',sulit:'Sulit! Babalik ako.',dark:'Sunog ang manok!'};
const CK_T={ // tuning values for the kitchen, staff and shop
 riceAt:25,gravyAt:5,                         // rule 2: start rice below 25 cups (spec said 10; tuned, see map-engine.md Balance) and gravy below 5
 gas:800,gasIdle:.3,swap:10,                 // LPG per tank (fryer-minutes cooking), burn per idle minute, minutes to fit a spare
 oilDrop:1,oilFries:.3,filter:4,filterMax:90,change:15, // oil quality lost per full batch (x crumbs), per fries basket; filter gain (4: about a tin's cost per point) and cap; minutes off for a change
 fry2:24,                                     // minutes a chicken batch takes when the fryers cooking chicken outnumber the cooks (ckCooks); 12 otherwise
 small:.05,                                   // market dealer: up to this share of a delivery is undersized and cannot be sold ("sizes vary")
 grease:.6,greaseMin:.01,dirtPer:1.5,closeClean:30,closedClean:40,dirtyAt:50, // kitchen grease per batch and per open minute, dining dirt per diner
 friesBasket:6,friesLife:20,riceBatch:30,riceMin:40,gravyBatch:20,gravyMin:10,quick:30,run:30,
 learn:.00005,slowTill:1.4,hand:.5,ride:8,cond:1,sauceBuy:.1,loyal:.04,unlGravy:1.5,closeMin:20, // hand = serving minutes to hand over one order; closeMin = closing clean-up (rule 7)
 // loyal: chance an order with a 1-piece meal is the free one (10 stamps earn one, but most cards are never filled or redeemed: about 4 in 10 are)
 appDrop:.03,appUp:.01, // app rating: lost each time a rider waits past their patience, gained with a quick pickup (5 minutes or less)
 fine:2000,pest:3000,filterCost:150,cert:300,maxStaff:8,breakMin:30,tableSeats:4};

/* ---------- small read helpers ---------- */
const ckRush=t=>{for(const r of CK_RUSH)if(t>=r[1]&&t<r[2])return r[0];return''};
const ckClock=t=>{const m=600+Math.min(t,CK_DAY);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
// Calendar: day 1 is Monday 15 June 2026. dow follows Date.getDay (0 = Sunday). m is 0-based (5 = June).
function ckDate(s,day=s.day){const D=new Date(Date.UTC(2026,5,14+day)),d=D.getUTCDate(),m=D.getUTCMonth(),dow=D.getUTCDay(),last=new Date(Date.UTC(2026,m+1,0)).getUTCDate();
 return{dow,d,m,label:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dow]+' '+d+' '+PH.MONTHS[m],payday:d===15||d===last,school:dow>=1&&dow<=5}}
const ckHave=(s,k)=>{const v=s.stock[k];return Array.isArray(v)?v.reduce((a,b)=>a+b.n,0):v};
function ckTake(s,k,n){let got=0;const v=s.stock[k];if(!(n>0))return 0;
 if(!Array.isArray(v)){got=Math.min(n,v);s.stock[k]=v-got}
 else while(got<n&&v.length){const b=v[0],x=Math.min(n-got,b.n);b.n-=x;got+=x;if(b.n<=1e-9)v.shift()}
 if(k!=='oil'&&k!=='lpg'&&s.dd)s.dd.cogs+=got*(s.avg[k]||0);return got}
function ckPut(s,k,n,c){const have=ckHave(s,k);if(c!=null&&have+n>0)s.avg[k]=(have*(s.avg[k]||0)+n*c)/(have+n);const v=s.stock[k];
 if(Array.isArray(v)){const b=v[v.length-1];if(b&&b.d===s.day)b.n+=n;else v.push({n,d:s.day})}else s.stock[k]=v+n}
function ckOut(s,k,a){if(!(a>0))return;s.cash-=a;s.acc.out[k]=(s.acc.out[k]||0)+a}
function ckIn(s,k,a){if(!(a>0))return;s.cash+=a;s.acc.in[k]=(s.acc.in[k]||0)+a}
const ckBack=s=>s.cash-s.cash0-debtSum(s)-s.bills.reduce((a,b)=>a+b.amt,0);
const ckStock=s=>({chicken:ckHave(s,'chicken'),chill:s.stock.chill,rice:s.stock.rice,gravy:s.stock.gravy,fries:s.stock.fries,slaw:ckHave(s,'slaw'),
 soda:s.stock.soda,tea:s.stock.tea,pack:s.stock.pack,oil:s.stock.oil,lpg:s.stock.lpg,flour:ckHave(s,'flour'),spice:ckHave(s,'spice')});
// Dry-store use a piece: spices for the marinade, flour for the breading (kg), at the recipe's cost ÷ the cheap unit price
const ckUse=(s,k)=>{const I=CK_STOCK[k==='mar'?'spice':'flour'];return CK_RECIPE[k][s.rec[k]].c*I.unit/I.p[0]};
// Every piece in stock: freezer, marinating, chiller, quick marinade, breaded, frying, holding
const ckPieces=s=>ckHave(s,'chicken')+s.stock.chill+s.qm.reduce((a,b)=>a+b.n,0)+s.qr+s.br.n+s.fry.reduce((a,f)=>a+(f.b&&!f.b.fr?f.b.n:0),0)+s.hold.reduce((a,h)=>a+h.n,0);
const ckHoldN=s=>s.hold.reduce((a,h)=>a+h.n,0);
const ckFriesN=s=>s.fr.reduce((a,h)=>a+h.n,0);
function ckLimit(s,k){const bal=s.debts.filter(d=>d.k===k).reduce((a,d)=>a+d.bal,0);return Math.max(0,Math.floor((k==='micro'?150000:k==='fivesix'?50000:0)-bal))}
// Suppliers for one kind of stock. Index 0 is the cheap next-morning source (the market dealer, or the commissary for the franchise).
function ckSup(s,item){
 if(item==='chicken'){const b=s.fx.bird>0?.85:1,L=CK_STARTS[s.start].fran?[CK_CHICK.comm,CK_CHICK.super]:[{...CK_CHICK.market,price:s.mp},CK_CHICK.farm,CK_CHICK.super];
  return L.map(x=>({...x,price:Math.round(x.price*b*100)/100,bp:x.bp&&Math.round(x.bp*b*100)/100}))}
 const I=CK_STOCK[item];if(!I||!I.p)return[];const m=item==='oil'&&s.fx.oil>0?1.2:1;
 return CK_SRC.map((x,i)=>({k:x.k,n:x.n,price:Math.round(I.p[i]*m),lead:x.lead,min:x.min,terms:x.terms,unit:I.unit}))}
const ckUnit=(s,item,i=0)=>{const x=ckSup(s,item)[i];return x?x.price/x.unit:0};
// Cost of one serving at the cheap supplier's prices, with the recipe
function ckCost(s,item){const R=s.rec,piece=ckUnit(s,'chicken')+CK_RECIPE.mar[R.mar].c+CK_RECIPE.bread[R.bread].c,cond=['ketchup','hot','mayo'].filter(k=>R[k]==='free').length*CK_T.cond,
  rice=ckUnit(s,'rice')+CK_RECIPE.rice[R.rice].c,gravy=ckUnit(s,'gravy')*CK_RECIPE.gravy[R.gravy].c*(R.unl?CK_T.unlGravy:1);
 const C={one:piece+rice+gravy+cond,two:2*piece+rice+gravy+cond,bucket:6*piece+cond,rice,fries:ckUnit(s,'fries'),slaw:ckUnit(s,'slaw'),soda:ckUnit(s,'soda'),tea:ckUnit(s,'tea')};
 return Math.round((C[item]||0)*100)/100}
// 2-piece Tuesday is on now: a Tuesday, within the deal's hours (CK_PROMO.tue2.at, minutes from 10:00)
const ckTue2=s=>s.promo==='tue2'&&s.dow===2&&s.t>=CK_PROMO.tue2.at[0]&&s.t<CK_PROMO.tue2.at[1];
// Price a customer pays for one item now (promos and flash promo included)
function ckPrice(s,k,ty){let p=s.menu[k];if(s.flash>0)p*=.9;if(s.promo==='student'&&ty==='st')p*=.9;if(k==='two'&&ckTue2(s))p*=.8;return Math.round(p*100)/100}
const ckPromoOn=s=>s.flash>0||s.promo==='student'||ckTue2(s)||s.promo==='tea'&&ckRush(s.t)==='merienda';
// Recipe base taste (0 to 95) and a customer type's likes (up to ±10)
function ckBase(s){const R=s.rec;let b=60+CK_RECIPE.mar[R.mar].t+CK_RECIPE.bread[R.bread].t+CK_RECIPE.gravy[R.gravy].t+CK_RECIPE.rice[R.rice].t;
 for(const k of['ketchup','hot','mayo'])b+=R[k]==='free'?1:k==='ketchup'?-3:0;return Math.min(95,b)}
function ckLike(s,ty){const L=CK_TYPES[ty].like||{},R=s.rec;let x=0;if(R.mar==='garlic')x+=L.garlic||0;if(R.mar==='spicy')x+=L.spicy||0;if(R.unl)x+=L.unl||0;return clamp(x,-10,10)}
const ckFresh=age=>age<=40?1:Math.max(.6,1-.4*(age-40)/50);
const ckOilF=q=>q>=60?1:q>=30?.75+.25*(q-30)/30:.5;
const ckSp=(sk,en,mo)=>(.7+.1*sk)*(en>=50?1:.7+.3*Math.max(0,en)/50)*(mo>=40?1:.85+.15*Math.max(0,mo)/40);
const ckOnRoster=(s,p)=>p.sh!=='off'&&p.id!==s.sick;
// Cooks now: everyone working (on shift, not on a break), you included when working a station, less one who stays at the counter; at least 1. Each fryer cooking chicken needs its own.
const ckCooks=s=>Math.max(1,s.staff.filter(p=>p.pl==='work').length+(s.me?1:0)-1);
// Minutes a chicken batch put in fryer f now takes: CK_T.fry2 when the other fryers cooking chicken already take every cook, else 12 (reads only)
const ckFryLen=(s,f)=>s.fry.filter(x=>x!==f&&x.b&&!x.b.fr).length>=ckCooks(s)?CK_T.fry2:12;
const ckTally=(s,k)=>{s.dd.cm[k]=(s.dd.cm[k]||0)+1};
const ckPois=(s,l)=>{if(!(l>0))return 0;const L=Math.exp(-l);let k=0,p=rnd(s);while(p>L){k++;p*=rnd(s)}return k};

/* ---------- a new game ---------- */
function ckPerson(s,st){const S0=CK_STARTS[s.start],sk={};for(const k in CK_ST)sk[k]=1+Math.floor(rnd(s)*3);
 const best=st||rpick(s,Object.keys(CK_ST));sk[best]=Math.min(5,sk[best]+1+Math.floor(rnd(s)*2));
 const used=[...s.staff,...s.cand].map(p=>p.name),free=CK_NAMES.filter(n=>!used.includes(n)),tot=Object.values(sk).reduce((a,b)=>a+b,0);
 const wage=Math.max(S0.wage,Math.round((S0.wage+15*(tot-10))/5)*5);s.sid++;
 return{id:s.sid,name:rpick(s,free.length?free:CK_NAMES),wage,pay:wage,sk,rel:Math.round((.6+.4*rnd(s))*100)/100,en:100,mo:70,st:best,sh:'all',pl:'off',at:best,brk:0,bz:0,brks:0,cert:0,quit:0}}
const ckFryer=()=>({q:100,b:null,off:0,sw:0,gas:CK_T.gas});
function ckNew(start,seed){const S0=CK_STARTS[start];if(!S0)return null;const P=S0.prep;
 const s={v:1,start,seed:seed|0,day:1,t:0,phase:'plan',over:null,stars:0,
  cash:S0.cash,cash0:S0.cash,setup:S0.setup,frz:S0.frz,chl:S0.chl,tables:S0.tables,ups:[],
  menu:Object.fromEntries(Object.keys(CK_MENU).map(k=>[k,CK_MENU[k].p])),appMul:1,app:{a:{on:0,rt:4.5},b:{on:0,rt:4.5}},
  rec:S0.fran?{mar:'garlic',bread:'double',gravy:'rich',unl:0,rice:'garlic',ketchup:'free',hot:'free',mayo:'free'}:{mar:'basic',bread:'thin',gravy:'light',unl:0,rice:'plain',ketchup:'free',hot:'free',mayo:'free'},
  promo:null,mk:{tarp:0,fly:'',post:0,ads:0,loyal:0},mkl:{tarp:0,fly:0,post:0,ads:0,loyal:0,tue2:0,student:0,tea:0},mar:P,
  stock:{chicken:[{n:P,d:1}],chill:P,rice:Math.round(2.5*P),gravy:2*P,fries:Math.round(.3*P),slaw:[{n:Math.round(.15*P),d:1}],soda:Math.round(.75*P),tea:Math.round(.5*P),pack:P,/* about 2 days of use at P pieces a day */oil:2,lpg:1,flour:[],spice:[]},
  avg:{},orders:[],bills:[],debts:[],nid:0,staff:[],cand:[],sid:0,fry:[],me:null,meEn:100,
  rv:{n:S0.rival.n,who:S0.rival.who,p:S0.rival.p,lp:S0.rival.p,r:S0.rival.r,war:0},rh:Array(100).fill(S0.rating),ri:0,rating:S0.rating,
  dirt:0,grease:0,dirty:0,pests:0,shut:0,faults:[],fx:{bird:0,oil:0,exam:0,fiesta:0,vd:0,vm:0},mp:28,mpb:28,shr:.5,
  wk:{q:1,till:0,wait:0,seat:1,out:1},tot:{init:0,bought:0,sold:0,thrown:0,spoiled:0},acc:{in:{sales:0,loan:0},out:{}},log:[],last:null,
  cus:[],cid:0,tc:0,apo:[],hold:[],br:{n:0,k:0,p:0},qm:[],qr:0,fr:[],rice:{c:0,b:[]},grv:{c:0,b:null},tabs:[],
  flash:0,cln:0,ew:0,pr:0,hp:0,rain:0,closed:0,pw:null,insp:-1,sick:0,dow:1,dm:null,dd:null};
 for(let i=0;i<S0.fryers;i++)s.fry.push(ckFryer());
 for(const st of S0.st){const p=ckPerson(s,st);p.wage=p.pay=S0.wage;s.staff.push(p)}
 for(let i=0;i<3;i++)s.cand.push(ckPerson(s,null));
 s.avg.chicken=ckSup(s,'chicken')[0].price;for(const k in CK_STOCK)if(CK_STOCK[k].p)s.avg[k]=CK_STOCK[k].p[0]/CK_STOCK[k].unit;
 s.stock.flour.push({n:Math.round(3*P*ckUse(s,'bread')*10)/10,d:1});s.stock.spice.push({n:Math.round(3*P*ckUse(s,'mar')*100)/100,d:1}); // 3 days, so chicken ordered on day 1 (sold on day 3) can still be breaded
 s.mp=Math.round(s.mpb*(.95+.1*rnd(s))*100)/100;s.tot.init=ckPieces(s);return s}

/* ---------- money in and out: everything goes through ckIn/ckOut, logged into s.acc until the next report ---------- */
function ckRescue(s){if(s.cash>=0)return'';const need=-s.cash,amt=Math.ceil(need/1000)*1000;
 for(const k of['micro','fivesix'])if(ckLimit(s,k)>=need){const d=addLoan(s,k,amt);if(ckDate(s).d>=16)d.fresh=1;s.acc.in.loan+=amt; // fresh: the first payment waits for the 1st after next (debtMonth skips it once)
  return k==='micro'?'You were short, so a microfinance loan covered it.':'You were short and the microfinance limit was used up, so a 5-6 lender covered it at 20% for two months.'}
 s.over='bankrupt';return'You ran out of cash and no one would lend you more.'}

/* ---------- deliveries ---------- */
function ckDeliver(s,o){let q=o.q;
 if(o.sk==='market'&&rnd(s)<.1){q=Math.floor(q*(.6+.3*rnd(s)));if(s.dd)s.dd.ev.push(`The market dealer came short: ${q} of ${o.q} pieces.`)}
 const amt=q*o.c,I=CK_STOCK[o.k];
 if(amt>0){if(o.terms)s.bills.push({amt,due:s.day+o.terms,n:o.n});else ckOut(s,I.cat,amt)}
 if(o.k!=='chicken'){ckPut(s,o.k,q,o.c);return}
 s.tot.bought+=q;
 if(o.sk==='market'){const sm=Math.floor(q*CK_T.small*rnd(s)); // the market dealer's sizes vary: undersized pieces are paid for but cannot be sold
  if(sm>0){q-=sm;s.tot.spoiled+=sm;if(s.dd){s.dd.spoiled.chicken=(s.dd.spoiled.chicken||0)+sm;s.dd.notes.push(`${sm} pieces from the market dealer were too small to sell.`)}}}
 if(o.sk==='super'&&s.phase==='live'&&!s.closed){ // emergency chicken: a quick 30-minute marinade on the breading table, sold today at 10 taste points less
  const u=ckUse(s,'mar'),qn=Math.min(q,Math.floor(ckHave(s,'spice')/u+1e-9)); // no spices left: the rest goes to the freezer
  if(qn>0){ckTake(s,'spice',qn*u);s.dd.cogs+=qn*o.c;s.qm.push({n:qn,at:s.t+CK_T.quick})}q-=qn;if(!q)return;
  s.dd.ev.push(`No spices for a quick marinade: ${q} piece${q>1?'s':''} went to the freezer. Order spices.`)}
 const room=Math.max(0,s.frz-ckHave(s,'chicken')),inn=Math.min(q,room);if(inn>0)ckPut(s,'chicken',inn,o.c);
 if(q>inn){s.tot.spoiled+=q-inn;if(s.dd){s.dd.spoiled.chicken=(s.dd.spoiled.chicken||0)+q-inn;s.dd.ev.push(`No freezer space: ${q-inn} pieces spoiled.`)}}}
function ckOrder(s,item,si,qty,run){const x=ckSup(s,item)[si];if(!x)return'Pick a supplier.';qty=Math.round(qty);if(!(qty>0))return'Pick an amount.';
 if(qty<x.min)return`${x.n} takes at least ${x.min} ${item==='chicken'?'pieces':'packs'}.`;const pr=x.bulk&&qty>=x.bulk?x.bp:x.price; // the farm distributor's bulk price
 if(item==='chicken'&&x.lead>0&&qty>s.frz)return`The freezer holds ${s.frz} pieces.`;
 let d=s.day+x.lead,at=0;
 if(x.lead===0){if(s.phase==='live'){if(s.t>CK_DAY-60)return'A market run now would arrive too late to sell.';at=s.t+CK_T.run}else at=CK_T.run;d=s.day}
 if(run&&s.cash<qty*pr)return`You need ${peso(qty*pr)} for the market run.`;
 s.orders.push({k:item,q:qty*x.unit,d,at,c:pr/x.unit,terms:x.terms,n:x.n,sk:x.k});return''}

/* ---------- the day: events ---------- */
function ckOdds(s,id,dt){const E=CK_EVENTS.find(e=>e.id===id);let p=E.p;
 if(id==='bird')return s.fx.bird>0?0:p;if(id==='oil')return s.fx.oil>0?0:p;if(id==='power')return s.closed?0:p;
 if(id==='sick'){const r=s.staff.filter(x=>x.sh!=='off');if(!r.length)return 0;return p+.05*(1-r.reduce((a,x)=>a+x.mo,0)/r.length/100)+.03*(1-r.reduce((a,x)=>a+x.rel,0)/r.length)}
 if(id==='exam')return dt.school&&!s.fx.exam?p:0;if(id==='fiesta')return dt.dow===6?p:0;if(id==='viral')return s.fx.vd>0?0:p;
 if(id==='pests')return!s.pests&&s.dirty>=3?p:0;if(id==='inspect')return p*(s.rating<3.5?2:1)*(s.pests?2:1);if(id==='war')return s.rv.war>0?0:p*(s.shr>.6?2:1);return p}
function ckFire(s,id,dt){const ev=m=>s.dd.ev.push(m);
 if(id==='bird'){s.fx.bird=14;ev('Bird-flu scare: chicken costs about 15% less for two weeks, and 10% fewer customers come.')}
 else if(id==='oil'){s.fx.oil=28;ev('Oil price hike: oil tins cost 20% more for four weeks.')}
 else if(id==='typhoon'){s.closed=1;s.rain=1;ev('Typhoon: the shop is closed today. Staff on the roster are still paid, and deliveries come a day late.')}
 else if(id==='power'){const a=60+Math.floor(rnd(s)*480),h=1+Math.floor(rnd(s)*3);s.pw=[a,Math.min(CK_DAY,a+60*h)];ev(`Power interruption from ${ckClock(a)} for ${h} hour${h>1?'s':''}: the delivery apps stop and the till works at half speed.`)}
 else if(id==='sick'){const r=s.staff.filter(x=>x.sh!=='off');if(!r.length)return;const W=x=>(110-x.mo)*(1.6-x.rel);let w=rnd(s)*r.reduce((a,x)=>a+W(x),0),p=r[r.length-1];for(const x of r){w-=W(x);if(w<=0){p=x;break}}
  s.sick=p.id;ev(`${p.name} called in sick today.`)}
 else if(id==='exam'){s.fx.exam=5;ev('Exam week: 40% fewer students for five school days.')}
 else if(id==='fiesta'){s.fx.fiesta=dt.dow===6?s.day:dt.dow===0?s.day-1:s.day+6-dt.dow;ev('Fiesta and mall-sale weekend: 30% more customers on Saturday and Sunday.')}
 else if(id==='viral'){s.fx.vd=7;s.fx.vm=rnd(s)<.5?.2:-.2;ev(s.fx.vm>0?'A glowing review went viral: 20% more customers, fading over a week.':'A bad review went viral: 20% fewer customers, fading over a week.')}
 else if(id==='pests'){s.pests=1;ev('Pests in the kitchen! Every visit scores 0 for cleanliness and the inspector comes more often, until you pay for pest control.')}
 else if(id==='inspect')s.insp=60+Math.floor(rnd(s)*540);
 else if(id==='war'){s.rv.war=3;ev(`${s.rv.n} started a promo war: 15% off for 3 days.`)}}
function ckFaults(s){const f=[];if(s.grease>60||s.dirt>60)f.push('clean');if(s.fry.some(x=>x.q<30))f.push('oil');if(s.pests)f.push('storage');
 if(s.staff.some(p=>ckOnRoster(s,p)&&p.cert>s.day))f.push('certs');return f}
function ckInspect(s){const f=ckFaults(s),n=f.length;ckOut(s,'fines',CK_T.fine*n);
 let m=n?`The sanitary inspector found ${n} fault${n>1?'s':''} (${f.map(x=>CK_FAULT[x]).join(', ')}): fined ${peso(CK_T.fine*n)}.`:'The sanitary inspector visited: passed.';
 if(n>=3){s.shut=1+Math.floor(rnd(s)*3);s.faults=f;m+=` The shop is closed for ${s.shut} day${s.shut>1?'s':''} from tomorrow, and stays closed until the faults are fixed.`}
 s.dd.ev.push(m)}

/* ---------- the day: opening ---------- */
function ckMkPull(s,ty){let x=0;const L=s.mkl;
 x+=L.tarp*(CK_MK.tarp.pull[ty]||0)+L.post*(CK_MK.post.pull[ty]||0)+L.loyal*(CK_MK.loyal.pull[ty]||0);
 if(s.mk.fly)x+=L.fly*((CK_MK.fly.pull[s.mk.fly]||{})[ty]||0);
 x+=L.ads*Math.min(.35,CK_MK.ads.pull*Math.sqrt(s.mk.ads/1000));
 for(const k in CK_PROMO){if(k==='tue2')continue;x+=L[k]*(CK_PROMO[k].pull[ty]||0)}return 1+x} // 2-piece Tuesday pulls only during its hours (see the arrivals)
function ckRice(s,now){if(s.rice.b.length>=CK_STARTS[s.start].cookers)return;const n=ckTake(s,'rice',CK_T.riceBatch);if(n<=0)return;ckOut(s,'recipe',n*CK_RECIPE.rice[s.rec.rice].c);s.dd.cogs+=n*CK_RECIPE.rice[s.rec.rice].c;
 if(now)s.rice.c+=n;else s.rice.b.push({n,left:CK_T.riceMin})}
function ckGravy(s,now){if(s.grv.b)return;const per=CK_RECIPE.gravy[s.rec.gravy].c,got=ckTake(s,'gravy',CK_T.gravyBatch*per);if(got<=0)return;const n=got/per;
 if(now)s.grv.c+=n;else s.grv.b={n,left:CK_T.gravyMin}}
function ckDayStart(s){if(s.over||s.phase!=='plan')return;const S0=CK_STARTS[s.start],dt=ckDate(s);
 s.dd={served:0,pieces:0,walk:0,pricey:0,turned:0,noSeat:0,items:{},sales:0,appSales:{a:0,b:0},apps:0,waste:{pieces:0,rice:0,gravy:0,fries:0},spoiled:{},cogs:0,cm:{},ev:[],notes:[],
  r0:s.rating,outCh:null,outRice:null,outFl:null,shr:0,shn:0,batches:0,interest:0};
 s.dow=dt.dow;s.rain=rnd(s)<.4?1:0;s.closed=0;s.pw=null;s.insp=-1;s.sick=0;
 if(s.shut>0){s.shut--;s.closed=2;s.dd.ev.push('Closed by the sanitary inspector today.')}
 else if(s.faults.length){const left=ckFaults(s).filter(x=>s.faults.includes(x));
  if(left.length){s.closed=2;s.dd.ev.push('Still closed until these are fixed: '+left.map(x=>CK_FAULT[x]).join(', ')+'.')}else{s.faults=[];s.dd.ev.push('The faults are fixed and the shop reopens.')}}
 const F=s.force;s.force=null;
 if(F)ckFire(s,F,dt);else if(!s.noEv&&s.day>1)for(const e of CK_EVENTS){const p=ckOdds(s,e.id,dt);if(p>0&&rnd(s)<p)ckFire(s,e.id,dt)}
 if(s.dow===1&&s.day>1){const me=s.menu.one,r=s.rv;r.p=Math.round(me<r.p?r.p+(me-r.p)/2:r.p+(r.lp-r.p)/2)} // the rival reprices on Mondays
 for(let i=0;i<s.orders.length;i++){const o=s.orders[i];if(o.d>s.day)continue;
  if(s.closed===1){o.d=s.day+1;if(o.at)o.at=CK_T.run;continue}
  if(!o.at||s.closed){s.orders.splice(i--,1);ckDeliver(s,o)}}
 for(const p of s.staff){p.pl='off';p.en=100;p.brk=0;p.bz=0;p.brks=0;p.at=p.st}
 s.meEn=100;s.cus=[];s.tc=0;s.apo=[];s.hold=[];s.br={n:0,k:0,p:0};s.qm=[];s.qr=0;s.fr=[];s.flash=0;s.cln=0;s.ew=0;s.pr=0;s.hp=0;
 for(const f of s.fry){f.b=null;f.off=0;f.sw=0;f.nx=0}
 s.rice={c:0,b:[]};s.grv={c:0,b:null};s.tabs=Array.from({length:s.tables},()=>({u:0,f:0}));
 if(!s.closed){ckRice(s,1);ckGravy(s,1)} // at 10:00 one batch of rice and one of gravy are ready, and the holding cabinet is empty
 const we=dt.dow===0||dt.dow===6,ev=(s.fx.bird>0?.9:1)*(s.fx.vd>0?1+s.fx.vm*s.fx.vd/7:1)*(we&&(s.day===s.fx.fiesta||s.day===s.fx.fiesta+1)?1.3:1);
 s.dm={app:(s.rain?1.3:1)*ev};
 for(const ty of['st','of','fa'])s.dm[ty]=S0.base[ty]*CK_DAYW[ty][we?'we':'wk']*(dt.payday?1.2:1)*(s.rain?S0.rain:1)*ckMkPull(s,ty)*ev*(ty==='st'&&s.fx.exam>0&&dt.school?.6:1);
 s.phase='live';s.t=0}

/* ---------- the day: one game minute ---------- */
function ckBestFry(s){let b=s.me==='fry'?3:0;for(const p of s.staff)if(p.pl==='work'&&p.at==='fry'&&p.sk.fry>b)b=p.sk.fry;return b||3}
function ckFryStart(s,f,n,sk){const norm=s.br.n-s.br.k,tn=Math.min(n,norm),kq=n-tn;s.br.n-=n;s.br.k-=kq;
 const L=ckFryLen(s,f);f.b={n,k:kq,left:L,t:L,f:ckOilF(f.q)*(.9+.025*sk),fr:0};f.q=Math.max(0,f.q-CK_T.oilDrop*CK_RECIPE.bread[s.rec.bread].cr*n/8);s.grease+=CK_T.grease;s.dd.batches++}
function ckFriesStart(s,f,want=CK_T.friesBasket){const n=ckTake(s,'fries',clamp(Math.ceil(want),1,CK_T.friesBasket));if(n<=0)return;f.b={n,k:0,left:5,f:1,fr:1};f.q=Math.max(0,f.q-CK_T.oilFries)}
// A customer steps up to the till: decide the extras, the price and what the order needs
// What one item costs this customer: app price for riders, else the walk-in price with promos
const ckPx=(s,c,k)=>c.ty==='rd'?Math.round(s.menu[k]*s.appMul):ckPrice(s,k,c.ty);
// Cut an extra that ran out down to what is left: it is skipped, and the visit counts as "something ran out"
function ckShort(s,c,k,got){const miss=c.o[k]-got;if(!(miss>0))return;c.amt-=miss*(c.px?.[k]??ckPx(s,c,k));c.def-=miss*CK_MENU[k].p;c.o[k]=got;c.oos=1}
// What the order needs: pieces, meal rice (extra rice is not waited for), gravy, fries
const ckNeed=(s,o)=>({p:(o.one||0)+2*(o.two||0)+6*(o.bucket||0),r:(o.one||0)+(o.two||0),g:((o.one||0)+(o.two||0))*(s.rec.unl?CK_T.unlGravy:1),f:o.fries||0});
function ckOrderUp(s,c){const T=CK_TYPES[c.ty],o={};o[c.m]=c.mc;
 for(const[k,p,each]of T.ex){const ch=Math.min(1,p*((c.ty==='rd'?s.menu[k]*s.appMul:s.menu[k])/CK_MENU[k].p)**-3);if(rnd(s)<ch)o[k]=(o[k]||0)+(each?c.n:1)}
 const meals=(o.one||0)+(o.two||0)+(o.bucket||0);let amt=0,def=0;c.px={}; // prices fixed at the till (c.px), so the report's sales by item add up to sales
 for(const k in o){const p=c.px[k]=ckPx(s,c,k);amt+=o[k]*p;def+=o[k]*CK_MENU[k].p}
 if(s.mk.loyal&&o.one&&c.ty!=='rd'&&rnd(s)<CK_T.loyal){amt-=ckPrice(s,'one',c.ty);c.free=1}
 if(meals&&['ketchup','hot','mayo'].some(k=>s.rec[k]==='paid')&&rnd(s)<CK_T.sauceBuy){o.sauce=1;amt+=10;def+=10}
 c.ft=s.promo==='tea'&&ckRush(s.t)==='merienda'&&c.ty!=='rd'?meals:0;
 c.o=o;c.amt=Math.max(0,amt);c.def=def;c.meals=meals;
 const fa=ckHave(s,'fries')+ckFriesN(s)+s.fry.reduce((a,f)=>a+(f.b&&f.b.fr?f.b.n:0),0);
 if((o.fries||0)>fa)ckShort(s,c,'fries',fa);
 c.nd=ckNeed(s,o);
 c.ot=.8+.2*Object.keys(o).length+(c.ty==='fa'?.5:0)}
function ckRate(s,st){s.rh[s.ri]=Math.round(st*100)/100;s.ri=(s.ri+1)%100;let t=0;for(const x of s.rh)t+=x;s.rating=t/100}
function ckServe(s,c){{const fn=ckFriesN(s);if(c.nd.f>fn){ckShort(s,c,'fries',fn);c.nd.f=fn}} // fries not ready: skipped, "something ran out"
 const dd=s.dd,o=c.o,base=ckBase(s),like=ckLike(s,c.ty);let ts=0,fs=0,dark=0,np=c.nd.p;
 while(np>0&&s.hold.length){const h=s.hold[0],x=Math.min(np,h.n),kq=Math.min(x,h.k),fr=ckFresh(h.age),tn=clamp(base*fr*h.f+like,0,100);
  ts+=(x-kq)*tn+kq*Math.max(0,tn-10);fs+=x*fr;if(h.f<.6)dark+=x;h.n-=x;h.k-=kq;np-=x;if(h.n<=0)s.hold.shift()}
 const P=c.nd.p,taste=P?ts/P:clamp(base+like,0,100),fresh=P?fs/P:1;
 s.rice.c=Math.max(0,s.rice.c-c.nd.r);
 if(o.rice){const got=Math.min(o.rice,Math.floor(s.rice.c+1e-9));s.rice.c=Math.max(0,s.rice.c-got);ckShort(s,c,'rice',got)} // extra rice from what is left
 const g=Math.min(c.nd.g,s.grv.c);s.grv.c-=g;if(c.nd.g>0&&g<c.nd.g*.5){c.oos=1;c.ng=1}
 let nf=c.nd.f;while(nf>0&&s.fr.length){const h=s.fr[0],x=Math.min(nf,h.n);h.n-=x;nf-=x;if(h.n<=0)s.fr.shift()}
 for(const k of['slaw','soda','tea'])if(o[k])ckShort(s,c,k,ckTake(s,k,o[k]));
 if(c.ft)ckTake(s,'tea',c.ft);
 const tko=c.ty==='rd'||!c.eat;if(tko&&c.meals){if(ckTake(s,'pack',c.meals)<c.meals)c.oos=1}
 if(c.meals&&['ketchup','hot','mayo'].some(k=>s.rec[k]==='free')){const m=c.meals*['ketchup','hot','mayo'].filter(k=>s.rec[k]==='free').length*CK_T.cond;ckOut(s,'recipe',m);dd.cogs+=m}
 if(o.sauce)ckOut(s,'recipe',1.5);
 c.amt=Math.max(0,c.amt);ckIn(s,'sales',c.amt);dd.sales+=c.amt;dd.served++;dd.pieces+=P;s.tot.sold+=P;
 for(const k in o)if(o[k]){const it=dd.items[k]||(dd.items[k]={n:0,amt:0});it.n+=o[k];it.amt+=o[k]*(k==='sauce'?10:c.px?.[k]??ckPx(s,c,k))}
 if(c.free){const it=dd.items.one;it.amt-=c.px?.one??ckPrice(s,'one',c.ty)}
 if(c.ty==='rd'){dd.appSales[c.app]+=c.amt;dd.apps++;const a=s.app[c.app];if(c.w<=5)a.rt=Math.min(5,a.rt+CK_T.appUp);c.pl={k:'out',i:0};c.mv=s.wk.out;return}
 const S0=CK_STARTS[s.start],wait=Math.max(0,1-c.w/c.pat),pr=c.def>0?c.amt/c.def:1,price=clamp(1-(pr-1)/.5,0,1),clean=s.pests?0:S0.shared?1:1-s.dirt/100,ins=c.oos?0:1;
 const stars=1+4*(.4*taste/100+.25*wait+.15*price+.1*clean+.1*ins);ckRate(s,stars);
 if(c.w>c.pat*.5)ckTally(s,'wait');if(c.ng)ckTally(s,'nogravy');if(clean<.5)ckTally(s,'dirty');if(fresh<.8)ckTally(s,'cold');if(c.oos&&!c.ng)ckTally(s,'out');if(dark)ckTally(s,'dark');
 if(stars>=4.3)ckTally(s,'sulit');else if(taste>=75)ckTally(s,'crisp');
 if(c.eat){if(S0.shared){c.pl={k:'seat',i:c.id%16};c.mv=s.wk.seat;c.e=CK_TYPES[c.ty].dine;return}
  const big=c.n>=3,i=c.tb!=null?c.tb:s.tabs.findIndex(x=>big?x.u===0:!x.f&&x.u+c.n<=CK_T.tableSeats);
  if(i>=0){const tb=s.tabs[i];if(c.tb==null){tb.u+=c.n;if(big)tb.f=1}c.pl={k:'seat',i};c.mv=s.wk.seat;c.e=CK_TYPES[c.ty].dine;return}}
 c.pl={k:'out',i:0};c.mv=s.wk.out}
// What has run out right now: 'chicken' (nothing left that can be breaded, fried or sold), 'rice' (none cooked, cooking or raw), else ''
function ckOutNow(s){if((!(s.stock.chill+s.qr)||ckHave(s,'flour')<ckUse(s,'bread')-1e-9)&&!s.br.n&&!ckHoldN(s)&&!s.qm.length&&!s.fry.some(f=>f.b&&!f.b.fr))return'chicken';
 return!s.rice.c&&!s.rice.b.length&&!s.stock.rice?'rice':''}
function ckWalk(s,c){s.dd.walk++;if(c.tb!=null){const tb=s.tabs[c.tb];tb.u=Math.max(0,tb.u-c.n);if(c.n>=3)tb.f=0}ckTally(s,ckOutNow(s)?'out':'walk'); // walking out because the food ran out says so ("Ubos na pala!"), not "the wait was too long"
 if(c.ty==='rd'){const a=s.app[c.app];a.rt=Math.max(1,a.rt-CK_T.appDrop)}else ckRate(s,1);
 if(c.pl.k==='q'){const i=c.pl.i;for(const x of s.cus)if(x.pl.k==='q'&&x.pl.i>i)x.pl.i--}
 c.pl={k:'out',i:0};c.mv=s.wk.out}
function ckArrive(s,ty){const S0=CK_STARTS[s.start],T=CK_TYPES[ty],n=T.party[0]+Math.floor(rnd(s)*(T.party[1]-T.party[0]+1));
 let m=T.main[T.main.length-1],u=rnd(s);for(const x of T.main){u-=x[1];if(u<=0){m=x;break}}
 const c={id:++s.cid,ty,n,pl:{k:'out',i:0},mv:s.wk.out,w:0,pat:T.pat,m:m[0],mc:m[2]?n:1,eat:0};s.cus.push(c);
 const bud=T.bud*n*(.8+.4*rnd(s));if(ckPrice(s,c.m,ty)*c.mc>bud){s.dd.pricey++;ckTally(s,'pricey');return}
 let ql=0;for(const x of s.cus)if(x.pl.k==='q')ql++;
 if(ql>=S0.q){s.dd.turned++;return}
 if(rnd(s)<T.eat){const i=S0.shared?-1:s.tabs.findIndex(x=>n>=3?x.u===0:!x.f&&x.u+n<=CK_T.tableSeats); // diners hold a table while they queue and wait
  if(S0.shared||i>=0){c.eat=1;if(i>=0){const tb=s.tabs[i];tb.u+=n;if(n>=3)tb.f=1;c.tb=i}}else if(rnd(s)<.5){s.dd.noSeat++;return}}
 c.pl={k:'q',i:ql};c.mv=s.wk.q}
function ckAppOrder(s,k){const c={id:++s.cid,ty:'rd',n:1,pl:{k:'out',i:0},mv:0,w:0,pat:CK_TYPES.rd.pat,app:k,eat:0},o={},meals=1+Math.floor(rnd(s)*3);
 // An app order of 1 to 3 meals, mixed like office workers'; the rider arrives after CK_T.ride minutes
 for(let i=0;i<meals;i++){const m=rnd(s)<.5?'one':'two';o[m]=(o[m]||0)+1}
 c.m=o.one?'one':'two';c.mc=o[c.m];c.o2=o.one&&o.two?{one:o.one,two:o.two}:null;s.apo.push({c,at:s.t+CK_T.ride})}
function ckFill(s,c,hn){ // can this order be handed over now? (chicken, the meals' rice and fries; extras that ran out are skipped)
 // after half their patience a customer takes the meal without the fries (ckServe takes them off the bill), unless a basket in the fryer is done before they would walk out
 return c.nd.p<=hn&&c.nd.r<=s.rice.c+1e-9&&(c.nd.f<=ckFriesN(s)||c.w>=c.pat*.5&&!s.fry.some(f=>f.b&&f.b.fr&&c.w+f.b.left<c.pat))}
function ckTick(s){if(s.phase!=='live'||s.t>=CK_DAY||s.over)return;const t=s.t;
 if(s.closed){s.t++;return}
 const S0=CK_STARTS[s.start],dd=s.dd,rush=ckRush(t),pout=!!(s.pw&&t>=s.pw[0]&&t<s.pw[1]),p0=dd.pieces;
 // deliveries due now (supermarket), quick marinade done, the inspector
 for(let i=0;i<s.orders.length;i++){const o=s.orders[i];if(o.at&&(o.d<s.day||o.d===s.day&&o.at<=t)){s.orders.splice(i--,1);ckDeliver(s,o)}}
 for(let i=0;i<s.qm.length;i++)if(s.qm[i].at<=t){s.qr+=s.qm[i].n;s.qm.splice(i--,1)}
 if(s.insp===t)ckInspect(s);
 // fryers: batches cook, gas burns (a batch slowed for want of a cook burns a 12-minute batch's gas over its longer time); a finished batch goes to the holding cabinet
 for(const f of s.fry){
  if(f.off>0){f.off--;if(f.off===0&&f.sw){f.gas=CK_T.gas;f.sw=0}continue}
  if(f.gas<=0)continue;
  if(f.b){f.gas=Math.max(0,f.gas-(f.b.t>12?12/f.b.t:1));if(--f.b.left<=0){if(f.b.fr)s.fr.push({n:f.b.n,age:0});else s.hold.push({n:f.b.n,k:f.b.k,age:0,f:f.b.f});f.b=null}}
  else f.gas=Math.max(0,f.gas-CK_T.gasIdle)}
 // the player's order comes before the standing rules: a batch asked for while the fryer was busy or nothing was breaded (f.nx pieces) goes in
 // as soon as the fryer is free and f.nx pieces are breaded (fewer only when no more can be breaded: no marinated chicken or no flour left)
 for(const f of s.fry)if(f.nx&&!f.b&&!f.off&&f.gas>0&&s.br.n>0){const n=Math.min(f.nx,s.br.n);if(n<f.nx&&s.stock.chill+s.qr>0&&ckHave(s,'flour')>=ckUse(s,'bread')-1e-9)continue;f.nx=0;ckFryStart(s,f,n,ckBestFry(s));f.b.me=1}
 // staff: on shift, breaks (rule 6: below 30 energy, a 30-minute break, one person at a time)
 let onBreak=0;
 for(const p of s.staff){const sh=CK_SHIFT[p.sh],on=ckOnRoster(s,p)&&t>=sh.a&&t<sh.b;
  if(!on){p.pl='off';p.brk=0;continue}
  if(p.brk>0){p.pl='break';p.brk--;p.en=Math.min(100,p.en+2);onBreak++}else p.pl='work'}
 if(!onBreak){const p=s.staff.find(x=>x.pl==='work'&&x.en<30);if(p){p.brk=CK_T.breakMin-1;p.pl='break';p.brks++}}
 // what each station needs now
 let ql=0,wn=0,needP=0,needF=0;for(const c of s.cus){if(c.mv)continue;if(c.pl.k==='q')ql++;else if(c.pl.k==='wait'){wn++;needP+=c.nd.p;needF+=c.nd.f}}
 const tcC=s.tc?s.cus.find(c=>c.id===s.tc):null;if(tcC&&tcC.nd){needP+=tcC.nd.p;needF+=tcC.nd.f}
 let hn=ckHoldN(s);const frCh=s.fry.reduce((a,f)=>a+(f.b&&!f.b.fr?f.b.n:0),0),marA=s.stock.chill+s.qr,brT=8*s.fry.length,bu=ckUse(s,'bread');
 const target=(rush?8:3)+needP,idleF=s.fry.some(f=>!f.b&&!f.off&&f.gas>0&&!f.nx); // a fryer kept for the player's batch (f.nx) is not the cook's
 const chWant=hn+frCh<target&&s.br.n>0&&(s.br.n>=8||needP>0||marA===0);
 const friesRaw=ckHave(s,'fries')>0,fn=ckFriesN(s);let frFry=s.fry.reduce((a,f)=>a+(f.b&&f.b.fr?f.b.n:0),0);
 // rule 1: no chicken batch is due within 5 minutes when holding + frying, less what waiting orders need and 5 minutes of sales (s.pr a minute), stays at the target, or no chicken is left to fry.
 // One exception: an order that is complete but for its fries gets them next; otherwise, in a rush that keeps one fryer on chicken, families walk out with their chicken in the cabinet.
 const frWant=friesRaw&&needF>fn+frFry,frOnly=s.cus.some(c=>c.pl.k==='wait'&&!c.mv&&c.w<c.pat*.5&&c.nd.f>fn+frFry&&c.nd.p<=hn&&c.nd.r<=s.rice.c+1e-9), // past half their patience they take the meal without (ckFill)
  frOk=frOnly||hn+frCh-needP-5*s.pr>=(rush?8:3)||s.br.n===0&&marA===0;
 const swap=s.fry.some(f=>f.gas<=0&&!f.off)&&s.stock.lpg>0;
 const riceN=s.rice.b.length<S0.cookers&&s.rice.c<CK_T.riceAt&&s.stock.rice>0,grvN=!s.grv.b&&s.grv.c<CK_T.gravyAt&&s.stock.gravy>0;
 const D={till:!!s.tc||ql>0,bread:marA>0&&s.br.n<brT||riceN||grvN,fry:idleF&&(chWant||frWant&&frOk)||swap,serve:wn>0||!!s.tc||!S0.shared&&s.dirt>5,clean:s.grease>5||s.dirt>5||s.cln>0};
 // who works where (rule 5: idle staff help the nearest busy station); energy, skill
 const cap={till:0,bread:0,fry:0,serve:0,clean:0};let fsk=0,own=0; // own = cleaning by workers assigned to cleaning (only they, the clean-now push and the closing clean-up touch kitchen grease)
 for(const p of s.staff){if(p.pl!=='work')continue;const st=D[p.st]?p.st:CK_NEAR[p.st].find(x=>D[x])||null;p.at=st||p.st;
  if(st){const v=ckSp(p.sk[st],p.en,p.mo)*(st===p.st?1:.9);cap[st]+=v;if(st==='clean'&&p.st==='clean')own+=v;p.bz++;p.sk[st]=Math.min(5,p.sk[st]+CK_T.learn*(5-p.sk[st]));if(st==='fry'&&p.sk.fry>fsk)fsk=p.sk.fry;p.en=Math.max(0,p.en-(rush?.16:.1))}
  else p.en=Math.max(0,p.en-.05)}
 if(s.me){const st=D[s.me]?s.me:CK_NEAR[s.me].find(x=>D[x])||null;if(st){const v=ckSp(3,s.meEn,70);cap[st]+=v;if(st==='clean'&&s.me==='clean')own+=v;if(st==='fry'&&fsk<3)fsk=3;s.meEn=Math.max(0,s.meEn-(rush?.16:.1))}}
 else s.meEn=Math.min(100,s.meEn+1);
 // the fryer cook (rule 1): fit a spare tank, keep a target in holding with full batches, fries only when no chicken batch is due within 5 minutes
 if(cap.fry>0){
  for(const f of s.fry)if(f.gas<=0&&!f.off&&s.stock.lpg>0){ckTake(s,'lpg',1);f.off=CK_T.swap;f.sw=1}
  let have=hn+frCh;
  for(const f of s.fry){if(f.b||f.off||f.gas<=0||f.nx)continue;
   if(!(frOnly&&needF>fn+frFry&&ckHave(s,'fries')>0)&&have<target&&s.br.n>0&&(s.br.n>=8||needP>0||marA===0)){const n=Math.min(8,s.br.n);ckFryStart(s,f,n,fsk||3);have+=n} // an order waiting only for fries gets them first
   else if(needF>fn+frFry&&frOk&&ckHave(s,'fries')>0){const n=Math.min(CK_T.friesBasket,Math.ceil(needF-fn-frFry));ckFriesStart(s,f,n);frFry+=n}}}
 // breading (rule 2): keep breaded pieces for the next batch; start rice below 10 cups and gravy below 5
 if(cap.bread>0){if(riceN)ckRice(s,0);if(grvN)ckGravy(s,0);
  s.br.p+=cap.bread*CK_RECIPE.bread[s.rec.bread].sp;
  while(s.br.p>=1&&s.br.n<brT&&s.stock.chill+s.qr>0&&ckHave(s,'flour')>=bu-1e-9){s.br.p--;if(s.stock.chill>0)s.stock.chill--;else{s.qr--;s.br.k++}s.br.n++;ckTake(s,'flour',bu)}
  if(s.br.p>1)s.br.p=1}
 if(dd.outFl==null&&s.stock.chill+s.qr>0&&ckHave(s,'flour')<bu-1e-9){dd.outFl=t;dd.ev.push('Out of flour: no more chicken can be breaded. Make a market run for flour, or order some.')}
 // arrivals: walk-ins by the share formula, app orders, riders arriving
 const sp=ckPrice(s,'one','of'),rv=s.rv,war=rv.war>0;
 const A=(sp/CK_MENU.one.p)**-3*(s.rating/4)**2/(1+s.ew/10)*(ckPromoOn(s)?1.15:1),Ar=(rv.p*(war?.85:1)/CK_MENU.one.p)**-3*(rv.r/4)**2/(1+5/10)*(war?1.15:1),share=A/(A+Ar);
 dd.shr+=share;dd.shn++;
 if(t<CK_DAY-10){const sl=Math.floor(t/30),tu=ckTue2(s),q=ty=>tu?1+s.mkl.tue2*CK_PROMO.tue2.pull[ty]/ckMkPull(s,ty):1, // 2-piece Tuesday's pull, added to the day's marketing pull during its hours
   L={st:s.dm.st*CK_W.st[sl]*share*q('st'),of:s.dm.of*CK_W.of[sl]*share*q('of'),fa:s.dm.fa*CK_W.fa[sl]*share*q('fa')},tot=L.st+L.of+L.fa;
  for(let k=ckPois(s,tot);k>0;k--){let u=rnd(s)*tot;const ty=(u-=L.st)<0?'st':u-L.of<0?'of':'fa';ckArrive(s,ty)}
  if(!pout)for(const k of['a','b']){const a=s.app[k];if(!a.on)continue;
   const l=S0.app*CK_APPS[k].share*CK_W.all[sl]*s.dm.app*(a.rt/4.5)**2*(s.menu.one*s.appMul/CK_MENU.one.p)**-3;for(let j=ckPois(s,l);j>0;j--)ckAppOrder(s,k)}}
 for(let i=0;i<s.apo.length;i++)if(s.apo[i].at<=t){const c=s.apo[i].c;s.apo.splice(i--,1);c.pl={k:'wait',i:wn++};c.mv=s.wk.q;ckOrderUp(s,c);if(c.o2){c.o.one=c.o2.one;c.o.two=c.o2.two;delete c.o2;ckRecalc(s,c)}s.cus.push(c)}
 // the till: orders in queue order; power cuts halve its speed; without a server (or while serving cleans for a "clean now") the till also hands over orders, so it takes them more slowly
 const srv=cap.serve>0&&!s.cln;let rem=cap.till*(pout?.5:1)*(srv?1:1/CK_T.slowTill);const tillOn=rem>0;
 while(rem>1e-9){let c=s.tc?s.cus.find(x=>x.id===s.tc):null;
  if(!c){c=s.cus.find(x=>x.pl.k==='q'&&x.pl.i===0&&!x.mv);if(!c)break;for(const x of s.cus)if(x.pl.k==='q')x.pl.i--;c.pl={k:'till',i:0};c.mv=s.wk.till;s.tc=c.id;ckOrderUp(s,c)}
  if(c.mv)break;const x=Math.min(rem,c.ot);c.ot-=x;rem-=x;if(c.ot>1e-9)break;
  s.tc=0;c.pl={k:'wait',i:wn++}}
 // hand-overs (rule 3): waiting customers and riders get their orders as food appears (first that can be filled, in order),
 // as many a minute as serving can hand over (CK_T.hand minutes each); with nobody on serving the till does it at the slower rate
 let hb=s.hp+(srv?cap.serve:cap.till*(1-1/CK_T.slowTill))/CK_T.hand,left=0;
 for(const c of s.cus)if(c.pl.k==='wait'&&!c.mv&&ckFill(s,c,hn)){if(hb<1){left=1;break}hb--;ckServe(s,c);hn=ckHoldN(s)}
 s.hp=left?Math.min(1,hb):0;
 // walking, patience (walk-outs), eating
 let gone=0;
 for(const c of s.cus){if(c.mv>0){c.mv--;continue}const k=c.pl.k;
  if(k==='out'){c.gone=1;gone=1}
  else if(k==='q'||k==='wait'){if(++c.w>=c.pat)ckWalk(s,c)}
  else if(k==='till'&&!tillOn){if(++c.w>=c.pat){s.tc=0;ckWalk(s,c)}} // nobody at the till: they wait, then walk out
  else if(k==='seat'&&--c.e<=0){if(!S0.shared){const tb=s.tabs[c.pl.i];tb.u=Math.max(0,tb.u-c.n);if(c.n>=3)tb.f=0;s.dirt=Math.min(100,s.dirt+c.n*CK_T.dirtPer)}c.pl={k:'out',i:0};c.mv=s.wk.out}}
 if(gone)s.cus=s.cus.filter(c=>!c.gone);
 // holding (rule 4: thrown out at 90 minutes), fries, rice and gravy
 for(const h of s.hold)h.age++;
 while(s.hold.length&&s.hold[0].age>=90){const h=s.hold.shift();s.tot.thrown+=h.n;dd.waste.pieces+=h.n}
 for(const h of s.fr)h.age++;
 while(s.fr.length&&s.fr[0].age>=CK_T.friesLife)dd.waste.fries+=s.fr.shift().n;
 for(let i=0;i<s.rice.b.length;i++)if(--s.rice.b[i].left<=0){s.rice.c+=s.rice.b[i].n;s.rice.b.splice(i--,1)}
 if(s.grv.b&&--s.grv.b.left<=0){s.grv.c+=s.grv.b.n;s.grv.b=null}
 // grease and dirt; serving clears tables, the cleaner cleans both; a "clean now" order turns serving to cleaning for 15 minutes
 s.grease=Math.min(100,s.grease+CK_T.greaseMin);
 const push=s.cln>0?cap.serve:0;
 s.dirt=Math.max(0,s.dirt-cap.serve*2-(cap.clean+push)*4);s.grease=Math.max(0,s.grease-(own+push)*.25);
 if(s.cln>0)s.cln--;if(s.flash>0)s.flash--;
 // tracking: stock-outs, expected wait, pieces sold per minute
 if(dd.outCh==null&&(!marA||ckHave(s,'flour')<bu-1e-9)&&!s.br.n&&!frCh&&!hn&&!s.qm.length)dd.outCh=t; // nothing left that can be breaded counts as out of chicken
 if(dd.outRice==null&&!s.rice.c&&!s.rice.b.length&&!s.stock.rice)dd.outRice=t;
 const est=(ql+(s.tc?1:0))*1.3/Math.max(.3,cap.till*(pout?.5:1))+(wn&&!hn?6:0);s.ew=.9*s.ew+.1*Math.min(60,est);
 s.pr=.95*s.pr+.05*(dd.pieces-p0); // pieces sold a minute (moving average, about 20 minutes)
 s.t++}
function ckRecalc(s,c){const o=c.o;let amt=0,def=0;c.px={};for(const k in o){if(k==='sauce'){amt+=10;def+=10;continue}const p=c.px[k]=ckPx(s,c,k);amt+=o[k]*p;def+=o[k]*CK_MENU[k].p}
 c.amt=amt;c.def=def;c.meals=(o.one||0)+(o.two||0)+(o.bucket||0);c.nd=ckNeed(s,o)}

/* ---------- the day: closing ---------- */
function ckDayEnd(s){if(s.phase!=='live')return null;while(s.t<CK_DAY)ckTick(s);
 const S0=CK_STARTS[s.start],dd=s.dd,dt=ckDate(s);
 // customers still waiting at closing leave unserved; leftovers are thrown out
 for(const c of s.cus)if(c.pl.k==='q'||c.pl.k==='wait'||c.pl.k==='till'&&c.id===s.tc){if(c.ty==='rd'){dd.walk++;const a=s.app[c.app];a.rt=Math.max(1,a.rt-CK_T.appDrop)}else{dd.walk++;ckRate(s,1)}}
 s.cus=[];s.tc=0;s.apo=[];for(const t of s.tabs){t.u=0;t.f=0} // nobody is left to hold a table overnight
 let th=ckHoldN(s)+s.br.n+s.qr+s.qm.reduce((a,b)=>a+b.n,0)+s.fry.reduce((a,f)=>a+(f.b&&!f.b.fr?f.b.n:0),0);
 dd.waste.pieces+=th;s.tot.thrown+=th;s.hold=[];s.br={n:0,k:0,p:0};s.qr=0;s.qm=[];
 dd.waste.fries+=ckFriesN(s)+s.fry.reduce((a,f)=>a+(f.b&&f.b.fr?f.b.n:0),0);s.fr=[];
 dd.waste.rice+=s.rice.c+s.rice.b.reduce((a,b)=>a+b.n,0);dd.waste.gravy+=s.grv.c+(s.grv.b?s.grv.b.n:0);s.rice={c:0,b:[]};s.grv={c:0,b:null};
 for(const f of s.fry){f.b=null;f.off=0;f.nx=0;if(f.sw){f.gas=CK_T.gas;f.sw=0}}
 // rule 7: the closing clean-up, by the cleaner or the last person on shift
 // (a rostered cleaner if any, else the rostered worker whose shift ends last; the 20 minutes are paid on top; the player if no staff worked)
 const ros=s.staff.filter(p=>ckOnRoster(s,p)),closer=ros.find(p=>p.st==='clean')||ros.reduce((a,p)=>!a||CK_SHIFT[p.sh].b>CK_SHIFT[a.sh].b?p:a,null);
 if(closer||s.me){s.grease=Math.max(0,s.grease-(s.closed?CK_T.closedClean:CK_T.closeClean));s.dirt=0}
 // wages: rostered staff are paid (also on closed days); overtime past 8 hours at 125%; SSS, PhilHealth and Pag-IBIG 14%
 let wages=0;for(const p of ros){const h=CK_SHIFT[p.sh].h+(p===closer&&!s.closed?CK_T.closeMin/60:0);wages+=p.pay*Math.min(8,h)/8+Math.max(0,h-8)*p.pay/8*1.25}
 ckOut(s,'wages',wages);ckOut(s,'contrib',wages*.14);
 // running costs: monthly figures 1/30 a day, percentages on the day's sales
 const sales=s.acc.in.sales;
 ckOut(s,'rent',S0.rent/30);ckOut(s,'util',S0.util);ckOut(s,'living',S0.living/30);
 ckOut(s,'pct',sales*S0.pct);ckOut(s,'royalty',sales*S0.royalty);ckOut(s,'fund',sales*S0.fund);
 ckOut(s,'comm',dd.appSales.a*CK_APPS.a.comm+dd.appSales.b*CK_APPS.b.comm);
 if(!s.closed){if(s.mk.fly)ckOut(s,'mk',CK_MK.fly.day);if(s.mk.ads>0)ckOut(s,'mk',s.mk.ads)}
 // supplier bills due today; loan payments on the 1st of the month
 for(let i=0;i<s.bills.length;i++)if(s.bills[i].due<=s.day){ckOut(s,'bills',s.bills[i].amt);s.bills.splice(i--,1)}
 if(dt.d===1&&s.debts.length){const c0=s.cash,m=debtMonth(s),paid=c0-s.cash;if(paid>0)s.acc.out.loanpay=(s.acc.out.loanpay||0)+paid;dd.interest=Math.min(m.interest,Math.max(0,paid));
  if(m.missed)dd.notes.push(`Missed ${m.missed} loan payment${m.missed>1?'s':''}: a late fee was added.`)}
 // spoilage: marinated pieces keep 24 hours from the morning; frozen chicken and coleslaw by their shelf life
 const sp=(k,n)=>{if(n>0){dd.spoiled[k]=(dd.spoiled[k]||0)+n;if(k==='chicken')s.tot.spoiled+=n;s.dd.cogs+=n*(s.avg[k]||0)}};
 sp('chicken',s.stock.chill);s.stock.chill=0;
 for(const k in CK_STOCK){const L=CK_STOCK[k].life,v=s.stock[k];if(L&&Array.isArray(v))while(v.length&&s.day-v[0].d>=L)sp(k,v.shift().n)}
 // marinate tonight for tomorrow
 const mu=ckUse(s,'mar'),mw=Math.min(s.mar,ckHave(s,'chicken'),s.chl),mn=Math.min(mw,Math.floor(ckHave(s,'spice')/mu+1e-9));if(mn>0){ckTake(s,'chicken',mn);s.stock.chill=mn;ckTake(s,'spice',mn*mu)}
 if(mn<mw)dd.notes.push(`Out of spices: only ${mn} of ${mw} pieces were marinated for tomorrow. Order spices.`);
 // staff: morale, notice, quitting
 for(const p of s.staff){const worked=ckOnRoster(s,p)&&!s.closed,h=CK_SHIFT[p.sh].h;
  if(worked){const tg=60+clamp(100*(p.pay-p.wage)/p.wage,-30,30)-(h>8?8:0)-(p.bz>h*60*.85?10:0)+(p.brks?5:h>6?-5:0);p.mo=clamp(p.mo+(tg-p.mo)*.3,0,100)}
  else p.mo=clamp(p.mo+(60-p.mo)*.1,0,100);
  if(p.mo<20&&!p.quit){p.quit=s.day+3;dd.notes.push(`${p.name} gave notice and leaves in 3 days.`)}else if(p.mo<40&&!p.quit)dd.notes.push(`${p.name} is unhappy and asks for a raise.`)}
 for(const p of s.staff)if(p.quit&&s.day>=p.quit)dd.notes.push(`${p.name} quit.`);
 s.staff=s.staff.filter(p=>!(p.quit&&s.day>=p.quit));
 // marketing builds over a few days and fades when it stops
 const on={tarp:s.mk.tarp,fly:!!s.mk.fly,post:s.mk.post,ads:s.mk.ads>0,loyal:s.mk.loyal,tue2:s.promo==='tue2',student:s.promo==='student',tea:s.promo==='tea'};
 for(const k in s.mkl)s.mkl[k]=on[k]?s.mkl[k]+(1-s.mkl[k])*.35:s.mkl[k]*.7;
 // the rival, ongoing effects, pests
 s.rv.r+=(3.8-s.rv.r)*.1;if(s.rv.war>0)s.rv.war--;
 if(s.fx.bird>0)s.fx.bird--;if(s.fx.oil>0)s.fx.oil--;if(s.fx.vd>0)s.fx.vd--;if(s.fx.exam>0&&dt.school)s.fx.exam--;
 s.dirty=s.grease>CK_T.dirtyAt?s.dirty+1:0;if(dd.shn)s.shr=dd.shr/dd.shn;
 // cash short: a rescue loan as in Town, or bankruptcy; then the goal
 const res=ckRescue(s);if(res)dd.notes.push(res);
 if(!s.over&&ckBack(s)>=s.setup){s.over='win';s.stars=s.day<=45?3:s.day<=70?2:1;s.winDay=s.day}
 else if(!s.over&&s.day>=90)s.over='time';
 // the report
 const out={...s.acc.out},inn={...s.acc.in},so=Object.values(out).reduce((a,b)=>a+b,0),lab=(out.wages||0)+(out.contrib||0);
 const say=Object.keys(dd.cm).sort((a,b)=>dd.cm[b]-dd.cm[a]||Object.keys(CK_SAY).indexOf(a)-Object.keys(CK_SAY).indexOf(b)).slice(0,3).map(k=>CK_SAY[k]);
 for(const x of s.closed?['Sarado pala.','Balik na lang bukas.','Sayang.']:dd.served?['Okay naman.','Sakto lang.','Masarap!']:[])if(say.length<3)say.push(x); // no "Okay naman." on a day nobody was served
 const r={day:s.day,date:dt.label,closed:!!s.closed,served:dd.served,pieces:dd.pieces,interest:dd.interest,walk:dd.walk,pricey:dd.pricey,turned:dd.turned,noSeat:dd.noSeat,items:dd.items,
  sales:inn.sales,appSales:dd.appSales.a+dd.appSales.b,apps:dd.apps,in:inn,out,profit:inn.sales-(so-(out.loanpay||0))-dd.interest,
  foodPct:inn.sales?Math.round(1000*dd.cogs/inn.sales)/10:0,labourPct:inn.sales?Math.round(1000*lab/inn.sales)/10:0,
  waste:dd.waste,spoiled:dd.spoiled,cash:s.cash,rating:s.rating,dRating:s.rating-dd.r0,share:s.shr,comments:say,events:dd.ev,notes:dd.notes,outCh:dd.outCh,outRice:dd.outRice,outFlour:dd.outFl};
 s.last=r;s.log.push(r);if(s.log.length>7)s.log.shift();s.acc={in:{sales:0,loan:0},out:{}};
 // the next day: market price, applicants on Mondays
 s.day++;s.phase='plan';s.t=0;s.closed=0;s.pw=null;s.insp=-1;s.sick=0;
 const nd=ckDate(s);if(nd.dow===1){s.mpb=clamp(s.mpb*(.96+.08*rnd(s)),25,32);s.cand=[];for(let i=0;i<3;i++)s.cand.push(ckPerson(s,null))}
 s.mp=Math.round(s.mpb*(.95+.1*rnd(s))*100)/100;
 return r}
function ckDay(s){if(s.over)return null;if(s.phase==='plan')ckDayStart(s);for(let i=0;i<CK_DAY;i++)ckTick(s);return ckDayEnd(s)}

/* ---------- the Plan check: tomorrow played on copies, the real seed never moves ---------- */
// Run k: a copy of s (or of j, s already as JSON) reseeded with hashStr(seed + ':' + k), played through tomorrow; returns its report (null if the game is over)
function ckPlanRun(s,k,j){const x=JSON.parse(j||JSON.stringify(s));x.seed=hashStr(s.seed+':'+k);return ckDay(x)}
// Summary of the runs' reports: profit range, walk-outs, waste, sales, closed days, and the median minute chicken, rice and flour ran out (null if in fewer than half)
function ckPlanSum(R){R=R.filter(Boolean);if(!R.length)return null;const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,med=a=>{const b=[...a].sort((x,y)=>x-y);const v=b[Math.floor(b.length/2)];return isFinite(v)?v:null},
  o=k=>med(R.map(r=>r[k]==null?Infinity:r[k])),P=R.map(r=>r.profit);
 return{mean:mean(P),lo:Math.min(...P),hi:Math.max(...P),walk:mean(R.map(r=>r.walk)),waste:mean(R.map(r=>r.waste.pieces)),out:{chicken:o('outCh'),rice:o('outRice'),flour:o('outFlour')},
  sales:mean(R.map(r=>r.sales)),closed:R.filter(r=>r.closed).length,runs:R.length}}
function ckPlanCheck(s,runs=20){const j=JSON.stringify(s),R=[];for(let k=0;k<runs;k++){const r=ckPlanRun(s,k,j);if(!r)break;R.push(r)}return ckPlanSum(R)}

/* ---------- player actions: '' on success, else a short reason ---------- */
function ckAct(s,a,...g){if(!s||s.over)return'The game is over.';const live=s.phase==='live',S0=CK_STARTS[s.start],pid=g[0],P=s.staff.find(p=>p.id===pid);
 const PLAN='Change this between days, on the plan sheet.',LIVE=s.closed?'The shop is closed today.':'This works while the shop is open.',fr=s.fry[g[0]];
 if(s.closed&&['fry','frynext','fries','toss','break','run','flash','clean'].includes(a))return LIVE;
 switch(a){
  case'fry':{if(!live)return LIVE;if(!fr)return'No such fryer.';if(fr.off)return'That fryer is off for a few minutes.';if(fr.gas<=0)return'That fryer is out of gas.';if(fr.b)return'That fryer is busy.';
   const n=Math.round(g[1]);if(!(n>=1&&n<=8))return'A batch is 1 to 8 pieces.';if(s.br.n<n)return s.br.n?`Only ${s.br.n} breaded pieces are ready.`:'No breaded pieces are ready.';ckFryStart(s,fr,n,ckBestFry(s));fr.b.me=1;fr.nx=0;return''}
  case'frynext':{if(!live)return LIVE;if(!fr)return'No such fryer.';if(fr.gas<=0&&!fr.sw)return'That fryer is out of gas.';const n=Math.round(g[1]);if(!(n>=1&&n<=8))return'A batch is 1 to 8 pieces.'; // fry as soon as the fryer is free (me: the player's batch)
   if(!fr.b&&!fr.off&&s.br.n>=n)return'That fryer is free: fry now.';fr.nx=n;return''} // a free fryer waits for the batch's n pieces to be breaded
  case'fries':{if(!live)return LIVE;if(!fr)return'No such fryer.';if(fr.off)return'That fryer is off for a few minutes.';if(fr.gas<=0)return'That fryer is out of gas.';if(fr.b)return'That fryer is busy.';
   if(ckHave(s,'fries')<=0)return'No frozen fries left.';ckFriesStart(s,fr);return''}
  case'toss':{if(!live)return LIVE;let n=0;s.hold=s.hold.filter(h=>{if(h.age>40){n+=h.n;return false}return true});if(!n)return'No old pieces to throw out.';s.tot.thrown+=n;s.dd.waste.pieces+=n;return''}
  case'move':{if(!P)return'No such worker.';if(!CK_ST[g[1]])return'Pick a station.';P.st=g[1];P.at=g[1];return''}
  case'break':{if(!live)return LIVE;if(!P)return'No such worker.';if(P.pl!=='work')return`${P.name} is not working right now.`;P.brk=CK_T.breakMin;P.pl='break';P.brks++;return''}
  case'run':{if(!live)return LIVE;const L=ckSup(s,g[0]);if(!L.length)return'Pick an item.';return ckOrder(s,g[0],L.length-1,g[1],1)}
  case'flash':{if(!live)return LIVE;if(s.flash>0)return'A flash promo is already running.';s.flash=60;return''}
  case'clean':{if(!live)return LIVE;if(s.cln>0)return'Cleaning is under way.'; // the push turns serving to cleaning, so it needs someone on serving now (or you serving or cleaning)
   if(s.me!=='serve'&&s.me!=='clean'&&!s.staff.some(p=>p.st==='serve'&&ckOnRoster(s,p)&&s.t>=CK_SHIFT[p.sh].a&&s.t<CK_SHIFT[p.sh].b))return'Nobody is on serving to clean. Move someone to cleaning, or work there yourself.';
   s.cln=15;return''}
  case'filter':{if(!fr)return'No such fryer.';if(fr.q>=CK_T.filterMax)return'The oil is still fresh.';if(s.cash<CK_T.filterCost)return`You need ${peso(CK_T.filterCost)}.`;
   ckOut(s,'filter',CK_T.filterCost);fr.q=Math.min(CK_T.filterMax,fr.q+CK_T.filter);return''}
  case'change':{if(!fr)return'No such fryer.';if(fr.b)return'Wait for the batch to finish.';if(s.stock.oil<1)return'No spare oil tin: order one or make a market run.';
   ckTake(s,'oil',1);fr.q=100;if(live)fr.off=Math.max(fr.off,CK_T.change);return''}
  case'work':{if(g[0]!=null&&!CK_ST[g[0]])return'Pick a station.';s.me=g[0]||null;return''}
  case'pest':{if(!s.pests)return'There are no pests.';if(s.cash<CK_T.pest)return`Pest control costs ${peso(CK_T.pest)}.`;ckOut(s,'pest',CK_T.pest);s.pests=0;s.dirty=0;return''}
  case'order':return ckOrder(s,g[0],g[1],g[2]);
  case'marinate':{const n=Math.round(g[0]);if(!(n>=0))return'Pick an amount.';if(n>s.chl)return`The chiller holds ${s.chl} pieces.`;s.mar=n;return''}
  case'borrow':{const k=g[0],amt=Math.round(g[1]);if(k!=='micro'&&k!=='fivesix')return'Pick a lender.';if(!(amt>0))return'Pick an amount.';if(amt>ckLimit(s,k))return'That is over the limit.';
   const d=addLoan(s,k,amt),dt=ckDate(s);if(dt.d===1||dt.d>=16)d.fresh=1;s.acc.in.loan+=amt;return''} // fresh: about a month of use before the first payment, as in Town
  case'repay':{const d=s.debts.find(x=>x.id===g[0]);if(!d)return'No such loan.';const amt=g[1]==='all'||g[1]==null?d.bal:Math.round(g[1]);if(!(amt>0))return'Pick an amount.';
   if(s.cash<1)return'You have no cash to pay with.';const p=payDebt(s,d,amt);s.acc.out.loanpay=(s.acc.out.loanpay||0)+p;return''}
 }
 if(live)return PLAN;
 switch(a){
  case'price':{const k=g[0],p=Math.round(g[1]);if(!CK_MENU[k])return'Pick an item.';if(!(p>=1&&p<=CK_MENU[k].p*3))return'Pick a sensible price.';
   if(S0.fran){const lo=Math.ceil(CK_MENU[k].p*.9),hi=Math.floor(CK_MENU[k].p*1.1);if(p<lo||p>hi)return`Franchise prices stay within 10% of the list: ${peso(lo)} to ${peso(hi)}.`}
   s.menu[k]=p;return''}
  case'appmul':{const m=+g[0];if(!(m>=1&&m<=1.5))return'App prices can be 0% to 50% above walk-in prices.';s.appMul=Math.round(m*100)/100;return''}
  case'app':{if(!CK_APPS[g[0]])return'Pick an app.';s.app[g[0]].on=g[1]?1:0;return''}
  case'recipe':{const k=g[0];let v=g[1];if(!CK_RECIPE[k])return'Pick a recipe choice.';if(k==='unl')v=v?1:0;if(!CK_RECIPE[k][v])return'Pick an option.';
   if(S0.fran&&CK_FRAN_FIXED.includes(k))return'The franchise fixes the recipe.';s.rec[k]=v;return''}
  case'hire':{const c=s.cand[g[0]];if(!c)return'Pick an applicant.';if(s.staff.length>=CK_T.maxStaff)return`The shop has room for ${CK_T.maxStaff} staff.`;
   if(s.cash<CK_T.cert)return`You need ${peso(CK_T.cert)} for the health certificate.`;ckOut(s,'certs',CK_T.cert);c.cert=s.day+3;s.cand.splice(g[0],1);s.staff.push(c);return''}
  case'fire':{if(!P)return'No such worker.';s.staff=s.staff.filter(p=>p!==P);return''}
  case'raise':{if(!P)return'No such worker.';const amt=Math.round(g[1]);if(!(amt>0))return'Pick an amount.';P.pay+=amt;P.mo=Math.min(100,P.mo+Math.min(20,100*amt/P.wage));return''}
  case'shift':{if(!P)return'No such worker.';if(!CK_SHIFT[g[1]])return'Pick a shift.';P.sh=g[1];return''}
  case'mk':{const k=g[0],v=g[1];
   if(k==='tarp'){if(s.mk.tarp)return'The sign is already up.';if(s.cash<CK_MK.tarp.once)return`You need ${peso(CK_MK.tarp.once)}.`;ckOut(s,'mk',CK_MK.tarp.once);s.mk.tarp=1;return''}
   if(k==='fly'){if(v&&!CK_MK.fly.pull[v])return'Flyers go near the school or the offices.';s.mk.fly=v||'';return''}
   if(k==='post'||k==='loyal'){s.mk[k]=v?1:0;return''}
   if(k==='ads'){const b=Math.round(+v||0);if(b<0||b>5000)return'Pick a daily budget up to ₱5,000.';s.mk.ads=b;return''}
   return'Pick a marketing option.'}
  case'promo':{if(g[0]!=null&&!CK_PROMO[g[0]])return'Pick a promo.';s.promo=g[0]||null;return''}
  case'upgrade':{const U=CK_UP[g[0]];if(!U)return'Pick an upgrade.';if(U.only&&U.only!==s.start)return'Only the roadside shop can add that.';if(s.ups.includes(g[0]))return'Already done.';
   if(s.cash<U.cost)return`You need ${peso(U.cost)}.`;ckOut(s,'upgrades',U.cost);s.ups.push(g[0]);
   if(g[0]==='fryer')s.fry.push(ckFryer());else if(g[0]==='frz')s.frz+=200;else if(g[0]==='chl')s.chl+=100;else s.tables+=2;return''}
 }
 return'Unknown action.'}

// ===== Chicken Shop view =====
/* Money Town: Chicken Shop VIEW (draft for Task 3; merged into chicken.js after the engine work).
   It reads S.chicken and changes the game only through ckAct, ckTick, ckDayStart, ckDayEnd, ckDay and ckPlanCheck.
   Math.random is used only for looks (sprite variety, speech bubbles, where the cleaner wanders). Top-level code only defines things.
   Hooks the next task extends: ckPlanSheet() (the plan sheet), ckReport(r) (the closing report), CK_STEPS and ckCoach() (coach goals),
   ckOpenShop() (the Open the shop step). */
let CBUSY=0;
const CK_UNI={till:'#e0503c',bread:'#f2a81d',fry:'#2e86c1',serve:'#2f9e57',clean:'#8e5fc0'}; // uniform colour by station
const CK_APPCOL={a:'#2bb673',b:'#ff7a1a'};
// where a party sits around a table, relative to the table tile: [dx, dy, facing]
const CK_GRP=[[-.45,.3],[.45,.3],[0,.55],[-.5,-.2]]; // where a standing party's members stand around the leader
const CK_SEAT=[[-.72,-.1,'right'],[.72,-.1,'left'],[-.72,-.55,'right'],[.72,-.55,'left'],[0,-.78,'down']];
// Coach goals (spec section 5). spot(s) puts the arrow on the thing to tap, and only while tapping it completes the step.
// done() reads flags in s.vcf (view bookkeeping: set when the player does the thing, or by ckFlags), so a step never comes undone.
const CK_STEPS=[
 {t:'Fry your first batch',d:s=>!ckLive(s)?'Your crew breads the marinated chicken, and the fryer turns it into sales. Open the shop, then fry a batch yourself.':
   {busy:'The cook has a batch in the fryer. Tap the fryer (follow the arrow), then Fry next: your batch goes in as soon as this one comes out.',queued:'Your batch is next: it goes in as soon as the fryer is free and pieces are breaded. A batch takes 12 minutes.',none:'Your crew is breading the first pieces. Tap the fryer (follow the arrow), then Fry next: your batch goes in as soon as pieces are ready.'}[ckFryW(s)]||'Tap the fryer (follow the arrow), pick how many breaded pieces go in, then Fry. A batch takes 12 minutes, then waits in the holding cabinet.',
  done:s=>!!s.vcf?.fry,spot:s=>ckLive(s)?ckObjAt('fry0'):null,btn:s=>s.phase==='plan'?'Open the shop':ckLive(s)?'Open the fryer':'',go:s=>s.phase==='plan'?ckOpenShop():ckCardOpen('fry')},
 {t:'Serve 50 customers in a day',d:()=>'Keep pieces in the holding cabinet so the line keeps moving. People who wait too long walk out.',done:s=>!!s.vcf?.s50,prog:s=>[s.phase==='live'?s.dd.served:0,50],btn:s=>s.phase==='plan'?'Open the shop':'',go:()=>ckOpenShop()},
 {t:'Order from a supplier',d:s=>s.phase==='live'?'Tap the freezer for a market run: supermarket prices, here in 30 minutes. Cheaper orders are placed between days, on the plan sheet.':'The market dealer delivers tomorrow morning; the farm distributor is steadier but takes 2 days. Tap the freezer, or order on the Stock tab.',
  done:s=>!!s.vcf?.order,spot:s=>s.phase==='plan'||ckLive(s)?ckObjAt('frz'):null,btn:s=>s.phase==='plan'?'Order stock':'',go:()=>ckPlanSheet('stock')},
 {t:'Hire a second cook',d:s=>(s.phase==='plan'?'Hire':'After closing, hire')+' an applicant on the plan sheet\'s Staff tab and put them on breading or the fryer, so the kitchen keeps up in the rushes.',done:s=>!!s.vcf?.hire,btn:s=>s.phase==='plan'?'Hire staff':'',go:()=>ckPlanSheet('staff')},
 {t:'Run a promo',d:s=>ckLive(s)?'Tap the till for a flash promo: 10% off everything for an hour pulls buyers away from the rival.':'Pick a promo on the plan sheet\'s Marketing tab, such as the student discount, or run a flash promo at the till while the shop is open.',
  done:s=>!!s.vcf?.promo,spot:s=>ckLive(s)?ckObjAt('till'):null,btn:s=>ckLive(s)?'Flash promo':s.phase==='plan'?'Pick a promo':'',go:s=>ckLive(s)?ckCardOpen('counter'):ckPlanSheet('mk')},
 {goal:1,t:'Reach a 4-star rating',d:()=>'Fresh, crisp chicken, short waits, fair prices and a clean shop raise the rating. The closing report says what customers think.',done:s=>!!s.vcf?.r4,prog:s=>[s.rating,4]},
 {goal:1,t:'Earn back 25% of the setup',d:s=>`Earned back is cash above your starting ${peso(s.cash0)}, less loans and unpaid supplier bills. A quarter of the setup is ${peso(s.setup*.25)}.`,done:s=>!!s.vcf?.b25,prog:s=>[Math.max(0,ckBackNow(s)),s.setup*.25]}];
const ckLive=s=>s.phase==='live'&&!s.closed&&s.t<CK_DAY;
// can the player fry now: 'ok' (a fryer not kept for their batch is free), 'queued' (the player's batch waits for the fryer or its pieces), 'none' (a fryer is free but nothing is breaded) or 'busy' (every fryer cooking, off or out of gas)
const ckFryW=s=>s.br.n&&s.fry.some(f=>!f.b&&!f.off&&f.gas>0&&!f.nx)?'ok':s.fry.some(f=>f.nx)?'queued':s.fry.some(f=>!f.b&&!f.off&&f.gas>0)?'none':'busy';
// the batch size the fryer card offers: capped by the breaded pieces only when a fryer can take a batch now; a batch for later (Fry next) waits for all its pieces
const ckFn=s=>ckFryW(s)==='ok'?Math.min(ckV.fn,s.br.n):ckV.fn;
const ckPl=(n,one,many=one+'s')=>`${n} ${n===1?one:many}`;
const ckU=(n,k)=>ckPl(n,CK_STOCK[k].u.replace(/s$/,''),CK_STOCK[k].u); // an amount of stock in its unit: 1 piece, 3 cups, 2.5 kg
// cash still to go out at tonight's closing while the shop is open: the day's wages (the closer's clean-up too) and contributions, rent, power,
// living costs and marketing, fees and app commission on sales so far. Earned back less this is what closing keeps, so the meter only fills when the goal is really reached.
function ckDue(s){if(s.phase!=='live')return 0;const S0=CK_STARTS[s.start],sales=s.acc.in.sales||0,ap=s.dd?.appSales||{a:0,b:0},ros=s.staff.filter(p=>ckOnRoster(s,p)),
  closer=ros.find(p=>p.st==='clean')||ros.reduce((a,p)=>!a||CK_SHIFT[p.sh].b>CK_SHIFT[a.sh].b?p:a,null);let w=0;
 for(const p of ros){const h=CK_SHIFT[p.sh].h+(p===closer&&!s.closed?CK_T.closeMin/60:0);w+=p.pay*Math.min(8,h)/8+Math.max(0,h-8)*p.pay/8*1.25}
 return w*1.14+S0.rent/30+S0.util+S0.living/30+sales*(S0.pct+S0.royalty+S0.fund)+ap.a*CK_APPS.a.comm+ap.b*CK_APPS.b.comm+(s.closed?0:(s.mk.fly?CK_MK.fly.day:0)+(s.mk.ads||0))+(ckDate(s).d===1?s.debts.reduce((a,d)=>a+(d.fresh?0:d.bal*d.mo),0):0)} // a 1st of the month adds the loans' interest
const ckBackNow=s=>ckBack(s)-ckDue(s);
// the tile just below a map object: px.js draws the arrow tip 6 pixels above a hint tile, so it lands on the object, and tapping the object opens its card
const ckObjAt=id=>{const o=ckV.G?.def.objs.find(o=>o.id===id);return o?[o.tx+(o.w>>1),o.ty+o.h]:null};
const ckFlag=(s,k)=>{(s.vcf||(s.vcf={}))[k]=1};
function ckFlags(s){if(s.phase==='live'&&s.dd?.served>=50||s.log.some(r=>r.served>=50))ckFlag(s,'s50');if(s.rating>=4)ckFlag(s,'r4');if(ckBackNow(s)>=s.setup*.25)ckFlag(s,'b25');if(s.fry.some(f=>f.b?.me))ckFlag(s,'fry');
 if(s.staff.some(p=>p.id>CK_STARTS[s.start].st.length&&(p.st==='bread'||p.st==='fry')))ckFlag(s,'hire')} // a cook: someone you hired (the starting crew has the first ids), on breading or the fryer
const CK_SD={court:'A stall in a busy Metro Manila mall food court. Heavy foot traffic, families on weekends. The seats are shared, so there are no tables to clean.',
 road:'A province town shop near a school and the jeepney terminal. Students and commuters, 3 tables of your own. Rain keeps people home.',
 fran:'A franchise outlet in a Metro Manila strip mall. The brand pulls customers from day 1, but the franchisor fixes the recipe, the supplier and the prices.'};
const ckGeoC={},ckPV={};
let ckPick='court',ckV={spd:1};

/* ---------- the shop maps: tiles, furniture, and every place people stand ---------- */
// ckGeo(start, tables, fryers) → {def (a PX.map def), door, spawn, exits, q, till, wait, tables, seats:[{t,st}], st:{station:[tiles]}, brk, insp, and drawing anchors}
function ckGeo(start,nt,nf){const S0=CK_STARTS[start];if(nt==null)nt=S0.tables;if(nf==null)nf=S0.fryers;const key=start+':'+nt+':'+nf;if(ckGeoC[key])return ckGeoC[key];
 const W=22,H=12,g=Array.from({length:H},()=>Array(W).fill('.')),F=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)g[j][i]=c},O=[],ob=(id,kind,tx,ty,w,h,opt={})=>O.push({id,kind,tx,ty,w,h,opt});
 let rv=S0.rival.n.replace(/ Fried Chicken$/,'');if(rv.length>15)rv=S0.rival.who;rv=rv.toUpperCase();
 const G={},col=S0.fran?'#e0a526':'#d94a2b';
 if(S0.shared){// a food-court stall: kitchen and counter, the rival's stall beside it, shared tables in front
  F(0,0,W,11,'+');F(0,11,W,1,'P');g[11][5]=g[11][13]=g[11][19]='E';F(0,0,1,5,'W');F(11,0,1,5,'W');F(1,0,10,1,'B');F(1,1,10,4,'K');g[3][1]='m';g[3][10]='s';g[4][10]='g';
  ob('frz','ckfrz',1,0,1,2);ob('chl','ckchl',2,0,1,2);ob('shelf','ckshelf',3,0,1,2);ob('menu','ckmenu',4,0,3,1);ob('rice','ckrice',4,1,1,1,{n:S0.cookers});ob('gravy','ckgravy',5,1,1,1);ob('drinks','ckdrinks',6,1,1,1);
  ob('bread','ckbread',7,0,2,2);ob('fry0','ckfryer',9,0,2,2);
  ob('ctr0','ckctr',1,4,2,1,{c:col});ob('till','cktill',3,4,1,1,{c:col});ob('hold','ckhold',4,4,3,1,{c:col});ob('ctr2','ckctr',7,4,3,1,{c:col,cond:1});
  ob('rival','ckstall',12,0,5,5,{sign:rv,c:'#3f6fb0'});ob('stall','ckstall',17,0,5,5,{sign:'HALO-HALO',c:'#8c5a8a',oil:'#ffd0e0'});
  G.tables=[[6,7],[9,7],[12,7],[15,7],[6,9],[9,9],[12,9],[15,9]];G.tables.forEach(([x,y],i)=>ob('table'+i,'cktable',x,y,1,1,{c:'#e8e2d0'}));
  G.q=[[3,6],[3,7],[3,8],[3,9],[3,10],[2,10],[2,9],[2,8],[2,7],[2,6]];G.till=[3,5];
  G.wait=[[5,5],[6,5],[4,5],[7,5],[8,5],[9,5],[10,5],[5,6],[6,6],[7,6],[8,6],[9,6],[10,6],[4,6]];
  G.st={till:[[3,3],[2,3]],serve:[[5,3],[4,3],[6,3]],bread:[[7,2],[8,2],[6,2]],fry:[[9,2],[10,2]],clean:[[1,3],[1,2]]};G.brk=[[10,3]];
  G.door=[5,11];G.peek=[5,8];G.spawn=[[5,11],[13,11],[19,11],[5,11]];G.exits=[[5,11],[13,11],[19,11]];G.me=[5,2];G.insp=[8,3];
  G.fry=[[9,0]];G.hold=[4,4,3];G.chl=[2,0];G.bread=[7,0];G.rice=[4,1];G.gravy=[5,1];G.menu=[4,0];G.ctr=[7,4];G.open=[1,4];G.rv=[12,0,1];G.out=[];G.lamps=[];G.bike=[];G.kx=[1,10]}
 else{const fr=!!S0.fran;// a shop of its own: kitchen at the back, counter, tables, the front wall and door, then the street and the rival across the side street
  F(0,0,1,10,'W');F(16,0,1,10,'W');F(1,0,15,1,'B');F(1,1,15,4,'K');F(1,5,15,5,'F');F(0,10,17,1,'G');g[10][0]=g[10][16]='M';g[10][5]='D';g[3][1]='s';g[3][2]='m';g[4][15]='g';
  F(17,0,1,12,fr?'=':'#');F(18,0,4,10,fr?'+':'.');F(18,10,4,1,'=');F(0,11,17,1,'=');F(18,11,4,1,'=');
  g[10][21]='l';if(fr)g[2][19]='l';else{g[1][19]='T';g[4][21]='T';g[0][21]='T'}
  ob('frz','ckfrz',1,0,2,2);ob('chl','ckchl',3,0,1,2);ob('shelf','ckshelf',4,0,2,2);ob('menu','ckmenu',6,0,3,1);ob('rice','ckrice',6,1,1,1,{n:S0.cookers});ob('gravy','ckgravy',7,1,1,1);ob('drinks','ckdrinks',8,1,1,1);
  ob('bread','ckbread',9,0,2,2);ob('fry0','ckfryer',11,0,2,2);if(nf>1)ob('fry1','ckfryer',13,0,2,2);else ob('slot','ckslot',13,0,2,2);ob('sink','cksink',15,0,1,2);
  ob('ctr0','ckctr',1,4,3,1,{c:col});ob('till','cktill',4,4,1,1,{c:col});ob('ctr1','ckctr',5,4,1,1,{c:col});ob('hold','ckhold',6,4,3,1,{c:col});ob('ctr2','ckctr',9,4,6,1,{c:col,cond:1});
  ob('sign','cksign',7,10,4,1,{sign:fr?S0.fran.toUpperCase():'FRIED CHICKEN',bg:col});ob('rival','ckrival',18,6,4,4,{sign:rv,c:fr?'#c94f7c':'#3f6fb0'});
  G.tables=(fr?[[7,7],[10,7],[13,7],[7,9],[10,9],[13,9]]:[[6,7],[8,7],[10,7],[12,7],[14,7],[6,9],[8,9],[10,9],[12,9],[14,9]]).slice(0,nt);
  G.tables.forEach(([x,y],i)=>ob('table'+i,'cktable',x,y,1,1));
  G.q=[[4,6],[4,7],[4,8],[4,9],[3,9],[3,8],[3,7],[3,6],[2,6],[2,7]];G.till=[4,5];
  G.wait=[[7,5],[8,5],[6,5],[9,5],[10,5],[11,5],[12,5],[13,5],[14,5],[5,5],[6,6],[8,6],[10,6],[12,6],[14,6],[7,6],[9,6],[11,6],[13,6]];
  G.st={till:[[4,3],[3,3],[5,3]],serve:[[7,3],[8,3],[6,3],[9,3]],bread:[[9,2],[10,2],[8,2]],fry:nf>1?[[11,2],[13,2],[12,2],[14,2]]:[[11,2],[12,2],[13,2]],clean:[[15,2],[2,3],[15,3]]};G.brk=[[1,3],[1,2]];
  G.door=[5,10];G.peek=[5,11];G.spawn=[[2,11],[3,11],[7,11],[8,11],[9,11],[1,11]];G.exits=[[0,11],[21,11]];G.me=[7,2];G.insp=[13,3];
  G.fry=nf>1?[[11,0],[13,0]]:[[11,0]];G.hold=[6,4,3];G.chl=[3,0];G.bread=[9,0];G.rice=[6,1];G.gravy=[7,1];G.menu=[6,0];G.ctr=[9,4];G.open=[5,10];G.rv=[18,6,0];
  G.out=[[17,0,5,11],[0,11,22,1]];G.lamps=[[21,10],...(fr?[[19,2]]:[])];G.bike=[[7,11],[3,11],[9,11]];G.kx=[1,15]}
 for(const[x,y]of G.q)g[y][x]=g[y][x]==='F'?'q':'p';
 G.seats=G.tables.map(t=>({t,st:[t[0]-1,t[1]]}));
 G.ids={frz:'stock',chl:'stock',shelf:'stock',drinks:'stock',menu:'counter',rice:'prep',gravy:'prep',bread:'prep',fry0:'fry',fry1:'fry',slot:'fry',sink:'dining',
  ctr0:'counter',ctr1:'counter',ctr2:'counter',till:'counter',hold:'hold',sign:'counter',rival:'rival'};
 G.def={rows:g.map(r=>r.join('')),legend:{...PX.LEGEND,K:'kfloor',F:'ffloor',q:'qspot',p:'pspot',B:'kwall',W:'swall',M:'fwall',G:'fwin',D:'cdoor',E:'mdoor',g:'kgate',s:'stool',m:'kmop',P:'rail'},objs:O,spawn:G.me,cars:[]};
 return ckGeoC[key]=G}
// PX.map def for a start; tables and fryers default to the start's (pass the state's after upgrades)
const ckMap=(start,nt,nf)=>ckGeo(start,nt,nf).def;
// Every place a person can stand (for the map check), with upgrades included
function ckPlaces(start){const S0=CK_STARTS[start],G=ckGeo(start,S0.tables+(CK_UP.tables.only===start?2:0),S0.fryers+(CK_UP.fryer.only===start?1:0)),all=[],add=(id,p)=>all.push({id,x:p[0],y:p[1]});
 G.q.forEach((p,i)=>add('q'+i,p));add('till',G.till);G.wait.forEach((p,i)=>add('wait'+i,p));G.seats.forEach((p,i)=>add('seat'+i,p.st));
 for(const k in G.st)G.st[k].forEach((p,i)=>add(k+i,p));G.brk.forEach((p,i)=>add('break'+i,p));add('insp',G.insp);G.spawn.forEach((p,i)=>add('street'+i,p));G.exits.forEach((p,i)=>add('exit'+i,p));add('door',G.door);
 return{door:G.door,all}}
const ckSeatT=(s,i)=>CK_STARTS[s.start].shared?i>>1:i;
// The tile for an engine place: a customer's {k,i}, 'break', or a station {k:'fry', i: n-th person there}
function ckSpot(s,pl){const G=ckGeo(s.start,s.tables,s.fry.length);if(typeof pl==='string')pl={k:pl};const i=pl.i|0;
 switch(pl.k){case'q':return G.q[Math.min(i,G.q.length-1)];case'till':return G.till;case'wait':return G.wait[i%G.wait.length];
  case'seat':{const t=G.seats[ckSeatT(s,i)];return t?t.st:G.door}case'break':return G.brk[0];
  default:return G.st[pl.k]?G.st[pl.k][Math.min(i,G.st[pl.k].length-1)]:G.door}}

/* ---------- looks: bounded palettes, so PX.person's cache stays small ---------- */
function ckLook(ty,id,j=0,app){const k=(((id|0)*2654435761)>>>0)%8,sk=PX.SKINS[(k+j)%4],hr=['#2b1d14','#1d1b2e','#5a3a22','#3a2a20'][(k+j)%4],sty=['short','long','bun','short','long','short','bun','long'][(k+j*3)%8];
 if(ty==='rd'){const c=CK_APPCOL[app]||CK_APPCOL.a;return{skin:sk,hair:hr,style:'cap',hat:c,shirt:c,pants:'#2a2433',pack:c}}
 if(ty==='st')return{skin:sk,hair:hr,style:sty,shirt:'#f4f4f4',pants:k%2?'#2a3a6a':'#3a3f58',pack:['#3a6fd8','#e05a7a','#3fae5a','#ff9f1c'][k%4]};
 if(ty==='of')return k%3?{skin:sk,hair:hr,style:sty,shirt:['#a9c8f0','#ffffff','#f0b8c8','#d8e8d0'][k%4],pants:k%2?'#2a2433':'#3a3f58'}:{skin:sk,hair:hr,style:'short',shirt:'#ffffff',pants:'#2a2433',tie:['#c0392b','#2a4a8a'][k%2]};
 if(ty==='in')return{skin:'#c68642',hair:'#1d1b2e',style:'short',shirt:'#ffffff',pants:'#3a3f58',tie:'#2a4a8a'};
 return{skin:sk,hair:hr,style:j?['short','bun','long','cap'][(k+j)%4]:sty,hat:'#ffd84a',shirt:['#ff9f1c','#3fae5a','#c94f7c','#4c8dff','#ffd84a','#8c5a8a'][(k+j)%6],pants:['#3a3f58','#4a3a2a','#5a6a8a'][(k+j)%3]}}
const ckStaffLook=p=>({skin:PX.SKINS[p.id%4],hair:['#2b1d14','#1d1b2e','#5a3a22'][p.id%3],style:'cap',hat:CK_UNI[p.st],shirt:CK_UNI[p.st],pants:'#2a2433',apron:'#ffffff'});

/* ---------- people: sprites follow the engine's places along PX.path, catch up when behind, never block ---------- */
function ckSpr(G,kind,id){const o=G.spawn[Math.random()*G.spawn.length|0];return{kind,id,x:o[0],y:o[1],path:[],trail:[],f:0,dir:'up',mov:0,e:[],exit:G.exits[Math.random()*G.exits.length|0]}}
function ckGo(sp,t,pos,face,m){if(!t)return;sp.face=face;const k=t+''+(pos||'');if(sp.gk===k)return;sp.gk=k;sp.goal=t;sp.pos=pos;sp.posDone=0;
 const P=ckV.snap?null:PX.path(m.solid,m.W,m.H,[Math.round(sp.x),Math.round(sp.y)],t);if(P)sp.path=P;else{sp.x=t[0];sp.y=t[1];sp.path=[];if(pos){sp.x=pos[0];sp.y=pos[1];sp.posDone=1}}}
const ckArr=sp=>!sp.path.length&&(!sp.pos||sp.posDone);
function ckStep2(sp,dt){const L=sp.path.length+(sp.pos&&!sp.posDone?1:0);if(!L){sp.mov=0;return}
 const f=Math.sqrt(ckV.spd||1);let d=Math.max((reduced?10:4.5)*f,L*f/(reduced?.4:.8))*dt;
 while(d>1e-6){const n=sp.path.length?sp.path[0]:sp.pos&&!sp.posDone?sp.pos:null;if(!n)break;const dx=n[0]-sp.x,dy=n[1]-sp.y,dist=Math.hypot(dx,dy);
  if(dist>1e-6)sp.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
  if(dist<=d){sp.x=n[0];sp.y=n[1];d-=dist;if(sp.path.length)sp.path.shift();else sp.posDone=1}else{sp.x+=dx/dist*d;sp.y+=dy/dist*d;d=0}}
 sp.mov=1;sp.f+=dt*10;const tl=sp.trail,lp=tl[tl.length-1];if(!lp||Math.hypot(sp.x-lp[0],sp.y-lp[1])>=.25){tl.push([sp.x,sp.y]);if(tl.length>16)tl.shift()}
 if(ckArr(sp)){sp.mov=0;if(sp.face)sp.dir=sp.face}}
// a point d tiles back along the leader's trail (family members walk in a line)
function ckTrail(sp,d){let px=sp.x,py=sp.y;for(let i=sp.trail.length-1;i>=0;i--){const q=sp.trail[i],l=Math.hypot(px-q[0],py-q[1]);if(l>=d&&l>0)return[px+(q[0]-px)*d/l,py+(q[1]-py)*d/l];d-=l;px=q[0];py=q[1]}return[px,py]}
function ckEnt(sp,j,x,y,dir,mv,look){const e=sp.e[j]||(sp.e[j]={});e.x=e.tx=x;e.y=e.ty=y;e.t=mv?.5:1;e.f=sp.f+j*.7;e.dir=dir;e.look=look;return e}
// at most 4 bubbles (3 on a phone's narrow map); force (the inspector) skips the cap
function ckSay(sp,text,force){if(!sp||!text)return;ckV.bubs=ckV.bubs.filter(b=>b.sp!==sp);if(ckV.bubs.length>=(ckV.w?.vw<260?3:4)&&!force)return;ckV.bubs.push({sp,text:String(text).toUpperCase(),t:0,d:reduced?1.8:2.8})}
const ckFace=st=>st==='till'||st==='serve'?'down':'up';
function ckPeople(w,s,dt){const G=ckV.G,m=w.map,live=s.phase==='live',spr=ckV.spr,dd=s.dd||{},out=[],hits=[];
 if(ckV.ddRef!==s.dd){ckV.ddRef=s.dd;ckV.dc={pricey:dd.pricey||0,turned:dd.turned||0,noSeat:dd.noSeat||0,batches:dd.batches||0,served:dd.served||0};ckV.cm={...(dd.cm||{})};ckV.why={pricey:0,turned:0,noSeat:0}}
 for(const k of['pricey','turned','noSeat']){const v=dd[k]||0;ckV.why[k]+=Math.max(0,v-ckV.dc[k]);ckV.dc[k]=v}
 if(dd.cm)for(const k in dd.cm){const d=dd.cm[k]-(ckV.cm[k]||0);if(d>0&&k!=='walk'&&k!=='pricey')for(let i=0;i<Math.min(d,2);i++)ckV.cmq.push(k);ckV.cm[k]=dd.cm[k]}
 if(ckV.cmq.length>6)ckV.cmq.splice(0,ckV.cmq.length-6);
 if((dd.served||0)>ckV.dc.served){ckV.dc.served=dd.served;const now=performance.now();if(now-ckV.cashT>900){ckV.cashT=now;snd('cash')}}
 // customers and riders
 const seen=new Set(),used=new Set();for(const sp of spr.values())if(sp.wi!=null)used.add(sp.wi);
 for(const c of live?s.cus:[]){const key='c'+c.id;seen.add(key);let sp=spr.get(key);
  if(!sp){sp=ckSpr(G,'c',c.id);sp.ty=c.ty;sp.n=c.n;sp.looks=Array.from({length:Math.min(c.n,5)},(_,j)=>ckLook(c.ty,c.id,j,c.app));spr.set(key,sp);
   if(c.pl.k==='out'){sp.peek=1;const W=ckV.why;sp.say=W.pricey>0?(W.pricey--,CK_SAY.pricey):W.turned>0?(W.turned--,CK_SAY.wait):W.noSeat>0?(W.noSeat--,'Walang upuan!'):''}}
  sp.c=c;if(sp.peek)continue;const k=c.pl.k;
  if(k!==sp.pk){const was=sp.pk;sp.pk=k;if(was==='wait'){used.delete(sp.wi);sp.wi=null}
   if(k==='out'&&(was==='q'||was==='wait'||was==='till')&&c.w>=c.pat)ckSay(sp,c.ty==='rd'?'Cancel na lang!':ckOutNow(s)?CK_SAY.out:CK_SAY.walk);
   else if((k==='seat'||k==='out')&&(was==='wait'||was==='till')&&ckV.cmq.length&&Math.random()<.45)ckSay(sp,CK_SAY[ckV.cmq.shift()]);
   if(k==='wait'&&c.ty==='rd')sp.rdT=0}
  if(k==='q')ckGo(sp,G.q[Math.min(c.pl.i,G.q.length-1)],null,'up',m);
  else if(k==='till')ckGo(sp,G.till,null,'up',m);
  else if(k==='wait'){if(sp.wi==null){let i=0;while(used.has(i)&&i<G.wait.length-1)i++;sp.wi=i;used.add(i)}ckGo(sp,G.wait[sp.wi],null,'up',m);
   if(c.ty==='rd'&&c.w>6&&!sp.asked){sp.asked=1;ckSay(sp,'Nasaan na order ko?')}}
  else if(k==='seat'){const ti=ckSeatT(s,c.pl.i),T=G.seats[ti];if(T){const sl=CK_STARTS[s.start].shared?(c.pl.i&1):0,o=CK_SEAT[sl];sp.seat={tx:T.t[0],ty:T.t[1],sl};ckGo(sp,T.st,[T.t[0]+o[0],T.t[1]+o[1]],o[2],m)}}
  else ckGo(sp,sp.exit,null,'down',m)}
 for(const[key,sp]of spr){if(sp.kind!=='c')continue;const here=seen.has(key);
  if(sp.peek){// came to the door, did not come in: say why, then walk off
   if(!sp.atDoor){ckGo(sp,G.peek,null,'up',m);if(ckArr(sp)){sp.atDoor=1;if(sp.say&&Math.random()<.8)ckSay(sp,sp.say)}}
   else{ckGo(sp,sp.exit,null,'down',m);if(ckArr(sp)&&!here)spr.delete(key)}continue}
  if(!here){if(!sp.leaving){sp.leaving=1;if(sp.wi!=null)used.delete(sp.wi);sp.wi=null;sp.seat=null;ckGo(sp,sp.exit,null,'down',m)}if(ckArr(sp))spr.delete(key)}}
 // staff: at their station (or the one they help), on a break, or out of the door when off shift
 const cnt={};for(const p of s.staff){const key='s'+p.id,on=live?p.pl!=='off':p.sh!=='off'&&!s.over;let sp=spr.get(key);
  if(on&&!sp){sp=ckSpr(G,'s',p.id);spr.set(key,sp)}if(!sp)continue;sp.looks=[ckStaffLook(p)];sp.p=p;
  if(!on){if(!sp.leaving){sp.leaving=1;ckGo(sp,sp.exit,null,'down',m)}if(ckArr(sp))spr.delete(key);continue}sp.leaving=0;
  if(live&&p.pl==='break'){ckGo(sp,G.brk[(cnt.brk=(cnt.brk||0)+1)%G.brk.length],null,'down',m);continue}
  const st=live?p.at:p.st;
  if(st==='clean'&&live&&!CK_STARTS[s.start].shared&&s.dirt>8&&G.seats.length){if(!sp.roam||ckArr(sp)&&(sp.rt-=dt)<=0){sp.roam=G.seats[Math.random()*G.seats.length|0].st;sp.rt=1.2+Math.random()*2}ckGo(sp,sp.roam,null,'down',m)}
  else{sp.roam=null;const L=G.st[st]||G.st.till,i=(cnt[st]=(cnt[st]||0)+1)-1;ckGo(sp,L[i%L.length],null,ckFace(st),m)}}
 for(const[key,sp]of spr)if(sp.kind==='s'&&!s.staff.some(p=>'s'+p.id===key)){if(!sp.leaving){sp.leaving=1;ckGo(sp,sp.exit,null,'down',m)}if(ckArr(sp))spr.delete(key)}
 // little staff lines: a batch goes in, food is short
 if((dd.batches||0)>ckV.dc.batches){ckV.dc.batches=dd.batches;if(Math.random()<.4)ckSay([...spr.values()].find(sp=>sp.kind==='s'&&sp.p.at==='fry'&&!sp.leaving),'Prito na!')}
 if(live&&!s.closed&&(ckV.shortT-=dt)<=0){ckV.shortT=9;if(!s.hold.length&&s.cus.some(c=>c.pl.k==='wait'&&!c.mv&&c.nd&&c.nd.p>0))ckSay([...spr.values()].find(sp=>sp.kind==='s'&&(sp.p.at==='serve'||sp.p.at==='till')&&!sp.leaving),'Sandali lang po!')}
 // the sanitary inspector, on the minute the engine set
 const ins=spr.get('i');if(live&&!s.closed&&s.insp>=0&&s.t>=s.insp-8&&s.t<s.insp+8){let sp=ins;if(!sp){sp=ckSpr(G,'i',0);sp.looks=[ckLook('in',0)];spr.set('i',sp);ckSay(sp,'Sanitary inspection po!',1)}ckGo(sp,G.insp,null,'up',m)}
 else if(ins){if(!ins.leaving){ins.leaving=1;ckGo(ins,ins.exit,null,'down',m)}if(ckArr(ins))spr.delete('i')}
 // move everyone, then hand px.js what to draw
 for(const sp of spr.values()){ckStep2(sp,dt);const L=sp.looks;out.push(ckEnt(sp,0,sp.x,sp.y,sp.dir,sp.mov,L[0]));
  if(L.length>1){const sit=sp.seat&&sp.pk==='seat'&&sp.posDone,n=sit?L.length:Math.min(L.length,3);
   for(let j=1;j<n;j++){if(sit){const o=CK_SEAT[(sp.seat.sl+j)%5];out.push(ckEnt(sp,j,sp.seat.tx+o[0],sp.seat.ty+o[1],o[2],0,L[j]))}
    else if(!sp.mov){const o=CK_GRP[j-1];out.push(ckEnt(sp,j,sp.x+o[0],sp.y+o[1],sp.dir,0,L[j]))}else{const q=ckTrail(sp,j*.7);out.push(ckEnt(sp,j,q[0],q[1],sp.dir,sp.mov,L[j]))}}}
  if(sp.kind!=='i')hits.push({x:sp.x,y:sp.y,k:sp.kind==='s'?'staff':'cust',id:sp.id})}
 w.extra=out;ckV.hits=hits;ckV.snap=0;
 const lk=s.me?ckV.meLook:ckV.look0;if(w.p.look!==lk)w.p.look=lk}

/* ---------- the overlay: oil, steam, pieces, plates, prices, night and rain outside, speech bubbles ---------- */
function ckDraw(x,cx,cy,now,w){const s=S.chicken;if(!s||ckV.w!==w)return;const dt=Math.min(.05,(now-(ckV.last||now))/1000);ckV.last=now;
 try{ckPeople(w,s,dt);ckFx(x,cx,cy,now,w,s,dt)}catch(e){if(!ckV.err){ckV.err=1;console.error(e)}}}
function ckFx(x,cx,cy,now,w,s,dt){const G=ckV.G,R=reduced,T=R?0:now/1000,live=s.phase==='live',S0=CK_STARTS[s.start];
 const P=(c,X,Y,W=1,H=1)=>pxr(x,c,Math.round(X)-cx,Math.round(Y)-cy,W,H),TX=(t,X,Y,c)=>PX.text(x,t,Math.round(X)-cx,Math.round(Y)-cy,c);
 const tag=(t,bg,X,Y,fg='#ffffff')=>{const tw=PX.tw(t)+4,L=Math.round(X-tw/2);P(PX.OUT,L-1,Y-1,tw+2,9);P(bg,L,Y,tw,7);TX(t,L+2,Y+1,fg)};
 const puff=(X,Y,k0)=>{for(let k=0;k<3;k++){const ph=R?.3+k*.2:(T*.7+k/3+k0*.17)%1,sz=2+Math.round(ph*3);x.globalAlpha=.6*(1-ph);P('#ffffff',X-sz/2+Math.sin((ph+k)*6)*2,Y-ph*16,sz,sz)}x.globalAlpha=1};
 // kitchen grease and pests
 if(s.grease>25){x.globalAlpha=Math.min(.5,(s.grease-25)/110);for(let i=0;i<12;i++)P('#8a6a3a',(G.kx[0]+(i*7)%(G.kx[1]-G.kx[0]))*16+(i*5)%10+2,(2+i%2)*16+(i*3)%9+3,3+i%3,2);x.globalAlpha=1}
 if(s.pests)for(let k=0;k<3;k++){const span=(G.kx[1]-G.kx[0])*16,X=G.kx[0]*16+((T*18+k*53)%span),Y=2*16+5+k*8+Math.sin(T*3+k)*3;P('#4a2a1a',X,Y,3,2);P('#4a2a1a',X-1,Y+2,1,1);P('#4a2a1a',X+3,Y+2,1,1)}
 // tables: plates where people eat, crumbs when the room is dirty
 const busy=new Set();if(S0.shared){for(const c of s.cus)if(c.pl.k==='seat'&&!c.mv)busy.add(c.pl.i>>1)}else for(const c of s.cus)if(c.pl.k==='seat')busy.add(c.pl.i);
 G.tables.forEach(([tx,ty],i)=>{const X=tx*16,Y=ty*16;if(busy.has(i)){P('#ffffff',X+4,Y+4,8,5);P('#e8a53a',X+5,Y+5,3,2);P('#f4f1e8',X+9,Y+5,2,3)}else if(!S0.shared&&s.tabs[i]?.u>0){P('#3d6fb8',X+5,Y+5,5,4);P('#2a4f86',X+6,Y+4,3,1)} // saved: a bag on the table
  if(!S0.shared&&s.dirt>12)for(let k=0;k<Math.min(6,(s.dirt-12)/9|0);k++)P('#7a4b2a',X+2+(i*5+k*7)%12,Y+3+(i*3+k*5)%8,1,1)});
 if(!S0.shared&&s.dirt>35)for(let k=0;k<Math.min(14,(s.dirt-35)/4|0);k++)P('#9a6a3a',(5+(k*7)%10)*16+(k*11)%14,(5+(k*3)%5)*16+(k*5)%13,2,1);
 // the chiller fills with marinated pieces; the breading tray with breaded ones
 {const X=G.chl[0]*16,Y=G.chl[1]*16,n=Math.min(12,Math.round(12*Math.min(1,(s.stock.chill+(s.qr||0))/Math.max(1,s.chl*.6))));for(let k=0;k<n;k++){const r=k>>2,c=k&3;P('#f0a8a0',X+4+c*2,Y+9+r*7,2,2);P('#d98a80',X+4+c*2,Y+10+r*7,1,1)}}
 {const X=G.bread[0]*16,Y=G.bread[1]*16;for(let k=0;k<Math.min(8,s.br.n);k++){P('#e8c98a',X+17+(k%4)*3,Y+16+(k>>2)*3,2,2);P('#c9a060',X+18+(k%4)*3,Y+17+(k>>2)*3,1,1)}}
 // fryers: oil colour by quality, baskets, bubbles and steam while a batch fries, a timer on the hood
 s.fry.forEach((f,i)=>{const o=G.fry[i];if(!o)return;const X=o[0]*16,Y=o[1]*16,oc=f.q>=60?'#e8b84a':f.q>=30?'#c98a2b':'#6a3a14',wl=[3,17];
  for(const a of wl){P(oc,X+a,Y+14,11,8);P(PX.shade(oc,1.18),X+a,Y+14,11,1)}
  if(f.b&&!f.off){const n=f.b.n,fr=f.b.fr;wl.forEach((a,wi)=>{const k=wi?Math.floor(n/2):Math.ceil(n/2);P('#9aa3b5',X+a+1,Y+15,9,1);P('#9aa3b5',X+a+1,Y+20,9,1);P('#9aa3b5',X+a+1,Y+15,1,6);P('#9aa3b5',X+a+9,Y+15,1,6);
    for(let j=0;j<k;j++)fr?P('#ffe08a',X+a+2+j*2,Y+16,1,3):P('#c9852a',X+a+2+(j%2)*4,Y+16+(j>>1)*2,3,2);
    for(let j=0;j<6;j++){const bx=X+a+1+(j*5+i*3+Math.floor(T*7+j*1.7))%9,by=Y+14+(j*3+Math.floor(T*9+j))%7;P('#fff3c4',bx,by,1,1);if(j%3===0)P('#fffbe8',bx,by-1,1,1)}
    puff(X+a+5,Y+12,i*2+wi)});
   P('#3a3f58',X+4,Y+3,24,2);P('#7dff9a',X+4,Y+3,Math.round(24*clamp(1-f.b.left/(fr?5:f.b.t||12),0,1)),2)}
  if(f.off)tag(f.sw?'NEW TANK':'NEW OIL','#ff9f1c',X+16,Y+2);else if(f.gas<=0)tag('NO GAS','#e5533d',X+16,Y+2);else if(f.gas<CK_T.gas*.15)P('#ff9f1c',X+27,Y+2,3,3)});
 if(s.rice.b.length)puff(G.rice[0]*16+8,G.rice[1]*16+1,5);if(s.grv.b)puff(G.gravy[0]*16+8,G.gravy[1]*16+2,7);
 // the holding cabinet: every piece, coloured by age; cups of fries on the pickup counter
 {const[hx,hy,hw]=G.hold,X=hx*16,Y=hy*16,per=Math.floor((hw*16-6)/4);let k=0;
  for(const h of s.hold){const c=h.age<=40?'#e8a53a':h.age<=70?'#c47f2a':'#8a5a2b';for(let j=0;j<h.n&&k<per*2;j++,k++){const r=k<per?0:1,cc=k%per;P(c,X+3+cc*4,Y+3+r*4,3,2);P(PX.shade(c,1.25),X+3+cc*4,Y+3+r*4,2,1)}}
  const fn=Math.min(4,Math.ceil(ckFriesN(s)/2));for(let j=0;j<fn;j++){const fx=G.ctr[0]*16+20+j*5,fy=G.ctr[1]*16;P(PX.OUT,fx-1,fy,5,7);P('#d94a2b',fx,fy+3,3,3);P('#ffe08a',fx,fy+1,3,2)}}
 // menu board prices (a flash promo shows SALE), open or closed sign, the rival's price and promo war
 {const X=G.menu[0]*16,Y=G.menu[1]*16;TX('1PC '+peso(s.menu.one),X+4,Y+4,'#fff8e0');if(s.flash>0&&(R||Math.floor(T*2)%2))TX('SALE 10 OFF',X+4,Y+9,'#ff8a8a');else TX('2PC '+peso(s.menu.two),X+4,Y+9,'#fff8e0')}
 {const op=live&&!s.closed&&s.t<CK_DAY;tag(op?'OPEN':'CLOSED',op?'#2f9e57':'#e5533d',G.open[0]*16+8,G.open[1]*16+(S0.shared?4:1))}
 {const[rx,ry,stall]=G.rv,X=rx*16,Y=ry*16,rv=s.rv;tag('1PC '+peso(rv.p),'#fff8e0',stall?X+40:X+18,stall?Y+62:Y+47,'#1d1b2e');if(rv.war>0&&(R||Math.floor(T*2)%2))tag('SALE!','#e5533d',X+(stall?40:32),Y+(stall?20:3))}
 // delivery riders park their motorbikes outside
 let bk=0;if(G.bike.length)for(const sp of ckV.spr.values()){if(bk>=G.bike.length)break;if(sp.kind==='c'&&sp.ty==='rd'&&!sp.leaving&&sp.pk==='wait'){const[bx,by]=G.bike[bk++],X=bx*16,Y=by*16,c=CK_APPCOL[sp.c?.app]||CK_APPCOL.a;
  P(PX.OUT,X+1,Y+10,5,5);P(PX.OUT,X+10,Y+10,5,5);P('#3a3f48',X+2,Y+11,3,3);P('#3a3f48',X+11,Y+11,3,3);P(PX.OUT,X+3,Y+6,10,5);P(c,X+4,Y+7,8,3);P('#2a2433',X+5,Y+6,5,1);P('#9aa3b5',X+12,Y+3,1,4);P(PX.OUT,X,Y+2,6,5);P(c,X+1,Y+3,4,3)}}
 // outside: night from the game clock (never from dark mode), and rain
 if(G.out.length){const na=live?clamp((s.t-420)/150,0,1)*.7:0,rain=live&&s.rain;
  if(na>.02||rain){x.save();x.beginPath();for(const[a,b,ww,hh]of G.out)x.rect(a*16-cx,b*16-cy,ww*16,hh*16);x.clip();
   if(na>.02){x.globalAlpha=na;x.globalCompositeOperation='multiply';x.fillStyle='#4f5c9c';x.fillRect(0,0,w.vw,w.vh);x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,200,90,.55)';
    for(const[a,b,ww,hh]of w.lights)x.fillRect(a-cx,b-cy,ww,hh);
    for(const[lx,ly]of G.lamps){const X=lx*16+8-cx,Y=ly*16-3-cy,gr=x.createRadialGradient(X,Y,1,X,Y,28);gr.addColorStop(0,'rgba(255,220,140,.6)');gr.addColorStop(1,'rgba(255,220,140,0)');x.fillStyle=gr;x.fillRect(X-28,Y-28,56,56)}
    x.globalCompositeOperation='source-over';x.globalAlpha=1}
   if(rain){const n=s.closed===1?150:70;x.fillStyle=s.closed===1?'rgba(40,55,90,.28)':'rgba(50,70,110,.14)';x.fillRect(0,0,w.vw,w.vh);x.fillStyle='rgba(215,230,255,.65)';
    for(let i=0;i<n;i++){const sx=Math.round((i*73+T*50)%(w.vw+30))-15,sy=Math.round((i*131+T*240)%(w.vh+24))-12;x.fillRect(sx,sy,1,4);x.fillRect(sx-1,sy+4,1,2)}}
   x.restore()}}
 // speech bubbles, last so they stay readable
 ckV.bubs=ckV.bubs.filter(b=>(b.t+=dt)<b.d);const put=[];
 for(const b of ckV.bubs){const sp=b.sp,X=Math.round(sp.x*16+8-cx),tw=PX.tw(b.text)+6,bx=clamp(X-tw/2,2,w.vw-tw-2)|0,tx=clamp(X-1,bx+2,bx+tw-5);let by=Math.round(sp.y*16-cy)-15-(R?0:Math.round(Math.min(1,b.t*5)*2));
  for(let k=0;k<6&&put.some(r=>bx<r[0]+r[2]+2&&r[0]<bx+tw+2&&by<r[1]+12&&r[1]<by+12);k++)by-=12;by=clamp(by,2,w.vh-13)|0;put.push([bx,by,tw]);
  pxr(x,PX.OUT,bx-1,by-1,tw+2,11);pxr(x,'#ffffff',bx,by,tw,9);pxr(x,PX.OUT,tx-1,by+9,5,3);pxr(x,'#ffffff',tx,by+9,3,2);PX.text(x,b.text,bx+3,by+2,'#1d1b2e')}}

/* ---------- styles (vars only, so light and dark both work) ---------- */
function ckCss(){if(document.getElementById('ckcss'))return;const st=document.createElement('style');st.id='ckcss';st.textContent=`
.ckhud{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:6px 8px;margin:0 0 8px}
.ckhud>div{background:var(--card);border-radius:14px;padding:5px 10px 6px;display:grid;align-content:start;line-height:1.2;min-width:0}
.ckhud small{color:var(--mut);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ckhud small+b+small{white-space:normal}
.ckhud b{font-size:18px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ckworld .dpad,#ckworld .pxa{display:none!important}
@media(min-width:900px){#ckcap{display:none}}
@media(max-width:600px){.ckhud{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-flow:dense;gap:6px}.ckhud>div{padding:4px 8px 5px}.ckhud b{font-size:16px}.ckbar .ctl{order:-2}.ckbar .sep{order:-1}.ckbar button{padding:8px 12px}}
.ckhud .w2{grid-column:span 2}
@media(min-width:900px){.ckhud{grid-template-columns:repeat(9,minmax(0,1fr))}} /* one row on every iPad in landscape, so the whole map height fits below it */
@media(min-width:900px) and (max-width:1159px){.ckhud{gap:6px}.ckhud>div{padding:4px 8px 5px}.ckhud b{font-size:16px}.ckhud small{font-size:12px}.ckhud .ckst{gap:3px 8px}.ckhud .ckst>div>span{gap:4px}.ckhud .ckst>div>span,.ckhud .ckst>div>span b{font-size:12px}}
.ckm{display:block;height:7px;border-radius:4px;background:var(--line);overflow:hidden;margin-top:3px}.ckm i{display:block;height:100%;border-radius:4px;transition:width .5s}
.ckst{display:grid;grid-template-columns:1fr 1fr;gap:3px 12px;margin-top:2px}.ckst>div>span{display:flex;justify-content:space-between;gap:6px;font-size:13px;color:var(--mut)}.ckst>div>span b{font-size:13px;color:var(--ink)}
.ckmap{position:relative}
.ckcard{background:var(--bg);color:var(--ink);border:3px solid var(--ink);border-radius:16px;padding:10px 14px 12px;margin:0 0 12px;box-shadow:0 10px 30px rgba(0,0,0,.22)}
.ckcard[hidden]{display:none}
@media(min-width:900px){.ckmap.ckside{display:grid;gap:12px;justify-content:center;align-items:start}.ckside .ckcard{margin:0;box-shadow:none;overflow:auto}}
#ckcard{scroll-margin-bottom:120px}
.ckch{display:flex;gap:8px;align-items:start}.ckch>div{flex:1}.ckch small{color:var(--mut);font-weight:700;font-size:13px}.ckch h3{margin:0;font-size:22px;line-height:1.15}
.ckx{min-width:44px;padding:0;font-size:26px;line-height:1}
.ckcard .row{margin-top:8px;gap:6px}.ckcard .row button{padding:6px 12px;font-size:15px}.ckcard p{margin:6px 0;font-size:15px}.ckcard .tmsg{margin:8px 0 0}
.ckl{display:grid;margin:6px 0}.ckl>div{display:flex;justify-content:space-between;gap:10px;font-size:15px;border-bottom:1px solid var(--line);padding:3px 0}.ckl b{font-variant-numeric:tabular-nums;text-align:right}
.ckl button{width:100%;display:flex;justify-content:space-between;gap:8px;text-align:left;padding:6px 10px;margin:2px 0;font-size:15px}
.ckbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px 2px 4px}.ckbar button{flex:none;padding:8px 14px}.ckbar .sep{flex:none;width:2px;align-self:stretch;background:var(--line);border-radius:2px}
.ckdot{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:baseline}
.tsh:has(.ckps){width:min(100%,760px)}
.ckpc{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:8px;margin:6px 0}
.ckpi{display:grid;gap:0;background:var(--card);border-radius:12px;padding:8px 12px 6px}.ckpi>span{display:flex;justify-content:space-between;gap:8px}.ckpi small{color:var(--mut);font-size:13.5px;line-height:1.3}
.ckopt{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)}.ckopt>small{flex:0 0 100%;color:var(--mut);font-weight:700;font-size:13.5px}
.ckopt button{padding:6px 12px;font-size:15px}.ckopt>p{flex:0 0 100%;margin:0;font-size:14px;color:var(--mut)}
.ckwk{border:2px solid var(--line);border-radius:14px;padding:8px 12px 10px;margin:8px 0}.ckwh{display:grid}.ckwh small{color:var(--mut);font-size:13.5px}.ckwk .ckopt:last-of-type{border-bottom:0}.ckwk .row{margin-top:4px;gap:6px}.ckwk .row button{padding:6px 12px;font-size:15px}
.ckgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px;margin:6px 0}.ckgrid>*{display:grid;align-content:start;text-align:left;padding:6px 10px;min-height:52px;line-height:1.2;border-radius:12px;background:var(--card)}.ckgrid small{color:var(--mut);font-size:13px}
.cktb{width:100%;border-collapse:collapse;font-size:15px;font-variant-numeric:tabular-nums;margin:4px 0}.cktb th,.cktb td{padding:4px 5px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}.cktb th:first-child,.cktb td:first-child{text-align:left}.cktb th{color:var(--mut);font-size:13px}
.ckwarn{border:2px solid var(--bad);border-radius:12px;padding:8px 12px;margin:8px 0;font-size:15px}.ckwarn button{padding:4px 12px;margin-left:4px}
.ckdet{margin:6px 0}.ckdet summary{cursor:pointer;font-weight:700;padding:6px 0}
.ckdl{grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}
@media(max-width:600px){.cktb{font-size:13.5px}.cktb th,.cktb td{padding:4px 3px}.tsh:has(.ckps) .trow:has(.stp){grid-template-columns:minmax(0,1fr) auto}.tsh:has(.ckps) .trow:has(.stp)>b{grid-column:1/-1;text-align:left;min-width:0}.tsh:has(.ckps) .trow:has(>.stp+b)>span:first-child{grid-column:1/-1}}
@media(prefers-reduced-motion:reduce){.ckm i{transition:none}}`;document.head.append(st)}

/* ---------- screens: dispatcher, start picker, live day, end ---------- */
function chickenView(){ckCss();const s=S.chicken;if(s&&s.over&&!s.ack)return ckEnd();if(s&&!s.over&&V.play)return ckPlay();ckSetup()}
// a still picture of a shop map for the start picker
function ckPreview(k){if(ckPV[k])return ckPV[k];const m=PX.map(ckMap(k)),c=PX.cv(m.W*16,m.H*16),g=c.getContext('2d');
 for(let y=0;y<m.H;y++)for(let x=0;x<m.W;x++)PX.tile(g,m.tiles[y*m.W+x],x*16,y*16,PX.hash(x,y));
 for(const o of m.objs)g.drawImage(PX.bimg(o.kind,{...o.opt,door:o.door},o.w,o.h).c,o.tx*16,o.ty*16);
 for(let y=0;y<m.H;y++)for(let x=0;x<m.W;x++){const n=m.tiles[y*m.W+x];if(n==='tree'||n==='lamp')PX.over(g,n,x*16,y*16+16,PX.hash(x,y))}
 c.className='tpv';c.setAttribute('aria-hidden','true');return ckPV[k]=c}
function ckSetup(){const s=S.chicken,ms=S.ms.chicken||{},live=s&&!s.over,fee=T=>T.pct?` + ${T.pct*100}% of sales`:T.royalty?` + ${T.royalty*100}% royalty and ${T.fund*100}% marketing fund`:'';
 app.innerHTML=`<div class=bar><h2>Chicken Shop</h2><span class=gold>★ ${sum(Object.values(ms))} / 9</span></div>
<p class=brief>Run a fried chicken shop, live. Fry in batches, keep the holding cabinet stocked, keep the line moving and look after your crew. Earn back the setup within 90 days: by day 45 for ★★★, day 70 for ★★, day 90 for ★.</p>
${live?`<div class=res><p><b>Shop in progress:</b> ${esc(CK_STARTS[s.start].n)}, day ${s.day} of 90, cash ${peso(s.cash)}, earned back ${pesoK(Math.max(0,ckBackNow(s)))} of ${pesoK(s.setup)}${s.phase==='live'?' after tonight\'s costs':''}.</p><div class=row><button class=pri data-k=cont>Continue</button></div></div>`:''}
<h3>Pick your shop</h3><div class=cards>${Object.entries(CK_STARTS).map(([k,T])=>`<button class=gcard data-k=start data-v=${k} aria-pressed=${ckPick===k}><span class=tpw data-p=${k}></span><b>${esc(T.n)}</b><span>${CK_SD[k]}</span>
<small>Earn back ${peso(T.setup)} · working cash ${peso(T.cash)}</small><small>${T.fryers} fryer${T.fryers>1?'s':''} · ${T.shared?'shared food-court seats':`${T.tables} tables, ${T.seats} seats`} · ${T.staff} staff · line of ${T.q}</small>
<small>Rent ${peso(T.rent)} a month${fee(T)} · rival ${esc(T.rival.n)}, ${peso(T.rival.p)} a piece</small><span class=gold>${stars(ms[k]||0)}</span></button>`).join('')}</div>
<button class="pri go" data-k=new>Open for business<small>${esc(CK_STARTS[ckPick].n)}: earn back ${peso(CK_STARTS[ckPick].setup)} in 90 days${live?' · replaces the shop in progress':''}</small></button>`;
 app.querySelectorAll('.tpw').forEach(e=>e.append(ckPreview(e.dataset.p)));
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='start'){ckPick=b.dataset.v;snd('tap');ckSetup()}
  if(k==='cont')go({v:'chicken',play:1});
  if(k==='new'){if(live&&!b.dataset.sure){b.dataset.sure=1;b.querySelector('small').textContent='Tap again to replace the shop in progress';snd('tap');return}
   S.chicken=ckNew(ckPick,Date.now()%2147483647);save();go({v:'chicken',play:1})}}}
function ckEnd(){const s=S.chicken,win=s.over==='win';document.querySelectorAll('.toast').forEach(x=>x.remove()); // a day's toast (say, a gas warning) must not sit over the end screen
 if(!s.msRec){s.msRec=1;S.ms.chicken=S.ms.chicken||{};if(s.stars>(S.ms.chicken[s.start]||0))S.ms.chicken[s.start]=s.stars;save();hdr()}
 const msg=win?`You earned back the ${peso(s.setup)} setup on day ${s.winDay}. ★★★ needs day 45 or sooner, ★★ needs day 70.`
  :s.over==='bankrupt'?`Cash ran out at closing on day ${s.last?.day??s.day} and no lender would cover the gap. Keep a buffer for wages, rent and cash deliveries, watch the food cost, and borrow only when the shop earns more than the loan costs.`
  :`Day 90 is over. You earned back ${peso(Math.max(0,ckBack(s)))} of the ${peso(s.setup)} setup.`;
 app.innerHTML=`<div class="res${win?' win':''}"><small>Chicken Shop · ${esc(CK_STARTS[s.start].n)}</small><div class=big>${win?popStars(s.stars):'No stars this time'}</div><h2>${win?'You earned back the setup!':s.over==='bankrupt'?'Bankrupt':'Time is up'}</h2><p>${msg}</p><div class=row><button class=pri data-k=again>Play again</button><button data-a=hub>Back to town</button></div></div>`;
 if(win){burst();starSnd(s.stars)}else snd('bad');
 app.onclick=e=>{if(e.target.closest('[data-k=again]')){s.ack=1;save();go({v:'chicken'})}}}

// a world sized for the shop: the whole height fits on a phone, the whole map on an iPad
// Wide screens: 3x only when the whole map fits the width and the height left above the bottom bar, else 2x. At 900px and wider the card
// always goes beside the map (.ckside), in a column of 270 to 400px, so it never covers the map; when the 2x map and the column do not both fit
// (narrower than about 1080px), the map shows a little less than its full width and follows you. The height is what is left between
// the HUD and coach and the bottom bar: the whole map height fits when that leaves 384px (iPads 1024x768 and up once the HUD is one row).
function ckResize(){const m=this.map,mp=$('.ckmap'),cd=$('#ckcard'),mw=mp?.clientWidth||this.host.clientWidth||600,W=m.W*16,H=m.H*16,
  side=innerWidth>=900,hw=side?mw-288:this.host.clientWidth||mw,top=this.host.getBoundingClientRect().top+scrollY,bar=$('.tact')?.offsetHeight||90,av=innerHeight-top-bar-14;
 const k=hw<560?2:hw>=W*3&&av>=H*3?3:2;this.k=k;this.vw=Math.min(W,Math.floor(hw/k));this.vh=Math.min(H,Math.max(144,hw<560&&!side?Math.floor(innerHeight*.52/k):Math.floor(av/k)));
 this.cv.width=this.vw;this.cv.height=this.vh;this.cv.style.width=this.vw*k+'px';this.cv.style.height=this.vh*k+'px';
 if(mp){mp.classList.toggle('ckside',side);mp.style.gridTemplateColumns=side?`${this.vw*k+6}px ${Math.min(400,mw-this.vw*k-18)}px`:''}if(cd)cd.style.maxHeight=side?Math.max(this.vh*k,av+6)+'px':''}
function ckPlay(){const s=S.chicken,G=ckGeo(s.start,s.tables,s.fry.length),base=S.look||LOOK0;
 ckV={snap:1,spd:ckV.spd||1,pause:s.phase==='live'&&s.t>0?1:0,G,spr:new Map(),bubs:[],hits:[],cm:{},cmq:[],dc:{},why:{pricey:0,turned:0,noSeat:0},card:null,msg:'',fn:8,
  ev0:s.dd?.ev?.length||0,tq:[],tqT:0,last:0,meTo:null,gasW:{},shortT:4,cashT:0,err:0,look0:base,meLook:{...base,apron:'#ffffff'},geo:G};
 app.innerHTML=`<div id=ckhud class=ckhud></div><div id=coach class=coach hidden></div><div class=ckmap><div id=ckworld></div><section id=ckcard class=ckcard role=region aria-label="Station card" hidden></section></div><div class=tact><p class=tdcap id=ckcap></p><div class="row ckbar" id=ckbar></div></div>`;
 const w=makeWorld(G.def,{host:$('#ckworld'),player:base,label:'Your chicken shop. Tap a fryer, the holding cabinet, the till, a table or a worker to open its card. Tap the floor to walk.',noWalk:1,onTap:ckTap,overlay:ckDraw,onStep:ckStep});
 $('#world').classList.add('inset');ckV.w=w;
 if(s.me&&G.st[s.me]){const L=G.st[s.me],t=L[Math.min(s.staff.filter(p=>p.pl==='work'&&p.at===s.me).length,L.length-1)];w.p.x=w.p.tx=t[0];w.p.y=w.p.ty=t[1];ckV.meTo=t}
 ckHud();ckBar();w.resize=ckResize;w.ro.observe($('.ckmap'));w.resize();
 addEventListener('pagehide',ckHide);document.addEventListener('visibilitychange',ckHide);app.onclick=ckClick;ckLoop()}
// a reload, a closed app or a hidden tab keeps the minute (the loop also saves each game hour, on pause and on leaving)
function ckHide(){if(S.chicken?.phase==='live'&&V.v==='chicken')save()}
// rebuild the map after an upgrade (more tables, a second fryer)
function ckSync(){const s=S.chicken,G=ckV.G;if(!s||!G||!$('#ckworld'))return;if(G!==ckGeo(s.start,s.tables,s.fry.length))return ckPlay();ckHud();ckBar();ckCardUpd()}

/* ---------- live loop: 66 game minutes per 24 real seconds at 1x; cards refresh 4 times a second ---------- */
async function ckLoop(){const s=S.chicken,w=self.WORLD;if(!s||!w||ckV.loop===w)return;ckV.loop=w;let last=performance.now(),acc=0,ui=0,hr=s.t/60|0;
 for(;;){await tWait(40);if(self.WORLD!==w||S.chicken!==s){save();return}
  const now=performance.now(),dt=Math.min(250,now-last);last=now;
  if(s.phase==='live'&&!s.over&&!ckV.pause&&!w.busy&&!CBUSY){acc+=dt*ckV.spd*66/24000;while(acc>=1&&s.t<CK_DAY){ckTick(s);acc--}if((s.t/60|0)!==hr){hr=s.t/60|0;save()}}else acc=0;
  if(s.phase==='live'&&s.t>=CK_DAY&&!CBUSY&&!w.busy){await ckClose();if(self.WORLD!==w)return;hr=0;continue}
  if((ui+=dt)>=250){ui=0;ckHud();ckCardUpd();ckToasts(s);ckCoach()}}}
function ckToasts(s){const ev=s.phase==='live'&&s.dd?.ev||[];if(ev.length>ckV.ev0){ckV.tq.push(...ev.slice(ckV.ev0));ckV.ev0=ev.length}
 if(s.phase==='live')s.fry.forEach((f,i)=>{if(f.gas>0&&f.gas<CK_T.gas*.1&&!ckV.gasW[i]&&!f.sw){ckV.gasW[i]=1;ckV.tq.push(`Fryer ${i+1} is almost out of gas${s.stock.lpg?'. The cook will fit the spare tank.':': make a market run for a tank.'}`)}});
 const now=performance.now();if(ckV.tq.length&&now>ckV.tqT){toast(ckV.tq.shift());ckV.tqT=now+3400}}
// Open the shop (the plan sheet's own Open button can call this too)
function ckOpenShop(){const s=S.chicken;if(!s||s.phase!=='plan'||s.over||CBUSY)return;ckDayStart(s);ckV.pause=0;ckV.ev0=0;ckV.gasW={};save();snd('door');ckHud();ckBar()}
// End the day (at 21:00, or Skip the day from any minute: the rest plays without drawing), then the closing report
async function ckClose(){const s=S.chicken,w=self.WORLD;if(!s||s.over||CBUSY)return;CBUSY=1;ckV.tq=[]; // the day's queued toasts are old news once the report opens
 const r=s.phase==='live'?ckDayEnd(s):ckDay(s);if(r)ckPL(s,r);save();ckV.card=null;ckCardUpd();ckHud();ckBar();
 let v;if(r){snd(r.profit>=0?'good':'bad');v=await ckReport(r)}CBUSY=0;if(self.WORLD!==w)return;if(s.over){go({v:'chicken'});return}ckV.pause=0;ckHud();ckBar();if(v==='plan')ckPlanSheet()}
// profit and loss since opening: the engine keeps only 7 reports, so the view adds each one up (view bookkeeping in s.vpl, like ack and cdone)
function ckPL(s,r){const p=s.vpl||(s.vpl={d0:r.day,days:0,in:{},out:{},interest:0,profit:0,served:0,walk:0});p.days++;
 for(const k in r.in)p.in[k]=(p.in[k]||0)+r.in[k];for(const k in r.out)p.out[k]=(p.out[k]||0)+r.out[k];p.interest+=r.interest||0;p.profit+=r.profit;p.served+=r.served;p.walk+=r.walk}

/* ---------- the closing report (spec section 1) ---------- */
const CK_CAT={chicken:'Chicken',recipe:'Flour, spices, garlic rice and sauces',sides:'Rice, gravy mix, fries and coleslaw',drinks:'Drinks',pack:'Packaging',oil:'Cooking oil',lpg:'LPG',
 wages:'Wages',contrib:'SSS, PhilHealth and Pag-IBIG',rent:'Rent',util:'Power and water',living:'Your living costs',pct:'Mall share of sales',royalty:'Franchise royalty',fund:'Franchise marketing fund',
 comm:'Delivery app commission',mk:'Marketing',fines:'Fines',certs:'Health certificates',filter:'Oil filtering',pest:'Pest control',upgrades:'Upgrades',bills:'Supplier bills paid',loanpay:'Loan payments'};
const ckTr=(a,b,v,c='')=>`<div class=trow><span>${a}${b?`<small>${b}</small>`:''}</span><span></span><b class="${c}">${v}</b></div>`;
const ckDl=(l,v,c='')=>`<div><small>${l}</small><b class="${c}">${v}</b></div>`;
const ckLi=a=>`<ul class=notes>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
// money out, as cost lines that add up to sales less profit (loan principal is not a cost; its interest is)
const ckCosts=(out,interest)=>Object.entries(out).filter(([k,v])=>k!=='loanpay'&&v>=.5).sort((a,b)=>b[1]-a[1]).map(([k,v])=>ckTr(CK_CAT[k]||esc(k),'',peso(v))).join('')+(interest>=.5?ckTr('Loan interest','',peso(interest)):'');
function ckRepHtml(r){const res=r.notes.filter(x=>/short|out of cash/.test(x)),oth=r.notes.filter(x=>!res.includes(x)),W=r.waste,sp=Object.entries(r.spoiled||{}).filter(([,n])=>n>0);
 return`<div class=hl><span>${r.closed?'Closed today':'Profit today'}</span><b class=${tCls(r.profit)}>${signed(r.profit)}</b><small>Sales ${peso(r.sales)}${r.appSales?`, ${peso(r.appSales)} of it from the apps`:''} · cash now ${peso(r.cash)}</small></div>`
 +(res.length?`<div class=ckwarn role=alert>${esc(res.join(' '))} It shows under Loans on the plan sheet.</div>`:'')
 +(r.outCh!=null||r.outRice!=null||r.outFlour!=null?`<div class=ckwarn>${[r.outCh!=null?`Chicken ran out at ${ckClock(r.outCh)}.`:'',r.outFlour!=null?`Flour ran out at ${ckClock(r.outFlour)}, so no more chicken could be breaded.`:'',r.outRice!=null?`Rice ran out at ${ckClock(r.outRice)}.`:''].filter(Boolean).join(' ')} Customers who came after that walked out. The Stock tab of the plan sheet orders more.</div>`:'')
 +`<div class="deal ckdl">${ckDl('Served',r.served)}${ckDl('Walked out',r.walk,r.walk>r.served/4?'tdn':'')}${ckDl('Too pricey',r.pricey)}${ckDl('Turned away, line full',r.turned)}${ckDl('Left, no free table',r.noSeat)}${ckDl('Pieces sold',r.pieces)}
${ckDl('Food cost',r.foodPct+'% of sales')}${ckDl('Labour cost',r.labourPct+'% of sales')}${ckDl('Rating',`★ ${r.rating.toFixed(2)} (${r.dRating>=0?'+':''}${r.dRating.toFixed(2)})`,tCls(Math.round(r.dRating*100)))}</div>
<h4>What customers said</h4>${r.comments.length?ckLi(r.comments.map(c=>'“'+c+'”')):'<p class=small>No comments today.</p>'}${r.events.length?'<h4>Events</h4>'+ckLi(r.events):''}${oth.length?'<h4>Staff, stock and money</h4>'+ckLi(oth):''}
<h4>Sales by item</h4>${Object.entries(r.items).filter(([,v])=>v.n>0).map(([k,v])=>ckTr(CK_MENU[k]?.n||'Paid sauces',`${v.n} sold`,peso(v.amt))).join('')||'<p class=small>No sales today.</p>'}
<h4>Waste</h4><p class=small>${ckPl(W.pieces,'piece')} of chicken thrown out · ${ckPl(Math.round(W.rice),'cup')} of rice · ${ckPl(Math.round(W.gravy),'cup')} of gravy · ${ckPl(Math.round(W.fries),'serving')} of fries${sp.length?' · spoiled: '+sp.map(([k,n])=>`${ckU(Math.round(n*10)/10,k)} of ${CK_STOCK[k].n.toLowerCase()}`).join(', '):''}</p>
<h4>Money out</h4>${ckCosts(r.out,r.interest)}${ckTr('<b>Profit</b>','sales less money out',signed(r.profit),tCls(r.profit))}
${r.in.loan||r.out.loanpay?`<p class=small>Not counted in profit: loans taken ${peso(r.in.loan||0)}, loan payments ${peso(r.out.loanpay||0)}.</p>`:''}`}
// ckReport(r): resolves 'plan' when the player taps Plan tomorrow
function ckReport(r){const s=S.chicken;return tSheet(()=>`<small>Closing report · ${esc(r.date)}</small><h3>Day ${r.day}${r.closed?': closed':''}</h3>${ckRepHtml(r)}<div class=foot>${s&&!s.over?'<button class=pri data-k=plan>Plan tomorrow</button>':''}</div>`,(k,b,rr,close)=>{if(k==='plan')close('plan')})}

/* ---------- the plan sheet (spec section 5): tabs, the Plan check, cash and loans ---------- */
const CK_TABS={menu:['Menu','Menu and recipe'],stock:['Stock','Stock and suppliers'],staff:['Staff','Staff and roster'],mk:['Marketing','Marketing and delivery'],up:['Upgrades','Upgrades'],rep:['Reports','Reports'],loan:['Loans','Cash and loans'],check:['Plan check','Plan check']};
const CK_RECL={mar:'Marinade',bread:'Breading',gravy:'Gravy',unl:'Gravy with each meal',rice:'Rice',ketchup:'Ketchup',hot:'Hot sauce',mayo:'Garlic mayo'};
const CK_RECS={basic:'Basic',garlic:'Garlicky Pinoy',spicy:'Spicy',thin:'Thin flour',double:'Double-dip',corn:'Cornstarch crisp',light:'Light',rich:'Rich',0:'One cup',1:'Unlimited',plain:'Plain',free:'Free',paid:'₱10 a pack'};
const CK_WHO={st:'students',of:'office workers',fa:'families'};
const CK_SHN={open:'Opening 10–18',close:'Closing 13–21',all:'Whole day',off:'Day off'};
const CK_PRN={tue2:'2-piece Tuesday',student:'Student discount',tea:'Free iced tea at merienda'};
let ckTab='menu';
// what a recipe option does, in words
function ckRecFx(k,v){const o=CK_RECIPE[k][v],who=key=>{const up=[],dn=[];for(const t in CK_WHO){const x=CK_TYPES[t].like?.[key]||0;if(x>0)up.push(CK_WHO[t]);if(x<0)dn.push(CK_WHO[t])}return[up.length?up.join(' and ')+' like it more':'',dn.length?dn.join(' and ')+' less':''].filter(Boolean).join(', ')};
 if(k==='mar')return[`${peso(o.c,2)} a piece in spices`,`taste +${o.t}`,v==='basic'?'':who(v)].filter(Boolean).join(' · ');
 if(k==='bread')return`${peso(o.c,2)} a piece in flour · taste +${o.t}${o.sp<1?' · breads 50% slower':''}${o.cr>1?' · more crumbs, so the oil darkens faster':''}`;
 if(k==='gravy')return v==='rich'?'50% more gravy mix a cup · taste +5':'the plain recipe';
 if(k==='unl')return+v?`about ${Math.round(CK_T.unlGravy*100-100)}% more gravy a meal · ${who('unl')}`:'one cup with each meal';
 if(k==='rice')return v==='garlic'?`+${peso(o.c)} a cup · taste +${o.t}`:'the plain recipe';
 return v==='free'?`costs you about ${peso(CK_T.cond)} a meal · taste +1`:k==='ketchup'?'customers pay ₱10 · taste −3: they expect ketchup free':'customers pay ₱10 · some buy it'}
const ckBand=(s,k)=>{const p=CK_MENU[k].p,c=s.menu[k];return CK_STARTS[s.start].fran?[Math.ceil(p*.9),Math.floor(p*1.1)]:[Math.min(c,Math.max(1,Math.round(p*.5))),Math.max(c,p*2)]};
const ckMargin=(s,k)=>{const c=ckCost(s,k),p=s.menu[k],m=p-c;return`Serving cost ${peso(c,2)} · margin ${peso(m)} (${Math.round(100*m/p)}%) · list ${peso(CK_MENU[k].p)}`};
const ckWageDay=p=>{const h=CK_SHIFT[p.sh].h;return p.pay*Math.min(8,h)/8+Math.max(0,h-8)*p.pay/8*1.25};
const ckWhen=(s,x)=>x.lead===0?'today at '+ckClock(CK_T.run):x.lead===1?'tomorrow morning':`in ${x.lead} days, ${ckDate(s,s.day+x.lead).label}`;
const ckBills=s=>s.bills.reduce((a,b)=>a+b.amt,0);
const ckHas=(s,k,d=s.day)=>ckHave(s,k)+s.orders.filter(o=>o.k===k&&o.d<=d).reduce((a,o)=>a+o.q,0); // on hand plus deliveries due by day d
// cash that goes out today before sales come in: wages and contributions, rent, power, living costs, marketing, cash deliveries, bills and loan payments due
function ckCashNeed(s){const S0=CK_STARTS[s.start];let n=S0.rent/30+S0.util+S0.living/30+(s.mk.fly?CK_MK.fly.day:0)+(s.mk.ads||0);
 for(const p of s.staff)if(p.sh!=='off')n+=1.14*ckWageDay(p);for(const o of s.orders)if(o.d<=s.day&&!o.terms)n+=o.q*o.c;for(const b of s.bills)if(b.due<=s.day)n+=b.amt;
 if(ckDate(s).d===1)for(const d of s.debts)n+=minDue(d);return n}
const ckB=(k,v,on,t,x='')=>`<button data-k=${k} data-v="${v}" aria-pressed=${!!on}${x}>${t}</button>`;
const ckOpt=(lab,btns,note)=>`<div class=ckopt><small>${lab}</small>${btns}${note?`<p>${note}</p>`:''}</div>`;
const ckSgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
const CK_PT={
 menu:s=>{const S0=CK_STARTS[s.start],fr=!!S0.fran,fee=Math.round(100*(S0.pct+S0.royalty+S0.fund));
  let h=`<p class=small>Serving cost is what one serving costs to make, at the cheapest supplier's prices with your recipe.${fee?` ${fr?'The franchisor':'The mall'} also takes ${fee}% of sales.`:''}${fr?' The franchise keeps prices within 10% of its list.':''} Customers compare your 1-piece meal with ${esc(s.rv.n)} at ${peso(s.rv.p)}; a higher price loses buyers, and extras sell less above their list price.</p><div class=ckpc>`;
  for(const k in CK_MENU){const[lo,hi]=ckBand(s,k);h+=`<label class=ckpi><span><b>${CK_MENU[k].n}</b><b id=ckpv-${k}>${peso(s.menu[k])}</b></span><input type=range data-k=price data-v=${k} min=${lo} max=${hi} step=1 value=${s.menu[k]}><small id=ckpm-${k}>${ckMargin(s,k)}</small></label>`}
  h+=`</div><h4>Recipe</h4><p class=small>Taste score <b>${ckBase(s)}</b> of 95 · ${Object.entries(CK_WHO).map(([t,n])=>`${n} ${ckSgn(ckLike(s,t))}`).join(', ')} · a 1-piece meal costs ${peso(ckCost(s,'one'),2)} to make.${fr?' The franchisor fixes the marinade, breading, gravy and rice.':''}</p>`;
  for(const k in CK_RECL){const cur=String(s.rec[k]),nm=v=>k==='rice'&&v==='garlic'?'Garlic rice':CK_RECS[v];
   h+=ckOpt(CK_RECL[k],fr&&CK_FRAN_FIXED.includes(k)?`<b>${nm(cur)}</b>`:Object.keys(CK_RECIPE[k]).map(v=>ckB('rec',k+':'+v,cur===v,nm(v))).join(''),ckRecFx(k,cur))}
  return h},
 stock:s=>{const st=ckStock(s),k=ckV.si||'chicken',I=CK_STOCK[k],ch=k==='chicken',q=ckV.sq[k]??(ch?100:1),dt1=ckDate(s,s.day+1),inc=s.orders.filter(o=>o.k==='chicken'&&o.d<=s.day&&o.sk!=='super').reduce((a,o)=>a+o.q,0),tn=Math.floor(st.chicken+inc);
  let h=`<h4>Marinate tonight</h4><div class=trow><span>Pieces to thaw and marinate after closing<small>Ready for ${dt1.label}${ckDate(s,s.day+1).payday?' (payday)':''}, good for 24 hours. The chiller holds ${s.chl}.${s.last?` Day ${s.last.day} sold ${ckPl(s.last.pieces,'piece')}${s.last.outCh!=null?`, ran out at ${ckClock(s.last.outCh)},`:''} and threw out ${s.last.waste.pieces}.`:''}</small></span><span class=stp><button data-k=mar data-v=-10 aria-label="10 pieces fewer">−</button><b>${s.mar}</b><button data-k=mar data-v=10 aria-label="10 pieces more">+</button></span><b>${tn} in the freezer</b></div>`;
  if(s.mar>tn)h+=`<p class=ckwarn>${tn?`Only about ${ckPl(tn,'piece')} will be in the freezer tonight, so only that many can marinate.`:'No chicken will be in the freezer tonight, so nothing marinates for tomorrow.'} Chicken ordered now comes tomorrow and marinates tomorrow night.</p>`;
  // spices and flour, with the deliveries that come in time: today's for tonight's marinade and today's breading, tomorrow morning's for tomorrow's
  {const sp=Math.floor(ckHas(s,'spice')/ckUse(s,'mar')+1e-9),bu=ckUse(s,'bread'),fl=Math.floor(ckHas(s,'flour')/bu+1e-9),fl2=Math.floor(ckHas(s,'flour',s.day+1)/bu+1e-9),need=st.chill+s.mar;
   h+=`<p class=small>Spices cover about ${ckPl(sp,'piece')} of marinade, and flour about ${ckPl(fl,'piece')} of breading, today's frying included (today's deliveries counted).</p>`;
   if(s.mar>sp)h+=`<p class=ckwarn>Not enough spices to marinate ${s.mar} pieces tonight: only about ${sp} will be marinated. Order spices.</p>`;
   if(fl<st.chill)h+=`<p class=ckwarn>Not enough flour to bread today's ${st.chill} marinated pieces: only about ${fl}. Order flour from the supermarket now; it comes at ${ckClock(CK_T.run)}.</p>`;
   else if(fl2<need)h+=`<p class=ckwarn>Not enough flour to bread ${need} pieces (today's ${st.chill} and the ${s.mar} marinated tonight): only about ${fl2}. Order flour.</p>`}
  h+=`<h4>In stock</h4><div class=ckgrid>${[['chicken',Math.floor(st.chicken)+' frozen'],['chill',st.chill+' ready'],['rice',Math.floor(st.rice)+' cups'],['gravy',Math.floor(st.gravy)+' cups'],['fries',Math.floor(st.fries)+' servings'],['slaw',Math.floor(st.slaw)+' cups'],['soda',Math.floor(st.soda)+' bottles'],['tea',Math.floor(st.tea)+' cups'],['pack',Math.floor(st.pack)+' sets'],['flour',st.flour.toFixed(1)+' kg'],['spice',st.spice.toFixed(1)+' kg'],['oil',ckPl(st.oil,'spare tin')],['lpg',ckPl(st.lpg,'spare tank')]].map(([x,v])=>
   x==='chill'?`<div><b>${v}</b><small>Marinated for today</small></div>`:ckB('si',x,x===k,`<b>${v}</b><small>${CK_STOCK[x].n}</small>`)).join('')}</div>`;
  h+=`<h4>Order: ${I.n}</h4><p class=small>${ch?`Ordered by the piece; it goes into the freezer. Today's ${st.chill} marinated pieces were prepared last night, so chicken that comes tomorrow marinates tomorrow night and sells the day after.`:`Sold in packs: ${I.pack} = ${I.unit} ${I.u}.`}${I.life?` Keeps ${I.life} days.`:''}</p>
<div class=trow><span>Amount</span><span class=stp>${(ch?[-50,-10,10,50]:[-1,1]).map(d=>`<button data-k=sq data-v=${d} aria-label="${d>0?'More':'Less'}">${d>0?'+':'−'}${Math.abs(d)}</button>`).join('')}</span><b>${ch?q+' pieces':`${q} pack${q>1?'s':''} · ${q*I.unit} ${I.u}`}</b></div>
${ckSup(s,k).map((x,i)=>`<div class=trow><span>${esc(x.n)}<small>${peso(x.price,ch?2:0)} a ${ch?'piece':'pack'} · ${ckWhen(s,x)} · ${x.min>1?`at least ${x.min} ${ch?'pieces':'packs'}`:'any amount'}${x.bulk?` (${peso(x.bp,2)} a piece for ${x.bulk} or more)`:''} · ${x.terms?`pay within ${x.terms} days`:'cash on delivery'}${x.k==='market'?' · price moves day to day; about 1 order in 10 comes short':''}</small></span><span>${peso(q*(x.bulk&&q>=x.bulk?x.bp:x.price))}</span><button data-k=order data-v=${i}>Order</button></div>`).join('')}`;
  h+=`<h4>On the way</h4>${s.orders.length?ckLi(s.orders.map(o=>`${CK_STOCK[o.k].n}: ${ckU(Math.round(o.q),o.k)} from ${o.n}, ${o.d<=s.day?(o.at?'today at '+ckClock(o.at):'when you open'):o.d===s.day+1?'tomorrow':ckDate(s,o.d).label}`)):'<p class=small>Nothing on order.</p>'}
<h4>Supplier bills</h4>${s.bills.length?ckLi(s.bills.map(b=>`${peso(b.amt)} to ${b.n}, due ${ckDate(s,b.due).label}`))+'<p class=small>Bills are paid at closing on the day they fall due.</p>':'<p class=small>No unpaid bills.</p>'}`;
  return h},
 staff:(s,conf)=>{const S0=CK_STARTS[s.start],w=s.staff.filter(p=>p.sh!=='off').reduce((a,p)=>a+ckWageDay(p),0),on=t=>s.staff.filter(p=>t>=CK_SHIFT[p.sh].a&&t<CK_SHIFT[p.sh].b).length;
  let h=`<p class=small>Roster wages ${peso(w)} a day, plus ${peso(w*.14)} for SSS, PhilHealth and Pag-IBIG. The daily minimum here is ${peso(S0.wage)}; hours past 8 are overtime at 125%. On shift: ${on(120)} at lunch, ${on(360)} at merienda, ${on(540)} at dinner.</p>`;
  for(const p of s.staff)h+=`<div class=ckwk><div class=ckwh><b><i class=ckdot style="background:${CK_UNI[p.st]}"></i>${esc(p.name)}</b><small>${peso(p.pay)} a day${p.pay>p.wage?` (asked ${peso(p.wage)})`:''} · morale ${Math.round(p.mo)}% · reliability ${Math.round(p.rel*100)}%${p.cert>s.day?` · health certificate ready ${ckDate(s,p.cert).label}`:''}${p.quit?` · leaves ${ckDate(s,p.quit).label}`:''}</small>
<small>Skill: ${Object.keys(CK_ST).map(k=>`${CK_ST[k].split(' ')[0].toLowerCase()} ${p.sk[k].toFixed(1)}`).join(' · ')}</small></div>
${ckOpt('Station',Object.keys(CK_ST).map(k=>ckB('st',k,p.st===k,CK_ST[k].split(' ')[0],` data-id=${p.id}`)).join(''))}${ckOpt('Shift',Object.keys(CK_SHN).map(k=>ckB('sh',k,p.sh===k,CK_SHN[k],` data-id=${p.id}`)).join(''))}
<div class=row><button data-k=raise data-v=25 data-id=${p.id}>Raise ₱25 a day</button><button data-k=raise data-v=50 data-id=${p.id}>Raise ₱50</button><button data-k=fire data-id=${p.id}>${conf==='fire'+p.id?'Tap again to let '+esc(p.name)+' go':'Let go'}</button></div></div>`;
  h+=`<h4>Applicants</h4><p class=small>Hiring buys a health certificate (${peso(CK_T.cert)}), ready in 3 days. New applicants come every Monday. Room for ${CK_T.maxStaff} staff.</p>`+(s.cand.map((c,i)=>{const b=Object.keys(CK_ST).sort((a,x)=>c.sk[x]-c.sk[a])[0];
   return`<div class=trow><span>${esc(c.name)}<small>best at ${CK_ST[b].toLowerCase()} (${c.sk[b].toFixed(0)} of 5) · reliability ${Math.round(c.rel*100)}% · ${Object.keys(CK_ST).map(k=>`${CK_ST[k].split(' ')[0].toLowerCase()} ${c.sk[k]}`).join(', ')}</small></span><span>${peso(c.wage)} a day</span><button data-k=hire data-v=${i}>Hire</button></div>`}).join('')||'<p class=small>No applicants this week.</p>');
  return h},
 mk:s=>{const L=s.mkl,str=k=>` · strength ${Math.round(100*(L[k]||0))}%`;
  return`<p class=small>Marketing builds over a few days and fades when it stops. Strength shows how much it pulls now.</p>`
  +ckOpt('Tarpaulin sign'+str('tarp'),s.mk.tarp?'<b>Up</b>':ckB('mk','tarp:1',0,`Put it up: ${peso(CK_MK.tarp.once)} once`),'Pulls every kind of customer a little.')
  +ckOpt('Flyers'+str('fly'),[['','None'],['school','Near the school'],['office','Near the offices']].map(([v,t])=>ckB('mk','fly:'+v,s.mk.fly===v,t)).join(''),`${peso(CK_MK.fly.day)} a day. The school pulls students; the offices pull office workers.`)
  +ckOpt('Page posts'+str('post'),[0,1].map(v=>ckB('mk','post:'+v,s.mk.post===v,v?'On':'Off')).join(''),'Free, a small pull.')
  +ckOpt('Boosted ads'+str('ads'),[0,300,500,1000,2000].map(v=>ckB('mk','ads:'+v,s.mk.ads===v,v?peso(v):'None')).join(''),'A daily budget; reach builds over the days.')
  +ckOpt('Loyalty stamp card'+str('loyal'),[0,1].map(v=>ckB('mk','loyal:'+v,s.mk.loyal===v,v?'On':'Off')).join(''),'10 stamps earn a free 1-piece meal.')
  +`<h4>Promo</h4>`+ckOpt('Today\'s promo'+(s.promo?str(s.promo):''),[['','None'],...Object.entries(CK_PRN)].map(([v,t])=>ckB('promo',v,(s.promo||'')===v,t)).join(''),s.promo?CK_PROMO[s.promo].n+'.':'A promo pulls more buyers while it runs.')
  +`<h4>Delivery apps</h4>`+['a','b'].map(k=>ckOpt(`${CK_APPS[k].n} · ${Math.round(CK_APPS[k].comm*100)}% commission · app rating ★ ${s.app[k].rt.toFixed(1)}`,[0,1].map(v=>ckB('app',k+':'+v,s.app[k].on===v,v?'On':'Off')).join(''))).join('')
  +ckOpt('App prices',[1,1.1,1.2,1.3,1.5].map(m=>ckB('appmul',m,Math.abs(s.appMul-m)<.001,m===1?'Same as walk-in':`+${Math.round(m*100-100)}%`)).join(''),`A 1-piece meal on the apps costs ${peso(Math.round(s.menu.one*s.appMul))}. Riders queue at the counter, and each app order needs packaging. Rain brings more app orders; slow pickups lower the app rating.`)},
 up:(s,conf)=>{const S0=CK_STARTS[s.start],D={fryer:`Fry two batches at once in the rushes. The second fryer cooks at full speed only with 3 or more people working: each fryer needs its own cook, and someone stays at the counter. With fewer, a batch put in while the other fryer is cooking chicken takes ${CK_T.fry2} minutes instead of 12.`,frz:S0.fran?'Room for more frozen chicken, so you can order further ahead.':`Room for 200 more frozen pieces: enough for a farm order of ${CK_CHICK.farm.bulk} or more, at ${(b=>peso(b,b%1?2:0))(ckSup(s,'chicken').find(x=>x.bulk).bp)} a piece.`,chl:'Marinate more pieces for the next day.',tables:'8 more seats. Diners keep a table while they wait for their order, so a small room fills at busy dinners.'};
  return`<p class=small>Upgrades are paid in cash now. Freezer ${s.frz} pieces · chiller ${s.chl} · ${S0.shared?'shared food-court seats':`${s.tables} tables`} · ${s.fry.length} fryer${s.fry.length>1?'s':''}.</p>`
  +Object.entries(CK_UP).map(([k,U])=>`<div class=trow><span>${U.n}<small>${D[k]}</small></span><span>${peso(U.cost)}</span>${s.ups.includes(k)?'<b>Bought</b>':U.only&&U.only!==s.start?'<small>Roadside shop only</small>':`<button data-k=up data-v=${k}>${conf==='up'+k?'Tap again to buy':'Buy'}</button>`}</div>`).join('')},
 rep:s=>{const r=s.last,p=s.vpl,pend=Object.entries(s.acc.out).reduce((a,[k,v])=>k==='loanpay'?a:a+v,0);if(!r)return'<p>No reports yet. Open the shop and play your first day.</p>';
  const tot=k=>s.log.reduce((a,x)=>a+x[k],0);
  let h=`<h4>Last day: day ${r.day}, ${esc(r.date)}</h4><div class="deal ckdl">${ckDl('Profit',signed(r.profit),tCls(r.profit))}${ckDl('Sales',peso(r.sales))}${ckDl('Served',r.served)}${ckDl('Walked out',r.walk)}${ckDl('Food cost',r.foodPct+'%')}${ckDl('Labour cost',r.labourPct+'%')}</div>
<details class=ckdet><summary>The full closing report</summary>${ckRepHtml(r)}</details>
<h4>This week</h4><table class=cktb><tr><th>Day</th><th>Served</th><th>Walked out</th><th>Sales</th><th>Profit</th></tr>${s.log.map(x=>`<tr><td>${esc(x.date)}</td><td>${x.served}</td><td>${x.walk}</td><td>${peso(x.sales)}</td><td class=${tCls(x.profit)}>${signed(x.profit)}</td></tr>`).join('')}
<tr><th>${s.log.length} day${s.log.length>1?'s':''}</th><th>${tot('served')}</th><th>${tot('walk')}</th><th>${peso(tot('sales'))}</th><th class=${tCls(tot('profit'))}>${signed(tot('profit'))}</th></tr></table>`;
  if(p)h+=`<h4>Profit and loss since opening: ${p.days} day${p.days>1?'s':''}${p.d0>1?`, from day ${p.d0}`:''}</h4>${ckTr('Sales',`${p.served} customers served, ${p.walk} walked out`,peso(p.in.sales||0))}${ckCosts(p.out,p.interest)}${ckTr('<b>Profit</b>','sales less money out',signed(p.profit),tCls(p.profit))}
<p class=small>Not counted in profit: loans taken ${peso(p.in.loan||0)}, loan payments ${peso(p.out.loanpay||0)}.${pend>=.5?` Spent since the last closing: ${peso(pend)}; it shows in today's report.`:''} Cash now ${peso(s.cash)}; you started with ${peso(s.cash0)}.</p>`;
  return h},
 loan:s=>{let nx=s.day;while(nx<=90&&ckDate(s,nx).d!==1)nx++;
  return`<p>Cash <b>${peso(s.cash)}</b> · loans owed <b>${peso(debtSum(s))}</b> · supplier bills ${peso(ckBills(s))}</p>`
  +(s.debts.length?s.debts.map(d=>`<div class=trow><span>${esc(d.n)}<small>${d.k==='fivesix'?'20% for two months':(d.mo*100).toFixed(1)+'% a month'}${d.left?` · ${d.left} payment${d.left>1?'s':''} left`:''}</small></span><span>${peso(d.bal)}<small>pays ${peso(minDue(d))} a month</small></span><span class=stp><button data-k=repay data-v="${d.id}:10000"${s.cash<1?' disabled':''}>Pay ₱10k</button><button data-k=repay data-v="${d.id}:all"${s.cash<1?' disabled':''}>Pay all</button></span></div>`).join(''):'<p class=small>No loans.</p>')
  +'<h4>Borrow</h4>'+['micro','fivesix'].map(k=>{const L=LOANS[k],m=ckLimit(s,k);return`<div class=trow><span>${L.n}<small>${k==='micro'?'2.5% a month, paid over 12 months.':L.d}</small></span><span>up to ${peso(m)}</span><span class=stp>${[10000,20000,50000,100000].filter(a=>a<=m).map(a=>`<button data-k=borrow data-v="${k}:${a}">${pesoK(a)}</button>`).join('')||'<small>Not available</small>'}</span></div>`}).join('')
  +`<p class=small>Loan payments come out at closing on the 1st of each month${nx<=90?` (next: ${ckDate(s,nx).label})`:''}; a missed payment adds a late fee. You can pay early at any time, with no fee, so less interest builds. Borrowing never raises the earned-back meter, because what you owe is taken off. If cash is below zero at closing, a lender covers the gap at interest; when no one will lend more, the shop closes for good.</p>`},
 check:()=>`<p class=small>The Plan check plays today ${CK_PCN} times with your prices, recipe, stock, crew and promos, the way a real day plays, with the weather and events left to chance. Your game does not change.</p><div id=ckpcx>${ckPcHtml()}</div>`};
// a warning on the plan sheet when cash on hand will not cover today's outgoings before sales come in
function ckCashWarn(s){const need=ckCashNeed(s);if(s.cash>=need)return'';
 return`<div class=ckwarn role=status><b>Cash is tight.</b> You have ${peso(s.cash)}, and about ${peso(need)} goes out today for wages, rent, power, cash deliveries and bills due. Sales usually cover it. If cash is below zero at closing, a lender covers the gap at interest; when no one will lend more, the game ends.${ckTab!=='loan'?' <button data-k=tab data-v=loan>See loans</button>':''}</div>`}
// ckPlanSheet(tab): the plan sheet. Resolves after it closes; its Open the shop button opens the shop.
function ckPlanSheet(tab){const s=S.chicken;if(!s||s.over||CBUSY)return Promise.resolve();if(tab)ckTab=tab;if(s.phase!=='plan'&&!['rep','loan'].includes(ckTab))ckTab='rep';ckV.sq=ckV.sq||{};let msg='',conf='';
 const body=()=>{const t=ckTab,dt=ckDate(s),pl=s.phase==='plan';
  return`<small>${pl?'Before opening':'During the day'} · day ${s.day} of 90 · ${dt.label}${dt.payday?' · payday':''}</small><h3>${CK_TABS[t][1]}</h3><div class="ptabs ckps">${Object.entries(CK_TABS).filter(([k])=>pl||k==='rep'||k==='loan').map(([k,v])=>`<button data-k=tab data-v=${k} aria-pressed=${t===k}>${v[0]}</button>`).join('')}</div>
<p class=small>Cash <b>${peso(s.cash)}</b> · earned back <b>${pesoK(Math.max(0,ckBackNow(s)))}</b> of ${pesoK(s.setup)}${pl?'':' after tonight\'s costs'}${debtSum(s)+ckBills(s)>0?` · owed ${peso(debtSum(s)+ckBills(s))}`:''}</p>${pl?ckCashWarn(s):''}${CK_PT[t](s,conf)}${msg?`<p class=tmsg>${esc(msg)}</p>`:''}
<div class=foot>${pl?'<button class=pri data-k=open>Open the shop</button>':''}${pl&&t!=='check'?'<button data-k=tab data-v=check>Plan check</button>':''}${t==='check'?'<button data-k=pcrun>Check again</button>':''}</div>`};
 const p=tSheet(body,(k,b,rr,close)=>{const v=b.dataset.v,id=+b.dataset.id,P=s.staff.find(x=>x.id===id),was=conf;
  if(k==='input'){if(b.dataset.k!=='price')return;const it=b.dataset.v,r=ckAct(s,'price',it,+b.value);if(r){msg=r;return rr()}$('#ckpv-'+it).textContent=peso(s.menu[it]);$('#ckpm-'+it).textContent=ckMargin(s,it);save();return}
  if(k==='price')return;conf='';
  if(k==='tab'){ckTab=v;msg='';snd('tap');rr();if(v==='check')ckCheckGo();return}
  if(k==='open')return close('open');
  if(k==='pcrun'){snd('tap');return ckCheckGo(1)}
  if(k==='si'){ckV.si=v;msg='';snd('tap');return rr()}
  if(k==='sq'){const it=ckV.si||'chicken',c=it==='chicken';ckV.sq[it]=Math.max(c?10:1,(ckV.sq[it]??(c?100:1))+ +v);snd('tap');return rr()}
  let r='',ok='';
  switch(k){
   case'rec':{const[a,x]=v.split(':');r=ckAct(s,'recipe',a,a==='unl'?+x:x);ok=`${CK_RECL[a]}: ${a==='rice'&&x==='garlic'?'garlic rice':CK_RECS[x].toLowerCase()}. Taste score now ${ckBase(s)}.`;break}
   case'mar':r=ckAct(s,'marinate',clamp(s.mar+ +v,0,s.chl));ok=`${s.mar} pieces marinate tonight.`;break;
   case'order':{const it=ckV.si||'chicken',x=ckSup(s,it)[+v],q=ckV.sq[it]??(it==='chicken'?100:1);r=ckAct(s,'order',it,+v,q);ok=x?`Ordered from ${x.n}: it comes ${ckWhen(s,x)}, ${x.terms?`and the bill is due in ${x.terms} days`:'cash on delivery'}.`:'';if(!r)ckFlag(s,'order');break}
   case'st':r=ckAct(s,'move',id,v);ok=P?`${P.name} works at the ${CK_ST[v].toLowerCase()}.`:'';break;
   case'sh':r=ckAct(s,'shift',id,v);ok=P?`${P.name}: ${CK_SHIFT[v].n.toLowerCase()}.`:'';break;
   case'raise':r=ckAct(s,'raise',id,+v);ok=P?`${P.name} now earns ${peso(P.pay)} a day. Morale ${Math.round(P.mo)}%.`:'';break;
   case'fire':if(was!=='fire'+id){conf='fire'+id;snd('tap');return rr()}r=ckAct(s,'fire',id);ok=P?`${P.name} has left the shop.`:'';break;
   case'hire':{const c=s.cand[+v];r=ckAct(s,'hire',+v);ok=c?`${c.name} is hired as ${CK_ST[c.st].toLowerCase()}, whole day. The health certificate is ready in 3 days.${c.st!=='bread'&&c.st!=='fry'&&!s.vcf?.hire?' To add a cook, put them on breading or the fryer.':''}`:'';break}
   case'mk':{const[a,x]=v.split(':');r=ckAct(s,'mk',a,a==='fly'?x:+x);ok='Marketing updated.';break}
   case'promo':r=ckAct(s,'promo',v||null);ok=v?CK_PRN[v]+' starts today.':'No promo today.';if(!r&&v)ckFlag(s,'promo');break;
   case'app':{const[a,x]=v.split(':');r=ckAct(s,'app',a,+x);ok=`${CK_APPS[a].n} is ${+x?'on':'off'}.`;break}
   case'appmul':r=ckAct(s,'appmul',+v);ok='App prices updated.';break;
   case'up':if(was!=='up'+v){conf='up'+v;snd('tap');return rr()}r=ckAct(s,'upgrade',v);ok=CK_UP[v]?CK_UP[v].n+': done.':'';break;
   case'borrow':{const[a,x]=v.split(':');r=ckAct(s,'borrow',a,+x);ok=`Borrowed ${peso(+x)} from the ${LOANS[a].n.toLowerCase()}.`;break}
   case'repay':{const[a,x]=v.split(':'),d=s.debts.find(d=>d.id===+a),b0=d?.bal;r=ckAct(s,'repay',+a,x==='all'?'all':+x);ok=d?`Paid ${peso(b0-d.bal)} on the ${d.n.toLowerCase()}${d.bal>=1?`; ${peso(d.bal)} left`:'. It is paid off'}.`:'';break}
   default:return}
  msg=r||ok;save();snd(r?'bump':'tap');rr()});
 if(ckTab==='check')ckCheckGo();
 return p.then(v=>{ckSync();if(v==='open')ckOpenShop()})}

/* ---------- the Plan check: today played on copies in small chunks, so the sheet stays responsive ---------- */
const CK_PCN=20;
// The engine's runs (ckPlanRun, the same as ckPlanCheck(s, 20)), one at a time between frames; the real state never changes.
function ckCheckGo(force){const s=S.chicken;if(!s||s.phase!=='plan')return;const j=JSON.stringify(s),P=ckV.pc;if(!force&&P&&P.key===j&&(P.busy||P.res))return ckPcUpd();ckCheckRun(s,j)}
async function ckCheckRun(s,j){const P=ckV.pc={key:j,busy:1,n:0},R=[];ckPcUpd();
 for(let k=0;k<CK_PCN;k++){await tWait(0);if(ckV.pc!==P||S.chicken!==s)return;const r=ckPlanRun(s,k,j);if(!r)break;R.push(r);P.n=k+1;ckPcUpd()}
 P.res=ckPlanSum(R);P.busy=0;ckPcUpd()}
const ckPcUpd=()=>{const el=document.getElementById('ckpcx');if(el)el.innerHTML=ckPcHtml()};
function ckPcHtml(){const s=S.chicken,P=ckV.pc;if(!P)return'<p class=small>Starting the check…</p>';
 if(P.busy)return`<p>Playing today with your plan: run ${P.n} of ${CK_PCN}.</p>${ckMt(P.n/CK_PCN,'var(--gold)')}`;
 const r=P.res;if(!r)return'<p class=small>The check could not run.</p>';const tm=x=>x==null?'lasts the day':'about '+ckClock(x),hint=[];
 if(r.out.flour!=null)hint.push('Flour runs out in most runs, so marinated chicken cannot be breaded: order flour for today from the supermarket.');
 else if(r.out.chicken!=null)hint.push('Chicken runs out in most runs: order supermarket chicken for today (it comes at 10:30 and gets a quick marinade), and marinate more tonight.');
 if(r.out.rice!=null)hint.push('Rice runs out in most runs: order rice for today from the supermarket.');
 {const sp=Math.floor(ckHas(s,'spice')/ckUse(s,'mar')+1e-9);if(s.mar>sp)hint.push(`Spices cover only about ${ckPl(sp,'piece')} of the ${s.mar} to marinate tonight: order spices, or tomorrow will be short.`)}
 if(r.closed)hint.push(`In ${r.closed} of ${r.runs} runs the shop was closed for the day (a typhoon or the inspector), which pulls the low end down.`);
 return`${P.key!==JSON.stringify(s)?'<p class=ckwarn>You changed the plan after this check. Tap Check again to test the new plan.</p>':''}<div class="deal ckdl"><div class=wide><small>Expected profit today</small><b class="vd ${tCls(r.mean)}">${signed(Math.round(r.mean))}</b><small>from ${signed(r.lo)} to ${signed(r.hi)} over ${r.runs} runs</small></div>
${ckDl('Sales',peso(r.sales))}${ckDl('Walk-outs',Math.round(r.walk))}${ckDl('Pieces thrown out',Math.round(r.waste))}${ckDl('Chicken runs out',tm(r.out.chicken),r.out.chicken!=null?'tdn':'')}${ckDl('Rice runs out',tm(r.out.rice),r.out.rice!=null?'tdn':'')}${r.out.flour!=null?ckDl('Flour runs out',tm(r.out.flour),'tdn'):''}</div>${hint.length?ckLi(hint):''}`}

/* ---------- top cards, bottom bar ---------- */
const ckMt=(f,c)=>`<span class=ckm><i style="width:${Math.round(clamp(f,0,1)*100)}%;background:${c||(f>.5?'var(--good)':f>.25?'var(--gold)':'var(--bad)')}"></i></span>`;
// today's profit so far, cash basis like the report: sales less money out, the day's fixed costs and fees counted pro rata
function ckLiveProfit(s){const S0=CK_STARTS[s.start],a=s.acc,sales=a.in.sales||0;let out=0;for(const k in a.out)if(k!=='loanpay')out+=a.out[k];if(s.phase!=='live')return sales-out;
 let wage=0;for(const p of s.staff)if(ckOnRoster(s,p)){const h=CK_SHIFT[p.sh].h;wage+=p.pay*Math.min(8,h)/8+Math.max(0,h-8)*p.pay/8*1.25}
 const ap=s.dd?.appSales||{a:0,b:0};return sales-out-(wage*1.14+S0.rent/30+S0.util+S0.living/30)*Math.min(1,s.t/CK_DAY)-sales*(S0.pct+S0.royalty+S0.fund)-ap.a*CK_APPS.a.comm-ap.b*CK_APPS.b.comm}
function ckSet(el,html){const b=el.cloneNode(false);b.innerHTML=html;ckMorph(el,b)}
// update the DOM in place so buttons keep focus and taps between refreshes still land
function ckMorph(a,b){if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b);return}if(a.nodeType===3){if(a.data!==b.data)a.data=b.data;return}if(a.nodeType!==1)return;
 for(const{name}of[...a.attributes])if(!b.hasAttribute(name))a.removeAttribute(name);for(const{name,value}of[...b.attributes])if(a.getAttribute(name)!==value)a.setAttribute(name,value);
 const A=[...a.childNodes],B=[...b.childNodes];if(A.length!==B.length){a.replaceChildren(...B);return}A.forEach((n,i)=>ckMorph(n,B[i]))}
function ckHud(){const s=S.chicken,el=$('#ckhud');if(!el||!s)return;const live=s.phase==='live',dt=ckDate(s),dd=s.dd||{},rv=s.rv,G=ckV.G;
 const card=(l,v,sub,cls='')=>`<div class="${cls}"><small>${l}</small><b>${v}</b>${sub!=null?`<small>${sub}</small>`:''}</div>`;
 const rush={lunch:'Lunch rush',merienda:'Merienda rush',dinner:'Dinner rush'}[live?ckRush(s.t):'']||(!live?'Plan, then open':s.closed?(s.closed===1?'Typhoon: closed':'Closed by the inspector'):s.t>=CK_DAY?'Closing':'Quiet hour');
 const hn=ckHoldN(s),frying=s.fry.reduce((a,f)=>a+(f.b&&!f.b.fr?f.b.n:0),0),brd=Math.min(s.stock.chill+(live?s.qr:0),Math.floor(ckHas(s,'flour')/ckUse(s,'bread')+1e-9)),pcs=live?brd+s.qm.reduce((a,b)=>a+b.n,0)+s.br.n+frying+hn:brd,
  fc=live?pcs/Math.max(1,pcs+(dd.pieces||0)+(dd.waste?.pieces||0)):pcs/Math.max(1,s.chl*.6),oq=Math.min(...s.fry.map(f=>f.q)),
  rc=live?s.rice.c:s.stock.rice,gc=live?s.grv.c:s.stock.gravy,rf=live?rc/(CK_T.riceBatch*CK_STARTS[s.start].cookers):rc/375,gf=live?gc/CK_T.gravyBatch:gc/80;
 let ql=0,wn=0;for(const c of s.cus){if(c.pl.k==='q')ql++;else if(c.pl.k==='wait')wn++}
 const back=ckBackNow(s),sh=live&&dd.shn?dd.shr/dd.shn:s.shr,stg=s.day<=45?'★★★ if you get there by day 45':s.day<=70?'★★ if you get there by day 70':'★ if you get there by day 90';
 const today=live?card('Sales today',peso(dd.sales||0),`profit ≈ ${signed(Math.round(ckLiveProfit(s)))}`):s.last?card('Yesterday',signed(s.last.profit),`sales ${peso(s.last.sales)}`):card('Sales today',peso(0),'opens at 10:00');
 ckSet(el,card(`Day ${s.day} · ${dt.label.split(' ')[0]}`,live?ckClock(s.t):'Not open',live&&ckV.pause&&!s.closed&&s.t<CK_DAY?'Paused':rush)+today
  +card('Rating','★ '+s.rating.toFixed(1),live&&dd.r0!=null?`${s.rating>=dd.r0?'▲':'▼'} ${Math.abs(s.rating-dd.r0).toFixed(2)} today`:`${s.log.length} day${s.log.length===1?'':'s'} of visits`)
  +`<div class=w2><small>${live?'Earned back after tonight\'s costs':`Earned back · day ${Math.min(s.day,90)} of 90`}</small><b>${pesoK(Math.max(0,back))} of ${pesoK(s.setup)}</b>${ckMt(back/s.setup,'var(--gold)')}<small>${stg}</small></div>`
  +`<div class=w2><small>Stock${live?'':' before opening'}</small><div class=ckst>${[['Chicken',fc,ckPl(Math.floor(pcs),'pc','pcs')],['Oil',oq/100,Math.round(oq)],['Rice',rf,ckPl(Math.floor(rc),'cup')],['Gravy',gf,ckPl(Math.floor(gc),'cup')]].map(([l,f,v])=>`<div><span>${l}<b>${v}</b></span>${ckMt(f)}</div>`).join('')}</div></div>`
  +card('Queue',`${ql} in line`,live?`${wn} for food · ${Math.round(s.ew)}m`:'opens at 10:00')
  +card('Rival: '+esc(rv.who),`${peso(rv.p)} · ★${rv.r.toFixed(1)}`,rv.war>0?'promo war: 15% off':`you: ${Math.round(100*sh)}% of buyers`));
 const cap=$('#ckcap');if(cap)cap.textContent=!live?'Before opening: tap anything in the shop to check it, then Open the shop.':s.closed?'The shop is closed today. Skip the day to go on.':
  `${hn} piece${hn===1?'':'s'} in the cabinet · ${s.br.n} breaded · ${s.fry.filter(f=>f.b).length} of ${s.fry.length} fryer${s.fry.length>1?'s':''} busy${s.me?` · you are at the ${CK_ST[s.me].toLowerCase()}`:''}. Tap anything to open its card.`}
function ckBar(){const s=S.chicken,el=$('#ckbar');if(!el||!s)return;const live=s.phase==='live',cb=(k,n)=>`<button data-k=ckc data-v=${k} aria-pressed=${ckV.card?.k===k}>${n}</button>`;
 ckSet(el,live?[['fry','Fry'],['hold','Holding'],['staffs','Staff'],['stock','Stock'],['counter','Promo'],['oil','Oil and clean']].map(a=>cb(...a)).join('')
  +`<span class=sep></span><button class="pri ctl" data-k=ckpause aria-pressed=${!!ckV.pause}>${ckV.pause?'Play':'Pause'}</button>${[1,2,4].map(n=>`<button class=ctl data-k=ckspd data-v=${n} aria-pressed=${ckV.spd===n} aria-label="Speed ${n} times">${n}×</button>`).join('')}<button data-k=ckskip>Skip the day</button>`
  :`<button class=pri data-k=ckopen>Open the shop</button><button data-k=cksheet data-v="">Plan the day</button><button data-k=cksheet data-v=check>Plan check</button><button data-k=ckskip>Skip the day</button>`);
 if(ckV.barLive!==live){ckV.barLive=live;el.scrollLeft=0}ckCoach()}
// coach(): coach() points only at map objects with doors, so a step's spot(s) puts the arrow on a map tile.
// It redraws only when the step, its button or its progress changes, so the pulsing button is not restarted 4 times a second.
function ckCoach(){const s=S.chicken,w=self.WORLD;if(!s||!$('#coach'))return;ckFlags(s);const i=CK_STEPS.findIndex(x=>!x.done(s)),st=CK_STEPS[i],pr=st?.prog?.(s),
  key=[i,s.phase,ckLive(s),st?.btn?.(s),pr&&Math.floor(100*clamp(pr[0]/pr[1],0,1)),i===0&&ckLive(s)?ckFryW(s):''].join('|');if(key===ckV.ck)return;ckV.ck=key;coach(CK_STEPS,s);const p=COACH?.spot?.(s);if(w&&p)w.hint={x:p[0],y:p[1]}}

/* ---------- tap cards: open at once, never stop the clock ---------- */
function ckTap(x,y,X,Y,w){const s=S.chicken;if(!s)return 1;if(CBUSY)return 1;let best=null,bd=1e9;
 for(const h of ckV.hits){const hx=h.x*16,hy=h.y*16;if(X>=hx+2&&X<hx+14&&Y>=hy-3&&Y<hy+15){const d=Math.abs(hx+8-X)+Math.abs(hy+6-Y);if(d<bd){bd=d;best=h}}}
 if(best){ckCardOpen(best.k,best.id);return 1}
 const m=w.map;if(x<0||y<0||x>=m.W||y>=m.H)return 1;const oi=m.at[y*m.W+x];
 if(oi>=0){const id=m.objs[oi].id,k=ckV.G.ids[id]||(id.startsWith('table')?'dining':null);if(k){ckCardOpen(k);return 1}}
 return 0}
// leaving a station you work at stops the work
function ckStep(x,y){const s=S.chicken,w=self.WORLD;if(!s||!s.me||!w||w.path.length)return;const t=ckV.meTo;if(t&&t[0]===x&&t[1]===y)return;ckAct(s,'work',null);ckV.meTo=null;ckCardUpd()}
function ckCardOpen(k,id){ckV.card={k,id};ckV.msg='';snd('tap');ckCardUpd();ckBar();const el=$('#ckcard');if(el&&innerWidth<900)el.scrollIntoView({block:'nearest',behavior:reduced?'auto':'smooth'})}
function ckCardUpd(){const el=$('#ckcard'),s=S.chicken;if(!el||!s)return;if(!ckV.card){el.hidden=true;el.innerHTML='';return}const h=ckCardHtml(s);if(!h){ckV.card=null;el.hidden=true;return}el.hidden=false;ckSet(el,h)}
function ckCardHtml(s){const c=ckV.card,live=s.phase==='live',dd=s.dd||{};
 const head=(kick,t)=>`<div class=ckch><div><small>${kick}</small><h3>${t}</h3></div><button class=ckx data-k=ckx aria-label="Close the card">×</button></div>`;
 const row=(l,v)=>`<div><span>${l}</span><b>${v}</b></div>`,mt=(l,f,v)=>`<div style="display:block"><span style="display:flex;justify-content:space-between"><span>${l}</span><b>${v}</b></span>${ckMt(f)}</div>`;
 const msg=ckV.msg?`<p class=tmsg role=status>${esc(ckV.msg)}</p>`:'',work=st=>`<button data-k=ckwork data-v="${s.me===st?'':st}">${s.me===st?'Stop working here':'Work here'}</button>`;
 const oil=()=>s.fry.map((f,i)=>`<div class=ckl>${mt(`Fryer ${i+1} oil`,f.q/100,Math.round(f.q))}</div><div class=row><button data-k=ckfilt data-v=${i}>Filter (${peso(CK_T.filterCost)})</button><button data-k=ckchg data-v=${i}>Change oil (${s.stock.oil} spare)</button></div>`).join('');
 const clean=()=>`<div class=ckl>${CK_STARTS[s.start].shared?row('Seats','the mall cleans them'):mt('Tables and floor',1-s.dirt/100,Math.round(100-s.dirt)+'% clean')}${mt('Kitchen',1-s.grease/100,Math.round(100-s.grease)+'% clean')}${s.pests?row('Pests','in the kitchen!'):''}</div>
<div class=row><button data-k=ckclean>${s.cln>0?`Cleaning: ${s.cln} min left`:'Clean now'}</button>${s.pests?`<button data-k=ckpest>Pest control (${peso(CK_T.pest)})</button>`:''}</div>`;
 switch(c.k){
  case'fry':{const n=ckFn(s);return head('Kitchen',s.fry.length>1?'Fryers':'Fryer')+`<p>${s.br.n} breaded piece${s.br.n===1?'':'s'} ready${s.br.k?` (${s.br.k} quick-marinated)`:''}. Batch: <span class=stp><button data-k=ckfn data-v=-1 aria-label="One piece fewer">−</button><b>${n}</b><button data-k=ckfn data-v=1 aria-label="One piece more">+</button></span></p>`
   +s.fry.map((f,i)=>{const st=f.off?(f.sw?`Fitting a new LPG tank, ${f.off} min`:`Oil change, ${f.off} min left`):f.gas<=0?'Out of gas':f.b?(f.b.fr?`Fries, ${f.b.left} min left`:`${ckPl(f.b.n,'piece')}, ${f.b.left} min left`):'Free',now=!f.b&&!f.off&&f.gas>0&&s.br.n>0&&(!f.nx||s.br.n>=n);
    return`<div class=ckl>${row(`<b>Fryer ${i+1}</b>`,st+(f.nx?` · yours next: ${f.nx}`:''))}${mt('Oil quality',f.q/100,Math.round(f.q))}${mt('LPG in the tank',f.gas/CK_T.gas,Math.round(100*f.gas/CK_T.gas)+'%')}</div><div class=row><button class=pri data-k=ckf data-v=${i}${!ckLive(s)||f.gas<=0&&!f.sw?' disabled':''} aria-pressed=${!!f.nx}>Fry ${n}${now?'':' next'}</button><button data-k=ckfries data-v=${i}>Fries</button><button data-k=ckfilt data-v=${i}>Filter oil</button><button data-k=ckchg data-v=${i}>Change oil</button></div>`}).join('')
   +`<p class=small>Oil below 60 makes the chicken taste worse; below 30 it comes out dark. Filtering costs ${peso(CK_T.filterCost)}; a change uses a spare tin (${s.stock.oil} left) and takes 15 minutes.${s.fry.length>1?` The second fryer cooks at full speed only with 3 or more people working (you count when you work a station): each fryer needs its own cook, and someone stays at the counter. With fewer, a batch put in while the other fryer is cooking chicken is ready in ${CK_T.fry2} minutes, because the cook turns and lifts one fryer at a time.`:''}</p>${msg}<div class=row>${work('fry')}</div>`}
  case'hold':{const hn=ckHoldN(s);return head('Counter','Holding cabinet')+`<div class=ckl>${s.hold.length?s.hold.map(h=>row(`${h.n} piece${h.n>1?'s':''}${h.k?` (${h.k} quick)`:''}`,`${h.age} min · ${h.age<=40?'fresh':h.age<=70?'cooling':'old'}`)).join(''):row('No pieces','the fryer is up next')}${row('Fries ready',ckFriesN(s))}${row('Rice and gravy',`${Math.floor(s.rice.c)} cups · ${Math.floor(s.grv.c)} cups`)}</div>
<p class=small>Pieces taste best in their first 40 minutes and are thrown out at 90. ${hn} in the cabinet now.</p>${msg}<div class=row><button data-k=cktoss>Throw out pieces over 40 min</button>${work('serve')}</div>`}
  case'prep':return head('Kitchen','Prep table')+`<div class=ckl>${row('Breaded, ready to fry',s.br.n)}${row('Marinated, in the chiller',s.stock.chill)}${s.qm.length||s.qr?row('Quick marinade',`${s.qr} ready${s.qm.length?`, ${s.qm.reduce((a,b)=>a+b.n,0)} at ${ckClock(s.qm[0].at)}`:''}`):''}
${row('Cooked rice',`${Math.floor(s.rice.c)} cups${s.rice.b.length?` · ${s.rice.b.map(b=>`${b.n} more in ${b.left} min`).join(', ')}`:''}`)}${row('Gravy',`${Math.floor(s.grv.c)} cups${s.grv.b?` · ${Math.round(s.grv.b.n)} more in ${s.grv.b.left} min`:''}`)}${row('Raw rice left',Math.floor(s.stock.rice)+' cups')}</div>
<p class=small>The breading station keeps pieces ready for the next batch, starts rice below ${CK_T.riceAt} cups and gravy below ${CK_T.gravyAt}.</p>${msg}<div class=row>${work('bread')}</div>`;
  case'staffs':return head('Crew',`Staff (${s.staff.length})`)+`<div class=ckl>${s.staff.map(p=>`<button data-k=ckstaff data-id=${p.id}><span><i class=ckdot style="background:${CK_UNI[p.st]}"></i>${esc(p.name)} · ${CK_ST[p.st]}</span><span>${ckStaffSt(s,p)} · ${Math.round(p.en)}%</span></button>`).join('')}</div>
<p class=small>You: ${s.me?`working at the ${CK_ST[s.me].toLowerCase()}, energy ${Math.round(s.meEn)}%`:'walking around'}. Tap a worker to move them${live?' or send them on a break':''}.</p>${msg}${live?'':'<div class=row><button class=pri data-k=cksheet data-v=staff>Roster and hiring</button></div>'}`;
  case'staff':{const p=s.staff.find(p=>p.id===c.id);if(!p)return'';return head(`<i class=ckdot style="background:${CK_UNI[p.st]}"></i>${CK_ST[p.st]}`,esc(p.name))+`<p>${ckStaffSt(s,p)} · ${esc(CK_SHIFT[p.sh].n)} · ${peso(p.pay)} a day</p>
<div class=ckl>${mt('Energy',p.en/100,Math.round(p.en)+'%')}${mt('Morale',p.mo/100,Math.round(p.mo)+'%')}${row('Skill',Object.keys(CK_ST).map(k=>`${CK_ST[k].split(' ')[0]} ${p.sk[k].toFixed(1)}`).join(' · '))}</div>
<p class=small>Move to:</p><div class=row>${Object.keys(CK_ST).map(k=>`<button data-k=ckmove data-id=${p.id} data-v=${k} aria-pressed=${p.st===k}>${CK_ST[k].split(' ')[0]}</button>`).join('')}</div>${msg}<div class=row><button data-k=ckbrk data-id=${p.id}>Send on a 30-minute break</button><button data-k=ckc data-v=staffs>All staff</button></div>`}
  case'stock':{const st=ckStock(s),on=s.orders.filter(o=>o.d===s.day&&o.at),R=[['chicken',10],['chicken',30],['rice',1],['gravy',1],['fries',1],['soda',1],['tea',1],['slaw',1],['pack',1],['oil',1],['lpg',1],['flour',1],['spice',1]];
   return head('Stockroom','Stock')+`<div class=ckl>${row('Marinated, ready today',st.chill)}${row('Frozen chicken',ckPl(Math.floor(st.chicken),'piece'))}${row('Rice',Math.floor(st.rice)+' cups')}${row('Gravy mix',Math.floor(st.gravy)+' cups')}${row('Fries',Math.floor(st.fries)+' servings')}${row('Coleslaw',Math.floor(st.slaw)+' cups')}
${row('Soft drinks · iced tea',`${Math.floor(st.soda)} · ${Math.floor(st.tea)}`)}${row('Packaging',Math.floor(st.pack)+' sets')}${row('Flour · spices',`${st.flour.toFixed(1)} kg · ${st.spice.toFixed(1)} kg`)}${row('Spare oil · LPG',`${ckPl(st.oil,'tin')} · ${ckPl(st.lpg,'tank')}`)}
${on.map(o=>row('On the way',`${ckU(Math.round(o.q),o.k)} at ${ckClock(o.at)}`)).join('')}</div>
${!live?`${msg}<div class=row><button class=pri data-k=cksheet data-v=stock>Order stock</button></div>`:`<h4 style="margin:8px 0 2px;font-size:15px;color:var(--mut)">Market run: supermarket prices, cash, here in 30 minutes</h4><div class=row>${R.map(([k,q])=>{const x=ckSup(s,k).at(-1);return x?`<button data-k=ckrun data-v=${k} data-n=${q}>${esc(CK_STOCK[k].n)} +${q*x.unit} · ${peso(q*x.price)}</button>`:''}).join('')}</div>${msg}`}`}
  case'counter':{let ql=0,wn=0;for(const x of s.cus){if(x.pl.k==='q')ql++;else if(x.pl.k==='wait')wn++}
   return head('Counter','Till and promos')+`<div class=ckl>${row('In line',`${ql} · ${s.tc?'1 ordering':'nobody ordering'}`)}${row('Waiting for food',wn)}${row('Served today',dd.served||0)}${row('Walked out · too pricey · turned away',`${dd.walk||0} · ${dd.pricey||0} · ${dd.turned||0}`)}
${row("Today's promo",s.promo?esc(CK_PROMO[s.promo].n.split(' (')[0]):'none')}${row('1-piece · 2-piece · bucket',`${peso(s.menu.one)} · ${peso(s.menu.two)} · ${peso(s.menu.bucket)}`)}</div>
${msg}<div class=row>${live?`<button class=pri data-k=ckflash>${s.flash>0?`Flash promo on: ${s.flash} min left`:'Flash promo: 10% off for an hour'}</button>${work('till')}`:'<button class=pri data-k=cksheet data-v=menu>Prices</button><button data-k=cksheet data-v=mk>Promos</button>'}</div>`}
  case'dining':return head('Dining room',CK_STARTS[s.start].shared?'Food-court seats':'Tables')+`<div class=ckl>${CK_STARTS[s.start].shared?'':row('Tables taken',`${s.tabs.filter(t=>t.u).length} of ${s.tabs.length}`)+(n=>n?row('Saved by people waiting for their order',n):'')(s.tabs.filter((t,i)=>t.u&&!s.cus.some(c=>c.pl.k==='seat'&&c.pl.i===i)).length)}</div>${CK_STARTS[s.start].shared?'':'<p class=small>Diners keep a table while they queue and wait for their order. When every table is taken, some take out and some leave.</p>'}`+clean()+`${msg}<div class=row>${work('clean')}</div>`;
  case'oil':return head('Kitchen','Oil and cleaning')+oil()+clean()+msg;
  case'rival':{const rv=s.rv;return head('Across the way',esc(rv.n))+`<div class=ckl>${row('Owner',esc(rv.who))}${row('1-piece meal',peso(rv.p)+(rv.war>0?' (15% off now)':''))}${row('Rating','★ '+rv.r.toFixed(2))}${row('Your share of buyers',Math.round(100*(live&&dd.shn?dd.shr/dd.shn:s.shr))+'%')}</div>
<p class=small>Every Monday ${esc(rv.who)} moves the price halfway toward yours if you are cheaper. Customers weigh price, rating and the wait.</p>`}
  case'cust':{const x=s.cus.find(x=>x.id===c.id);if(!x)return head('Customer','Gone')+'<p>They have left.</p>';const T=CK_TYPES[x.ty];
   const where={q:`in line, number ${x.pl.i+1}`,till:'ordering at the till',wait:'waiting for food',seat:'eating',out:'leaving'}[x.pl.k]||'';
   return head(x.ty==='rd'?esc(CK_APPS[x.app].n):'Customer',esc(T.n)+(x.n>1?`, party of ${x.n}`:''))+`<div class=ckl>${row('Now',where)}${x.pl.k!=='seat'&&x.pl.k!=='out'?row('Waited',`${x.w} of ${x.pat} min`):''}${x.o?row('Order',Object.keys(x.o).filter(k=>CK_MENU[k]).map(k=>`${x.o[k]} ${CK_MENU[k].n.toLowerCase()}`).join(', ')):''}${x.amt?row('Pays',peso(x.amt)):''}</div>`}}
 return''}
const ckDid=(s,k)=>{ckFlag(s,k);save();ckCoach()};
function ckStaffSt(s,p){if(p.id===s.sick)return'Sick today';if(s.phase!=='live')return p.sh==='off'?'Day off':'Ready to open';if(p.pl==='off')return'Off shift';if(p.pl==='break')return`On a break, ${p.brk} min`;return p.at===p.st?`At the ${CK_ST[p.at].toLowerCase()}`:`Helping at the ${CK_ST[p.at].toLowerCase()}`}
function ckClick(e){const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,s=S.chicken,w=self.WORLD;if(!s)return;if(k==='coach')return COACH?.go(s);if(CBUSY)return;
 const act=(ok,...a)=>{const r=ckAct(s,...a);ckV.msg=r||ok;snd(r?'bump':'tap');save();ckCardUpd();ckHud();return r},v=b.dataset.v,P=s.staff.find(p=>p.id===+b.dataset.id);
 switch(k){
  case'ckopen':return ckOpenShop();
  case'cksheet':return ckPlanSheet(v||undefined);
  case'ckskip':return ckClose();
  case'ckpause':ckV.pause=!ckV.pause;save();snd('tap');ckBar();ckHud();return;
  case'ckspd':ckV.spd=+v;snd('tap');ckBar();return;
  case'ckc':return ckCardOpen(v);
  case'ckstaff':return ckCardOpen('staff',+b.dataset.id);
  case'ckx':ckV.card=null;ckV.msg='';ckCardUpd();ckBar();return;
  case'ckfn':ckV.fn=clamp(ckFn(s)+ +v,1,8);ckCardUpd();return;
  case'ckf':{const f=s.fry[+v],n=ckFn(s);if(f&&!f.b&&!f.off&&s.br.n&&(!f.nx||s.br.n>=n))return act(`Fryer ${+v+1}: ${ckPl(n,'piece')} in, ready in ${ckFryLen(s,f)} minutes.`,'fry',+v,n)||ckDid(s,'fry');
   return act(`Fryer ${+v+1}: your ${ckPl(n,'piece')} go${n===1?'es':''} in as soon as ${f?.b||f?.off?'the fryer is free':n===1?'it is breaded':'they are breaded'}.`,'frynext',+v,n)} // busy or nothing breaded: the player's batch goes in next
  case'ckfries':return act('Fries in, ready in 5 minutes.','fries',+v);
  case'ckfilt':return act('Oil filtered.','filter',+v);
  case'ckchg':return act(s.phase==='live'?'Oil changed. The fryer is off for 15 minutes.':'Oil changed.','change',+v);
  case'cktoss':return act('Old pieces thrown out.','toss');
  case'ckmove':return act(P?`${P.name} moves to ${CK_ST[v].toLowerCase()}.`:'','move',+b.dataset.id,v);
  case'ckbrk':return act(P?`${P.name} takes a 30-minute break.`:'','break',+b.dataset.id);
  case'ckrun':return act(`On the way: here at ${ckClock(s.t+CK_T.run)}.`,'run',v,+b.dataset.n)||ckDid(s,'order');
  case'ckflash':return act('Flash promo on: 10% off for an hour.','flash')||ckDid(s,'promo');
  case'ckclean':return act('The serving staff clean for 15 minutes; orders come out more slowly.','clean');
  case'ckpest':return act('Pest control done.','pest');
  case'ckwork':{const st=v||null,r=act(st?`You work at the ${CK_ST[st].toLowerCase()}.`:'You stopped working.','work',st);
   if(!r&&st&&w){const L=ckV.G.st[st],n=s.staff.filter(p=>p.pl==='work'&&p.at===st).length,t=L[Math.min(n,L.length-1)];ckV.meTo=t;w.walkTo(t[0],t[1])}else ckV.meTo=null;return}}}
