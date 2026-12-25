/* Money Town: Life. Logic first (pure, no DOM), then the UI at the bottom. */

/* ---------- people, family, budget choices ---------- */
const LIFE_PEOPLE={
 bpo:{n:'BPO agent',where:'Pasig',job:'private',pay:[24000,40000,70000],titles:['Call center agent','Team lead','Operations manager'],sk:[0,35,70],nd:.1,hmo:1,house:'bed',cm:1,look:{skin:'#e0ac69',hair:'#1d1b2e',style:'short',shirt:'#4c8dff',pants:'#3a3f58'},
  d:'Night shift in a call center: ₱24,000 basic plus 10% night differential, with an HMO card. A team lead earns about ₱40,000, an operations manager about ₱70,000.'},
 teacher:{n:'Public school teacher',where:'Iloilo City',job:'gov',pay:[31705,38400,51300],titles:['Teacher I','Teacher III','Master Teacher I'],sk:[0,40,75],allow:2000,house:'room',cm:.75,look:{skin:'#c68642',hair:'#2b1d14',style:'long',shirt:'#3fae5a',pants:'#2a2433'},
  d:'Teacher I: ₱31,705 plus ₱2,000 PERA, a mid-year bonus in May, and GSIS instead of SSS. Promotions need a master’s degree; tutoring pays on the side.'},
 nurse:{n:'Staff nurse',where:'Manila',job:'private',pay:[24000,42178],titles:['Staff nurse','Government Nurse I'],sk:[0,45],house:'bed',cm:1,look:{skin:'#f1c9a0',hair:'#3b2416',style:'bun',shirt:'#f4f1e8',pants:'#7fb3ff'},
  d:'A private hospital pays ₱24,000. A government Nurse I post pays ₱42,178. After 2 years you can try for a job abroad: about ₱180,000 a month, far from family.'},
 rider:{n:'Delivery rider',where:'Quezon City',job:'self',day:900,house:'parents',cm:1,look:{skin:'#8d5524',hair:'#1d1b2e',style:'cap',hat:'#ff5d5d',shirt:'#ffd84a',pants:'#3a3f58'},
  d:'About ₱900 a day after fuel, on the days you ride. A ₱4,000 monthly motorcycle loan. SSS and PhilHealth are voluntary: skip them and you have no coverage.'}};
const LIFE_FAM={light:{n:'Light family load',d:'You send ₱2,000 a month home.',pad:2000},
 bread:{n:'Breadwinner',d:'₱8,000 a month to your parents, your siblings’ tuition every June, and more family emergencies.',pad:8000,tuition:15000}};
const LIFE_HOUSE={parents:{n:'Live with family',c:3000,h:-1},bed:{n:'Bedspace',c:4500,h:-2},room:{n:'Room for one',c:7500,h:0},apt:{n:'Studio apartment',c:14000,h:2},condo:{n:'Condo unit',c:24000,h:3}};
const LIFE_FOOD={budget:{n:'Tipid',c:6000,h:-1,hl:-1},normal:{n:'Normal',c:8500,h:0,hl:0},treat:{n:'Kain sa labas',c:13000,h:2,hl:-.5}};
const LIFE_ACT={rest:{n:'Rest',c:'#7fb3ff',d:'Energy up'},family:{n:'Family',c:'#ff9fb0',d:'Happiness up'},exercise:{n:'Exercise',c:'#3fae5a',d:'Health up'},ot:{n:'Overtime',c:'#ff9f1c',d:'More pay, less energy'},
 hustle:{n:'Side hustle',c:'#c9a227',d:'Extra income that grows if you stick with it'},study:{n:'Study',c:'#8c5a8a',d:'Skill up, for promotions and better side jobs'},barkada:{n:'Barkada',c:'#e05a7a',d:'Happiness up, costs ₱1,200'}};
const LIFE_SLOTS=['Mon eve','Tue eve','Wed eve','Thu eve','Fri eve','Sat am','Sat pm','Sun am','Sun pm'];
const LIFE_INV=['dbank','mp2','rtb','psei','global','stock','crypto'];

/* ---------- state ---------- */
function lifeNew(person,fam,seed){const P=LIFE_PEOPLE[person];
 const s={mode:'life',person,fam,seed:seed>>>0||1,t:0,m:0,cash:15000,debts:[],used:[],evLast:{},h:60,en:62,hl:80,sk:5,lvl:0,raise:1,hm:0,gap:0,rtime:-12,
  sched:['rest','rest','family','rest','barkada','family','rest','family','rest'],house:P.house,food:'normal',want:3000,save:2000,alloc:{dbank:100},hold:{},mp2t:-1,
  hmo:P.hmo?1:0,life:0,vul:0,vol:1,noPhil:0,home:0,homeVal:0,abroad:0,mar:0,kids:0,badges:{},hadDebt:0,hist:[],over:'',win:0,stars:0,ev:null};
 for(const k of LIFE_INV)s.hold[k]=0;
 if(person==='rider')addLoan(s,'moto',84000,{noCash:1});
 return s}
const lifeAge=s=>23+Math.floor(s.t/12);
const lifeCnt=(s,a)=>s.sched.filter(x=>x===a).length;
const lifeInv=s=>sum(LIFE_INV.map(k=>s.hold[k]));
const lifeNW=s=>s.cash+lifeInv(s)+(s.home?s.homeVal:0)-debtSum(s);
const lifeBasic=s=>{const P=LIFE_PEOPLE[s.person];return P.pay?P.pay[s.lvl]*s.raise:P.day*24*s.raise};
const lifeTitle=s=>{const P=LIFE_PEOPLE[s.person];return s.abroad?'Nurse abroad':P.titles?P.titles[s.lvl]:'Delivery rider'};

/* ---------- money in ---------- */
// Side hustle: tutoring for teachers, freelancing once skill reaches 40, otherwise online selling. Grows with months of sticking to it.
function lifeHustle(s){const n=lifeCnt(s,'hustle');if(!n||s.abroad)return 0;const per=s.person==='teacher'?2200:s.sk>=40?3000:1200;
 return Math.round(n*per*(s.cpi||1)*Math.min(1.6,.6+s.hm/15)*(s.en<30?.7:1))}
// This month's pay: payslip, bonus (13th month in December; mid-year bonus in May for government) and side income
function lifePay(s){const P=LIFE_PEOPLE[s.person],ot=lifeCnt(s,'ot'),work=1-clamp(s.gap,0,1),r={hust:lifeHustle(s),bonus:0};
 if(s.abroad){const g=(180000+ot*7000)*s.raise*work;r.slip={gross:g,ss:1750,ph:2500,pi:200,tax:0,net:g-4450}}
 else if(P.job==='self'){const days=clamp(24+ot*1.5,0,29)*(s.m>=6&&s.m<=9?.85:1)*(s.en<30?.8:1)*(s.hl<35?.75:1)*work,g=days*(P.day*s.raise-(s.bikeRent?250:0));
  if(s.vol){const c=contrib(Math.min(g,10000),'self');r.slip={gross:g,ss:c.ss,ph:c.ph,pi:200,tax:0}}else r.slip={gross:g,ss:0,ph:0,pi:0,tax:0};
  r.slip.tax=Math.max(0,g*12-250000)*.08/12;r.slip.net=g-r.slip.ss-r.slip.ph-r.slip.pi-r.slip.tax;r.days=days}
 else{const b=P.pay[s.lvl]*s.raise,base=b*(1+(P.nd||0)),sl=payslip(base,P.job,(P.allow||0)+ot*b*.05);
  r.slip=Object.fromEntries(Object.entries(sl).map(([k,v])=>[k,v*work]));if(s.m===11||(s.m===4&&P.job==='gov'))r.bonus=b*work;if(s.m===11&&P.job==='gov')r.bonus+=25000*(s.cpi||1)} // gov December: ₱5,000 cash gift + about ₱20,000 Service Recognition Incentive
 return r}

/* ---------- money out ---------- */
// Monthly spending. home=1 prices life back in the Philippines even when working abroad (used for the freedom target).
function lifeExp(s,home){const P=LIFE_PEOPLE[s.person],F=LIFE_FAM[s.fam],c=s.cpi||1,away=s.abroad&&!home;
 const H=s.home?2000:LIFE_HOUSE[s.house].c*P.cm,living=away?0:H+LIFE_FOOD[s.food].c*P.cm+(s.person==='rider'?1500:3500);
 return Math.round((away?95000*s.raise:0)+s.want+c*(living+F.pad+s.mar*8000+s.kids*9000+lifeCnt(s,'barkada')*1200)+(s.hmo&&!P.hmo?1800:0)+(s.life?900:0)+(s.vul?5000:0))}
const lifeNeed=s=>lifeExp(s,1)+sum(s.debts.map(minDue));
// Living costs: the usual monthly spending plus a Pag-IBIG home loan. Other loans end, so they are not part of the target.
const lifeCost=s=>lifeExp(s,1)+sum(s.debts.filter(d=>d.k==='pagibig').map(minDue));
// Regular monthly payments on loans other than the home loan, while they last (a balance falling due counts as its usual payment).
const lifeDues=s=>sum(s.debts.filter(d=>d.k!=='pagibig').map(d=>d.k==='card'?Math.min(d.bal,Math.max(500,d.bal*.03)):Math.min(d.bal,d.pay||0)));
const lifeNeedA=s=>{const n=lifeCost(s),h=s.hist.slice(-11);return Math.max(n,(sum(h.map(x=>x.cost??x.need))+n)/(h.length+1))};
const lifePassive=s=>lifeInv(s)*.04/12;
// Freedom forecast in today's pesos: the savings mix earns its expected return after tax, fees and swings, less 3.5% inflation.
// Freedom comes when the Freedom Fund (everything invested) reaches 300 months of usual spending, so 4% a year pays the bills.
const lifeRate=(s,al=s.alloc)=>{const tot=sum(LIFE_INV.map(k=>al[k]||0))||1;return sum(LIFE_INV.map(k=>{const A=ASSET[k];return(al[k]||0)/tot*(A.mean*(1-(A.tax||0))-(A.fee||0)-A.sd*A.sd/2)}))};
const lifeGoal=s=>(lifeNeedA(s)+lifeDues(s))*300;
const lifeStarsAt=a=>a==null||a>60?0:a<=45?3:a<=52?2:1;
// Age of freedom if nothing changes, or null if not by 60. o tests a change: {save, alloc, pay: extra take-home a month}.
// lifeProj gives {a: age of freedom or null, pct: share of the goal the fund reaches by 60}.
const lifeRoom=s=>{const p=lifePay(s);return p.slip.net+p.hust-lifeExp(s)-sum(s.debts.map(minDue))};
function lifeProj(s,o={}){const c=Math.max(0,Math.min(o.save??s.save,lifeRoom(s)+(o.pay||0))),
 g=((1+lifeRate(s,o.alloc||s.alloc))/(1+PH.inflMean))**(1/12)-1,T=lifeGoal(s),end=(61-lifeAge(s))*12-s.t%12;let B=lifeInv(s),m=0,a=null;
 while(m<end){B=B*(1+g)+c;m++;if(a==null&&B>=T)a=Math.floor(23+(s.t+m)/12)}return{a:a!=null&&a<=60?a:null,pct:Math.min(1,B/T)}}
const lifeFree=(s,o)=>lifeProj(s,o).a;
// The change that brings freedom closest right now: save more, invest the savings better (once an emergency fund exists), or a promotion.
function lifeTip(s){const P=LIFE_PEOPLE[s.person],now=lifeProj(s),na=now.a??99,room=lifeRoom(s),c=[],add=(t,o,go)=>{const r=lifeProj(s,o);c.push({t,go,a:r.a??99,pct:r.pct})};
 if(room-s.save>=1000){const d=Math.min(2000,Math.floor((room-s.save)/500)*500);add(`save ${peso(d)} more a month`,{save:s.save+d},'home')}
 else if(s.want>=1000){const d=Math.min(2000,s.want);add(`spend ${peso(d)} less on wants and save it`,{pay:d,save:s.save+d},'home')}
 if(!lifeCnt(s,'hustle')&&!s.abroad){const h=(s.person==='teacher'?2200:s.sk>=40?3000:1200)*(s.cpi||1)*1.6;add('turn one rest evening into a side hustle and save what it earns',{pay:h,save:s.save+h},'home')}
 if((s.hold.dbank||0)>=lifeCost(s)&&lifeRate(s)<.05)add('send new savings to MP2 and a global index fund at the bank',{alloc:{dbank:20,mp2:40,global:40}},'bank');
 if(P.pay&&!s.abroad&&s.lvl<P.pay.length-1)add(`raise your skill to ${P.sk[s.lvl+1]} for a promotion to ${P.titles[s.lvl+1]}`,{pay:(P.pay[s.lvl+1]-P.pay[s.lvl])*s.raise*.75},'training');
 return c.filter(x=>x.a<na||x.a===99&&na===99&&Math.floor(x.pct*100)>Math.floor(now.pct*100)).sort((x,y)=>x.a-y.a||y.pct-x.pct)[0]||(room<=0?{t:'cut costs at home (cheaper food or housing, fewer wants) until your pay covers your bills and some saving',go:'home',fix:1}:null)}

/* ---------- player actions: each returns '' on success or the reason it can't be done ---------- */
function lifeSet(s,k,v){if(k==='slot'){s.sched[v[0]]=v[1];return''}if(['house','food'].includes(k)&&s.home&&k==='house')return'You own your home.';s[k]=v;return''}
function lifeSell(s,k,amt){if(k==='mp2'&&s.mp2t>=0&&s.t-s.mp2t<60)return`MP2 is locked until it matures in ${60-(s.t-s.mp2t)} months.`;const v=Math.min(amt,s.hold[k]);if(v<=0)return'Nothing to sell.';s.hold[k]-=v;s.cash+=v;return''}
function lifeRaise(s){if(s.abroad||!LIFE_PEOPLE[s.person].pay)return'There is no boss to ask.';if(s.t-s.rtime<12)return'You asked less than a year ago.';s.rtime=s.t;
 if(s.h>45&&s.en>40&&rnd(s)<.15+s.sk/500){s.raise*=1.05;return'Your boss agreed: a 5% raise.'}return'Not this time. Keep your energy and morale up, build your skills, and ask again next year.'}
const LIFE_COURSE={tesda:{n:'TESDA short course',c:8000,sk:8,d:'Weekend classes. Skill +8.'},cert:{n:'Professional certificate',c:30000,sk:15,d:'Online course with an exam. Skill +15.'},masters:{n:'Master’s degree',c:90000,sk:25,d:'Two years of weekend classes. Skill +25.'}};
function lifeCourse(s,k){const C=LIFE_COURSE[k],c=priced(s,C.c);if(s.cash<c)return`You need ${peso(c)}.`;s.cash-=c;s.sk=Math.min(100,s.sk+C.sk);s.en=Math.max(0,s.en-8);return''}
function lifeBuyHome(s){const P=LIFE_PEOPLE[s.person],price=Math.round(priced(s,2400000)*P.cm/10000)*10000,dp=Math.round(price*.15);if(s.home)return'You already own a home.';if(s.abroad)return'Buy when you are back home.';
 if(s.cash<dp)return`You need ${peso(dp)} for the 10% down payment and about 5% in fees and taxes.`;s.cash-=dp;addLoan(s,'pagibig',price*.9,{noCash:1});s.home=1;s.homeVal=price;mood(s,8);return''}
function lifeAbroad(s){if(s.person!=='nurse')return'Only the nurse can apply abroad.';if(s.abroad)return'You are already abroad.';if(s.t<24)return'You need 2 years of hospital experience first.';
 if(s.sk<60)return'Pass the IELTS and NCLEX first: you need skill 60 (study more).';const c=priced(s,80000);if(s.cash<c)return`Exams, visa and tickets cost about ${peso(c)}.`;s.cash-=c;s.abroad=1;s.raise=s.cpi||1;mood(s,-10);return''}
function lifeComeHome(s){if(!s.abroad)return'You are home.';s.abroad=0;s.raise=Math.max(1,(s.cpi||1)*.9);mood(s,12);return''}
function lifeMarry(s,big){if(s.mar)return'You are already married.';if(lifeAge(s)<25)return'Too young yet: wait until 25.';mood(s,big?12:10);s.mar=1;return spend(s,priced(s,big?350000:30000)).trim()}
function lifeChild(s){if(!s.mar)return'Get married first in this game.';if(s.kids>=3)return'Three is plenty.';s.kids++;mood(s,8);s.en=Math.max(0,s.en-10);return spend(s,priced(s,s.noPhil?70000:45000)).trim()}
function lifeLoan(s,k){const b=lifeBasic(s);if(k==='sss'){if(s.debts.some(d=>d.k==='sss'))return'Pay off your salary loan first.';if(LIFE_PEOPLE[s.person].job==='self'&&!s.vol)return'You need SSS contributions first.';addLoan(s,'sss',Math.round(Math.min(2*b,70000)/1000)*1000,{n:LIFE_PEOPLE[s.person].job==='gov'?'GSIS salary loan':'SSS salary loan'});return''}
 if(k==='bank'){if(s.debts.some(d=>d.k==='bank'))return'The bank wants your current loan paid first.';addLoan(s,'bank',Math.round(3*b/1000)*1000);return''}return'Unknown loan.'}

/* ---------- events only this mode has ---------- */
const LIFE_EV=[
 {id:'closure',t:'Your account is closing',who:'boss',only:'bpo',w:.7,when:s=>!s.gap,
  text:s=>'The client is pulling out of your account. HR offers a transfer to a lower-paying account, or one month of separation pay if you leave.',
  opts:s=>[{l:'Take the transfer (10% less pay)',fx:s=>{s.raise*=.9;return'You keep a job, at 10% less.'}},
   {l:'Take the separation pay and look for a better account',good:1,fx:s=>{const b=Math.round(lifeBasic(s));s.cash+=b;s.gap=1.5;s.raise*=1.08;return`You got ${peso(b)}, then six weeks without pay before a new account hired you at 8% more.`}}],
  lesson:'BPO accounts come and go. An emergency fund lets you hold out for a better job instead of taking less.'},
 {id:'deduct',t:'Loan by salary deduction',who:'agent',only:'teacher',w:.9,
  text:s=>`A lending company at school offers ${peso(priced(s,100000))}, deducted from your salary over 2 years. "Easy approval, para sa mga teachers!"`,
  opts:s=>{const a=priced(s,100000);return[{l:'Borrow it',fx:s=>{addLoan(s,'bank',a,{term:24,n:'Salary deduction loan'});mood(s,3);return`New appliances and a family trip. You now pay ${peso(a*1.3/24)} a month for 2 years.`+spend(s,a)}},
   {l:'Say no',good:1,fx:s=>'You keep your whole salary.'}]},
  lesson:'Many teachers see most of their pay go to deductions. Borrow only for real needs, and add up the total cost first.'},
 {id:'masters',t:'Scholarship slot',who:'boss',only:'teacher',w:.6,cool:24,when:s=>s.sk<75,
  text:s=>`The division office offers a half scholarship for a master’s degree: ${peso(priced(s,40000))} from you, and weekend classes for 2 years.`,
  opts:s=>{const c=priced(s,40000);return[{l:`Take it (${peso(c)})`,good:1,fx:s=>{s.sk=Math.min(100,s.sk+25);s.en=Math.max(0,s.en-10);return'Tiring weekends, but your promotion points jump. Skill +25.'+spend(s,c)}},{l:'Not now',fx:s=>'Maybe next year.'}]},
  lesson:'In the public school system, a master’s degree is the main road to a higher salary grade.'},
 {id:'placement',t:'Fast track to the UK',who:'agent',only:'nurse',scam:1,w:.7,
  text:s=>`An agency promises a UK hospital job in three months. The placement fee is ${peso(priced(s,150000))}, cash, today.`,
  opts:s=>{const c=priced(s,150000);return[{l:'Pay the fee',fx:s=>{mood(s,-8);return'A month later the office is empty. Licensed agencies may not charge nurses a placement fee.'+spend(s,c)}},
   {l:'Check the agency with the DMW first',good:1,fx:s=>'It has no license. You report it and keep your money.'}]},
  lesson:'Check every recruiter on the Department of Migrant Workers website. A big fee up front is the classic illegal recruitment sign.'},
 {id:'govpost',t:'Government vacancy',who:'boss',only:'nurse',w:3,cool:24,when:s=>s.lvl===0&&!s.abroad&&s.sk>=25,
  text:s=>`The city hospital has a Nurse I opening at ${peso(42178)} a month. You need to pass the civil service exam; a review course costs ${peso(priced(s,8000))}.`,
  opts:s=>{const c=priced(s,8000);return[{l:`Review and apply (${peso(c)})`,good:1,fx:s=>{const m=spend(s,c);if(s.sk>=45||rnd(s)<.4){const cur=lifeBasic(s);s.lvl=1;s.raise=Math.max(1,cur*1.15/42178);mood(s,6);return'You passed and got the post: ₱42,178 a month.'+m}return'You passed the exam, but the post went to someone with more experience. Keep studying.'+m}},
   {l:'Stay where you are',fx:s=>'You stay at the private hospital.'}]},
  lesson:'Government posts pay far more than most private hospitals. Exams and skills open the door.'},
 {id:'accident',t:'Sideswiped',who:'police',only:'rider',w:.9,
  text:s=>`A car cuts you off on EDSA. You are bruised, the bike needs ${peso(priced(s,12000))} in repairs, and you can’t ride for two weeks.`,
  opts:s=>{const c=priced(s,12000);return[{l:'Fix the bike and rest',good:1,fx:s=>{s.gap=.5;const sb=s.vol?Math.round(lifeBasic(s)*.25*.9):0;s.cash+=sb;return(sb?`SSS paid a sickness benefit of ${peso(sb)} because you kept contributing.`:'No SSS sickness benefit: you had stopped contributing.')+spend(s,c)}},
   {l:'Ride through the pain',fx:s=>{s.hl=Math.max(0,s.hl-15);return'You keep earning, but your back is never quite the same. Health −15.'+spend(s,c)}}]},
  lesson:'Self-employed workers carry their own risk. Voluntary SSS and PhilHealth pay out when you can’t work.'},
 {id:'vul',t:'Insurance plus investment',who:'agent',w:.7,once:1,
  text:s=>`A friend who became an agent pitches a VUL: ${peso(5000)} a month for 10 years, "insurance and investment in one". Most of the first years’ payments go to fees.`,
  opts:s=>[{l:'Sign up',fx:s=>{s.vul=1;return'You pay ₱5,000 a month. Only part of it is invested.'}},
   {l:'Buy term life (₱900 a month) and invest the rest yourself',good:1,fx:s=>{s.life=1;return'Cheap, simple cover. The rest stays in your own investments.'}},
   {l:'Say no for now',good:1,fx:s=>'No new monthly bill.'}],
  lesson:'Buy insurance for protection and invest separately. "Buy term, invest the rest" usually beats a VUL with high fees.'},
 {id:'offer',t:'A rival employer calls',who:'friend',w:.5,cool:36,when:s=>!s.abroad&&!!LIFE_PEOPLE[s.person].pay&&s.sk>=20,
  text:s=>'A competitor offers you 10% more to switch jobs, starting next month.',
  opts:s=>[{l:'Take it',good:1,fx:s=>{s.raise*=1.1;return'New job, 10% more pay.'}},{l:'Stay loyal',fx:s=>{mood(s,2);return'Your boss is grateful, but your pay stays the same.'}}],
  lesson:'Switching employers is often the fastest way to a raise in the Philippines.'},
 {id:'burnout',t:'Burnout',who:'doctor',w:4,cool:6,when:s=>s.en<22||s.h<20,
  text:s=>s.en<22?'You collapse after another long week. The doctor orders two weeks of rest.':'For weeks you have felt empty and dreaded every shift. The doctor calls it burnout and orders two weeks of rest.',
  opts:s=>[{l:'Rest and lighten your schedule',good:1,fx:s=>{s.en=55;s.gap=.5;['ot','hustle','study'].forEach(a=>{const i=s.sched.indexOf(a);if(i>=0)s.sched[i]='rest'});return'Two weeks off without pay. Some evenings are now for rest.'}},
   {l:'Push through',fx:s=>{s.hl=Math.max(0,s.hl-20);return'You keep going and get sicker. Health −20.'}}],
  lesson:'Energy is capital too. Overtime and side hustles stop paying when you burn out.'},
 {id:'sibling',t:'Bunso’s emergency',who:'tita',w:1.4,when:s=>s.fam==='bread',
  text:s=>`Your youngest sibling needs ${peso(priced(s,25000))} for a hospital bill. Your parents have nothing saved.`,
  opts:s=>{const a=priced(s,25000);return[{l:`Pay it (${peso(a)})`,good:1,fx:s=>{mood(s,2);return'Bunso is fine.'+spend(s,a)}},{l:'Borrow from a lending app for them',fx:s=>{addLoan(s,'app',a,{noCash:1});return`Bunso is fine; you owe ${peso(a)} at 15% a month.`}}]},
  lesson:'Breadwinners need a bigger emergency fund, because family emergencies become your emergencies.'}];
const lifePool=s=>LIFE_EV.filter(e=>!e.only||e.only===s.person).concat(SHARED_EV);
const lifeEvent=s=>s.ev&&lifePool(s).find(e=>e.id===s.ev);
function lifeChoose(s,i){const e=lifeEvent(s);if(!e)return'';const o=e.opts(s)[i];s.ev=null;return o.fx(s)}

/* ---------- one month ---------- */
function lifeMonth(s){if(s.over||s.ev)return null;const P=LIFE_PEOPLE[s.person],F=LIFE_FAM[s.fam],rep={t:s.t,m:s.m,notes:[]},c=a=>lifeCnt(s,a);
 s.noPhil=LIFE_PEOPLE[s.person].job==='self'&&!s.vol?1:0;cpiStep(s);const R=mktMonth(s);rep.ret={};for(const k of LIFE_INV){rep.ret[k]=s.hold[k]*R[k];s.hold[k]+=rep.ret[k]}
 if(s.home)s.homeVal*=1+(.04+.03*rgauss(s))/12;
 const pay=lifePay(s);rep.pay=pay;s.cash+=pay.slip.net+pay.bonus+pay.hust;s.gap=Math.max(0,s.gap-1);
 if(s.vul)s.hold.global+=2000;
 if(s.m===5&&F.tuition){const a=priced(s,F.tuition);rep.notes.push(`June enrollment: your siblings’ tuition, ${peso(a)}.`+spend(s,a))}
 const exp=lifeExp(s);rep.exp=exp;const sh=spend(s,exp);if(sh)rep.notes.push('You spent more than you had.'+sh);
 const dm=debtMonth(s);rep.debt=dm;rep.newMiss=dm.missed>(s.miss0||0);s.miss0=dm.missed;if(dm.missed)rep.notes.push(`You missed ${dm.missed} loan payment${dm.missed>1?'s':''}; late fees were added.`);
 for(const k of dm.repo){mood(s,-12);if(k==='moto'){s.bikeRent=1;rep.notes.push('After 4 missed payments the lender took back your motorcycle. You now rent one for ₱250 a day.')}
  if(k==='pagibig'){s.home=0;s.homeVal=0;s.house='room';rep.notes.push('After 4 missed payments Pag-IBIG foreclosed your home. You lost what you had paid in.')}if(k==='car')rep.notes.push('The bank repossessed your car.')}
 const inv=Math.min(s.save,Math.max(0,s.cash)),tot=sum(LIFE_INV.map(k=>s.alloc[k]||0))||1;rep.saved=inv;
 if(inv>0){for(const k of LIFE_INV){const v=inv*(s.alloc[k]||0)/tot;if(v>0){s.hold[k]+=v;if(k==='mp2'&&s.mp2t<0)s.mp2t=s.t}}s.cash-=inv}
 // body and mind move toward the level the schedule and budget support
 const age=lifeAge(s),wantH=Math.sqrt(s.want/1000)*2.2-3,debtStress=debtSum(s)>lifeBasic(s)*6?8:0;
 const enT=62+5*c('rest')-6*c('ot')-4*c('hustle')-3*c('study')+c('exercise')-(P.nd&&!s.abroad?5:0)-4*s.kids;
 const hlT=78+4*c('exercise')+5*LIFE_FOOD[s.food].hl-(age-23)*.45-(s.en<30?12:0);
 const hT=52+5*c('family')*(s.abroad?.5:1)+5*c('barkada')+3*(s.home?3:LIFE_HOUSE[s.house].h)+3*LIFE_FOOD[s.food].h+wantH-(s.abroad?12:0)+8*s.mar+4*s.kids-(s.en<30?8:0)-debtStress;
 s.en=clamp(s.en+(enT-s.en)*.4,0,100);s.hl=clamp(s.hl+(hlT-s.hl)*.12,0,100);s.h=clamp(s.h+(hT-s.h)*.3,0,100);
 s.sk=Math.min(100,s.sk+.45*c('study'));s.hm=c('hustle')?s.hm+1:Math.max(0,s.hm-3);
 // career
 if(s.m===0&&s.t>0)s.raise*=s.abroad?1.03:P.job==='gov'?1.03:1.04;
 if(!s.abroad&&P.pay&&s.lvl<P.pay.length-1&&!(s.person==='nurse')&&s.sk>=P.sk[s.lvl+1]&&s.h>35&&s.en>30&&rnd(s)<.03){const cur=lifeBasic(s);s.lvl++;s.raise=Math.max(1,cur*1.15/P.pay[s.lvl]);mood(s,6);rep.notes.push(`Promoted to ${P.titles[s.lvl]}!`)}
 if(s.debts.length)s.hadDebt=1;
 // milestones
 const B=s.badges,nw=lifeNW(s),ef=s.cash+s.hold.dbank;
 const got=(k,n)=>{if(!B[k]){B[k]=s.t+1;rep.notes.push('Milestone: '+n+'!')}};
 if(ef>=6*exp)got('ef','6-month emergency fund');if(s.hadDebt&&!s.debts.some(d=>d.k!=='pagibig'))got('debt','debt-free');
 if(s.mp2t>=0&&s.t-s.mp2t>=60)got('mp2','MP2 matured');if(nw>=1e6)got('m1','first million');if(s.home)got('home','own home');
 const pas=lifePassive(s),need=lifeNeed(s);s.hist.push({t:s.t,nw:Math.round(nw),pas:Math.round(pas),need:Math.round(need),cost:Math.round(lifeCost(s))});rep.pas=pas;rep.need=need;
 const n12=s.hist.slice(-12),needA=Math.max(lifeCost(s),sum(n12.map(h=>h.cost??h.need))/n12.length)+lifeDues(s);if(pas>=needA){s.win=s.t+1;const a=lifeAge(s);s.stars=a<=45?3:a<=52?2:1;s.over='win'}
 s.t++;s.m=(s.m+1)%12;if(!s.over&&lifeAge(s)>=60)s.over='time';
 if(!s.over&&rnd(s)<.3){const e=pickEvent(s,lifePool(s).map(e=>s.fam==='bread'&&['utang','hospital','xmas'].includes(e.id)?{...e,w:(e.w||1)*1.6}:e));if(e&&e.text(s)){s.ev=e.id;s.evLast[e.id]=s.t;if(e.once)s.used.push(e.id)}}
 return rep}

/* ---------- UI (everything below touches the DOM) ---------- */
const L_WHO={tita:'Tita Baby',friend:'Jessa',neighbor:'Kapitbahay',vendor:'Vendor',captain:'Kapitan',gov:'Clerk',phone:'Text message',nature:'PAGASA radio',lender:'Bombay, the 5-6 lender',agent:'Agent Rhea',boss:'Your boss',police:'MMDA enforcer',doctor:'Doctor',coworker:'Your co-worker'};
const L_NPCS=[
 {id:'tita',name:'Tita Baby',x:7,y:10,wander:2,look:{skin:'#c68642',hair:'#b9b9b9',style:'bun',shirt:'#c94f7c',pants:'#5a4a6a'},talk:['Hijo, hija! Are you saving? When I was your age I kept my money in an alkansya.','Family first, but your future family needs you too.']},
 {id:'jessa',name:'Jessa',x:20,y:10,wander:2,look:{skin:'#f1c9a0',hair:'#3b2416',style:'long',shirt:'#ff9fb0',pants:'#4c8dff'},talk:['Bestie, I have a business opportunity for you. Just ₱25,000 to start!','If something promises sure profit with no risk, ask where the money really comes from.']},
 {id:'rhea',name:'Agent Rhea',x:12,y:20,wander:2,look:{skin:'#e0ac69',hair:'#1d1b2e',style:'bun',shirt:'#2a6fb0',pants:'#2a2433'},talk:['Insurance is love! Let me show you our VUL.','Ask any agent for the fees and the term-only price. A good one will tell you.']},
 {id:'migs',name:'Migs',x:28,y:20,wander:2,look:{skin:'#8d5524',hair:'#1d1b2e',style:'cap',hat:'#3fae5a',shirt:'#ff9f1c',pants:'#3a3f58'},talk:['Inuman later? My treat... this time.','Barkada nights are fun. Just budget for them.']},
 {id:'cow',name:'Your co-worker',x:25,y:5,wander:2,look:{skin:'#e0ac69',hair:'#2b1d14',style:'short',shirt:'#8c5a8a',pants:'#3a3f58'},talk:['Did you hear? HypeCoin went up 40% this week!','I put my whole 13th month in one coin. What could go wrong?']},
 {id:'bombay',name:'Bombay',x:33,y:10,wander:2,look:{skin:'#c68642',hair:'#1d1b2e',style:'short',shirt:'#d9534f',pants:'#2a2433'},talk:['Need cash? Five-six, easy. Borrow five, pay six.','That is 20% for two months. Over a year, more than 100%.']}];
const L_FLAV={training:['Training center','Short courses and review classes raise your skill.'],netcafe:['Net café','Freelancers work here. With skill 40 or more, side hustles pay more.']};
let LBUSY=0;const LPICK={person:'bpo',fam:'light'};
function lifeMap(person){const W=36,H=26,g=Array.from({length:H},()=>Array(W).fill('.')),F=(x,y,w,h,c)=>{for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++)g[b][a]=c};
 F(0,0,W,1,'T');F(0,H-1,W,1,'h');F(0,0,1,H,'T');F(W-1,0,1,H,'T');
 F(1,5,W-2,1,'-');F(1,10,W-2,1,'-');F(1,20,W-2,1,'-');F(1,24,W-2,1,'-');F(16,1,2,H-2,'-');
 F(0,11,W,1,'=');F(0,12,W,2,'#');F(0,14,W,1,'=');
 for(const[x,y]of[[5,11],[12,11],[22,11],[28,11],[5,14],[12,14],[22,14],[28,14]])g[y][x]='l';
 for(const[x,y]of[[14,3],[33,8],[6,22],[31,22],[24,9],[14,17]])g[y][x]='T';
 for(const[x,y]of[[7,9],[15,7],[23,18],[3,23],[19,22],[33,17]])g[y][x]='f';
 const work=person==='bpo'?{kind:'tower',opt:{sign:'BPO'}}:person==='teacher'?{kind:'school'}:person==='nurse'?{kind:'hospital'}:{kind:'house',opt:{sign:'RIDER HUB',roof:'#ff9f1c'}};
 const O=[{id:'work',tx:19,ty:1,...work},{id:'bank',kind:'bank',tx:27,ty:1,opt:{sign:'BANK'}},{id:'gov',kind:'gov',tx:8,ty:1},{id:'home',kind:'house',tx:2,ty:6,opt:{sign:'HOME',roof:'#c0503a'}},
  {id:'padala',kind:'padala',tx:10,ty:6},{id:'fam',kind:'house2',tx:25,ty:6},{id:'mall',kind:'mall',tx:2,ty:15},{id:'training',kind:'training',tx:9,ty:15},{id:'netcafe',kind:'netcafe',tx:20,ty:15},
  {id:'court',kind:'court',tx:9,ty:21},{id:'fountain',kind:'fountain',tx:22,ty:21}];
 if(person!=='nurse')O.push({id:'hospital',kind:'hospital',tx:26,ty:15});
 return{rows:g.map(r=>r.join('')),objs:O,spawn:[4,9],cars:[{row:12,dir:1,col:'#d9d9e0',route:'EDSA',speed:36},{row:12,dir:-1,col:'#4c8dff',route:'CUBAO',speed:30}]}}
const lPortrait=look=>{const fr=PX.person(look).down[0],c=document.createElement('canvas');c.width=fr.width;c.height=fr.height;c.getContext('2d').drawImage(fr,0,0);c.className='lpv';c.setAttribute('aria-hidden','true');return c};
const lBar=(n,v,col)=>`<div class=lbar><small>${n} ${Math.round(v)}</small><span><i style="width:${clamp(v,0,100)}%;background:${col}"></i></span></div>`;

function lifeView(){const s=S.life;if(s&&s.over&&!s.ack)return lEndScreen();if(s&&!s.over&&V.play)return lPlay();lSetup()}

function lSetup(){const s=S.life,ms=S.ms.life||{},live=s&&!s.over;
 app.innerHTML=`<div class=bar><h2>Life</h2><span class=gold>★ ${sum(Object.values(ms))} / 12</span></div>
<p class=brief>Live from 23 to 60 on a real Filipino salary. <b>Your goal: be financially free as young as you can.</b> Everything you save and invest is your Freedom Fund. You are free when 4% a year of it pays your monthly bills, so work becomes a choice. Free by 45 earns ★★★, by 52 ★★, by 60 ★. The game always shows the age you are on track for, so you see what every choice does.</p>
${live?`<div class=res><p><b>Life in progress:</b> ${LIFE_PEOPLE[s.person].n}, age ${lifeAge(s)}, net worth ${peso(lifeNW(s))}.</p><div class=row><button class=pri data-k=cont>Continue</button></div></div>`:''}
<h3>1. Who are you?</h3><div class=cards>${Object.entries(LIFE_PEOPLE).map(([k,P])=>`<button class=gcard data-k=person data-v=${k} aria-pressed=${LPICK.person===k}><span class=lpw data-p=${k}></span><b>${P.n}, ${P.where}</b><span>${P.d}</span><span class=gold>${stars(ms[k]||0)}</span></button>`).join('')}</div>
<h3>2. Your family</h3><div class=cards>${Object.entries(LIFE_FAM).map(([k,F])=>`<button class=gcard data-k=fam data-v=${k} aria-pressed=${LPICK.fam===k}><b>${F.n}</b><span>${F.d}</span></button>`).join('')}</div>
<button class="pri go" data-k=new>Start at 23<small>${LIFE_PEOPLE[LPICK.person].n} · ${LIFE_FAM[LPICK.fam].n}${live?' · replaces the life in progress':''}</small></button>`;
 app.querySelectorAll('.lpw').forEach(e=>e.append(lPortrait(LIFE_PEOPLE[e.dataset.p].look)));
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='person'||k==='fam'){LPICK[k]=b.dataset.v;snd('tap');lSetup()}
  if(k==='cont')go({v:'life',play:1});
  if(k==='new'){if(live&&!b.dataset.sure){b.dataset.sure=1;b.querySelector('small').textContent='Tap again to replace the life in progress';snd('tap');return}S.life=lifeNew(LPICK.person,LPICK.fam,Date.now()%2147483647);save();go({v:'life',play:1})}}}

function lPlay(){const s=S.life;
 app.innerHTML=`<div class=hud id=lhud></div><div id=coach class=coach hidden></div><div id=lworld></div><div class="row tact"><button class=pri data-k=next>Next month</button><button data-k=run>Play until something happens</button><button data-k=plan>Plan your week</button><button data-k=money>Money</button><button data-k=work>Work</button><button data-k=setup>Change life</button></div>
<div class="row lplaces"><span class=small>Places:</span>${[['gov','Government office'],['training','Training center'],['padala','Remittance'],['fam','Family'],['mall','Mall'],['hospital','Clinic']].map(([k,n])=>`<button data-k=pl data-v=${k}>${n}</button>`).join('')}</div>
<p class=small>Or walk into any building on the map. Home plans your week and ends the month.</p>`;
 makeWorld(lifeMap(s.person),{host:$('#lworld'),player:LIFE_PEOPLE[s.person].look,npcs:L_NPCS,label:'Your neighbourhood. Walk into a building to go in. Home plans your week and ends the month.',onEnter:lEnter});$('#world').classList.add('inset');lCrowd(s);
 lHud();
 app.onclick=e=>{const b=e.target.closest('[data-k]');if(!b||LBUSY)return;const k=b.dataset.k;
  if(k==='coach')COACH?.go(S.life);if(k==='next')lEnd(1);if(k==='run')lEnd(24);if(k==='plan')lPlan().then(n=>{if(n)lEnd(n)});if(k==='money')lMoney();if(k==='work')lWork();if(k==='pl')({gov:lGov,training:lTrain,padala:lPadala,fam:lFamily,mall:lMall,hospital:lClinic})[b.dataset.v]?.();if(k==='setup')go({v:'life'})};
 if(s.ev)later(lEvent,700)}

// Neighbours head to work, the mall and the market; it rains from July to October.
// Coach goals: concrete amounts and star ages. Time goals say how many months at your current saving and have no arrow;
// forecast goals name the best move and point to where you make it.
const lShare=(s,k)=>(s.alloc[k]||0)/(sum(LIFE_INV.map(x=>s.alloc[x]||0))||1);
const lEta=(s,cur,goal,share)=>{if(cur>=goal)return'';if(lifeRoom(s)<=0)return` Right now your bills take all your pay, so nothing goes in. At home, ${s.want>=1000?`cut wants by ${peso(Math.min(2000,s.want))}`:'pick cheaper food or housing'}${!lifeCnt(s,'hustle')&&!s.abroad?' or turn a rest evening into a side hustle':''}.`;const c=Math.min(s.save,lifeRoom(s))*share;if(c<=0)return' You are not saving into it yet: raise "Save and invest" at home.';const n=Math.ceil((goal-cur)/c);return` About ${n} month${n>1?'s':''} at your current saving.`};
const lPct=p=>Math.floor(p*100)+'%';
const lNow=s=>{const p=lifeProj(s);return p.a?`on track to be free at ${p.a}`:`on pace to reach ${lPct(p.pct)} of your Freedom Fund goal by 60`};
const LGO={home:['Plan my week',()=>lPlan().then(n=>{if(n)lEnd(n)})],bank:['Bank',()=>lMoney()],training:['Training center',()=>lTrain()]};
const lTipLine=s=>{const t=lifeTip(s);return t?` Best move: ${t.t}${t.fix?'':t.a<99?`, and you would be free at ${t.a}`:`, which lifts that to ${lPct(t.pct)}`}.`:' Keep going: raises and growth on your fund will move it.'};
const lStarGoal=(n,age)=>({goal:1,t:`Get on track to be free by ${age} (${'★'.repeat(n)})`,d:s=>`Right now you are ${lNow(s)}.${lTipLine(s)}`,done:s=>lifeStarsAt(lifeFree(s))>=n||s.over==='win',skip:s=>lifeAge(s)>=age,prog:n===1?s=>[lifeProj(s).pct,1]:undefined,
 at:s=>lifeTip(s)?.go,btn:s=>lifeTip(s)?LGO[lifeTip(s).go][0]:'',go:s=>LGO[lifeTip(s).go][1]()});
const lFundGoal=(amt,t,why)=>({goal:1,t:`Freedom Fund: ${t}`,d:s=>why+lEta(s,lifeInv(s),amt,1),done:s=>lifeInv(s)>=amt||s.over==='win',prog:s=>[lifeInv(s),amt],end:1});
const LIFE_STEPS=[
 {t:'Plan your week',d:()=>'At home, choose your evenings, your budget and how much to save each month. What you save builds your Freedom Fund.',done:s=>!!s.planned||s.t>0,at:()=>'home',btn:()=>'Plan my week',go:()=>lPlan().then(n=>{if(n)lEnd(n)})},
 {t:'Live your first month',d:()=>'Payday comes in, bills go out, and what you save goes into your Freedom Fund.',done:s=>s.t>0,end:1,btn:()=>'Next month',go:()=>lEnd(1)},
 {goal:1,t:'Starter cushion: ₱10,000',d:s=>`Keep ₱10,000 in the digital bank for small surprises, so they never go on a credit card or a 5-6 loan.${lEta(s,s.hold.dbank||0,1e4,lShare(s,'dbank'))}`,done:s=>(s.hold.dbank||0)>=1e4,skip:s=>s.t>=120,prog:s=>[s.hold.dbank||0,1e4],end:1,at:s=>lifeRoom(s)<=0?'home':null,btn:s=>lifeRoom(s)<=0?'Plan my week':'',go:()=>LGO.home[1]()},
 {goal:1,t:'Emergency fund: one month of costs',d:s=>`Keep ${peso(lifeCost(s))} in the digital bank so a surprise bill never goes on a credit card.${lEta(s,s.hold.dbank||0,lifeCost(s),lShare(s,'dbank'))}`,done:s=>(s.hold.dbank||0)>=lifeCost(s),skip:s=>s.t>=120,prog:s=>[s.hold.dbank||0,lifeCost(s)],end:1,at:s=>lifeRoom(s)<=0?'home':null,btn:s=>lifeRoom(s)<=0?'Plan my week':'',go:()=>LGO.home[1]()},
 lStarGoal(1,60),
 {goal:1,t:'Join Pag-IBIG MP2',d:()=>'A government savings plan that has paid about 7% a year, tax-free, beating inflation. Join at the government office.',done:s=>(s.alloc.mp2||0)>0||(s.hold.mp2||0)>0,at:()=>'gov',btn:()=>'Government office',go:()=>lGov()},
 lFundGoal(1e5,'₱100,000','Your first hundred thousand pesos working for you.'),
 {goal:1,t:'Earn a promotion',d:s=>{const P=LIFE_PEOPLE[s.person],w=s.person==='nurse'?' and a government nurse post opens':'';return(s.sk>=P.sk[1]?`You have the skill. The promotion can come any month while your health and energy stay up${w}.`:`Raise your skill to ${P.sk[1]} with courses at the training center or Study evenings. Then the promotion can come any month while your health and energy stay up${w}.`)+` ${P.titles[1]} pays about ${peso(P.pay[1])} basic.`},done:s=>s.lvl>=1||s.abroad,skip:s=>!LIFE_PEOPLE[s.person].pay,prog:s=>[s.sk,LIFE_PEOPLE[s.person].sk[1]],at:()=>'training',btn:()=>'Training center',go:()=>lTrain()},
 lStarGoal(2,52),
 lFundGoal(5e5,'₱500,000','Half a million: its returns now add up to a real monthly sum.'),
 lFundGoal(1e6,'₱1 million','A million pesos earning for you while you sleep.'),
 lStarGoal(3,45),
 {goal:1,t:'Freedom Fund: a quarter of the way',d:s=>`${pesoK(lifeGoal(s)/4)} of ${pesoK(lifeGoal(s))}. Its returns now pay a quarter of your bills.`,done:s=>lifeInv(s)>=lifeGoal(s)/4||s.over==='win',prog:s=>[lifeInv(s),lifeGoal(s)/4],end:1},
 {goal:1,t:'Freedom Fund: halfway',d:s=>`${pesoK(lifeGoal(s)/2)} of ${pesoK(lifeGoal(s))}. From here, growth on the fund does more of the work than your saving.`,done:s=>lifeInv(s)>=lifeGoal(s)/2||s.over==='win',prog:s=>[lifeInv(s),lifeGoal(s)/2],end:1},
 {goal:1,t:'Freedom Fund: three-quarters',d:s=>`${pesoK(lifeGoal(s)*.75)} of ${pesoK(lifeGoal(s))}. Keep your spending steady: a bigger lifestyle raises the target.`,done:s=>lifeInv(s)>=lifeGoal(s)*.75||s.over==='win',prog:s=>[lifeInv(s),lifeGoal(s)*.75],end:1},
 {goal:1,t:'Financial freedom',d:s=>`Grow your Freedom Fund to ${pesoK(lifeGoal(s))}. Then 4% a year of it pays your bills and work becomes a choice.`,done:s=>s.over==='win',prog:s=>[lifeInv(s),lifeGoal(s)],end:1}];

function lCrowd(s){const w=self.WORLD;if(!w)return;w.crowd(w.map.objs.filter(o=>o.door&&o.id!=='home').map(o=>({id:o.id,w:o.id==='work'||o.id==='mall'?2:1})));w.rain=s.m>=6&&s.m<=9}
function lHud(){lCrowd(S.life);coach(LIFE_STEPS,S.life);const s=S.life;if(!s.yr)s.yr=lYear(s);const el=$('#lhud');if(!el)return;const a=lifeAge(s),inv=lifeInv(s),T=lifeGoal(s),pj=lifeProj(s),fa=pj.a;
 el.innerHTML=`<div class=stat><small>${PH.MONTHS[s.m]} ${PH.year0+Math.floor(s.t/12)}</small><b>Age ${a}</b></div><div class=stat><small>Job</small><b>${esc(lifeTitle(s))}</b></div><div class=stat><small>Cash</small><b id=lcash>${peso(s.cash)}</b></div><div class=stat><small>Net worth</small><b>${pesoK(lifeNW(s))}</b></div>
<div class=ffund><div class=fftop><b>Freedom Fund</b><span>${pesoK(inv)} of ${pesoK(T)}</span></div><span class=ffbar role=img aria-label="${(inv/T*100).toFixed(1)}% of the Freedom Fund"><i style="width:${clamp(inv/T,0,1)*100}%"></i></span>
<p>${fa?`On track to be free at <b>age ${fa}</b> <span class=gold>${'★'.repeat(lifeStarsAt(fa))}</span>`:`<b>Not on track yet</b>: at this pace the fund reaches ${lPct(pj.pct)} of the goal by 60.`}<small>${lifeDues(s)>0?` The goal includes ${peso(lifeDues(s))} a month of loan payments until you pay them off.`:''} · Free by 45 earns ★★★, by 52 ★★, by 60 ★. Free means 4% a year of the fund pays your bills.</small></p></div>
<div class=lbars>${lBar('Energy',s.en,'#4c8dff')}${lBar('Health',s.hl,'#3fae5a')}${lBar('Happiness',s.h,'#ff9f1c')}</div>`}

function lEnter(o,w){const out=()=>w.exit();
 const map={home:()=>lPlan().then(n=>{out();if(n)lEnd(n)}),work:()=>lWork().then(out),bank:()=>lMoney().then(out),gov:()=>lGov().then(out),padala:()=>lPadala().then(out),fam:()=>lFamily().then(out),mall:()=>lMall().then(out),training:()=>lTrain().then(out),hospital:()=>lClinic().then(out)};
 if(map[o.id])return map[o.id]();const f=L_FLAV[o.kind]||['','Closed today.'];w.say(f[0],o.id==='netcafe'?f[1]+` Your skill is ${Math.round(S.life.sk)}.`:f[1]).then(out)}

// Estimated month: take-home, spending, saving
function lEst(s){const p=lifePay(s),take=p.slip.net+p.hust,exp=lifeExp(s),dues=sum(s.debts.map(minDue));return{p,take,exp,dues,left:take-exp-dues-Math.min(s.save,Math.max(0,s.cash+take-exp-dues))}}
// One line: the age this plan makes you free, and what it was before the change.
const lProjTxt=p=>p.a?`free at age ${p.a}`:`${lPct(p.pct)} of the goal by 60`;
const lFreeLine=(s,p0)=>{const p=lifeProj(s);return`With this plan: <b>${lProjTxt(p)}</b> <span class=gold>${'★'.repeat(lifeStarsAt(p.a))}</span>${p0&&lProjTxt(p)!==lProjTxt(p0)?` <small>(was ${lProjTxt(p0)})</small>`:''}${s.save>lifeRoom(s)+250?`<br><small>Your pay covers only ${peso(Math.max(0,lifeRoom(s)))} of saving a month on this budget. To save more, spend less on wants, food or home, or add a side hustle.</small>`:''}`};
const lSum=e=>`<div class=trow><span>Take-home pay and side income</span><span></span><b class=tup>${peso(e.take)}</b></div><div class=trow><span>Spending<small>home, food, transport, wants, padala${e.dues?', loan payments':''}</small></span><span></span><b class=tdn>${peso(-(e.exp+e.dues))}</b></div><div class=trow><span>Left after saving<small>${e.left<0?'Too little: the shortfall comes out of your wallet, then goes on a loan.':'Stays in your wallet.'}</small></span><span></span><b class=${tCls(e.left)}>${peso(e.left)}</b></div>`;
function lPlan(){const s=S.life,P=LIFE_PEOPLE[s.person],keys=Object.keys(LIFE_ACT);s.planned=1;const a0=lifeProj(s);
 const body=()=>{const e=lEst(s),mx=Math.max(5000,Math.ceil(e.take/1000)*1000);return`<small>Home</small><h3>Plan your week</h3><p class=small>Tap an evening or weekend slot to change what you do with it.</p>
<div class=lsch>${s.sched.map((a,i)=>`<button data-k="sl:${i}" style="--c:${LIFE_ACT[a].c}"><small>${LIFE_SLOTS[i]}</small><b>${LIFE_ACT[a].n}</b></button>`).join('')}</div>
<p class=small>${keys.map(k=>`<b>${LIFE_ACT[k].n}</b>: ${LIFE_ACT[k].d}`).join(' · ')}</p>
<h4>Budget</h4><div class=lopt><span>Home</span><span class=stp>${s.home?'<b>Your own home</b>':Object.entries(LIFE_HOUSE).map(([k,H])=>`<button data-k="ho:${k}" aria-pressed=${s.house===k}>${H.n} ${pesoK(H.c*P.cm*(s.cpi||1))}</button>`).join('')}</span></div>
<div class=lopt><span>Food</span><span class=stp>${Object.entries(LIFE_FOOD).map(([k,F])=>`<button data-k="fo:${k}" aria-pressed=${s.food===k}>${F.n} ${pesoK(F.c*P.cm*(s.cpi||1))}</button>`).join('')}</span></div>
<label class=tlab><span>Wants: shopping, gimmicks, treats: <b id=lwv>${peso(s.want)}</b> a month</span><input type=range min=0 max=30000 step=500 value=${s.want} data-k=want></label>
<label class=tlab><span>Save and invest each month: <b id=lsv>${peso(s.save)}</b></span><input type=range min=0 max=${mx} step=500 value=${Math.min(s.save,mx)} data-k=save></label>
<div id=lsum>${lSum(e)}</div><p id=lfree class=lfree>${lFreeLine(s,a0)}</p><div class=row><button class=pri data-k=one>Sleep: end the month</button><button data-k=run>Play until something happens</button></div>`};
 return tSheet(body,(k,b,rr,close)=>{if(k==='input'){s[b.dataset.k]=+b.value;$(b.dataset.k==='want'?'#lwv':'#lsv').textContent=peso(+b.value);$('#lsum').innerHTML=lSum(lEst(s));$('#lfree').innerHTML=lFreeLine(s,a0);save();lHud();return}
  if(k==='one')return close(1);if(k==='run')return close(24);
  const[t,v]=k.split(':');if(t==='sl'){const i=+v;s.sched[i]=keys[(keys.indexOf(s.sched[i])+1)%keys.length]}if(t==='ho')s.house=v;if(t==='fo')s.food=v;snd('tap');save();rr();lHud()})}

function lWork(){const s=S.life,P=LIFE_PEOPLE[s.person];let msg='';
 const body=()=>{const p=lifePay(s),sl=p.slip,gov=P.job==='gov';return`<small>Work</small><h3>${esc(lifeTitle(s))}</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}<p>Skill ${Math.round(s.sk)}${P.sk&&s.lvl<P.sk.length-1&&!s.abroad?` · next promotion needs skill ${P.sk[s.lvl+1]}${s.person==='nurse'?' and a government vacancy':''}`:''}</p>
<h4>This month’s payslip</h4><div class=trow><span>Gross pay${p.days?`<small>${p.days.toFixed(1)} days riding</small>`:''}</span><span></span><b>${peso(sl.gross)}</b></div>
<div class=trow><span>${gov?'GSIS':'SSS'}</span><span></span><b class=tdn>${peso(-sl.ss)}</b></div><div class=trow><span>PhilHealth</span><span></span><b class=tdn>${peso(-sl.ph)}</b></div><div class=trow><span>Pag-IBIG</span><span></span><b class=tdn>${peso(-sl.pi)}</b></div><div class=trow><span>Income tax</span><span></span><b class=tdn>${peso(-sl.tax)}</b></div>
<div class="trow tot"><span>Take-home</span><span></span><b class=tup>${peso(sl.net)}</b></div>${p.hust?`<div class=trow><span>Side hustle</span><span></span><b class=tup>${peso(p.hust)}</b></div>`:''}
<p class=small>${s.abroad?'Working abroad: no Philippine income tax; SSS, PhilHealth and Pag-IBIG are voluntary.':P.job==='self'?'Self-employed: you pay the full SSS and PhilHealth yourself, plus 8% tax on income over ₱250,000 a year.':`The 13th month pay comes in December${gov?', the mid-year bonus in May':''}; up to ₱90,000 a year of it is tax-free.`}</p>
<div class=row>${P.pay&&!s.abroad?'<button data-k=raise>Ask for a raise</button>':''}${s.person==='nurse'?(s.abroad?'<button data-k=home>Come home for good</button>':'<button data-k=abroad>Apply abroad (₱80,000)</button>'):''}${P.job==='self'?`<button data-k=vol aria-pressed=${!!s.vol}>Voluntary SSS and PhilHealth: ${s.vol?'on':'off'}</button>`:''}</div>`};
 return tSheet(body,(k,b,rr)=>{if(k==='raise')msg=lifeRaise(s);if(k==='abroad')msg=lifeAbroad(s)||'You passed and flew out. The pay is big; so are the costs, and you miss home.';if(k==='home')msg=lifeComeHome(s)||'Welcome home!';if(k==='vol'){s.vol=s.vol?0:1;msg=s.vol?'You pay SSS and PhilHealth again: covered for sickness, maternity and retirement.':'No contributions: more cash now, but no coverage.'}
  snd('tap');save();rr();lHud()})}

function lMoney(){const s=S.life;let msg='';
 const body=()=>{const tot=sum(LIFE_INV.map(k=>s.alloc[k]||0))||1;return`<small>Bank</small><h3>Savings and debts</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}<p>Cash ${peso(s.cash)} · you save ${peso(s.save)} a month (change it at home), split like this:</p><p class=lfree>${lFreeLine(s,null).replace('With this plan','With this split')}</p>
${LIFE_INV.map(k=>{const A=ASSET[k],p=Math.round((s.alloc[k]||0)/tot*100);return`<div class=trow><span>${A.n}<small>${A.d}</small></span><span><b>${peso(s.hold[k])}</b><small>${p}% of new savings</small></span><span class=stp><button data-k="a-:${k}" aria-label="Less to ${A.n}">−</button><button data-k="a+:${k}" aria-label="More to ${A.n}">+</button><button data-k="sell:${k}" ${s.hold[k]<1?'disabled':''}>Sell ₱10k</button></span></div>`}).join('')}
<h4>Debts</h4>${s.debts.length?s.debts.map(d=>`<div class=trow><span>${esc(d.n)}<small>${(d.mo*100).toFixed(1)}% a month${d.left?` · ${d.left} payments left`:''}${d.coll?' · in collections':''}</small></span><span>${peso(d.bal)}<small>pays ${peso(minDue(d))} a month</small></span><span class=stp><button data-k="p:${d.id}:10000" ${s.cash<1?'disabled':''}>Pay ₱10k</button><button data-k="p:${d.id}:all" ${s.cash<1?'disabled':''}>Pay all</button></span></div>`).join(''):'<p class=small>No debts.</p>'}
<h4>Borrow</h4><div class=row><button data-k=bank>Bank personal loan (${pesoK(3*lifeBasic(s))}, 1.25% a month add-on)</button></div><p class=small>Shortfalls are covered automatically: a credit card if you have one, otherwise an online lending app at 15% a month.</p>`};
 return tSheet(body,(k,b,rr)=>{const[a,x,y]=k.split(':');
  if(a==='a+'||a==='a-')s.alloc[x]=clamp((s.alloc[x]||0)+(a==='a+'?10:-10),0,100);
  if(a==='sell'){const v=Math.min(10000,s.hold[x]);msg=lifeSell(s,x,10000)||`Sold ${peso(v)} into cash.`}
  if(a==='p'){const d=s.debts.find(d=>d.id===+x);if(d)msg=`Paid ${peso(payDebt(s,d,y==='all'?d.bal:+y))}.`}
  if(a==='bank')msg=lifeLoan(s,'bank')||'Loan approved. The cash is in your wallet.';snd('tap');save();rr();lHud()})}

function lGov(){const s=S.life,P=LIFE_PEOPLE[s.person];let msg='';
 return tSheet(()=>`<small>Government office</small><h3>SSS, GSIS and Pag-IBIG</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}
<div class=trow><span>Pag-IBIG MP2<small>About 7% a year, tax-free, locked for 5 years. Join here; change how much goes in at the bank.</small></span><span>${peso(s.hold.mp2)}</span>${(s.alloc.mp2||0)>0?'<span class=small>Joined</span>':'<button data-k=mp2>Join MP2</button>'}</div>
<div class=trow><span>${P.job==='gov'?'GSIS':'SSS'} salary loan<small>About 10% a year, up to 2 months of pay, paid over 2 years.</small></span><span></span><button data-k=sss>Apply</button></div>
<div class=trow><span>Pag-IBIG housing loan<small>A ${pesoK(priced(s,2400000)*P.cm)} home: 10% down plus about 5% fees, the rest at 5.75% for 25 years. No more rent.</small></span><span></span><button data-k=house ${s.home?'disabled':''}>${s.home?'You own a home':'Buy a home'}</button></div>`,
  (k,b,rr)=>{if(k==='mp2'){s.alloc.mp2=30;if((s.alloc.dbank||0)>=60)s.alloc.dbank-=30;msg='You joined MP2. Part of what you save each month now goes there; change the split at the bank.'}if(k==='sss')msg=lifeLoan(s,'sss')||'Approved. The cash is in your wallet; payments come out monthly.';if(k==='house')msg=lifeBuyHome(s)||'Congratulations, you own a home!';snd('tap');save();rr();lHud()})}

function lPadala(){const s=S.life,F=LIFE_FAM[s.fam];let msg='';
 return tSheet(()=>`<small>Remittance center</small><h3>Padala</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}<p>You send ${peso(F.pad*(s.cpi||1))} home every month${F.tuition?', plus tuition every June':''}.</p><div class=row><button data-k=extra>Send an extra ₱5,000 this month</button></div><p class=small>Compare fees: e-wallets and banks often charge less than the counter.</p>`,
  (k,b,rr)=>{if(k==='extra'){msg='Your family is grateful.'+spend(s,5000);mood(s,3)}save();rr();lHud()})}

function lFamily(){const s=S.life;let msg='';
 return tSheet(()=>`<small>Family house</small><h3>Big life choices</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}
<div class=trow><span>Get married<small>A civil wedding costs about ${peso(priced(s,30000))}; a church wedding with reception about ${peso(priced(s,350000))}. Married life adds about ₱8,000 a month.</small></span><span></span><span class=stp><button data-k=civil ${s.mar?'disabled':''}>Civil</button><button data-k=church ${s.mar?'disabled':''}>Church</button></span></div>
<div class=trow><span>Have a baby<small>About ${peso(priced(s,45000))} for the birth with PhilHealth, then about ₱9,000 a month. You will sleep less.</small></span><span>${s.kids} so far</span><button data-k=kid ${!s.mar||s.kids>=3?'disabled':''}>Have a baby</button></div>`,
  (k,b,rr)=>{if(k==='civil'||k==='church')msg=lifeMarry(s,k==='church')||'Congratulations!';if(k==='kid')msg=lifeChild(s)||'It’s a baby!';snd('good');save();rr();lHud()})}

function lMall(){const s=S.life;let msg='';const items=[['phone','New phone on 0% installment',55000,'inst0'],['tv','Smart TV on installment',30000,'inst'],['moto','Motorcycle on a loan',84000,'moto']];
 return tSheet(()=>`<small>Mall</small><h3>Big purchases</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}${items.map(([k,n,c,l])=>`<div class=trow><span>${n}<small>${LOANS[l].d}</small></span><span>${peso(priced(s,c))}</span>${s.debts.some(d=>d.item===k)?'<button disabled>Paying it off</button>':`<button data-k=${k}>Buy</button>`}</div>`).join('')}<p class=small>Installments feel cheap per month, but each one is a debt you carry for a year or more.</p>`,
  (k,b,rr)=>{const it=items.find(i=>i[0]===k);if(it&&!s.debts.some(d=>d.item===k)){const d=addLoan(s,it[3],priced(s,it[2]),{noCash:1});d.item=k;mood(s,4);msg=`Bought: ${it[1].toLowerCase()}. You now pay ${peso(minDue(d))} a month.`}snd('tap');save();rr();lHud()})}

function lTrain(){const s=S.life;let msg='';
 return tSheet(()=>`<small>Training center</small><h3>Study</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}<p>Skill ${Math.round(s.sk)}. Study evenings in your weekly plan raise it slowly; courses raise it at once.</p>${Object.entries(LIFE_COURSE).map(([k,C])=>`<div class=trow><span>${C.n}<small>${C.d}</small></span><span>${peso(priced(s,C.c))}</span><button data-k=${k} ${s.cash<priced(s,C.c)?'disabled':''}>Enroll</button></div>`).join('')}`,
  (k,b,rr)=>{msg=lifeCourse(s,k)||`Done! Skill is now ${Math.round(s.sk)}.`;snd('tap');save();rr();lHud()})}

function lClinic(){const s=S.life,own=LIFE_PEOPLE[s.person].hmo;let msg='';
 return tSheet(()=>`<small>Hospital</small><h3>Health and insurance</h3>${msg?`<p class=tmsg>${esc(msg)}</p>`:''}<p>Health ${Math.round(s.hl)}.</p>
<div class=trow><span>Check-up<small>Catch problems early. Health +6.</small></span><span>${peso(priced(s,1500))}</span><button data-k=check>Book</button></div>
<div class=trow><span>HMO card<small>${own?'Your employer provides one.':'₱1,800 a month; covers most hospital bills after PhilHealth.'}</small></span><span></span><button data-k=hmo aria-pressed=${!!s.hmo} ${own?'disabled':''}>${s.hmo?'On':'Off'}</button></div>
<div class=trow><span>Term life insurance<small>₱900 a month. Pays your family if something happens to you.</small></span><span></span><button data-k=life aria-pressed=${!!s.life}>${s.life?'On':'Off'}</button></div>`,
  (k,b,rr)=>{if(k==='check'){msg='All clear.'+spend(s,priced(s,1500));s.hl=Math.min(100,s.hl+6)}if(k==='hmo')s.hmo=s.hmo?0:1;if(k==='life')s.life=s.life?0:1;snd('tap');save();rr();lHud()})}

async function lEnd(n){const s=S.life,w=self.WORLD;if(LBUSY||!s||s.over)return;if(s.ev)return lEvent();LBUSY=1;const reps=[],c0=s.cash;
 for(let i=0;i<n;i++){const r=lifeMonth(s);if(!r)break;reps.push(r);if(s.ev||s.over||r.newMiss||r.notes.some(x=>/Milestone|Promoted|took back|foreclosed/.test(x)))break}
 save();lHud();const r=reps.at(-1);if(r&&w){const v=r.pay.slip.net+r.pay.bonus+r.pay.hust-r.exp;await playTurn(w,{cash:'#lcash',c0,c1:s.cash,banner:k=>reps.length>1?MON3(reps[Math.min(reps.length-1,Math.floor(k*reps.length))].m):`${MON3(r.m)} DAY ${1+Math.floor(k*29)}`,pops:[{x:w.p.x,y:w.p.y-1,text:pesoK(v),col:v<0?'#ff8a8a':'#7dff9a',snd:v<0?'bad':'pay'}]});if(self.WORLD!==w)return}
 if(r)await lReport(reps);if(self.WORLD!==w)return;if(s.ev&&!s.over)await lEvent();LBUSY=0;if(s.over)go({v:'life'})}
const lYear=s=>{const p=lifeProj(s);return{y:Math.floor(s.t/12),fund:lifeInv(s),a:p.a,pct:p.pct}};
function lReport(reps){const s=S.life,r=reps.at(-1),bd=(()=>{if(!s.yr){s.yr=lYear(s);return null}const n=lYear(s);if(n.y<=s.yr.y)return null;const o=s.yr;s.yr=n;save();if(n.a&&(!o.a||n.a<o.a)||!n.a&&!o.a&&n.pct>o.pct)later(burst,300);return{o,n}})(),sl=r.pay.slip,row=(a,b,v,c)=>`<div class=trow><span>${a}${b?`<small>${b}</small>`:''}</span><span></span><b class=${c||tCls(v)}>${peso(v)}</b></div>`,ret=sum(Object.values(r.ret));
 return tSheet(()=>`<small>${PH.MONTHS[r.m]} ${PH.year0+Math.floor(r.t/12)} · age ${23+Math.floor(r.t/12)}</small><h3>Month report</h3>${bd?`<div class=bday><b>Happy New Year! You turn ${23+bd.n.y}.</b><span>This year your Freedom Fund went from ${pesoK(bd.o.fund)} to ${pesoK(bd.n.fund)}, and your forecast from ${lProjTxt(bd.o)} to ${lProjTxt(bd.n)}.${bd.n.a&&(!bd.o.a||bd.n.a<bd.o.a)||!bd.n.a&&!bd.o.a&&bd.n.pct>bd.o.pct?' A good year.':lTipLine(s)}</span></div>`:''}${(()=>{const v=sl.net+r.pay.bonus+r.pay.hust-r.exp-r.debt.paid,h=s.hist,d=h.length>1?h.at(-1).nw-h.at(-2).nw:0;return`<div class=hl><span>${v>=0?'Left over after spending and loans':'Short this month'}</span><b class=${tCls(v)}>${signed(v)}</b><small>${(()=>{const f=lifeFree(s);return f?`On track to be free at ${f}. `:`On pace for ${lPct(lifeProj(s).pct)} of the goal by 60. `})()}${r.saved?`You put ${peso(r.saved)} into savings. `:''}Net worth ${pesoK(lifeNW(s))}${h.length>1?`, ${d>=0?'up':'down'} ${pesoK(Math.abs(d))}`:''} · passive income ${peso(lifePassive(s))} a month</small></div>`})()}${reps.length>1?`<p class=small>${reps.length} months passed. This is the last one.</p>`:''}
${row('Take-home pay',`gross ${peso(sl.gross)}, deductions ${peso(sl.gross-sl.net)}`,sl.net)}${r.pay.bonus?row(r.m===11?'13th month pay':'Mid-year bonus','',r.pay.bonus):''}${r.pay.hust?row('Side hustle','',r.pay.hust):''}
${row('Spending','',-r.exp)}${r.debt.paid?row('Loan payments',`interest ${peso(r.debt.interest)}`,-r.debt.paid):''}${row('Saved and invested','',r.saved,'gold')}${row('Investment gains or losses','',ret)}
${r.notes.length?`<ul class=notes>${r.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}
<p><b>Passive income ${peso(r.pas)} of ${peso(lifeGoal(s)/300)} a month needed to be free</b> · net worth ${peso(lifeNW(s))}</p>`)}

async function lEvent(){const s=S.life,w=self.WORLD,e=lifeEvent(s);if(!e||!w)return;LBUSY=1;const os=e.opts(s),who=L_WHO[e.who]||'Someone',sp=['nature','phone'].includes(e.who)?null:tSpot(w);
 if(sp){w.addNpc({id:'ev',name:who,x:sp[0],y:sp[1],look:tEvLook(e.who)});await w.approach('ev')}
 const ord=os.map((_,i)=>i).sort(()=>Math.random()-.5),k=await w.say(who,e.text(s),ord.map(i=>os[i].l));const msg=lifeChoose(s,ord[k]);w.removeNpc('ev');save();lHud();
 await w.say('',`${msg} ${e.lesson?'Lesson: '+e.lesson:''}`.trim());LBUSY=0}

function lChart(s){const h=s.hist,n=h.length;if(n<2)return'';const v=h.flatMap(x=>[x.pas,x.need]),hi=Math.max(...v),W=600,H=210,X=i=>24+i*(W-48)/(n-1),Y=x=>H-20-x/(hi||1)*(H-44),pl=k=>h.map((x,i)=>X(i).toFixed(1)+','+Y(x[k]).toFixed(1)).join(' ');
 return`<svg viewBox="0 0 ${W} ${H}" class=tch role=img aria-label="Passive income against monthly needs over your life"><line x1=24 x2=${W-24} y1=${Y(0)} y2=${Y(0)} class=tz /><polyline points="${pl('need')}" class=tl1 /><polyline points="${pl('pas')}" class=tl2 /></svg><p class=small>Thin line: what you need each month. Thick line: passive income.</p>`}
function lEndScreen(){const s=S.life,P=LIFE_PEOPLE[s.person],win=s.over==='win',a=win?23+Math.floor((s.win-1)/12):60,B=s.badges;
 if(!s.rec){s.rec=1;S.ms.life=S.ms.life||{};if(s.stars>(S.ms.life[s.person]||0))S.ms.life[s.person]=s.stars;save();hdr()}
 const names={ef:'6-month emergency fund',debt:'Debt-free',mp2:'MP2 matured',m1:'First million',home:'Own home'};
 app.innerHTML=`<div class="res${win?' win':''}"><small>${P.n} · ${LIFE_FAM[s.fam].n}</small><div class=big>${win?popStars(s.stars):'No stars this time'}</div><h2>${win?`Financially free at ${a}!`:'You reached 60'}</h2>
<p>${win?`Your investments now earn ${peso(lifePassive(s))} a month at 4% a year, enough for your ${peso(lifeCost(s))} of monthly costs. Work is now a choice.`:`At 60 your investments earn ${peso(lifePassive(s))} a month, short of the ${peso(lifeCost(s))} you spend. Your SSS or GSIS pension will help, but freedom came too late.`}</p>
<p><b>Milestones:</b> ${Object.keys(names).map(k=>B[k]?`✓ ${names[k]} (age ${23+Math.floor((B[k]-1)/12)})`:`<span class=small>✗ ${names[k]}</span>`).join(' · ')}</p>${lChart(s)}
<div class=row><button class=pri data-k=again>Play again</button><button data-a=hub>Back to town</button></div></div>`;
 if(win){burst();starSnd(s.stars)}else snd('bad');
 app.onclick=e=>{if(e.target.closest('[data-k=again]')){s.ack=1;save();go({v:'life'})}}}
