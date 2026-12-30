/* ===== ADHD 1.6 (2026-12-30): real days, real history, body check-ins, flexible income =====
   1. A new day starts fresh: water, meds, mood, energy, focus minutes. A new week clears habit ticks.
      Yesterday's numbers are kept in S.x.days, so nothing is lost.
   2. S.x.days["YYYY-MM-DD"] = {t: things done, h: habit ticks, m: mood, e: energy, wa: glasses}.
      Plan > Year, Goals > Look back, Mind and Wellness read it for real buyers (S._acct), not made-up numbers.
   3. Body check-ins (weight, body fat, muscle, water, visceral fat, measurements) and a daily food & steps log.
   4. Income: several lines, each every month or only in one month. S.income stays this month's total. */
const RDK=()=>iso(TODAY);
const RDMON=()=>iso(monOf(TODAY));
function rdDays(){const X=S.x;if(!X.days||typeof X.days!=="object"||Array.isArray(X.days))X.days={};return X.days}
function rdDay(k){const D=rdDays();return D[k]||(D[k]={})}
const RD=k=>(S.x.days||{})[k]||{};
function rdRoll(){const X=S.x;if(!X)return false;let ch=false;const k=RDK(),wk=RDMON();
 if(!X.since){X.since=k;ch=true}
 if(!X.dayK){X.dayK=k;ch=true}
 else if(X.dayK<k){const o=rdDay(X.dayK);if(o.wa==null)o.wa=+S.water||0;if(S.mood&&o.m==null)o.m=S.mood;if(S.energy&&o.e==null)o.e=S.energy;
  S.water=0;(S.meds||[]).forEach(m=>{m.taken=false;delete m.at});S.mood=0;S.energy=0;X.focusMin=0;X.breaks=0;X.dayK=k;ch=true}
 if(!X.habWk){X.habWk=wk;ch=true}
 else if(X.habWk<wk){(S.habits||[]).forEach(h=>{h.d=[0,0,0,0,0,0,0]});X.habWk=wk;ch=true}
 return ch}
function rdSnap(){const k=RDK(),d=rdDay(k);let ch=false;const set=(o,f,v)=>{if(o[f]!==v){o[f]=v;ch=true}};
 set(d,"wa",+S.water||0);if(S.mood)set(d,"m",S.mood);if(S.energy)set(d,"e",S.energy);
 if(S.x.habWk===RDMON()){const ti=(TODAY.getDay()+6)%7;for(let i=0;i<=ti;i++){const n=(S.habits||[]).filter(h=>h.d&&h.d[i]).length,dk=iso(D(i-ti));const o=rdDay(dk);if(n||o.h)set(o,"h",n)}}
 return ch}
/* things done: count when a to-do is ticked (and take it back when unticked) */
{const _sd=setDone;setDone=function(t,d,v){const was=isDone(t,d);const r=_sd.apply(this,arguments);try{const now=isDone(t,d);if(was!==now){const o=rdDay(RDK());o.t=Math.max(0,(o.t||0)+(now?1:-1))}}catch(e){}return r}}
/* activity days: a workout logged, movement logged, or "I moved today" */
function rdMoveDays(){const s=new Set();(S.x.lifts||[]).forEach(z=>z.d&&s.add(z.d));(S.x.movelog||[]).forEach(z=>z.d&&s.add(z.d));Object.entries(S.x.moved||{}).forEach(([k,v])=>v&&s.add(k));return s}
function rdMoveMin(k){return (S.x.movelog||[]).filter(z=>z.d===k).reduce((a,z)=>a+(+z.m||0),0)+((S.x.lifts||[]).some(z=>z.d===k)?30:0)}

/* ---- body check-ins + food & steps ---- */
const KG=()=>S.unit==="kg";
COLL.bodyck={arr:()=>(S.x.bodylog=S.x.bodylog||[]),title:"body check-in",top:1,
 get fields(){return [["d","Date","date"],["wt","Weight ("+(KG()?"kg":"lb")+")","number"],["fat","Body fat %","number"],["muscle","Muscle mass %","number"],["water","Body water %","number"],["visceral","Visceral fat (1-20)","number"],["chest","Chest (in)","number"],["waist","Waist (in)","number"],["hips","Hips (in)","number"],["arm","Arm (in)","number"],["h","Your height (cm)","number"]]},
 blank:()=>{const L=S.x.bodylog||[],p=L.find(Boolean)||{};return {d:iso(TODAY),wt:p.kg?+(KG()?p.kg:p.kg*2.20462).toFixed(1):"",fat:p.fat||"",muscle:p.muscle||"",water:p.water||"",visceral:p.visceral||"",chest:p.chest||"",waist:p.waist||"",hips:p.hips||"",arm:p.arm||"",h:S.body&&S.body.h||""}},
 pre:o=>({...o,wt:o.kg?+(KG()?o.kg:o.kg*2.20462).toFixed(1):"",h:S.body&&S.body.h||""}),
 post:o=>{const w=+o.wt||0;o.kg=w?+(KG()?w:w/2.20462).toFixed(2):0;delete o.wt;if(+o.h>0&&S.body)S.body.h=+o.h;delete o.h;return o}};
COLL.foodlog={arr:()=>(S.x.foodlog=S.x.foodlog||[]),title:"day of food and steps",top:1,
 fields:[["d","Date","date"],["steps","Steps","number"],["kcal","Calories eaten","number"],["prot","Protein (g)","number"],["carb","Carbs (g)","number"],["fatg","Fat (g)","number"],["stepGoal","Daily step goal","number"],["kcalGoal","Daily calorie goal","number"]],
 blank:()=>({d:iso(TODAY),steps:"",kcal:"",prot:"",carb:"",fatg:"",stepGoal:S.body&&S.body.stepGoal||10000,kcalGoal:S.body&&S.body.kcalGoal||2000}),
 pre:o=>({...o,stepGoal:S.body&&S.body.stepGoal||10000,kcalGoal:S.body&&S.body.kcalGoal||2000}),
 post:o=>{if(S.body){if(+o.stepGoal>0)S.body.stepGoal=+o.stepGoal;if(+o.kcalGoal>0)S.body.kcalGoal=+o.kcalGoal}delete o.stepGoal;delete o.kcalGoal;return o}};
function rdBody(){if(!S._acct||!S.body)return;const B=S.body,L=(S.x.bodylog||[]).filter(z=>z&&z.d).slice().sort((a,b)=>a.d<b.d?1:-1),c=L[0]||{},p=L[1]||c;
 ["fat","muscle","water","visceral","chest","waist","hips","arm"].forEach(f=>{B[f]=+c[f]||0});B.fatPrev=+p.fat||0;B.musclePrev=+p.muscle||0;B.waterPrev=+p.water||0;B.viscPrev=+p.visceral||0;
 B.measPrev={chest:+p.chest||0,waist:+p.waist||0,hips:+p.hips||0,arm:+p.arm||0};B.scan=c.d||"";B.nck=L.length;B.wFrom=(L.filter(z=>+z.kg>0).slice(-1)[0]||{}).d||"";
 const W=L.filter(z=>+z.kg>0).slice(0,10).reverse().map(z=>+z.kg);S.weights=W.length>1?W:W.length?[W[0],W[0]]:[0,0];
 const f=(S.x.foodlog||[]).find(z=>z.d===iso(TODAY))||{};["steps","kcal","prot","carb","fatg"].forEach(k=>{B[k]=+f[k]||0})}
const rdFoodIdx=()=>(S.x.foodlog||[]).findIndex(z=>z.d===iso(TODAY));

/* ---- workouts: a real date instead of "days from today" (which never moved) ---- */
if(COLL.workouts){COLL.workouts.fields=[["n","Workout","text"],["date","Date","date"],["m","Minutes","number"],["c","Color","color"]];
 const b=COLL.workouts.blank;COLL.workouts.blank=()=>({...b(),date:iso(TODAY)});COLL.workouts.post=o=>{delete o.when;return o}}
function rdWorkouts(){(S.workouts||[]).forEach(w=>{if(!w.date)w.date=DS(+w.when||0)});
 (S.workouts||[]).forEach(w=>{w.when=Math.round((parse(w.date)-TODAY)/864e5)})}

/* ---- income: several lines, every month or one month only ---- */
const RIK=()=>iso(TODAY).slice(0,7);
function rdIncomes(){if(!Array.isArray(S.incomes)){S.incomes=+S.income>0?[{id:"inc"+Date.now(),n:"Take-home pay",v:+S.income,rep:"monthly"}]:[]}return S.incomes}
const incOn=(x,mk)=>x.rep==="once"?x.m===mk:(!x.from||x.from<=mk)&&(!x.to||x.to>=mk);
const incTotal=mk=>rdIncomes().filter(x=>incOn(x,mk||RIK())).reduce((a,x)=>a+(+x.v||0),0);
function rdIncomeSync(){const t=incTotal();if(S.income!==t){S.income=t;return true}return false}
const incMonths=()=>{const o=[];for(let i=-3;i<=12;i++){const d=new Date(TODAY.getFullYear(),TODAY.getMonth()+i,1),k=iso(d).slice(0,7);o.push([k,MONTHS[d.getMonth()]+" "+d.getFullYear()])}return o};
COLL.incomes={arr:()=>rdIncomes(),title:"source of income",
 get fields(){return [["n","Where it comes from","text"],["v","Amount (take-home)","number"],["rep","How often","select",[["monthly","Every month"],["once","Only one month"]]],["m","Which month (for one month only)","select",incMonths()]]},
 blank:()=>({id:"inc"+Date.now(),n:"",v:"",rep:"monthly",m:RIK()}),
 pre:o=>({...o,m:o.m||RIK()}),
 post:o=>{o.v=Math.max(0,+String(o.v).replace(/[^0-9.]/g,"")||0);if(!o.n||!String(o.n).trim())o.n="Income";if(o.rep!=="once")delete o.m;if(!o.id)o.id="inc"+Date.now();return o}};
function incomeBox(){const mk=RIK(),L=rdIncomes().map((x,i)=>[x,i]),on=L.filter(([x])=>incOn(x,mk)),off=L.filter(([x])=>!incOn(x,mk));
 return `<div class="incbox"><div class="between"><b>Income in ${MONTHS[TODAY.getMonth()]}</b><button class="addbtn" data-ce="incomes:-1">${I("plus",15,2.5)} Add income</button></div>
 ${on.length?`<div class="inclist">${on.map(([x,i])=>`<button class="incrow" data-ce="incomes:${i}"><span>${esc(x.n)}</span><em>${x.rep==="once"?"This month only":"Every month"}</em><b class="tnum">${money(+x.v||0)}</b></button>`).join("")}</div>`:`<p class="muted incempty">Add your take-home pay. Add more lines for side jobs, bonuses or months that are different.</p>`}
 ${off.length?`<p class="muted incoff">Other months: ${off.map(([x,i])=>`<button class="lnkbtn" data-ce="incomes:${i}">${esc(x.n)} ${money(+x.v||0)}${x.rep==="once"&&x.m?` · ${MON[+x.m.slice(5)-1]} ${x.m.slice(0,4)}`:""}</button>`).join(", ")}</p>`:""}</div>`}

/* ---- run before every screen ---- */
{const _r=render;render=function(){let ch=false;try{ch=rdRoll()}catch(e){}try{if(S._acct)rdBody()}catch(e){}try{rdWorkouts()}catch(e){}try{ch=rdIncomeSync()||ch}catch(e){}try{ch=rdSnap()||ch}catch(e){}
 if(ch){const u=undoing;undoing=true;try{save()}catch(e){}undoing=u}return _r.apply(this,arguments)}}
/* water buttons that skip a full redraw still get counted */
["wg","w8"].forEach(a=>{const f=HACT[a];if(f)HACT[a]=function(){const r=f.apply(this,arguments);try{if(rdSnap())save()}catch(e){}return r}});
/* a new day can start while the planner stays open */
{const nd=()=>{try{if(iso(new Date())!==iso(TODAY)&&!(typeof timer!=="undefined"&&timer.run)&&!document.querySelector("#sheetWrap:not([hidden])"))location.reload()}catch(e){}};
 setInterval(nd,60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)nd()})}
