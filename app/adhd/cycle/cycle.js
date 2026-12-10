/* ===== PERIOD TRACKER (Sara 2026-12-08): Wellness > Period tracker. Optional: put it away from the page itself or in Settings > Pages.
   Logs period start/end, flow, symptoms and a note per day; predicts the next period and fertile window from her own history;
   shows a cycle ring and month calendar; gently flags a late period and asks if she forgot to log it (also in the bell). ===== */
(function(){
Object.assign(P,{cycle:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 8 8"/><circle cx="12" cy="12" r="2.2"/>'});
function XX(){const x=S.x;if(!Array.isArray(x.periods))x.periods=[];if(!Array.isArray(x.cyclelog))x.cyclelog=[];if(!x.cycleset||typeof x.cycleset!=="object")x.cycleset={len:28,plen:5,fertile:1,snooze:""};return x}
const CLOUD=!!(window.KOFVI_CONFIG&&!/[?&]demo\b/.test(location.search));
{const X=XX();/* sample data for the demo only (Alex's planner); buyers start empty */
if(!CLOUD&&!X.periods.length&&!X._cySeeded){X._cySeeded=1;
 [[-12,5],[-41,5],[-69,6],[-98,5],[-126,5],[-155,6]].forEach(([a,l])=>X.periods.push({s:DS(a),e:DS(a+l-1)}));
 X.cyclelog.push({d:DS(-12),flow:"Heavy",sym:["Cramps","Tired"],note:"Hot water bottle + early night helped"},{d:DS(-11),flow:"Medium",sym:["Cramps"],note:""},{d:DS(-10),flow:"Medium",sym:["Bloating"],note:""},{d:DS(-9),flow:"Light",sym:[],note:""},{d:DS(-8),flow:"Spotting",sym:[],note:""},{d:DS(-2),flow:"",sym:["Energized"],note:"Great focus today"})}}
HUB.well.subs.some(x=>x[0]==="cycle")||HUB.well.subs.push(["cycle","Period tracker"]);

const FLOWS=["Spotting","Light","Medium","Heavy"];
const SYMS=["Cramps","Headache","Bloating","Tired","Mood swings","Anxious","Cravings","Tender breasts","Acne","Back pain","Brain fog","Energized"];
const addD=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
function srt(){XX().periods.sort((a,b)=>a.s<b.s?-1:1)}
function stats(){srt();const P=XX().periods,set=XX().cycleset,td=iso(TODAY);
 const gaps=[];for(let i=1;i<P.length;i++){const g=diff(P[i-1].s,P[i].s);if(g>=15&&g<=60)gaps.push(g)}
 const recent=gaps.slice(-6),len=set.manual?+set.len||28:recent.length?Math.round(recent.reduce((a,b)=>a+b,0)/recent.length):+set.len||28;
 const pl=P.filter(p=>p.e).slice(-6).map(p=>diff(p.s,p.e)+1),plen=set.manualP?+set.plen||5:pl.length?Math.round(pl.reduce((a,b)=>a+b,0)/pl.length):+set.plen||5;
 const last=P.length?P[P.length-1]:null;
 const day=last?diff(last.s,td)+1:null;
 /* not marked ended: counted as ended after the usual period length (Sara 2026-12-10) */
 const open=last&&!last.e&&day<=plen;
 const next=last?addD(last.s,len):null;
 const late=last&&!open?diff(next,td):null; // >0 = days late
 const ov=last?addD(last.s,len-14):null,fs=ov?addD(ov,-5):null,fe=ov?addD(ov,1):null;
 const inPeriod=last&&(open||(last.e&&td>=last.s&&td<=last.e));
 let phase=null;if(last&&day>0){if(inPeriod||day<=plen&&!last.e)phase="Period";else if(td>=fs&&td<=fe)phase="Fertile window";else if(td<fs)phase="Follicular";else phase="Luteal"}
 if(late>0)phase="Late";
 const var_=recent.length>1?Math.max(...recent)-Math.min(...recent):0;
 return {len,plen,last,open,day,next,late,ov,fs,fe,phase,inPeriod,gaps,var:var_,n:P.length}}
window.cyStats=stats;
const PH={
 "Period":["Be extra kind to yourself","Energy can run low. Fewer tasks, warm food, rest when you can. Your top 3 is enough today.","#E0798E"],
 "Follicular":["Rising energy","A good stretch for starting things, planning and the tasks you've been putting off.","#8FBF9A"],
 "Fertile window":["Peak energy for many","Often a social, confident time. Good for calls, presentations and bigger tasks.","#7FB7E0"],
 "Luteal":["Slow down a little","Focus and patience can dip before a period. Break tasks into tiny steps and plan softer evenings.","#C9A27E"],
 "Late":["Your period is late","Cycles shift with stress, travel, sleep and illness. If you're worried or it's been a while, a doctor can help.","#C9A27E"]};
function ringSvg(st){const L=Math.max(st.len,st.day||0,21),R=86,cx=110,cy=110,seg=[];
 for(let i=1;i<=L;i++){const a0=(i-1)/L*2*Math.PI-Math.PI/2,a1=i/L*2*Math.PI-Math.PI/2-0.045,
  p=(a,r)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];const d=st.last?addD(st.last.s,i-1):"";
  let c="var(--line)";if(!st.last){}else if(i<=st.plen)c="#E0798E";else if(XX().cycleset.fertile&&d>=st.fs&&d<=st.fe)c=d===st.ov?"#4F94CF":"#9CC8EA";
  const [x0,y0]=p(a0,R),[x1,y1]=p(a1,R);seg.push(`<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="butt"${i===st.day?' class="cyon"':""}/>`)}
 let dot="";if(st.day&&st.day<=L){const a=(st.day-.5)/L*2*Math.PI-Math.PI/2;dot=`<circle cx="${(cx+R*Math.cos(a)).toFixed(1)}" cy="${(cy+R*Math.sin(a)).toFixed(1)}" r="13" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/>`}
 const big=st.late>0?`+${st.late}`:st.day||"–",lab=st.late>0?(st.late===1?"day late":"days late"):st.day?(st.inPeriod?"period day":"cycle day"):"no data yet";
 return `<svg viewBox="0 0 220 220" class="cyring" role="img" aria-label="${st.day?(st.inPeriod?"Period, day ":"Cycle day ")+st.day:"No data yet"}${st.next?". Next period expected "+fmt(parse(st.next)):""}">${seg.join("")}${dot}<text x="110" y="112" text-anchor="middle" class="cyn">${big}</text><text x="110" y="138" text-anchor="middle" class="cyl">${lab}</text></svg>`}
function logFor(d){return XX().cyclelog.find(l=>l.d===d)}
function monthCal(st){const y=TODAY.getFullYear(),m=TODAY.getMonth(),first=new Date(y,m,1),off=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate(),td=iso(TODAY);
 const isP=d=>XX().periods.some(p=>d>=p.s&&d<=(p.e||(p.s===st.last.s&&st.open?td:addD(p.s,st.plen-1))));
 const pred=d=>st.next&&d>=st.next&&d<=addD(st.next,st.plen-1)&&!isP(d);
 const fer=d=>XX().cycleset.fertile&&st.fs&&d>=st.fs&&d<=st.fe;
 let h=["M","T","W","T","F","S","S"].map(x=>`<b>${x}</b>`).join("")+"<i></i>".repeat(off);
 for(let i=1;i<=days;i++){const d=iso(new Date(y,m,i)),l=logFor(d),cl=[isP(d)?"p":"",pred(d)?"pr":"",fer(d)&&!isP(d)?"f":"",d===st.ov&&XX().cycleset.fertile?"ov":"",d===td?"td":""].join(" ");
  h+=`<span class="${cl}" ${l&&(l.sym||[]).length?`data-tip="${esc((l.flow?l.flow+" · ":"")+l.sym.join(", "))}"`:""}>${i}${l&&(l.sym||[]).length?"<em></em>":""}</span>`}
 return `<div class="cycal">${h}</div><div class="cyleg"><span><i class="p"></i>Period</span><span><i class="pr"></i>Expected</span>${XX().cycleset.fertile?'<span><i class="f"></i>Fertile window</span>':""}<span><em></em>Symptoms logged</span></div>`}
PAGES["well:cycle"]=()=>{const st=stats(),td=iso(TODAY),l=logFor(td)||{flow:"",sym:[],note:""},set=XX().cycleset;
 const ph=st.phase&&PH[st.phase];
 const lateCard=st.late>0&&set.snooze!==td?`<div class="card c12 cylate"><div class="cylate-ic">${I("clock",22)}</div><div class="grow"><b>Your period was expected ${st.late===1?"yesterday":st.late+" days ago"} (${fmt(parse(st.next))}).</b><p>Did it start and you just forgot to log it? That happens to everyone. Pick the day it started and we'll fix your calendar.</p>
  <form class="cyform" data-cyform="start"><input type="date" name="d" value="${st.next}" max="${td}" aria-label="Day it started"><button class="btn" type="submit">${I("check",15,2.6)} Yes, it started then</button><button class="btn ghost" type="button" data-act="cysnooze">Not yet, ask me tomorrow</button></form></div></div>`:"";
 const action=st.open?`<button class="btn cybig" data-act="cyend">${I("check",16,2.6)} My period ended</button>`:`<button class="btn cybig" data-act="cystart">${I("drop",16,2.4)} My period started today</button>`;
 /* Clear wording (Sara 2026-12-10, same fix as Life Atlas): never "day 3 of 28"; say which day, when it started, when the next one is due */
 const started=st.last?`started ${fmt(parse(st.last.s))}`:"";
 const nextTxt=!st.last?"Log your next period to start predictions":st.inPeriod?`<b>Period · day ${st.day}</b> · ${started}`:st.late>0?`<b>Expected ${fmt(parse(st.next))}</b> · last one ${started}`:`<b>Cycle day ${st.day}</b> · last period ${started}`;
 const dueTxt=st.last&&!(st.late>0)?`<p class="cynext cydue">${I("drop",16)} <span>Next period expected <b>${fmt(parse(st.next))}</b>${daysTo(st.next)>=0?` (${relDay(daysTo(st.next)).toLowerCase()})`:""}</span></p>`:"";
 const endTxt=st.open?`<p class="cylenrow">Usually lasts <b>${st.plen} days</b> (${st.day>=st.plen?"today is the last day":"until "+fmt(parse(addD(st.last.s,st.plen-1)))}). Ended sooner? Tap the button below. <button class="linkbtn" data-act="cygoset">Change period length</button></p>`:"";
 const lenTxt=st.last?`<p class="cylenrow">${set.manual?`Using your cycle length: <b>${st.len} days</b>.`:st.gaps.length?`Your cycles are about <b>${st.len} days</b>, from the periods you logged.`:`Based on a usual cycle of <b>${st.len} days</b>.`} <button class="linkbtn" data-act="cygoset">Change cycle length</button></p>`:"";
 return `<div class="grid cyc">${lateCard}
 <div class="card c7 cyhero"><div class="cyhero-in">${ringSvg(st)}<div class="cyside"><p class="kick">${st.phase?esc(st.phase):"Getting started"}</p><h2>${ph?ph[0]:"Track gently, see patterns"}</h2><p class="cysup">${ph?ph[1]:"Log when your period starts and ends. After a couple of cycles the planner predicts your next one and shows how each phase tends to feel for you."}</p>
  <p class="cynext">${I("plan",16)} <span>${nextTxt}</span></p>${dueTxt}${endTxt}${lenTxt}${action}<details class="cyother"><summary>Started or ended on another day?</summary><form class="cyform" data-cyform="start"><label>Started on <input type="date" name="d" value="${td}" max="${td}"></label><button class="btn ghost" type="submit">Save start</button></form>${st.last?`<form class="cyform" data-cyform="end"><label>Ended on <input type="date" name="d" value="${td}" min="${st.last.s}" max="${td}"></label><button class="btn ghost" type="submit">Save end</button></form>`:""}</details></div></div></div>
 <div class="card c5 cytoday">${hd(fmt(TODAY),"How's today?","")}
  <p class="cysub">Flow</p><div class="cychips">${FLOWS.map(f=>`<button data-act="cyflow:${f}" aria-pressed="${l.flow===f}"><i class="fl fl${FLOWS.indexOf(f)}"></i>${f}</button>`).join("")}</div>
  <p class="cysub">How you feel</p><div class="cychips">${SYMS.map(f=>`<button data-act="cysym:${f}" aria-pressed="${(l.sym||[]).includes(f)}">${f}</button>`).join("")}</div>
  <form class="cyform cynote" data-cyform="note"><input name="t" value="${esc(l.note||"")}" placeholder="A note for today (what helped?)" aria-label="Note for today"><button class="btn ghost" type="submit">Save</button></form></div>
 <div class="card c7">${hd("This month","Your calendar","")}${monthCal(st)}</div>
 <div class="card c5 cystats">${hd("From your own history","Your patterns","")}
  <div class="cynums"><div><b>${st.len}</b><span>day cycle on average</span></div><div><b>${st.plen}</b><span>day period on average</span></div><div><b>${st.n}</b><span>periods logged</span></div></div>
  <p class="cysmall">${st.gaps.length>1?(st.var<=4?`Your cycle is quite regular: it varies by ${st.var} day${st.var===1?"":"s"}.`:`Your cycle varies by ${st.var} days, so predictions are a best guess.`):"Predictions get better with every period you log."}</p>
  <div class="cyhist">${XX().periods.slice(-6).map((p,i,a)=>{const nx=a[i+1]||null,g=nx?diff(p.s,nx.s):null;return `<div><span>${fmt(parse(p.s))}</span><i style="--w:${Math.min(100,(g||st.len)/40*100)}%;--p:${Math.min(100,((p.e?diff(p.s,p.e)+1:st.plen))/40*100)}%"></i><em>${g?g+" days":"now"}</em><button class="cyx" data-act="cydel:${XX().periods.indexOf(p)}" aria-label="Remove the period from ${fmt(parse(p.s))}">${I("x",12,2.6)}</button></div>`}).join("")||'<p class="muted">No periods logged yet.</p>'}</div></div>
 <div class="card c12 cyset"><div class="grow"><b>Settings for this page</b><span>${set.manual||set.manualP?"Your own numbers are used for predictions.":"Until you change them, the planner uses the average of the periods you log."}</span>${set.manual||set.manualP?`<button class="linkbtn" data-act="cyauto">Use my average again</button>`:""}</div>
  <label>Usual cycle <span class="cystep"><button data-act="cylen:-1" aria-label="Shorter">−</button><b>${st.len}</b><button data-act="cylen:1" aria-label="Longer">+</button></span> days</label>
  <label>Usual period <span class="cystep"><button data-act="cyplen:-1" aria-label="Shorter">−</button><b>${st.plen}</b><button data-act="cyplen:1" aria-label="Longer">+</button></span> days</label>
  <label class="cysw">Show fertile window <button class="swt" data-act="cyfert" aria-pressed="${!!set.fertile}" aria-label="Show fertile window"><i></i></button></label>
  <button class="btn ghost" data-act="hidesub:well:cycle">Don't need this? Put this page away</button></div>
 <p class="cypriv c12">Private to you: your cycle data stays in your planner. Predictions are estimates, not medical advice or birth control.</p></div>`};
function setLog(d,f){let l=logFor(d);if(!l){l={d,flow:"",sym:[],note:""};XX().cyclelog.push(l)}f(l)}
function startOn(d){srt();const last=XX().periods[XX().periods.length-1];
 if(XX().periods.some(p=>p.s===d)){toast("That start is already logged");return}
 if(last&&!last.e&&d>last.s)last.e=addD(last.s,Math.min(diff(last.s,d)-1,stats().plen-1));
 XX().periods.push({s:d,e:null});XX().cycleset.snooze="";srt();setLog(d,l=>{if(!l.flow)l.flow="Medium"});toast("Logged. Be gentle with yourself today")}
Object.assign(HACT,{
 cystart:()=>startOn(iso(TODAY)),
 cyend:()=>{srt();const l=XX().periods[XX().periods.length-1];if(l)l.e=iso(TODAY);toast("Period ended. Logged")},
 cyflow:([f])=>setLog(iso(TODAY),l=>{l.flow=l.flow===f?"":f}),
 cysym:([f])=>setLog(iso(TODAY),l=>{l.sym=l.sym||[];const i=l.sym.indexOf(f);i>=0?l.sym.splice(i,1):l.sym.push(f)}),
 cysnooze:()=>{XX().cycleset.snooze=iso(TODAY);toast("Okay, we'll check in tomorrow")},
 cygoset:()=>{setTimeout(()=>{const e=document.querySelector(".cyset");if(!e)return;e.scrollIntoView({behavior:"smooth",block:"center"});e.classList.add("cyflash");setTimeout(()=>e.classList.remove("cyflash"),1800)},60)},
 cyauto:()=>{const c=XX().cycleset;c.manual=0;c.manualP=0;toast("Using the average of your logged periods")},
 cylen:([n])=>{const st0=stats(),c0=XX().cycleset;if(!c0.manual){c0.len=st0.len}c0.manual=1;XX().cycleset.len=Math.max(18,Math.min(45,(+XX().cycleset.len||28)+(+n)))},
 cyplen:([n])=>{const st0=stats(),c0=XX().cycleset;if(!c0.manualP){c0.plen=st0.plen}c0.manualP=1;XX().cycleset.plen=Math.max(2,Math.min(10,(+XX().cycleset.plen||5)+(+n)))},
 cyfert:()=>{XX().cycleset.fertile=XX().cycleset.fertile?0:1},
 cydel:([i])=>{const p=XX().periods[+i];if(p&&confirm("Remove the period that started "+fmt(parse(p.s))+"?"))XX().periods.splice(+i,1);else return false}});
document.addEventListener("submit",e=>{const f=e.target.closest("[data-cyform]");if(!f)return;e.preventDefault();e.stopImmediatePropagation();
 const k=f.dataset.cyform,v=(f.elements.d||f.elements.t||{}).value||"";
 if(k==="start"&&v)startOn(v);
 else if(k==="end"&&v){srt();const l=XX().periods[XX().periods.length-1];if(l&&v>=l.s){l.e=v;toast("Period end saved")}}
 else if(k==="note")setLog(iso(TODAY),l=>{l.note=v.trim()});toast(k==="note"?"Note saved":"");
 save();render()},true);
/* bell: late period, or a period that started but was never marked ended */
const _nl=nList;nList=function(){const L=_nl();try{if(isHid("well","cycle"))return L;const st=stats(),td=iso(TODAY);
 if(st.late>0&&XX().cycleset.snooze!==td)L.unshift({k:"cylate"+st.next,ic:"drop",c:"pink",t:st.late===1?"Your period is a day late":`Your period is ${st.late} days late`,s:"Or did you forget to log it? Tap to check",href:"#well-cycle"});
 else if(st.last&&!st.last.e&&st.day>st.plen&&st.day<=st.plen+3)L.unshift({k:"cyend"+st.last.s,ic:"drop",c:"pink",t:"Did your period end?",s:`We counted it as ended after your usual ${st.plen} days. Tap to change the end day`,href:"#well-cycle"});
 else if(st.next&&!st.open){const n=daysTo(st.next);if(n>=0&&n<=2)L.push({k:"cysoon"+st.next,ic:"drop",c:"pink",t:n===0?"Your period may start today":`Your period may start in ${n} day${n>1?"s":""}`,s:"Pack what you need, plan a softer day",href:"#well-cycle"})}}catch(e){}return L};
})();
