/* ===== REPEATS 1.3 (Sara 2026-12-28, after a buyer asked):
   - To-dos can repeat "every few days" (every 3 days, every 10 days...): rec "every" + n (days) from the task's date.
   - Routine steps get their own schedule: every day (default), picked days, or every few days.
     Routine ticks are for today only: they clear each new day.
   - Chores can be planned (every day, picked days, every few days). A planned chore shows up in the
     to-do list on its days, and ticking it in either place ticks the other. The chore chart clears each new week.
   Injected by build_adhd.py before readHash(), inside the app's scope. ===== */
(function(){
const ROUT=["morning","evening"];
const nOf=o=>Math.max(2,Math.min(365,Math.round(+o.n)||3));
const dayN=(a,b)=>Math.round((b-a)/864e5);
const WK=d=>(d.getDay()+6)%7; // Mon=0..Sun=6, the chore chart order
/* 1. New repeat choice for to-dos */
{const o={...REC};Object.keys(REC).forEach(k=>delete REC[k]);
 Object.entries(o).forEach(([k,v])=>{REC[k]=v;if(k==="days")REC.every="Every few days"});if(!REC.every)REC.every="Every few days"}
const _occ=occursOn;
occursOn=function(t,d){if(t&&t.rec==="every"){const s=t.date?parse(t.date):TODAY;if(d<s)return false;return dayN(s,d)%nOf(t)===0}return _occ(t,d)};
/* Same rule for routine steps and chores (no date = counts from today) */
function dueOn(o,d){const r=o.rec||"daily";if(r==="daily")return true;if(r==="none")return false;
 if(r==="days")return String(o.days||"").split(",").includes(String(d.getDay()));
 if(r==="every"){const s=o.date?parse(o.date):TODAY;if(d<s)return false;return dayN(s,d)%nOf(o)===0}return true}
const everyTxt=o=>"Every "+nOf(o)+" days";
const _rt=recTxt;recTxt=function(t){return t&&t.rec==="every"?everyTxt(t):_rt(t)};
function schedTxt(o){const r=o.rec||"daily";if(r==="every")return everyTxt(o);if(r==="days")return _rt({rec:"days",days:o.days});if(r==="none")return "";return "Every day"}
/* 2. The repeat picker in the edit sheet: extra "every N days" box, and a shorter list for routine steps and chores */
const OPTS={routine:[["daily","Every day"],["days","Pick days"],["every","Every few days"]],
 chores:[["none","Chart only"],["daily","Every day"],["days","Pick days"],["every","Every few days"]]};
const _rf=repeatField;
repeatField=function(v,days){const key=ED&&ED.key,kind=ROUT.includes(key)?"routine":key==="chores"?"chores":"";
 const cur=ED&&ED.i>=0?(COLL[key].arr()[ED.i]||{}):{};const n=cur.n||3;
 let h;if(!kind){h=_rf(v,days)}else{const D=String(days||"").split(",").filter(Boolean).map(Number);v=v||(kind==="routine"?"daily":"none");
  h=`<div class="field">${kind==="routine"?"Happens":"Plan it"}<div class="recpick" role="radiogroup" aria-label="Repeats">${OPTS[kind].map(([k,l])=>`<button type="button" role="radio" data-rp="${k}" aria-checked="${v===k}">${l}</button>`).join("")}</div>
  <div class="recdays" ${v==="days"?"":"hidden"}>${DORD.map(x=>`<button type="button" data-rd="${x}" aria-pressed="${D.includes(x)}">${DAYL[x]}</button>`).join("")}</div><input type="hidden" id="ed_rec" value="${esc(v)}"></div>`}
 const box=`<div class="recevery" ${v==="every"?"":"hidden"}><span>Every</span><input id="rp_n" type="number" inputmode="numeric" min="2" max="365" value="${esc(n)}" aria-label="Number of days"><span>days, starting ${esc(fmt(cur.date?parse(cur.date):TODAY))}</span></div>`;
 const note=kind==="chores"?`<p class="rechint">Planned chores show up in your to-do list on their days.</p>`:kind==="routine"?`<p class="rechint">On other days this step is tucked away.</p>`:"";
 const i=h.lastIndexOf("</div>");return h.slice(0,i)+box+note+h.slice(i)};
document.addEventListener("click",e=>{const b=e.target.closest("[data-rp]");if(!b)return;const f=b.closest(".field"),x=f&&f.querySelector(".recevery");
 if(x){x.hidden=b.dataset.rp!=="every";if(!x.hidden){const i=x.querySelector("input");setTimeout(()=>{i.focus();i.select()},20)}}});
const readN=()=>{const el=document.getElementById("rp_n");return el?Math.max(2,Math.min(365,parseInt(el.value,10)||3)):3};
/* To-dos: keep n and a start date */
{const p=COLL.tasks.post;COLL.tasks.post=o=>{const was=o.rec;o=p?p(o):o;if(was==="every"||o.rec==="every"){o.rec="every";o.n=readN();if(!o.date)o.date=iso(TODAY)}else delete o.n;return o}}
/* Routine steps: schedule fields */
ROUT.forEach(k=>{const C=COLL[k];if(!C.fields.some(f=>f[0]==="rec"))C.fields.push(["rec","Happens","repeat"],["days","","hidden"]);
 const p=C.post;C.post=o=>{o=p?p(o):o;const r=o.rec||"daily";
  if(r==="days"&&!String(o.days||"").trim())o.rec="daily";
  if(o.rec==="every"){const nn=readN();if(o.n!==nn||!o.date)o.date=iso(TODAY);o.n=nn}else{delete o.n;delete o.date}
  if(o.rec!=="days")delete o.days;if(!o.rec||o.rec==="daily"){delete o.rec}
  delete o.hid;o.d=stepD(o);return o}});
/* Chores: plan fields */
{const C=COLL.chores;if(!C.fields.some(f=>f[0]==="rec"))C.fields.push(["rec","Plan it","repeat"],["days","","hidden"]);
 const p=C.post;C.post=o=>{o=p?p(o):o;if(o.rec==="days"&&!String(o.days||"").trim())o.rec="none";
  if(o.rec==="every"){const nn=readN();if(o.n!==nn||!o.date)o.date=iso(TODAY);o.n=nn}else{delete o.n;delete o.date}
  if(o.rec!=="days")delete o.days;if(!o.rec)o.rec="none";if(!Array.isArray(o.w))o.w=[0,0,0,0,0,0,0];if(!o.wk)o.wk=iso(monOf(TODAY));return o}}
/* Sample data (only when not signed in): one planned chore, one every-few-days evening step */
{const CLOUD=!!(window.KOFVI_CONFIG&&!/[?&]demo\b/.test(location.search)),X=S.x;
 if(!CLOUD&&X&&!X._rcSeeded){X._rcSeeded=1;const b=((X.chores||{}).list||[]).find(c=>c.t==="Bins out");if(b&&!b.rec){b.rec="days";b.days="1,4"}
  const E=(X.routines||{}).evening;if(E&&!E.some(z=>z.t==="Water the plants"))E.splice(2,0,{t:"Water the plants",m:5,d:0,rec:"every",n:3,date:DS(-1)})}}
/* 3. Ticks are stamped with their day/week, so a second device opening with yesterday's copy can't clear today's ticks
   (1.5.1: the old "reset everything on a new day" lost a tick made on the other device when the two copies merged).
   Routine step: done today = dd is today. Chore chart: stars belong to the week in wk. */
const TD=()=>iso(TODAY),WKI=()=>iso(monOf(TODAY)),Z7=()=>[0,0,0,0,0,0,0];
const stepD=z=>dueOn(z,TODAY)?(z.dd===TD()?1:0):1; // steps not due today count as done, so "all done" still works
const cw=c=>c.wk===WKI()&&Array.isArray(c.w)?c.w:Z7();
function freshWeek(c){if(c.wk!==WKI()){c.w=Z7();c.wk=WKI()}if(!Array.isArray(c.w))c.w=Z7()}
const firstOn=(t,from)=>{let d=from;for(let i=0;i<370;i++){if(occursOn({...t,date:iso(from)},d))return d;d=addD(d,1)}return from};
function fixStarts(){let ch=false;(S.tasks||[]).forEach(t=>{if(t.skip){const keep=t.skip.filter(x=>x>=iso(addD(TODAY,-90)));if(keep.length!==t.skip.length){if(keep.length)t.skip=keep;else delete t.skip;ch=true}}if((t.rec==="days"||t.rec==="weekdays")&&t.date&&!t.src){const d=parse(t.date);if(!occursOn(t,d)){const f=firstOn(t,d);if(+f!==+d){t.date=iso(f);ch=true}}}});return ch}
function rollover(){const X=S.x;if(!X)return false;let ch=false;const td=TD(),R=X.routines||{};
 ROUT.forEach(k=>(R[k]||[]).forEach(z=>{
  if(!("dd" in z)&&z.d&&X.rtDay===td&&!z.hid){z.dd=td;ch=true} // ticked today under 1.3/1.5
  if("hid" in z){delete z.hid;ch=true}
  const d=stepD(z);if(z.d!==d){z.d=d;ch=true}}));
 if(X.chores&&Array.isArray(X.chores.list))X.chores.list.forEach(c=>{if(!c.wk){c.wk=X.chWeek||WKI();ch=true}});
 return ch}
if(HACT.xt){const _xt=HACT.xt;HACT.xt=function(a){const r=_xt.apply(this,arguments);if(ROUT.includes(a[0])&&a[2]==="d"){const z=COLL[a[0]].arr()[+a[1]];if(z){z.dd=z.d?TD():""}}return r}}
/* 4. Planned chores <-> to-dos. The linked to-do's id comes from the chore's name, so two devices make the same one. */
function hsh(s){let h=5381;for(const ch of String(s))h=((h<<5)+h+ch.codePointAt(0))>>>0;return h.toString(36)}
function choreKeys(){const seen={};return S.x.chores.list.map(c=>{const nm=String(c.t||"").trim().toLowerCase(),sl=nm.replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,24);
 const b="ch-"+(sl?sl+"-":"")+hsh(nm),n=(seen[b]=(seen[b]||0)+1);return n>1?b+"-"+n:b})}
const choreOf=t=>{if(!t||!t.chore)return null;const K=choreKeys(),i=K.indexOf(t.chore);return i<0?null:S.x.chores.list[i]};
const choreName=c=>{const P=S.x.chores.people||[];return c.t+(P.length>1&&P[c.who]?" · "+P[c.who]:"")};
function syncChores(){const X=S.x;if(!X||!X.chores||!Array.isArray(X.chores.list)||!Array.isArray(S.tasks))return false;let ch=false;
 const K=choreKeys(),keep=new Set();
 X.chores.list.forEach((c,i)=>{const key=K[i];
  const planned=c.rec&&c.rec!=="none"&&(c.rec!=="days"||String(c.days||"").trim());
  let t=S.tasks.find(z=>z.chore===key);
  if(planned&&!t&&c.tid===key){c.rec="none";delete c.tid;ch=true;return} // its to-do was deleted: stop planning it
  if(!planned){if(c.tid){delete c.tid;ch=true}return}
  keep.add(key);
  const want={t:choreName(c),rec:c.rec,days:c.rec==="days"?c.days:undefined,n:c.rec==="every"?nOf(c):undefined,date:c.rec==="every"?(c.date||iso(TODAY)):c.rec==="days"?iso(firstOn({rec:"days",days:c.days},monOf(TODAY))):WKI()};
  if(!t){t={id:key,t:want.t,cat:"home",date:want.date,at:null,rec:want.rec,en:1,min:10,done:false,chore:key};if(want.days)t.days=want.days;if(want.n)t.n=want.n;S.tasks.push(t);ch=true;
   const d0=monOf(TODAY);cw(c).forEach((v,k)=>{if(v)S.doneOcc[occKey(t,addD(d0,k))]=1})}
  else{["t","rec","days","n"].forEach(k=>{if(want[k]===undefined){if(k in t&&k!=="t"&&k!=="rec"){delete t[k];ch=true}}else if(t[k]!==want[k]){t[k]=want[k];ch=true}});
   if(t.rec==="every"&&t.date!==want.date){t.date=want.date;ch=true}
   if(t.rec!=="every"&&t.date!==want.date&&(parse(t.date)>monOf(TODAY)||(t.rec==="days"&&!occursOn(t,parse(t.date))))){t.date=want.date;ch=true}}
  if(c.tid!==key){c.tid=key;ch=true}});
 /* drop to-dos of chores that are gone or unplanned, older 1.3 links, and any doubles */
 const seen=new Set();
 for(let j=0;j<S.tasks.length;j++){const t=S.tasks[j];if(!t.chore)continue;
  if(!keep.has(t.chore)||seen.has(t.chore)||t.id!==t.chore){S.tasks.splice(j,1);j--;ch=true;continue}seen.add(t.chore)}
 return ch}
/* Tick a chore to-do = star on the chart (this week), and the other way round */
const _sd=setDone;
setDone=function(t,d,v){_sd(t,d,v);const c=choreOf(t),m=monOf(TODAY);
 if(c&&d>=m&&d<addD(m,7)){freshWeek(c);c.w[WK(d)]=v?1:0}};
if(HACT.chore){const _ch=HACT.chore;HACT.chore=function(a){const c=S.x.chores.list[+a[0]],k=+a[1];if(c)freshWeek(c);
 const r=_ch.apply(this,arguments);
 if(c&&c.tid){const t=S.tasks.find(z=>z.id===c.tid);if(t){const d=addD(monOf(TODAY),k);if(occursOn(t,d)){if(c.w[k])S.doneOcc[occKey(t,d)]=1;else delete S.doneOcc[occKey(t,d)]}}}return r}}
/* run before every render */
const _render=render;
render=function(){let ch=false;try{ch=rollover()}catch(e){}try{ch=syncChores()||ch}catch(e){}try{ch=fixStarts()||ch}catch(e){}if(ch){const u=undoing;undoing=true;try{save()}catch(e){}undoing=u} /* housekeeping, not an undo step */return _render.apply(this,arguments)};
/* 5. Pages */
PAGES["well:routines"]=()=>`<div class="grid">${[["morning","Morning","Start gently","#FFD12E"],["evening","Evening","Wind down","#7B3FE4"]].map(([k,n,s,c])=>{
 const All=S.x.routines[k].map((z,i)=>({z,i})),L=All.filter(x=>dueOn(x.z,TODAY)),later=All.filter(x=>!dueOn(x.z,TODAY));
 const dn=L.filter(x=>x.z.d).length,mins=L.reduce((a,x)=>a+ +x.z.m,0),ev=k==="evening";
 return `<div class="card c6 ${ev?"power":""}">${hd(s+" · "+mins+" min",n+" routine",addBtn(k))}<div class="row" style="gap:16px;margin-bottom:14px">${ringSVG(L.length?dn/L.length:0,c,72,n)}<p style="margin:0">${L.length?`${dn} of ${L.length} done today${dn===L.length?" · lovely!":""}`:"Nothing for today"}</p></div>
 <div class="list">${L.map(({z,i})=>`<div class="item ${z.d?"done":""}" ${ev?'style="background:var(--power2)"':""}>${tick(k,i,"d",z.d,z.t)}<div class="grow"><b ${ev?'style="color:#fff"':""}>${esc(z.t)}</b><span>${z.m} min${z.rec&&z.rec!=="daily"?" · "+schedTxt(z):""}</span></div>${edBtn(k,i)}</div>`).join("")}</div>
 ${later.length?`<p class="rtlater-h">Not today</p><div class="rtlater">${later.map(({z,i})=>`<button class="rtl" data-ce="${k}:${i}"><b>${esc(z.t)}</b><span>${schedTxt(z)}</span></button>`).join("")}</div>`:""}</div>`}).join("")}</div>`;
const DN=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
PAGES["house:chores"]=()=>{const C=S.x.chores,m=monOf(TODAY),tk=WK(TODAY);
 return `<div class="grid"><div class="card c12">${hd("Who does what this week. Planned chores show up in your to-do list.","Family chore chart",addBtn("chores","Add chore"))}
 <div class="chart"><span></span>${DN.map((d,k)=>`<span class="dh ${k===tk?"chtoday":""}">${d}</span>`).join("")}<span class="dh">Who</span>${C.list.map((c,i)=>{const pl=c.rec&&c.rec!=="none";
  return `<b class="chname" data-ce="chores:${i}" role="button" tabindex="0" title="Edit or plan this chore">${esc(c.t)}${pl?`<small class="chplan">↻ ${esc(schedTxt(c))}</small>`:""}</b>${cw(c).map((v,k)=>{const due=pl&&dueOn(c,addD(m,k));
   return `<button class="star ${v?"on":""} ${pl&&!due&&!v?"chrest":""} ${due&&!v?"chdue":""}" data-act="chore:${i}:${k}" data-tip="${esc(c.t)} · ${DN[k]}: ${v?"done":due?"planned":pl?"not planned":"not yet"}" aria-label="${esc(c.t)} ${DN[k]} ${v?"done":due?"planned":""}">${v?"★":"☆"}</button>`}).join("")}<span class="row">${esc(C.people[c.who]||"")}${edBtn("chores",i)}</span>`}).join("")}</div>
 <div class="row" style="margin-top:16px;gap:10px;flex-wrap:wrap">${C.people.map((p,k)=>`<span class="pill">${esc(p)} · ${C.list.filter(c=>c.who===k).reduce((s,c)=>s+cw(c).filter(Boolean).length,0)} ★</span>`).join("")}</div>
 <p class="rechint" style="margin-top:12px">Tap a chore and choose <b>Plan it</b> to put it in your to-do list. The chart starts fresh every Monday.</p></div></div>`};
/* 6. Quick add: "every 3 days", "every other day", and the "Your own…" box */
const NW={two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,fourteen:14,fifteen:15,twenty:20,thirty:30};
const EV=/\bevery (other day|(\d{1,3}|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|fifteen|twenty|thirty) days?)\b/i;
const evN=m=>m[1].toLowerCase()==="other day"?2:(NW[m[2].toLowerCase()]||parseInt(m[2],10));
const _qp=qParse;
qParse=function(s){let n=null;const m=EV.exec(s||"");if(m){n=evN(m);s=s.replace(m[0]," ").replace(/\s{2,}/g," ").trim()}
 const p=_qp(s);const qa=typeof QA!=="undefined"?QA:null;
 if(qa&&qa.rec==="own"){const v=((document.getElementById("qaRecOwn")||{}).value||"").trim(),m2=/^(?:every )?(other day|(\d{1,3}|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|fifteen|twenty|thirty) days?)$/i.exec(v);if(m2)n=evN(m2)}
 else if(qa&&qa.rec)n=null;
 if(n&&n>=2){p.rec="every";p.n=Math.min(365,n);delete p.days;if(!p.date)p.date=iso(TODAY)}else if(n===1){p.rec="daily"}
 return p};
{const b=QT[0][5];QT[0][5]=(t,p)=>{const o=b(t,p);if(p&&p.rec==="every"){o.rec="every";o.n=p.n;o.date=o.date||iso(TODAY);delete o.days}return o}}
/* 1.5.2: a repeating meeting ("Team meeting every Monday at 10am") was guessed as a one-time Event and saved once,
   although the preview said "Every Mon". Anything that repeats is saved as a timed repeating to-do instead
   (it still shows in Plan > Calendar at its time, every time). Meetings get an hour unless a length is given. */
const MTG=/\b(meeting|lunch|dinner|class|appointment|doctor|dentist|gym|call with|session|interview|date with|standup|stand-up|sync)\b/i;
{const g=qGuess;qGuess=function(s,p){const r=g(s,p);return r==="event"&&p&&p.rec?"task":r}}
{const sv=qaSave;qaSave=function(){try{const i=document.getElementById("qaIn");if(QA.type==="event"&&i&&qParse(i.value.trim()).rec)QA.type="task"}catch(e){}return sv.apply(this,arguments)}}
{const b=QT[0][5];QT[0][5]=(t,p)=>{const o=b(t,p);if(p&&p.rec&&p.at!=null&&!p.min&&MTG.test(t))o.min=60;return o}}
/* 1.5.2 (full repeat test): start dates and phrasing.
   - "every other week" / "every two weeks" = every 2 weeks.
   - A repeat starts on its first real day on or after today (or the date typed: "tomorrow", "Jan 15"), so
     "every Monday" typed on a Monday includes today, and "every Mon and Thu" typed on a Wednesday starts Thursday
     (calendar apps count the start date as a meeting, so a start on a non-meeting day showed an extra one).
   - "on Jan 15" with a weekday repeat is the start date, not part of the name.
   - "at 9:30" no longer sends the item to Important info (the colon looked like "Wifi: password"). */
{const q2=qParse;qParse=function(s){s=String(s||"").replace(/\bevery (?:other|second|2nd|two) weeks?\b/ig,"every 2 weeks");
 const p=q2(s);if(!p.rec||p.rec==="none")return p;
 let base=TODAY,explicit=false;const L=" "+s.toLowerCase()+" ";
 if(/\btomorrow\b/.test(L)){base=addD(TODAY,1);explicit=true}else if(/\b(today|tonight)\b/.test(L)){explicit=true}
 if(!explicit&&p.date&&/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}\b|\b\d{1,2}(st|nd|rd|th)?( of)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.test(L)){base=parse(p.date);explicit=true}
 if(p.text){const p2=q2(p.text);if(p2.date&&p2.text&&p2.text!==p.text&&!/\b(mon|tue|wed|thu|fri|sat|sun)/i.test(p.text)){base=parse(p2.date);explicit=true;p.text=p2.text}}
 if(p.rec==="days"||p.rec==="weekdays"){p.date=iso(firstOn({rec:p.rec,days:p.days},base))}
 else if((p.rec==="weekly"||p.rec==="biweekly")&&p.date&&/\bevery (?:other )?(mon|tue|wed|thu|fri|sat|sun)/i.test(s)){const w=parse(p.date).getDay();let d=base;while(d.getDay()!==w)d=addD(d,1);p.date=iso(d)}
 else if(explicit&&p.rec!=="monthly"){p.date=iso(base)}
 return p}}
{const g2=qGuess;qGuess=function(s,p){const r=g2(s,p);if(r==="vault"&&p&&p.at!=null&&/\d:\d{2}/.test(s)&&!/^(passport|wifi|password|pin|bank)/i.test(s))return p.rec?"task":(MTG.test(s)?"event":"task");return r}}
/* 1.5.2: one day or all repeats. Open a repeating to-do from a day (Today, Calendar) and you can skip that day or
   change just that day; dragging a repeat in the calendar asks "Just this day" or "All repeats". Skipped days are kept
   in t.skip (also left out of the calendar link). */
{const oo=occursOn;occursOn=function(t,d){if(t&&t.skip&&t.skip.length&&t.skip.includes(iso(d)))return false;return oo(t,d)}}
let OCC=null;
addEventListener("click",e=>{const o=e.target.closest&&e.target.closest('[data-open^="tasks:"],[data-ce^="tasks:"]');if(!o)return;
 const row=o.closest('[data-drag],.item')||o;const a=row.matches('[data-drag^="task:"]')?row:row.querySelector('[data-drag^="task:"],[data-act^="task:"]');
 OCC=null;if(a){const v=(a.dataset.drag||a.dataset.act).split(":");if(/^\d{4}-\d{2}-\d{2}$/.test(v[2]||""))OCC=v[2]}},true);
const nextOcc=t=>{let d=TODAY;for(let i=0;i<400;i++){if(occursOn(t,d))return d;d=addD(d,1)}return null};
function oneCopy(t,from,day,at){const c={...t,id:Date.now(),rec:"none",date:day,done:false,one:t.id};["skip","days","n","chore"].forEach(k=>delete c[k]);if(at!==undefined)c.at=at;
 t.skip=[...new Set([...(t.skip||[]),from])].sort();S.tasks.push(c);return c}
{const oe=openEd;openEd=function(key,i){const r=oe.apply(this,arguments);try{if(key!=="tasks"||!(i>=0))return r;const t=S.tasks[i];if(!t||!t.rec||t.rec==="none")return r;
 let d=OCC&&occursOn(t,parse(OCC))?parse(OCC):nextOcc(t);OCC=null;const f=document.getElementById("edForm");if(!f)return r;
 const sk=(t.skip||[]).filter(x=>x>=iso(addD(TODAY,-7)));
 const box=`<div class="oneall"><p>${I("repeat",14)} Repeats: ${esc(recTxt(t))}. Changes below apply to <b>every</b> repeat.</p>${d?`<div class="oneall-b"><button type="button" class="btn ghost" data-oa="move:${iso(d)}">Change ${fmt(d)} only</button><button type="button" class="btn ghost" data-oa="skip:${iso(d)}">Skip ${fmt(d)}</button></div>`:""}${sk.length?`<p class="oneall-s">Skipped: ${sk.map(x=>`<button type="button" data-oa="unskip:${x}" title="Put it back">${fmt(parse(x))} ✕</button>`).join(" ")}</p>`:""}</div>`;
 const h=f.querySelector(".between");if(h)h.insertAdjacentHTML("afterend",box);
 const del=f.querySelector('[data-sh="del"]');if(del)del.innerHTML=`${I("trash",16)} Delete all repeats`}catch(e){}return r}}
addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-oa]");if(!b||!ED||ED.key!=="tasks")return;e.preventDefault();e.stopPropagation();
 const t=S.tasks[ED.i];if(!t)return;const [a,day]=b.dataset.oa.split(":");
 if(a==="skip"){t.skip=[...new Set([...(t.skip||[]),day])].sort();save();closeEd();render();toast("Skipped "+fmt(parse(day))+". Other repeats stay.")}
 else if(a==="unskip"){t.skip=(t.skip||[]).filter(x=>x!==day);if(!t.skip.length)delete t.skip;save();closeEd();render();toast("Put back "+fmt(parse(day)))}
 else if(a==="move"){const c=oneCopy(t,day,day);save();closeEd();render();setTimeout(()=>{openEd("tasks",S.tasks.indexOf(c));toast("Now change the day or time for "+fmt(parse(day))+" only")},60)}},true);
/* dragging a repeat in the calendar */
function moveAll(t,from,val){const dd=Math.round((parse(val)-parse(from))/864e5);if(!dd)return;
 if(t.rec==="days"){t.days=String(t.days||"").split(",").filter(x=>/^[0-6]$/.test(x)).map(x=>String(((+x+dd)%7+7)%7)).join(",")}
 if(t.rec!=="daily"&&t.rec!=="weekdays"){const s=parse(t.date);t.date=iso(addD(s,dd))}}
addEventListener("pointerup",e=>{try{if(!DR||!DR.on||DR.rz||!DR.tg)return;const [k,id,from]=DR.key.split(":");if(k!=="task"||!from)return;const t=S.tasks.find(z=>z.id==id);if(!t||!t.rec||t.rec==="none")return;
 const [kind,val]=DR.tg.dataset.drop.split(":");if(!["slot","day","allday"].includes(kind))return;const hour=DR.hour;
 e.stopImmediatePropagation();endDrag();DR=null;justDragged=Date.now();
 const at=kind==="slot"?hour:kind==="allday"?null:t.at;const same=val===from&&at===t.at;if(same){render();return}
 let w=document.getElementById("mvWrap");if(!w){w=document.createElement("div");w.id="mvWrap";document.body.appendChild(w)}
 const when=fmt(parse(val))+(at!=null?" at "+hh(at):"");
 w.innerHTML=`<div class="sheet-bg" data-mv="x"></div><div class="sheet mvsheet" role="dialog" aria-label="Move a repeat"><h3>Move ${esc(t.t)}?</h3><p class="muted">Repeats: ${esc(recTxt(t))}.</p>
  <div class="mvopts"><button type="button" class="btn" data-mv="one">Just ${fmt(parse(from))}, to ${when}</button><button type="button" class="btn ghost" data-mv="all">All repeats</button><button type="button" class="btn ghost" data-mv="x">Cancel</button></div></div>`;w.hidden=false;
 w.onclick=ev=>{const m=ev.target.closest("[data-mv]");if(!m)return;const c=m.dataset.mv;w.hidden=true;w.innerHTML="";
  if(c==="one"){oneCopy(t,from,val,at);toast("Moved "+fmt(parse(from))+" only")}
  else if(c==="all"){if(kind!=="day")t.at=at;moveAll(t,from,val);fixStarts();toast("Moved all repeats")}
  save();render()};
 }catch(err){}},true);
/* 1.5.2: in the week grid, daily and weekday repeats that have a time (a 9:30 standup, 8 AM meds) now show at their time.
   Only daily ones without a time stay in the strip above the grid, as before. */
{const ci=calItems;calItems=function(d){const r=ci(d);try{if(!routHide())return r;const have=new Set(r.filter(x=>x.kind==="task").map(x=>x.id));
 const add=tasksOn(d).filter(t=>hasAt(t)&&isRout(t)&&!have.has(t.id)).map(t=>({kind:"task",id:t.id,t:t.t,s:+t.at,e:+t.at+Math.max(15,+t.min||15)/60,c:CATC[t.cat]||"#eee",dc:CATD[t.cat]||"#555",done:isDone(t,d),rec:true,obj:t,cat:t.cat})).filter(x=>calFilter==="all"||x.cat===calFilter);
 return add.length?[...r,...add].sort((a,b)=>a.s-b.s||b.e-a.e):r}catch(e){return r}}}
const _qo=quickOpen;quickOpen=function(){const r=_qo.apply(this,arguments);const o=document.getElementById("qaRecOwn");if(o)o.placeholder="e.g. Tue and Thu, every 3 days";return r};
/* 7. Plan > Tasks form: "Pick days" / "Every few days" open the sheet so you can choose */
document.addEventListener("submit",e=>{const f=e.target.closest&&e.target.closest('[data-form="task"]');if(!f)return;
 setTimeout(()=>{const i=S.tasks.length-1,t=S.tasks[i];if(!t)return;if(t.rec==="every"&&!t.n){t.n=3;save()}
  if(t.rec&&t.rec!=="none")openEd("tasks",i)},60)}); /* 1.5.2: any repeat opens the sheet, to pick the day and time */
})();
