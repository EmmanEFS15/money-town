/* Money Town: Philippine economy (pure logic, no DOM). Loaded first; shared by every mode and by check.js. */
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const gauss=r=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*r())};
const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hashStr=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
const sum=a=>a.reduce((s,x)=>s+x,0);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const peso=(v,d=0)=>(v<-.005?'−':'')+'₱'+(d?Math.abs(v).toFixed(d):String(Math.round(Math.abs(v)))).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const pesoK=v=>{const a=Math.abs(v),s=v<-.5?'−':'',f=(x,u)=>s+'₱'+String(+x.toFixed(x<10?2:x<100?1:0))+u;return a>=1e9?f(a/1e9,'B'):a>=1e6?f(a/1e6,'M'):a>=1e4?f(a/1e3,'k'):peso(v)};
const money=peso;

/* ---------- run randomness: state lives in s.seed so saves replay exactly ---------- */
const rnd=s=>{s.seed=(s.seed+0x6D2B79F5)|0;let t=Math.imul(s.seed^s.seed>>>15,1|s.seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rgauss=s=>{let u=0;while(!u)u=rnd(s);return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd(s))};
const rpick=(s,a)=>a[Math.floor(rnd(s)*a.length)];

/* ---------- December 2026 figures (see docs/…-design.md) ---------- */
const PH={wage:{ncr:755,prov:560,cebu:540,davao:530},infl0:.07,inflMean:.035,tax13:90000,year0:2027,
 MONTHS:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']};

// Contributions, monthly. private: SSS 5% of MSC (₱5k–₱35k), PhilHealth 2.5% (₱10k–₱100k), Pag-IBIG 2% of up to ₱10k.
// gov: GSIS 9% of basic. self: full SSS 15% and PhilHealth 5%.
function contrib(gross,kind){
 const ph=clamp(gross,10000,100000)*(kind==='self'?.05:.025),pi=Math.min(gross,10000)*.02;
 if(kind==='gov')return{ss:+(gross*.09).toFixed(2),ph:+ph.toFixed(2),pi};
 const msc=clamp(Math.round(gross/500)*500,5000,35000);
 return{ss:msc*(kind==='self'?.15:.05),ph:+ph.toFixed(2),pi}}
// TRAIN law income tax table, 2023 onward (annual taxable income)
function taxAnnual(x){const B=[[8e6,2202500,.35],[2e6,402500,.30],[8e5,102500,.25],[4e5,22500,.20],[25e4,0,.15]];for(const[a,b,r]of B)if(x>a)return b+(x-a)*r;return 0}
// Monthly payslip. allow = taxable allowances outside the contribution base (e.g. PERA). Self-employed use the 8% option on gross over ₱250k.
function payslip(basic,kind,allow=0){const c=contrib(basic,kind),g=basic+allow;
 const tax=kind==='self'?Math.max(0,g*12-250000)*.08/12:taxAnnual(Math.max(0,g-c.ss-c.ph-c.pi)*12)/12;
 return{gross:g,ss:c.ss,ph:c.ph,pi:c.pi,tax:+tax.toFixed(2),net:+(g-c.ss-c.ph-c.pi-tax).toFixed(2)}}

/* ---------- where savings go ---------- */
const ASSETS=[
 {id:'cash',n:'Cash and e-wallet',d:'Earns nothing and is easy to spend.',mean:0,sd:0,c:'#9aa3b5'},
 {id:'bank',n:'Big-bank savings',d:'About 0.25% a year, minus 20% tax.',mean:.0025,sd:0,tax:.2,c:'#8a93b8'},
 {id:'dbank',n:'Digital bank',d:'About 4% a year, minus 20% tax. Insured up to ₱500k.',mean:.04,sd:0,tax:.2,c:'#4c8dff'},
 {id:'mp2',n:'Pag-IBIG MP2',d:'About 7% a year, tax-free. Locked for 5 years.',mean:.07,sd:.004,lock:60,c:'#1b9e8f'},
 {id:'rtb',n:'Treasury bonds (RTB)',d:'About 6% a year, minus 20% tax. Backed by the government.',mean:.06,sd:0,tax:.2,c:'#2a6fb0'},
 {id:'psei',n:'PSEi index fund',d:'Philippine stocks. Bumpy; the index is lower now than 10 years ago.',mean:.06,sd:.20,fee:.01,c:'#3fae5a'},
 {id:'global',n:'Global index fund',d:'Thousands of companies worldwide, plus peso swings.',mean:.095,sd:.16,fee:.015,c:'#2f8a47'},
 {id:'stock',n:'One stock',d:'A single company. Can double or crash.',mean:.06,sd:.35,c:'#ff9f1c'},
 {id:'crypto',n:'Crypto',d:'Wild swings with no earnings behind it.',mean:.03,sd:.75,c:'#ff5d5d'}];
const ASSET=Object.fromEntries(ASSETS.map(a=>[a.id,a]));
// One month of returns, after fees and tax. Lognormal, correlated through a PH factor, with rare -15% market jumps.
function mktMonth(s){const zm=rgauss(s),zs=rgauss(s),zg=rgauss(s),zc=rgauss(s),zp=rgauss(s),jump=rnd(s)<.01,out={};
 for(const a of ASSETS){let r;
  if(!a.sd)r=((1+a.mean)**(1/12)-1)*(1-(a.tax||0));
  else{const sm=a.sd/Math.sqrt(12),z={psei:zm,stock:.6*zm+.8*zs,global:.3*zm+.954*zg,crypto:.2*zg+.98*zc,mp2:zp}[a.id],eq=a.id==='psei'||a.id==='stock';
   const mu=Math.log(1+a.mean)/12-sm*sm/2+(eq?-Math.log(1-.15*.01):0);r=Math.exp(mu+sm*z)*(eq&&jump?.85:1)-1;r=(1+r)*(1-(a.fee||0)/12)-1}
  out[a.id]=r}
 return out}
// Inflation: starts near 7% (2026 oil shock) and drifts toward 3.5%, with rare shocks
function cpiStep(s){if(s.infl==null)s.infl=PH.infl0;s.cpi=s.cpi||1;
 s.infl=clamp(s.infl+(PH.inflMean-s.infl)*.03+.0025*rgauss(s)+(rnd(s)<.004?.02:0),-.01,.12);s.cpi*=1+s.infl/12;return s.infl}
const priced=(s,x)=>Math.round(x*(s.cpi||1)/100)*100;

/* ---------- debts ---------- */
const amort=(P,r,n)=>r?P*r/(1-(1+r)**-n):P/n;
function effRate(P,pay,n){let lo=0,hi=1;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(amort(P,m,n)>pay)hi=m;else lo=m}return(lo+hi)/2}
// mo = monthly rate; addon = flat add-on rate per month (BSP caps card installments at 1.5%); apr = yearly rate
const LOANS={
 card:{n:'Credit card',mo:.03,d:'3% a month (BSP cap). Minimum payment is 3% or ₱500.'},
 inst:{n:'Card installment',addon:.015,term:12,d:'1.5% a month add-on, fixed payments.'},
 inst0:{n:'0% installment',addon:0,term:12,d:'No interest if every payment is on time.'},
 sss:{n:'SSS salary loan',apr:.10,term:24,d:'10% a year, paid through payroll over 2 years.'},
 bank:{n:'Bank personal loan',addon:.0125,term:36,d:'About 1.25% a month add-on.'},
 app:{n:'Online lending app',mo:.15,term:3,d:'About 15% a month plus fees. Collectors harass.'},
 fivesix:{n:'5-6 lender',addon:.10,term:2,d:'Borrow 5, pay 6: 20% for two months.'},
 micro:{n:'Microfinance loan',mo:.025,term:12,d:'2.5% a month.'},
 sme:{n:'Bank business loan',apr:.09,term:60,d:'9% a year. Needs land as collateral.'},
 pagibig:{n:'Pag-IBIG housing loan',apr:.0575,term:300,d:'5.75% a year, up to 30 years.'},
 kin:{n:'Utang to relatives',mo:0,d:'No interest, but it strains the family.'},
 car:{n:'Car loan',addon:.008,term:60,d:'About 0.8% a month add-on.'},
 moto:{n:'Motorcycle loan',addon:.02,term:36,d:'About 2% a month add-on.'}};
function addLoan(s,kind,amt,o={}){const L=LOANS[kind],n=o.term||L.term||0;let mo,pay;
 if(L.addon!=null){pay=amt*(1+L.addon*n)/n;mo=L.addon?effRate(amt,pay,n):0}
 else if(L.apr!=null){mo=(o.apr??L.apr)/12;pay=amort(amt,mo,n)}
 else{mo=L.mo;pay=n?amort(amt,mo,n):0}
 s.nid=(s.nid||0)+1;const d={id:s.nid,k:kind,n:o.n||L.n,bal:amt,mo,pay,left:n,miss:0};if(kind==='app')d.max=amt*2;if(o.noCash)d.fresh=1;s.debts.push(d);if(!o.noCash)s.cash+=amt;return d}
const minDue=d=>d.k==='card'?Math.min(d.bal,Math.max(500,d.bal*.03)):d.left<=0&&d.pay?d.bal:Math.min(d.bal,d.pay);
// One month on every debt: interest, then the required payment from cash; a short payment adds a late fee.
function debtMonth(s){let interest=0,paid=0,missed=0;const repo=[];
 for(const d of s.debts){if(d.fresh){d.fresh=0;continue}const it=d.bal*d.mo;d.bal+=it;interest+=it;const due=minDue(d),p=Math.min(due,Math.max(0,s.cash));
  s.cash-=p;d.bal-=p;paid+=p;if(p<due-.5){missed++;d.miss++;if(!d.coll)d.bal+=d.k==='card'?1500:Math.max(300,.05*(d.pay||due))}else d.miss=0;if(d.left>0)d.left--;
  if(d.max!=null){d.paid=(d.paid||0)+p;d.bal=Math.min(d.bal,Math.max(0,d.max-d.paid))}
  // 4 missed payments on a secured loan: the lender takes the motorcycle, car or house. 6 on anything else: it goes to collections and stops growing.
  if(d.miss>=4&&['moto','car','pagibig'].includes(d.k)){d.gone=1;repo.push(d.k)}else if(d.miss>=6&&!d.coll){d.mo=0;d.pay=0;d.left=0;d.coll=1}}
 s.debts=s.debts.filter(d=>d.bal>=1&&!d.gone);return{interest,paid,missed,repo}}
function payDebt(s,d,amt){const p=Math.max(0,Math.min(amt,s.cash,d.bal));s.cash-=p;d.bal-=p;s.debts=s.debts.filter(x=>x.bal>=1);return p}
const debtSum=s=>sum(s.debts.map(d=>d.bal));

/* ---------- shared effects ---------- */
// Spend from cash; a shortfall goes on the credit card, or to an online lending app if there is no card.
function spend(s,amt){amt=Math.max(0,amt);if(s.cash>=amt){s.cash-=amt;return''}let short=amt-s.cash,note='';s.cash=0;
 const ef=s.hold?.dbank||0;if(ef>=1){const u=Math.min(short,ef);s.hold.dbank-=u;short-=u;note=` ${peso(u)} came out of your emergency fund.`;if(short<1)return note}
 const card=s.debts.find(d=>d.k==='card');if(card){card.bal+=short;return note+` ${peso(short)} went on your credit card at 3% a month.`}
 const app=s.debts.find(d=>d.k==='app');if(!app){addLoan(s,'app',short,{noCash:1});return note+` You were short, so ${peso(short)} came from an online lending app at 15% a month.`}
 if(app.bal<priced(s,60000)){app.bal+=short;app.max+=short*2;return note+` You were short, so you borrowed ${peso(short)} more from the lending app.`}
 const kin=s.debts.find(d=>d.k==='kin')||addLoan(s,'kin',0,{noCash:1});kin.bal+=short;mood(s,-3);return note+` The lending apps turned you down, so you borrowed ${peso(short)} from relatives.`}
const mood=(s,d)=>{s.h=clamp(Math.round((s.h??60)+d),0,100)};

/* ---------- shared events (Life and Tycoon) ---------- */
const SHARED_EV=[
 {id:'typhoon',t:'Bagyo!',who:'nature',modes:['life'],w:1.2,when:s=>s.m>=6&&s.m<=10,
  text:s=>`A strong typhoon floods your street. The ref and your mattress are ruined; repairs and replacements cost about ${peso(priced(s,14000))}.`,
  opts:s=>{const a=priced(s,14000);return[
   {l:`Pay from savings (${peso(a)})`,good:1,fx:s=>`You replaced everything within the week.`+spend(s,a)},
   {l:'Borrow from a 5-6 lender',fx:s=>{addLoan(s,'fivesix',a,{noCash:1});return`You got the cash fast, and now owe ${peso(a*1.2)} within two months.`}},
   {l:'Make do without for now',fx:s=>{mood(s,-8);return'You sleep on a wet floor mat for weeks. Happiness drops.'}}]},
  lesson:'Typhoons come every year. An emergency fund of 3 to 6 months of expenses turns a disaster into an inconvenience.'},
 {id:'hospital',t:'Confined with dengue',who:'doctor',modes:['life'],w:s=>.8*clamp((100-(s.hl??60))/40,.4,2),
  text:s=>`Five days in the hospital. The bill is ${peso(priced(s,65000))}. PhilHealth covers part of it${s.hmo?', and your HMO covers most of the rest':''}.`,
  opts:s=>{const bill=priced(s,65000),cov=s.noPhil?0:Math.min(bill,priced(s,19500)),rest=(bill-cov)*(s.hmo?.15:1);return[
   {l:`Pay the balance (${peso(rest)})`,good:1,fx:s=>{mood(s,-4);return`PhilHealth paid ${peso(cov)}. You paid ${peso(rest)}.`+spend(s,rest)}},
   {l:'Borrow from an online lending app',fx:s=>{addLoan(s,'app',rest,{noCash:1});mood(s,-6);return`You owe ${peso(rest)} at 15% a month, and the collectors call daily.`}}]},
  lesson:'PhilHealth only pays part of a hospital bill. An emergency fund plus an HMO or health insurance keeps one illness from becoming years of debt.'},
 {id:'utang',t:'Tita Baby needs help',who:'tita',w:1.2,
  text:s=>`Tita Baby asks to borrow ${peso(priced(s,15000))} for her son's tuition. "Babayaran ko agad," she says: she'll pay it back soon.`,
  opts:s=>{const a=priced(s,15000),g=priced(s,3000);return[
   {l:`Lend ${peso(a)}`,fx:s=>{const back=rnd(s)<.3?a:rnd(s)<.5?Math.round(a*.3):0;s.cash+=back;return`(Six months later) She paid back ${peso(back)}.`+spend(s,a)}},
   {l:`Give ${peso(g)} as help, no need to pay back`,good:1,fx:s=>{mood(s,2);return`She is grateful, and nobody keeps a list.`+spend(s,g)}},
   {l:'Say no politely',good:1,fx:s=>{mood(s,-3);return'Awkward at the next family gathering, but your budget is safe.'}}]},
  lesson:'Lend only what you could afford to give away. Utang with relatives often goes unpaid, and chasing it strains the family.'},
 {id:'ninong',t:'Be our ninong?',who:'friend',w:.8,
  text:s=>`A friend asks you to be a ninong or ninang at their baby's binyag. Everyone expects a gift.`,
  opts:s=>{const a=priced(s,1500),b=priced(s,8000);return[
   {l:`Give a ${peso(a)} gift`,good:1,fx:s=>{mood(s,2);return'A thoughtful gift. The parents are happy.'+spend(s,a)}},
   {l:`Give ${peso(b)} to look generous`,fx:s=>{mood(s,3);return'Everyone is impressed for a day.'+spend(s,b)}}]},
  lesson:'Generosity is good when it fits your budget. Set a gift amount for the year and stick to it.'},
 {id:'xmas',t:'Pasko na!',who:'tita',w:5,once:0,cool:11,when:s=>s.m===11,
  text:s=>'Christmas: noche buena, gifts for the inaanak, and the office party.',
  opts:s=>{const a=priced(s,6000),b=priced(s,25000);return[
   {l:`Plan a ${peso(a)} Christmas budget`,good:1,fx:s=>{mood(s,4);return'A warm, simple Christmas with no January hangover.'+spend(s,a)}},
   {l:`Go all out: ${peso(b)}`,fx:s=>{mood(s,6);return'A huge celebration.'+spend(s,b)}}]},
  lesson:'Plan Christmas spending before the 13th month arrives, so the bonus builds your savings instead of vanishing in December.'},
 {id:'mlm',t:'Be your own boss!',who:'friend',scam:1,w:1,
  text:s=>`An old classmate messages you: "Join our team! ${peso(priced(s,15000))} starter kit, then earn from everyone you recruit."`,
  opts:s=>{const a=priced(s,15000);return[
   {l:'Join the team',fx:s=>{s.cash+=priced(s,1800);mood(s,-3);return`You sold ${peso(priced(s,1800))} worth and recruited nobody. The kit sits in a box.`+spend(s,a)}},
   {l:'Politely decline',good:1,fx:s=>'You keep your money, and your friends.'}]},
  lesson:'When income comes mainly from recruiting people rather than selling to real customers, it is a pyramid. Most members lose money.'},
 {id:'double',t:'30% a month, guaranteed',who:'friend',scam:1,w:1,
  text:s=>'A Facebook group promises 30% a month from "forex trading". Friends post screenshots of their payouts.',
  opts:s=>{const a=priced(s,50000),b=priced(s,5000);return[
   {l:`Invest ${peso(a)}`,fx:s=>{const m=spend(s,a);s.cash+=a*.3;return`The first month paid ${peso(a*.3)}. Then the page vanished. You lost ${peso(a*.7)}.`+m}},
   {l:`Test it with ${peso(b)}`,fx:s=>{const m=spend(s,b);s.cash+=b*.3;return`One payout, then nothing. You lost ${peso(b*.7)}.`+m}},
   {l:'Walk away',good:1,fx:s=>'Three months later the group is in the news. You lost nothing.'}]},
  lesson:'Guaranteed high returns are the mark of a Ponzi scheme: early payouts come from new members\' money. Check the SEC\'s advisories before investing.'},
 {id:'phish',t:'Account locked?',who:'phone',scam:1,w:1,
  text:s=>'A text: "Your e-wallet will be suspended today. Verify your account here:" followed by a link.',
  opts:s=>[
   {l:'Tap the link and log in',fx:s=>{const a=Math.min(s.cash,priced(s,9000));s.cash-=a;mood(s,-5);return`The site was fake. ${peso(a)} left your wallet within minutes.`}},
   {l:'Ignore it and report the number',good:1,fx:s=>'Your wallet is fine. Real companies never send login links by text.'}],
  lesson:'E-wallets and banks never ask you to log in through a text link. Never share your OTP or MPIN with anyone.'},
 {id:'recruiter',t:'A job in Canada',who:'agent',scam:1,modes:['life'],w:.8,
  text:s=>`An agency offers a factory job in Canada. Pay a ${peso(priced(s,150000))} "processing fee" now and fly in two months.`,
  opts:s=>{const a=priced(s,150000);return[
   {l:'Pay the fee',fx:s=>{mood(s,-8);return'The office closed a month later. The agency was never licensed.'+spend(s,a)}},
   {l:'Check its license with the DMW first',good:1,fx:s=>'It is not on the Department of Migrant Workers\' list of licensed agencies. You report it.'}]},
  lesson:'Check every recruitment agency with the Department of Migrant Workers. Real jobs abroad never require a big fee before a signed job offer.'},
 {id:'cointip',t:'The next big coin',who:'coworker',w:.9,
  text:s=>'A coworker says a new coin will "10x by Christmas". He bought a lot.',
  opts:s=>{const a=priced(s,20000),b=priced(s,2000),bet=(s,x)=>{const m=spend(s,x),u=rnd(s),k=u<.6?.15:u<.9?.7:3;s.cash+=x*k;return(k<1?`The coin fell. Your ${peso(x)} is now worth ${peso(x*k)}.`:`Lucky: the coin tripled to ${peso(x*k)}. Most coins like it never do.`)+m};return[
   {l:`Put in ${peso(a)}`,fx:s=>bet(s,a)},{l:`Put in ${peso(b)}, money you can lose`,fx:s=>bet(s,b)},{l:'Pass',good:1,fx:s=>'You keep investing in things with real earnings behind them.'}]},
  lesson:'A tip from a coworker is not research. If you speculate, use only small money you can afford to lose.'},
 {id:'lender',t:'Quick cash',who:'lender',w:1.4,when:s=>s.cash<priced(s,5000),
  text:s=>`A 5-6 lender offers you ${peso(priced(s,10000))} today, no requirements. Pay back ${peso(priced(s,12000))} within two months.`,
  opts:s=>{const a=priced(s,10000);return[
   {l:`Borrow ${peso(a)}`,fx:s=>{addLoan(s,'fivesix',a);return'Easy money today, 20% interest by next month.'}},
   {l:'Decline',good:1,fx:s=>'You tighten the budget instead.'}]},
  lesson:'5-6 lending charges about 20% for a month or two, which is over 100% a year. An SSS salary loan costs 10% a year.'},
 {id:'raffle',t:'You won!',who:'phone',scam:1,w:.9,
  text:s=>`A text: "Congratulations! You won ${peso(500000)} in our anniversary raffle. Pay ${peso(3500)} processing to claim."`,
  opts:s=>[
   {l:'Pay to claim the prize',fx:s=>{mood(s,-4);return'No prize ever came, and the number is now unreachable.'+spend(s,3500)}},
   {l:'Ignore and block',good:1,fx:s=>'There was no raffle. You never joined one.'}],
  lesson:'Real prizes never charge a fee to claim. If you did not join a raffle, you did not win one.'},
 {id:'fiesta',t:'Fiesta sa barangay',who:'neighbor',w:2,when:s=>s.m>=3&&s.m<=5,
  text:s=>'The barangay fiesta is next week. Neighbors are preparing big handaan feasts.',
  opts:s=>{const a=priced(s,3000),b=priced(s,15000);return[
   {l:`Simple handaan (${peso(a)})`,good:1,fx:s=>{mood(s,3);return'Good food, good company, no debt.'+spend(s,a)}},
   {l:`Big feast for the whole street (${peso(b)})`,fx:s=>{mood(s,5);return'Everyone talks about your lechon.'+spend(s,b)}}]},
  lesson:'Celebrate within your means. A smaller feast with the same people is just as happy.'},
 {id:'lotto',t:'Jackpot fever',who:'neighbor',w:.7,
  text:s=>'The lotto jackpot hits ₱350 million. The line at the outlet goes around the corner.',
  opts:s=>[
   {l:'Buy ₱500 of tickets',fx:s=>{mood(s,1);return'No win, like nearly everyone in the line.'+spend(s,500)}},
   {l:'Skip it',good:1,fx:s=>'The odds of the jackpot are about 1 in 29 million per ticket.'}],
  lesson:'The lotto pays out much less than it takes in. Treat a ticket as entertainment, never as a plan.'},
 {id:'gadget',t:'11.11 sale',who:'phone',w:.9,
  text:s=>`The new phone is ${peso(priced(s,10000))} off: ${peso(priced(s,55000))} on 0% installment for 12 months.`,
  opts:s=>{const a=priced(s,55000);return[
   {l:'Buy it on installment',fx:s=>{addLoan(s,'inst0',a,{noCash:1});mood(s,3);return`New phone! You now pay ${peso(a/12)} a month for a year.`}},
   {l:'Keep your phone; it still works',good:1,fx:s=>'Your old phone does everything you need.'}]},
  lesson:'0% installments are still debt. They are only "free" if you would have bought the item anyway and never miss a payment.'}];
// Pick one eligible event by weight; respects modes, when(), cooldowns (default 12 turns) and once-only events.
function pickEvent(s,pool){const el=pool.filter(e=>(!e.modes||e.modes.includes(s.mode))&&(!e.when||e.when(s))&&!(e.once&&s.used.includes(e.id))&&!(s.evLast&&s.evLast[e.id]!=null&&s.t-s.evLast[e.id]<(e.cool??12)));
 if(!el.length)return null;const W=e=>typeof e.w==='function'?e.w(s):e.w||1;let x=rnd(s)*sum(el.map(W));for(const e of el){x-=W(e);if(x<=0)return e}return el.at(-1)}
